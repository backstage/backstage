/*
 * Copyright 2023 The Backstage Authors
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

// @ts-check

const path = require('node:path');
const manypkg = require('@manypkg/get-packages');

const fs = require('node:fs');

/**
 * @param {import('@manypkg/get-packages').Packages} repo
 */
function throwIfUndetectedMonorepo(repo) {
  if (repo.tool.type !== 'root') {
    return;
  }
  const message = undetectedMonorepoMessage(repo);
  if (message) {
    throw new Error(message);
  }
}

/**
 * @param {import('@manypkg/get-packages').Packages} repo
 * @returns {string | undefined}
 */
function undetectedMonorepoMessage(repo) {
  const workspacesNote =
    'but no lockfile next to it, so the monorepo tool cannot be detected. ' +
    'Make sure the lockfile (for example yarn.lock, package-lock.json or ' +
    'pnpm-workspace.yaml) is copied along with the workspace.';
  const packageJson = /** @type {{ workspaces?: unknown } | undefined} */ (
    repo.rootPackage?.packageJson
  );
  if (packageJson?.workspaces) {
    return `Detected a package.json with "workspaces" in ${repo.rootDir}, ${workspacesNote}`;
  }
  // When the fallback returns a package nested inside an undetected
  // workspace (for example `packages/backend` copied without the root
  // lockfile), the nearest package.json has no workspaces field. Walk up
  // the ancestors to find the undetected workspace root instead.
  const ancestor = findAncestorWithWorkspaces(repo.rootDir);
  if (ancestor) {
    return `Detected a package.json with "workspaces" in ${ancestor}, ${workspacesNote}`;
  }
  return undefined;
}

/**
 * @param {string} dir
 */
function findAncestorWithWorkspaces(dir) {
  let current = path.dirname(path.resolve(dir));
  for (;;) {
    try {
      const packageJson = JSON.parse(
        fs.readFileSync(path.join(current, 'package.json'), 'utf8'),
      );
      if (packageJson?.workspaces) {
        return current;
      }
    } catch {
      // No (readable) package.json at this level, keep walking up
    }
    const parent = path.dirname(current);
    if (parent === current) {
      return undefined;
    }
    current = parent;
  }
}

/**
 * @typedef ExtendedPackage
 * @type {import('@manypkg/get-packages').Package & { packageJson: { exports?: Record<string, string>, files?: Array<string>, backstage?: { inline?: boolean, role?: string, pluginId?: string } }}} packageJson
 */

/**
 * @typedef PackageMap
 * @type object
 *
 * @property {ExtendedPackage | undefined} root
 * @property {ExtendedPackage[]} list
 * @property {Map<string, ExtendedPackage>} map
 * @property {() => void} clearCache
 * @property {(path: string) => ExtendedPackage | undefined} byPath
 */

// Loads all packages in the monorepo once, and caches the result
module.exports = (function () {
  /** @type {PackageMap | undefined} */
  let result = undefined;
  /** @type {number} */
  let lastLoadAt = 0;

  /** @returns {PackageMap | undefined} */
  return function getPackages(/** @type {string} */ dir) {
    if (result) {
      // Only cache for 5 seconds, to avoid the need to reload ESLint servers
      if (Date.now() - lastLoadAt > 5000) {
        result = undefined;
      } else {
        return result;
      }
    }
    const packages = manypkg.getPackagesSync(dir);
    if (!packages) {
      return undefined;
    }
    throwIfUndetectedMonorepo(packages);
    result = {
      map: new Map(packages.packages.map(pkg => [pkg.packageJson.name, pkg])),
      list: packages.packages,
      root: packages.rootPackage,
      byPath(filePath) {
        return packages.packages.find(
          pkg => !path.relative(pkg.dir, filePath).startsWith('..'),
        );
      },
      clearCache() {
        result = undefined;
      },
    };
    lastLoadAt = Date.now();
    return result;
  };
})();
