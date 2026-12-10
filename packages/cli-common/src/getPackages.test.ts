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
import { getPackagesChecked, getPackagesSyncChecked } from './getPackages';

describe('getPackagesChecked', () => {
  let dir: string;

  beforeEach(async () => {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), 'cli-common-test-'));
    await fs.writeFile(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: 'root', workspaces: ['packages/*'] }),
    );
    await fs.mkdir(path.join(dir, 'packages', 'example'), {
      recursive: true,
    });
    await fs.writeFile(
      path.join(dir, 'packages', 'example', 'package.json'),
      JSON.stringify({ name: 'example', version: '1.0.0' }),
    );
  });

  afterEach(async () => {
    await fs.rm(dir, { recursive: true, force: true });
  });

  it('returns the packages of a yarn workspace', async () => {
    await fs.writeFile(path.join(dir, 'yarn.lock'), '');
    const repo = await getPackagesChecked(dir);
    expect(repo.tool.type).toBe('yarn');
    expect(repo.packages.map(pkg => pkg.packageJson.name)).toEqual(['example']);

    const syncRepo = getPackagesSyncChecked(dir);
    expect(syncRepo.tool.type).toBe('yarn');
    expect(syncRepo.packages.map(pkg => pkg.packageJson.name)).toEqual([
      'example',
    ]);
  });

  it('fails with a clear error when the workspace has no lockfile', async () => {
    await expect(getPackagesChecked(dir)).rejects.toThrow(
      /no lockfile next to it/,
    );
    expect(() => getPackagesSyncChecked(dir)).toThrow(/no lockfile next to it/);
  });

  it('falls back to a single package without workspaces without an error', async () => {
    await fs.writeFile(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: 'root' }),
    );
    const repo = await getPackagesChecked(dir);
    expect(repo.tool.type).toBe('root');
  });
});
