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

import { InputError } from '@backstage/errors';
import repoLint from './lint';
import { executeOxlint } from '../../lib/executeOxlint';

jest.mock('@backstage/cli-common', () => ({
  ...jest.requireActual('@backstage/cli-common'),
  targetPaths: {
    dir: '/repo',
    relativeRoot: (dir: string) => dir.replace(/^\/repo\/?/, ''),
    rootDir: '/repo',
  },
}));
jest.mock('@backstage/cli-node', () => ({
  // The real script inspector; only the workspace listing is mocked
  ...jest.requireActual('@backstage/cli-node'),
  PackageGraph: { listTargetPackages: jest.fn() },
}));
jest.mock('../../lib/executeOxlint', () => ({ executeOxlint: jest.fn() }));
jest.mock('../../../config/factory', () => ({
  // The real factory's constants are pure data; only the loaders are mocked
  ...jest.requireActual('../../../config/factory'),
  resolvePackageLintOptions: jest.fn(),
  lintOptionsFromConfigFile: jest.fn(),
}));

const { PackageGraph } = require('@backstage/cli-node');
const { resolvePackageLintOptions } = require('../../../config/factory');

const executeOxlintMock = jest.mocked(executeOxlint);

const commandInfo = { name: 'repo lint', usage: 'backstage-cli repo lint' };
const runRepoLint = async (args: string[] = []) =>
  repoLint({ args, info: commandInfo });

type TargetPackage = Awaited<
  ReturnType<typeof PackageGraph.listTargetPackages>
>[number];

function pkg(name: string, lint: string | undefined): TargetPackage {
  return {
    dir: `/repo/packages/${name}`,
    packageJson: {
      name: `@test/${name}`,
      version: '1.0.0',
      ...(lint === undefined ? {} : { scripts: { lint } }),
    },
  };
}

const nestedOptions = (typeAware: boolean) => ({
  nestedSafe: true,
  typeAware,
  typeCheck: typeAware,
});

beforeEach(() => {
  jest.clearAllMocks();
  process.exitCode = 0;
  // Enforcement runs count warnings from the process output, so the mock
  // emits the summary that real Oxlint prints with --format default
  executeOxlintMock.mockImplementation(
    async (options: { onStdout?: (data: string) => void }) => {
      // A real await, so the async mock shape matches what it stands in for
      await Promise.resolve();
      options.onStdout?.('Found 0 warnings and 0 errors.\n');
    },
  );
});

afterEach(() => {
  process.exitCode = 0;
});

describe('repo lint', () => {
  it('lints a uniform selection in one process per flag group', async () => {
    jest
      .mocked(PackageGraph.listTargetPackages)
      .mockResolvedValue([
        pkg('plain', 'backstage-cli package lint'),
        pkg('type-aware', 'backstage-cli package lint'),
      ]);
    resolvePackageLintOptions.mockImplementation((dir: string) => {
      if (dir.endsWith('/plain')) {
        return nestedOptions(false);
      }
      if (dir.endsWith('/type-aware')) {
        return nestedOptions(true);
      }
      return undefined;
    });

    await runRepoLint(['--fix', '--max-warnings', '10']);

    expect(executeOxlintMock).toHaveBeenCalledTimes(2);
    expect(executeOxlintMock.mock.calls[0][0]).toEqual({
      command: 'repo lint',
      cwd: '/repo',
      fix: true,
      format: 'default',
      nestedConfig: true,
      onStderr: expect.any(Function),
      onStdout: expect.any(Function),
      signal: undefined,
      targets: [{ configDir: '/repo', directories: ['packages/plain'] }],
      typeAware: false,
      typeCheck: false,
    });
    expect(executeOxlintMock.mock.calls[1][0]).toMatchObject({
      targets: [{ directories: ['packages/type-aware'] }],
      typeAware: true,
      typeCheck: true,
    });
  });

  it('ignores packages outside the lint scope', async () => {
    jest
      .mocked(PackageGraph.listTargetPackages)
      .mockResolvedValue([
        pkg('plain', 'backstage-cli package lint'),
        pkg('bare', undefined),
      ]);
    resolvePackageLintOptions.mockImplementation((dir: string) =>
      dir.endsWith('/plain') ? nestedOptions(false) : undefined,
    );

    // The package without a lint script and config is not in scope, so it
    // does not surface as a decline of the root-level run
    await expect(runRepoLint(['--fix'])).resolves.toBeUndefined();
    expect(executeOxlintMock).toHaveBeenCalledTimes(1);
    expect(executeOxlintMock.mock.calls[0][0]).toMatchObject({
      targets: [{ directories: ['packages/plain'] }],
    });
  });

  it('errors on a mixed selection and points at repo run lint', async () => {
    jest
      .mocked(PackageGraph.listTargetPackages)
      .mockResolvedValue([
        pkg('oxlint', 'backstage-cli package lint'),
        pkg('eslint', 'backstage-cli package lint'),
      ]);
    resolvePackageLintOptions.mockImplementation((dir: string) =>
      dir.endsWith('/oxlint') ? nestedOptions(false) : undefined,
    );

    await expect(runRepoLint()).rejects.toThrow(InputError);
    await expect(runRepoLint()).rejects.toThrow(
      'Use "backstage-cli repo run lint"',
    );
    expect(executeOxlintMock).not.toHaveBeenCalled();
  });

  it('reports configs that use extends', async () => {
    jest
      .mocked(PackageGraph.listTargetPackages)
      .mockResolvedValue([pkg('a', 'backstage-cli package lint')]);
    resolvePackageLintOptions.mockRejectedValue(
      new Error(
        'The Oxlint config file x/.oxlintrc.js uses `extends`, which the lint-options resolver does not follow.',
      ),
    );

    await expect(runRepoLint()).rejects.toThrow('uses `extends`');
    expect(executeOxlintMock).not.toHaveBeenCalled();
  });

  it('errors on lint scripts with environment assignments', async () => {
    jest
      .mocked(PackageGraph.listTargetPackages)
      .mockResolvedValue([
        pkg('a', 'NODE_OPTIONS=--foo backstage-cli package lint'),
      ]);
    resolvePackageLintOptions.mockResolvedValue(nestedOptions(false));

    await expect(runRepoLint()).rejects.toThrow('set environment variables');
    expect(executeOxlintMock).not.toHaveBeenCalled();
  });

  it('rejects unknown flags as parse errors', async () => {
    // The surface is strict: a misspelled or unsupported flag fails the
    // run instead of being silently ignored. The parser exits with the
    // error on stderr, so the exit is intercepted
    const exitSpy = jest.spyOn(process, 'exit').mockImplementation(() => {
      throw new Error('parse error');
    });
    const writeSpy = jest
      .spyOn(process.stderr, 'write')
      .mockImplementation(() => true);

    try {
      await expect(runRepoLint(['--type-aware'])).rejects.toThrow(
        'parse error',
      );
      expect(exitSpy).toHaveBeenCalledWith(1);
      expect(executeOxlintMock).not.toHaveBeenCalled();
    } finally {
      exitSpy.mockRestore();
      writeSpy.mockRestore();
    }
  });

  it('rejects invalid --max-warnings values before parsing', async () => {
    await expect(runRepoLint(['--max-warnings', 'many'])).rejects.toThrow(
      'Invalid "--max-warnings" value',
    );
    await expect(runRepoLint(['--max-warnings', '-2'])).rejects.toThrow(
      'Invalid "--max-warnings" value',
    );
    // A flag eaten as a value fails clearly instead of parsing weirdly
    await expect(runRepoLint(['--max-warnings', '--fix'])).rejects.toThrow(
      'Invalid "--max-warnings" value',
    );
    await expect(runRepoLint(['--max-warnings=1.5'])).rejects.toThrow(
      'Invalid "--max-warnings" value',
    );
    expect(executeOxlintMock).not.toHaveBeenCalled();
  });

  it('rejects positional directory arguments', async () => {
    await expect(runRepoLint(['src'])).rejects.toThrow(
      'does not take directory arguments',
    );
    await expect(runRepoLint(['--fix', 'src', 'lib'])).rejects.toThrow(
      'does not take directory arguments',
    );
    expect(executeOxlintMock).not.toHaveBeenCalled();
  });

  it('rejects the ESLint flags with a pointer at repo run lint', async () => {
    const results: Promise<unknown>[] = [];
    for (const flag of [
      '--since',
      '--format=json',
      '--output-file',
      '--success-cache',
      '--success-cache-dir',
    ]) {
      // Collected while looping, awaited after it
      results.push(
        expect(runRepoLint([flag])).rejects.toThrow(
          'Use "backstage-cli repo run lint"',
        ),
      );
    }
    await Promise.all(results);
    expect(executeOxlintMock).not.toHaveBeenCalled();
  });

  it('errors on lint scripts with extra arguments', async () => {
    jest
      .mocked(PackageGraph.listTargetPackages)
      .mockResolvedValue([
        pkg('a', 'backstage-cli package lint --max-warnings 5'),
      ]);
    resolvePackageLintOptions.mockResolvedValue(nestedOptions(false));

    await expect(runRepoLint()).rejects.toThrow('pass extra arguments');
    expect(executeOxlintMock).not.toHaveBeenCalled();
  });

  it('errors on configs that declare root-only options inline', async () => {
    jest
      .mocked(PackageGraph.listTargetPackages)
      .mockResolvedValue([pkg('a', 'backstage-cli package lint')]);
    resolvePackageLintOptions.mockResolvedValue({
      nestedSafe: false,
      typeAware: true,
      typeCheck: true,
    });

    await expect(runRepoLint()).rejects.toThrow('`nested: true`');
    expect(executeOxlintMock).not.toHaveBeenCalled();
  });

  it('also lints configured packages without a lint script', async () => {
    jest
      .mocked(PackageGraph.listTargetPackages)
      .mockResolvedValue([pkg('configured', undefined)]);
    resolvePackageLintOptions.mockResolvedValue(nestedOptions(false));

    await runRepoLint();

    expect(executeOxlintMock).toHaveBeenCalledTimes(1);
    expect(executeOxlintMock.mock.calls[0][0]).toMatchObject({
      targets: [{ directories: ['packages/configured'] }],
    });
  });

  it('reports when there is nothing to lint', async () => {
    jest.mocked(PackageGraph.listTargetPackages).mockResolvedValue([]);
    const write = jest.spyOn(process.stdout, 'write').mockReturnValue(true);

    await runRepoLint();

    expect(write).toHaveBeenCalledWith(expect.stringContaining('No packages'));
    expect(executeOxlintMock).not.toHaveBeenCalled();
  });
});
