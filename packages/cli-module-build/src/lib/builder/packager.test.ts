/*
 * Copyright 2021 The Backstage Authors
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

import { execFileSync } from 'node:child_process';
import { posix } from 'node:path';
import { pathToFileURL } from 'node:url';
import { runInNewContext } from 'node:vm';
import { createMockDirectory } from '@backstage/backend-test-utils';
import { overrideTargetPaths } from '@backstage/cli-common/testUtils';
import { buildPackage, formatErrorMessage } from './packager';
import { Output } from './types';

describe('formatErrorMessage with esbuild plugin error', () => {
  it('given error with missing errors array then error message should be shown', () => {
    const msg = formatErrorMessage({
      code: 'PLUGIN_ERROR',
      plugin: 'esbuild',
      message: 'test',
    });
    expect(msg).toBe('test');
  });
  it('given error with errors array then error message should have new lines', () => {
    const msg = formatErrorMessage({
      code: 'PLUGIN_ERROR',
      plugin: 'esbuild',
      message: 'test',
      id: 'index.js',
      errors: [{ text: 'Sample', location: { line: 1, column: 1 } }],
    });
    expect(msg).toContain('test\n\n');
  });
});

describe('package entry points', () => {
  const mockDir = createMockDirectory();

  it('reports an extensionless input before passing it to Rollup', async () => {
    await expect(
      buildPackage({
        targetDir: mockDir.path,
        outputs: new Set([Output.cjs]),
        packageJson: {
          name: 'test-package',
          version: '1.0.0',
          main: 'src/index',
        },
        workspacePackages: [],
      }),
    ).rejects.toThrow(
      "Invalid main entry 'src/index' in test-package. Specify a source file with an explicit extension",
    );
  });
});

describe('package output', () => {
  const mockDir = createMockDirectory();

  async function build(
    files: Record<string, string>,
    outputs: Output[],
    exports: Record<string, string> = { '.': 'src/index.ts' },
    minify = false,
  ) {
    mockDir.setContent(files);
    await buildPackage({
      targetDir: mockDir.path,
      outputs: new Set(outputs),
      minify,
      packageJson: { name: 'test-package', version: '1.0.0', exports },
      workspacePackages: [],
    });
    return mockDir.content({ path: 'dist' }) as Record<string, any>;
  }

  // Jest has its own module system, so this uses a separate Node.js process
  function evaluateInNode(expression: string) {
    const url = pathToFileURL(mockDir.resolve('dist/index.cjs.js'));
    const script = `
      const pkg = await import(${JSON.stringify(url)});
      console.log(JSON.stringify(${expression}));
    `;
    return JSON.parse(
      execFileSync(
        process.execPath,
        ['--input-type=module', '--eval', script],
        { encoding: 'utf8' },
      ),
    );
  }

  it('copies assets and imports them from the right place', async () => {
    const dist = await build(
      {
        // Outside of the source directory
        'shared.png': 'shared',
        'src/index.ts': `
          import logo from './assets/logo.png';
          import { icon } from './components';
          export { Card } from './components/Card';
          export { nested } from './components/nested';
          export const Logo = () => [logo, icon];
        `,
        'src/assets/logo.png': 'logo',
        // Files that only re-export can be left out of the output
        'src/components/index.ts': `export { default as icon } from './icon.png';`,
        'src/components/icon.png': 'icon',
        'src/components/nested/index.ts': `export { default as nested } from './icon.png';`,
        'src/components/nested/icon.png': 'nested',
        'src/components/Card.ts': `
          import icon from './icon.png';
          import logo from '../assets/logo.png';
          import shared from '../../shared.png';
          export const Card = () => [icon, logo, shared];
        `,
        // Entry points are placed at the root of the output
        'src/alpha/index.ts': `
          import icon from './icon.png';
          import logo from '../assets/logo.png';
          export const Alpha = () => [icon, logo];
        `,
        'src/alpha/icon.png': 'alpha',
      },
      [Output.esm],
      { './alpha': 'src/alpha/index.ts', '.': 'src/index.ts' },
    );

    const files: Record<string, string> = {};
    const collect = (dir: Record<string, any>, prefix: string) => {
      for (const [name, value] of Object.entries(dir)) {
        if (typeof value === 'string' || Buffer.isBuffer(value)) {
          files[prefix + name] = value.toString();
        } else {
          collect(value, `${prefix}${name}/`);
        }
      }
    };
    collect(dist, '');

    // The contents of the assets that each output file imports
    const importedAssets = (file: string) =>
      Array.from(
        files[file].matchAll(/['"](\.[^'"]*\.png)['"]/g),
        ([, path]) => {
          return files[posix.join(posix.dirname(file), path)];
        },
      ).sort();

    const {
      'alpha.esm.js': alpha,
      'components/Card.esm.js': card,
      ...others
    } = Object.fromEntries(
      Object.keys(files)
        .filter(file => file.endsWith('.js'))
        .map(file => [file, importedAssets(file)]),
    );
    expect(alpha).toEqual(['alpha', 'logo']);
    expect(card).toEqual(['icon', 'logo', 'shared']);
    expect(Object.values(others).flat().sort()).toEqual([
      'icon',
      'logo',
      'nested',
    ]);
    expect(Object.keys(files).filter(f => f.endsWith('.png'))).toHaveLength(5);

    // Nothing is written outside of dist
    expect(Object.keys(mockDir.content() as object).sort()).toEqual([
      'dist',
      'shared.png',
      'src',
    ]);
  });

  it('supports unusual asset paths in packages without a source directory', async () => {
    const dist = await build(
      {
        'index.ts': `
          import first from "./.assets/it's.png";
          import second from './node_modules/a/b.png';
          import third from ${JSON.stringify(mockDir.resolve('abs.png'))};
          export const First = () => [first, second, third];
        `,
        ".assets/it's.png": 'first',
        'node_modules/a/b.png': 'second',
        'abs.png': 'third',
      },
      [Output.cjs, Output.esm],
      { '.': 'index.ts' },
    );

    for (const code of [dist['index.esm.js'], dist['index.cjs.js']]) {
      const [, literal] = code.match(/(?:from |require\()(['"].*it.*['"])/);
      expect(runInNewContext(literal)).toBe("./_/.assets/it's.png");
      expect(code).toMatch(/['"]\.\/_\/node_modules_dist\/a\/b\.png['"]/);
      expect(code).toMatch(/['"]\.\/_\/abs\.png['"]/);
    }
    expect(dist._).toEqual({
      '.assets': { "it's.png": Buffer.from('first') },
      node_modules_dist: { a: { 'b.png': Buffer.from('second') } },
      'abs.png': Buffer.from('third'),
    });
  });

  it('rejects assets that would be written to the same path', async () => {
    await expect(
      build(
        {
          'shared.png': 'outside',
          'src/_/shared.png': 'inside',
          'src/index.ts': `
            import outside from '../shared.png';
            import inside from './_/shared.png';
            export const Shared = () => [outside, inside];
          `,
        },
        [Output.esm],
      ),
    ).rejects.toThrow(/would both be written to _\/shared\.png/);
  });

  it('includes source maps for both module formats', async () => {
    const dist = await build(
      {
        'src/index.ts': `export const load = () => import('./module.mts');`,
        'src/module.mts': `export const value = 1;`,
      },
      [Output.cjs],
    );

    expect(Object.keys(dist).sort()).toEqual([
      'index.cjs.js',
      'index.cjs.js.map',
      'module.mjs',
      'module.mjs.map',
    ]);
    expect(dist['index.cjs.js']).toMatch(/import\(['"]\.\/module\.mjs['"]\)/);
  });

  it('leaves decisions about the environment to the app', async () => {
    const dist = await build(
      {
        'src/index.ts': `
          export const isProduction = process.env.NODE_ENV === 'production';
          export const loadExternal = () => require('external');
          export const paths = () => require.resolve('external');
          export const hasRequire = typeof require === 'function';
        `,
      },
      [Output.esm],
    );

    expect(dist['index.esm.js']).toContain('process.env.NODE_ENV');
    expect(dist['index.esm.js']).toMatch(/=> require\(['"]external['"]\)/);
    expect(dist['index.esm.js']).toMatch(
      /=> require\.resolve\(['"]external['"]\)/,
    );
    expect(dist['index.esm.js']).toContain('typeof require ===');
    expect(Object.keys(dist)).toEqual(['index.esm.js', 'index.esm.js.map']);
  });

  it('keeps the shape of lazy modules in CommonJS output', async () => {
    const dist = await build(
      {
        'src/index.ts': `
          export const loadLazy = () => import('./lazy');
          export const loadPackage = () =>
            Promise.resolve().then(() => require("external"));
          export const loadFile = () =>
            Promise.resolve().then(() => require("./file"));
        `,
        // Reads `__esModule` from another object, so that a build that only
        // searches the code for that name thinks the marker is already there
        'src/lazy.ts': `
          const other: any = {};
          export default other.__esModule ? 0 : 1;
        `,
      },
      [Output.cjs],
    );

    expect(dist['index.cjs.js']).toMatch(/import\(["']\.\/lazy\.cjs\.js["']\)/);
    expect(dist['index.cjs.js']).toContain('require("external")');
    expect(dist['index.cjs.js']).toContain('require("./file")');

    // Runs the built file to check that it marks itself as an ES module. Without
    // the marker, `import('./lazy')` gets `{ default: { default: 1 } }` in
    // webpack and Jest, which for example breaks `React.lazy`
    const exports = {};
    runInNewContext(dist['lazy.cjs.js'], { exports });
    expect(exports).toMatchObject({ default: 1 });
    expect(Object.getOwnPropertyDescriptor(exports, '__esModule')?.value).toBe(
      true,
    );
  });

  it('keeps named exports of minified CommonJS visible to ES modules', async () => {
    await build(
      {
        'src/index.ts': `
          export let counter = 1;
          export const increment = () => { counter += 1; };
          export const load = () => import('./lazy');
        `,
        'src/lazy.ts': `
          export let lazy = 1;
          export const change = () => { lazy = 2; };
        `,
      },
      [Output.cjs],
      undefined,
      true,
    );

    expect(evaluateInNode('[pkg.counter, (await pkg.load()).lazy]')).toEqual([
      1, 1,
    ]);
  });

  it('bundles types and keeps what entry points share or augment', async () => {
    const override = overrideTargetPaths(mockDir.path);
    const dist = await build(
      {
        'src/index.ts': '',
        'src/alpha.ts': '',
        'dist-types/src/index.d.ts': `
          import './augmentation';
          import { ReactNode } from 'react';
          import { Shared } from './shared';
          export { Shared } from './shared';
          export type { JsonValue } from '@backstage/types';
          export declare function render(shared: Shared): ReactNode;
        `,
        'dist-types/src/alpha.d.ts': `
          import { Shared } from './shared';
          export declare const alpha: Shared;
        `,
        'dist-types/src/shared.d.ts': `
          /** Used by both entry points */
          export declare class Shared {
            private secret;
          }
        `,
        'dist-types/src/augmentation.d.ts': `
          declare module 'external' {
            interface Augmented { added: string }
          }
          declare global {
            interface Window { addedGlobal: string }
          }
          export {};
        `,
      },
      [Output.types],
      { '.': 'src/index.ts', './alpha': 'src/alpha.ts' },
    ).finally(() => override.restore());

    // A class with private members must only be declared once
    expect(JSON.stringify(dist).match(/declare class Shared/g)).toHaveLength(1);
    expect(JSON.stringify(dist)).toContain('Used by both entry points');

    expect(dist['index.d.ts']).toMatch(
      /import .*ReactNode.* from ['"]react['"]/,
    );
    expect(dist['index.d.ts']).toMatch(
      /JsonValue.* from ['"]@backstage\/types['"]/,
    );
    expect(dist['index.d.ts']).toMatch(/declare module ['"]external['"]/);
    expect(dist['index.d.ts']).toContain('addedGlobal: string');
  });

  it('includes data files', async () => {
    await build(
      {
        'src/index.ts': `
          import json from './data.json';
          import yaml from './data.yaml';
          export const data = [json.value, yaml.value];
        `,
        'src/data.json': '{ "value": "json" }',
        'src/data.yaml': 'value: yaml',
      },
      [Output.cjs],
    );

    expect(evaluateInNode('pkg.data')).toEqual(['json', 'yaml']);
  });

  it('leaves relative require calls in source files as they are', async () => {
    const dist = await build(
      {
        'src/index.ts': `export const load = () => require('./missing');`,
      },
      [Output.cjs, Output.esm],
    );

    expect(dist['index.cjs.js']).toMatch(/require\(['"]\.\/missing['"]\)/);
    expect(dist['index.esm.js']).toMatch(/require\(['"]\.\/missing['"]\)/);
  });
});

describe('type declaration output', () => {
  const mockDir = createMockDirectory();

  it('uses emitted declarations for types derived from inlined values', async () => {
    mockDir.setContent({
      'packages/public/package.json': '{}',
      'node_modules/@internal/labels/package.json': JSON.stringify({
        types: 'src/index.ts',
      }),
      'node_modules/@internal/labels/src/index.ts': `
        export const labels = { submit: 'Submit' } as const;
        export type Label = keyof typeof labels;
      `,
      'dist-types/packages/public/src/index.d.ts': `
        export type { Label } from '@internal/labels';
      `,
      'dist-types/packages/labels/src/index.d.ts': `
        export declare const labels: { readonly submit: 'Submit' };
        export type Label = keyof typeof labels;
      `,
    });
    const targetDir = mockDir.resolve('packages/public');
    const override = overrideTargetPaths({
      dir: targetDir,
      workspaceRootDir: mockDir.path,
    });
    try {
      await buildPackage({
        targetDir,
        outputs: new Set([Output.types]),
        packageJson: {
          name: 'public-package',
          version: '1.0.0',
          main: 'src/index.ts',
        },
        workspacePackages: [
          {
            dir: mockDir.resolve('packages/labels'),
            packageJson: {
              name: '@internal/labels',
              version: '0.0.0',
              private: true,
              main: 'src/index.ts',
              backstage: { role: 'web-library', inline: true },
            },
          },
        ],
      });
    } finally {
      override.restore();
    }
    const { 'index.d.ts': types } = mockDir.content({
      path: 'packages/public/dist',
    }) as Record<string, string>;
    expect(types).toContain('declare const labels:');
    expect(types).toContain('keyof typeof labels');
    expect(types).not.toContain('@internal/labels');
  });

  it('bundles files with names that look like asset types', async () => {
    mockDir.setContent({
      'packages/geotools/package.json': '{}',
      'dist-types/packages/geotools/src/index.d.ts': `
        import './styles.css';
        export type { SvgSize } from './svgUtils';
      `,
      'dist-types/packages/geotools/src/svgUtils.d.ts': `
        export interface SvgSize { width: number }
      `,
    });
    const targetDir = mockDir.resolve('packages/geotools');
    const override = overrideTargetPaths({
      dir: targetDir,
      workspaceRootDir: mockDir.path,
    });
    try {
      await buildPackage({
        targetDir,
        outputs: new Set([Output.types]),
        packageJson: {
          name: 'test-package',
          version: '1.0.0',
          exports: { '.': 'src/index.ts' },
        },
        workspacePackages: [],
      });
    } finally {
      override.restore();
    }

    const { 'index.d.ts': types } = mockDir.content({
      path: 'packages/geotools/dist',
    }) as Record<string, string>;
    expect(types).toContain('interface SvgSize');
    expect(types).not.toContain('./svgUtils');
  });
});
