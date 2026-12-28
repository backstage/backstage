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

import * as childProcess from 'node:child_process';
import process from 'node:process';
import packageLint from './package/lint';
import { resolveOxlintConfig } from '../lib/oxlint';

jest.mock('node:child_process', () => ({ spawn: jest.fn() }));

// The real spawn, for the mock implementation to build a real child from
const realSpawn: typeof childProcess.spawn =
  jest.requireActual('node:child_process').spawn;
jest.mock('@backstage/cli-common', () => ({
  ...jest.requireActual('@backstage/cli-common'),
  targetPaths: { dir: '/repo/packages/one', workspaceRootDir: '/repo' },
}));
jest.mock('../lib/oxlint', () => ({
  resolveOxlintBin: () => '/repo/node_modules/oxlint/bin/oxlint',
  resolveOxlintConfig: jest.fn(),
}));
jest.mock('../../config/factory', () => ({
  // The real factory's constants are pure data; only the loaders are mocked
  ...jest.requireActual('../../config/factory'),
  resolvePackageLintOptions: jest.fn(),
  lintOptionsFromConfigFile: jest.fn(),
}));

const commandInfo = { name: 'lint', usage: 'backstage-cli lint' };
const runPackage = async (args: string[]) =>
  packageLint({ args, info: commandInfo });
const spawn = jest.mocked(childProcess.spawn);
const resolveConfig = jest.mocked(resolveOxlintConfig);
const resolveLintOptions = jest.mocked(
  require('../../config/factory').resolvePackageLintOptions,
);
const lintOptionsFromConfigFile = jest.mocked(
  require('../../config/factory').lintOptionsFromConfigFile,
);

beforeEach(() => {
  jest.clearAllMocks();
  process.exitCode = 0;
  resolveConfig.mockImplementation(dir => `${dir}/.oxlintrc.js`);
  resolveLintOptions.mockReset();
  // A real child process stands in for Oxlint, exiting like a clean run
  spawn.mockImplementation(() =>
    realSpawn(process.execPath, ['-e', 'process.exit(0)']),
  );
});

afterEach(() => {
  jest.restoreAllMocks();
  process.exitCode = 0;
});

describe('oxlint command execution', () => {
  it('keeps the lint script convention in sync with the module manifest', () => {
    // `repo run lint` selects packages by this exact prefix, so the
    // module's own script must keep matching it.
    expect(require('../../package.json').scripts.lint).toBe(
      'backstage-cli package lint',
    );
  });

  it('forwards fix mode and warning threshold flags to the binary', async () => {
    await runPackage([
      '--fix-suggestions',
      '--fix-dangerously',
      '--max-warnings',
      '5',
    ]);

    const [, args] = spawn.mock.calls[0];
    expect(args).toEqual([
      '/repo/node_modules/oxlint/bin/oxlint',
      '-c',
      '/repo/packages/one/.oxlintrc.js',
      '--no-error-on-unmatched-pattern',
      '--fix-suggestions',
      '--fix-dangerously',
      '--max-warnings',
      '5',
      '.',
    ]);
  });

  it('passes --config through to Oxlint instead of the discovered config', async () => {
    await runPackage(['--config', 'custom/oxlint.json', 'src']);

    const [, args] = spawn.mock.calls[0];
    // A relative --config is absolutized against the package directory
    expect(args).toEqual([
      '/repo/node_modules/oxlint/bin/oxlint',
      '-c',
      '/repo/packages/one/custom/oxlint.json',
      '--no-error-on-unmatched-pattern',
      'src',
    ]);
  });

  it('prints the config and skips lint options in print mode', async () => {
    await runPackage(['--print-config', '--fix', 'src']);

    const [, args] = spawn.mock.calls[0];
    expect(args).toEqual([
      '/repo/node_modules/oxlint/bin/oxlint',
      '-c',
      '/repo/packages/one/.oxlintrc.js',
      '--print-config',
    ]);
  });

  it('passes the type-aware flags for a nested-safe config', async () => {
    resolveLintOptions.mockResolvedValue({
      nestedSafe: true,
      typeAware: true,
      typeCheck: true,
    });

    await runPackage(['src']);

    const [, args] = spawn.mock.calls[0];
    expect(args).toEqual([
      '/repo/node_modules/oxlint/bin/oxlint',
      '-c',
      '/repo/packages/one/.oxlintrc.js',
      '--no-error-on-unmatched-pattern',
      '--type-aware',
      '--type-check',
      'src',
    ]);
  });

  // The same resolution covers a legacy config and one that extends
  // another config: nestedSafe false means no type flags, whatever the
  // options say
  it('keeps a config that carries its type options in control of them', async () => {
    resolveLintOptions.mockResolvedValue({
      nestedSafe: false,
      typeAware: true,
      typeCheck: true,
    });

    await runPackage(['src']);

    const [, args] = spawn.mock.calls[0];
    expect(args).toEqual([
      '/repo/node_modules/oxlint/bin/oxlint',
      '-c',
      '/repo/packages/one/.oxlintrc.js',
      '--no-error-on-unmatched-pattern',
      'src',
    ]);
    expect(args).not.toContain('--type-aware');
    expect(args).not.toContain('--type-check');
  });

  it('lets a --max-warnings on the command line win over the config', async () => {
    resolveLintOptions.mockResolvedValue({
      maxWarnings: 5,
      nestedSafe: true,
      typeAware: true,
      typeCheck: true,
    });

    await runPackage(['--max-warnings', '9', 'src']);
    const [, args] = spawn.mock.calls[0];
    expect(args[args.indexOf('--max-warnings') + 1]).toBe('9');

    // Without a command line value, the config's limit applies
    spawn.mockClear();
    await runPackage(['src']);
    const [, plainArgs] = spawn.mock.calls[0];
    expect(plainArgs[plainArgs.indexOf('--max-warnings') + 1]).toBe('5');
  });

  it('fails with the load error instead of linting non-type-aware', async () => {
    resolveLintOptions.mockRejectedValue(new Error('broken config'));

    await expect(runPackage(['src'])).rejects.toThrow('broken config');
    expect(spawn).not.toHaveBeenCalled();
  });

  it('passes the type-aware flags for an explicit nested config', async () => {
    lintOptionsFromConfigFile.mockResolvedValue({
      nestedSafe: true,
      typeAware: true,
      typeCheck: true,
    });

    await runPackage(['--config', 'custom/oxlint.config.mts']);

    const [, args] = spawn.mock.calls[0];
    expect(args).toEqual([
      '/repo/node_modules/oxlint/bin/oxlint',
      '-c',
      '/repo/packages/one/custom/oxlint.config.mts',
      '--no-error-on-unmatched-pattern',
      '--type-aware',
      '--type-check',
      '.',
    ]);
    expect(lintOptionsFromConfigFile).toHaveBeenCalledWith(
      '/repo/packages/one/custom/oxlint.config.mts',
    );
  });

  it('launches the JS entry through Node, keeps config in control of type options, and streams output through', async () => {
    await runPackage(['--fix', '--max-warnings', '5', 'src']);

    const [executable, args, options] = spawn.mock.calls[0];
    expect(executable).toBe(process.execPath);
    expect(args).toEqual([
      '/repo/node_modules/oxlint/bin/oxlint',
      '-c',
      '/repo/packages/one/.oxlintrc.js',
      '--no-error-on-unmatched-pattern',
      '--fix',
      '--max-warnings',
      '5',
      'src',
    ]);
    expect(args).not.toContain('--type-aware');
    expect(args).not.toContain('--type-check');
    expect(options?.stdio).toEqual(['inherit', 'inherit', 'inherit']);
  });
});
