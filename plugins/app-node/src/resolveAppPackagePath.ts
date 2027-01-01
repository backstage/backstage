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
import { dirname, resolve as resolvePath } from 'node:path';

/**
 * Resolves a path within the app package that the backend serves.
 *
 * @remarks
 *
 * The app package is first resolved with
 * {@link @backstage/backend-plugin-api#resolvePackagePath}, which starts from
 * the location of `@backstage/backend-plugin-api`. That package doesn't depend
 * on the app package, so the lookup only works when the package manager hoists
 * the app package. Otherwise, the app package is resolved from the backend
 * package, which depends on it. The backend package is found through the entry
 * point of the process and the working directory.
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

    const backendPaths = getBackendPaths();
    try {
      const packageJsonPath = require.resolve(
        `${appPackageName}/package.json`,
        { paths: backendPaths },
      );
      return resolvePath(dirname(packageJsonPath), ...paths);
    } catch (backendError) {
      if (!isModuleNotFoundError(backendError)) {
        throw backendError;
      }
      error.message = `${
        error.message
      }\nThe app package was also not found from ${backendPaths.join(
        ' or ',
      )}. Make sure that the backend package depends on the app package.`;
      throw error;
    }
  }
}

// The lookup searches the node_modules directories from each path and upwards.
// The main module is not set when the entry point is an ES module, so the
// script path is also used. An entry point in an installed package, such as a
// process manager that starts the backend, is not in the backend package.
function getBackendPaths(): string[] {
  const entryPoints = [require.main?.filename, process.argv[1]].filter(
    (p): p is string => Boolean(p) && !/[/\\]node_modules[/\\]/.test(p!),
  );
  return [...new Set([...entryPoints, process.cwd()])];
}

// Checked by shape, since errors can come from another realm in tests
function isModuleNotFoundError(error: unknown): error is Error {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: unknown }).code === 'MODULE_NOT_FOUND'
  );
}
