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

import fs from 'fs-extra';
import { join as joinPath } from 'node:path';
import { PnpmLockfile } from './PnpmLockfile';

const fixturesDir = joinPath(__dirname, '__fixtures__');
const pinnedDir = joinPath(fixturesDir, 'pinned');

async function readFixture(name: string) {
  return fs.readFile(joinPath(fixturesDir, name, 'pnpm-lock.yaml'), 'utf8');
}

// Names workspace packages after their directory
const namedByDir = {
  readWorkspacePackageJsons: async (dirs: string[]) =>
    dirs.map(dir => ({
      name: dir === '.' ? 'root' : `@fixture/${dir.split('/').pop()}`,
    })),
};

// Reads the workspace packages of the fixture workspace
const fromPinnedDir = {
  readWorkspacePackageJsons: (dirs: string[]) =>
    Promise.all(
      dirs.map(dir =>
        fs
          .readJson(joinPath(pinnedDir, dir, 'package.json'))
          .catch(() => undefined),
      ),
    ),
};

const PNPM_PACKAGES = ['pnpm', '@pnpm/exe.linux-x64', '@pnpm/exe.darwin-arm64'];

describe('PnpmLockfile', () => {
  // The pnpm lockfile libraries are ES modules, which are slow to load the
  // first time in tests
  beforeAll(async () => {
    await import('@pnpm/lockfile.fs');
    await import('@pnpm/deps.path');
  }, 60_000);

  it('should load a lockfile with a pinned package manager', async () => {
    const lockfile = await PnpmLockfile.load(
      joinPath(pinnedDir, 'pnpm-lock.yaml'),
      fromPinnedDir,
    );

    // The packages of the pinned package manager live in the first document
    // and must be ignored, while the workspace projects are named through
    // their package.json files
    expect([...lockfile.keys()].sort()).toEqual([
      '@fixture/a',
      '@fixture/b',
      'fixture-root',
      'is-number',
      'is-odd',
      'js-tokens',
      'kind-of',
      'loose-envify',
      'my-alias',
      'react',
      'react-dom',
      'scheduler',
    ]);
    for (const name of PNPM_PACKAGES) {
      expect(lockfile.get(name)).toBeUndefined();
    }

    // Direct dependencies use the specifier as range, transitive ones the version
    expect(lockfile.get('is-number')).toEqual([
      { range: '6.0.0', version: '6.0.0', transitive: true },
      { range: '^7.0.0', version: '7.0.0' },
    ]);
    expect(lockfile.get('is-odd')).toEqual([
      { range: '^3.0.0', version: '3.0.1' },
    ]);
    expect(lockfile.get('loose-envify')).toEqual([
      { range: '1.4.0', version: '1.4.0', transitive: true },
    ]);
    // Optional dependencies
    expect(lockfile.get('kind-of')).toEqual([
      { range: '^6.0.0', version: '6.0.3' },
    ]);
    // Aliased packages keep the alias name and the version of the real package
    expect(lockfile.get('my-alias')).toEqual([
      { range: 'is-odd@^3.0.0', version: '3.0.1' },
    ]);
    // Peer dependency suffixes are stripped from the version
    expect(lockfile.get('react-dom')).toEqual([
      { range: '^18.3.1', version: '18.3.1' },
    ]);
    expect(lockfile.get('react')).toEqual([
      { range: '^18.3.1', version: '18.3.1' },
    ]);
    // Workspace projects, both as dependencies and as projects, with links
    // relative to the workspace root
    expect(lockfile.get('@fixture/b')).toEqual([
      { range: 'workspace:^', version: 'link:packages/b' },
      { range: 'workspace:packages/b', version: 'link:packages/b' },
    ]);
    expect(lockfile.get('@fixture/a')).toEqual([
      { range: 'workspace:packages/a', version: 'link:packages/a' },
    ]);
    expect(lockfile.get('fixture-root')).toEqual([
      { range: 'workspace:.', version: 'link:.' },
    ]);
    expect(lockfile.get('nonexistent')).toBeUndefined();
  });

  it('should parse both lockfile layouts the same way', async () => {
    const pinned = await PnpmLockfile.parse(await readFixture('pinned'));
    const unpinned = await PnpmLockfile.parse(await readFixture('unpinned'));

    // Without a way to read the workspace packages, they are listed under
    // their directory instead of their name
    const keys = [...unpinned.keys()].sort();
    expect(keys).toEqual(
      expect.arrayContaining(['.', 'packages/a', 'packages/b', '@fixture/b']),
    );
    expect(keys).not.toContain('@fixture/a');
    expect(keys).not.toContain('fixture-root');
    for (const name of PNPM_PACKAGES) {
      expect(keys).not.toContain(name);
    }

    expect([...pinned.keys()].sort()).toEqual(keys);
    for (const name of keys) {
      expect(pinned.get(name)).toEqual(unpinned.get(name));
    }
    expect(unpinned.get('@fixture/b')).toEqual([
      { range: 'workspace:^', version: 'link:packages/b' },
    ]);
    expect(unpinned.get('packages/b')).toEqual([
      { range: 'workspace:packages/b', version: 'link:packages/b' },
    ]);
    expect(unpinned.get('is-number')).toEqual([
      { range: '6.0.0', version: '6.0.0', transitive: true },
      { range: '^7.0.0', version: '7.0.0' },
    ]);
  });

  it('should create a simplified dependency graph', async () => {
    const lockfile = await PnpmLockfile.load(
      joinPath(pinnedDir, 'pnpm-lock.yaml'),
      fromPinnedDir,
    );
    const graph = lockfile.createSimplifiedDependencyGraph();

    expect([...graph.keys()].sort()).toEqual([...lockfile.keys()].sort());
    expect(graph.get('fixture-root')).toEqual(new Set(['is-number']));
    expect(graph.get('@fixture/a')).toEqual(
      new Set(['@fixture/b', 'my-alias', 'react', 'react-dom', 'kind-of']),
    );
    expect(graph.get('@fixture/b')).toEqual(new Set(['is-odd']));
    // Resolved peer dependencies are part of the snapshot dependencies
    expect(graph.get('react-dom')).toEqual(
      new Set(['loose-envify', 'react', 'scheduler']),
    );
    expect(graph.get('react')).toEqual(new Set(['loose-envify']));
    // Aliases resolve to the dependencies of the real package
    expect(graph.get('my-alias')).toEqual(new Set(['is-number']));
    expect(graph.get('is-odd')).toEqual(new Set(['is-number']));
    expect(graph.get('js-tokens')).toEqual(new Set());
    expect(graph.get('kind-of')).toEqual(new Set());
  });

  it('should diff lockfiles', async () => {
    const pinned = await PnpmLockfile.load(
      joinPath(pinnedDir, 'pnpm-lock.yaml'),
      fromPinnedDir,
    );
    const bumped = await PnpmLockfile.parse(
      await readFixture('bumped'),
      fromPinnedDir,
    );

    expect(pinned.diff(pinned)).toEqual({
      added: [],
      changed: [],
      removed: [],
    });

    // kind-of is downgraded from 6.0.3 to 6.0.2 with the same range, and
    // @fixture/a, which depends on it, resolves it differently
    const kindOfChanges = {
      added: [],
      changed: [
        { name: 'kind-of', range: '^6.0.0' },
        { name: '@fixture/a', range: 'workspace:packages/a' },
      ],
      removed: [],
    };
    expect(bumped.diff(pinned)).toEqual(kindOfChanges);
    expect(pinned.diff(bumped)).toEqual(kindOfChanges);

    const small = await PnpmLockfile.parse(
      `
lockfileVersion: '9.0'

importers:

  .:
    devDependencies:
      is-number:
        specifier: ^7.0.0
        version: 7.0.0
      react:
        specifier: ^18.0.0
        version: 18.3.1

packages:

  is-number@7.0.0:
    resolution: {integrity: sha512-41Cifkg6e8TylSpdtTpeLVMqvSBEVzTttHvERD741+pnZ8ANv0004MRL43QKPDlK9cGvNp6NZWZUBlbGXYxxng==}

  react@18.3.1:
    resolution: {integrity: sha512-wS+hAgJShR0KhEvPJArfuPVN1+Hz1t0Y6n5jLrGQbkb4urgPE/0Rve+1kMB1v/oWgHgm4WIcV+i7F2pTVj+2iQ==}

  foo@1.0.0:
    resolution: {integrity: sha512-foo}

snapshots:

  is-number@7.0.0: {}

  react@18.3.1: {}

  foo@1.0.0: {}
`,
      {
        readWorkspacePackageJsons: async dirs =>
          dirs.map(() => ({ name: 'fixture-root' })),
      },
    );

    const diff = small.diff(pinned);
    expect(diff.changed).toEqual([]);
    expect(diff.added).toEqual([
      { name: 'react', range: '^18.0.0' },
      { name: 'foo', range: '1.0.0' },
    ]);
    // Everything but is-number@^7.0.0 and the root, which both lockfiles share
    expect(diff.removed).toHaveLength(
      [...pinned.keys()].flatMap(name => pinned.get(name)!).length - 2,
    );
    expect(diff.removed).toEqual(
      expect.arrayContaining([
        { name: 'is-number', range: '6.0.0' },
        { name: 'react', range: '^18.3.1' },
        { name: 'my-alias', range: 'is-odd@^3.0.0' },
        { name: '@fixture/b', range: 'workspace:^' },
        { name: '@fixture/b', range: 'workspace:packages/b' },
      ]),
    );
    expect(diff.removed).not.toContainEqual({
      name: 'is-number',
      range: '^7.0.0',
    });

    expect(() =>
      pinned.diff({
        get: () => undefined,
        keys: () => [][Symbol.iterator](),
        createSimplifiedDependencyGraph: () => new Map(),
        diff: () => ({ added: [], changed: [], removed: [] }),
        getDependencyTreeHash: () => '',
        getResolvedPackages: () => new Map(),
      }),
    ).toThrow('A pnpm-lock.yaml file can only be diffed with another one');

    // Changes can't be attributed to workspace packages without their names
    const unnamed = await PnpmLockfile.parse(await readFixture('pinned'));
    expect(() => unnamed.diff(pinned)).toThrow(
      'The workspace packages in pnpm-lock.yaml could not be named',
    );
    expect(() => pinned.diff(unnamed)).toThrow(
      'The workspace packages in pnpm-lock.yaml could not be named',
    );
  });

  it('should generate dependency tree hashes', async () => {
    const pinned = await PnpmLockfile.load(
      joinPath(pinnedDir, 'pnpm-lock.yaml'),
      fromPinnedDir,
    );
    const unpinned = await PnpmLockfile.parse(
      await readFixture('unpinned'),
      fromPinnedDir,
    );
    const bumped = await PnpmLockfile.parse(
      await readFixture('bumped'),
      fromPinnedDir,
    );

    const hashA = pinned.getDependencyTreeHash('@fixture/a');
    expect(hashA).toMatch(/^[0-9a-f]{40}$/);
    expect(unpinned.getDependencyTreeHash('@fixture/a')).toBe(hashA);

    // @fixture/a depends on kind-of, which is bumped, while @fixture/b does not
    expect(bumped.getDependencyTreeHash('@fixture/a')).not.toBe(hashA);
    expect(bumped.getDependencyTreeHash('@fixture/b')).toBe(
      pinned.getDependencyTreeHash('@fixture/b'),
    );
    expect(bumped.getDependencyTreeHash('react-dom')).toBe(
      pinned.getDependencyTreeHash('react-dom'),
    );
    expect(pinned.getDependencyTreeHash('@fixture/a')).not.toBe(
      pinned.getDependencyTreeHash('@fixture/b'),
    );

    expect(() => pinned.getDependencyTreeHash('nonexistent')).toThrow(
      "Package 'nonexistent' not found in lockfile",
    );
  });

  it('lists the packages that workspace packages resolve to', async () => {
    const lockfile = await PnpmLockfile.parse(
      `
lockfileVersion: '9.0'

importers:

  packages/a:
    dependencies:
      '@fixture/b':
        specifier: workspace:^
        version: link:../b
      is-odd:
        specifier: ^3.0.0
        version: 3.0.1

  packages/b:
    devDependencies:
      is-number:
        specifier: ^7.0.0
        version: 7.0.0

packages:

  is-number@6.0.0:
    resolution: {integrity: sha512-number6}

  is-number@7.0.0:
    resolution: {integrity: sha512-number7}

  is-odd@3.0.1:
    resolution: {integrity: sha512-odd301}

snapshots:

  is-number@6.0.0: {}

  is-number@7.0.0: {}

  is-odd@3.0.1:
    dependencies:
      is-number: 6.0.0
`,
      namedByDir,
    );

    expect(lockfile.getResolvedPackages(['@fixture/a'])).toEqual(
      new Map([
        [
          'importer:packages/a',
          {
            name: '@fixture/a',
            id: 'importer:packages/a',
            dependencies: [
              {
                name: '@fixture/b',
                key: 'importer:packages/b',
                id: 'importer:packages/b',
              },
              {
                name: 'is-odd',
                key: 'is-odd@3.0.1',
                id: 'is-odd@3.0.1#sha512-odd301#',
              },
            ],
          },
        ],
        [
          'is-odd@3.0.1',
          {
            name: 'is-odd',
            id: 'is-odd@3.0.1#sha512-odd301#',
            dependencies: [
              {
                name: 'is-number',
                key: 'is-number@6.0.0',
                id: 'is-number@6.0.0#sha512-number6#',
              },
            ],
          },
        ],
        [
          'is-number@6.0.0',
          {
            name: 'is-number',
            id: 'is-number@6.0.0#sha512-number6#',
            dependencies: [],
          },
        ],
        [
          'importer:packages/b',
          {
            name: '@fixture/b',
            id: 'importer:packages/b',
            dependencies: [
              {
                name: 'is-number',
                key: 'is-number@7.0.0',
                id: 'is-number@7.0.0#sha512-number7#',
              },
            ],
          },
        ],
        [
          'is-number@7.0.0',
          {
            name: 'is-number',
            id: 'is-number@7.0.0#sha512-number7#',
            dependencies: [],
          },
        ],
      ]),
    );
  });

  it('should follow the exact versions and patches that packages resolve to', async () => {
    const createLockfile = (options: {
      aVersion: string;
      bVersion: string;
      patchHash?: string;
      aliasVersion?: string;
    }) => {
      const patched = (version: string) =>
        options.patchHash && version === '3.0.1'
          ? `${version}(patch_hash=${options.patchHash})`
          : version;
      return PnpmLockfile.parse(
        `
lockfileVersion: '9.0'

importers:

  packages/a:
    dependencies:
      is-odd:
        specifier: ^3.0.0
        version: ${patched(options.aVersion)}
      wrapper:
        specifier: ^1.0.0
        version: 1.0.0

  packages/b:
    dependencies:
      is-odd:
        specifier: ^3.0.0
        version: ${patched(options.bVersion)}

packages:

  is-number@6.0.0:
    resolution: {integrity: sha512-number6}

  is-number@7.0.0:
    resolution: {integrity: sha512-number7}

  is-odd@3.0.0:
    resolution: {integrity: sha512-odd300}

  is-odd@3.0.1:
    resolution: {integrity: sha512-odd301}

  wrapper@1.0.0:
    resolution: {integrity: sha512-wrapper}

snapshots:

  is-number@6.0.0: {}

  is-number@7.0.0: {}

  is-odd@3.0.0:
    dependencies:
      is-number: 6.0.0

  is-odd@${patched('3.0.1')}:
    dependencies:
      is-number: 6.0.0

  wrapper@1.0.0:
    dependencies:
      number-alias: is-number@${options.aliasVersion ?? '7.0.0'}
`,
        namedByDir,
      );
    };

    const base = await createLockfile({ aVersion: '3.0.1', bVersion: '3.0.0' });
    expect(base.get('is-odd')).toEqual([
      { range: '^3.0.0', version: '3.0.0' },
      { range: '^3.0.0', version: '3.0.1' },
    ]);
    // A range with several versions is the same as itself
    expect(base.diff(base)).toEqual({ added: [], changed: [], removed: [] });
    // Aliases of transitive dependencies resolve to the real package
    expect(base.createSimplifiedDependencyGraph().get('wrapper')).toEqual(
      new Set(['is-number']),
    );

    // The two workspace packages swap the versions they resolve to, which
    // leaves the versions of the range as they were
    const swapped = await createLockfile({
      aVersion: '3.0.0',
      bVersion: '3.0.1',
    });
    expect(swapped.diff(base)).toEqual({
      added: [],
      changed: [
        { name: '@fixture/a', range: 'workspace:packages/a' },
        { name: '@fixture/b', range: 'workspace:packages/b' },
      ],
      removed: [],
    });
    expect(swapped.getDependencyTreeHash('@fixture/a')).not.toBe(
      base.getDependencyTreeHash('@fixture/a'),
    );
    expect(swapped.getDependencyTreeHash('@fixture/b')).not.toBe(
      base.getDependencyTreeHash('@fixture/b'),
    );

    // One of the two versions of the range changes
    const updated = await createLockfile({
      aVersion: '3.0.1',
      bVersion: '3.0.1',
    });
    expect(updated.diff(base).changed).toEqual(
      expect.arrayContaining([{ name: 'is-odd', range: '^3.0.0' }]),
    );

    // A changed patch changes the package without changing its version
    const patched = await createLockfile({
      aVersion: '3.0.1',
      bVersion: '3.0.0',
      patchHash: 'aaa',
    });
    const repatched = await createLockfile({
      aVersion: '3.0.1',
      bVersion: '3.0.0',
      patchHash: 'bbb',
    });
    expect(patched.get('is-odd')).toEqual(base.get('is-odd'));
    expect(repatched.diff(patched).changed).toEqual([
      { name: 'is-odd', range: '^3.0.0' },
      { name: '@fixture/a', range: 'workspace:packages/a' },
    ]);
    expect(repatched.getDependencyTreeHash('@fixture/a')).not.toBe(
      patched.getDependencyTreeHash('@fixture/a'),
    );
    expect(patched.getDependencyTreeHash('@fixture/a')).not.toBe(
      base.getDependencyTreeHash('@fixture/a'),
    );
    expect(repatched.getDependencyTreeHash('@fixture/b')).toBe(
      base.getDependencyTreeHash('@fixture/b'),
    );

    // An update behind a transitive alias reaches the package that uses it
    const aliasUpdated = await createLockfile({
      aVersion: '3.0.1',
      bVersion: '3.0.0',
      aliasVersion: '6.0.0',
    });
    expect(aliasUpdated.getDependencyTreeHash('@fixture/a')).not.toBe(
      base.getDependencyTreeHash('@fixture/a'),
    );
    expect(aliasUpdated.getDependencyTreeHash('@fixture/b')).toBe(
      base.getDependencyTreeHash('@fixture/b'),
    );
    // Both versions behind the alias are in the lockfile before and after, so
    // the change shows in the package that resolves the alias differently,
    // and in the workspace package that depends on it
    expect(aliasUpdated.diff(base)).toEqual({
      added: [],
      changed: [
        { name: 'wrapper', range: '^1.0.0' },
        { name: '@fixture/a', range: 'workspace:packages/a' },
      ],
      removed: [],
    });
  });

  it('detects when two aliases of a package swap versions', async () => {
    const createLockfile = (xVersion: string, yVersion: string) =>
      PnpmLockfile.parse(
        `
lockfileVersion: '9.0'

importers:

  packages/a:
    dependencies:
      wrapper:
        specifier: ^1.0.0
        version: 1.0.0

packages:

  is-number@6.0.0:
    resolution: {integrity: sha512-number6}

  is-number@7.0.0:
    resolution: {integrity: sha512-number7}

  wrapper@1.0.0:
    resolution: {integrity: sha512-wrapper}

snapshots:

  is-number@6.0.0: {}

  is-number@7.0.0: {}

  wrapper@1.0.0:
    dependencies:
      x: is-number@${xVersion}
      y: is-number@${yVersion}
`,
        namedByDir,
      );

    const base = await createLockfile('6.0.0', '7.0.0');
    const swapped = await createLockfile('7.0.0', '6.0.0');
    expect(base.createSimplifiedDependencyGraph().get('wrapper')).toEqual(
      new Set(['is-number']),
    );
    expect(swapped.getDependencyTreeHash('@fixture/a')).not.toBe(
      base.getDependencyTreeHash('@fixture/a'),
    );
    expect(swapped.diff(base)).toEqual({
      added: [],
      changed: [
        { name: 'wrapper', range: '^1.0.0' },
        { name: '@fixture/a', range: 'workspace:packages/a' },
      ],
      removed: [],
    });
  });

  it('distinguishes peer resolutions of the same package version', async () => {
    const parse = (a: string, b: string) =>
      PnpmLockfile.parse(
        `lockfileVersion: '9.0'
importers:
  packages/a:
    dependencies:
      lib: {specifier: ^1.0.0, version: 1.0.0(peer@${a})}
  packages/b:
    dependencies:
      lib: {specifier: ^1.0.0, version: 1.0.0(peer@${b})}
  packages/c:
    dependencies:
      lib: {specifier: ^1.0.0, version: 1.0.0(peer@1.0.0)}
packages:
  lib@1.0.0:
    resolution: {integrity: sha512-lib}
    peerDependencies: {peer: '*'}
  peer@1.0.0: {}
  peer@2.0.0: {}
snapshots:
  lib@1.0.0(peer@1.0.0):
    dependencies: {peer: 1.0.0}
  lib@1.0.0(peer@2.0.0):
    dependencies: {peer: 2.0.0}
  peer@1.0.0: {}
  peer@2.0.0: {}
`,
        namedByDir,
      );

    // Both snapshots stay in the lockfile. Only their consumers change.
    const base = await parse('1.0.0', '2.0.0');
    const swapped = await parse('2.0.0', '1.0.0');
    for (const name of ['@fixture/a', '@fixture/b']) {
      expect(swapped.getDependencyTreeHash(name)).not.toBe(
        base.getDependencyTreeHash(name),
      );
    }
    expect(swapped.getDependencyTreeHash('@fixture/c')).toBe(
      base.getDependencyTreeHash('@fixture/c'),
    );
    expect(swapped.diff(base)).toEqual({
      added: [],
      changed: [
        { name: '@fixture/a', range: 'workspace:packages/a' },
        { name: '@fixture/b', range: 'workspace:packages/b' },
      ],
      removed: [],
    });
    expect(swapped.get('lib')).toEqual([{ range: '^1.0.0', version: '1.0.0' }]);
  });

  it('should collapse links to the same workspace project from different depths', async () => {
    const withDeep = await PnpmLockfile.parse(
      `
lockfileVersion: '9.0'

importers:

  .:
    dependencies:
      '@fixture/b':
        specifier: workspace:^
        version: link:packages/b
      external:
        specifier: link:../external
        version: link:../external

  packages/a:
    dependencies:
      '@fixture/b':
        specifier: workspace:^
        version: link:../b

  packages/nested/deep/c:
    dependencies:
      '@fixture/b':
        specifier: workspace:*
        version: link:../../../b

  packages/b:
    dependencies:
      is-number:
        specifier: ^7.0.0
        version: 7.0.0

packages:

  is-number@7.0.0:
    resolution: {integrity: sha512-41Cifkg6e8TylSpdtTpeLVMqvSBEVzTttHvERD741+pnZ8ANv0004MRL43QKPDlK9cGvNp6NZWZUBlbGXYxxng==}

snapshots:

  is-number@7.0.0: {}
`,
      namedByDir,
    );

    // The link version is relative to the workspace root, no matter the
    // depth of the project that depends on it
    expect(withDeep.get('@fixture/b')).toEqual([
      { range: 'workspace:*', version: 'link:packages/b' },
      { range: 'workspace:^', version: 'link:packages/b' },
      { range: 'workspace:packages/b', version: 'link:packages/b' },
    ]);
    // Links outside of the workspace keep their relative path
    expect(withDeep.get('external')).toEqual([
      { range: 'link:../external', version: 'link:../external' },
    ]);

    // Adding a dependent at another depth does not affect the dependency
    const withoutDeep = await PnpmLockfile.parse(
      `
lockfileVersion: '9.0'

importers:

  .:
    dependencies:
      '@fixture/b':
        specifier: workspace:^
        version: link:packages/b

  packages/b:
    dependencies:
      is-number:
        specifier: ^7.0.0
        version: 7.0.0

packages:

  is-number@7.0.0:
    resolution: {integrity: sha512-41Cifkg6e8TylSpdtTpeLVMqvSBEVzTttHvERD741+pnZ8ANv0004MRL43QKPDlK9cGvNp6NZWZUBlbGXYxxng==}

snapshots:

  is-number@7.0.0: {}
`,
      namedByDir,
    );
    expect(withoutDeep.get('@fixture/b')).toEqual([
      { range: 'workspace:^', version: 'link:packages/b' },
      { range: 'workspace:packages/b', version: 'link:packages/b' },
    ]);
    // A dependent with another range does not change the hash of the package
    expect(withDeep.getDependencyTreeHash('@fixture/b')).toBe(
      withoutDeep.getDependencyTreeHash('@fixture/b'),
    );
    expect(withDeep.diff(withoutDeep)).toEqual({
      added: [
        { name: '@fixture/b', range: 'workspace:*' },
        { name: 'external', range: 'link:../external' },
        { name: '@fixture/a', range: 'workspace:packages/a' },
        { name: '@fixture/c', range: 'workspace:packages/nested/deep/c' },
      ],
      changed: [],
      removed: [],
    });
  });

  it('should list packages from git, tarballs, and directories by their version', async () => {
    const CODELOAD =
      'https://codeload.github.com/sindresorhus/is-plain-obj/tar.gz/68e8cc77bb1bbd0bf7d629d3574b6ca70289b2cc';
    const FORK_COMMIT = '0b1f1d7c3e5a2f4d6b8c9e0a1b2c3d4e5f6a7b8c';
    // The git package is installed from a branch, which moves to new commits
    const parseWithCommit = (commit: string) =>
      PnpmLockfile.parse(
        `
lockfileVersion: '9.0'

importers:

  .:
    dependencies:
      git-pkg:
        specifier: git+https://git.example.com/acme/git-pkg.git#main
        version: git+https://git.example.com/acme/git-pkg.git#${commit}
      is-plain-obj:
        specifier: github:sindresorhus/is-plain-obj#v4.1.0
        version: ${CODELOAD}
      local-pkg:
        specifier: file:./local-pkg
        version: file:local-pkg
      tgz-pkg:
        specifier: file:../tgz-pkg.tgz
        version: file:../tgz-pkg.tgz

packages:

  git-pkg@git+https://git.example.com/acme/git-pkg.git#${commit}:
    resolution: {commit: ${commit}, repo: https://git.example.com/acme/git-pkg.git, type: git}
    version: 2.0.0

  is-plain-obj@${CODELOAD}:
    resolution: {gitHosted: true, integrity: sha512-tBxVqhvSj4X5mAZMMOO+Z5q9JhvyQTkg3PNIYlSNuSkxd6Hd54thpkiTZWnxL4SIBjxPQrjHzRbA1MGWLEIyEQ==, tarball: ${CODELOAD}}
    version: 4.1.0

  local-pkg@file:local-pkg:
    resolution: {directory: local-pkg, type: directory}

  fork-pkg@git+https://git.example.com/acme/fork-pkg.git#${FORK_COMMIT}:
    resolution: {commit: ${FORK_COMMIT}, repo: https://git.example.com/acme/fork-pkg.git, type: git}
    version: 1.5.0

  tgz-pkg@file:../tgz-pkg.tgz:
    resolution: {integrity: sha512-NTkoMowDQPXiZsivEi+JAmR+2lFmlVDXzf6epSX73TJMCs/p85CG4MFFzYMvKhDIH1RB9hNE8l+RUh4+9JlXhw==, tarball: file:../tgz-pkg.tgz}
    version: 3.0.0

snapshots:

  git-pkg@git+https://git.example.com/acme/git-pkg.git#${commit}: {}

  is-plain-obj@${CODELOAD}: {}

  local-pkg@file:local-pkg:
    dependencies:
      fork-pkg: git+https://git.example.com/acme/fork-pkg.git#${FORK_COMMIT}

  fork-pkg@git+https://git.example.com/acme/fork-pkg.git#${FORK_COMMIT}: {}

  tgz-pkg@file:../tgz-pkg.tgz: {}
`,
        namedByDir,
      );
    const lockfile = await parseWithCommit(
      '99759b9febeadeae593cf53b72652c8f91616116',
    );

    expect(lockfile.get('git-pkg')).toEqual([
      {
        range: 'git+https://git.example.com/acme/git-pkg.git#main',
        version: '2.0.0',
      },
    ]);
    expect(lockfile.get('is-plain-obj')).toEqual([
      { range: 'github:sindresorhus/is-plain-obj#v4.1.0', version: '4.1.0' },
    ]);
    expect(lockfile.get('tgz-pkg')).toEqual([
      { range: 'file:../tgz-pkg.tgz', version: '3.0.0' },
    ]);
    // pnpm doesn't write the version of a local directory to the lockfile
    expect(lockfile.get('local-pkg')).toEqual([
      { range: 'file:./local-pkg', version: 'file:local-pkg' },
    ]);
    // A transitive package keeps its source as the range, so that its
    // version isn't taken for a registry version
    expect(lockfile.get('fork-pkg')).toEqual([
      {
        range: `git+https://git.example.com/acme/fork-pkg.git#${FORK_COMMIT}`,
        version: '1.5.0',
        transitive: true,
      },
    ]);

    // A new commit with the same version is still a change
    const moved = await parseWithCommit(
      'b43a9c0c894868cee2e5f185026033ac9b45b75b',
    );
    expect(moved.diff(lockfile)).toEqual({
      added: [],
      changed: [
        {
          name: 'git-pkg',
          range: 'git+https://git.example.com/acme/git-pkg.git#main',
        },
        { name: 'root', range: 'workspace:.' },
      ],
      removed: [],
    });
    expect(moved.getDependencyTreeHash('root')).not.toBe(
      lockfile.getDependencyTreeHash('root'),
    );
  });

  it('should reject lockfiles that cannot be parsed', async () => {
    await expect(
      PnpmLockfile.parse(`lockfileVersion: '6.0'\n`),
    ).rejects.toThrow(
      "Unsupported pnpm-lock.yaml version '6.0', only version 9 lockfiles are supported",
    );
    await expect(PnpmLockfile.parse('')).rejects.toThrow(
      'Failed pnpm-lock.yaml parse, the lockfile is empty',
    );
    await expect(PnpmLockfile.parse('importers: [\n')).rejects.toThrow(
      'Failed pnpm-lock.yaml parse',
    );
    await expect(
      PnpmLockfile.parse(`lockfileVersion: '9.0'\nsnapshots:\n  nope: {}\n`),
    ).rejects.toThrow("Failed to parse pnpm-lock.yaml package 'nope'");
  });
});
