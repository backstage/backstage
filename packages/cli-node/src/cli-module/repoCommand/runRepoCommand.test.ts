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

import fs from 'fs-extra';
import os from 'node:os';
import path from 'node:path';
import chokidar from 'chokidar';
import { EventEmitter } from 'node:events';
import * as childProcess from 'node:child_process';
import {
  ExitCodeError,
  run,
  SignalError,
  targetPaths,
} from '@backstage/cli-common';
import { Lockfile, PackageGraph } from '../../monorepo';
import { GitUtils } from '../../git';
import { SuccessCache } from '../../cache';
import { createPackageHasher } from './packageHash';
import { runRepoCommand } from './runRepoCommand';
import { mergeRunTargets } from './runTargets';
import type { RunRepoOptions } from './runRepoCommand';
import type { CliRepoRunOptions } from '../types';
import { RunInterrupt } from './interrupt';

jest.mock('@backstage/cli-common', () => ({
  ...jest.requireActual('@backstage/cli-common'),
  run: jest.fn(),
}));
jest.mock('./packageHash', () => ({ createPackageHasher: jest.fn() }));
jest.mock('chokidar', () => ({ watch: jest.fn() }));
jest.mock('node:child_process', () => ({
  ...jest.requireActual('node:child_process'),
  spawnSync: jest.fn(() => ({ status: 1, stdout: '' })),
}));

const runMock = run as jest.Mock;

function target(settings: CliRepoRunOptions = {}): RunRepoOptions {
  return {
    name: 'test',
    description: 'd',
    packageCommand: ['package', 'test'],
    flags: settings.flags ?? {},
    variants: [{ moduleName: '@a/one', options: settings }],
  };
}

function pkg(name: string) {
  return {
    dir: `/repo/${name}`,
    packageJson: {
      name,
      version: '1.0.0',
      scripts: { test: 'backstage-cli package test' },
    },
  } as any;
}

describe('runRepoCommand', () => {
  const noWatch = { packageArgs: ['--no-watch'] };
  const options = target(noWatch);
  const context = {
    args: [],
    info: { usage: 'backstage-cli repo run test', name: 'repo run' },
  };

  beforeEach(() => {
    jest
      .spyOn(PackageGraph, 'listTargetPackages')
      .mockResolvedValue([pkg('a'), pkg('b')]);
    jest.spyOn(GitUtils, 'listChangedFiles').mockResolvedValue([]);
    jest.spyOn(process.stdout, 'write').mockReturnValue(true);
    runMock.mockReset();
  });

  it('runs every package in its own directory and fails if one fails', async () => {
    runMock.mockImplementation((args: string[], opts: any) => ({
      waitForExit: async () => {
        opts.onStdout(Buffer.from('out'));
        if (opts.cwd === '/repo/b') {
          throw new ExitCodeError(1, args.join(' '));
        }
      },
    }));

    await expect(runRepoCommand(options, context)).rejects.toThrow(
      ExitCodeError,
    );

    expect(runMock).toHaveBeenCalledTimes(2);
    expect(runMock.mock.calls.map(c => c[1].cwd).sort()).toEqual([
      '/repo/a',
      '/repo/b',
    ]);
    expect(runMock.mock.calls[0][0].slice(2)).toEqual([
      'package',
      'test',
      '--no-watch',
    ]);
    expect(process.stdout.write).toHaveBeenCalledWith(
      expect.stringContaining('1 package(s) failed:\n  b'),
    );
  });

  it('reports when no packages changed', async () => {
    jest
      .spyOn(PackageGraph.prototype, 'listChangedPackages')
      .mockResolvedValue([]);
    jest.mocked(process.stdout.write).mockClear();

    await runRepoCommand(options, {
      ...context,
      args: ['--since', 'main'],
    });

    expect(process.stdout.write).toHaveBeenCalledWith(
      'No packages changed since main\n',
    );
    expect(runMock).not.toHaveBeenCalled();
  });

  it.each(['package.json', 'scripts/jest-setup.js'])(
    'runs the scoped selection when shared input %s changed',
    async changedFile => {
      jest
        .spyOn(PackageGraph.prototype, 'listChangedPackages')
        .mockResolvedValue([]);
      jest.mocked(GitUtils.listChangedFiles).mockResolvedValue([changedFile]);
      runMock.mockImplementation(() => ({ waitForExit: async () => {} }));

      await runRepoCommand(
        target({ ...noWatch, sharedFiles: ['scripts/jest-setup.js'] }),
        { ...context, args: ['--since', 'main', '-p', 'a'] },
      );

      expect(runMock).toHaveBeenCalledTimes(1);
      expect(runMock.mock.calls[0][1].cwd).toBe('/repo/a');
    },
  );

  it('includes dependents by default unless overridden', async () => {
    jest.spyOn(PackageGraph, 'listTargetPackages').mockResolvedValue([
      pkg('a'),
      {
        ...pkg('b'),
        packageJson: { ...pkg('b').packageJson, dependencies: { a: '*' } },
      },
    ]);
    jest
      .spyOn(PackageGraph.prototype, 'listChangedPackages')
      .mockResolvedValue([{ name: 'a' } as any]);
    runMock.mockImplementation(() => ({ waitForExit: async () => {} }));

    const count = async (opts: any, args: string[]) => {
      runMock.mockClear();
      await runRepoCommand(
        { ...options, ...opts },
        { ...context, args: ['--since', 'main', ...args] },
      );
      return runMock.mock.calls.length;
    };

    expect(await count({}, [])).toBe(2);
    expect(await count({}, ['--include-dependents'])).toBe(2);
    expect(await count({}, ['--no-include-dependents'])).toBe(1);
  });

  it('stops scheduling and reports interrupted packages when interrupted', async () => {
    jest
      .spyOn(PackageGraph, 'listTargetPackages')
      .mockResolvedValue([pkg('a'), pkg('b'), pkg('c')]);
    jest.mocked(process.stdout.write).mockClear();
    const exit = jest.fn();
    const interrupt = new RunInterrupt(exit);
    // Like a real child killed by a signal, this resolves as a success
    runMock.mockImplementation(() => {
      let resolve: () => void;
      const done = new Promise<void>(r => (resolve = r));
      return {
        kill: jest.fn(() => resolve()),
        waitForExit: () => done,
      };
    });

    const result = runRepoCommand(
      options,
      { ...context, args: ['--concurrency', '1'] },
      interrupt,
    );
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(runMock).toHaveBeenCalledTimes(1);
    process.emit('SIGINT');
    await result;

    expect(runMock).toHaveBeenCalledTimes(1);
    expect(exit).toHaveBeenCalledWith(130);
    const output = jest
      .mocked(process.stdout.write)
      .mock.calls.map(c => String(c[0]))
      .join('');
    expect(output).toContain('INTERRUPTED');
    expect(output).not.toContain('PASS');
    expect(output).not.toContain('package(s) failed');
  });

  it('treats a signal-terminated child as a failure and prints its last output', async () => {
    runMock.mockImplementation((args: string[], opts: any) => ({
      waitForExit: async () => {
        opts.onStdout(Buffer.from('out line\nboom failure\n'));
        throw new SignalError('SIGKILL', args.join(' '));
      },
    }));

    await expect(
      runRepoCommand(
        options,
        { ...context, args: ['a', '--no-include-dependents'] },
        new RunInterrupt(jest.fn()),
      ),
    ).rejects.toThrow(ExitCodeError);

    const output = jest
      .mocked(process.stdout.write)
      .mock.calls.map(c => String(c[0]))
      .join('');
    expect(output).toContain('FAIL a');
    expect(output).toContain('boom failure');
  });

  it('passes the environment assignments of the package script to the command', async () => {
    jest.spyOn(PackageGraph, 'listTargetPackages').mockResolvedValue([
      {
        ...pkg('a'),
        packageJson: {
          ...pkg('a').packageJson,
          scripts: {
            test: 'NODE_OPTIONS=--experimental-vm-modules backstage-cli package test',
          },
        },
      },
    ]);
    runMock.mockImplementation(() => ({ waitForExit: async () => {} }));

    await runRepoCommand(options, context, new RunInterrupt(jest.fn()));

    expect(runMock).toHaveBeenCalledTimes(1);
    expect(runMock.mock.calls[0][1].env).toEqual({
      NODE_OPTIONS: '--experimental-vm-modules',
    });
  });

  it('uses the settings of the selected package command variant, not only the repo run variants', async () => {
    jest
      .spyOn(PackageGraph, 'listTargetPackages')
      .mockResolvedValue([pkg('a'), pkg('b')]);
    jest.spyOn(os, 'cpus').mockReturnValue(new Array(8).fill({}) as any);
    runMock.mockImplementation(() => ({ waitForExit: async () => {} }));
    const mixed: RunRepoOptions = {
      name: 'test',
      description: 'd',
      packageCommand: ['package', 'test'],
      flags: {},
      variants: [
        { moduleName: '@a/jest', options: { packageArgs: ['--no-watch'] } },
      ],
      commandVariants: [
        {
          moduleName: '@a/vitest',
          if: ({ packageJson }) => packageJson.name === 'a',
          // No repoRun on the conditional implementation
        },
        {
          moduleName: '@a/jest',
          options: { packageArgs: ['--no-watch'] },
        },
      ],
    };

    await expect(
      runRepoCommand(mixed, context, new RunInterrupt(jest.fn())),
    ).rejects.toThrow(ExitCodeError);
    // Package a selected the vitest implementation, which did not opt in,
    // so it fails without being run; package b runs the jest implementation
    expect(runMock).toHaveBeenCalledTimes(1);
    expect(runMock.mock.calls[0][1].cwd).toBe('/repo/b');
    expect(runMock.mock.calls[0][0].slice(2)).toEqual([
      'package',
      'test',
      '--no-watch',
    ]);
    expect(
      jest
        .mocked(process.stdout.write)
        .mock.calls.map(c => String(c[0]))
        .join(''),
    ).toContain('does not declare a repo run target');
  });

  it('runs every package for a directly registered target, whichever variant it selects', async () => {
    jest
      .spyOn(PackageGraph, 'listTargetPackages')
      .mockResolvedValue([pkg('a'), pkg('b')]);
    runMock.mockImplementation(() => ({ waitForExit: async () => {} }));

    // The shape that a target registered with `addRunTarget` produces: the
    // same settings are attached to every command variant, including the
    // conditional ones, so no package fails with a missing registration.
    const direct: RunRepoOptions = {
      name: 'test',
      description: 'd',
      packageCommand: ['package', 'test'],
      flags: {},
      variants: [{ moduleName: '@a/lint', options: { packageArgs: ['--x'] } }],
      commandVariants: [
        {
          moduleName: '@a/vitest',
          if: ({ packageJson }) => packageJson.name === 'a',
          options: { packageArgs: ['--x'] },
        },
        {
          moduleName: '@a/jest',
          options: { packageArgs: ['--x'] },
        },
      ],
    };

    await runRepoCommand(direct, context, new RunInterrupt(jest.fn()));

    expect(runMock).toHaveBeenCalledTimes(2);
    expect(runMock.mock.calls[0][0].slice(2)).toEqual([
      'package',
      'test',
      '--x',
    ]);
    expect(runMock.mock.calls[1][0].slice(2)).toEqual([
      'package',
      'test',
      '--x',
    ]);
  });

  it('forwards declared flags to the package command', async () => {
    runMock.mockImplementation(() => ({ waitForExit: async () => {} }));

    await runRepoCommand(
      target({
        ...noWatch,
        flags: {
          mode: { type: String },
          maxWarnings: { type: Number },
          fix: { type: Boolean },
          tag: { type: [String] },
        },
      }),
      {
        ...context,
        args: [
          'a',
          '--no-include-dependents',
          '--mode',
          'production',
          '--max-warnings',
          '3',
          '--fix',
          '--tag',
          'x',
          '--tag',
          'y',
        ],
      },
      new RunInterrupt(jest.fn()),
    );

    expect(runMock).toHaveBeenCalledTimes(1);
    expect(runMock.mock.calls[0][0].slice(2)).toEqual([
      'package',
      'test',
      '--no-watch',
      '--mode',
      'production',
      '--max-warnings',
      '3',
      '--fix',
      '--tag',
      'x',
      '--tag',
      'y',
    ]);
  });

  it('uses the settings of the enabled variant of each package', async () => {
    jest
      .spyOn(PackageGraph, 'listTargetPackages')
      .mockResolvedValue([pkg('a'), pkg('b')]);
    jest.spyOn(os, 'cpus').mockReturnValue(new Array(8).fill({}) as any);
    runMock.mockImplementation(() => ({ waitForExit: async () => {} }));
    const mixed: RunRepoOptions = {
      name: 'test',
      description: 'd',
      packageCommand: ['package', 'test'],
      flags: {
        fix: { type: Boolean },
        maxWarnings: { type: Number },
        tag: { type: [String] },
      },
      variants: [
        {
          moduleName: '@a/oxlint',
          if: ({ packageJson }) => packageJson.name === 'a',
          options: {
            packageArgs: ['--oxlint'],
            flags: { fix: { type: Boolean }, maxWarnings: { type: Number } },
            workerArgs: workers => [`--threads=${workers}`],
          },
        },
        {
          moduleName: '@a/eslint',
          options: {
            packageArgs: ['--eslint'],
            flags: { fix: { type: Boolean }, tag: { type: [String] } },
          },
        },
      ],
    };

    const registered = mergeRunTargets(
      mixed.variants.map(variant => ({
        name: mixed.name,
        moduleName: variant.moduleName,
        if: variant.if,
        options: {
          ...variant.options,
          description: mixed.description,
          packageCommand: mixed.packageCommand,
        },
      })),
    ).get('test')!;
    await runRepoCommand(
      registered,
      {
        ...context,
        args: [
          '--fix',
          '--max-warnings',
          '3',
          '--tag',
          'x',
          '--concurrency',
          '2',
        ],
      },
      new RunInterrupt(jest.fn()),
    );

    const byDir = Object.fromEntries(
      runMock.mock.calls.map(c => [c[1].cwd, c[0].slice(2)]),
    );
    // Flags that a variant does not declare are dropped for its packages
    expect(byDir['/repo/a']).toEqual([
      'package',
      'test',
      '--oxlint',
      '--fix',
      '--max-warnings',
      '3',
      '--threads=4',
    ]);
    expect(byDir['/repo/b']).toEqual([
      'package',
      'test',
      '--eslint',
      '--fix',
      '--tag',
      'x',
    ]);

    // A package where several variants are enabled is an error
    runMock.mockClear();
    const both: RunRepoOptions = {
      ...mixed,
      variants: mixed.variants.map(variant => ({
        ...variant,
        if: () => true,
      })),
    };
    await expect(
      runRepoCommand(both, context, new RunInterrupt(jest.fn())),
    ).rejects.toThrow(ExitCodeError);
    expect(runMock).not.toHaveBeenCalled();
    expect(
      jest
        .mocked(process.stdout.write)
        .mock.calls.map(c => String(c[0]))
        .join(''),
    ).toContain('enabled by multiple modules');
  });

  it('fails packages that match no variant instead of running them bare', async () => {
    jest
      .spyOn(PackageGraph, 'listTargetPackages')
      .mockResolvedValue([pkg('a')]);
    jest.spyOn(os, 'cpus').mockReturnValue(new Array(8).fill({}) as any);
    runMock.mockImplementation(() => ({ waitForExit: async () => {} }));
    const none: RunRepoOptions = {
      name: 'test',
      description: 'd',
      packageCommand: ['package', 'test'],
      flags: {},
      variants: [
        {
          moduleName: '@a/oxlint',
          if: () => false,
          options: { packageArgs: ['--oxlint'] },
        },
      ],
    };

    await expect(
      runRepoCommand(none, context, new RunInterrupt(jest.fn())),
    ).rejects.toThrow(ExitCodeError);
    expect(runMock).not.toHaveBeenCalled();
    expect(
      jest
        .mocked(process.stdout.write)
        .mock.calls.map(c => String(c[0]))
        .join(''),
    ).toContain('not enabled for');
  });

  it('splits the CPU budget between packages and lets explicit flags win', async () => {
    jest
      .spyOn(PackageGraph, 'listTargetPackages')
      .mockResolvedValue(['a', 'b', 'c', 'd'].map(pkg));
    jest.spyOn(os, 'cpus').mockReturnValue(new Array(8).fill({}) as any);
    runMock.mockImplementation(() => ({ waitForExit: async () => {} }));
    const withWorkers = target({
      ...noWatch,
      flags: { maxWorkers: { type: Number } },
      workerArgs: (workers: number) => [`--maxWorkers=${workers}`],
    });
    const runArgs = () => runMock.mock.calls.map(c => c[0].slice(2));

    await runRepoCommand(
      withWorkers,
      { ...context, args: ['--concurrency', '2'] },
      new RunInterrupt(jest.fn()),
    );
    expect(runArgs()).toHaveLength(4);
    for (const args of runArgs()) {
      expect(args).toEqual(['package', 'test', '--no-watch', '--maxWorkers=4']);
    }

    // Never fewer than one worker, and only as many as packages that can run
    runMock.mockClear();
    await runRepoCommand(
      withWorkers,
      { ...context, args: ['--concurrency', '64', 'a', 'b'] },
      new RunInterrupt(jest.fn()),
    );
    expect(runArgs()).toHaveLength(2);
    expect(runArgs()[0]).toContain('--maxWorkers=4');
    runMock.mockClear();
    await runRepoCommand(
      withWorkers,
      { ...context, args: ['--concurrency', '16'] },
      new RunInterrupt(jest.fn()),
    );
    expect(runArgs()[0]).toContain('--maxWorkers=2');
    jest.spyOn(os, 'cpus').mockReturnValue([{}] as any);
    runMock.mockClear();
    await runRepoCommand(
      withWorkers,
      { ...context, args: ['--concurrency', '4'] },
      new RunInterrupt(jest.fn()),
    );
    expect(runArgs()[0]).toContain('--maxWorkers=1');

    // A flag that the user declared, or the package script sets, is kept
    jest.spyOn(os, 'cpus').mockReturnValue(new Array(8).fill({}) as any);
    runMock.mockClear();
    await runRepoCommand(
      withWorkers,
      { ...context, args: ['a', '--max-workers', '1'] },
      new RunInterrupt(jest.fn()),
    );
    expect(runArgs()).toHaveLength(1);
    expect(runArgs()[0]).toEqual([
      'package',
      'test',
      '--no-watch',
      '--max-workers',
      '1',
    ]);

    jest.spyOn(os, 'cpus').mockReturnValue(new Array(8).fill({}) as any);
    runMock.mockClear();
    jest.spyOn(PackageGraph, 'listTargetPackages').mockResolvedValue([
      {
        ...pkg('a'),
        packageJson: {
          ...pkg('a').packageJson,
          scripts: { test: 'backstage-cli package test --maxWorkers=2' },
        },
      },
      pkg('b'),
    ]);
    await runRepoCommand(
      withWorkers,
      { ...context, args: ['--concurrency', '1'] },
      new RunInterrupt(jest.fn()),
    );
    const byDir = Object.fromEntries(
      runMock.mock.calls.map(c => [c[1].cwd, c[0].slice(2)]),
    );
    expect(byDir['/repo/a']).toEqual([
      'package',
      'test',
      '--maxWorkers=2',
      '--no-watch',
    ]);
    expect(byDir['/repo/b']).toContain('--maxWorkers=8');

    // Flags that the target declares as conflicting are kept too
    runMock.mockClear();
    jest.spyOn(PackageGraph, 'listTargetPackages').mockResolvedValue(
      ['-i', '--runInBand', '-w'].map((flag, i) => ({
        ...pkg(`p${i}`),
        packageJson: {
          ...pkg(`p${i}`).packageJson,
          scripts: { test: `backstage-cli package test ${flag}` },
        },
      })),
    );
    await runRepoCommand(
      target({
        ...noWatch,
        flags: { maxWorkers: { type: Number } },
        workerArgs: (workers: number) => [`--maxWorkers=${workers}`],
        workerFlags: ['-i', '--runInBand', '-w'],
      }),
      { ...context, args: ['--concurrency', '1'] },
      new RunInterrupt(jest.fn()),
    );
    expect(runMock).toHaveBeenCalledTimes(3);
    for (const call of runMock.mock.calls) {
      expect(call[0].join(' ')).not.toContain('--maxWorkers');
    }
  });

  it('limits concurrency, hides logs by default and shows them with --verbose', async () => {
    jest
      .spyOn(PackageGraph, 'listTargetPackages')
      .mockResolvedValue(['a', 'b', 'c', 'd'].map(pkg));
    let active = 0;
    let maxActive = 0;
    runMock.mockImplementation((_args: string[], opts: any) => ({
      kill: jest.fn(),
      waitForExit: async () => {
        active += 1;
        maxActive = Math.max(maxActive, active);
        await new Promise(resolve => setTimeout(resolve, 5));
        opts.onStdout(Buffer.from('secret log\n'));
        active -= 1;
      },
    }));
    const output = () =>
      jest
        .mocked(process.stdout.write)
        .mock.calls.map(c => String(c[0]))
        .join('');

    jest.mocked(process.stdout.write).mockClear();
    await runRepoCommand(
      options,
      { ...context, args: ['--concurrency', '2'] },
      new RunInterrupt(jest.fn()),
    );
    expect(maxActive).toBe(2);
    expect(output()).toContain('PASS');
    expect(output()).not.toContain('secret log');

    jest.mocked(process.stdout.write).mockClear();
    await runRepoCommand(
      options,
      { ...context, args: ['--verbose'] },
      new RunInterrupt(jest.fn()),
    );
    expect(output()).toContain('[a] secret log');

    await expect(
      runRepoCommand(options, { ...context, args: ['--concurrency', '0'] }),
    ).rejects.toThrow('Invalid --concurrency value');
  });

  it('includes dependents of named packages too', async () => {
    jest.spyOn(PackageGraph, 'listTargetPackages').mockResolvedValue([
      pkg('a'),
      {
        ...pkg('b'),
        packageJson: { ...pkg('b').packageJson, dependencies: { a: '*' } },
      },
      pkg('c'),
    ]);
    runMock.mockImplementation(() => ({ waitForExit: async () => {} }));
    const ran = async (args: string[]) => {
      runMock.mockClear();
      await runRepoCommand(
        options,
        { ...context, args },
        new RunInterrupt(jest.fn()),
      );
      return runMock.mock.calls.map(c => c[1].cwd).sort();
    };

    expect(await ran(['-p', 'a'])).toEqual(['/repo/a', '/repo/b']);
    expect(await ran(['a', 'c'])).toEqual(['/repo/a', '/repo/b', '/repo/c']);
    expect(await ran(['-p', 'a', '-p', 'c'])).toEqual([
      '/repo/a',
      '/repo/b',
      '/repo/c',
    ]);
    expect(await ran(['-p', 'a', '--no-include-dependents'])).toEqual([
      '/repo/a',
    ]);
    jest
      .spyOn(PackageGraph.prototype, 'listChangedPackages')
      .mockResolvedValue([{ name: 'a' } as any]);
    expect(await ran(['-p', 'a', '-p', 'c', '--since', 'main'])).toEqual([
      '/repo/a',
      '/repo/b',
    ]);
    await expect(ran(['-p', 'a', '-p', 'zzz', '-p', 'yyy'])).rejects.toThrow(
      'matches "zzz", "yyy"',
    );
  });

  it('includes worker arguments in the cache key', async () => {
    jest.spyOn(os, 'cpus').mockReturnValue(new Array(8).fill({}) as any);
    jest.spyOn(Lockfile, 'load').mockResolvedValue({} as any);
    const hashes: string[][] = [];
    jest
      .mocked(createPackageHasher)
      .mockImplementation(() => async (_item, args) => {
        hashes.push(args);
        return args.join(' ');
      });
    runMock.mockImplementation(() => ({ waitForExit: async () => {} }));
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'run-cache-'));
    try {
      await runRepoCommand(
        target({ workerArgs: workers => [`--maxWorkers=${workers}`] }),
        {
          ...context,
          args: [
            '--success-cache',
            '--success-cache-dir',
            dir,
            '--concurrency',
            '2',
          ],
        },
      );
      expect(hashes).toEqual([['--maxWorkers=4'], ['--maxWorkers=4']]);
    } finally {
      await fs.remove(dir);
    }
  });

  it('includes the forwarded flag values in the cache key', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'run-cache-'));
    try {
      jest.spyOn(Lockfile, 'load').mockResolvedValue({} as any);
      const hashArgs = new Array<string[]>();
      jest
        .mocked(createPackageHasher)
        .mockImplementation(() => async (item: any, args: string[]) => {
          hashArgs.push(args);
          return `${item.pkg.packageJson.name}-${args.join(' ')}`;
        });
      runMock.mockImplementation(() => ({ waitForExit: async () => {} }));
      const ran = async (mode: string) => {
        runMock.mockClear();
        await runRepoCommand(
          target({ ...noWatch, flags: { mode: { type: String } } }),
          {
            ...context,
            args: [
              'a',
              '--mode',
              mode,
              '--success-cache',
              '--success-cache-dir',
              dir,
            ],
          },
          new RunInterrupt(jest.fn()),
        );
        return runMock.mock.calls.length;
      };

      expect(await ran('development')).toBe(1);
      expect(await ran('development')).toBe(0);
      expect(await ran('production')).toBe(1);
      expect(hashArgs[0]).toEqual(['--no-watch', '--mode', 'development']);
    } finally {
      await fs.remove(dir);
    }
  });

  it('skips packages that passed before, and only caches passes', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'run-cache-'));
    try {
      jest.spyOn(Lockfile, 'load').mockResolvedValue({} as any);
      // A hash that changes when the content version of a package changes
      const versions: Record<string, string> = { a: '1', b: '1' };
      jest
        .mocked(createPackageHasher)
        .mockImplementation(
          () => async (item: any) =>
            `${item.pkg.packageJson.name}-${
              versions[item.pkg.packageJson.name]
            }`,
        );
      runMock.mockImplementation((_args: string[], opts: any) => ({
        waitForExit: async () => {
          if (opts.cwd === '/repo/b') {
            throw new ExitCodeError(1, 'b');
          }
        },
      }));
      const args = ['--success-cache', '--success-cache-dir', dir];
      const ran = async () => {
        runMock.mockClear();
        jest.mocked(process.stdout.write).mockClear();
        await runRepoCommand(
          options,
          { ...context, args },
          new RunInterrupt(jest.fn()),
        ).catch(() => {});
        return runMock.mock.calls.map(c => c[1].cwd).sort();
      };

      expect(await ran()).toEqual(['/repo/a', '/repo/b']);
      // a passed and is skipped, b failed and is not
      expect(await ran()).toEqual(['/repo/b']);
      const ansi = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g');
      expect(
        jest
          .mocked(process.stdout.write)
          .mock.calls.map(c => String(c[0]))
          .join('')
          .replace(ansi, ''),
      ).toContain('SKIPPED a');

      // A changed hash invalidates the entry
      versions.a = '2';
      expect(await ran()).toEqual(['/repo/a', '/repo/b']);
    } finally {
      await fs.remove(dir);
    }
  });

  it('treats a hashing failure as a failure of that package only', async () => {
    jest.spyOn(Lockfile, 'load').mockResolvedValue({} as any);
    jest
      .mocked(createPackageHasher)
      .mockImplementation(() => async (item: any) => {
        if (item.pkg.packageJson.name === 'a') {
          throw new Error('hash failed');
        }
        return 'b-hash';
      });
    runMock.mockImplementation(() => ({ waitForExit: async () => {} }));
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'run-cache-'));
    try {
      await expect(
        runRepoCommand(
          options,
          { ...context, args: ['--success-cache', '--success-cache-dir', dir] },
          new RunInterrupt(jest.fn()),
        ),
      ).rejects.toThrow(ExitCodeError);
    } finally {
      await fs.remove(dir);
    }

    expect(runMock.mock.calls.map(c => c[1].cwd)).toEqual(['/repo/b']);
    expect(process.stdout.write).toHaveBeenCalledWith(
      expect.stringContaining('1 package(s) failed:\n  a'),
    );
  });

  it('keeps a package as passed and runs the others when the cache write fails', async () => {
    jest.spyOn(Lockfile, 'load').mockResolvedValue({} as any);
    jest
      .mocked(createPackageHasher)
      .mockImplementation(() => async (item: any) => item.pkg.packageJson.name);
    jest
      .spyOn(SuccessCache.prototype, 'write')
      .mockRejectedValue(new Error('disk full'));
    runMock.mockImplementation(() => ({ waitForExit: async () => {} }));
    jest.mocked(process.stdout.write).mockClear();

    await runRepoCommand(
      options,
      { ...context, args: ['--success-cache', '--concurrency', '1'] },
      new RunInterrupt(jest.fn()),
    );

    expect(runMock.mock.calls.map(c => c[1].cwd)).toEqual([
      '/repo/a',
      '/repo/b',
    ]);
    const output = jest
      .mocked(process.stdout.write)
      .mock.calls.map(c => String(c[0]))
      .join('');
    expect(output).toContain('a: Failed to write to the success cache');
    expect(output).toContain('b: Failed to write to the success cache');
    expect(output).not.toContain('package(s) failed');
  });

  describe('batch implementation', () => {
    // The batch cannot honour per-package args, so the batch fixtures use
    // variants without the --no-watch packageArgs that the other fixtures
    // carry
    const rel = (name: string) =>
      path
        .relative(targetPaths.resolveRoot(), `/repo/${name}`)
        .split(path.sep)
        .join(path.posix.sep);
    let batch: jest.Mock;

    // The same polling wait that the watch tests below use
    async function waitFor(check: () => void) {
      const deadline = Date.now() + 3000;
      for (;;) {
        try {
          return check();
        } catch (error) {
          if (Date.now() > deadline) {
            throw error;
          }
          await new Promise(resolve => setTimeout(resolve, 20));
        }
      }
    }

    // Like a batch that lints everything cleanly
    const passAll = async ({ dirs, report }: any) => {
      for (const dir of dirs) {
        report({ dir, status: 'pass' });
      }
    };
    const outputOf = () =>
      jest
        .mocked(process.stdout.write)
        .mock.calls.map(c => String(c[0]))
        .join('');

    beforeEach(() => {
      batch = jest.fn(passAll);
      runMock.mockImplementation(() => ({ waitForExit: async () => {} }));
      jest.mocked(process.stdout.write).mockClear();
    });

    it('runs a uniform selection in a single batch process and forwards flags', async () => {
      await runRepoCommand(
        target({
          flags: {
            fix: { type: Boolean },
            maxWarnings: { type: Number },
            // Declared but not passed on the command line: omitted
            mode: { type: String },
          },
          batch,
        }),
        {
          ...context,
          args: ['--fix', '--max-warnings', '3'],
        },
      );

      expect(batch).toHaveBeenCalledTimes(1);
      expect(batch.mock.calls[0][0]).toEqual({
        dirs: [rel('a'), rel('b')],
        scriptArgs: { [rel('a')]: [], [rel('b')]: [] },
        flagValues: { fix: true, maxWarnings: 3 },
        signal: expect.any(AbortSignal),
        report: expect.any(Function),
        message: expect.any(Function),
      });
      expect(runMock).not.toHaveBeenCalled();
      expect(outputOf()).toContain('PASS a (1/2)');
      expect(outputOf()).toContain('PASS b (2/2)');
    });

    it('reports mixed results per package and runs declined packages per package', async () => {
      jest
        .spyOn(PackageGraph, 'listTargetPackages')
        .mockResolvedValue([pkg('a'), pkg('b'), pkg('c')]);
      batch.mockImplementation(async ({ report, message }: any) => {
        report({
          dir: rel('a'),
          status: 'pass',
          summary: '1 warning',
          output: 'warning-of-a\n',
        });
        report({
          dir: rel('b'),
          status: 'fail',
          summary: '2 errors',
          output: 'error-of-b\n',
        });
        report({ dir: rel('c'), status: 'decline', reason: 'no config' });
        message('a run-level line');
      });

      await expect(
        runRepoCommand(target({ batch }), {
          ...context,
          args: ['--verbose'],
        }),
      ).rejects.toThrow(ExitCodeError);

      expect(runMock).toHaveBeenCalledTimes(1);
      expect(runMock.mock.calls[0][1].cwd).toBe('/repo/c');
      const output = outputOf();
      expect(output).toContain('Running 3 package(s) of "test"');
      expect(output).toContain('PASS a: 1 warning (1/3)');
      expect(output).toContain('FAIL b: 2 errors (2/3)');
      expect(output).toContain('PASS c (3/3)');
      expect(output).toContain('c: declined by the batch, no config');
      expect(output).toContain('a run-level line');
      // --verbose shows the output of every package
      expect(output).toContain('[a] warning-of-a');
      expect(output).toContain('[b] error-of-b');
      expect(output).toContain('1 package(s) failed:\n  b\n');
    });

    it('prints the output of failing packages only', async () => {
      batch.mockImplementation(async ({ report }: any) => {
        report({ dir: rel('a'), status: 'pass', output: 'warning-of-a\n' });
        report({ dir: rel('b'), status: 'fail', output: 'error-of-b\n' });
      });

      await expect(runRepoCommand(target({ batch }), context)).rejects.toThrow(
        ExitCodeError,
      );

      const output = outputOf();
      expect(output).toContain('[b] error-of-b');
      expect(output).not.toContain('warning-of-a');
      // Declined packages are only explained under --verbose
      expect(output).not.toContain('declined by the batch');
    });

    it('fails packages without a result', async () => {
      batch.mockImplementation(async ({ report }: any) => {
        report({ dir: rel('a'), status: 'pass' });
      });

      await expect(runRepoCommand(target({ batch }), context)).rejects.toThrow(
        ExitCodeError,
      );

      const output = outputOf();
      expect(output).toContain('PASS a (1/2)');
      expect(output).toContain('b: the batch reported no result');
      expect(output).toContain('FAIL b (2/2)');
      expect(output).toContain('1 package(s) failed:\n  b\n');
      expect(runMock).not.toHaveBeenCalled();
    });

    it('keeps the reported results when the batch throws', async () => {
      batch.mockImplementation(async ({ report }: any) => {
        report({ dir: rel('a'), status: 'pass' });
        throw new Error('the batch broke');
      });

      await expect(runRepoCommand(target({ batch }), context)).rejects.toThrow(
        ExitCodeError,
      );

      const output = outputOf();
      expect(output).toContain('PASS a (1/2)');
      expect(output).toContain('the batch broke');
      expect(output).toContain('FAIL b (2/2)');
      expect(output).not.toContain('the batch reported no result');
      expect(output).toContain('1 package(s) failed:\n  b\n');

      // A plain exit code is not pointed out, the batch printed its output
      jest.mocked(process.stdout.write).mockClear();
      batch.mockRejectedValue(new ExitCodeError(1, 'lint failed'));
      await expect(runRepoCommand(target({ batch }), context)).rejects.toThrow(
        ExitCodeError,
      );
      expect(outputOf()).not.toContain('lint failed');
      expect(outputOf()).toContain('2 package(s) failed:\n  a\n  b');
    });

    it('fails the run when the batch reports unknown or duplicate directories', async () => {
      const thrown = new Array<unknown>();
      batch.mockImplementation(async ({ report }: any) => {
        try {
          report({ dir: `${rel('b')}/`, status: 'pass' });
        } catch (error) {
          // Swallowed by the batch, the run still fails
          thrown.push(error);
        }
      });

      await expect(runRepoCommand(target({ batch }), context)).rejects.toThrow(
        ExitCodeError,
      );
      expect(thrown).toEqual([
        expect.objectContaining({
          message: expect.stringContaining(
            'reported a directory that it was not given',
          ),
        }),
      ]);
      expect(outputOf()).toContain(
        'reported a directory that it was not given',
      );
      expect(outputOf()).toContain('2 package(s) failed:\n  a\n  b');
      expect(runMock).not.toHaveBeenCalled();

      jest.mocked(process.stdout.write).mockClear();
      batch.mockImplementation(async ({ report }: any) => {
        report({ dir: rel('a'), status: 'pass' });
        report({ dir: rel('a'), status: 'fail' });
      });
      await expect(runRepoCommand(target({ batch }), context)).rejects.toThrow(
        ExitCodeError,
      );
      expect(outputOf()).toContain('reported more than one result for');
      expect(outputOf()).toContain('PASS a (1/2)');
      expect(outputOf()).toContain('1 package(s) failed:\n  b\n');
    });

    it('labels batched packages as interrupted on Ctrl-C and ignores later results', async () => {
      const exit = jest.fn();
      batch.mockImplementation(async ({ report }: any) => {
        process.emit('SIGINT');
        report({ dir: rel('a'), status: 'pass' });
        // Like a real batch whose child the abort signal kills
        throw new ExitCodeError(130, 'lint interrupted');
      });

      await runRepoCommand(target({ batch }), context, new RunInterrupt(exit));

      expect(exit).toHaveBeenCalledWith(130);
      const output = outputOf();
      expect(output).toContain('INTERRUPTED a');
      expect(output).toContain('INTERRUPTED b');
      expect(output).not.toContain('PASS a');
      // The reporter began before the batch, so the counters are sane
      expect(output).not.toContain('(1/0)');
      expect(output).not.toContain('package(s) failed');
    });

    it('skips cached packages, batches the rest and caches passes only', async () => {
      const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'run-cache-'));
      try {
        jest
          .spyOn(PackageGraph, 'listTargetPackages')
          .mockResolvedValue([pkg('a'), pkg('b'), pkg('c')]);
        jest.spyOn(Lockfile, 'load').mockResolvedValue({} as any);
        const hashArgs = new Array<string[]>();
        jest
          .mocked(createPackageHasher)
          .mockImplementation(() => async (item: any, args: string[]) => {
            hashArgs.push(args);
            return `hash-${item.pkg.packageJson.name}`;
          });
        // An earlier test makes cache writes fail
        jest.mocked(SuccessCache.prototype.write).mockRestore?.();
        const cache = SuccessCache.create({ name: 'run-test', basePath: dir });
        await cache.write(['hash-a']);
        batch.mockImplementation(async ({ report }: any) => {
          report({ dir: rel('b'), status: 'pass' });
          report({ dir: rel('c'), status: 'fail' });
        });

        await expect(
          runRepoCommand(target({ flags: { fix: { type: Boolean } }, batch }), {
            ...context,
            args: ['--fix', '--success-cache', '--success-cache-dir', dir],
          }),
        ).rejects.toThrow(ExitCodeError);

        expect(batch.mock.calls[0][0].dirs).toEqual([rel('b'), rel('c')]);
        // The same key as a per-package run with the forwarded flags
        expect(hashArgs).toEqual([['--fix'], ['--fix'], ['--fix']]);
        expect(outputOf()).toContain('SKIPPED a');
        expect(runMock).not.toHaveBeenCalled();
        expect(await cache.read()).toEqual(new Set(['hash-a', 'hash-b']));
      } finally {
        await fs.remove(dir);
      }
    });

    it('names the fallback reason under --verbose', async () => {
      jest.mocked(process.stdout.write).mockClear();

      // A variant declaring env falls back per package
      await runRepoCommand(target({ env: ['NODE_OPTIONS'], batch }), {
        ...context,
        args: ['--verbose'],
      });
      expect(batch).not.toHaveBeenCalled();
      expect(process.stdout.write).toHaveBeenCalledWith(
        expect.stringContaining('Falling back to per-package dispatch'),
      );
      expect(process.stdout.write).toHaveBeenCalledWith(
        expect.stringContaining('declares environment variables'),
      );

      // The same for per-package arguments, which a batch cannot honour
      jest.mocked(process.stdout.write).mockClear();
      await runRepoCommand(target({ packageArgs: ['--extra'], batch }), {
        ...context,
        args: ['--verbose'],
      });
      expect(batch).not.toHaveBeenCalled();
      expect(process.stdout.write).toHaveBeenCalledWith(
        expect.stringContaining('declares package arguments'),
      );
    });

    it('falls back to per-package dispatch for a mixed selection', async () => {
      const batchOptions = { batch };
      const mixed: RunRepoOptions = {
        name: 'test',
        description: 'd',
        packageCommand: ['package', 'test'],
        flags: {},
        variants: [{ moduleName: '@a/one', options: batchOptions }],
        commandVariants: [
          {
            moduleName: '@a/toggled',
            if: ({ packageJson }) => packageJson.name === 'a',
            options: batchOptions,
          },
          // The fallback has no batch implementation, so package b is not
          // uniform with package a and everything runs per package
          { moduleName: '@a/one', options: { packageArgs: ['--no-watch'] } },
        ],
      };

      await runRepoCommand(mixed, context);

      expect(batch).not.toHaveBeenCalled();
      expect(runMock).toHaveBeenCalledTimes(2);
    });

    it('falls back to per-package dispatch when the variant declares env', async () => {
      await runRepoCommand(target({ batch, env: ['NODE_OPTIONS'] }), context);

      expect(batch).not.toHaveBeenCalled();
      expect(runMock).toHaveBeenCalledTimes(2);
    });

    it('passes script arguments to the batch, and runs a declined package per package', async () => {
      jest.spyOn(PackageGraph, 'listTargetPackages').mockResolvedValue([
        pkg('a'),
        {
          ...pkg('b'),
          packageJson: {
            ...pkg('b').packageJson,
            scripts: { test: 'backstage-cli package test --extra' },
          },
        },
      ]);
      // Like a batch that does not support --extra
      batch.mockImplementation(async ({ dirs, scriptArgs, report }: any) => {
        for (const dir of dirs) {
          report(
            scriptArgs[dir].length > 0
              ? { dir, status: 'decline', reason: 'unsupported' }
              : { dir, status: 'pass' },
          );
        }
      });

      await runRepoCommand(target({ batch }), context);

      expect(batch).toHaveBeenCalledWith({
        dirs: [rel('a'), rel('b')],
        scriptArgs: { [rel('a')]: [], [rel('b')]: ['--extra'] },
        flagValues: {},
        signal: expect.any(AbortSignal),
        report: expect.any(Function),
        message: expect.any(Function),
      });
      expect(runMock).toHaveBeenCalledTimes(1);
      expect(runMock.mock.calls[0][1].cwd).toBe('/repo/b');
      expect(runMock.mock.calls[0][0]).toContain('--extra');
    });

    it('runs packages whose scripts assign environment variables per package', async () => {
      jest.spyOn(PackageGraph, 'listTargetPackages').mockResolvedValue([
        pkg('a'),
        {
          ...pkg('b'),
          packageJson: {
            ...pkg('b').packageJson,
            scripts: { test: 'FOO=1 backstage-cli package test' },
          },
        },
      ]);

      await runRepoCommand(target({ batch }), context);

      expect(batch.mock.calls[0][0].dirs).toEqual([rel('a')]);
      expect(runMock).toHaveBeenCalledTimes(1);
      expect(runMock.mock.calls[0][1].cwd).toBe('/repo/b');
    });

    it('bypasses the batch in --watch mode', async () => {
      const watcher: any = new EventEmitter();
      jest.mocked(chokidar.watch).mockReturnValue(watcher);
      watcher.once('newListener', function onListener(event: string | symbol) {
        if (event === 'ready') {
          queueMicrotask(() => watcher.emit('ready'));
        } else {
          watcher.once('newListener', onListener);
        }
      });

      const promise = runRepoCommand(
        target({ batch }),
        { ...context, args: ['--watch'] },
        new RunInterrupt(jest.fn()),
      ).catch(() => {});
      await waitFor(() => expect(runMock).toHaveBeenCalledTimes(2));
      expect(batch).not.toHaveBeenCalled();
      jest.mocked(chokidar.watch).mockReset();
      // The watch session never resolves; the pending run is abandoned the
      // same way as in the watch tests below
      void promise;
    });
  });

  describe('--watch', () => {
    async function waitFor(check: () => void) {
      const deadline = Date.now() + 3000;
      for (;;) {
        try {
          return check();
        } catch (error) {
          if (Date.now() > deadline) {
            throw error;
          }
          await new Promise(resolve => setTimeout(resolve, 20));
        }
      }
    }

    // The command sets up its listener after some async work
    function emitReadyWhenListened(watcher: EventEmitter) {
      watcher.once('newListener', function onListener(event) {
        if (event === 'ready') {
          queueMicrotask(() => watcher.emit('ready'));
        } else {
          watcher.once('newListener', onListener);
        }
      });
    }

    function startWatch(args: string[] = [], runOptions = options) {
      const watcher: any = new EventEmitter();
      jest.mocked(chokidar.watch).mockReturnValue(watcher);
      emitReadyWhenListened(watcher);
      runMock.mockImplementation(() => ({ waitForExit: async () => {} }));
      // Never resolves in watch mode
      void runRepoCommand(
        runOptions,
        { ...context, args: ['--watch', ...args] },
        new RunInterrupt(jest.fn()),
      ).catch(() => {});
      return watcher;
    }

    afterEach(() => {
      jest.mocked(chokidar.watch).mockReset();
    });

    it('batches changed paths and refreshes workspace membership and scripts', async () => {
      const git = jest.mocked(childProcess.spawnSync);
      git.mockClear();
      const watcher = startWatch();
      await waitFor(() => expect(runMock).toHaveBeenCalledTimes(2));
      expect(jest.mocked(chokidar.watch).mock.calls[0][0]).toContain(
        targetPaths.resolveRoot(),
      );
      jest.mocked(PackageGraph.listTargetPackages).mockResolvedValue([
        {
          ...pkg('a'),
          packageJson: {
            ...pkg('a').packageJson,
            scripts: { test: 'backstage-cli package test --new' },
          },
        },
        pkg('c'),
      ]);
      watcher.emit('all', 'change', `${pkg('a').dir}${path.sep}package.json`);
      watcher.emit('all', 'add', `${pkg('c').dir}${path.sep}package.json`);
      watcher.emit('all', 'unlink', `${pkg('b').dir}${path.sep}package.json`);
      await waitFor(() => expect(runMock).toHaveBeenCalledTimes(4));
      expect(git).toHaveBeenCalledTimes(1);
      expect(git.mock.calls[0][1]).toEqual(['check-ignore', '-z', '--stdin']);
      const runs = runMock.mock.calls.slice(2);
      expect(runs.map(call => call[1].cwd).sort()).toEqual([
        '/repo/a',
        '/repo/c',
      ]);
      expect(runs.find(call => call[1].cwd === '/repo/a')![0]).toContain(
        '--new',
      );
    });

    it('rechecks ignored paths after ignore rules change', async () => {
      const git = jest.mocked(childProcess.spawnSync);
      git.mockClear();
      const fileA = `${pkg('a').dir}${path.sep}source.ts`;
      const fileB = `${pkg('b').dir}${path.sep}source.ts`;
      git.mockReturnValueOnce({ status: 0, stdout: `${fileA}\0` } as any);
      const watcher = startWatch();
      await waitFor(() => expect(runMock).toHaveBeenCalledTimes(2));
      watcher.emit('all', 'change', fileA);
      watcher.emit('all', 'change', fileB);
      await waitFor(() => expect(runMock).toHaveBeenCalledTimes(3));
      expect(runMock.mock.calls[2][1].cwd).toBe('/repo/b');
      watcher.emit('all', 'change', `${pkg('a').dir}${path.sep}.gitignore`);
      watcher.emit('all', 'change', fileA);
      await waitFor(() => expect(runMock).toHaveBeenCalledTimes(4));
      expect(runMock.mock.calls[3][1].cwd).toBe('/repo/a');
      expect(git).toHaveBeenCalledTimes(2);
    });

    it('watches declared shared files and excludes the success cache', async () => {
      const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'run-watch-'));
      try {
        jest.spyOn(Lockfile, 'load').mockResolvedValue({} as any);
        jest.mocked(createPackageHasher).mockClear();
        jest
          .mocked(createPackageHasher)
          .mockImplementation(() => async item => item.pkg.packageJson.name);
        const watcher = startWatch(
          ['--success-cache', '--success-cache-dir', dir],
          target({ sharedFiles: ['scripts/jest-setup.js'] }),
        );
        await waitFor(() => expect(runMock).toHaveBeenCalledTimes(2));
        const [paths, settings] = jest.mocked(chokidar.watch).mock.calls[0];
        expect(paths).toContain(
          targetPaths.resolveRoot('scripts/jest-setup.js'),
        );
        expect(
          (settings!.ignored as (file: string) => boolean)(
            path.join(dir, 'run-test', 'marker'),
          ),
        ).toBe(true);
        watcher.emit(
          'all',
          'change',
          targetPaths.resolveRoot('scripts/jest-setup.js'),
        );
        await waitFor(() =>
          expect(createPackageHasher).toHaveBeenCalledTimes(2),
        );
      } finally {
        await fs.remove(dir);
      }
    });

    it('exits with failure if interrupted while another package is running', async () => {
      const watcher: any = new EventEmitter();
      jest.mocked(chokidar.watch).mockReturnValue(watcher);
      emitReadyWhenListened(watcher);
      const exit = jest.fn();
      let release!: () => void;
      const blocked = new Promise<void>(resolve => {
        release = resolve;
      });
      runMock.mockImplementation((_args, opts) => ({
        kill: release,
        waitForExit: async () => {
          if (opts.cwd === '/repo/a') throw new ExitCodeError(1, 'test');
          await blocked;
        },
      }));
      void runRepoCommand(
        options,
        { ...context, args: ['--watch', '--concurrency', '2'] },
        new RunInterrupt(exit),
      ).catch(() => {});
      await waitFor(() =>
        expect(process.stdout.write).toHaveBeenCalledWith(
          expect.stringContaining('FAIL a'),
        ),
      );
      process.emit('SIGINT');
      expect(exit).toHaveBeenCalledWith(1);
    });

    it('exits with failure after a package fails during watch', async () => {
      const watcher: any = new EventEmitter();
      jest.mocked(chokidar.watch).mockReturnValue(watcher);
      emitReadyWhenListened(watcher);
      const exit = jest.fn();
      runMock.mockImplementation(() => ({
        waitForExit: async () => {
          throw new ExitCodeError(1, 'test');
        },
      }));
      void runRepoCommand(
        options,
        { ...context, args: ['--watch'] },
        new RunInterrupt(exit),
      ).catch(() => {});
      await waitFor(() =>
        expect(process.stdout.write).toHaveBeenCalledWith(
          expect.stringContaining('2 package(s) failed'),
        ),
      );
      process.emit('SIGINT');
      expect(exit).toHaveBeenCalledWith(1);
    });

    it('re-runs every package when only a shared file changes', async () => {
      const watcher = startWatch();
      await waitFor(() => expect(runMock).toHaveBeenCalledTimes(2));

      watcher.emit('all', 'change', targetPaths.resolveRoot('package.json'));
      await waitFor(() => expect(runMock).toHaveBeenCalledTimes(4));
    });

    it('re-runs after a shared file changes during the initial run', async () => {
      let finishInitial!: () => void;
      const gate = new Promise<void>(resolve => {
        finishInitial = resolve;
      });
      const watcher: any = new EventEmitter();
      jest.mocked(chokidar.watch).mockReturnValue(watcher);
      emitReadyWhenListened(watcher);
      runMock.mockImplementation(() => ({ waitForExit: () => gate }));
      void runRepoCommand(
        options,
        { ...context, args: ['--watch'] },
        new RunInterrupt(jest.fn()),
      ).catch(() => {});
      await waitFor(() => expect(runMock).toHaveBeenCalledTimes(2));

      watcher.emit('all', 'change', targetPaths.resolveRoot('yarn.lock'));
      runMock.mockImplementation(() => ({ waitForExit: async () => {} }));
      finishInitial();
      await waitFor(() => expect(runMock).toHaveBeenCalledTimes(4));
    });

    it('hashes with the refreshed graph on each watch run', async () => {
      const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'run-watch-'));
      try {
        jest.spyOn(Lockfile, 'load').mockResolvedValue({} as any);
        const graphs: unknown[] = [];
        jest.mocked(createPackageHasher).mockImplementation((opts: any) => {
          graphs.push(opts.graph);
          return async (item: any) =>
            `${item.pkg.packageJson.name}-${graphs.length}`;
        });
        const watcher = startWatch([
          '--success-cache',
          '--success-cache-dir',
          dir,
        ]);
        await waitFor(() => expect(graphs).toHaveLength(1));

        watcher.emit('all', 'change', targetPaths.resolveRoot('package.json'));
        await waitFor(() => expect(graphs).toHaveLength(2));
        expect(graphs[1]).not.toBe(graphs[0]);
      } finally {
        await fs.remove(dir);
      }
    });
  });
});
