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

import fs from 'node:fs';
import os from 'node:os';
import { dirname, resolve as resolvePath } from 'node:path';

// The configuration is resolved when the module loads, so it is loaded again
// for each set of target paths
async function loadRootConfig(paths: {
  dir: string;
  workspaceRootDir: string;
  installationRootDir: string;
}) {
  jest.resetModules();
  const { overrideTargetPaths } =
    require('@backstage/cli-common/testUtils') as typeof import('@backstage/cli-common/testUtils');
  overrideTargetPaths(paths);
  return await require('../config/jest');
}

describe('jest root config', () => {
  let tmpDir: string;

  beforeAll(() => {
    tmpDir = fs.realpathSync(
      fs.mkdtempSync(resolvePath(os.tmpdir(), 'jest-root-config-')),
    );
  });

  afterAll(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('uses the packages of the installation as projects', async () => {
    const tested = (name: string) =>
      JSON.stringify({
        name,
        backstage: { role: 'node-library' },
        scripts: { test: 'backstage-cli package test' },
      });
    const files: Record<string, string> = {
      // A Yarn workspace, which lists its packages in the workspaces field
      'yarn/package.json': JSON.stringify({
        name: 'root',
        workspaces: ['packages/*'],
        jest: { testTimeout: 1234 },
      }),
      'yarn/yarn.lock': '',
      'yarn/packages/a/package.json': tested('a'),
      'yarn/packages/b/package.json': tested('b'),
      'yarn/packages/untested/package.json': JSON.stringify({
        name: 'untested',
      }),
      // Workspace patterns are read like the other repo commands read them
      'yarn-patterns/package.json': JSON.stringify({
        name: 'root',
        workspaces: ['packages/**', '!packages/excluded'],
      }),
      'yarn-patterns/yarn.lock': '',
      'yarn-patterns/packages/a/package.json': tested('a'),
      'yarn-patterns/packages/a/node_modules/dep/package.json': tested('dep'),
      'yarn-patterns/packages/excluded/package.json': tested('excluded'),
      'yarn-unnamed/package.json': JSON.stringify({
        name: 'root',
        workspaces: ['packages/*'],
      }),
      'yarn-unnamed/yarn.lock': '',
      'yarn-unnamed/packages/a/package.json': '{}',
      // A workspaces field without patterns has no packages
      'yarn-empty/package.json': JSON.stringify({
        name: 'root',
        workspaces: {},
      }),
      'yarn-empty/yarn.lock': '',
      // A pnpm workspace, which has no workspaces field, with Backstage
      // installations in subdirectories
      'pnpm/package.json': JSON.stringify({ name: 'root' }),
      'pnpm/pnpm-workspace.yaml':
        'packages:\n  - apps/*\n  - apps/backstage/packages/*\n  - libs/*\n',
      'pnpm/apps/backstage/package.json': JSON.stringify({ name: 'backstage' }),
      'pnpm/apps/backstage/backstage.json': '{}',
      'pnpm/apps/backstage/packages/app/package.json': tested('app'),
      'pnpm/apps/backstage/packages/backend/package.json': tested('backend'),
      'pnpm/apps/single/package.json': tested('single'),
      'pnpm/apps/single/backstage.json': '{}',
      'pnpm/libs/other/package.json': tested('other'),
    };
    for (const [path, content] of Object.entries(files)) {
      fs.mkdirSync(dirname(resolvePath(tmpDir, path)), { recursive: true });
      fs.writeFileSync(resolvePath(tmpDir, path), content);
    }
    const projectNames = (config: { projects?: { displayName: string }[] }) =>
      config.projects?.map(project => project.displayName).sort();

    const yarnConfig = await loadRootConfig({
      dir: resolvePath(tmpDir, 'yarn'),
      workspaceRootDir: resolvePath(tmpDir, 'yarn'),
      installationRootDir: resolvePath(tmpDir, 'yarn'),
    });
    expect(projectNames(yarnConfig)).toEqual(['a', 'b']);
    expect(yarnConfig.rootDir).toBe(resolvePath(tmpDir, 'yarn'));
    expect(yarnConfig.testTimeout).toBe(1234);

    const rootOf = (dir: string) => ({
      dir: resolvePath(tmpDir, dir),
      workspaceRootDir: resolvePath(tmpDir, dir),
      installationRootDir: resolvePath(tmpDir, dir),
    });
    // Negated patterns leave packages out, and node_modules is not searched
    expect(projectNames(await loadRootConfig(rootOf('yarn-patterns')))).toEqual(
      ['a'],
    );
    // A workspace package needs a name, as for the other repo commands
    await expect(loadRootConfig(rootOf('yarn-unnamed'))).rejects.toThrow(
      /missing the "name" field/,
    );
    // Without packages, the root is a single project
    const emptyConfig = await loadRootConfig(rootOf('yarn-empty'));
    expect(emptyConfig.projects).toBeUndefined();
    expect(emptyConfig.rootDir).toBe(resolvePath(tmpDir, 'yarn-empty/src'));

    // The root of the pnpm workspace has all of its packages
    const pnpmConfig = await loadRootConfig({
      dir: resolvePath(tmpDir, 'pnpm'),
      workspaceRootDir: resolvePath(tmpDir, 'pnpm'),
      installationRootDir: resolvePath(tmpDir, 'pnpm'),
    });
    expect(projectNames(pnpmConfig)).toEqual([
      'app',
      'backend',
      'other',
      'single',
    ]);

    // An installation in a subdirectory has the packages inside it
    const nestedConfig = await loadRootConfig({
      dir: resolvePath(tmpDir, 'pnpm/apps/backstage'),
      workspaceRootDir: resolvePath(tmpDir, 'pnpm'),
      installationRootDir: resolvePath(tmpDir, 'pnpm/apps/backstage'),
    });
    expect(projectNames(nestedConfig)).toEqual(['app', 'backend']);
    expect(nestedConfig.rootDir).toBe(
      resolvePath(tmpDir, 'pnpm/apps/backstage'),
    );

    // One without packages inside it is a single project
    const singleConfig = await loadRootConfig({
      dir: resolvePath(tmpDir, 'pnpm/apps/single'),
      workspaceRootDir: resolvePath(tmpDir, 'pnpm'),
      installationRootDir: resolvePath(tmpDir, 'pnpm/apps/single'),
    });
    expect(singleConfig.projects).toBeUndefined();
    expect(singleConfig.rootDir).toBe(
      resolvePath(tmpDir, 'pnpm/apps/single/src'),
    );

    // And so is a package of the installation
    const packageConfig = await loadRootConfig({
      dir: resolvePath(tmpDir, 'pnpm/apps/backstage/packages/app'),
      workspaceRootDir: resolvePath(tmpDir, 'pnpm'),
      installationRootDir: resolvePath(tmpDir, 'pnpm/apps/backstage'),
    });
    expect(packageConfig.projects).toBeUndefined();
    expect(packageConfig.rootDir).toBe(
      resolvePath(tmpDir, 'pnpm/apps/backstage/packages/app/src'),
    );
  });
});
