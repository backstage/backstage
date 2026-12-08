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

import { createPackageHasher } from './packageHash';

function node(name: string, deps: string[] = []) {
  const n: any = {
    name,
    packageJson: { name },
    dir: `/repo/${name}`,
    allLocalDependencies: new Map(),
    _deps: deps,
  };
  return n;
}

/** Converts native paths, such as `C:\\repo\\a` on Windows, to `/repo/a` */
function toPosix(file: string) {
  return file.replace(/^[A-Za-z]:/, '').replace(/\\/g, '/');
}

describe('createPackageHasher', () => {
  const files: Record<string, Record<string, string>> = {
    a: { 'src/index.ts': 'a1' },
    b: { 'src/index.ts': 'b1' },
    c: { 'src/index.ts': 'c1' },
    shared: { 'root.json': 'root1' },
  };
  const nodes = new Map([
    ['a', node('a', ['b'])],
    ['b', node('b', ['c'])],
    ['c', node('c')],
  ]);
  for (const n of nodes.values()) {
    for (const dep of n._deps) {
      n.allLocalDependencies.set(dep, nodes.get(dep));
    }
  }
  const graph: any = {
    get: (name: string) => nodes.get(name),
    collectPackageNames: (
      start: string[],
      edges: (n: any) => Iterable<string>,
    ) => {
      const result = new Set<string>();
      const queue = [...start];
      while (queue.length) {
        const name = queue.shift()!;
        if (!result.has(name)) {
          result.add(name);
          queue.push(...edges(nodes.get(name)));
        }
      }
      return result;
    },
  };
  const deps = {
    listFiles: async (dir: string) =>
      Object.keys(files[toPosix(dir).split('/')[2]]),
    readFile: async (file: string) => {
      const [, , name, ...rest] = toPosix(file).split('/');
      const content = files[name]?.[rest.join('/')];
      if (content === undefined) {
        throw Object.assign(new Error('missing'), { code: 'ENOENT' });
      }
      return Buffer.from(content);
    },
  };
  const lockfile: any = {
    getDependencyTreeHash: (name: string) => `lock-${name}`,
  };

  const hash = (
    name: string,
    args: string[] = [],
    target = 'test',
    env: Record<string, string> = {},
  ) =>
    createPackageHasher({
      graph,
      lockfile,
      sharedFiles: ['/repo/shared/root.json'],
      target: {
        name: target,
        packageCommand: ['package', 'test'],
        scriptName: 'test',
      },
      deps,
    })({ pkg: nodes.get(name), scriptArgs: [], scriptEnv: env } as any, args);

  it('falls back to the external dependency roots when the workspace package is not in the lockfile', async () => {
    const withDeps = node('x');
    withDeps.packageJson = {
      name: 'x',
      dependencies: { react: '^19.0.0', lodash: '^4.0.0' },
      devDependencies: { typescript: '^5.0.0' },
    };
    const localOnly: any = {
      ...graph,
      collectPackageNames: (start: string[]) => new Set(start),
    };
    let seenRoots: string[] | undefined;
    const missingWorkspaceLock: any = {
      getDependencyTreeHash: () => {
        throw new Error("Package 'x' not found in lockfile");
      },
      getExternalDependencyTreeHash: (roots: string[]) => {
        seenRoots = roots;
        return 'external-hash';
      },
    };
    const hashPackage = createPackageHasher({
      graph: localOnly,
      lockfile: missingWorkspaceLock,
      target: {
        name: 'test',
        packageCommand: ['package', 'test'],
        scriptName: 'test',
      },
      deps: {
        listFiles: async () => [],
        readFile: async () => Buffer.from(''),
      },
    });
    await hashPackage(
      { pkg: withDeps, scriptArgs: [], scriptEnv: {} } as any,
      [],
    );
    expect(seenRoots?.sort()).toEqual(['lodash', 'react', 'typescript']);
  });

  it('includes the external dependency roots of local dependencies in the fallback', async () => {
    const a = node('a', ['b']);
    a.packageJson = { name: 'a', dependencies: { b: '*', react: '^19.0.0' } };
    const b = node('b', ['c']);
    b.packageJson = { name: 'b', dependencies: { c: '*', lodash: '^4.0.0' } };
    const c = node('c');
    c.packageJson = { name: 'c', devDependencies: { typescript: '^5.0.0' } };
    a.allLocalDependencies.set('b', b);
    b.allLocalDependencies.set('c', c);
    const chain = new Map([
      ['a', a],
      ['b', b],
      ['c', c],
    ]);
    const chainGraph: any = {
      get: (name: string) => chain.get(name),
      collectPackageNames: (
        start: string[],
        edges: (n: any) => Iterable<string>,
      ) => {
        const result = new Set<string>();
        const queue = [...start];
        while (queue.length) {
          const name = queue.shift()!;
          if (!result.has(name)) {
            result.add(name);
            queue.push(...edges(chain.get(name)));
          }
        }
        return result;
      },
    };
    let seenRoots: string[] | undefined;
    const hashPackage = createPackageHasher({
      graph: chainGraph,
      lockfile: {
        getDependencyTreeHash: () => {
          throw new Error("Package 'a' not found in lockfile");
        },
        getExternalDependencyTreeHash: (roots: string[]) => {
          seenRoots = roots;
          return 'external-hash';
        },
      } as any,
      target: {
        name: 'test',
        packageCommand: ['package', 'test'],
        scriptName: 'test',
      },
      deps: {
        listFiles: async () => [],
        readFile: async () => Buffer.from(''),
      },
    });
    await hashPackage({ pkg: a, scriptArgs: [], scriptEnv: {} } as any, []);
    expect(seenRoots?.sort()).toEqual(['lodash', 'react', 'typescript']);
  });

  it('rethrows lockfile errors that are not about a missing workspace entry', async () => {
    const localOnly: any = {
      ...graph,
      collectPackageNames: (start: string[]) => new Set(start),
    };
    const corruptLock: any = {
      getDependencyTreeHash: () => {
        throw new Error('lockfile is corrupt');
      },
    };
    const hashPackage = createPackageHasher({
      graph: localOnly,
      lockfile: corruptLock,
      target: {
        name: 'test',
        packageCommand: ['package', 'test'],
        scriptName: 'test',
      },
      deps: {
        listFiles: async () => [],
        readFile: async () => Buffer.from(''),
      },
    });
    await expect(
      hashPackage({ pkg: node('x'), scriptArgs: [], scriptEnv: {} } as any, []),
    ).rejects.toThrow('lockfile is corrupt');
  });

  it('includes the inherited environment in the hash', async () => {
    const original = process.env.BACKSTAGE_HASH_PROBE;
    try {
      process.env.BACKSTAGE_HASH_PROBE = 'one';
      const first = await hash('a');
      process.env.BACKSTAGE_HASH_PROBE = 'two';
      const second = await hash('a');
      expect(first).not.toBe(second);
    } finally {
      if (original === undefined) {
        delete process.env.BACKSTAGE_HASH_PROBE;
      } else {
        process.env.BACKSTAGE_HASH_PROBE = original;
      }
    }
  });

  it('changes with its own contents, transitive dependencies, args and target', async () => {
    const base = await hash('a');
    expect(await hash('a')).toBe(base);

    expect(await hash('a', ['--x'])).not.toBe(base);
    expect(await hash('a', [], 'other')).not.toBe(base);
    expect(await hash('a', [], 'test', { A: '1' })).not.toBe(base);
    // Only the package itself matters for a package without dependents
    const cBase = await hash('c');

    files.c['src/index.ts'] = 'c2';
    expect(await hash('a')).not.toBe(base);
    expect(await hash('c')).not.toBe(cBase);
    files.c['src/index.ts'] = 'c1';

    // Shared configuration affects every package
    files.shared['root.json'] = 'root2';
    expect(await hash('a')).not.toBe(base);
    files.shared['root.json'] = 'root1';
    files.a['src/new.ts'] = 'uncommitted';
    expect(await hash('a')).not.toBe(base);
    expect(await hash('c')).toBe(cBase);
  });
});
