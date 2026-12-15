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
  it('keeps the settings of each variant and merges their flags', () => {
    const toggled = () => true;
    const merged = mergeRunTargets([
      {
        name: 'test',
        moduleName: '@a/oxlint',
        if: toggled,
        options: {
          ...options,
          description: 'Toggled description',
          packageArgs: ['--toggled'],
          flags: { fix: { type: Boolean }, max: { type: Number } },
        },
      },
      { name: 'lint', options, moduleName: '@a/two' },
      {
        name: 'test',
        moduleName: '@a/eslint',
        options: {
          ...options,
          flags: { fix: { type: Boolean }, tag: { type: [String] } },
        },
      },
    ]);
    expect(Array.from(merged.keys())).toEqual(['test', 'lint']);
    const target = merged.get('test')!;
    // The variant without a condition describes the target
    expect(target.description).toBe('Run tests');
    expect(Object.keys(target.flags)).toEqual(['fix', 'max', 'tag']);
    expect(target.variants.map(v => v.options.packageArgs)).toEqual([
      ['--toggled'],
      ['--no-watch'],
    ]);
    expect(target.variants.map(v => [v.moduleName, v.if])).toEqual([
      ['@a/oxlint', toggled],
      ['@a/eslint', undefined],
    ]);

    // Without a default variant the first one describes the target
    expect(
      mergeRunTargets([
        { name: 'test', options, moduleName: '@a/one', if: toggled },
        {
          name: 'test',
          options: { ...options, description: 'Second' },
          moduleName: '@a/two',
          if: toggled,
        },
      ]).get('test')!.description,
    ).toBe('Run tests');
  });

  it.each(['packageArgs', 'sharedFiles', 'workerArgs', 'workerFlags'] as const)(
    'rejects divergent %s and accepts identical registrations',
    key => {
      const first = key === 'workerArgs' ? () => ['--workers=1'] : ['first'];
      const second = key === 'workerArgs' ? () => ['--workers=2'] : ['second'];
      const registrations = (value: unknown) => [
        {
          name: 'test',
          options: { ...options, [key]: first },
          moduleName: '@a/one',
        },
        {
          name: 'test',
          options: { ...options, [key]: value },
          moduleName: '@a/two',
        },
      ];
      expect(() => mergeRunTargets(registrations(second))).toThrow(
        `different ${key} in "@a/one" and "@a/two"`,
      );
      expect(
        mergeRunTargets(registrations(first)).get('test')?.variants,
      ).toHaveLength(2);
    },
  );

  it('rejects flags with different types and different package commands', () => {
    expect(() =>
      mergeRunTargets([
        {
          name: 'test',
          options: { ...options, flags: { mode: { type: String } } },
          moduleName: '@a/one',
        },
        {
          name: 'test',
          options: { ...options, flags: { mode: { type: Number } } },
          moduleName: '@a/two',
          if: () => true,
        },
      ]),
    ).toThrow(
      'Run target "test" declares the flag "mode" with different types in "@a/one" and "@a/two"',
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
    ).toThrow('registered for different package commands');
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
    expect(command.experimental).toBe(true);

    await execute({ args: ['--help'], info });
    expect(process.stdout.write).toHaveBeenCalledWith(
      expect.stringContaining('test  Run tests'),
    );
    expect(runRepoCommandMock).not.toHaveBeenCalled();

    await execute({ args: ['test', '--since', 'main'], info });
    expect(runRepoCommandMock).toHaveBeenCalledWith(targets.get('test'), {
      args: ['--since', 'main'],
      info: { usage: 'cli repo run test', name: 'repo run test' },
    });

    await expect(execute({ args: ['nope'], info })).rejects.toThrow(
      'Unknown run target "nope", available targets are: test',
    );
  });
});
