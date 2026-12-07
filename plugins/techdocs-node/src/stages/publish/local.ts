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
import { randomUUID } from 'node:crypto';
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
 * The directory, inside the publish directory, where sites are assembled
 * before they replace the published site. Its name starts with a dot so
 * that it is never served.
 */
const STAGING_DIR_NAME = '.techdocs-staging';

/**
 * Entries in the staging directory older than this are left over from
 * publishes that didn't finish, and are removed.
 */
const STAGING_MAX_AGE_MS = 24 * 60 * 60 * 1000;

/**
 * Lists the entries below a directory by relative path, without following
 * symlinks: a symlink is listed as a single entry and its target is never
 * read.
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
  if (await fs.pathExists(root)) {
    await visit(root);
  }
  return entries;
}

/**
 * Lists the entries of a generated site by relative path, the way they are
 * published: symlinks, which must point within the site, are listed as what
 * they point to, so that the published site contains no symlinks. Symlinks
 * that point to nothing are skipped, and entries that are neither files nor
 * directories are rejected.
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
        // Only a symlink that points to nothing is skipped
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

/**
 * Copies the listed entries of a generated site into a new directory. Every
 * started copy settles before an error is thrown, so that nothing is still
 * being written once the copy has failed.
 */
async function copySite(
  entries: Map<string, 'file' | 'directory'>,
  from: string,
  to: string,
): Promise<void> {
  await fs.mkdir(to, { recursive: true });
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
      limit(() =>
        fs.copyFile(path.join(from, relPath), path.join(to, relPath)),
      ),
    ),
  );
  const failed = results.find(r => r.status === 'rejected');
  if (failed) {
    throw (failed as PromiseRejectedResult).reason;
  }
}

/**
 * Returns the files listed in the metadata of the site stored in the given
 * directory, or none if it can't be read. These paths are only used to
 * invalidate cached copies, so they are checked by name rather than by
 * resolving symlinks.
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
 * Renames a directory, retrying for a short while if the file system reports
 * it as busy, which happens on Windows while files in it are open.
 */
async function renameWithRetry(from: string, to: string): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      await fs.rename(from, to);
      return;
    } catch (error) {
      const busy = ['EPERM', 'EBUSY', 'EACCES'].includes(error.code);
      if (!busy || attempt >= 10) {
        throw error;
      }
      await new Promise(resolve => setTimeout(resolve, attempt * 50));
    }
  }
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
  // Publishes in progress, by physical publish directory. Publishes of the
  // same site run one at a time, so that they never replace it at once.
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

  /** Removes a directory, logging rather than throwing if that fails. */
  private async removeQuietly(dir: string): Promise<void> {
    await fs
      .rm(dir, { recursive: true, force: true })
      .catch(e => this.logger.warn(`Failed to remove ${dir}: ${e.message}`));
  }

  /**
   * Removes entries in the staging directory that were left over by
   * publishes that didn't finish. Entry names start with the time they were
   * created, so that entries that other publishes are still using are kept.
   */
  private async removeStaleStagingEntries(stagingRoot: string): Promise<void> {
    const names = await fs.readdir(stagingRoot).catch(() => [] as string[]);
    const cutoff = Date.now() - STAGING_MAX_AGE_MS;
    for (const name of names) {
      const createdAt = Number(name.split('-')[0]);
      if (Number.isFinite(createdAt) && createdAt < cutoff) {
        await this.removeQuietly(path.join(stagingRoot, name));
      }
    }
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

    const stagingRoot = path.join(this.staticDocsDir, STAGING_DIR_NAME);
    let previousFiles: string[] = [];
    let publishedFiles: string[] = [];
    try {
      // The site is assembled next to the published site, so the directory
      // it is published from must not overlap either of them
      if (isChildPath(stagingRoot, publishDir)) {
        throw new NotAllowedError(
          `Cannot publish into ${publishDir}, which is reserved for staging`,
        );
      }
      for (const target of [publishDir, stagingRoot]) {
        if (isChildPath(directory, target) || isChildPath(target, directory)) {
          throw new NotAllowedError(
            `Cannot publish from ${directory} into ${target}, the directories overlap`,
          );
        }
      }
      await validateNoExternalSymlinks(directory, directory);
      await this.removeStaleStagingEntries(stagingRoot);

      // Key the lock by the physical parent directory and the lower-cased
      // site name, so that paths that differ only by case share it on
      // case-insensitive file systems. The site directory itself is briefly
      // missing while it is replaced, so it isn't used for the key.
      await fs.mkdir(path.dirname(publishDir), { recursive: true });
      const lockKey = path.join(
        fs.realpathSync.native(path.dirname(publishDir)),
        path.basename(publishDir).toLocaleLowerCase('en-US'),
      );
      await this.runExclusive(lockKey, async () => {
        if (!(await fs.pathExists(publishDir))) {
          this.logger.info(
            `Could not find ${publishDir}, creating the directory.`,
          );
          await fs.mkdir(publishDir, { recursive: true });
        }
        const newEntries = await listSiteEntries(directory);

        // Assemble the new site in a staging directory, so that a failed
        // publish leaves the published site as it was
        const id = `${Date.now()}-${randomUUID()}`;
        const stagingDir = path.join(stagingRoot, id);
        const retiredDir = path.join(stagingRoot, `${id}-previous`);
        try {
          await copySite(newEntries, directory, stagingDir);

          // Files of the previous site, including those served through
          // symlinks that earlier versions published, so that their cached
          // copies are invalidated too
          previousFiles = [
            ...new Set([
              ...filesOf(await listEntries(publishDir)),
              ...(await readSiteFiles(publishDir)),
            ]),
          ].map(f => path.join(publishDir, f));

          // Replace the published site with the new one. Requests made
          // between the two renames find no site.
          await renameWithRetry(publishDir, retiredDir);
          try {
            await renameWithRetry(stagingDir, publishDir);
          } catch (error) {
            try {
              await renameWithRetry(retiredDir, publishDir);
            } catch (restoreError) {
              // Keep the previous site, so that it can be restored by hand
              throw new ForwardedError(
                `Failed to replace the site at ${publishDir}, and to restore the previous site, which is kept at ${retiredDir}: ${restoreError.message}`,
                error,
              );
            }
            throw error;
          }
          await this.removeQuietly(retiredDir);
        } finally {
          // The staging directory is gone once the new site is in place
          await this.removeQuietly(stagingDir);
        }
        publishedFiles = filesOf(newEntries).map(f => path.join(publishDir, f));
      });
      this.logger.info(`Published site stored at ${publishDir}`);
    } catch (error) {
      this.logger.debug(
        `Failed to publish docs from ${directory} to ${publishDir}`,
      );
      throw error;
    }

    // Generate publish response. Files of the previous site are included so
    // that cached copies of removed files, and of files renamed only by
    // case, are invalidated too.
    const techdocsApiUrl = await this.discovery.getBaseUrl('techdocs');
    const publishedFilePaths = [
      ...new Set([...publishedFiles, ...previousFiles]),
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

    // Sites being assembled are never served. Static file serving still
    // serves files within dot-directories, so they are excluded here.
    const stagingRoot = path.join(this.staticDocsDir, STAGING_DIR_NAME);
    router.use(async (req, res, next) => {
      let firstSegment: string;
      try {
        // Normalize the path the way static file serving resolves it, so
        // that dot segments, repeated slashes and backslashes can't hide
        // the staging directory
        const decodedPath = decodeURIComponent(req.path).replace(/\\/g, '/');
        firstSegment =
          path.posix
            .normalize(`/${decodedPath}`)
            .split('/')
            .find(segment => segment !== '') ?? '';
      } catch {
        return res.status(400).end();
      }
      if (
        firstSegment.toLocaleLowerCase('en-US') ===
        STAGING_DIR_NAME.toLocaleLowerCase('en-US')
      ) {
        return res.status(404).end();
      }
      // File systems that ignore case can accept other spellings of the
      // name too, so the directory that the request resolves to is compared
      // with the staging directory itself
      if (firstSegment.startsWith('.')) {
        const [requested, staging] = await Promise.all([
          fs
            .stat(path.join(this.staticDocsDir, firstSegment))
            .catch(() => undefined),
          fs.stat(stagingRoot).catch(() => undefined),
        ]);
        if (
          requested &&
          staging &&
          requested.ino === staging.ino &&
          requested.dev === staging.dev
        ) {
          return res.status(404).end();
        }
      }
      return next();
    });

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
    const stagingRoot = path.join(this.staticDocsDir, STAGING_DIR_NAME);
    const files = (await getFileTreeRecursively(this.staticDocsDir)).filter(
      f => !isChildPath(stagingRoot, f),
    );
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
