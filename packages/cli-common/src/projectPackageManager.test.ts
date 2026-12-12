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
import { resolve as resolvePath } from 'node:path';
import {
  detectProjectPackageManager,
  detectProjectWorkspace,
} from './projectPackageManager';

describe('detectProjectPackageManager', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(resolvePath(os.tmpdir(), 'cli-common-pm-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  const withLockfiles = (...names: string[]) => {
    for (const name of names) {
      fs.writeFileSync(resolvePath(tmpDir, name), '');
    }
  };

  it('lets the declared package manager win over the lockfiles', () => {
    withLockfiles('yarn.lock');
    expect(
      detectProjectPackageManager(tmpDir, {
        packageManager: 'pnpm@12.14.0+sha512.abc',
      }),
    ).toEqual({
      name: 'pnpm',
      declared: { name: 'pnpm', field: 'packageManager' },
      overriddenDevEngine: undefined,
      hasPnpmLockfile: false,
      hasYarnLockfile: true,
    });

    // The packageManager field wins over devEngines, and the first supported
    // entry of devEngines counts
    expect(
      detectProjectPackageManager(tmpDir, {
        packageManager: 'yarn@4.18.1',
        devEngines: { packageManager: [{ name: 'bun' }, { name: 'pnpm' }] },
      }),
    ).toMatchObject({
      name: 'yarn',
      declared: { name: 'yarn', field: 'packageManager' },
      overriddenDevEngine: 'pnpm',
    });
    expect(
      detectProjectPackageManager(tmpDir, {
        devEngines: { packageManager: [{ name: 'bun' }, { name: 'pnpm' }] },
      }),
    ).toMatchObject({
      name: 'pnpm',
      declared: { name: 'pnpm', field: 'devEngines.packageManager' },
    });
    expect(
      detectProjectPackageManager(tmpDir, {
        devEngines: { packageManager: { name: 'yarn' } },
      }),
    ).toMatchObject({
      name: 'yarn',
      declared: { name: 'yarn', field: 'devEngines.packageManager' },
    });
  });

  it('falls back to the lockfiles when no supported package manager is declared', () => {
    expect(detectProjectPackageManager(tmpDir, undefined)).toEqual({
      name: undefined,
      declared: undefined,
      overriddenDevEngine: undefined,
      hasPnpmLockfile: false,
      hasYarnLockfile: false,
    });

    withLockfiles('yarn.lock');
    expect(
      detectProjectPackageManager(tmpDir, { packageManager: 'npm@10.0.0' }),
    ).toMatchObject({
      name: 'yarn',
      declared: { name: 'npm', field: 'packageManager' },
    });
    expect(
      detectProjectPackageManager(tmpDir, {
        devEngines: { packageManager: [{ name: 'bun' }] },
      }),
    ).toMatchObject({
      name: 'yarn',
      declared: { name: 'bun', field: 'devEngines.packageManager' },
    });

    // pnpm-lock.yaml wins over a yarn.lock left behind after a migration
    withLockfiles('pnpm-lock.yaml');
    expect(detectProjectPackageManager(tmpDir, {})).toMatchObject({
      name: 'pnpm',
      hasPnpmLockfile: true,
      hasYarnLockfile: true,
    });
  });
});

describe('detectProjectWorkspace', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(resolvePath(os.tmpdir(), 'cli-common-ws-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  const withFiles = (files: Record<string, string>) => {
    for (const [name, content] of Object.entries(files)) {
      fs.writeFileSync(resolvePath(tmpDir, name), content);
    }
  };

  it('reads the packages of a pnpm workspace, also next to a workspaces field', () => {
    expect(detectProjectWorkspace(tmpDir, undefined)).toBeUndefined();
    expect(detectProjectWorkspace(tmpDir, {})).toBeUndefined();
    expect(
      detectProjectWorkspace(tmpDir, { workspaces: ['packages/*'] }),
    ).toEqual({ type: 'workspaces', patterns: ['packages/*'] });
    expect(
      detectProjectWorkspace(tmpDir, {
        workspaces: { packages: ['packages/*', 'plugins/*'] },
      }),
    ).toEqual({ type: 'workspaces', patterns: ['packages/*', 'plugins/*'] });
    // A workspaces field without a list is still a workspace
    expect(detectProjectWorkspace(tmpDir, { workspaces: {} })).toEqual({
      type: 'workspaces',
      patterns: undefined,
    });

    // A file with only settings belongs to a single package
    withFiles({ 'pnpm-workspace.yaml': 'nodeLinker: hoisted\n' });
    expect(detectProjectWorkspace(tmpDir, {})).toBeUndefined();
    expect(
      detectProjectWorkspace(tmpDir, { workspaces: ['packages/*'] }),
    ).toEqual({ type: 'workspaces', patterns: ['packages/*'] });

    // pnpm doesn't read the workspaces field, so its own list wins
    withFiles({
      'pnpm-workspace.yaml': "packages:\n  - apps/*\n  - '!apps/x'\n",
    });
    const pnpmWorkspace = { type: 'pnpm', patterns: ['apps/*', '!apps/x'] };
    expect(detectProjectWorkspace(tmpDir, undefined)).toEqual(pnpmWorkspace);
    expect(detectProjectWorkspace(tmpDir, {})).toEqual(pnpmWorkspace);
    expect(
      detectProjectWorkspace(tmpDir, { workspaces: ['legacy/*'] }),
    ).toEqual(pnpmWorkspace);
    expect(
      detectProjectWorkspace(tmpDir, {
        workspaces: ['legacy/*'],
        packageManager: 'pnpm@12.14.0',
      }),
    ).toEqual(pnpmWorkspace);
    // A yarn.lock without a package.json makes no Yarn project
    withFiles({ 'yarn.lock': '' });
    expect(detectProjectWorkspace(tmpDir, undefined)).toEqual(pnpmWorkspace);

    // A file that can't be parsed counts as a workspace
    withFiles({ 'pnpm-workspace.yaml': 'packages: [\n' });
    expect(
      detectProjectWorkspace(tmpDir, { packageManager: 'pnpm@12.14.0' }),
    ).toEqual({ type: 'pnpm', parseError: expect.any(Error) });
  });

  it('does not read pnpm-workspace.yaml in a Yarn project', () => {
    withFiles({ 'pnpm-workspace.yaml': 'packages:\n  - apps/*\n' });

    expect(
      detectProjectWorkspace(tmpDir, {
        workspaces: ['packages/*'],
        packageManager: 'yarn@4.18.1',
      }),
    ).toEqual({ type: 'workspaces', patterns: ['packages/*'] });
    expect(
      detectProjectWorkspace(tmpDir, { packageManager: 'yarn@4.18.1' }),
    ).toBeUndefined();

    withFiles({ 'yarn.lock': '', 'pnpm-workspace.yaml': 'packages: [\n' });
    expect(detectProjectWorkspace(tmpDir, {})).toBeUndefined();
    expect(
      detectProjectWorkspace(tmpDir, { workspaces: ['packages/*'] }),
    ).toEqual({ type: 'workspaces', patterns: ['packages/*'] });
  });
});
