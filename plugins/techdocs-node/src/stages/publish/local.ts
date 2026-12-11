/*
 * Copyright 2020 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import {
  DiscoveryService,
  isChildPath,
  LoggerService,
  resolvePackagePath,
  resolveSafeChildPath,
} from '@backstage/backend-plugin-api';
import {
  Entity,
  CompoundEntityRef,
  stringifyEntityRef,
} from '@backstage/catalog-model';
import { Config } from '@backstage/config';
import express from 'express';
import fs from 'fs-extra';
import os from 'node:os';
import createLimiter from 'p-limit';
import path from 'node:path';
import {
  PublisherBase,
  PublishRequest,
  PublishResponse,
  ReadinessResponse,
  TechDocsMetadata,
} from './types';
import {
  getFileTreeRecursively,
  getHeadersForFileExtension,
  lowerCaseEntityTripletInStoragePath,
} from './helpers';
import { ForwardedError, NotAllowedError } from '@backstage/errors';

async function validateNoExternalSymlinks(
  dir: string,
  root: string,
): Promise<void> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) {
      if (!isChildPath(root, fullPath)) {
        throw new NotAllowedError(
          `Symlink at ${fullPath} points outside the output directory`,
        );
      }
    }
    if (entry.isDirectory()) {
      await validateNoExternalSymlinks(fullPath, root);
    }
  }
}

/**
 * Lists the entries below a directory by relative path, without following
 * symlinks: a symlink is listed as a single entry and its target is never
 * read. Directories are included, so that empty ones are listed too.
 */
async function listEntries(
  root: string,
): Promise<Map<string, 'file' | 'directory'>> {
  const entries = new Map<string, 'file' | 'directory'>();
  const visit = async (dir: string) => {
    for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      const relPath = path.relative(root, fullPath);
      if (entry.isDirectory()) {
        entries.set(relPath, 'directory');
        await visit(fullPath);
      } else {
        entries.set(relPath, 'file');
      }
    }
  };
  await visit(root);
  return entries;
}

/**
 * Lists the entries of a generated site by relative path, the way they are
 * published: symlinks, which have been checked to point within the site,
 * are listed as what they point to, so that the published site contains no
 * symlinks. Symlinks that point to nothing are skipped, and entries that
 * are neither files nor directories are rejected.
 */
async function listSiteEntries(
  root: string,
): Promise<Map<string, 'file' | 'directory'>> {
  const entries = new Map<string, 'file' | 'directory'>();
  const visit = async (dir: string, ancestors: Set<string>) => {
    for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      const relPath = path.relative(root, fullPath);
      if (entry.isSymbolicLink() && !isChildPath(root, fullPath)) {
        throw new NotAllowedError(
          `Symlink at ${fullPath} points outside the output directory`,
        );
      }
      let stat: fs.Stats;
      try {
        stat = await fs.stat(fullPath);
      } catch (error) {
        // Only a symlink that points to nothing is skipped. Any other error
        // fails the publish before the published site is changed.
        if (entry.isSymbolicLink() && error.code === 'ENOENT') {
          continue;
        }
        throw error;
      }
      if (stat.isDirectory()) {
        const realPath = await fs.realpath(fullPath);
        if (ancestors.has(realPath)) {
          throw new NotAllowedError(
            `Symlink at ${fullPath} points to a directory that contains it`,
          );
        }
        entries.set(relPath, 'directory');
        await visit(fullPath, new Set([...ancestors, realPath]));
      } else if (stat.isFile()) {
        entries.set(relPath, 'file');
      } else {
        throw new NotAllowedError(
          `Unsupported file type at ${fullPath}, only files and directories can be published`,
        );
      }
    }
  };
  await visit(root, new Set([await fs.realpath(root)]));
  return entries;
}

function filesOf(entries: Map<string, 'file' | 'directory'>): string[] {
  return [...entries].filter(([, type]) => type === 'file').map(([p]) => p);
}

async function isSameEntry(a: string, b: string): Promise<boolean> {
  const [statA, statB] = await Promise.all([
    fs.lstat(a).catch(() => undefined),
    fs.lstat(b).catch(() => undefined),
  ]);
  return Boolean(
    statA && statB && statA.ino === statB.ino && statA.dev === statB.dev,
  );
}

/**
 * Returns the files listed in the metadata of the site stored in the given
 * directory, or none if it can't be read.
 */
async function readSiteFiles(dir: string): Promise<string[]> {
  try {
    const metadata = await fs.readJson(
      path.join(dir, 'techdocs_metadata.json'),
    );
    return Array.isArray(metadata?.files)
      ? metadata.files
          .filter((f: unknown): f is string => typeof f === 'string')
          .map((f: string) => path.join(...f.split(/[\\/]/)))
          // These paths are only used as cache keys and are never read, so
          // they are checked by name rather than by resolving symlinks
          .filter((f: string) => {
            const rel = path.relative(dir, path.resolve(dir, f));
            return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
          })
      : [];
  } catch {
    return [];
  }
}

/**
 * Returns the path under which an existing entry is stored. On
 * case-insensitive file systems this can differ by case from the path used
 * to look it up.
 */
async function resolveStoredPath(root: string, relPath: string) {
  let resolved = root;
  for (const segment of relPath.split(path.sep)) {
    const lookup = path.join(resolved, segment);
    const names = await fs.readdir(resolved).catch(() => [] as string[]);
    if (names.includes(segment)) {
      resolved = lookup;
      continue;
    }
    const lower = segment.toLocaleLowerCase('en-US');
    let match = lookup;
    for (const name of names) {
      const candidate = path.join(resolved, name);
      if (
        name.toLocaleLowerCase('en-US') === lower &&
        (await isSameEntry(candidate, lookup))
      ) {
        match = candidate;
        break;
      }
    }
    resolved = match;
  }
  return resolved;
}

/**
 * Removes the given stale directories and the directories that contained the
 * given removed files, from the deepest up to, but not including, the root,
 * as long as they are empty and not kept.
 */
async function removeEmptyDirs(
  removedFiles: string[],
  staleDirs: string[],
  root: string,
  isKept: (dir: string) => boolean,
): Promise<void> {
  const dirs = new Set<string>(staleDirs);
  for (const file of removedFiles) {
    for (let dir = path.dirname(file); dir !== root; dir = path.dirname(dir)) {
      if (!dir.startsWith(`${root}${path.sep}`)) {
        break;
      }
      dirs.add(dir);
    }
  }
  const deepestFirst = [...dirs]
    .filter(dir => !isKept(dir))
    .sort((a, b) => b.length - a.length);
  for (const dir of deepestFirst) {
    // Fails if the directory is not empty, which is expected
    await fs.rmdir(dir).catch(() => {});
  }
}

/**
 * Copies the listed entries from one directory to another, copying the
 * content of symlinks rather than the links themselves. Every started
 * operation settles before an error is thrown, so that no write is still
 * running once the copy has failed.
 */
async function copyEntries(
  entries: Map<string, 'file' | 'directory'>,
  from: string,
  to: string,
): Promise<void> {
  // Create the directories first, parents before children
  const dirs = [...entries]
    .filter(([, type]) => type === 'directory')
    .map(([p]) => p)
    .sort((a, b) => a.length - b.length);
  for (const dir of dirs) {
    await fs.mkdir(path.join(to, dir), { recursive: true });
  }
  const limit = createLimiter(10);
  const results = await Promise.allSettled(
    filesOf(entries).map(relPath =>
      limit(async () => {
        const source = path.join(from, relPath);
        const target = path.join(to, relPath);
        // Remove a file previously stored at this path rather than writing
        // over it, so that read-only files can be replaced too
        await fs.remove(target);
        await fs.copyFile(source, target);
      }),
    ),
  );
  const failed = results.find(r => r.status === 'rejected');
  if (failed) {
    throw (failed as PromiseRejectedResult).reason;
  }
}

/**
 * Removes existing paths in the publish directory that would block copying
 * the new site because their type changed: a file where the new site has a
 * directory, or a directory where it has a file. Existing symlinks are
 * removed too, so that copying never writes through them. Returns the
 * removed paths, as they were stored.
 */
async function removeTypeConflicts(
  newEntries: Map<string, 'file' | 'directory'>,
  publishDir: string,
): Promise<string[]> {
  const removed: string[] = [];
  const checked = new Set<string>();
  for (const [relPath, type] of newEntries) {
    const segments = relPath.split(path.sep);
    for (let i = 1; i <= segments.length; i++) {
      const prefix = segments.slice(0, i).join(path.sep);
      if (checked.has(prefix)) {
        continue;
      }
      checked.add(prefix);
      const target = path.join(publishDir, prefix);
      const stat = await fs.lstat(target).catch(() => undefined);
      if (!stat) {
        break;
      }
      const wantsDirectory = i < segments.length || type === 'directory';
      if (stat.isSymbolicLink() || stat.isDirectory() !== wantsDirectory) {
        removed.push(await resolveStoredPath(publishDir, prefix));
        await fs.remove(target);
        break;
      }
    }
  }
  return removed;
}

/**
 * Local publisher which uses the local filesystem to store the generated static files. It uses by default a
 * directory called "static" at the root of techdocs-backend plugin unless a directory has been configured by
 * "techdocs.publisher.local.publishDirectory".
 */
export class LocalPublish implements PublisherBase {
  private readonly legacyPathCasing: boolean;
  private readonly logger: LoggerService;
  private readonly discovery: DiscoveryService;
  private readonly staticDocsDir: string;
  // Publishes in progress, by physical publish directory. Publishes to the same
  // directory run one at a time so that removing stale files from one
  // publish can't delete files that an overlapping publish just copied.
  private readonly publishesInProgress = new Map<string, Promise<void>>();

  constructor(options: {
    logger: LoggerService;
    discovery: DiscoveryService;
    legacyPathCasing: boolean;
    staticDocsDir: string;
  }) {
    this.logger = options.logger;
    this.discovery = options.discovery;
    this.legacyPathCasing = options.legacyPathCasing;
    this.staticDocsDir = options.staticDocsDir;
  }

  static fromConfig(
    config: Config,
    logger: LoggerService,
    discovery: DiscoveryService,
  ): PublisherBase {
    const legacyPathCasing =
      config.getOptionalBoolean(
        'techdocs.legacyUseCaseSensitiveTripletPaths',
      ) || false;

    let staticDocsDir = config.getOptionalString(
      'techdocs.publisher.local.publishDirectory',
    );
    if (!staticDocsDir) {
      try {
        staticDocsDir = resolvePackagePath(
          '@backstage/plugin-techdocs-backend',
          'static/docs',
        );
      } catch (err) {
        // This will most probably never be used.
        // The try/catch is introduced so that techdocs-cli can import @backstage/plugin-techdocs-node
        // on CI/CD without installing techdocs backend plugin.
        staticDocsDir = os.tmpdir();
      }
    }

    return new LocalPublish({
      logger,
      discovery,
      legacyPathCasing,
      staticDocsDir,
    });
  }

  async getReadiness(): Promise<ReadinessResponse> {
    return {
      isAvailable: true,
    };
  }

  private async runExclusive(
    key: string,
    fn: () => Promise<void>,
  ): Promise<void> {
    const previous = this.publishesInProgress.get(key) ?? Promise.resolve();
    const current = previous.catch(() => {}).then(fn);
    this.publishesInProgress.set(key, current);
    try {
      await current;
    } finally {
      if (this.publishesInProgress.get(key) === current) {
        this.publishesInProgress.delete(key);
      }
    }
  }

  async publish({
    entity,
    directory,
  }: PublishRequest): Promise<PublishResponse> {
    const entityNamespace = entity.metadata.namespace ?? 'default';
    let publishDir: string;

    try {
      publishDir = this.staticEntityPathJoin(
        entityNamespace,
        entity.kind,
        entity.metadata.name,
      );
    } catch (error) {
      throw new ForwardedError(
        `Unable to publish TechDocs site for entity: ${stringifyEntityRef(
          entity,
        )}`,
        error,
      );
    }

    if (!fs.existsSync(publishDir)) {
      this.logger.info(`Could not find ${publishDir}, creating the directory.`);
      fs.mkdirSync(publishDir, { recursive: true });
    }

    const staleFiles: string[] = [];
    const renamedFiles: string[] = [];
    let publishedFiles: string[] = [];
    try {
      // The site is removed from and copied into the publish directory, so
      // it must not overlap the directory it is published from
      if (
        isChildPath(directory, publishDir) ||
        isChildPath(publishDir, directory)
      ) {
        throw new NotAllowedError(
          `Cannot publish from ${directory} into ${publishDir}, the directories overlap`,
        );
      }
      await validateNoExternalSymlinks(directory, directory);
      // Key the lock by the physical directory, so that paths that differ
      // only by case share it on case-insensitive file systems.
      const lockKey = fs.realpathSync.native(publishDir);
      await this.runExclusive(lockKey, async () => {
        const existingEntries = await listEntries(publishDir);
        const previousSiteFiles = await readSiteFiles(publishDir);
        const existingFiles = filesOf(existingEntries);
        const newEntries = await listSiteEntries(directory);
        const newFiles = new Set(filesOf(newEntries));
        const conflicts = await removeTypeConflicts(newEntries, publishDir);
        await copyEntries(newEntries, directory, publishDir);
        // Remove files left over from a previous build, the same way the
        // remote storage publishers do, so that removed pages and
        // directories such as _sources/ stop being served.
        const newFilesByLowerCase = new Map(
          [...newFiles].map(f => [f.toLocaleLowerCase('en-US'), f]),
        );
        for (const relPath of existingFiles) {
          const file = path.join(publishDir, relPath);
          if (newFiles.has(relPath)) {
            continue;
          }
          // On case-insensitive file systems, a file renamed only by case
          // replaces the existing file, so the old spelling now names the
          // new file. It isn't removed, but it is reported so that cached
          // copies under the old spelling are invalidated.
          const newMatch = newFilesByLowerCase.get(
            relPath.toLocaleLowerCase('en-US'),
          );
          if (
            newMatch &&
            (await isSameEntry(file, path.join(publishDir, newMatch)))
          ) {
            renamedFiles.push(file);
            continue;
          }
          staleFiles.push(file);
        }
        // Files removed before copying are reported, but not removed again,
        // since a new file or directory may now exist at the same path.
        const isConflict = (file: string) =>
          conflicts.some(c => file === c || file.startsWith(`${c}${path.sep}`));
        // Wait for every removal to settle before failing, so that none
        // is still running once the lock is released.
        const filesToRemove = staleFiles.filter(f => !isConflict(f));
        const removals = await Promise.allSettled(
          filesToRemove.map(f => fs.remove(f)),
        );
        const failed = removals.find(r => r.status === 'rejected');
        if (failed) {
          throw (failed as PromiseRejectedResult).reason;
        }
        // Paths below a removed conflict may now be reached through a new
        // symlink, so they are left alone, as are directories that the new
        // site contains, matched by case too.
        const newDirs = new Set(
          [...newEntries]
            .filter(([, type]) => type === 'directory')
            .map(([p]) => p.toLocaleLowerCase('en-US')),
        );
        const staleDirs = [...existingEntries]
          .filter(([p, type]) => type === 'directory' && !newEntries.has(p))
          .map(([p]) => path.join(publishDir, p));
        await removeEmptyDirs(
          filesToRemove,
          staleDirs,
          publishDir,
          dir =>
            isConflict(dir) ||
            newDirs.has(
              path.relative(publishDir, dir).toLocaleLowerCase('en-US'),
            ),
        );
        // A removed symlink to a directory is listed as a single entry, so
        // the files that the previous site served below it are taken from
        // its metadata instead, so that their cached copies are
        // invalidated too. The symlink's target is never read.
        const removedPaths = new Set([...conflicts, ...staleFiles]);
        const reported = new Set(staleFiles);
        for (const relPath of previousSiteFiles) {
          const file = path.join(publishDir, relPath);
          if (reported.has(file)) {
            continue;
          }
          for (
            let dir = path.dirname(file);
            dir.startsWith(`${publishDir}${path.sep}`);
            dir = path.dirname(dir)
          ) {
            if (removedPaths.has(dir)) {
              staleFiles.push(file);
              reported.add(file);
              break;
            }
          }
        }
        // List the published files before releasing the lock, so that a
        // queued publish to the same directory can't change the result.
        publishedFiles = filesOf(await listEntries(publishDir)).map(f =>
          path.join(publishDir, f),
        );
      });
      this.logger.info(`Published site stored at ${publishDir}`);
    } catch (error) {
      this.logger.debug(
        `Failed to copy docs from ${directory} to ${publishDir}`,
      );
      throw error;
    }

    // Generate publish response.
    const techdocsApiUrl = await this.discovery.getBaseUrl('techdocs');
    // Removed files and the old spellings of renamed files are included so
    // that their cached copies are invalidated too.
    const publishedFilePaths = [
      ...publishedFiles,
      ...staleFiles,
      ...renamedFiles,
    ].map(abs => {
      return abs.split(`${this.staticDocsDir}/`)[1];
    });

    return {
      remoteUrl: `${techdocsApiUrl}/static/docs/${encodeURIComponent(
        entity.metadata.name,
      )}`,
      objects: publishedFilePaths,
    };
  }

  async fetchTechDocsMetadata(
    entityName: CompoundEntityRef,
  ): Promise<TechDocsMetadata> {
    let metadataPath: string;

    try {
      metadataPath = this.staticEntityPathJoin(
        entityName.namespace,
        entityName.kind,
        entityName.name,
        'techdocs_metadata.json',
      );
    } catch (err) {
      throw new ForwardedError(
        `Unexpected entity when fetching metadata: ${stringifyEntityRef(
          entityName,
        )}`,
        err,
      );
    }

    try {
      return await fs.readJson(metadataPath);
    } catch (err) {
      throw new ForwardedError(
        `Unable to read techdocs_metadata.json at ${metadataPath}. Error: ${err}`,
        err,
      );
    }
  }

  docsRouter(): express.Handler {
    const router = express.Router();

    // Redirect middleware ensuring that requests to case-sensitive entity
    // triplet paths are always sent to lower-case versions.
    router.use((req, res, next) => {
      // If legacy path casing is on, let the request immediately continue.
      if (this.legacyPathCasing) {
        return next();
      }

      // Generate a lower-case entity triplet path.
      const [_, namespace, kind, name, ...rest] = req.path.split('/');

      // Ignore non-triplet objects.
      if (!namespace || !kind || !name) {
        return next();
      }

      const newPath = [
        _,
        namespace.toLowerCase(),
        kind.toLowerCase(),
        name.toLowerCase(),
        ...rest,
      ].join('/');

      // If there was no change, then let express.static() handle the request.
      if (newPath === req.path) {
        return next();
      }

      // Otherwise, redirect to the new path.
      return res.redirect(301, req.baseUrl + newPath);
    });
    router.use(
      express.static(this.staticDocsDir, {
        // Handle content-type header the same as all other publishers.
        setHeaders: (res, filePath) => {
          const fileExtension = path.extname(filePath);
          const headers = getHeadersForFileExtension(fileExtension);
          for (const [header, value] of Object.entries(headers)) {
            res.setHeader(header, value);
          }
        },
      }),
    );

    return router;
  }

  async hasDocsBeenGenerated(entity: Entity): Promise<boolean> {
    const namespace = entity.metadata.namespace ?? 'default';

    // Check if the file exists
    try {
      const indexHtmlPath = this.staticEntityPathJoin(
        namespace,
        entity.kind,
        entity.metadata.name,
        'index.html',
      );

      await fs.access(indexHtmlPath, fs.constants.F_OK);

      return true;
    } catch (err) {
      if (err.name === 'NotAllowedError') {
        this.logger.error(
          `Unexpected entity when checking if generated: ${stringifyEntityRef(
            entity,
          )}`,
        );
      }
      return false;
    }
  }

  /**
   * This code will never run in practice. It is merely here to illustrate how
   * to implement this method for other storage providers.
   */
  async migrateDocsCase({
    removeOriginal = false,
    concurrency = 25,
  }): Promise<void> {
    // Iterate through every file in the root of the publisher.
    const files = await getFileTreeRecursively(this.staticDocsDir);
    const limit = createLimiter(concurrency);

    await Promise.all(
      files.map(f =>
        limit(async file => {
          const relativeFile = file.replace(
            `${this.staticDocsDir}${path.sep}`,
            '',
          );
          const newFile = lowerCaseEntityTripletInStoragePath(relativeFile);

          // If all parts are already lowercase, ignore.
          if (relativeFile === newFile) {
            return;
          }

          // Otherwise, copy or move the file.
          await new Promise<void>(resolve => {
            const migrate = removeOriginal ? fs.move : fs.copyFile;
            this.logger.debug(`Migrating ${relativeFile}`);
            migrate(file, newFile, err => {
              if (err) {
                this.logger.warn(
                  `Unable to migrate ${relativeFile}: ${err.message}`,
                );
              }
              resolve();
            });
          });
        }, f),
      ),
    );
  }

  /**
   * Utility wrapper around path.join(), used to control legacy case logic.
   */
  protected staticEntityPathJoin(...allParts: string[]): string {
    let staticEntityPath = this.staticDocsDir;

    allParts
      .map(part => part.split(path.sep))
      .flat()
      .forEach((part, index) => {
        // Respect legacy path casing when operating on namespace, kind, or name.
        if (index < 3) {
          staticEntityPath = resolveSafeChildPath(
            staticEntityPath,
            this.legacyPathCasing ? part : part.toLowerCase(),
          );
          return;
        }

        // Otherwise, respect the provided case.
        staticEntityPath = resolveSafeChildPath(staticEntityPath, part);
      });

    return staticEntityPath;
  }
}
