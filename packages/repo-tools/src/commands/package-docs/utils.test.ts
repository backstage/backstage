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
import fs from 'fs-extra';
import { createTemporaryTsConfig } from './utils';

describe('createTemporaryTsConfig', () => {
  const mockDir = createMockDirectory();

  it('extends the root tsconfig.json from a package at any depth', async () => {
    mockDir.setContent({
      'tsconfig.json': '{}',
      'packages/foo/package.json': '{}',
      'workspaces/x/plugins/bar/package.json': '{}',
      'apps/backstage/tsconfig.json': '{}',
      'apps/backstage/plugins/baz/package.json': '{}',
    });
    const readExtends = async (dir: string) =>
      (await fs.readJson(await createTemporaryTsConfig(dir))).extends;

    overrideTargetPaths(mockDir.path);
    await expect(readExtends('packages/foo')).resolves.toBe(
      '../../tsconfig.json',
    );
    await expect(readExtends('workspaces/x/plugins/bar')).resolves.toBe(
      '../../../../tsconfig.json',
    );
    await expect(readExtends('.')).resolves.toBe('./tsconfig.json');

    // The root is the one of the Backstage installation
    overrideTargetPaths({
      dir: mockDir.resolve('apps/backstage'),
      workspaceRootDir: mockDir.path,
      installationRootDir: mockDir.resolve('apps/backstage'),
    });
    await expect(readExtends('plugins/baz')).resolves.toBe(
      '../../tsconfig.json',
    );
    expect(
      fs.pathExistsSync(
        mockDir.resolve('apps/backstage/plugins/baz/tsconfig.typedoc.tmp.json'),
      ),
    ).toBe(true);
  });
});
