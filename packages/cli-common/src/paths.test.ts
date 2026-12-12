/*
 * Copyright 2020 The Backstage Authors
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

/* eslint-disable no-restricted-syntax */
import fs from 'node:fs';
import os from 'node:os';
import { dirname, resolve as resolvePath } from 'node:path';
import {
  findPaths,
  findRootPath,
  findOwnRootDir,
  findOwnPaths,
  targetPaths,
} from './paths';
import { overrideTargetPaths } from './testUtils';

describe('paths', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('findOwnPaths and findOwnRootDir should find own paths', () => {
    const own = findOwnPaths(__dirname);
    const root = findOwnRootDir(own.dir);

    expect(own.dir).toBe(resolvePath(__dirname, '..'));
    expect(root).toBe(resolvePath(__dirname, '../../..'));
  });

  it('findRootPath should find a root path', () => {
    expect(findRootPath(__dirname, () => true)).toBe(
      resolvePath(__dirname, '..'),
    );

    expect(findRootPath(__dirname, () => false)).toBeUndefined();

    expect(
      findRootPath(
        __dirname,
        path => path !== resolvePath(__dirname, '../package.json'),
      ),
    ).toBe(resolvePath(__dirname, '../../..'));
  });

  it('findPaths should find package paths', () => {
    const dir = resolvePath(__dirname, '..');
    const root = resolvePath(__dirname, '../../..');

    jest.spyOn(process, 'cwd').mockReturnValue(dir);

    const paths = findPaths(__dirname);

    expect(paths.ownDir).toBe(dir);
    expect(paths.ownRoot).toBe(root);
    expect(paths.resolveOwn('./derp.txt')).toBe(resolvePath(dir, 'derp.txt'));
    expect(paths.resolveOwnRoot('./derp.txt')).toBe(
      resolvePath(root, 'derp.txt'),
    );
    expect(paths.targetDir).toBe(dir);
    expect(paths.targetRoot).toBe(root);
    expect(paths.resolveTarget('./derp.txt')).toBe(
      resolvePath(dir, 'derp.txt'),
    );
    expect(paths.resolveTargetRoot('./derp.txt')).toBe(
      resolvePath(root, 'derp.txt'),
    );
  });

  it('findPaths should find mocked package paths', () => {
    const mockCwd = resolvePath(__dirname, '../../config');
    const mockDir = resolvePath(__dirname, '../../cli');
    const root = resolvePath(__dirname, '../../..');

    jest.spyOn(process, 'cwd').mockReturnValue(mockCwd);

    const paths = findPaths(resolvePath(mockDir, 'src/lib'));

    expect(paths.ownDir).toBe(mockDir);
    expect(paths.ownRoot).toBe(root);
    expect(paths.resolveOwn('./derp.txt')).toBe(
      resolvePath(mockDir, 'derp.txt'),
    );
    expect(paths.resolveOwnRoot('./derp.txt')).toBe(
      resolvePath(root, 'derp.txt'),
    );
    expect(paths.targetDir).toBe(mockCwd);
    expect(paths.targetRoot).toBe(root);
    expect(paths.resolveTarget('./derp.txt')).toBe(
      resolvePath(mockCwd, 'derp.txt'),
    );
    expect(paths.resolveTargetRoot('./derp.txt')).toBe(
      resolvePath(root, 'derp.txt'),
    );
  });

  it('findPaths should find workspace root with object', () => {
    jest
      .spyOn(JSON, 'parse')
      .mockReturnValue({ workspaces: { packages: ['packages/*'] } });
    jest.spyOn(process, 'cwd').mockReturnValue(__dirname);

    const paths = findPaths(__dirname);

    expect(paths.targetDir).toBe(
      resolvePath(__dirname, '../../cli-common/src'),
    );
    expect(paths.targetRoot).toBe(resolvePath(__dirname, '../../cli-common'));
  });

  it('findPaths should find workspace root with array', () => {
    jest.spyOn(JSON, 'parse').mockReturnValue({ workspaces: ['packages/*'] });
    jest.spyOn(process, 'cwd').mockReturnValue(__dirname);

    const paths = findPaths(__dirname);

    expect(paths.targetDir).toBe(
      resolvePath(__dirname, '../../cli-common/src'),
    );
    expect(paths.targetRoot).toBe(resolvePath(__dirname, '../../cli-common'));
  });
});

describe('targetPaths', () => {
  let tmpDir: string;

  beforeAll(() => {
    tmpDir = fs.realpathSync(
      fs.mkdtempSync(resolvePath(os.tmpdir(), 'cli-common-paths-')),
    );
    const files: Record<string, string> = {
      // A pnpm workspace with Backstage installations in subdirectories,
      // which a backstage.json file marks
      'pnpm/package.json': '{}',
      'pnpm/pnpm-workspace.yaml': 'packages:\n  - apps/**\n  - libs/*\n',
      'pnpm/apps/backstage/package.json': '{}',
      'pnpm/apps/backstage/backstage.json': '{}',
      // A leftover from Yarn, which pnpm ignores
      'pnpm/apps/backstage/.yarnrc.yml': '',
      'pnpm/apps/backstage/packages/backend/package.json': '{}',
      // A workspaces field doesn't start a workspace inside a pnpm workspace
      'pnpm/apps/second/package.json': JSON.stringify({
        workspaces: ['packages/*'],
      }),
      'pnpm/apps/second/backstage.json': '{}',
      'pnpm/apps/second/packages/app/package.json': '{}',
      // Also when the packages patterns don't list the directory
      'pnpm/unlisted/package.json': JSON.stringify({
        workspaces: ['packages/*'],
      }),
      'pnpm/unlisted/packages/a/package.json': '{}',
      'pnpm/libs/other/package.json': '{}',
      // A pnpm-workspace.yaml with settings only is passed by, also on the
      // way from a workspaces field up to the root of the pnpm workspace
      'pnpm/tools/pnpm-workspace.yaml': 'nodeLinker: hoisted\n',
      'pnpm/tools/package.json': '{}',
      'pnpm/tools/generator/package.json': JSON.stringify({
        workspaces: ['packages/*'],
      }),
      // A pnpm-workspace.yaml with settings only, which includes no packages
      'settings-only/pnpm-workspace.yaml': 'nodeLinker: hoisted\n',
      'settings-only/yarn/package.json': JSON.stringify({
        workspaces: ['packages/*'],
      }),
      'settings-only/yarn/packages/a/package.json': '{}',
      // A pnpm app, which has no workspaces field
      'pnpm-app/package.json': '{}',
      'pnpm-app/pnpm-workspace.yaml': 'packages:\n  - packages/*\n',
      'pnpm-app/backstage.json': '{}',
      'pnpm-app/packages/backend/package.json': '{}',
      // A Yarn workspace with the Backstage installation at the root
      'yarn/package.json': JSON.stringify({ workspaces: ['packages/*'] }),
      'yarn/backstage.json': '{}',
      'yarn/packages/app/package.json': '{}',
      // A backstage.json in a package of a Yarn workspace marks nothing
      'yarn/packages/app/backstage.json': '{}',
      // A fixture with a pnpm-workspace.yaml that only holds settings
      'yarn/packages/app/fixture/pnpm-workspace.yaml': 'nodeLinker: hoisted\n',
      'yarn/packages/app/fixture/package.json': '{}',
      // A package that is not part of any workspace
      'standalone/package.json': '{}',
      // Yarn projects inside a pnpm workspace that matches every directory
      'pnpm-all/pnpm-workspace.yaml': "packages:\n  - '**'\n",
      'pnpm-all/yarn-lock/package.json': JSON.stringify({
        workspaces: ['packages/*'],
      }),
      'pnpm-all/yarn-lock/yarn.lock': '',
      'pnpm-all/yarn-lock/packages/a/package.json': '{}',
      'pnpm-all/yarn-field/package.json': JSON.stringify({
        workspaces: ['packages/*'],
        packageManager: 'yarn@4.18.1+sha512.abc',
      }),
      'pnpm-all/yarn-field/packages/a/package.json': '{}',
      // A Yarn project without a workspaces field
      'pnpm-all/yarn-single/package.json': JSON.stringify({
        packageManager: 'yarn@4.18.1',
      }),
      'pnpm-all/yarn-single/yarn.lock': '',
      'pnpm-all/yarn-single/src/index.ts': '',
      // A package of the pnpm workspace
      'pnpm-all/member/package.json': '{}',
      'pnpm-all/member/src/index.ts': '',
      // A yarn.lock left behind after moving to pnpm doesn't count
      'pnpm-all/migrated/package.json': JSON.stringify({
        workspaces: ['packages/*'],
        packageManager: 'pnpm@12.14.0',
      }),
      'pnpm-all/migrated/yarn.lock': '',
      'pnpm-all/migrated/backstage.json': '{}',
      'pnpm-all/migrated/packages/a/package.json': '{}',
      'pnpm-all/dev-engines/package.json': JSON.stringify({
        workspaces: ['packages/*'],
        devEngines: { packageManager: [{ name: 'bun' }, { name: 'pnpm' }] },
      }),
      'pnpm-all/dev-engines/yarn.lock': '',
      'pnpm-all/dev-engines/packages/a/package.json': '{}',
      // A package manager that isn't supported doesn't decide, the lockfiles do
      'pnpm-all/npm-field/package.json': JSON.stringify({
        workspaces: ['packages/*'],
        packageManager: 'npm@10.0.0',
      }),
      'pnpm-all/npm-field/yarn.lock': '',
      'pnpm-all/npm-field/packages/a/package.json': '{}',
      'pnpm-all/both-lockfiles/package.json': JSON.stringify({
        workspaces: ['packages/*'],
      }),
      'pnpm-all/both-lockfiles/yarn.lock': '',
      'pnpm-all/both-lockfiles/pnpm-lock.yaml': '',
      'pnpm-all/both-lockfiles/packages/a/package.json': '{}',
      // A Yarn project without a workspaces field makes the workspaces field
      // of the directory above it count, as before pnpm support. That
      // directory is still a pnpm workspace, with installations inside it.
      'pnpm-stale/package.json': JSON.stringify({ workspaces: ['apps/*'] }),
      'pnpm-stale/pnpm-workspace.yaml': 'packages:\n  - apps/*\n',
      'pnpm-stale/apps/legacy/package.json': '{}',
      'pnpm-stale/apps/legacy/yarn.lock': '',
      'pnpm-stale/apps/legacy/backstage.json': '{}',
      'pnpm-stale/apps/web/package.json': '{}',
      'pnpm-stale/apps/web/backstage.json': '{}',
      // A pnpm-workspace.yaml in a Yarn project isn't read, even when it is
      // broken or has packages
      'yarn-leftover/package.json': JSON.stringify({
        workspaces: ['packages/*'],
        packageManager: 'yarn@4.18.1',
      }),
      'yarn-leftover/pnpm-workspace.yaml': 'packages: [\n',
      'yarn-leftover/packages/a/package.json': '{}',
      'yarn-single-leftover/package.json': JSON.stringify({
        packageManager: 'yarn@4.18.1',
      }),
      'yarn-single-leftover/yarn.lock': '',
      'yarn-single-leftover/pnpm-workspace.yaml': 'packages:\n  - packages/*\n',
      'yarn-single-leftover/src/index.ts': '',
      // Nor is it read for a directory with a workspaces field inside the
      // Yarn project, which stays a workspace of its own as without pnpm
      'yarn-nested/package.json': JSON.stringify({
        workspaces: ['packages/*'],
        packageManager: 'yarn@4.18.1',
      }),
      'yarn-nested/pnpm-workspace.yaml': 'packages:\n  - nested\n',
      'yarn-nested/nested/package.json': JSON.stringify({
        workspaces: ['packages/*'],
      }),
      'yarn-nested/nested/packages/a/package.json': '{}',
      // A pnpm-workspace.yaml that can't be parsed counts as a workspace, and
      // pnpm reports the error
      'pnpm-broken/package.json': '{}',
      'pnpm-broken/pnpm-workspace.yaml': 'packages: [\n',
      'pnpm-broken/libs/a/package.json': '{}',
      // But not for a directory with a workspaces field below it
      'pnpm-broken/apps/backstage/package.json': JSON.stringify({
        workspaces: ['packages/*'],
      }),
      'pnpm-broken/apps/backstage/backstage.json': '{}',
      // A broken pnpm-workspace.yaml above a Yarn project isn't read
      'broken-pnpm/pnpm-workspace.yaml': 'packages: [\n',
      'broken-pnpm/yarn/package.json': JSON.stringify({
        workspaces: ['packages/*'],
      }),
      'broken-pnpm/yarn/yarn.lock': '',
      'broken-pnpm/yarn/packages/a/package.json': '{}',
      // A package.json above a workspaces field that can't be parsed or read
      // declares nothing, as nothing up there was read before pnpm support
      'broken-parent/package.json': '{',
      'broken-parent/npm/package.json': JSON.stringify({
        workspaces: ['packages/*'],
      }),
      'broken-parent/npm/packages/a/package.json': '{}',
      'unreadable-parent/package.json/is-a-directory': '',
      'unreadable-parent/npm/package.json': JSON.stringify({
        workspaces: ['packages/*'],
      }),
      // Next to a yarn.lock it is still a Yarn project, whose
      // pnpm-workspace.yaml is not read
      'broken-yarn-parent/package.json': '{',
      'broken-yarn-parent/yarn.lock': '',
      'broken-yarn-parent/pnpm-workspace.yaml': 'packages:\n  - npm\n',
      'broken-yarn-parent/npm/package.json': JSON.stringify({
        workspaces: ['packages/*'],
      }),
      // And in the root of a pnpm workspace, the workspace still counts
      'broken-pnpm-parent/package.json': '{',
      'broken-pnpm-parent/pnpm-workspace.yaml': 'packages:\n  - npm\n',
      'broken-pnpm-parent/npm/package.json': JSON.stringify({
        workspaces: ['packages/*'],
      }),
    };
    for (const [path, content] of Object.entries(files)) {
      fs.mkdirSync(dirname(resolvePath(tmpDir, path)), { recursive: true });
      fs.writeFileSync(resolvePath(tmpDir, path), content);
    }
  });

  afterAll(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('finds the workspace and installation roots and re-resolves them when the working directory changes', () => {
    const cwd = jest.spyOn(process, 'cwd');
    const expectRoots = (
      dir: string,
      workspaceRootDir: string,
      installationRootDir: string,
    ) => {
      cwd.mockReturnValue(resolvePath(tmpDir, dir));
      expect(targetPaths.dir).toBe(resolvePath(tmpDir, dir));
      expect(targetPaths.workspaceRootDir).toBe(
        resolvePath(tmpDir, workspaceRootDir),
      );
      expect(targetPaths.installationRootDir).toBe(
        resolvePath(tmpDir, installationRootDir),
      );
      expect(targetPaths.backstageJsonPath).toBe(
        resolvePath(tmpDir, installationRootDir, 'backstage.json'),
      );
    };

    // A backstage.json file marks an installation in a subdirectory
    expectRoots(
      'pnpm/apps/backstage/packages/backend',
      'pnpm',
      'pnpm/apps/backstage',
    );
    expect(targetPaths.rootDir).toBe(resolvePath(tmpDir, 'pnpm'));
    expect(targetPaths.resolveWorkspaceRoot('pnpm-lock.yaml')).toBe(
      resolvePath(tmpDir, 'pnpm/pnpm-lock.yaml'),
    );
    expect(targetPaths.resolveInstallationRoot('app-config.yaml')).toBe(
      resolvePath(tmpDir, 'pnpm/apps/backstage/app-config.yaml'),
    );
    expect(targetPaths.resolveRoot('pnpm-lock.yaml')).toBe(
      resolvePath(tmpDir, 'pnpm/pnpm-lock.yaml'),
    );
    expectRoots('pnpm/apps/backstage', 'pnpm', 'pnpm/apps/backstage');
    expectRoots('pnpm/apps/second/packages/app', 'pnpm', 'pnpm/apps/second');

    // Outside of an installation, the installation root is the workspace root
    expectRoots('pnpm/libs/other', 'pnpm', 'pnpm');
    expectRoots('pnpm/apps', 'pnpm', 'pnpm');

    // A workspaces field below a pnpm workspace doesn't start a workspace,
    // whether or not the packages patterns list the directory
    expectRoots('pnpm/unlisted/packages/a', 'pnpm', 'pnpm');

    // Below a pnpm-workspace.yaml with only settings, it does
    expectRoots(
      'settings-only/yarn/packages/a',
      'settings-only/yarn',
      'settings-only/yarn',
    );
    // Unless that file is inside a pnpm workspace, which it doesn't end
    expectRoots('pnpm/tools', 'pnpm', 'pnpm');
    expectRoots('pnpm/tools/generator', 'pnpm', 'pnpm');

    expectRoots('pnpm-app/packages/backend', 'pnpm-app', 'pnpm-app');
    // A Yarn workspace is a single installation
    expectRoots('yarn/packages/app', 'yarn', 'yarn');
    // A pnpm-workspace.yaml without packages doesn't start a workspace
    expectRoots('yarn/packages/app/fixture', 'yarn', 'yarn');

    // A Yarn project is a workspace of its own, even when the patterns of a
    // pnpm workspace above include it
    expectRoots(
      'pnpm-all/yarn-lock/packages/a',
      'pnpm-all/yarn-lock',
      'pnpm-all/yarn-lock',
    );
    expectRoots(
      'pnpm-all/yarn-field/packages/a',
      'pnpm-all/yarn-field',
      'pnpm-all/yarn-field',
    );
    // Above a Yarn project without a workspaces field, the pnpm workspace
    // doesn't count, so it is a package of its own as without pnpm
    expectRoots(
      'pnpm-all/yarn-single',
      'pnpm-all/yarn-single',
      'pnpm-all/yarn-single',
    );
    expectRoots(
      'pnpm-all/yarn-single/src',
      'pnpm-all/yarn-single/src',
      'pnpm-all/yarn-single/src',
    );
    expectRoots('pnpm-all/member/src', 'pnpm-all', 'pnpm-all');
    expectRoots(
      'pnpm-all/migrated/packages/a',
      'pnpm-all',
      'pnpm-all/migrated',
    );
    expectRoots('pnpm-all/dev-engines/packages/a', 'pnpm-all', 'pnpm-all');
    expectRoots(
      'pnpm-all/npm-field/packages/a',
      'pnpm-all/npm-field',
      'pnpm-all/npm-field',
    );
    expectRoots('pnpm-all/both-lockfiles/packages/a', 'pnpm-all', 'pnpm-all');
    expectRoots(
      'pnpm-stale/apps/legacy',
      'pnpm-stale',
      'pnpm-stale/apps/legacy',
    );
    expectRoots('pnpm-stale/apps/web', 'pnpm-stale', 'pnpm-stale/apps/web');
    expectRoots('yarn-leftover/packages/a', 'yarn-leftover', 'yarn-leftover');
    expectRoots(
      'yarn-single-leftover/src',
      'yarn-single-leftover/src',
      'yarn-single-leftover/src',
    );
    expectRoots(
      'yarn-nested/nested/packages/a',
      'yarn-nested/nested',
      'yarn-nested/nested',
    );
    expectRoots('pnpm-broken/libs/a', 'pnpm-broken', 'pnpm-broken');
    expectRoots(
      'pnpm-broken/apps/backstage',
      'pnpm-broken/apps/backstage',
      'pnpm-broken/apps/backstage',
    );
    expectRoots(
      'broken-pnpm/yarn/packages/a',
      'broken-pnpm/yarn',
      'broken-pnpm/yarn',
    );

    // Without a backstage.json, the path points into the installation root
    expectRoots('standalone', 'standalone', 'standalone');

    // Nothing above a directory with a workspaces field fails the lookup
    expectRoots(
      'broken-parent/npm/packages/a',
      'broken-parent/npm',
      'broken-parent/npm',
    );
    expectRoots(
      'unreadable-parent/npm',
      'unreadable-parent/npm',
      'unreadable-parent/npm',
    );
    expectRoots(
      'broken-yarn-parent/npm',
      'broken-yarn-parent/npm',
      'broken-yarn-parent/npm',
    );
    expectRoots(
      'broken-pnpm-parent/npm',
      'broken-pnpm-parent',
      'broken-pnpm-parent',
    );
    // Below one, it still does
    cwd.mockReturnValue(resolvePath(tmpDir, 'broken-parent'));
    expect(() => targetPaths.workspaceRootDir).toThrow(
      /Failed to parse '.*broken-parent.package\.json' while searching for root/,
    );
  });

  it('can be overridden with separate roots', () => {
    const override = overrideTargetPaths({
      dir: '/ws/apps/backstage/packages/backend',
      workspaceRootDir: '/ws',
      installationRootDir: '/ws/apps/backstage',
    });
    try {
      expect(targetPaths.dir).toBe('/ws/apps/backstage/packages/backend');
      expect(targetPaths.workspaceRootDir).toBe('/ws');
      expect(targetPaths.installationRootDir).toBe('/ws/apps/backstage');
      expect(targetPaths.rootDir).toBe('/ws');
      // Resolved paths have a drive letter on Windows
      expect(targetPaths.resolveWorkspaceRoot('a')).toBe(resolvePath('/ws/a'));
      expect(targetPaths.resolveInstallationRoot('a')).toBe(
        resolvePath('/ws/apps/backstage/a'),
      );
      expect(targetPaths.resolveRoot('a')).toBe(resolvePath('/ws/a'));
      expect(targetPaths.backstageJsonPath).toBe(
        resolvePath('/ws/apps/backstage/backstage.json'),
      );
    } finally {
      override.restore();
    }

    const shared = overrideTargetPaths({
      dir: '/ws/apps/backstage',
      workspaceRootDir: '/ws',
      backstageJsonPath: '/ws/backstage.json',
    });
    try {
      expect(targetPaths.installationRootDir).toBe('/ws');
      expect(targetPaths.backstageJsonPath).toBe('/ws/backstage.json');
    } finally {
      shared.restore();
    }

    const shorthand = overrideTargetPaths('/ws');
    try {
      expect(targetPaths.workspaceRootDir).toBe('/ws');
      expect(targetPaths.installationRootDir).toBe('/ws');
    } finally {
      shorthand.restore();
    }
  });
});
