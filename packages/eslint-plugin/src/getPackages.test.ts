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
import path from 'node:path';
import getPackages from '../lib/getPackages';

function writeJson(filePath: string, data: object) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data));
}

describe('getPackages', () => {
  let root: string;

  beforeEach(() => {
    root = fs.realpathSync(
      fs.mkdtempSync(path.join(os.tmpdir(), 'backstage-eslint-plugin-')),
    );
    writeJson(path.join(root, 'package.json'), {
      name: 'root',
      private: true,
      workspaces: ['packages/*', 'packages/outer/plugins/*'],
    });
    writeJson(path.join(root, 'packages/a/package.json'), { name: 'a' });
    writeJson(path.join(root, 'packages/a-b/package.json'), { name: 'a-b' });
    writeJson(path.join(root, 'packages/outer/package.json'), {
      name: 'outer',
    });
    writeJson(path.join(root, 'packages/outer/plugins/inner/package.json'), {
      name: 'inner',
    });
  });

  afterEach(() => {
    getPackages(root)?.clearCache();
    jest.restoreAllMocks();
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('finds the package that a path belongs to', () => {
    const packages = getPackages(root)!;
    const nameOf = (p: string) =>
      packages.byPath(path.join(root, p))?.packageJson.name;

    expect(packages.list.map(p => p.packageJson.name).sort()).toEqual([
      'a',
      'a-b',
      'inner',
      'outer',
    ]);

    // Nested packages resolve to the closest package. Lookups are cached per
    // directory, so the outer directories are looked up first here, to check
    // that their cached results do not leak into the nested package.
    expect(nameOf('packages/outer/plugins/other.ts')).toBe('outer');
    expect(nameOf('packages/outer/src/index.ts')).toBe('outer');
    expect(nameOf('packages/outer/plugins/inner/src/index.ts')).toBe('inner');
    expect(nameOf('packages/outer/plugins/inner/src/other.ts')).toBe('inner');
    expect(nameOf('packages/outer/plugins/inner')).toBe('inner');
    expect(nameOf('packages/outer/plugins/sibling.ts')).toBe('outer');

    // Files at any depth, and package directories themselves
    expect(nameOf('packages/a/src/index.ts')).toBe('a');
    expect(nameOf('packages/a/src/deep/nested/file.ts')).toBe('a');
    expect(nameOf('packages/a/package.json')).toBe('a');
    expect(nameOf('packages/a')).toBe('a');
    expect(nameOf('packages/a/..config.js')).toBe('a');

    // A package whose name starts with another package's directory name
    expect(nameOf('packages/a-b/src/index.ts')).toBe('a-b');

    // Paths that are relative or not normalized
    expect(
      packages.byPath(
        path.relative(process.cwd(), path.join(root, 'packages/a/src/x.ts')),
      )?.packageJson.name,
    ).toBe('a');
    expect(
      packages.byPath(`${root}/packages/outer/plugins/inner/../../src/x.ts`)
        ?.packageJson.name,
    ).toBe('outer');

    // Directories that were cached by earlier lookups, and trailing slashes
    expect(nameOf('packages/a/src/deep')).toBe('a');
    expect(nameOf('packages/a/src')).toBe('a');
    expect(nameOf(`packages/a${path.sep}`)).toBe('a');

    // Paths outside of any package, also once their result is cached
    expect(nameOf('package.json')).toBeUndefined();
    expect(nameOf('scripts/build.js')).toBeUndefined();
    expect(nameOf('scripts/build.js')).toBeUndefined();
    expect(nameOf('scripts')).toBeUndefined();
    expect(nameOf('packages/not-a-package/index.ts')).toBeUndefined();
    expect(packages.byPath(path.dirname(root))).toBeUndefined();
  });

  it('reloads packages after the cache expires', () => {
    const now = jest.spyOn(Date, 'now').mockReturnValue(1000);
    const packages = getPackages(root)!;
    const file = path.join(root, 'packages/new/src/index.ts');
    expect(packages.byPath(file)).toBeUndefined();

    writeJson(path.join(root, 'packages/new/package.json'), { name: 'new' });

    now.mockReturnValue(5000);
    expect(getPackages(root)).toBe(packages);

    now.mockReturnValue(7000);
    const reloaded = getPackages(root)!;
    expect(reloaded).not.toBe(packages);
    expect(reloaded.byPath(file)?.packageJson.name).toBe('new');
  });

  it('reloads packages after the cache is cleared', () => {
    // Keep the cache from expiring during the test
    jest.spyOn(Date, 'now').mockReturnValue(1000);
    const packages = getPackages(root)!;
    const file = path.join(root, 'packages/new/src/index.ts');
    expect(packages.byPath(file)).toBeUndefined();

    writeJson(path.join(root, 'packages/new/package.json'), { name: 'new' });
    expect(getPackages(root)!.byPath(file)).toBeUndefined();

    packages.clearCache();
    expect(getPackages(root)!.byPath(file)?.packageJson.name).toBe('new');
  });
});
