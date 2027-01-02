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

/**
 * @typedef ExtendedPackage
 * @type {import('@manypkg/get-packages').Package & { packageJson: { exports?: Record<string, string>, files?: Array<string>, packageManager?: string, backstage?: { inline?: boolean, role?: string, pluginId?: string } }}} packageJson
 */

/**
 * @typedef PackageMap
 * @type object
 *
 * @property {ExtendedPackage} root
 * @property {ExtendedPackage[]} list
 * @property {Map<string, ExtendedPackage>} map
 * @property {() => void} clearCache
 * @property {(path: string) => ExtendedPackage | undefined} byPath Finds the package with the deepest directory that contains the path
 */

/**
 * Creates a function that finds the package that a path belongs to, which is
 * the package with the deepest directory that contains the path.
 *
 * @param {ExtendedPackage[]} pkgs
 * @returns {(filePath: string) => ExtendedPackage | undefined}
 */
function createPathLookup(pkgs) {
  // Windows paths are case-insensitive, and the drive letter casing in
  // particular varies between tools.
  const toKey =
    process.platform === 'win32'
      ? (/** @type {string} */ p) => p.toLowerCase()
      : (/** @type {string} */ p) => p;

  /** @type {Map<string, ExtendedPackage>} */
  const byDir = new Map(pkgs.map(pkg => [toKey(path.resolve(pkg.dir)), pkg]));
  // This lookup runs for every linted file and often for every import in
  // those files, so the result is cached for each visited directory.
  /** @type {Map<string, ExtendedPackage | undefined>} */
  const dirCache = new Map();

  return function byPath(filePath) {
    /** @type {string[]} */
    const visited = [];
    /** @type {ExtendedPackage | undefined} */
    let found = undefined;

    // The path itself may be a package directory, so start the walk there
    let dir = toKey(path.resolve(filePath));
    for (;;) {
      if (dirCache.has(dir)) {
        found = dirCache.get(dir);
        break;
      }
      visited.push(dir);
      found = byDir.get(dir);
      const parent = path.dirname(dir);
      if (found || parent === dir) {
        break;
      }
      dir = parent;
    }

    // The first entry may be a file path, which is not worth caching
    for (let i = 1; i < visited.length; i++) {
      dirCache.set(visited[i], found);
    }
    return found;
  };
}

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
    result = {
      map: new Map(packages.packages.map(pkg => [pkg.packageJson.name, pkg])),
      list: packages.packages,
      root: packages.root,
      byPath: createPathLookup(packages.packages),
      clearCache() {
        result = undefined;
      },
    };
    lastLoadAt = Date.now();
    return result;
  };
})();
