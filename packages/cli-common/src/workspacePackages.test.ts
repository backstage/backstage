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

  it('discovers workspaces from a single-line pnpm-workspace.yaml', async () => {
    await fs.writeFile(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: 'root' }),
    );
    await fs.writeFile(
      path.join(dir, 'pnpm-workspace.yaml'),
      "packages: ['packages/*', '!packages/b']\n",
    );
    expect(getWorkspacePackageNames(dir).sort()).toEqual(['a', 'root']);
  });

  it('discovers Rush projects from packageName declarations', async () => {
    await fs.writeFile(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: 'root' }),
    );
    await fs.writeFile(
      path.join(dir, 'rush.json'),
      JSON.stringify({
        projects: [
          { packageName: 'a', projectFolder: 'packages/a' },
          { packageName: 'b', projectFolder: 'packages/b' },
        ],
      }),
    );
    expect(getWorkspacePackageNames(dir).sort()).toEqual(['a', 'b', 'root']);
  });

  it('discovers Rush projects from project folder strings', async () => {
    await fs.writeFile(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: 'root' }),
    );
    await fs.writeFile(
      path.join(dir, 'rush.json'),
      JSON.stringify({ projects: ['packages/a', 'packages/b'] }),
    );
    expect(getWorkspacePackageNames(dir).sort()).toEqual(['a', 'b', 'root']);
  });

  it('discovers the enclosing workspace when running from a nested package', async () => {
    await fs.writeFile(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: 'root', workspaces: ['packages/*'] }),
    );
    expect(
      getWorkspacePackageNames(path.join(dir, 'packages', 'a')).sort(),
    ).toEqual(['a', 'b', 'root']);
  });

  it('returns just the nested package when it lives outside any workspace', async () => {
    // no package.json/workspace config at the tmpdir root level
    expect(getWorkspacePackageNames(path.join(dir, 'packages', 'a'))).toEqual([
      'a',
    ]);
  });

  it('returns just the root package when there is no workspace config', async () => {
    await fs.writeFile(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: 'root' }),
    );
    expect(getWorkspacePackageNames(dir)).toEqual(['root']);
  });

  it('discovers Lerna packages from lerna.json', async () => {
    await fs.writeFile(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: 'root' }),
    );
    await fs.writeFile(
      path.join(dir, 'lerna.json'),
      JSON.stringify({ packages: ['packages/*'] }),
    );
    expect(getWorkspacePackageNames(dir).sort()).toEqual(['a', 'b', 'root']);
  });

  it('falls back to packages/* for lerna.json without a packages field', async () => {
    await fs.writeFile(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: 'root' }),
    );
    await fs.writeFile(path.join(dir, 'lerna.json'), JSON.stringify({}));
    expect(getWorkspacePackageNames(dir).sort()).toEqual(['a', 'b', 'root']);
  });

  it('prefers pnpm-workspace.yaml over a stale package.json workspaces field', async () => {
    await fs.writeFile(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: 'root', workspaces: ['does-not-exist/*'] }),
    );
    await fs.writeFile(
      path.join(dir, 'pnpm-workspace.yaml'),
      "packages:\n  - 'packages/*'\n",
    );
    expect(getWorkspacePackageNames(dir).sort()).toEqual(['a', 'b', 'root']);
  });

  it('returns the standalone package name for a manifest-free subdirectory', async () => {
    await fs.writeFile(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: 'root' }),
    );
    await fs.mkdir(path.join(dir, 'dist'), { recursive: true });
    expect(getWorkspacePackageNames(path.join(dir, 'dist'))).toEqual(['root']);
  });

  it('discovers Rush projects from rush.json with comments and trailing commas', async () => {
    await fs.writeFile(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: 'root' }),
    );
    await fs.writeFile(
      path.join(dir, 'rush.json'),
      [
        '{',
        '  // rush project registrations',
        '  "projects": [',
        '    { "packageName": "a", "projectFolder": "packages/a" },',
        '    { "packageName": "b", "projectFolder": "packages/b" },',
        '  ],',
        '}',
        '',
      ].join('\n'),
    );
    expect(getWorkspacePackageNames(dir).sort()).toEqual(['a', 'b', 'root']);
  });

  it('discovers the enclosing workspace from a subdirectory without a manifest', async () => {
    await fs.writeFile(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: 'root', workspaces: ['packages/*'] }),
    );
    await fs.mkdir(path.join(dir, 'packages', 'a', 'dist'), {
      recursive: true,
    });
    expect(
      getWorkspacePackageNames(path.join(dir, 'packages', 'a', 'dist')).sort(),
    ).toEqual(['a', 'b', 'root']);
  });

  it('throws when workspace patterns match no named packages', async () => {
    await fs.writeFile(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: 'root', workspaces: ['does-not-exist/*'] }),
    );
    expect(() => getWorkspacePackageNames(dir)).toThrow(/does-not-exist/);
  });

  it('throws on malformed root package.json instead of skipping it', async () => {
    await fs.writeFile(path.join(dir, 'package.json'), '{ not json');
    expect(() => getWorkspacePackageNames(dir)).toThrow(/package.json/);
  });

  it('throws on a workspace package.json that cannot be read', async () => {
    await fs.writeFile(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: 'root', workspaces: ['packages/*'] }),
    );
    // Replace a package.json with a directory so reading it fails
    await fs.rm(path.join(dir, 'packages', 'a', 'package.json'));
    await fs.mkdir(path.join(dir, 'packages', 'a', 'package.json'));
    expect(() => getWorkspacePackageNames(dir)).toThrow(/package.json/);
  });

  it('throws on malformed pnpm-workspace.yaml', async () => {
    await fs.writeFile(
      path.join(dir, 'package.json'),
      JSON.stringify({ name: 'root' }),
    );
    await fs.writeFile(
      path.join(dir, 'pnpm-workspace.yaml'),
      'packages: [unclosed',
    );
    expect(() => getWorkspacePackageNames(dir)).toThrow(/pnpm-workspace.yaml/);
  });
});
