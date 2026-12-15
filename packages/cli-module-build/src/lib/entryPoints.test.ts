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

import { readEntryPoints } from './entryPoints';

describe('readEntryPoints', () => {
  const pkg = { name: 'test-package', version: '1.0.0' };
  const defaultEntry = {
    mount: '.',
    path: 'src/index.ts',
    name: 'index',
    ext: '.ts',
  };

  it.each([
    ['src/index.ts', '.ts'],
    ['./src/index.tsx', '.tsx'],
    ['src/plugin.tsx', '.tsx'],
    ['src/main.js', '.js'],
    ['src/main.jsx', '.jsx'],
    ['source/plugin.tsx', '.tsx'],
    ['dist/index.cjs.js', '.js'],
    ['./dist/index.js', '.js'],
    ['index.js', '.js'],
    ['src/main.mjs', '.mjs'],
    ['src/main.cjs', '.cjs'],
    ['src/main.mts', '.mts'],
    ['src/main.cts', '.cts'],
  ])('should use declared main %s as the root entry point', (main, ext) => {
    expect(readEntryPoints({ ...pkg, main, types: main })).toEqual([
      { ...defaultEntry, path: main, ext },
    ]);
  });

  it.each([
    'src/index',
    'src/plugin.d.ts',
    'src/plugin.d.mts',
    'src/styles.css',
  ])('reports invalid declared script entries for %s', entry => {
    expect(() => readEntryPoints({ ...pkg, main: entry })).toThrow(
      `Invalid main entry '${entry}' in test-package`,
    );
    expect(() =>
      readEntryPoints({ ...pkg, module: entry, main: 'src/index.ts' }),
    ).toThrow(`Invalid module entry '${entry}' in test-package`);
  });

  it('prefers the declared module even when it points into dist', () => {
    const module = 'dist/index.esm.js';
    expect(readEntryPoints({ ...pkg, module, main: 'src/main.ts' })).toEqual([
      { ...defaultEntry, path: module, ext: '.js' },
    ]);
  });

  it.each(['backend', 'cli'] as const)(
    'uses the conventional source for %s unless exports or the build role override it',
    role => {
      const manifest = {
        ...pkg,
        backstage: { role },
        main: 'dist/index.cjs.js',
        module: 'dist/index.esm.js',
      };
      expect(readEntryPoints(manifest)).toEqual([defaultEntry]);
      expect(
        readEntryPoints({ ...manifest, exports: { '.': './src/start.ts' } }),
      ).toEqual([{ ...defaultEntry, path: './src/start.ts' }]);
      expect(
        readEntryPoints(
          { ...manifest, module: 'src/plugin.tsx' },
          'frontend-plugin',
        ),
      ).toEqual([{ ...defaultEntry, path: 'src/plugin.tsx', ext: '.tsx' }]);
    },
  );

  it('should use the conventional source entry point when module and main are absent', () => {
    expect(readEntryPoints(pkg)).toEqual([defaultEntry]);
  });

  it('should preserve explicit exports instead of adding or replacing entries from module or main', () => {
    const entries = { module: 'src/module.tsx', main: 'src/plugin.tsx' };
    expect(
      readEntryPoints({
        ...pkg,
        ...entries,
        exports: {
          '.': './src/public.ts',
          './alpha': './src/alpha.tsx',
          './styles.css': './src/styles.css',
        },
      }),
    ).toEqual([
      { ...defaultEntry, path: './src/public.ts' },
      { mount: './alpha', path: './src/alpha.tsx', name: 'alpha', ext: '.tsx' },
      {
        mount: './styles.css',
        path: './src/styles.css',
        name: 'styles.css',
        ext: '.css',
      },
    ]);
    expect(readEntryPoints({ ...pkg, ...entries, exports: {} })).toEqual([]);
    expect(
      readEntryPoints({
        ...pkg,
        ...entries,
        exports: { './alpha': './src/alpha.ts' },
      }),
    ).toEqual([
      { mount: './alpha', path: './src/alpha.ts', name: 'alpha', ext: '.ts' },
    ]);
  });

  it('should preserve the conventional fallback for string exports', () => {
    expect(
      readEntryPoints({
        ...pkg,
        main: 'src/plugin.tsx',
        module: 'src/module.tsx',
        exports: './dist/index.js',
      }),
    ).toEqual([defaultEntry]);
  });
});
