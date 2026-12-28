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
import fs from 'fs-extra';
import {
  preparePnpmDistWorkspace,
  restorePnpmDependencyRanges,
} from './pnpmDistWorkspace';

const lockfile = `---
lockfileVersion: '9.0'

importers:

  .:
    packageManagerDependencies:
      pnpm:
        specifier: 12.14.0
        version: 12.14.0

packages:

  pnpm@12.14.0:
    resolution: {integrity: sha512-abc}

---
lockfileVersion: '9.0'

importers:

  .: {}

  packages/app:
    dependencies:
      lodash:
        specifier: ^4.17.21
        version: 4.17.21

  packages/backend:
    dependencies:
      app:
        specifier: link:../app
        version: link:../app

  packages/other:
    dependencies:
      lodash:
        specifier: ^4.17.21
        version: 4.17.21

packages:

  lodash@4.17.21:
    resolution: {integrity: sha512-def}
`;

describe('preparePnpmDistWorkspace', () => {
  const mockDir = createMockDirectory();

  it('empties the lockfile entries of bundled packages and copies the files that the install reads', async () => {
    mockDir.setContent({
      'outside/a.patch': 'b',
      'outside/hooks.cjs': 'hooks',
      'project/patches/a.patch': 'a',
      'project/.pnpmfile.cjs': 'default hooks',
      dist: {
        'pnpm-lock.yaml': lockfile,
        'packages/app/package.json': '{}',
        'packages/backend/package.json': '{}',
        'pnpm-workspace.yaml': `packages:
  - packages/*

patchedDependencies:
  a@1.0.0: patches/a.patch
  b@1.0.0: ../outside/a.patch
`,
      },
    });

    const logger = { log: jest.fn() };
    const files = await preparePnpmDistWorkspace({
      workspaceRootDir: mockDir.resolve('project'),
      targetDir: mockDir.resolve('dist'),
      bundledPackageDirs: ['packages/app'],
      logger,
    });
    expect(logger.log).toHaveBeenCalledWith(
      "Removed 1 workspace project that the dist workspace doesn't contain from its pnpm-lock.yaml: packages/other",
    );

    expect(files).toEqual([
      'pnpm-lock.yaml',
      'pnpm-workspace.yaml',
      'patches/a.patch',
      '.pnpmfile.cjs',
      'patches/a-2.patch',
    ]);
    expect(mockDir.content({ path: 'dist', shouldReadAsText: true })).toEqual({
      // The entry of the bundled package is emptied, and the entry of a
      // package that is not in the dist workspace is removed
      'pnpm-lock.yaml': lockfile
        .replace(/ {2}packages\/app:\n( {4}.*\n)+/, '  packages/app: {}\n')
        .replace(/ {2}packages\/other:\n( {4}.*\n)+\n/, ''),
      packages: {
        app: { 'package.json': '{}' },
        backend: { 'package.json': '{}' },
      },
      'pnpm-workspace.yaml': `packages:
  - packages/*

patchedDependencies:
  a@1.0.0: patches/a.patch
  b@1.0.0: patches/a-2.patch
`,
      patches: { 'a.patch': 'a', 'a-2.patch': 'b' },
      '.pnpmfile.cjs': 'default hooks',
    });

    // The newer forms of the patch settings keep their options
    const groupedPatches = `patchedDependencies:
  rules:
    a@1.0.0: ../outside/a.patch
    b@1.0.0:
      path: ../outside/a.patch
      unused: warn
  unused: warn
`;
    mockDir.setContent({
      'outside/a.patch': 'a',
      project: {},
      dist: { 'pnpm-workspace.yaml': groupedPatches },
    });
    await preparePnpmDistWorkspace({
      workspaceRootDir: mockDir.resolve('project'),
      targetDir: mockDir.resolve('dist'),
      bundledPackageDirs: [],
    });
    expect(mockDir.content({ path: 'dist', shouldReadAsText: true })).toEqual({
      'pnpm-workspace.yaml': groupedPatches.replaceAll(
        '../outside/a.patch',
        'patches/a.patch',
      ),
      patches: { 'a.patch': 'a' },
    });

    // A pnpmfile from the settings replaces the default ones
    mockDir.setContent({
      'outside/hooks.cjs': 'hooks',
      'project/.pnpmfile.cjs': 'default hooks',
      dist: { 'pnpm-workspace.yaml': 'pnpmfile: ../outside/hooks.cjs\n' },
    });
    await expect(
      preparePnpmDistWorkspace({
        workspaceRootDir: mockDir.resolve('project'),
        targetDir: mockDir.resolve('dist'),
        bundledPackageDirs: [],
      }),
    ).resolves.toEqual(['pnpm-workspace.yaml', 'hooks.cjs']);
    expect(mockDir.content({ path: 'dist', shouldReadAsText: true })).toEqual({
      'pnpm-workspace.yaml': 'pnpmfile: hooks.cjs\n',
      'hooks.cjs': 'hooks',
    });

    // A missing patch file fails before the install of the dist workspace
    mockDir.setContent({
      project: {},
      dist: {
        'pnpm-workspace.yaml':
          'patchedDependencies:\n  a@1.0.0: patches/a.patch\n',
      },
    });
    await expect(
      preparePnpmDistWorkspace({
        workspaceRootDir: mockDir.resolve('project'),
        targetDir: mockDir.resolve('dist'),
        bundledPackageDirs: [],
      }),
    ).rejects.toThrow(
      `The patch files of a@1.0.0 at ${mockDir.resolve(
        'project/patches/a.patch',
      )} were not found, so the dist workspace can't be installed`,
    );
  });
  it('fails when the pnpmfile loads other local files', async () => {
    const prepare = () =>
      preparePnpmDistWorkspace({
        workspaceRootDir: mockDir.resolve('project'),
        targetDir: mockDir.resolve('dist'),
        bundledPackageDirs: [],
      });

    mockDir.setContent({
      'project/.pnpmfile.cjs': `// require('./commented-out.cjs')
const path = require('node:path');
const { readPackage } = require('./hooks/read-package.cjs');
module.exports = { hooks: { readPackage } };
`,
      dist: { 'pnpm-workspace.yaml': 'packages: []\n' },
    });
    await expect(prepare()).rejects.toThrow(
      'The pnpmfile .pnpmfile.cjs loads ./hooks/read-package.cjs, but only the pnpmfile itself is copied into the dist workspace. Move that code into the pnpmfile.',
    );
  });
});

describe('restorePnpmDependencyRanges', () => {
  const mockDir = createMockDirectory();

  it('puts back the ranges that pnpm pack replaced', async () => {
    mockDir.setContent({
      'package.json': JSON.stringify({
        name: 'lib',
        main: 'dist/index.cjs.js',
        dependencies: { util: '^0.1.0', ms: '^2.1.3' },
        devDependencies: { cli: '^1.0.0' },
      }),
    });

    await restorePnpmDependencyRanges(mockDir.resolve('package.json'), {
      name: 'lib',
      main: 'src/index.ts',
      dependencies: { util: 'workspace:^', ms: 'catalog:' },
    });

    await expect(fs.readJson(mockDir.resolve('package.json'))).resolves.toEqual(
      {
        name: 'lib',
        main: 'dist/index.cjs.js',
        dependencies: { util: 'workspace:^', ms: 'catalog:' },
      },
    );
  });
});
