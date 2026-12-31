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
import { isDeepStrictEqual } from 'node:util';
import { resolve as resolvePath, sep as pathSep } from 'node:path';
import {
  Document,
  isMap,
  isScalar,
  parseAllDocuments,
  parseDocument,
} from 'yaml';
import { copyPnpmWorkspaceFiles } from '../pnpmWorkspaceFiles';

const LOCKFILE = 'pnpm-lock.yaml';
const WORKSPACE_FILE = 'pnpm-workspace.yaml';
const DEPENDENCY_FIELDS = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
];

// Keeps the formatting that pnpm writes as far as possible
const STRINGIFY_OPTIONS = { lineWidth: 0, flowCollectionPadding: false };

/**
 * Prepares a dist workspace that was created from a pnpm workspace, so that
 * `pnpm install --frozen-lockfile` works in it. The lockfile and
 * `pnpm-workspace.yaml` must already be copied into the dist workspace.
 *
 * - The lockfile entries of bundled packages are emptied, since their
 *   dependencies are removed from their `package.json` in the dist workspace.
 * - The lockfile entries of the workspace packages that are not copied into
 *   the dist workspace are removed. A frozen install fails on such an entry
 *   when its directory exists, as the root of a Backstage installation in a
 *   subdirectory does when its packages are copied. The dist workspace holds
 *   every local package that a copied one depends on outside of its
 *   `devDependencies`, so only a development dependency or the root
 *   `package.json` can still link to a removed one. pnpm installs such a
 *   lockfile and creates that link to the missing directory, which a
 *   production install leaves out.
 * - The patch files that `patchedDependencies` points at, and the pnpmfiles,
 *   are copied. Patch files outside of the workspace root are copied into
 *   `patches`, and pnpmfiles outside of it into the root of the dist
 *   workspace, and the settings are changed to point at the copies. A
 *   pnpmfile that loads other local files fails, since those are not copied.
 *
 * Returns the files that were written, relative to the dist workspace.
 */
export async function preparePnpmDistWorkspace(options: {
  workspaceRootDir: string;
  targetDir: string;
  bundledPackageDirs: string[];
  logger?: { log(msg: string): void };
}): Promise<string[]> {
  const { workspaceRootDir, targetDir, bundledPackageDirs, logger } = options;
  const files = new Array<string>();

  const lockfilePath = resolvePath(targetDir, LOCKFILE);
  if (await fs.pathExists(lockfilePath)) {
    const removed = await pruneLockfileImporters(
      lockfilePath,
      targetDir,
      bundledPackageDirs,
    );
    if (removed.length > 0) {
      const shown = removed.slice(0, 5).join(', ');
      const more = removed.length > 5 ? ` and ${removed.length - 5} more` : '';
      logger?.log(
        `Removed ${removed.length} workspace ${
          removed.length === 1 ? 'project' : 'projects'
        } that the dist workspace doesn't contain from its ${LOCKFILE}: ${shown}${more}`,
      );
    }
    files.push(LOCKFILE);
  }

  const workspaceFilePath = resolvePath(targetDir, WORKSPACE_FILE);
  if (!(await fs.pathExists(workspaceFilePath))) {
    return files;
  }
  files.push(WORKSPACE_FILE);

  const doc = parseDocument(await fs.readFile(workspaceFilePath, 'utf8'));
  const settings = (doc.toJS() ?? {}) as {
    patchedDependencies?: unknown;
    pnpmfile?: unknown;
  };
  let changed = false;

  // A patch is applied through a file, so the files come along with the
  // setting that names them. The checksum of the pnpmfiles is part of the
  // lockfile.
  const copied = await copyPnpmWorkspaceFiles({
    workspaceRootDir,
    targetDir,
    settings,
    targetName: 'the dist workspace',
  });
  // The frozen install of the dist workspace would fail on a missing patch
  // file anyway, but only later and without naming it
  if (copied.missingPatches.length > 0) {
    throw new Error(
      `The patch files of ${copied.missingPatches
        .map(({ name, path }) => `${name} at ${path}`)
        .join(', ')} were not found, so the dist workspace can't be installed`,
    );
  }
  files.push(...copied.files);
  for (const [name, path] of Object.entries(copied.patchedDependencies)) {
    // Newer pnpm versions also accept the entries in a `rules` field, and an
    // entry with the path in a `path` field
    const entryPath = ['patchedDependencies', name];
    if (isMap(doc.getIn(['patchedDependencies', 'rules']))) {
      entryPath.splice(1, 0, 'rules');
    }
    if (isMap(doc.getIn(entryPath))) {
      entryPath.push('path');
    }
    if (doc.getIn(entryPath) !== path) {
      doc.setIn(entryPath, path);
      changed = true;
    }
  }
  if (
    copied.pnpmfile !== undefined &&
    !isDeepStrictEqual(copied.pnpmfile, settings.pnpmfile)
  ) {
    doc.set('pnpmfile', copied.pnpmfile);
    changed = true;
  }

  if (changed) {
    await fs.writeFile(workspaceFilePath, doc.toString(STRINGIFY_OPTIONS));
  }
  return files;
}

/**
 * Puts back the dependency ranges from the source `package.json` that
 * `pnpm pack` replaced, such as `workspace:^` and `catalog:`. The dist
 * workspace is a pnpm workspace with the same catalogs, so the source ranges
 * resolve there and match the lockfile.
 */
export async function restorePnpmDependencyRanges(
  packageJsonPath: string,
  sourcePackageJson: object,
): Promise<void> {
  const packageJson = await fs.readJson(packageJsonPath);
  for (const field of DEPENDENCY_FIELDS) {
    const ranges = (sourcePackageJson as Record<string, unknown>)[field];
    if (ranges) {
      packageJson[field] = ranges;
    } else {
      delete packageJson[field];
    }
  }
  await fs.writeJson(packageJsonPath, packageJson, { spaces: 2 });
}

/**
 * Empties the lockfile entries of bundled packages, and removes the entries
 * of workspace projects that the dist workspace doesn't contain. Returns the
 * directories of the removed projects.
 */
async function pruneLockfileImporters(
  lockfilePath: string,
  targetDir: string,
  bundledPackageDirs: string[],
): Promise<string[]> {
  const bundledDirs = new Set(bundledPackageDirs.map(toPosixPath));
  const removed = new Set<string>();

  // A lockfile can have a separate document for the package manager itself
  const docs = parseAllDocuments(await fs.readFile(lockfilePath, 'utf8'));
  let changed = false;
  for (const doc of docs) {
    if (!(doc instanceof Document)) {
      continue;
    }
    const importers = doc.get('importers');
    if (!isMap(importers)) {
      continue;
    }
    for (const item of [...importers.items]) {
      const dir = String(isScalar(item.key) ? item.key.value : item.key);
      if (bundledDirs.has(dir)) {
        item.value = doc.createNode({});
        changed = true;
      } else if (
        dir !== '.' &&
        !(await fs.pathExists(resolvePath(targetDir, dir, 'package.json')))
      ) {
        importers.delete(item.key);
        removed.add(dir);
        changed = true;
      }
    }
  }

  if (changed) {
    await fs.writeFile(
      lockfilePath,
      // pnpm separates the documents with an empty line
      docs.map(doc => doc.toString(STRINGIFY_OPTIONS)).join('\n'),
    );
  }
  return Array.from(removed);
}

function toPosixPath(path: string) {
  return path.split(pathSep).join('/');
}
