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

import { PluginScanner } from './plugin-scanner';
import { LogContent, Logs, MockedLogger } from '../__testUtils__/testUtils';
import { Config, ConfigReader } from '@backstage/config';
import path, { join } from 'node:path';
import { ScannedPluginPackage } from './types';
import { mkdtempSync, rmSync } from 'node:fs';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import waitForExpect from 'wait-for-expect';

describe('plugin-scanner', () => {
  describe('rootDirectoryWatcher', () => {
    let backstageRootDirectory: string;
    let activeScanner: PluginScanner | undefined;
    beforeEach(() => {
      backstageRootDirectory = mkdtempSync(
        path.join(tmpdir(), 'backstage-plugin-scanner-test'),
      );
    });
    afterEach(async () => {
      // Stop watching before removing the directory, so that the removal
      // doesn't trigger a scan that outlives the test
      await activeScanner?.untrackChanges();
      activeScanner = undefined;
      if (backstageRootDirectory) {
        rmSync(backstageRootDirectory, { recursive: true, force: true });
      }
    });
    process.on('beforeExit', () => {
      if (backstageRootDirectory) {
        rmSync(backstageRootDirectory, { recursive: true, force: true });
      }
    });

    it('watch for config and file system changes', async () => {
      const logger = new MockedLogger();

      await mkdir(join(backstageRootDirectory, 'first-dir'));
      await mkdir(join(backstageRootDirectory, 'second-dir'));

      const config: Config = new ConfigReader({
        dynamicPlugins: {
          rootDirectory: 'first-dir',
        },
      });
      const getOptional = jest.spyOn(config, 'getOptional');

      let onConfigChange: (() => Promise<void>) | undefined;
      const configUnsubscribe = jest.fn();
      config.subscribe = onChange => {
        onConfigChange = onChange as any;
        return {
          unsubscribe: configUnsubscribe,
        };
      };
      const pluginScanner = PluginScanner.create({
        config,
        logger,
        backstageRoot: backstageRootDirectory,
        preferAlpha: false,
      });
      activeScanner = pluginScanner;
      await pluginScanner.trackChanges();

      expect(onConfigChange).toBeDefined();

      let scannedPlugins: ScannedPluginPackage[] = (
        await pluginScanner.scanRoot()
      ).packages;
      expect(scannedPlugins).toEqual([]);

      const rootDirectorySubscriber = jest.fn(async () => {
        scannedPlugins = (await pluginScanner.scanRoot()).packages;
      });
      pluginScanner.subscribeToRootDirectoryChange(rootDirectorySubscriber);

      await mkdir(
        join(backstageRootDirectory, 'first-dir', 'test-backend-plugin'),
      );
      await writeFile(
        join(
          backstageRootDirectory,
          'first-dir',
          'test-backend-plugin',
          'package.json',
        ),
        JSON.stringify({
          name: 'test-backend-plugin-dynamic',
          version: '0.0.0',
          main: 'dist/index.cjs.js',
          backstage: { role: 'backend-plugin' },
        }),
      );

      await waitForExpect(() => {
        expect(rootDirectorySubscriber).toHaveBeenCalledTimes(1);
      });
      rootDirectorySubscriber.mockClear();
      await waitForExpect(() => {
        expect(scannedPlugins).toEqual([
          {
            location: new URL(
              `file://${backstageRootDirectory}/first-dir/test-backend-plugin`,
            ),
            manifest: {
              backstage: {
                role: 'backend-plugin',
              },
              main: 'dist/index.cjs.js',
              name: 'test-backend-plugin-dynamic',
              version: '0.0.0',
            },
          },
        ]);
      });

      expect(logger.logs).toMatchObject<Logs>({
        infos: expect.arrayContaining([
          {
            message: `rootDirectory changed (addDir - ${path.resolve(
              backstageRootDirectory,
              'first-dir/test-backend-plugin',
            )}): scanning plugins again`,
          },
          {
            message: `rootDirectory changed (add - ${path.resolve(
              backstageRootDirectory,
              'first-dir/test-backend-plugin/package.json',
            )}): scanning plugins again`,
          },
        ]),
      });
      logger.logs = {};

      getOptional.mockReturnValue({
        rootDirectory: 'second-dir',
      });
      await onConfigChange!();

      await waitForExpect(() => {
        expect(rootDirectorySubscriber).toHaveBeenCalledTimes(1);
      });
      rootDirectorySubscriber.mockClear();
      await waitForExpect(() => {
        expect(scannedPlugins).toEqual([]);
      });

      expect(logger.logs).toMatchObject<Logs>({
        infos: expect.arrayContaining([
          {
            message: `rootDirectory changed in Config from '${path.resolve(
              backstageRootDirectory,
              'first-dir',
            )}' to '${path.resolve(backstageRootDirectory, 'second-dir')}'`,
          },
        ]),
      });
      logger.logs = {};

      await mkdir(
        join(
          backstageRootDirectory,
          'second-dir',
          'second-test-backend-plugin',
        ),
      );
      await writeFile(
        join(
          backstageRootDirectory,
          'second-dir',
          'second-test-backend-plugin',
          'package.json',
        ),
        JSON.stringify({
          name: 'second-test-backend-plugin-dynamic',
          version: '1.0.3',
          main: 'dist/index.cjs.js',
          backstage: { role: 'backend-plugin' },
        }),
      );

      await waitForExpect(() => {
        expect(rootDirectorySubscriber).toHaveBeenCalledTimes(1);
      });
      rootDirectorySubscriber.mockClear();
      await waitForExpect(() => {
        expect(scannedPlugins).toEqual([
          {
            location: new URL(
              `file://${backstageRootDirectory}/second-dir/second-test-backend-plugin`,
            ),
            manifest: {
              backstage: {
                role: 'backend-plugin',
              },
              main: 'dist/index.cjs.js',
              name: 'second-test-backend-plugin-dynamic',
              version: '1.0.3',
            },
          },
        ]);
      });

      expect(logger.logs).toMatchObject<Logs>({
        infos: expect.arrayContaining([
          {
            message: `rootDirectory changed (addDir - ${path.resolve(
              backstageRootDirectory,
              'second-dir/second-test-backend-plugin',
            )}): scanning plugins again`,
          },
          {
            message: `rootDirectory changed (add - ${path.resolve(
              backstageRootDirectory,
              'second-dir/second-test-backend-plugin/package.json',
            )}): scanning plugins again`,
          },
        ]),
      });
      logger.logs = {};

      const debug = jest.spyOn(logger, 'debug');
      const waitForDebug = (event: string, relativePath: string) =>
        waitForExpect(() => {
          expect(logger.logs.debugs).toContainEqual({
            message: `rootDirectory changed (${event} - ${path.resolve(
              backstageRootDirectory,
              relativePath,
            )}): no need to scan plugins again`,
          });
        });
      const info = jest.spyOn(logger, 'info');

      // Check that not all file changes trigger a new scan of plugins
      await mkdir(
        join(
          backstageRootDirectory,
          'second-dir',
          'second-test-backend-plugin',
          'sub-directory',
        ),
      );
      // Wait for this specific event, since the watcher may also report
      // others, such as a 'change' right after a file was added
      await waitForDebug(
        'addDir',
        'second-dir/second-test-backend-plugin/sub-directory',
      );
      expect(info).toHaveBeenCalledTimes(0);
      debug.mockClear();

      await writeFile(
        join(
          backstageRootDirectory,
          'second-dir',
          'second-test-backend-plugin',
          'not-package.json',
        ),
        'content',
      );
      // Wait for this specific event, since the watcher may also report
      // others, such as a 'change' right after a file was added
      await waitForDebug(
        'add',
        'second-dir/second-test-backend-plugin/not-package.json',
      );
      expect(info).toHaveBeenCalledTimes(0);
      debug.mockClear();

      await rm(
        join(
          backstageRootDirectory,
          'second-dir',
          'second-test-backend-plugin',
          'not-package.json',
        ),
      );
      // Wait for this specific event, since the watcher may also report
      // others, such as a 'change' right after a file was added
      await waitForDebug(
        'unlink',
        'second-dir/second-test-backend-plugin/not-package.json',
      );
      expect(info).toHaveBeenCalledTimes(0);
      debug.mockClear();

      await rm(
        join(
          backstageRootDirectory,
          'second-dir',
          'second-test-backend-plugin',
          'sub-directory',
        ),
        { recursive: true },
      );
      // Wait for this specific event, since the watcher may also report
      // others, such as a 'change' right after a file was added
      await waitForDebug(
        'unlinkDir',
        'second-dir/second-test-backend-plugin/sub-directory',
      );
      expect(info).toHaveBeenCalledTimes(0);
      debug.mockClear();

      // The order of events isn't fixed, and file watchers can report extra
      // ones, such as a 'change' when a file is added or unlinked, so only
      // check that the expected events were reported.
      expect(logger.logs).toMatchObject<Logs>({
        debugs: expect.arrayContaining([
          {
            message: `rootDirectory changed (addDir - ${path.resolve(
              backstageRootDirectory,
              'second-dir/second-test-backend-plugin/sub-directory',
            )}): no need to scan plugins again`,
          },
          {
            message: `rootDirectory changed (add - ${path.resolve(
              backstageRootDirectory,
              'second-dir/second-test-backend-plugin/not-package.json',
            )}): no need to scan plugins again`,
          },
          {
            message: `rootDirectory changed (unlink - ${path.resolve(
              backstageRootDirectory,
              'second-dir/second-test-backend-plugin/not-package.json',
            )}): no need to scan plugins again`,
          },
          {
            message: `rootDirectory changed (unlinkDir - ${path.resolve(
              backstageRootDirectory,
              'second-dir/second-test-backend-plugin/sub-directory',
            )}): no need to scan plugins again`,
          },
        ]),
      });
      logger.logs = {};

      // Now check that removal of some plugin home directory triggers a new scan of plugins

      await rm(
        join(
          backstageRootDirectory,
          'second-dir',
          'second-test-backend-plugin',
          'package.json',
        ),
      );
      await waitForExpect(() => {
        expect(rootDirectorySubscriber).toHaveBeenCalledTimes(1);
      });
      rootDirectorySubscriber.mockClear();
      await waitForExpect(() => {
        expect(scannedPlugins).toEqual([]);
      });

      expect(logger.logs.infos).toEqual<LogContent[] | undefined>(
        expect.arrayContaining([
          {
            message: `rootDirectory changed (unlink - ${path.resolve(
              backstageRootDirectory,
              'second-dir/second-test-backend-plugin/package.json',
            )}): scanning plugins again`,
          },
        ]),
      );
      expect(logger.logs.errors).toEqual<LogContent[] | undefined>(
        expect.arrayContaining([
          {
            message: `failed to load dynamic plugin manifest from '${path.resolve(
              backstageRootDirectory,
              'second-dir/second-test-backend-plugin',
            )}'`,
            meta: {
              code: 'ENOENT',
              errno: path.sep === '\\' ? -4058 : -2,
              message: `ENOENT: no such file or directory, open '${path.resolve(
                backstageRootDirectory,
                'second-dir/second-test-backend-plugin/package.json',
              )}'`,
              name: 'Error',
              path: `${path.resolve(
                backstageRootDirectory,
                'second-dir/second-test-backend-plugin/package.json',
              )}`,
              syscall: 'open',
            },
          },
        ]),
      );
      logger.logs = {};

      await rm(
        join(
          backstageRootDirectory,
          'second-dir',
          'second-test-backend-plugin',
        ),
        { recursive: true },
      );
      await waitForExpect(() => {
        expect(rootDirectorySubscriber).toHaveBeenCalledTimes(1);
      });
      rootDirectorySubscriber.mockClear();

      expect(logger.logs).toMatchObject<Logs>({
        infos: expect.arrayContaining([
          {
            message: `rootDirectory changed (unlinkDir - ${path.resolve(
              backstageRootDirectory,
              'second-dir/second-test-backend-plugin',
            )}): scanning plugins again`,
          },
        ]),
      });
      logger.logs = {};

      getOptional.mockReturnValue({
        rootDirectory: '/somewhere-else/second-dir',
      });
      await onConfigChange!();

      expect(logger.logs).toMatchObject<Logs>({
        errors: expect.arrayContaining([
          {
            message: 'failed to apply new config for dynamic plugins',
            meta: {
              message: `Dynamic plugins under '${path.resolve(
                '/somewhere-else/second-dir',
              )}' cannot access backstage modules in '${path.resolve(
                backstageRootDirectory,
                'node_modules',
              )}'.
Please add '${path.resolve(
                backstageRootDirectory,
                'node_modules',
              )}' to the 'NODE_PATH' when running the backstage backend.`,
              name: 'Error',
            },
          },
        ]),
      });
    }, 120000);

    it('ignores changes to dot-prefixed root entries', async () => {
      const logger = new MockedLogger();
      const rootDirectory = join(backstageRootDirectory, 'dist-dynamic');
      await mkdir(rootDirectory);

      const pluginScanner = PluginScanner.create({
        config: new ConfigReader({
          dynamicPlugins: { rootDirectory: 'dist-dynamic' },
        }),
        logger,
        backstageRoot: backstageRootDirectory,
        preferAlpha: false,
      });
      await pluginScanner.trackChanges();
      const rootDirectorySubscriber = jest.fn();
      pluginScanner.subscribeToRootDirectoryChange(rootDirectorySubscriber);

      try {
        const hiddenDir = join(rootDirectory, '.staging-test-frontend-plugin');
        await mkdir(hiddenDir);
        await writeFile(
          join(hiddenDir, 'package.json'),
          JSON.stringify({
            name: 'test-frontend-plugin-dynamic',
            version: '0.0.0',
            main: 'dist/index.cjs.js',
            backstage: { role: 'frontend-plugin' },
          }),
        );

        await waitForExpect(() => {
          expect(logger.logs.debugs).toEqual(
            expect.arrayContaining([
              {
                message: `rootDirectory changed (addDir - ${hiddenDir}): no need to scan plugins again`,
              },
              {
                message: `rootDirectory changed (add - ${join(
                  hiddenDir,
                  'package.json',
                )}): no need to scan plugins again`,
              },
            ]),
          );
        });
        // Wait for longer than the watcher's debounce delay.
        await new Promise(resolve => setTimeout(resolve, 1000));
        expect(rootDirectorySubscriber).not.toHaveBeenCalled();

        // A visible entry still triggers a scan.
        await mkdir(join(rootDirectory, 'test-frontend-plugin'));
        await waitForExpect(() => {
          expect(rootDirectorySubscriber).toHaveBeenCalledTimes(1);
        });
      } finally {
        await pluginScanner.untrackChanges();
      }
    }, 30000);
  });
});
