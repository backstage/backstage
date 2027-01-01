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

import { overrideTargetPaths } from '@backstage/cli-common/testUtils';
import type { CliCommandContext } from '@backstage/cli-node';
import fs from 'fs-extra';
import { tmpdir } from 'node:os';
import { join as joinPath } from 'node:path';

jest.mock('cleye', () => ({
  cli: jest.fn().mockReturnValue({ flags: { json: true } }),
}));
jest.mock('@backstage/cli-node', () => ({
  ...jest.requireActual('@backstage/cli-node'),
  PackageGraph: { listTargetPackages: jest.fn() },
}));

import { PackageGraph } from '@backstage/cli-node';
import listDeprecations from './list-deprecations';

const mockListTargetPackages = jest.mocked(PackageGraph.listTargetPackages);

/** @deprecated Use a current fixture instead. */
function deprecatedFixture() {}

deprecatedFixture();

describe('list-deprecations command', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockListTargetPackages.mockResolvedValue([
      {
        dir: __filename,
        packageJson: { name: 'test-package', version: '1.0.0' },
      },
    ]);
  });

  afterEach(() => jest.restoreAllMocks());

  it('reports deprecations found by the TypeScript ESLint rule', async () => {
    const logSpy = jest.spyOn(console, 'log').mockImplementation();
    const exitSpy = jest
      .spyOn(process, 'exit')
      .mockImplementation((() => undefined) as never);

    await listDeprecations({
      args: [],
      info: {
        name: 'list-deprecations',
        usage: 'backstage-cli repo list-deprecations',
      },
    } as unknown as CliCommandContext);

    expect(JSON.parse(String(logSpy.mock.calls[0][0]))).toEqual([
      expect.objectContaining({
        path: 'packages/cli-module-maintenance/src/commands/repo/list-deprecations.test.ts',
        message:
          '`deprecatedFixture` is deprecated. Use a current fixture instead.',
      }),
    ]);
    expect(exitSpy).toHaveBeenCalledWith(1);
  });

  it('works in a project that does not have the TypeScript ESLint plugin', async () => {
    const logSpy = jest.spyOn(console, 'log').mockImplementation();
    jest.spyOn(process, 'exit').mockImplementation((() => {}) as never);

    // Outside of the repo, where the plugin can't be found
    const dir = await fs.realpath(
      await fs.mkdtemp(joinPath(tmpdir(), 'list-deprecations-')),
    );
    const targetPathsOverride = overrideTargetPaths(dir);
    mockListTargetPackages.mockResolvedValue([
      { dir, packageJson: { name: 'test-package', version: '1.0.0' } },
    ]);

    try {
      await fs.writeJson(joinPath(dir, 'package.json'), { name: 'root' });
      await fs.writeJson(joinPath(dir, 'tsconfig.json'), {
        include: ['*.ts'],
      });
      await fs.writeJson(joinPath(dir, '.eslintrc.json'), {
        root: true,
        parser: require.resolve('@typescript-eslint/parser'),
        parserOptions: { sourceType: 'module' },
      });
      await fs.writeFile(
        joinPath(dir, 'index.ts'),
        '/** @deprecated Use b */ export function a() {}\na();\n',
      );

      await listDeprecations({
        args: [],
        info: { name: 'list-deprecations', usage: 'list-deprecations' },
      } as unknown as CliCommandContext);
    } finally {
      targetPathsOverride.restore();
      await fs.remove(dir);
    }

    expect(JSON.parse(String(logSpy.mock.calls[0][0]))).toEqual([
      expect.objectContaining({
        path: 'index.ts',
        message: '`a` is deprecated. Use b',
      }),
    ]);
  });
});
