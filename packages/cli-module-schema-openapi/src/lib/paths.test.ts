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
import { resolvePackagePaths } from './paths';

describe('resolvePackages', () => {
  it('should return all packages', async () => {
    const paths = await resolvePackagePaths();
    expect(paths.length).toBeGreaterThan(10);
    expect(paths).toContain(`packages${sep}cli`);
    expect(paths).toContain(`packages${sep}cli-module-schema-openapi`);
  });

  it('should filter by path', async () => {
    await expect(
      resolvePackagePaths({ paths: ['packages/cli-module-schema-openapi'] }),
    ).resolves.toEqual([`packages${sep}cli-module-schema-openapi`]);

    await expect(
      resolvePackagePaths({
        paths: [resolvePath('packages/cli-module-schema-openapi')],
      }),
    ).resolves.toEqual([`packages${sep}cli-module-schema-openapi`]);

    await expect(
      resolvePackagePaths({
        paths: [resolvePath('packages/cli-module-schema-openapi/package.json')],
      }),
    ).resolves.toEqual([`packages${sep}cli-module-schema-openapi`]);
    await expect(
      resolvePackagePaths({
        paths: ['packages/cli-module-schema-openapi/src/some/made/up/file.ts'],
      }),
    ).resolves.toEqual([`packages${sep}cli-module-schema-openapi`]);
    await expect(
      resolvePackagePaths({
        paths: [
          'packages/cli-module-schema-openapi/src/some/made/up/file.ts',
          'packages/cli',
        ],
      }),
    ).resolves.toEqual([
      `packages${sep}cli`,
      `packages${sep}cli-module-schema-openapi`,
    ]);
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
      resolvePackagePaths({ include: ['packages/cli-module-schema-open??i'] }),
    ).resolves.toEqual([`packages${sep}cli-module-schema-openapi`]);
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
