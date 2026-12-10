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

import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { getWorkspacePackageNames } from './workspacePackages';

describe('getWorkspacePackageNames', () => {
  let dir: string;

  beforeEach(async () => {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), 'cli-common-test-'));
    await fs.mkdir(path.join(dir, 'packages', 'a'), { recursive: true });
    await fs.mkdir(path.join(dir, 'packages', 'b'), { recursive: true });
    await fs.writeFile(
      path.join(dir, 'packages', 'a', 'package.json'),
      JSON.stringify({ name: 'a' }),
    );
    await fs.writeFile(
      path.join(dir, 'packages', 'b', 'package.json'),
      JSON.stringify({ name: 'b' }),
    );
  });

  afterEach(async () => {
    await fs.rm(dir, { recursive: true, force: true });
  });

  it('discovers workspaces from the workspaces array', async () => {
    await fs.writeFile(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: 'root', workspaces: ['packages/*'] }),
    );
    expect(getWorkspacePackageNames(dir).sort()).toEqual(['a', 'b', 'root']);
  });

  it('discovers workspaces from the workspaces object form', async () => {
    await fs.writeFile(
      path.join(dir, 'package.json'),
      JSON.stringify({
        name: 'root',
        workspaces: { packages: ['packages/*'] },
      }),
    );
    expect(getWorkspacePackageNames(dir).sort()).toEqual(['a', 'b', 'root']);
  });

  it('supports negated globs', async () => {
    await fs.writeFile(
      path.join(dir, 'package.json'),
      JSON.stringify({
        name: 'root',
        workspaces: ['packages/*', '!packages/b'],
      }),
    );
    expect(getWorkspacePackageNames(dir).sort()).toEqual(['a', 'root']);
  });

  it('discovers workspaces from pnpm-workspace.yaml', async () => {
    await fs.writeFile(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: 'root' }),
    );
    await fs.writeFile(
      path.join(dir, 'pnpm-workspace.yaml'),
      "packages:\n  - 'packages/*'\n",
    );
    expect(getWorkspacePackageNames(dir).sort()).toEqual(['a', 'b', 'root']);
  });

  it('returns just the root package when there is no workspace config', async () => {
    await fs.writeFile(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: 'root' }),
    );
    expect(getWorkspacePackageNames(dir)).toEqual(['root']);
  });

  it('throws when Rush workspaces are used without a lockfile', async () => {
    await fs.writeFile(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: 'root' }),
    );
    await fs.writeFile(path.join(dir, 'rush.json'), '{}');
    expect(() => getWorkspacePackageNames(dir)).toThrow(/rush/i);
  });
});
