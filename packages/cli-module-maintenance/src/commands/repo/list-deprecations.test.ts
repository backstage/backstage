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

import type { CliCommandContext } from '@backstage/cli-node';

jest.mock('cleye', () => ({
  cli: jest.fn().mockReturnValue({ flags: { json: true } }),
}));
jest.mock('@backstage/cli-node', () => ({
  ...jest.requireActual('@backstage/cli-node'),
  PackageGraph: { listTargetPackages: jest.fn() },
}));

import fs from 'fs-extra';
import os from 'node:os';
import { dirname, join as joinPath } from 'node:path';
import { overrideTargetPaths } from '@backstage/cli-common/testUtils';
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

  // Runs the command in a project with the given files and packages
  async function listInProject(
    files: Record<string, string>,
    packageDirs: string[] = ['.'],
  ) {
    const dir = fs.realpathSync(
      fs.mkdtempSync(joinPath(os.tmpdir(), 'list-deprecations-')),
    );
    fs.writeJsonSync(joinPath(dir, 'tsconfig.json'), { include: ['**/*.ts'] });
    for (const [name, content] of Object.entries(files)) {
      fs.outputFileSync(joinPath(dir, name), content);
    }
    // .eslintrc resolves plugins and parsers from the project
    for (const name of ['eslint-plugin', 'parser']) {
      fs.ensureSymlinkSync(
        dirname(require.resolve(`@typescript-eslint/${name}/package.json`)),
        joinPath(dir, 'node_modules', '@typescript-eslint', name),
      );
    }
    const targetPathsOverride = overrideTargetPaths(dir);
    mockListTargetPackages.mockResolvedValue(
      packageDirs.map(packageDir => ({
        dir: joinPath(dir, packageDir),
        packageJson: { name: `test-${packageDir}`, version: '1.0.0' },
      })),
    );
    const logSpy = jest.spyOn(console, 'log').mockImplementation();
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation();
    const exitSpy = jest
      .spyOn(process, 'exit')
      .mockImplementation((() => undefined) as never);

    try {
      await listDeprecations({
        args: [],
        info: {
          name: 'list-deprecations',
          usage: 'backstage-cli repo list-deprecations',
        },
      } as unknown as CliCommandContext);
      return {
        deprecations: JSON.parse(String(logSpy.mock.calls[0][0])),
        warnings: warnSpy.mock.calls.map(args => String(args[0])),
        exitCode: exitSpy.mock.calls[0]?.[0],
      };
    } finally {
      targetPathsOverride.restore();
      logSpy.mockRestore();
      warnSpy.mockRestore();
      exitSpy.mockRestore();
      fs.removeSync(dir);
    }
  }

  const deprecation = (line: number, path = 'index.ts') => ({
    path,
    message: '`foo` is deprecated. Use bar instead.',
    line,
    column: 1,
  });

  it('reports deprecations in projects that use a flat config', async () => {
    // The TypeScript plugin is added if the project config doesn't have it
    await expect(
      listInProject({
        'eslint.config.js': 'module.exports = [];',
        'index.ts':
          '/** @deprecated Use bar instead. */\nfunction foo() {}\nfoo();\n',
      }),
    ).resolves.toEqual({
      deprecations: [deprecation(3)],
      warnings: [],
      exitCode: 1,
    });

    // If the project config registers its own copy of the plugin, that copy is
    // used, and inline disable comments for the rule apply
    const pluginPath = JSON.stringify(
      require.resolve('@typescript-eslint/eslint-plugin'),
    );
    await expect(
      listInProject({
        'eslint.config.js': `module.exports = [
          { plugins: { '@typescript-eslint': { ...require(${pluginPath}) } } },
        ];`,
        'index.ts': [
          '/** @deprecated Use bar instead. */',
          'function foo() {}',
          '// eslint-disable-next-line @typescript-eslint/no-deprecated',
          'foo();',
          'foo();',
          '',
        ].join('\n'),
      }),
    ).resolves.toEqual({
      deprecations: [deprecation(5)],
      warnings: [],
      exitCode: 1,
    });
  });

  it('picks the config format for each package', async () => {
    // Only package b has a flat config, while the root .eslintrc file
    // doesn't set up a parser, so package c can't be parsed
    const source = [
      '/** @deprecated Use bar instead. */',
      'function foo(): void {}',
      'foo();',
      'export {};',
      '',
    ].join('\n');
    await expect(
      listInProject(
        {
          '.eslintrc.json': JSON.stringify({ root: true }),
          'packages/a/.eslintrc.json': JSON.stringify({
            parser: '@typescript-eslint/parser',
          }),
          'packages/a/index.ts': source,
          'packages/b/eslint.config.js': 'module.exports = [];',
          'packages/b/index.ts': source,
          'packages/c/index.ts': source,
        },
        ['packages/a', 'packages/b', 'packages/c'],
      ),
    ).resolves.toEqual({
      deprecations: [
        deprecation(3, 'packages/a/index.ts'),
        deprecation(3, 'packages/b/index.ts'),
      ],
      warnings: [
        expect.stringMatching(
          /Skipped 1 file\(s\) in packages\/c that failed to parse.*, for example packages\/c\/index\.ts:2:15 - Parsing error: Unexpected token :$/,
        ),
      ],
      exitCode: 1,
    });
  });
});
