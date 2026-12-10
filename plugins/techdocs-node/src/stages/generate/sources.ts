/*
 * Copyright 2026 The Backstage Authors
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

import fs from 'fs-extra';
import path from 'node:path';
import { Minimatch } from 'minimatch';
import { isChildPath, LoggerService } from '@backstage/backend-plugin-api';

/**
 * Name of the directory, relative to the generated site root, that holds
 * preserved documentation sources.
 *
 * @public
 */
export const TECHDOCS_SOURCES_DIR = '_sources';

/**
 * Name of the manifest file written to the root of the sources directory.
 *
 * @public
 */
export const TECHDOCS_SOURCES_MANIFEST = 'manifest.json';

/**
 * Options for {@link preserveTechDocsSources}.
 *
 * @public
 */
export type PreserveTechDocsSourcesOptions = {
  /** The prepared directory that the site was generated from. */
  inputDir: string;
  /** The generated site directory. Sources are written to `_sources/` inside it. */
  outputDir: string;
  logger: LoggerService;
  /**
   * Glob patterns for files to leave out, in addition to the built-in
   * excludes. Patterns are matched against paths relative to the input
   * directory. Patterns without a slash match a file or directory name at
   * any depth, for example `*.png` or `build`, and a leading slash anchors a
   * pattern to the input directory root, for example `/README.md`.
   */
  excludes?: string[];
  /**
   * Files, relative to the input directory, to store alongside the docs
   * directory. Defaults to `['README.md']`.
   */
  additionalFiles?: string[];
  /**
   * The documentation engine that generated the site, recorded in the
   * manifest. Defaults to the engine recorded in `techdocs_metadata.json`.
   */
  engine?: string;
  /** The etag of the prepared source tree, recorded in the manifest. */
  etag?: string;
  /**
   * The docs directory, relative to the input directory. Defaults to `docs`.
   * Use the value from the engine's {@link GeneratorBase.getSourceLayout}.
   */
  docsDir?: string;
  /**
   * Returns true for files in the docs directory to leave out, in addition
   * to the built-in and configured excludes. Called for each file, with its
   * path relative to the docs directory. Pass the engine's
   * {@link GeneratorSourceLayout.isExcluded} to leave out the same files that
   * the generated site leaves out.
   */
  isDocsExcluded?: (relPath: string) => boolean;
};

/**
 * Files and directories that are never stored, whichever engine built the
 * site: hidden files and directories, and common build and dependency
 * folders.
 */
const BUILT_IN_EXCLUDES = ['.*', 'node_modules', '__pycache__', '*.pyc'];

/** @internal */
export function createSourceExcludeMatcher(
  excludes: string[] = [],
): (relPath: string, exemptPrefix?: string) => boolean {
  // Patterns starting with a slash are anchored to the input directory root.
  const toMatcher = (pattern: string) =>
    pattern.startsWith('/')
      ? new Minimatch(pattern.slice(1), { dot: true })
      : new Minimatch(pattern, { dot: true, matchBase: true });
  const builtInMatchers = BUILT_IN_EXCLUDES.map(toMatcher);
  const configuredMatchers = excludes.map(toMatcher);
  return (relPath, exemptPrefix) => {
    const segments = relPath.split('/');
    // The built-in excludes don't apply to the exempt prefix, such as the
    // docs directory itself, so that a docs directory like `.docs` is not
    // excluded as a hidden directory.
    const exemptDepth = exemptPrefix ? exemptPrefix.split('/').length : 0;
    // Check every ancestor so that excluding a directory also excludes its
    // contents, for example when an additional file lives inside it.
    return segments.some((_, i) => {
      const prefix = segments.slice(0, i + 1).join('/');
      return (
        configuredMatchers.some(m => m.match(prefix)) ||
        (i >= exemptDepth && builtInMatchers.some(m => m.match(prefix)))
      );
    });
  };
}

/**
 * Returns true if any segment of the relative path, from the root down, is a
 * symbolic link. Missing segments end the check.
 */
async function passesThroughSymlink(
  root: string,
  relPath: string,
): Promise<boolean> {
  let current = root;
  for (const segment of relPath.split('/')) {
    current = path.join(current, segment);
    const stat = await fs.lstat(current).catch(() => undefined);
    if (!stat) {
      return false;
    }
    if (stat.isSymbolicLink()) {
      return true;
    }
  }
  return false;
}

async function walk(
  root: string,
  relDir: string,
  skip: (relPath: string, isDir: boolean) => boolean,
): Promise<string[]> {
  const files: string[] = [];
  const entries = await fs.readdir(path.join(root, relDir), {
    withFileTypes: true,
  });
  for (const entry of entries) {
    const relPath = relDir ? `${relDir}/${entry.name}` : entry.name;
    // Symbolic links are never followed, to avoid storing content from
    // outside the prepared directory.
    if (entry.isSymbolicLink()) {
      continue;
    }
    if (entry.isDirectory()) {
      if (!skip(relPath, true)) {
        files.push(...(await walk(root, relPath, skip)));
      }
    } else if (entry.isFile() && !skip(relPath, false)) {
      files.push(relPath);
    }
  }
  return files;
}

/**
 * Copies documentation sources into the `_sources/` directory of a generated
 * TechDocs site and writes a `manifest.json` index of the stored files.
 *
 * Hidden files and directories, symbolic links, and common build and
 * dependency folders are never stored. To also leave out the files that the
 * engine leaves out of the generated site, pass the engine's exclusion check
 * as `isDocsExcluded`.
 *
 * @public
 */
export async function preserveTechDocsSources(
  options: PreserveTechDocsSourcesOptions,
): Promise<void> {
  const { inputDir, outputDir, logger, engine, etag } = options;
  // Resolve the input directory itself, so that a symbolic link given as the
  // input directory is followed once and every check below runs against the
  // real directory. Symbolic links inside it are still never followed.
  const resolvedInputDir = await fs
    .realpath(path.resolve(inputDir))
    .catch(() => path.resolve(inputDir));

  // Remove sources from an earlier run in the same output directory, even
  // if no sources end up being stored this time.
  const sourcesDir = path.join(outputDir, TECHDOCS_SOURCES_DIR);
  await fs.remove(sourcesDir);

  const metadataPath = path.join(outputDir, 'techdocs_metadata.json');
  const metadata = (await fs.pathExists(metadataPath))
    ? await fs.readJson(metadataPath)
    : undefined;

  // Replaces the sources in the site's file list, which is used to
  // invalidate cached objects after publishing. Sources from an earlier run
  // in the same output directory were removed above but may still be listed.
  const updateMetadataFiles = async (sourceFiles: string[]) => {
    if (!metadata) {
      return;
    }
    const siteFiles = ((metadata.files ?? []) as string[]).filter(
      f => f.split(/[\\/]/)[0] !== TECHDOCS_SOURCES_DIR,
    );
    metadata.files = [...new Set([...siteFiles, ...sourceFiles])];
    await fs.writeJson(metadataPath, metadata);
  };

  const docsDir = options.docsDir || 'docs';
  const docsSource = path.resolve(resolvedInputDir, docsDir);
  if (!isChildPath(resolvedInputDir, docsSource)) {
    logger.warn(
      'Skipping source storage: docs_dir resolves outside the input directory',
    );
    await updateMetadataFiles([]);
    return;
  }
  if (docsSource === resolvedInputDir) {
    logger.warn(
      'Skipping source storage: docs_dir resolves to the input directory, which may contain non-documentation files',
    );
    await updateMetadataFiles([]);
    return;
  }
  const docsDirRel = path
    .relative(resolvedInputDir, docsSource)
    .split(path.sep)
    .join('/');

  const isExcluded = createSourceExcludeMatcher(options.excludes);
  const isDocsExcluded = options.isDocsExcluded ?? (() => false);

  // The docs walk never follows symbolic links, so docs_dir must not pass
  // through one either, whether it is the directory itself or a parent.
  if (await passesThroughSymlink(resolvedInputDir, docsDirRel)) {
    logger.warn(
      'Skipping source storage: docs_dir passes through a symbolic link, which is not supported',
    );
    await updateMetadataFiles([]);
    return;
  }

  await fs.ensureDir(sourcesDir);
  const stored = new Set<string>();

  const docsStat = await fs.lstat(docsSource).catch(() => undefined);
  if (docsStat?.isDirectory()) {
    const docFiles = await walk(
      docsSource,
      '',
      // The engine's check is applied to files only, because engines may
      // publish a file inside a directory that they otherwise leave out.
      (relPath, isDir) =>
        isExcluded(`${docsDirRel}/${relPath}`, docsDirRel) ||
        (!isDir && isDocsExcluded(relPath)),
    );
    for (const relPath of docFiles) {
      const target = `${docsDirRel}/${relPath}`;
      await fs.copy(
        path.join(docsSource, relPath),
        path.join(sourcesDir, target),
      );
      stored.add(target);
    }
  }

  for (const entry of options.additionalFiles ?? ['README.md']) {
    const source = path.resolve(resolvedInputDir, entry);
    if (!isChildPath(resolvedInputDir, source) || source === resolvedInputDir) {
      logger.warn(
        `Skipping additional source file '${entry}': path resolves outside the input directory`,
      );
      continue;
    }
    const relPath = path
      .relative(resolvedInputDir, source)
      .split(path.sep)
      .join('/');
    if (relPath === TECHDOCS_SOURCES_MANIFEST) {
      logger.warn(
        `Skipping additional source file '${entry}': the name is reserved for the sources manifest`,
      );
      continue;
    }
    // Files inside the docs directory must also pass the rules the docs
    // walk applies, so that pages the site excludes are never stored.
    const docsRelPath = relPath.startsWith(`${docsDirRel}/`)
      ? relPath.slice(docsDirRel.length + 1)
      : undefined;
    if (
      stored.has(relPath) ||
      isExcluded(relPath, docsRelPath !== undefined ? docsDirRel : undefined) ||
      (docsRelPath !== undefined && isDocsExcluded(docsRelPath))
    ) {
      continue;
    }
    let stat;
    try {
      stat = await fs.lstat(source);
    } catch {
      continue; // Missing additional files are silently skipped
    }
    if (
      !stat.isFile() ||
      (await passesThroughSymlink(resolvedInputDir, relPath))
    ) {
      logger.warn(
        `Skipping additional source file '${entry}': only regular files are supported`,
      );
      continue;
    }
    await fs.copy(source, path.join(sourcesDir, relPath));
    stored.add(relPath);
  }

  const storedFiles = [...stored].sort();
  const recordedEngine = engine ?? metadata?.engine;

  await fs.writeJson(path.join(sourcesDir, TECHDOCS_SOURCES_MANIFEST), {
    generatedAt: Date.now(),
    ...(recordedEngine && { engine: recordedEngine }),
    docsDir: docsDirRel,
    ...(etag && { etag }),
    files: storedFiles,
  });

  await updateMetadataFiles(
    [...storedFiles, TECHDOCS_SOURCES_MANIFEST].map(f =>
      path.join(TECHDOCS_SOURCES_DIR, ...f.split('/')),
    ),
  );

  logger.info(`Preserved ${stored.size} source files in ${sourcesDir}`);
}
