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

import { getPackages } from '@manypkg/get-packages';
import { PackageGraph } from './PackageGraph';
import { Lockfile } from './Lockfile';
import { GitUtils } from '../git';
import { overrideTargetPaths } from '@backstage/cli-common/testUtils';

const mockListChangedFiles = jest.spyOn(GitUtils, 'listChangedFiles');
const mockReadFileAtRef = jest.spyOn(GitUtils, 'readFileAtRef');

overrideTargetPaths('/');

const testPackages = [
  {
    dir: '/packages/a',
    packageJson: {
      name: 'a',
      version: '1.0.0',
      dependencies: {
        b: '1.0.0',
      },
      devDependencies: {
        c: '1.0.0',
      },
    },
  },
  {
    dir: '/packages/b',
    packageJson: {
      name: 'b',
      version: '1.0.0',
      devDependencies: {
        c: '1.0.0',
      },
    },
  },
  {
    dir: '/packages/c',
    packageJson: {
      name: 'c',
      version: '1.0.0',
    },
  },
];

describe('PackageGraph', () => {
  it('is able to construct a graph from this repo', async () => {
    const { packages } = await getPackages(__dirname);
    const graph = PackageGraph.fromPackages(packages);
    expect(graph.has('@backstage/cli')).toBe(true);
  });

  it('creates a graph', () => {
    const graph = PackageGraph.fromPackages(testPackages);
    const a = graph.get('a');
    const b = graph.get('b');
    const c = graph.get('c');

    expect(a).toMatchObject({
      name: 'a',
      dir: '/packages/a',
      allLocalDependencies: new Map([
        ['b', b],
        ['c', c],
      ]),
      publishedLocalDependencies: new Map([['b', b]]),
      localDependencies: new Map([['b', b]]),
      localDevDependencies: new Map([['c', c]]),
      localOptionalDependencies: new Map(),
      allLocalDependents: new Map(),
      publishedLocalDependents: new Map(),
      localDependents: new Map(),
      localDevDependents: new Map(),
      localOptionalDependents: new Map(),
    });
    expect(b).toMatchObject({
      name: 'b',
      dir: '/packages/b',
      allLocalDependencies: new Map([['c', c]]),
      publishedLocalDependencies: new Map(),
      localDependencies: new Map(),
      localDevDependencies: new Map([['c', c]]),
      localOptionalDependencies: new Map(),
      allLocalDependents: new Map([['a', a]]),
      publishedLocalDependents: new Map([['a', a]]),
      localDependents: new Map([['a', a]]),
      localDevDependents: new Map(),
      localOptionalDependents: new Map(),
    });
    expect(c).toMatchObject({
      name: 'c',
      dir: '/packages/c',
      allLocalDependencies: new Map(),
      publishedLocalDependencies: new Map(),
      localDependencies: new Map(),
      localDevDependencies: new Map(),
      localOptionalDependencies: new Map(),
      allLocalDependents: new Map([
        ['a', a],
        ['b', b],
      ]),
      publishedLocalDependents: new Map(),
      localDependents: new Map(),
      localDevDependents: new Map([
        ['a', a],
        ['b', b],
      ]),
      localOptionalDependents: new Map(),
    });
  });

  it('collects package names', () => {
    const graph = PackageGraph.fromPackages(testPackages);

    expect(graph.collectPackageNames(['a'], () => undefined)).toEqual(
      new Set(['a']),
    );
    expect(
      graph.collectPackageNames(['a'], pkg => pkg.localDependencies.keys()),
    ).toEqual(new Set(['a', 'b']));
    expect(
      graph.collectPackageNames(['a'], pkg => pkg.localDevDependencies.keys()),
    ).toEqual(new Set(['a', 'c']));
    expect(
      graph.collectPackageNames(['b', 'a'], pkg =>
        pkg.localDevDependencies.keys(),
      ),
    ).toEqual(new Set(['b', 'a', 'c']));

    // Should not get stuck in cycles
    expect(graph.collectPackageNames(['a'], () => ['a', 'b', 'c'])).toEqual(
      new Set(['b', 'a', 'c']),
    );

    // Throws on unknown packages
    expect(() => graph.collectPackageNames(['a'], () => ['unknown'])).toThrow(
      `Package 'unknown' not found`,
    );
  });

  it('lists changed packages', async () => {
    const graph = PackageGraph.fromPackages(testPackages);

    mockListChangedFiles.mockResolvedValueOnce(
      [
        'README.md',
        'packages/a/src/foo.ts',
        'packages/a/src/bar.ts',
        'packages/b/package.json',
        'packages/f/src/foo.ts',
        'packages/f/README.md',
        'plugins/foo/src/index.ts',
      ].sort(),
    );

    await expect(
      graph.listChangedPackages({ ref: 'origin/master' }),
    ).resolves.toEqual([graph.get('a'), graph.get('b')]);
  });

  it('lists changed packages with lockfile analysis', async () => {
    const graph = PackageGraph.fromPackages(testPackages);

    mockListChangedFiles.mockResolvedValueOnce(
      ['README.md', 'packages/a/src/foo.ts', 'yarn.lock'].sort(),
    );
    mockReadFileAtRef.mockResolvedValueOnce(`
a@^1:
  version: "1.0.0"

c@^1:
  version: "1.0.0"
  dependencies:
      c-dep: ^1

c-dep@^2:
  version: "2.0.0"
  integrity: sha512-xyz
`);
    jest.spyOn(Lockfile, 'load').mockResolvedValueOnce(
      Lockfile.parse(`
a@^1:
  version: "1.0.0"

c@^1:
  version: "1.0.0"
  dependencies:
      c-dep: ^1

c-dep@^2:
  version: "2.0.0"
  integrity: sha512-xyz-other
`),
    );

    await expect(
      graph
        .listChangedPackages({
          ref: 'origin/master',
          analyzeLockfile: true,
        })
        .then(pkgs => pkgs.map(pkg => pkg.name)),
    ).resolves.toEqual(['a', 'c']);

    expect(mockReadFileAtRef).toHaveBeenCalledWith(
      'yarn.lock',
      'origin/master',
    );
  });

  it('detects packages affected by a removed dependency in the lockfile', async () => {
    const graph = PackageGraph.fromPackages(testPackages);

    mockListChangedFiles.mockResolvedValueOnce(['yarn.lock']);

    // The old lockfile (at the ref) has b depending on b-dep
    mockReadFileAtRef.mockResolvedValueOnce(`
a@^1:
  version: "1.0.0"

b@^1:
  version: "1.0.0"
  dependencies:
      b-dep: ^1

b-dep@^1:
  version: "1.0.0"
  integrity: sha512-old

c@^1:
  version: "1.0.0"
`);

    // The current lockfile no longer has b-dep at all
    jest.spyOn(Lockfile, 'load').mockResolvedValueOnce(
      Lockfile.parse(`
a@^1:
  version: "1.0.0"

b@^1:
  version: "1.0.0"

c@^1:
  version: "1.0.0"
`),
    );

    await expect(
      graph
        .listChangedPackages({
          ref: 'origin/master',
          analyzeLockfile: true,
        })
        .then(pkgs => pkgs.map(pkg => pkg.name)),
    ).resolves.toEqual(['b']);
  });

  it('does not mark other dependents when a new range resolves to a version present in both lockfiles', async () => {
    const graph = PackageGraph.fromPackages(testPackages);

    mockListChangedFiles.mockResolvedValueOnce(['yarn.lock']);
    mockReadFileAtRef.mockResolvedValueOnce(`
a@^1:
  version: "1.0.0"
  dependencies:
      shared: ^1.0.0

c@^1:
  version: "1.0.0"

shared@^1.0.0:
  version: "1.2.3"
  integrity: sha512-shared
`);
    // c adds a new range of shared that dedupes onto the existing 1.2.3
    jest.spyOn(Lockfile, 'load').mockResolvedValueOnce(
      Lockfile.parse(`
a@^1:
  version: "1.0.0"
  dependencies:
      shared: ^1.0.0

c@^1:
  version: "1.0.0"
  dependencies:
      shared: ^1.2.0

"shared@^1.0.0, shared@^1.2.0":
  version: "1.2.3"
  integrity: sha512-shared
`),
    );

    await expect(
      graph
        .listChangedPackages({
          ref: 'origin/master',
          analyzeLockfile: true,
        })
        .then(pkgs => pkgs.map(pkg => pkg.name)),
    ).resolves.toEqual(['c']);
  });

  it('still detects a new range that resolves to a new version', async () => {
    const graph = PackageGraph.fromPackages(testPackages);

    mockListChangedFiles.mockResolvedValueOnce(['yarn.lock']);
    mockReadFileAtRef.mockResolvedValueOnce(`
a@^1:
  version: "1.0.0"
  dependencies:
      shared: ^1.0.0

c@^1:
  version: "1.0.0"

shared@^1.0.0:
  version: "1.2.3"
  integrity: sha512-shared
`);
    jest.spyOn(Lockfile, 'load').mockResolvedValueOnce(
      Lockfile.parse(`
a@^1:
  version: "1.0.0"
  dependencies:
      shared: ^1.0.0

c@^1:
  version: "1.0.0"
  dependencies:
      shared: ^2.0.0

shared@^1.0.0:
  version: "1.2.3"
  integrity: sha512-shared

shared@^2.0.0:
  version: "2.0.0"
  integrity: sha512-shared-2
`),
    );

    await expect(
      graph
        .listChangedPackages({
          ref: 'origin/master',
          analyzeLockfile: true,
        })
        .then(pkgs => pkgs.map(pkg => pkg.name).sort()),
    ).resolves.toEqual(['c']);
  });

  it('only marks packages whose resolved version changed', async () => {
    const graph = PackageGraph.fromPackages(testPackages);

    mockListChangedFiles.mockResolvedValueOnce(['yarn.lock']);
    mockReadFileAtRef.mockResolvedValueOnce(`
a@^1:
  version: "1.0.0"
  dependencies:
      lodash: ^4.0.0

c@^1:
  version: "1.0.0"
  dependencies:
      lodash: ^3.0.0

lodash@^3.0.0:
  version: "3.10.0"
  integrity: sha512-lodash-3.10.0

lodash@^4.0.0:
  version: "4.17.20"
  integrity: sha512-lodash-4.17.20
`);
    jest.spyOn(Lockfile, 'load').mockResolvedValueOnce(
      Lockfile.parse(`
a@^1:
  version: "1.0.0"
  dependencies:
      lodash: ^4.0.0

c@^1:
  version: "1.0.0"
  dependencies:
      lodash: ^3.0.0

lodash@^3.0.0:
  version: "3.10.1"
  integrity: sha512-lodash-3.10.1

lodash@^4.0.0:
  version: "4.17.20"
  integrity: sha512-lodash-4.17.20
`),
    );

    await expect(
      graph
        .listChangedPackages({
          ref: 'origin/master',
          analyzeLockfile: true,
        })
        .then(pkgs => pkgs.map(pkg => pkg.name)),
    ).resolves.toEqual(['c']);
  });

  describe('includeDevDependencies', () => {
    const devPackages = [
      {
        dir: '/packages/app',
        packageJson: {
          name: 'app',
          version: '1.0.0',
          dependencies: { lib: '^1.0.0' },
          devDependencies: { typescript: '^5.0.0' },
        },
      },
      {
        dir: '/packages/tool',
        packageJson: {
          name: 'tool',
          version: '1.0.0',
          devDependencies: { typescript: '^5.0.0' },
        },
      },
    ];

    const lockfile = (lib: string, typescript: string) => `
"app@workspace:packages/app":
  version: "0.0.0-use.local"
  dependencies:
      lib: ^1.0.0
      typescript: ^5.0.0

"tool@workspace:packages/tool":
  version: "0.0.0-use.local"
  dependencies:
      typescript: ^5.0.0

lib@^1.0.0:
  version: "${lib}"
  checksum: lib-${lib}

typescript@^5.0.0:
  version: "${typescript}"
  checksum: typescript-${typescript}
`;

    const listChanged = async (
      before: string,
      after: string,
      includeDevDependencies?: boolean,
    ) => {
      mockListChangedFiles.mockResolvedValueOnce(['yarn.lock']);
      mockReadFileAtRef.mockResolvedValueOnce(before);
      jest.spyOn(Lockfile, 'load').mockResolvedValueOnce(Lockfile.parse(after));
      const pkgs = await PackageGraph.fromPackages(
        devPackages,
      ).listChangedPackages({
        ref: 'origin/master',
        analyzeLockfile:
          includeDevDependencies === undefined
            ? true
            : { includeDevDependencies },
      });
      return pkgs.map(pkg => pkg.name).sort();
    };

    it('includes devDependencies by default', async () => {
      await expect(
        listChanged(lockfile('1.0.0', '5.0.0'), lockfile('1.0.0', '5.1.0')),
      ).resolves.toEqual(['app', 'tool']);
    });

    it('ignores lockfile changes that only reach a package through devDependencies', async () => {
      await expect(
        listChanged(
          lockfile('1.0.0', '5.0.0'),
          lockfile('1.0.0', '5.1.0'),
          false,
        ),
      ).resolves.toEqual([]);
    });

    it('still detects changes to dependencies', async () => {
      await expect(
        listChanged(
          lockfile('1.0.0', '5.0.0'),
          lockfile('1.1.0', '5.1.0'),
          false,
        ),
      ).resolves.toEqual(['app']);
    });
  });
});
