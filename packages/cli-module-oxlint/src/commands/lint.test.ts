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
import * as fs from 'node:fs';
import { resolve } from 'node:path';
import packageLint from './package/lint';
import { resolveOxlintConfig } from '../lib/oxlint';

jest.mock('node:child_process', () => ({ spawn: jest.fn() }));
jest.mock('node:fs', () => ({
  ...jest.requireActual('node:fs'),
  writeFileSync: jest.fn(),
}));
jest.mock('@backstage/cli-common', () => ({
  ...jest.requireActual('@backstage/cli-common'),
  targetPaths: { dir: '/repo/packages/one', rootDir: '/repo' },
}));
jest.mock('../lib/oxlint', () => ({
  resolveOxlintBin: () => '/repo/node_modules/oxlint/bin/oxlint',
  resolveOxlintConfig: jest.fn(),
}));

const commandInfo = { usage: 'backstage-cli lint', name: 'lint' };
const runPackage = (args: string[]) =>
  packageLint({ args, info: commandInfo } as Parameters<typeof packageLint>[0]);
const writeFile = jest.mocked(fs.writeFileSync);
const spawn = jest.mocked(childProcess.spawn);
const resolveConfig = jest.mocked(resolveOxlintConfig);

function mockSpawnResult(
  status: number | null,
  options: { error?: Error; signal?: NodeJS.Signals | null } = {},
): childProcess.ChildProcess {
  const child = new EventEmitter() as childProcess.ChildProcess;
  // The mock only implements the EventEmitter surface that executeOxlint uses
  (child as unknown as { stderr: EventEmitter }).stderr = new EventEmitter();
  setImmediate(() => {
    if (options.error) {
      child.emit('error', options.error);
    }
    child.emit('close', status, options.signal ?? null);
  });
  return child;
}

function setSpawnResult(
  status: number | null,
  output: string,
  options: { error?: Error; signal?: NodeJS.Signals | null } = {},
): void {
  spawn.mockImplementationOnce((_executable, _args, spawnOptions) => {
    const fd = spawnOptions?.stdio?.[1];
    if (output && typeof fd === 'number') {
      fs.writeSync(fd, output);
    }
    return mockSpawnResult(status, options);
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  process.exitCode = 0;
  const acknowledgeWrite = (...args: unknown[]) => {
    args.find((arg): arg is () => void => typeof arg === 'function')?.();
    return true;
  };
  jest.spyOn(process.stdout, 'write').mockImplementation(acknowledgeWrite);
  jest.spyOn(process.stderr, 'write').mockImplementation(acknowledgeWrite);
  writeFile.mockImplementation(() => undefined);
  resolveConfig.mockImplementation(dir => `${dir}/.oxlintrc.js`);
  spawn.mockImplementation((_executable, _args, spawnOptions) => {
    const fd = spawnOptions?.stdio?.[1];
    if (typeof fd === 'number') {
      fs.writeSync(fd, 'lint output');
    }
    return mockSpawnResult(0);
  });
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

  it('launches the JS entry through Node, keeps config in control of type options, and captures output above Node’s default limit', async () => {
    const output = 'x'.repeat(2 * 1024 * 1024);
    setSpawnResult(0, output);

    await runPackage([
      '--format',
      'stylish',
      '--output-file',
      'report.txt',
      'src',
    ]);

    const [executable, args, options] = spawn.mock.calls[0];
    expect(executable).toBe(process.execPath);
    expect(args).toEqual([
      '/repo/node_modules/oxlint/bin/oxlint',
      '-c',
      '/repo/packages/one/.oxlintrc.js',
      '--format',
      'stylish',
      'src',
    ]);
    expect(args).not.toContain('--type-aware');
    expect(args).not.toContain('--type-check');
    expect(typeof options?.stdio?.[1]).toBe('number');
    expect(writeFile).toHaveBeenCalledWith(
      resolve('/repo/packages/one', 'report.txt'),
      output,
    );
  });
});
