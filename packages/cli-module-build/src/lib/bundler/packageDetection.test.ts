/*
 * Copyright 2027 The Backstage Authors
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
import { ConfigReader } from '@backstage/config';
import fs from 'node:fs/promises';
import { createDetectedModulesEntryPoint } from './packageDetection';

describe('createDetectedModulesEntryPoint', () => {
  const mockDir = createMockDirectory();

  it('returns the path of the module that it writes', async () => {
    mockDir.setContent({
      'package.json': JSON.stringify({ dependencies: { foo: '1.0.0' } }),
      'node_modules/foo/package.json': JSON.stringify({
        name: 'foo',
        backstage: { role: 'frontend-plugin' },
      }),
    });

    const [entryPoint] = await createDetectedModulesEntryPoint({
      config: new ConfigReader({ app: { packages: 'all' } }),
      targetPath: mockDir.path,
    });

    await expect(fs.readFile(entryPoint, 'utf8')).resolves.toContain(
      "default: require('foo').default",
    );
  });
});
