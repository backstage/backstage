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

import path from 'node:path';
import { createPackageHasher } from './packageHash';

function node(name: string, deps: string[] = []) {
  const n: any = {
    name,
    packageJson: { name },
    dir: path.resolve('/repo', name),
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
    included: string[] = [],
  ) =>
    createPackageHasher({
      graph,
      lockfile,
      sharedFiles: [path.resolve('/repo/shared/root.json')],
      target: {
        name: target,
        packageCommand: ['package', 'test'],
        scriptName: 'test',
      },
      deps,
    })(
      { pkg: nodes.get(name), scriptArgs: [], scriptEnv: env } as any,
      args,
      included,
    );

  it('changes the hash when a declared shared file disappears', async () => {
    const present = await hash('a');
    delete files.shared;
    try {
      const absent = await hash('a');
      expect(absent).not.toBe(present);
    } finally {
      files.shared = { 'root.json': 'root1' };
    }
    expect(await hash('a')).toBe(present);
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
