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

  it('does not copy assets outside dist for a nested entry', async () => {
    mockDir.setContent({
      'src/nested/plugin.tsx': "export { default as logo } from '../logo.svg';",
      'src/logo.svg': 'logo',
    });
    await expect(
      buildPackage({
        targetDir: mockDir.path,
        packageJson: {
          name: 'test-package',
          version: '1.0.0',
          main: 'src/nested/plugin.tsx',
        },
        outputs: new Set([Output.esm]),
        workspacePackages: [],
      }),
    ).rejects.toThrow('outside the output directory');
    expect(await fs.pathExists(mockDir.resolve('logo.svg'))).toBe(false);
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
