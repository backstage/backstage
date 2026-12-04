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

import { createRunCommand, mergeRunTargets } from './runTargets';
import { runRepoCommand } from './runRepoCommand';

jest.mock('./runRepoCommand', () => ({
  ...jest.requireActual('./runRepoCommand'),
  runRepoCommand: jest.fn(),
}));

const options = {
  description: 'Run tests',
  packageCommand: ['package', 'test'],
  packageArgs: ['--no-watch'],
};

describe('mergeRunTargets', () => {
  it('merges registrations of a target and rejects conflicts', () => {
    const workerArgs = (n: number) => [`--maxWorkers=${n}`];
    const merged = mergeRunTargets([
      { name: 'test', options, moduleName: '@a/one' },
      { name: 'lint', options, moduleName: '@a/two' },
      {
        name: 'test',
        options: {
          ...options,
          description: 'Another description',
          packageArgs: undefined,
          workerArgs,
          workerFlags: ['-i'],
        },
        moduleName: '@a/two',
      },
    ]);
    expect(Array.from(merged.keys())).toEqual(['test', 'lint']);
    expect(merged.get('test')).toEqual({
      name: 'test',
      moduleName: '@a/one',
      options: { ...options, workerArgs, workerFlags: ['-i'] },
    });

    expect(() =>
      mergeRunTargets([
        { name: 'test', options, moduleName: '@a/one' },
        {
          name: 'test',
          options: { ...options, packageArgs: ['--other'] },
          moduleName: '@a/two',
        },
      ]),
    ).toThrow(
      'Conflicting "packageArgs" for run target "test" registered by "@a/one" and "@a/two"',
    );
    expect(() =>
      mergeRunTargets([
        { name: 'test', options, moduleName: '@a/one' },
        {
          name: 'test',
          options: { ...options, packageCommand: ['package', 'x', 'test'] },
          moduleName: '@a/two',
        },
      ]),
    ).toThrow('Conflicting "packageCommand"');
  });
});

describe('createRunCommand', () => {
  const targets = mergeRunTargets([
    { name: 'test', options, moduleName: '@a/one' },
  ]);
  const info = { usage: 'cli repo run', name: 'repo run' };

  const runRepoCommandMock = runRepoCommand as jest.Mock;

  beforeEach(() => {
    runRepoCommandMock.mockReset();
    jest.spyOn(process.stdout, 'write').mockReturnValue(true);
  });

  it('lists targets, dispatches, and rejects unknown targets', async () => {
    const command = createRunCommand(targets);
    const execute = command.execute as (c: any) => Promise<void>;
    expect(command.path).toEqual(['repo', 'run']);

    await execute({ args: ['--help'], info });
    expect(process.stdout.write).toHaveBeenCalledWith(
      expect.stringContaining('test  Run tests'),
    );
    expect(runRepoCommandMock).not.toHaveBeenCalled();

    await execute({ args: ['test', '--since', 'main'], info });
    expect(runRepoCommandMock).toHaveBeenCalledWith(
      { ...options, name: 'test' },
      {
        args: ['--since', 'main'],
        info: { usage: 'cli repo run test', name: 'repo run test' },
      },
    );

    await expect(execute({ args: ['nope'], info })).rejects.toThrow(
      'Unknown run target "nope", available targets are: test',
    );
  });
});
