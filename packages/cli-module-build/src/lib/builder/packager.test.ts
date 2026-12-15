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

import fs from 'fs-extra';
import { createMockDirectory } from '@backstage/backend-test-utils';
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

  it('keeps assets from nested entries and inlined packages separate', async () => {
    const inline = {
      name: 'internal',
      version: '1.0.0',
      private: true,
      main: 'src/index.ts',
      backstage: { inline: true },
    };
    mockDir.setContent({
      'pkg/src/nested/plugin.tsx': `export { default as logo } from '../logo.svg';
        export { default as other } from 'internal';`,
      'pkg/src/logo.svg': 'local',
      'internal/package.json': JSON.stringify(inline),
      'internal/src/index.ts': "export { default } from './logo.svg';",
      'internal/src/logo.svg': 'inlined',
    });
    const targetDir = mockDir.resolve('pkg');
    const dir = mockDir.resolve('internal');
    await fs.ensureSymlink(
      dir,
      mockDir.resolve('pkg/node_modules/internal'),
      'junction',
    );
    await buildPackage({
      targetDir,
      packageJson: {
        name: 'test-package',
        version: '1.0.0',
        main: 'src/nested/plugin.tsx',
      },
      outputs: new Set([Output.esm]),
      workspacePackages: [{ dir, packageJson: inline }],
    });
    const code = await fs.readFile(
      mockDir.resolve('pkg/dist/index.esm.js'),
      'utf8',
    );
    expect(code).toContain("'./logo.svg'");
    expect(
      await fs.readFile(mockDir.resolve('pkg/dist/logo.svg'), 'utf8'),
    ).toBe('local');
    expect(
      await fs.readFile(
        mockDir.resolve('pkg/dist/_inline/internal/logo.svg'),
        'utf8',
      ),
    ).toBe('inlined');
    expect(await fs.pathExists(mockDir.resolve('pkg/logo.svg'))).toBe(false);
  });

  it('rejects conflicting asset destinations before copying files', async () => {
    mockDir.setContent({
      'source/plugin.ts': `export { default as a } from './logo.svg';
        export { default as b } from '../src/source/logo.svg';`,
      'source/logo.svg': 'first',
      'src/source/logo.svg': 'second',
    });
    await expect(
      buildPackage({
        targetDir: mockDir.path,
        packageJson: {
          name: 'test-package',
          version: '1.0.0',
          main: 'source/plugin.ts',
        },
        outputs: new Set([Output.esm]),
        workspacePackages: [],
      }),
    ).rejects.toThrow("both map to 'source/logo.svg'");
    expect(await fs.pathExists(mockDir.resolve('dist/source/logo.svg'))).toBe(
      false,
    );
  });
});

describe('CLI build entry points', () => {
  const mockDir = createMockDirectory();

  it.each([
    { exports: undefined, source: 'src/index.ts' },
    { exports: { '.': './source/cli.tsx' }, source: 'source/cli.tsx' },
  ])(
    'should build CLI source with exports $exports',
    async ({ exports, source }) => {
      const packageJson = {
        name: 'test-cli',
        version: '1.0.0',
        main: 'dist/index.cjs.js',
        module: 'dist/index.esm.js',
        exports,
      };
      mockDir.setContent({
        'package.json': JSON.stringify(packageJson),
        [source]: 'export const value: number = 42;',
        'dist/stale.js': 'stale build output',
      });
      await buildPackage({
        targetDir: mockDir.path,
        packageJson,
        role: 'cli',
        outputs: new Set([Output.cjs]),
        workspacePackages: [],
      });
      expect(
        await fs.readFile(mockDir.resolve('dist/index.cjs.js'), 'utf8'),
      ).toContain('42');
      expect(await fs.pathExists(mockDir.resolve('dist/stale.js'))).toBe(false);
      expect(await fs.readJson(mockDir.resolve('package.json'))).toEqual(
        JSON.parse(JSON.stringify(packageJson)),
      );
    },
  );
});
