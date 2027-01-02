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

import { overridePackagePathResolution } from '@backstage/backend-plugin-api/testUtils';
import { createMockDirectory } from '@backstage/backend-test-utils';
import { realpathSync } from 'node:fs';
import { resolve as resolvePath } from 'node:path';
import { resolveAppPackagePath } from './resolveAppPackagePath';

// Package names that are not installed anywhere in this repository
const appPackageName = 'resolve-app-package-path-test-app';
const missingAppPackageName = 'resolve-app-package-path-missing-app';

describe('resolveAppPackagePath', () => {
  const mockDir = createMockDirectory();
  const main = require.main!;
  const originalFilename = main.filename;
  const originalArgv = process.argv;

  const setBackend = (options: {
    main?: string;
    script?: string;
    cwd?: string;
  }) => {
    main.filename = mockDir.resolve(options.main ?? 'elsewhere/index.js');
    process.argv = [
      process.argv[0],
      mockDir.resolve(options.script ?? 'elsewhere/index.js'),
    ];
    jest
      .spyOn(process, 'cwd')
      .mockReturnValue(mockDir.resolve(options.cwd ?? 'elsewhere'));
  };

  beforeEach(() => {
    const app = { 'package.json': JSON.stringify({ name: appPackageName }) };
    mockDir.setContent({
      elsewhere: {},
      // Only the backend package links the app package
      'project/packages/app': app,
      'project/packages/backend/dist/index.cjs.js': '',
      [`project/packages/backend/node_modules/${appPackageName}`]: ({
        symlink,
      }) => symlink('../../app'),
      // Only the root links the app package
      'hoisted/packages/app': app,
      'hoisted/packages/backend/dist/index.cjs.js': '',
      [`hoisted/node_modules/${appPackageName}`]: ({ symlink }) =>
        symlink('../packages/app'),
      // A process manager next to another package with the same name
      [`tools/node_modules/${appPackageName}`]: app,
      'tools/node_modules/manager/index.js': '',
    });
  });

  afterEach(() => {
    main.filename = originalFilename;
    process.argv = originalArgv;
    jest.restoreAllMocks();
  });

  it('uses the regular package path resolution first', () => {
    setBackend({ main: 'project/packages/backend/dist/index.cjs.js' });
    const override = overridePackagePathResolution({
      packageName: appPackageName,
      path: '/mocked/app',
    });
    try {
      expect(resolveAppPackagePath(appPackageName, 'dist')).toBe(
        resolvePath('/mocked/app', 'dist'),
      );
    } finally {
      override.restore();
    }
  });

  it('does not hide errors other than a missing package', () => {
    const override = overridePackagePathResolution({
      packageName: appPackageName,
      paths: {
        dist: () => {
          throw new Error('Unexpected failure');
        },
      },
    });
    try {
      expect(() => resolveAppPackagePath(appPackageName, 'dist')).toThrow(
        'Unexpected failure',
      );
    } finally {
      override.restore();
    }
  });

  it.each([
    ['the main module', { main: 'packages/backend/dist/index.cjs.js' }],
    ['the script path', { script: 'packages/backend' }],
    ['the working directory', { cwd: 'packages/backend' }],
  ])('finds the app package from %s', (_, options) => {
    for (const root of ['project', 'hoisted']) {
      setBackend(
        Object.fromEntries(
          Object.entries(options).map(([key, p]) => [key, `${root}/${p}`]),
        ),
      );
      const appDir = realpathSync(mockDir.resolve(root, 'packages/app'));
      expect(resolveAppPackagePath(appPackageName)).toBe(appDir);
      expect(resolveAppPackagePath(appPackageName, 'dist', 'static')).toBe(
        resolvePath(appDir, 'dist/static'),
      );
    }
  });

  it('does not search from an entry point in an installed package', () => {
    const manager = 'tools/node_modules/manager/index.js';
    setBackend({
      main: manager,
      script: manager,
      cwd: 'project/packages/backend',
    });
    expect(resolveAppPackagePath(appPackageName)).toBe(
      realpathSync(mockDir.resolve('project/packages/app')),
    );
  });

  it('throws the original error when the app package is not found', () => {
    setBackend({ main: 'project/packages/backend/dist/index.cjs.js' });
    expect(() => resolveAppPackagePath(missingAppPackageName, 'dist')).toThrow(
      expect.objectContaining({
        code: 'MODULE_NOT_FOUND',
        message: expect.stringContaining(
          `The app package was also not found from ${mockDir.resolve(
            'project/packages/backend/dist/index.cjs.js',
          )}`,
        ),
      }),
    );
  });
});
