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
  const main = 'dist/index.cjs.js';
  const module = 'dist/index.esm.js';

  it('uses module before main, including paths in dist', () => {
    expect(readEntryPoints({ ...pkg, main, module })).toMatchObject([
      { path: module },
    ]);
    expect(readEntryPoints({ ...pkg, main })).toMatchObject([{ path: main }]);
    expect(readEntryPoints(pkg)).toMatchObject([{ path: 'src/index.ts' }]);
  });

  it('preserves exports even without a root entry', () => {
    const manifest = { ...pkg, main, module };
    expect(
      readEntryPoints({
        ...manifest,
        exports: { './alpha': './src/alpha.ts' },
      }),
    ).toEqual([
      { mount: './alpha', path: './src/alpha.ts', name: 'alpha', ext: '.ts' },
    ]);
    expect(readEntryPoints({ ...manifest, exports: {} })).toEqual([]);
    expect(
      readEntryPoints({ ...manifest, exports: './dist/index.js' }),
    ).toMatchObject([{ path: 'src/index.ts' }]);
  });

  it.each(['backend', 'cli'] as const)(
    'ignores runtime fields for %s builds',
    role => {
      const manifest = { ...pkg, backstage: { role }, main, module };
      expect(readEntryPoints(manifest)).toMatchObject([
        { path: 'src/index.ts' },
      ]);
      expect(
        readEntryPoints({ ...manifest, exports: { '.': './src/start.ts' } }),
      ).toMatchObject([{ path: './src/start.ts' }]);
      expect(readEntryPoints(manifest, 'frontend-plugin')).toMatchObject([
        { path: module },
      ]);
    },
  );

  it.each([
    'index',
    'index.d.ts',
    'index.mts',
    'index.cts',
    'index.mjs',
    'index.cjs',
    'styles.css',
  ])('rejects invalid entries like %s without falling back to main', entry => {
    expect(() => readEntryPoints({ ...pkg, module: entry, main })).toThrow(
      `Invalid module entry '${entry}' in test-package`,
    );
  });
});
