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
import { existsSync, readFileSync } from 'node:fs';
import { resolve as resolvePath } from 'node:path';
import { findOwnPaths } from '@backstage/cli-common';
import type { ViteUserConfig } from 'vitest/config';
import { parse as parseYaml } from 'yaml';

const SRC_EXTS = ['ts', 'js', 'tsx', 'jsx', 'mts', 'cts', 'mjs', 'cjs'];

// The same roles that run in jsdom with the Jest test command
const FRONTEND_ROLES = [
  'frontend',
  'web-library',
  'common-library',
  'frontend-plugin',
  'frontend-plugin-module',
];

/**
 * Options for {@link createVitestConfig}.
 *
 * @public
 */
export interface VitestConfigOptions {
  /**
   * Makes network requests fail in the tests of frontend packages, the same
   * as the `rejectFrontendNetworkRequests` option of the Jest test command.
   */
  rejectFrontendNetworkRequests?: boolean;
}

/**
 * Creates the Vitest configuration for a Backstage package.
 *
 * @remarks
 *
 * The configuration selects the test environment from the package role and
 * runs `src/setupTests.*` before the tests. Use `mergeConfig` from
 * `vitest/config` to change it.
 *
 * @example
 * ```ts title="vitest.config.ts"
 * import { createVitestConfig } from '@backstage/cli-module-test-vitest/config';
 *
 * export default createVitestConfig(__dirname);
 * ```
 *
 * @param packageDir - The directory of the package.
 * @public
 */
export function createVitestConfig(
  packageDir: string,
  options?: VitestConfigOptions,
): ViteUserConfig {
  const packageJson = JSON.parse(
    readFileSync(resolvePath(packageDir, 'package.json'), 'utf8'),
  );
  const isFrontend = FRONTEND_ROLES.includes(packageJson.backstage?.role);

  /* eslint-disable-next-line no-restricted-syntax */
  const ownPaths = findOwnPaths(__dirname);
  const setupFiles = [ownPaths.resolve('config/jestGlobal.mjs')];
  if (isFrontend && options?.rejectFrontendNetworkRequests) {
    setupFiles.push(ownPaths.resolve('config/rejectNetworkRequests.mjs'));
  }
  const setupTests = SRC_EXTS.map(ext =>
    resolvePath(packageDir, `src/setupTests.${ext}`),
  ).find(file => existsSync(file));
  if (setupTests) {
    setupFiles.push(setupTests);
  }

  return {
    root: packageDir,
    plugins: [
      {
        name: 'backstage-yaml',
        enforce: 'pre',
        transform(code, id) {
          if (!/\.ya?ml$/.test(id)) {
            return undefined;
          }
          const data = JSON.stringify(parseYaml(code));
          return { code: `export default ${data};`, map: null };
        },
      },
    ],
    test: {
      include: [`src/**/*.test.{${SRC_EXTS.join(',')}}`],
      environment: isFrontend ? 'jsdom' : 'node',
      globals: true,
      setupFiles,
    },
  };
}
