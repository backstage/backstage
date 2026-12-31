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
import { EventEmitter } from 'node:events';
import packageLint from './package/lint';
import { resolveOxlintConfig } from '../lib/oxlint';

jest.mock('node:child_process', () => ({ spawn: jest.fn() }));
jest.mock('@backstage/cli-common', () => ({
  ...jest.requireActual('@backstage/cli-common'),
  targetPaths: { dir: '/repo/packages/one', workspaceRootDir: '/repo' },
}));
jest.mock('../lib/oxlint', () => ({
  resolveOxlintBin: () => '/repo/node_modules/oxlint/bin/oxlint',
  resolveOxlintConfig: jest.fn(),
  resolveTsgolintBin: () => undefined,
}));

const commandInfo = { name: 'lint', usage: 'backstage-cli lint' };
const runPackage = async (args: string[]) =>
  packageLint({ args, info: commandInfo });
const spawn = jest.mocked(childProcess.spawn);
const resolveConfig = jest.mocked(resolveOxlintConfig);

function mockSpawnResult(
  status: number | null,
  options: { error?: Error; signal?: NodeJS.Signals | null } = {},
): childProcess.ChildProcess {
  // The double implements only the EventEmitter surface that `runOxlint`
  // uses, synthesizing a process object; the package config turns off the
  // assertion checks that forbid that in tests.
  const child = new EventEmitter();
  setImmediate(() => {
    if (options.error) {
      child.emit('error', options.error);
    }
    child.emit('close', status, options.signal ?? null);
  });
  return child as unknown as childProcess.ChildProcess;
}

beforeEach(() => {
  jest.clearAllMocks();
  process.exitCode = 0;
  resolveConfig.mockImplementation(dir => `${dir}/.oxlintrc.js`);
  spawn.mockImplementation(() => mockSpawnResult(0));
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
    expect(args).toEqual([
      '/repo/node_modules/oxlint/bin/oxlint',
      '-c',
      'custom/oxlint.json',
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
