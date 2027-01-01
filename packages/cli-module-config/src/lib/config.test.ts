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
import { loadCliConfig } from './config';

describe('loadCliConfig', () => {
  const mockDir = createMockDirectory();
  overrideTargetPaths(mockDir.path);

  it('should read the schemas of packages that are not resolvable by name', async () => {
    const schemaPackage = (name: string, key: string, dependencies = {}) =>
      JSON.stringify({
        name,
        version: '1.0.0',
        dependencies,
        configSchema: {
          type: 'object',
          properties: { [key]: { type: 'string', visibility: 'frontend' } },
        },
      });
    mockDir.setContent({
      'package.json': JSON.stringify({
        name: 'root',
        private: true,
        workspaces: ['packages/*'],
      }),
      'yarn.lock': '',
      'app-config.yaml': 'a: 1a\nb: 1b\nc: 1c\n',
      'packages/a/package.json': schemaPackage('unlinked-a', 'a', {
        'unlinked-b': '^1.0.0',
      }),
      'packages/b/package.json': schemaPackage('unlinked-b', 'b'),
      'packages/c/package.json': schemaPackage('unlinked-c', 'c'),
    });

    const all = await loadCliConfig({ args: [] });
    expect(all.frontendAppConfigs.map(c => c.data)).toEqual([
      { a: '1a', b: '1b', c: '1c' },
    ]);

    const one = await loadCliConfig({ args: [], fromPackage: 'unlinked-a' });
    expect(one.frontendAppConfigs.map(c => c.data)).toEqual([
      { a: '1a', b: '1b' },
    ]);
  });
});
