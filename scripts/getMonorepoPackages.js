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

/**
 * Shared wrapper around `getPackages` from `@manypkg/get-packages` that
 * fails clearly when the monorepo tool cannot be detected, instead of
 * silently falling back to a single "root" tool that hides all workspace
 * packages (which happens, for example, when a workspace is copied without
 * its lockfile).
 */

const fs = require('node:fs');
const path = require('node:path');
const { getPackages } = require('@manypkg/get-packages');

/**
 * @param {string} dir
 * @returns {string | undefined}
 */
function findAncestorWithWorkspaces(dir) {
  let current = path.dirname(path.resolve(dir));
  for (;;) {
    try {
      const packageJson = JSON.parse(
        fs.readFileSync(path.join(current, 'package.json'), 'utf8'),
      );
      if (packageJson && packageJson.workspaces) {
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
 * @param {string} dir
 * @returns {Promise<import('@manypkg/get-packages').Packages>}
 */
async function getPackagesChecked(dir) {
  const repo = await getPackages(dir);
  if (repo.tool && typeof repo.tool === 'object' && repo.tool.type === 'root') {
    const message = undetectedMonorepoMessage(repo);
    if (message) {
      throw new Error(message);
    }
  }
  return repo;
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
  const packageJson = repo.rootPackage?.packageJson;
  if (packageJson && packageJson.workspaces) {
    return `Detected a package.json with "workspaces" in ${repo.rootDir}, ${workspacesNote}`;
  }
  const ancestor = findAncestorWithWorkspaces(repo.rootDir);
  if (ancestor) {
    return `Detected a package.json with "workspaces" in ${ancestor}, ${workspacesNote}`;
  }
  return undefined;
}

module.exports = { getPackagesChecked };
