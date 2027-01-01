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
import { dirname, join as joinPath } from 'node:path';
import typeDeps from './type-deps';

const context = {
  args: [],
  info: { usage: 'backstage-repo-tools type-deps', name: 'type-deps' },
} as unknown as Parameters<typeof typeDeps>[0];

type InstalledPackage = {
  manifest: Record<string, unknown>;
  files?: Record<string, string>;
};

type Fixture = {
  /** Dependencies declared by the pkg workspace */
  deps?: Record<string, string>;
  /** Dev dependencies declared by the pkg workspace */
  devDeps?: Record<string, string>;
  /** Peer dependencies declared by the pkg workspace */
  peerDeps?: Record<string, string>;
  /** Internal imports map of the pkg workspace */
  packageImports?: Record<string, string>;
  /** Files under pkg/dist, path to content */
  distFiles?: Record<string, string>;
  /** Packages installed under node_modules, name to manifest and files */
  installed?: Record<string, InstalledPackage>;
};

describe('type-deps', () => {
  const originalCwd = process.cwd();
  let tmpDir: string;
  let exit: jest.SpyInstance;
  let error: jest.SpyInstance;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(joinPath(os.tmpdir(), 'type-deps-'));
    fs.writeFileSync(
      joinPath(tmpDir, 'package.json'),
      JSON.stringify({ name: 'root', private: true }),
    );
    process.chdir(tmpDir);
    exit = jest
      .spyOn(process, 'exit')
      .mockImplementation((() => {}) as () => never);
    error = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
    process.chdir(originalCwd);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  function writeFixture({
    deps,
    devDeps,
    peerDeps,
    packageImports,
    distFiles,
    installed,
  }: Fixture) {
    fs.writeFileSync(
      joinPath(tmpDir, 'package.json'),
      JSON.stringify({ name: 'root', private: true, workspaces: ['pkg'] }),
    );
    fs.writeFileSync(joinPath(tmpDir, 'yarn.lock'), '');
    fs.mkdirSync(joinPath(tmpDir, 'pkg'), { recursive: true });
    fs.writeFileSync(
      joinPath(tmpDir, 'pkg/package.json'),
      JSON.stringify({
        name: 'pkg',
        version: '1.0.0',
        main: 'dist/index.js',
        types: 'dist/index.d.ts',
        dependencies: deps,
        devDependencies: devDeps,
        peerDependencies: peerDeps,
        imports: packageImports,
      }),
    );
    for (const [path, content] of Object.entries(distFiles ?? {})) {
      const filePath = joinPath(tmpDir, 'pkg/dist', path);
      fs.mkdirSync(dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, content);
    }
    for (const [name, { manifest, files }] of Object.entries(installed ?? {})) {
      const packageDir = joinPath(tmpDir, 'node_modules', name);
      fs.mkdirSync(packageDir, { recursive: true });
      fs.writeFileSync(
        joinPath(packageDir, 'package.json'),
        JSON.stringify({ name, version: '1.0.0', ...manifest }),
      );
      for (const [path, content] of Object.entries(files ?? {})) {
        const filePath = joinPath(packageDir, path);
        fs.mkdirSync(dirname(filePath), { recursive: true });
        fs.writeFileSync(filePath, content);
      }
    }
  }

  function rmInstalled(name: string, file?: string) {
    fs.rmSync(
      file
        ? joinPath(tmpDir, 'node_modules', name, file)
        : joinPath(tmpDir, 'node_modules', name),
      { recursive: true, force: true },
    );
  }

  it('fails if there are no built packages to check, and passes otherwise', async () => {
    await typeDeps(context);

    expect(exit).toHaveBeenCalledWith(1);
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining('No packages with built type declarations'),
    );

    exit.mockClear();
    error.mockClear();
    writeFixture({ distFiles: { 'index.d.ts': 'export {};\n' } });

    await typeDeps(context);

    expect(error).not.toHaveBeenCalled();
    expect(exit).not.toHaveBeenCalled();
  });

  it('accepts ESM-only dependencies whose exports lack a require condition', async () => {
    writeFixture({
      deps: { '@fake/esm-only': '1.0.0' },
      distFiles: {
        'index.d.ts':
          "import type { Ctx } from '@fake/esm-only/context';\nexport type { Ctx };\n",
      },
      installed: {
        // Installed, but ESM-only: no "require" or "default" export
        // condition, so require.resolve cannot see it
        '@fake/esm-only': {
          manifest: {
            type: 'module',
            exports: {
              '.': { types: './dist/index.d.ts', import: './dist/index.js' },
              './context': {
                types: './dist/context.d.ts',
                import: './dist/context.js',
              },
            },
          },
          files: {
            'dist/index.d.ts': 'export type Ctx = { a: number };\n',
            'dist/context.d.ts': 'export type Ctx = { a: number };\n',
          },
        },
      },
    });

    await typeDeps(context);

    expect(error).not.toHaveBeenCalled();
    expect(exit).not.toHaveBeenCalled();

    // The fallback is not a blanket pass: if the dependency is not actually
    // installed anywhere Node would look for it, it is still an error.
    rmInstalled('@fake/esm-only');

    exit.mockClear();
    error.mockClear();

    await typeDeps(context);

    expect(error).toHaveBeenCalledWith(
      expect.stringContaining('Missing a type dependency: @fake/esm-only'),
    );
    expect(exit).toHaveBeenCalledWith(2);
  });

  it('resolves scoped subpath specifiers through the package root', async () => {
    writeFixture({
      deps: { '@fake/esm-only': '1.0.0' },
      distFiles: {
        'index.d.ts':
          "import type { Ctx } from '@fake/esm-only/sub';\nexport type { Ctx };\n",
      },
      installed: {
        '@fake/esm-only': {
          manifest: {
            type: 'module',
            exports: {
              '.': { types: './dist/index.d.ts', import: './dist/index.js' },
              './sub': { types: './dist/sub.d.ts', import: './dist/sub.js' },
            },
          },
          files: { 'dist/sub.d.ts': 'export type Ctx = { a: number };\n' },
        },
      },
    });

    await typeDeps(context);

    expect(error).not.toHaveBeenCalled();
    expect(exit).not.toHaveBeenCalled();
  });

  it('still errors for subpaths the installed package does not export', async () => {
    writeFixture({
      deps: { '@fake/esm-only': '1.0.0' },
      // A typo'd or stale import: the package is installed and ships types,
      // but this subpath is not one of its exports
      distFiles: {
        'index.d.ts':
          "import type { Ctx } from '@fake/esm-only/doesNotExist';\nexport type { Ctx };\n",
      },
      installed: {
        '@fake/esm-only': {
          manifest: {
            type: 'module',
            exports: {
              '.': { types: './dist/index.d.ts', import: './dist/index.js' },
              './context': {
                types: './dist/context.d.ts',
                import: './dist/context.js',
              },
            },
          },
        },
      },
    });

    await typeDeps(context);

    expect(error).toHaveBeenCalledWith(
      expect.stringContaining(
        'Missing a type dependency: @fake/esm-only/doesNotExist',
      ),
    );
    expect(exit).toHaveBeenCalledWith(2);
  });

  it('still errors for ESM-only dependencies that ship no types', async () => {
    writeFixture({
      deps: { '@fake/esm-only': '1.0.0' },
      distFiles: {
        'index.d.ts':
          "import type { Ctx } from '@fake/esm-only/notypes';\nexport type { Ctx };\n",
      },
      installed: {
        // Installed and ESM-only, but it declares no types for the subpath:
        // neither a "types" field nor a "types" export condition
        '@fake/esm-only': {
          manifest: {
            type: 'module',
            exports: {
              '.': { import: './dist/index.js' },
              './notypes': { import: './dist/notypes.js' },
            },
          },
        },
      },
    });

    await typeDeps(context);

    expect(error).toHaveBeenCalledWith(
      expect.stringContaining(
        'Missing a type dependency: @fake/esm-only/notypes',
      ),
    );
    expect(exit).toHaveBeenCalledWith(2);
  });

  it('accepts wildcard and versioned types export conditions', async () => {
    writeFixture({
      deps: { '@fake/esm-only': '1.0.0' },
      // A root import resolved through a versioned "types@" condition, and a
      // subpath import resolved through a wildcard export pattern
      distFiles: {
        'index.d.ts':
          "import type { Ctx } from '@fake/esm-only';\n" +
          "import type { Sub } from '@fake/esm-only/helpers/util.js';\n" +
          'export type { Ctx, Sub };\n',
      },
      installed: {
        '@fake/esm-only': {
          manifest: {
            type: 'module',
            exports: {
              '.': {
                'types@>=5.0': './dist/index.d.ts',
                import: './dist/index.js',
              },
              './helpers/*.js': {
                types: './dist/helpers/*.d.ts',
                import: './dist/helpers/*.js',
              },
            },
          },
          files: {
            'dist/index.d.ts': 'export type Ctx = { a: number };\n',
            'dist/helpers/util.d.ts': 'export type Sub = { b: number };\n',
          },
        },
      },
    });

    await typeDeps(context);

    expect(error).not.toHaveBeenCalled();
    expect(exit).not.toHaveBeenCalled();
  });

  it('applies typesVersions and null export targets like TypeScript', async () => {
    writeFixture({
      deps: { '@fake/typed': '1.0.0' },
      // Subpath types are only reachable through typesVersions
      distFiles: {
        'index.d.ts':
          "import type { H } from '@fake/typed/helpers/util';\nexport type { H };\n",
      },
      installed: {
        '@fake/typed': {
          manifest: {
            type: 'module',
            types: './dist/index.d.ts',
            typesVersions: { '*': { 'helpers/*': ['./dist/helpers/*'] } },
            exports: {
              '.': { types: './dist/index.d.ts', import: './dist/index.js' },
              './helpers/*': { import: './dist/helpers/*.js' },
              './internal/*': null,
            },
          },
          files: {
            'dist/index.d.ts': 'export type H = { a: number };\n',
            'dist/helpers/util.d.ts': 'export type H = { a: number };\n',
          },
        },
      },
    });

    await typeDeps(context);

    expect(error).not.toHaveBeenCalled();
    expect(exit).not.toHaveBeenCalled();

    // A subpath excluded with a null export target is still an error
    writeFixture({
      deps: { '@fake/typed': '1.0.0' },
      distFiles: {
        'index.d.ts':
          "import type { H } from '@fake/typed/internal/secret';\nexport type { H };\n",
      },
    });

    exit.mockClear();
    error.mockClear();

    await typeDeps(context);

    expect(error).toHaveBeenCalledWith(
      expect.stringContaining(
        'Missing a type dependency: @fake/typed/internal/secret',
      ),
    );
    expect(exit).toHaveBeenCalledWith(2);
  });

  it('collects re-exports, import types and chunk files from declarations', async () => {
    writeFixture({
      deps: { '@fake/esm-only': '1.0.0' },
      // A package re-export and an import() type, neither of which the old
      // regex scanner collected, plus a relative chunk file that is only
      // reachable by resolving the .js extension to its .d.ts
      distFiles: {
        'index.d.ts':
          "export * from '@fake/esm-only/sub';\n" +
          "export type { Deep } from './deep.js';\n",
        'deep.d.ts':
          "export type Deep = import('@fake/esm-only/context').Ctx;\n",
      },
      installed: {
        '@fake/esm-only': {
          manifest: {
            type: 'module',
            exports: {
              '.': { types: './dist/index.d.ts', import: './dist/index.js' },
              './sub': { types: './dist/sub.d.ts', import: './dist/sub.js' },
              './context': {
                types: './dist/context.d.ts',
                import: './dist/context.js',
              },
            },
          },
          files: {
            'dist/sub.d.ts': 'export type Sub = { a: number };\n',
            'dist/context.d.ts': 'export type Ctx = { a: number };\n',
          },
        },
      },
    });

    await typeDeps(context);

    expect(error).not.toHaveBeenCalled();
    expect(exit).not.toHaveBeenCalled();

    // Re-exports are checked like imports: removing the declarations for
    // the re-exported subpath must fail the check
    rmInstalled('@fake/esm-only', 'dist/sub.d.ts');

    exit.mockClear();
    error.mockClear();

    await typeDeps(context);

    expect(error).toHaveBeenCalledWith(
      expect.stringContaining('Missing a type dependency: @fake/esm-only/sub'),
    );
    expect(exit).toHaveBeenCalledWith(2);
  });

  it('ignores ambient module declarations', async () => {
    writeFixture({
      deps: { '@fake/esm-only': '1.0.0' },
      // Wildcard asset shims and types provided for untyped libraries
      // supply types rather than consume them, so they must not be counted
      // as dependencies
      distFiles: {
        'index.d.ts':
          "declare module '*.svg';\n" +
          "declare module 'some-untyped-lib';\n" +
          "import type { Ctx } from '@fake/esm-only/context';\n" +
          'export type { Ctx };\n',
      },
      installed: {
        '@fake/esm-only': {
          manifest: {
            type: 'module',
            exports: {
              '.': { types: './dist/index.d.ts', import: './dist/index.js' },
              './context': {
                types: './dist/context.d.ts',
                import: './dist/context.js',
              },
            },
          },
          files: {
            'dist/index.d.ts': 'export type Ctx = { a: number };\n',
            'dist/context.d.ts': 'export type Ctx = { a: number };\n',
          },
        },
      },
    });

    await typeDeps(context);

    expect(error).not.toHaveBeenCalled();
    expect(exit).not.toHaveBeenCalled();
  });

  it('requires packages that the published types import or augment to be declared', async () => {
    const installed = Object.fromEntries(
      ['@fake/dep', '@fake/peer', '@fake/dev', '@fake/augmented'].map(name => [
        name,
        {
          manifest: { types: './index.d.ts' },
          files: { 'index.d.ts': 'export interface Ctx { a: number }\n' },
        },
      ]),
    );
    const distFiles = {
      'index.d.ts':
        "import type { Readable } from 'node:stream';\n" +
        "import type { EventEmitter } from 'events';\n" +
        "import type { Ctx } from '@fake/dep';\n" +
        "export type Peer = import('@fake/peer').Ctx;\n" +
        "export type Dev = import('@fake/dev').Ctx;\n" +
        "declare module '@fake/augmented' {\n  interface Ctx { b: string }\n}\n" +
        'export type { Ctx, Readable, EventEmitter };\n',
    };

    // Everything resolves through the shared node_modules, as it would with
    // hoisting, but only some of it is declared
    writeFixture({ deps: { '@fake/dep': '1.0.0' }, distFiles, installed });

    await typeDeps(context);

    const output = error.mock.calls.map(args => args.join(' ')).join('\n');
    for (const name of ['@fake/peer', '@fake/dev', '@fake/augmented']) {
      expect(output).toContain(
        `not declared in dependencies or peerDependencies: ${name}`,
      );
    }
    expect(output).not.toMatch(/@fake\/dep$/m);
    expect(output).not.toMatch(/stream|events/);
    expect(exit).toHaveBeenCalledWith(2);

    // A dev dependency must be moved, and a peer or regular dependency is
    // enough for the rest
    writeFixture({
      deps: { '@fake/dep': '1.0.0', '@fake/augmented': '1.0.0' },
      devDeps: { '@fake/dev': '1.0.0' },
      peerDeps: { '@fake/peer': '1.0.0' },
      distFiles,
    });
    exit.mockClear();
    error.mockClear();

    await typeDeps(context);

    const movedOutput = error.mock.calls.map(args => args.join(' ')).join('\n');
    expect(movedOutput).toMatch(
      /Move from .*devDependencies.* to .*dependencies.*: .*@fake\/dev/,
    );
    expect(movedOutput).not.toContain('not declared');
    expect(exit).toHaveBeenCalledWith(2);
  });

  it('accepts types from declared @types packages, and imports that are not packages', async () => {
    const untyped = {
      manifest: { main: 'index.js' },
      files: { 'index.js': '' },
    };
    const types = {
      manifest: { types: 'index.d.ts' },
      files: { 'index.d.ts': 'export type A = string;\n' },
    };
    const fixture: Fixture = {
      distFiles: {
        'index.d.ts':
          "export type { A } from '@fake/untyped';\n" +
          "export type { A as B } from 'untyped/sub';\n" +
          "export type { A as C } from 'untyped';\n" +
          "export type { A as D } from '#internal';\n" +
          "import { jest } from '@jest/globals';\n" +
          'export type Mock = jest.Mock;\n',
        'internal.d.ts': 'export type A = string;\n',
      },
      installed: {
        '@fake/untyped': untyped,
        '@types/fake__untyped': types,
        untyped: {
          ...untyped,
          files: { 'index.js': '', 'sub.js': '' },
        },
        '@types/untyped': types,
        '@jest/globals': types,
        jest: untyped,
      },
    };
    const packageImports = { '#internal': './dist/internal.d.ts' };
    const deps = { '@jest/globals': '1.0.0' };
    const typesDeps = {
      '@types/fake__untyped': '1.0.0',
      '@types/untyped': '1',
    };

    writeFixture({
      ...fixture,
      deps: { ...deps, ...typesDeps },
      packageImports,
    });

    await typeDeps(context);

    expect(error).not.toHaveBeenCalled();
    expect(exit).not.toHaveBeenCalled();

    writeFixture({
      ...fixture,
      deps: { ...deps, '@fake/untyped': '1.0.0', untyped: '1.0.0' },
      devDeps: typesDeps,
      packageImports,
    });

    await typeDeps(context);

    const output = error.mock.calls.map(args => args.join(' ')).join('\n');
    for (const name of Object.keys(typesDeps)) {
      const matches = output.match(
        new RegExp(
          `Move from .*devDependencies.* to .*dependencies.*: .*${name}`,
          'g',
        ),
      );
      expect(matches).toHaveLength(1);
    }
    expect(output).not.toContain('not declared');
    expect(exit).toHaveBeenCalledWith(2);
  });
});
