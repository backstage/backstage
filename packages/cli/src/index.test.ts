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
import { targetPaths } from '@backstage/cli-common';
import { execFileSync } from 'node:child_process';
import { symlinkSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { discoverCliModules } from './wiring/discoverCliModules';

describe('CLI module loading', () => {
  it.each([
    ['./wiring/factory.ts', true],
    ['../config/jestFileTransform.js', false],
  ])(
    'loads a %s entry with the appropriate Node hooks',
    async (modulePath, needsTransform) => {
      await jest.isolateModulesAsync(async () => {
        const entry = pathToFileURL(require.resolve(modulePath)).href;
        const loadEvents: string[] = [];
        const pendingModules: Promise<unknown>[] = [];
        const run = jest.fn(() => Promise.all(pendingModules));

        jest.doMock('./wiring/discoverCliModules', () => ({
          discoverCliModules: () => [entry],
        }));
        jest.doMock('./wiring/CliInitializer', () => ({
          CliInitializer: jest.fn(() => ({
            add: (module: Promise<unknown>) => pendingModules.push(module),
            run,
          })),
        }));
        jest.doMock('@backstage/cli-node/config/nodeTransform.cjs', () => {
          loadEvents.push('register hooks');
          return {};
        });
        jest.doMock(modulePath, () => {
          loadEvents.push('import module');
          return {};
        });

        await import('./index');
        await run.mock.results[0].value;

        expect(loadEvents).toEqual(
          needsTransform
            ? ['register hooks', 'import module']
            : ['import module'],
        );
      });
    },
  );

  const project = createMockDirectory();

  it('finds no modules when the installation has no package.json', () => {
    project.setContent({});
    const root = jest
      .spyOn(targetPaths, 'installationRootDir', 'get')
      .mockReturnValue(project.path);
    try {
      expect(discoverCliModules()).toEqual([]);
    } finally {
      root.mockRestore();
    }
  });

  it.each(['ts', 'cts', 'mts', 'js'])(
    'runs a command from a .%s workspace module',
    ext => {
      const typescript = ext !== 'js';
      const source: Record<string, string> = typescript
        ? {
            [`index.${ext}`]: `
            import { createCliModule } from '@backstage/cli-node';
            import packageJson from '../package.json';

            export default createCliModule({
              packageJson,
              init: async reg => reg.addCommand({
                path: ['hello'],
                description: 'Say hello',
                execute: { loader: () => import('./hello') },
              }),
            });
          `,
            'hello.ts':
              "export default async () => console.log('Hello from TS');",
          }
        : {
            'index.js': `
            const { createCliModule } = require('@backstage/cli-node');
            module.exports = createCliModule({
              packageJson: require('../package.json'),
              init: async reg => reg.addCommand({
                path: ['hello'],
                description: 'Say hello',
                execute: async () => console.log('Hello from JS'),
              }),
            });
          `,
          };

      project.setContent({
        'package.json': JSON.stringify({
          workspaces: ['packages/*'],
          [typescript ? 'devDependencies' : 'dependencies']: {
            example: 'workspace:*',
            unrelated: '*',
            missing: '*',
          },
        }),
        packages: {
          example: {
            'package.json': JSON.stringify({
              name: 'example',
              version: '1.0.0',
              main: `src/index.${ext}`,
              backstage: { role: 'cli-module' },
            }),
            src: source,
          },
        },
        node_modules: {
          unrelated: {
            'package.json': JSON.stringify({
              name: 'unrelated',
              backstage: { role: 'node-library' },
            }),
            'index.js': "throw new Error('Not a CLI module');",
          },
          // Expose cli-node as CommonJS, as it would be in an installed app.
          '@backstage/cli-node': {
            'index.js': `exports.createCliModule = require(${JSON.stringify(
              require.resolve('@backstage/cli-node'),
            )}).createCliModule;`,
          },
        },
      });
      symlinkSync(
        project.resolve('packages/example'),
        project.resolve('node_modules/example'),
        'junction',
      );

      // Transpile only the CLI source. The workspace module and its dynamic
      // imports must go through the same native loader as the installed CLI.
      const output = execFileSync(
        process.execPath,
        [
          '-e',
          `
        const load = require('node:module').createRequire(process.argv[1]);
        load('sucrase/dist/register').registerTS({
          matcher: file => !file.startsWith(process.cwd()),
        });
        load(process.argv[1]);
      `,
          require.resolve('./index'),
          'hello',
        ],
        {
          cwd: project.path,
          encoding: 'utf8',
          env: {
            ...process.env,
            NODE_OPTIONS: '',
            SUCRASE_OPTIONS: JSON.stringify({ preserveDynamicImport: true }),
          },
        },
      );
      expect(output.trim()).toBe(
        typescript ? 'Hello from TS' : 'Hello from JS',
      );
    },
  );
});
