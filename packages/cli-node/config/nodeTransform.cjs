/*
 * Copyright 2024 The Backstage Authors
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

const { transformSync } = require('@swc/core');
const { addHook } = require('pirates');
const { Module } = require('node:module');

// This hooks into module resolution and overrides imports of packages that
// exist in the linked workspace to instead be resolved from the linked workspace.
if (process.env.BACKSTAGE_CLI_LINKED_WORKSPACE) {
  const { join: joinPath, dirname, resolve } = require('node:path');
  const fs = require('node:fs');
  const { getPackagesSync } = require('@manypkg/get-packages');
  const findAncestorWithWorkspaces = dir => {
    let current = dirname(resolve(dir));
    for (;;) {
      try {
        const packageJson = JSON.parse(
          fs.readFileSync(joinPath(current, 'package.json'), 'utf8'),
        );
        if (packageJson && packageJson.workspaces) {
          return current;
        }
      } catch {
        // No (readable) package.json at this level, keep walking up
      }
      const parent = dirname(current);
      if (parent === current) {
        return undefined;
      }
      current = parent;
    }
  };
  const repo = getPackagesSync(process.env.BACKSTAGE_CLI_LINKED_WORKSPACE);
  const { packages: linkedPackages, rootPackage: linkedRoot } = repo;
  // @manypkg/get-packages falls back to a single "root" tool when it cannot
  // detect the monorepo tool, for example when there is no lockfile next to
  // a workspace root package.json. Fail loudly instead of linking nothing.
  // Also fail when the fallback returns a nested package whose workspace
  // root declares workspaces but has no lockfile.
  const undetectedMessage = workspacesRoot =>
    `Detected a package.json with "workspaces" in ${workspacesRoot}, but no lockfile next to it, so the monorepo tool cannot be detected. Make sure the lockfile (for example yarn.lock, package-lock.json or pnpm-workspace.yaml) is copied along with the workspace.`;
  if (repo.tool.type === 'root') {
    const rootWorkspaces = /** @type {{ workspaces?: unknown }} */ (
      linkedRoot?.packageJson
    )?.workspaces;
    if (rootWorkspaces) {
      throw new Error(undetectedMessage(repo.rootDir));
    }
    const ancestor = findAncestorWithWorkspaces(repo.rootDir);
    if (ancestor) {
      throw new Error(undetectedMessage(ancestor));
    }
  }
  if (!linkedRoot) {
    throw new Error(
      `No root package.json found in linked workspace: ${process.env.BACKSTAGE_CLI_LINKED_WORKSPACE}`,
    );
  }

  // Matches all packages in the linked workspaces, as well as sub-path exports from them
  const replacementRegex = new RegExp(
    `^(?:${linkedPackages
      .map(pkg => pkg.packageJson.name)
      .join('|')})(?:/.*)?$`,
  );

  const origLoad = Module._load;
  Module._load = function requireHook(request, parent) {
    if (!replacementRegex.test(request)) {
      return origLoad.call(this, request, parent);
    }

    // The package import that we're overriding will always existing in the root
    // node_modules of the linked workspace, so it's enough to override the
    // parent paths with that single entry
    return origLoad.call(this, request, {
      ...parent,
      paths: [joinPath(linkedRoot.dir, 'node_modules')],
    });
  };
}

addHook(
  (code, filename) => {
    const transformed = transformSync(code, {
      filename,
      sourceMaps: 'inline',
      module: {
        type: 'commonjs',
        ignoreDynamic: true,
      },
      jsc: {
        target: 'es2024',
        parser: {
          syntax: 'typescript',
        },
      },
    });
    process.send?.({ type: 'watch', path: filename });
    return transformed.code;
  },
  { extensions: ['.ts', '.cts'], ignoreNodeModules: true },
);

addHook(
  (code, filename) => {
    process.send?.({ type: 'watch', path: filename });
    return code;
  },
  { extensions: ['.js', '.cjs'], ignoreNodeModules: true },
);

// Register module hooks, used by "type": "module" in package.json, .mjs and
// .mts files, as well as dynamic import(...)s, although dynamic imports will be
// handled be the CommonJS hooks in this file if what it points to is CommonJS.
Module.registerHooks(require('./nodeTransformHooks.mjs').syncHooks);
