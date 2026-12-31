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

import { resolvePackagePath } from '@backstage/backend-plugin-api';
import { targetPaths } from '@backstage/cli-common';
import fs from 'fs-extra';
import { resolve as resolvePath } from 'node:path';

/**
 * Resolves a path within the app package that the backend serves.
 *
 * @remarks
 *
 * The app package is first resolved with
 * {@link @backstage/backend-plugin-api#resolvePackagePath}, which starts from
 * the location of `@backstage/backend-plugin-api`. When that package is
 * installed outside of the project, as with the global virtual store of pnpm,
 * that lookup can't reach the `node_modules` directories of the project. The
 * app package is then looked up in the `node_modules` directory of the
 * Backstage installation root and of the workspace root, which are found from
 * the working directory. A dependency of the root `package.json` on the app
 * package links it there.
 *
 * @param appPackageName - The name of the app package, usually `app`.
 * @param paths - Path segments to resolve within the app package.
 * @returns The absolute path.
 * @public
 */
export function resolveAppPackagePath(
  appPackageName: string,
  ...paths: string[]
): string {
  // The regular lookup goes first on purpose, so that an app package that it
  // finds is used as before, and test overrides of the package path apply
  try {
    return resolvePackagePath(appPackageName, ...paths);
  } catch (error) {
    if (!isModuleNotFoundError(error)) {
      throw error;
    }

    // An installation in a subdirectory of a pnpm workspace has a root
    // package.json of its own, which links its dependencies below it
    const nodeModulesDirs = [
      ...new Set([
        targetPaths.resolveInstallationRoot('node_modules'),
        targetPaths.resolveWorkspaceRoot('node_modules'),
      ]),
    ];
    for (const nodeModulesDir of nodeModulesDirs) {
      const packageJsonPath = resolvePath(
        nodeModulesDir,
        appPackageName,
        'package.json',
      );
      if (fs.existsSync(packageJsonPath)) {
        return resolvePath(fs.realpathSync(packageJsonPath), '..', ...paths);
      }
    }

    error.message = `${
      error.message
    }\nThe app package was also not found in ${nodeModulesDirs.join(
      ' or ',
    )}. If workspace packages are not hoisted, or the package manager installs the dependencies of the backend outside of the project, add the app package to the dependencies of the root package.json, and start the backend from within the project.`;
    throw error;
  }
}

// Checked by shape, since errors can come from another realm in tests
function isModuleNotFoundError(error: unknown): error is Error {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: unknown }).code === 'MODULE_NOT_FOUND'
  );
}
