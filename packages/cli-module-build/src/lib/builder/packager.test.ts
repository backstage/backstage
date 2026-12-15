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
    expect(
      mockDir.content({ path: 'pkg/dist', shouldReadAsText: true }),
    ).toMatchObject({
      'index.esm.js': expect.stringContaining("'./logo.svg'"),
      'logo.svg': 'local',
      _inline: { internal: { 'logo.svg': 'inlined' } },
    });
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
