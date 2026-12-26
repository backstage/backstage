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

import { pathToFileURL } from 'node:url';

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
});
