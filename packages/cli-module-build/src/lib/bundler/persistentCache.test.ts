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

import { createMockDirectory } from '@backstage/backend-test-utils';
import { overrideTargetPaths } from '@backstage/cli-common/testUtils';
import { ConfigReader } from '@backstage/config';
import { Configuration, rspack } from '@rspack/core';
import fs from 'fs-extra';
import { buildBundle } from './bundle';
import { createConfig } from './config';
import { BundlingPaths } from './paths';
import { withPersistentCache } from './persistentCache';

describe('withPersistentCache', () => {
  const mockDir = createMockDirectory();

  const paths: BundlingPaths = {
    targetHtml: mockDir.resolve('packages/app/public/index.html'),
    targetPublic: undefined,
    targetPath: mockDir.resolve('packages/app'),
    targetRunFile: undefined,
    targetDist: mockDir.resolve('packages/app/dist'),
    targetAssets: mockDir.resolve('packages/app/assets'),
    targetEntry: mockDir.resolve('packages/app/src/index.ts'),
    targetTsConfig: mockDir.resolve('tsconfig.json'),
    targetPackageJson: mockDir.resolve('packages/app/package.json'),
    rootNodeModules: mockDir.resolve('node_modules'),
    root: mockDir.path,
  };

  beforeEach(() => {
    mockDir.setContent({
      'yarn.lock': '',
      'packages/app': {
        'package.json': JSON.stringify({ name: 'app', version: '0.0.0' }),
        'src/index.ts': 'console.log((globalThis as any).a ?? 2);',
        'node_modules/__generated__.js': 'console.log("first");',
      },
    });
  });

  async function getCache(
    config: Configuration,
    overrides: Partial<BundlingPaths> = {},
  ) {
    const { cache } = await withPersistentCache(
      config,
      { ...paths, ...overrides },
      'cache',
    );
    if (typeof cache !== 'object' || cache.type !== 'persistent') {
      throw new Error('Expected a persistent cache');
    }
    return cache;
  }

  async function build(target: string) {
    const config = await withPersistentCache(
      {
        context: paths.targetPath,
        mode: 'production',
        devtool: false,
        optimization: { minimize: false },
        entry: [paths.targetEntry, '__generated__'],
        output: { path: paths.targetDist, filename: 'main.js' },
        module: {
          rules: [
            {
              test: /\.ts$/,
              loader: 'builtin:swc-loader',
              options: {
                jsc: { parser: { syntax: 'typescript' }, target },
              },
            },
          ],
        },
      },
      paths,
      'cache',
    );
    await new Promise<void>((resolve, reject) => {
      rspack(config, (error, stats) => {
        if (error || stats?.hasErrors()) {
          reject(error ?? new Error(stats?.toString()));
        } else {
          resolve();
        }
      });
    });
    return fs.readFile(mockDir.resolve('packages/app/dist/main.js'), 'utf8');
  }

  it('uses the same key for equal builds, and a new one when an option changes', async () => {
    const createAppConfig = (baseUrl: string) =>
      createConfig(paths, {
        checksEnabled: false,
        isDev: false,
        frontendConfig: new ConfigReader({ app: { baseUrl } }),
        getFrontendAppConfigs: () => [],
      });

    const now = jest.spyOn(Date, 'now');
    now.mockReturnValue(1);
    const first = await getCache(await createAppConfig('http://localhost'));
    now.mockReturnValue(2);
    const second = await getCache(await createAppConfig('http://localhost'));
    now.mockRestore();
    const moved = await getCache(await createAppConfig('http://localhost/sub'));

    expect(second.version).toBe(first.version);
    expect(moved.version).not.toBe(first.version);

    // Values that would be the same, or be dropped, as plain JSON
    const [a, b] = [{ name: 'a' }, { name: 'b' }];
    const versions = await Promise.all(
      [
        /src/,
        '/src/',
        () => true,
        () => false,
        undefined,
        [a, b, a],
        [a, b, b],
        new Map([['a', 1]]),
        new Map([['a', 2]]),
        new Set(['a']),
        new Set(['b']),
      ].map(
        async test =>
          (
            await getCache({ module: { rules: [{ test }] } } as Configuration)
          ).version,
      ),
    );
    expect(new Set(versions).size).toBe(versions.length);
  });

  it('tracks the lockfile and package.json, and gives each bundle its own directory', async () => {
    const app = await getCache({});
    expect(app.buildDependencies).toEqual([
      paths.targetPackageJson,
      mockDir.resolve('yarn.lock'),
    ]);
    expect(app.storage).toEqual({
      type: 'filesystem',
      directory: mockDir.resolve('cache/packages-app-dist'),
    });

    const publicApp = await getCache(
      {},
      { targetDist: mockDir.resolve('packages/app/dist/public') },
    );
    expect(publicApp.storage?.directory).toBe(
      mockDir.resolve('cache/packages-app-dist-public'),
    );
  });

  it('writes the cache, and does not reuse modules that are out of date', async () => {
    const first = await build('es2022');
    expect(first).toContain('?? 2');
    expect(first).toContain('first');
    expect(
      await fs.readdir(mockDir.resolve('cache/packages-app-dist')),
    ).not.toHaveLength(0);

    expect(await build('es2022')).toBe(first);

    // A loader option, which Rspack doesn't include in the key itself
    const otherTarget = await build('es5');
    expect(otherTarget).not.toContain('??');

    // A generated entry point, whose package keeps its version
    await fs.writeFile(
      mockDir.resolve('packages/app/node_modules/__generated__.js'),
      'console.log("second");',
    );
    const otherEntry = await build('es5');
    expect(otherEntry).toContain('second');
    expect(otherEntry).not.toContain('first');
  });

  it('is only used by app builds when a directory is set', async () => {
    const env = process.env.EXPERIMENTAL_RSPACK_CACHE_DIR;
    const targetPathsOverride = overrideTargetPaths({
      dir: paths.targetPath,
      workspaceRootDir: mockDir.path,
    });
    const log = jest.spyOn(console, 'log').mockImplementation();
    const buildApp = async () => {
      await buildBundle({
        targetDir: paths.targetPath,
        entry: 'src/index',
        statsJsonEnabled: false,
        frontendConfig: new ConfigReader({}),
        frontendAppConfigs: [],
        fullConfig: new ConfigReader({}),
      });
      return (await fs.readdir(`${paths.targetDist}/static`)).sort();
    };

    try {
      delete process.env.EXPERIMENTAL_RSPACK_CACHE_DIR;
      const uncached = await buildApp();
      expect(await fs.pathExists(mockDir.resolve('cache'))).toBe(false);

      process.env.EXPERIMENTAL_RSPACK_CACHE_DIR = 'cache';
      const cold = await buildApp();
      expect(await fs.readdir(mockDir.resolve('cache'))).toEqual([
        'packages-app-dist',
      ]);
      const warm = await buildApp();

      // The names have the hashes of the contents
      expect(cold).toEqual(uncached);
      expect(warm).toEqual(uncached);
    } finally {
      if (env === undefined) {
        delete process.env.EXPERIMENTAL_RSPACK_CACHE_DIR;
      } else {
        process.env.EXPERIMENTAL_RSPACK_CACHE_DIR = env;
      }
      targetPathsOverride.restore();
      log.mockRestore();
    }
  });
});
