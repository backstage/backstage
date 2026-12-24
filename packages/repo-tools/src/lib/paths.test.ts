/*
 * Copyright 2022 The Backstage Authors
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

import { resolve as resolvePath, sep } from 'node:path';
import { createMockDirectory } from '@backstage/backend-test-utils';
import { overrideTargetPaths } from '@backstage/cli-common/testUtils';
import { resolveNodeModulesPath, resolvePackagePaths } from './paths';

describe('resolvePackages', () => {
  it('should return all packages', async () => {
    const paths = await resolvePackagePaths();
    expect(paths.length).toBeGreaterThan(10);
    expect(paths).toContain(`packages${sep}cli`);
    expect(paths).toContain(`packages${sep}repo-tools`);
  });

  it('should filter by path', async () => {
    await expect(
      resolvePackagePaths({ paths: ['packages/repo-tools'] }),
    ).resolves.toEqual([`packages${sep}repo-tools`]);

    await expect(
      resolvePackagePaths({ paths: [resolvePath('packages/repo-tools')] }),
    ).resolves.toEqual([`packages${sep}repo-tools`]);

    await expect(
      resolvePackagePaths({
        paths: [resolvePath('packages/repo-tools/package.json')],
      }),
    ).resolves.toEqual([`packages${sep}repo-tools`]);
    await expect(
      resolvePackagePaths({
        paths: ['packages/repo-tools/src/some/made/up/file.ts'],
      }),
    ).resolves.toEqual([`packages${sep}repo-tools`]);
    await expect(
      resolvePackagePaths({
        paths: ['packages/repo-tools/src/some/made/up/file.ts', 'packages/cli'],
      }),
    ).resolves.toEqual([`packages${sep}cli`, `packages${sep}repo-tools`]);
  });

  it('should filter with include', async () => {
    const allPackages = await resolvePackagePaths();
    const pluginPackages = await resolvePackagePaths({
      include: ['plugins/*'],
    });

    expect(allPackages.length).toBeGreaterThan(10);
    expect(pluginPackages.length).toBeGreaterThan(10);
    expect(allPackages.length).toBeGreaterThan(pluginPackages.length);

    expect(pluginPackages).toContain(`plugins${sep}catalog`);

    await expect(
      resolvePackagePaths({ include: ['packages/repo-t??ls'] }),
    ).resolves.toEqual([`packages${sep}repo-tools`]);
  });

  it('should filter with exclude', async () => {
    const nonPluginPackages = await resolvePackagePaths({
      exclude: ['plugins/*'],
    });

    expect(nonPluginPackages).toContain(`packages${sep}app`);
    expect(nonPluginPackages).not.toContain(`plugins${sep}catalog`);

    const multipleExcludes = await resolvePackagePaths({
      exclude: ['packages/app', 'plugins/*'],
    });

    expect(multipleExcludes).toContain(`packages${sep}cli`);
    expect(multipleExcludes).not.toContain(`packages${sep}app`);
    expect(multipleExcludes).not.toContain(`plugins${sep}catalog`);

    await expect(
      resolvePackagePaths({ paths: ['packages/cli'], exclude: [] }),
    ).resolves.toEqual([`packages${sep}cli`]);
  });

  it('should combine all options', async () => {
    await expect(
      resolvePackagePaths({
        paths: ['packages/cli', 'packages/backend', 'packages/app'],
        include: ['packages/app'],
        exclude: ['packages/back*'],
      }),
    ).resolves.toEqual([`packages${sep}app`]);
  });
});

describe('resolveNodeModulesPath', () => {
  const mockDir = createMockDirectory();

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('finds tools in the node_modules of the installation or above it, up to the workspace root', () => {
    mockDir.setContent({
      'node_modules/.bin/prettier': '',
      'apps/backstage/node_modules/.bin/typedoc': '',
      'apps/node_modules/.bin/knip': '',
    });
    const paths = overrideTargetPaths({
      dir: mockDir.resolve('apps/backstage'),
      workspaceRootDir: mockDir.path,
      installationRootDir: mockDir.resolve('apps/backstage'),
    });
    try {
      expect(resolveNodeModulesPath('.bin/typedoc')).toBe(
        mockDir.resolve('apps/backstage/node_modules/.bin/typedoc'),
      );
      expect(resolveNodeModulesPath('.bin/knip')).toBe(
        mockDir.resolve('apps/node_modules/.bin/knip'),
      );
      expect(resolveNodeModulesPath('.bin/prettier')).toBe(
        mockDir.resolve('node_modules/.bin/prettier'),
      );
      // Paths that are not found point into the installation root
      expect(resolveNodeModulesPath('.bin/missing')).toBe(
        mockDir.resolve('apps/backstage/node_modules/.bin/missing'),
      );
    } finally {
      paths.restore();
    }
  });
});
