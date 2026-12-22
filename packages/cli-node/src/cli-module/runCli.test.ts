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

import { createMockDirectory } from '@backstage/backend-test-utils';
import { stripVTControlCharacters } from 'node:util';
import { createCliModule } from './createCliModule';
import type { CliRepoRunOptions } from './types';
import { runCli } from './runCli';

const originalArgv = process.argv;
const originalUnhandledRejectionListeners = new Set(
  process.listeners('unhandledRejection'),
);

describe('runCli', () => {
  beforeEach(() => {
    jest.spyOn(process, 'exit').mockImplementation((() => undefined) as never);
  });

  afterEach(() => {
    process.argv = originalArgv;
    for (const listener of process.listeners('unhandledRejection')) {
      if (!originalUnhandledRejectionListeners.has(listener)) {
        process.removeListener('unhandledRejection', listener);
      }
    }
    jest.restoreAllMocks();
  });

  it('continues batching help pages after a command exits', async () => {
    const argv = ['node', 'cli', '--help'];
    process.argv = argv;
    const write = process.stdout.write;
    const messages: unknown[] = [];
    const send = process.send;
    process.send = (message, callback) => {
      messages.push(message);
      if (typeof callback === 'function') callback(null);
      return true;
    };
    jest.spyOn(console, 'log').mockImplementation(() => {});

    const commands = createCliModule({
      packageJson: { name: '@example/commands' },
      init: async reg => {
        reg.addCommand({
          path: ['repo', 'check'],
          description: 'Check the repo',
          execute: async ({ args }) => {
            expect(args).toEqual(['--help']);
            expect(process.argv.slice(2)).toEqual(['repo', 'check', '--help']);
            process.stdout.write('Check ');
            process.stdout.write(Buffer.from('✓'));
            process.exit(0);
          },
        });
        reg.addCommand({
          path: ['repo', 'test'],
          description: 'Test the repo',
          execute: async () => {
            process.stdout.write('Test');
          },
        });
      },
    });
    process.env.BACKSTAGE_CLI_HELP_IPC = '1';
    try {
      await runCli({ modules: [commands], name: 'example-cli' });
    } finally {
      process.send = send;
      delete process.env.BACKSTAGE_CLI_HELP_IPC;
    }
    expect(process.argv).toBe(argv);
    expect(process.stdout.write).toBe(write);
    const header = { type: 'backstage.cli.help', version: 1 };
    expect(messages).toEqual([
      { ...header, kind: 'page', path: [], help: expect.any(String) },
      { ...header, kind: 'page', path: ['repo'], help: expect.any(String) },
      { ...header, kind: 'page', path: ['repo', 'check'], help: 'Check ✓' },
      { ...header, kind: 'page', path: ['repo', 'test'], help: 'Test' },
      { ...header, kind: 'done' },
    ]);
  });

  it('runs commands from a collection of modules', async () => {
    expect.assertions(4);
    process.argv = ['node', 'cli', 'repo', 'test', 'src', '--verbose'];

    const buildModule = createCliModule({
      packageJson: { name: '@example/build' },
      init: async reg => {
        reg.addCommand({
          path: ['repo', 'build'],
          description: 'Build the repository',
          execute: async () => {},
        });
      },
    });
    const testModule = createCliModule({
      packageJson: { name: '@example/test' },
      init: async reg => {
        reg.addCommand({
          path: ['repo', 'test'],
          description: 'Test the repository',
          execute: async context => {
            expect(context.args).toEqual(['src', '--verbose']);
            expect(context.info).toEqual({
              name: 'repo test',
              usage: 'example-cli repo test',
            });
          },
        });
      },
    });

    await runCli({
      modules: [buildModule, testModule],
      name: 'example-cli',
      version: '1.2.3',
    });

    expect(process.exit).toHaveBeenCalledWith(0);
    expect(process.exit).toHaveBeenCalledTimes(1);
  });

  it('preserves the exit code set by a command', async () => {
    process.argv = ['node', 'cli', 'validate'];
    const originalExitCode = process.exitCode;

    const validateModule = createCliModule({
      packageJson: { name: '@example/validate' },
      init: async reg => {
        reg.addCommand({
          path: ['validate'],
          description: 'Validate something',
          execute: async () => {
            process.exitCode = 1;
          },
        });
      },
    });

    try {
      await runCli({ modules: [validateModule], name: 'example-cli' });
    } finally {
      process.exitCode = originalExitCode;
    }

    expect(process.exit).toHaveBeenCalledWith(1);
    expect(process.exit).toHaveBeenCalledTimes(1);
  });

  it('waits for stdout and stderr to flush before exiting', async () => {
    process.argv = ['node', 'cli', 'print'];

    const pendingFlushes: Array<() => void> = [];
    let onAllFlushesPending: () => void = () => {};
    const allFlushesPending = new Promise<void>(resolve => {
      onAllFlushesPending = resolve;
    });
    const holdWrite = (_chunk: unknown, callback?: unknown) => {
      if (typeof callback === 'function') {
        pendingFlushes.push(callback as () => void);
        if (pendingFlushes.length === 2) {
          onAllFlushesPending();
        }
      }
      return true;
    };
    jest.spyOn(process.stdout, 'write').mockImplementation(holdWrite as never);
    jest.spyOn(process.stderr, 'write').mockImplementation(holdWrite as never);

    const printModule = createCliModule({
      packageJson: { name: '@example/print' },
      init: async reg => {
        reg.addCommand({
          path: ['print'],
          description: 'Print a lot of output',
          execute: async () => {
            process.stdout.write('output');
          },
        });
      },
    });

    const done = runCli({ modules: [printModule], name: 'example-cli' });

    await allFlushesPending;
    expect(process.exit).not.toHaveBeenCalled();

    pendingFlushes.forEach(flush => flush());
    await done;

    expect(process.exit).toHaveBeenCalledWith(0);
  });

  it('forwards help flags to leaf commands', async () => {
    expect.assertions(2);
    process.argv = ['node', 'cli', 'test', '--help'];

    const testModule = createCliModule({
      packageJson: { name: '@example/test' },
      init: async reg => {
        reg.addCommand({
          path: ['test'],
          description: 'Test the repository',
          execute: async ({ args }) => {
            expect(args).toEqual(['--help']);
          },
        });
      },
    });

    await runCli({
      modules: [testModule],
      name: 'example-cli',
    });

    expect(process.exit).toHaveBeenCalledWith(0);
  });

  it('renders help for nested command groups', async () => {
    process.argv = ['node', 'cli', 'help', 'repo'];
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});

    const testModule = createCliModule({
      packageJson: { name: '@example/test' },
      init: async reg => {
        reg.addCommand({
          path: ['repo', 'test'],
          description: 'Test the repository',
          execute: async () => {},
        });
        reg.addCommand({
          path: ['repo', 'secret'],
          description: 'Hidden command',
          experimental: true,
          execute: async () => {},
        });
      },
    });

    await runCli({
      modules: [testModule],
      name: 'example-cli',
    });

    const helpOutput = logSpy.mock.calls.flat().join('\n');
    expect(helpOutput).toContain('example-cli repo');
    expect(helpOutput).toContain('test');
    expect(helpOutput).not.toContain('secret');
    expect(process.exit).toHaveBeenCalledWith(0);
    logSpy.mockRestore();
  });

  it.each([
    { commandPath: [] },
    { commandPath: ['repo'] },
    { commandPath: ['repo', 'example'] },
  ])(
    'renders current-level help without a subcommand for %j',
    async ({ commandPath }) => {
      const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
      const execute = jest.fn(async () => {});
      const loader = jest.fn(async () => ({ default: execute }));
      const testModule = createCliModule({
        packageJson: { name: '@example/test' },
        init: async reg => {
          reg.addCommand({
            path: ['repo', 'example', 'list'],
            description: 'List examples',
            execute: { loader },
          });
        },
      });
      const options = { modules: [testModule], name: 'example-cli' };

      process.argv = ['node', 'cli', ...commandPath];
      await runCli(options);
      const output = stripVTControlCharacters(
        logSpy.mock.calls.flat().join('\n'),
      );
      expect(output).toContain(['example-cli', ...commandPath].join(' '));
      expect(output).toContain(['repo', 'example', 'list'][commandPath.length]);
      expect(output).toContain(
        ['example list', 'list', 'List examples'][commandPath.length],
      );
      expect(output).not.toContain('Invalid command');
      expect(process.exit).not.toHaveBeenCalled();

      logSpy.mockClear();
      process.argv = ['node', 'cli', ...commandPath, '--help'];
      await runCli(options);
      expect(
        stripVTControlCharacters(logSpy.mock.calls.flat().join('\n')),
      ).toBe(output);
      expect(process.exit).toHaveBeenCalledWith(0);
      expect(loader).not.toHaveBeenCalled();
      expect(execute).not.toHaveBeenCalled();
    },
  );

  it('separates and sorts groups and commands with visible child previews', async () => {
    process.argv = ['node', 'cli'];
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    const testModule = createCliModule({
      packageJson: { name: '@example/test' },
      init: async reg => {
        for (const path of [
          ['zulu'],
          ['repo', 'test'],
          ['repo', 'start'],
          ['repo', 'lint'],
          ['repo', 'fix'],
          ['repo', 'clean'],
          ['repo', 'build'],
          ['package', 'example', 'list'],
          ['alpha'],
        ]) {
          reg.addCommand({
            path,
            description: `Run ${path.join(' ')}`,
            execute: async () => {},
          });
        }
        for (const path of [
          ['repo', 'hidden'],
          ['hidden', 'test'],
        ]) {
          reg.addCommand({
            path,
            description: 'Hidden command',
            experimental: true,
            execute: async () => {},
          });
        }
      },
    });
    await runCli({ modules: [testModule], name: 'example-cli' });
    const output = stripVTControlCharacters(
      logSpy.mock.calls.flat().join('\n'),
    );
    const groups = output.split(/groups:/i)[1].split(/commands:/i)[0];
    const commands = output.split(/commands:/i)[1].split(/flags:/i)[0];
    expect(
      groups
        .trim()
        .split('\n')
        .map(line => line.trim().replace(/\s+/g, ' ')),
    ).toEqual([
      'package example list',
      'repo build, clean, fix, lint, start, test',
    ]);
    expect(
      commands
        .trim()
        .split('\n')
        .map(line => line.trim().replace(/\s+/g, ' ')),
    ).toEqual([
      'alpha Run alpha',
      'help Display help for command',
      'zulu Run zulu',
    ]);
    expect(output).not.toContain('hidden');
  });

  it('fits previews to terminal width and expands groups breadth-first', async () => {
    const columnsDescriptor = Object.getOwnPropertyDescriptor(
      process.stdout,
      'columns',
    );
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    const loader = jest.fn();
    const testModule = createCliModule({
      packageJson: { name: '@example/test' },
      init: async reg => {
        for (const path of [
          ['repo', 'a', 'x', 'one'],
          ['repo', 'a', 'x', 'two'],
          ['repo', 'b', 'one'],
          ['repo', 'b', 'two'],
          ['repo', 'z'],
        ]) {
          reg.addCommand({
            path,
            description: 'Example command',
            execute: { loader },
          });
        }
      },
    });
    try {
      for (const [width, expected] of [
        [1, '…'],
        [8, 'a/, …'],
        [9, 'a/, b/, z'],
        [11, 'a x/, b/, z'],
        [24, 'a x/, b one, b two, z'],
        [33, 'a x one, a x two, b one, b two, z'],
        [undefined, 'a x one, a x two, b one, b two, z'],
      ] as const) {
        Object.defineProperty(process.stdout, 'columns', {
          configurable: true,
          value: width === undefined ? undefined : width + 14,
        });
        process.argv = ['node', 'cli'];
        logSpy.mockClear();
        await runCli({ modules: [testModule], name: 'example-cli' });
        const output = stripVTControlCharacters(
          logSpy.mock.calls.flat().join('\n'),
        );
        expect(
          output
            .split(/groups:/i)[1]
            .split(/commands:/i)[0]
            .trim(),
        ).toBe(`repo        ${expected}`);
      }
      expect(loader).not.toHaveBeenCalled();
    } finally {
      if (columnsDescriptor) {
        Object.defineProperty(process.stdout, 'columns', columnsDescriptor);
      } else {
        Reflect.deleteProperty(process.stdout, 'columns');
      }
    }
  });

  it('supports the short version flag', async () => {
    process.argv = ['node', 'cli', '-V'];
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});

    await runCli({
      modules: [],
      name: 'example-cli',
      version: '1.2.3',
    });

    expect(logSpy).toHaveBeenCalledWith('1.2.3');
    expect(process.exit).toHaveBeenCalledWith(0);
    logSpy.mockRestore();
  });

  it('supports the short version flag after a nested leaf command', async () => {
    process.argv = ['node', 'cli', 'repo', 'test', '-V'];
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});

    const testModule = createCliModule({
      packageJson: { name: '@example/test' },
      init: async reg => {
        reg.addCommand({
          path: ['repo', 'test'],
          description: 'Test the repository',
          execute: async () => {
            throw new Error('Command should not be executed');
          },
        });
      },
    });

    await runCli({
      modules: [testModule],
      name: 'example-cli',
      version: '1.2.3',
    });

    expect(logSpy).toHaveBeenCalledWith('1.2.3');
    expect(process.exit).toHaveBeenCalledWith(0);
    logSpy.mockRestore();
  });

  it('allows modules to define the help command', async () => {
    expect.assertions(2);
    process.argv = ['node', 'cli', 'help'];

    const testModule = createCliModule({
      packageJson: { name: '@example/test' },
      init: async reg => {
        reg.addCommand({
          path: ['help'],
          description: 'Custom help command',
          execute: async ({ args }) => {
            expect(args).toEqual([]);
          },
        });
      },
    });

    await runCli({
      modules: [testModule],
      name: 'example-cli',
    });

    expect(process.exit).toHaveBeenCalledWith(0);
  });

  it('reports invalid nested commands', async () => {
    process.argv = ['node', 'cli', 'repo', 'missing'];
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});

    const testModule = createCliModule({
      packageJson: { name: '@example/test' },
      init: async reg => {
        reg.addCommand({
          path: ['repo', 'test'],
          description: 'Test the repository',
          execute: async () => {},
        });
      },
    });

    await runCli({
      modules: [testModule],
      name: 'example-cli',
    });

    expect(logSpy.mock.calls.flat().join('\n')).toContain(
      'Invalid command: repo missing',
    );
    expect(process.exit).toHaveBeenCalledWith(1);
    logSpy.mockRestore();
  });

  it('reports conflicts between modules', async () => {
    const firstModule = createCliModule({
      packageJson: { name: '@example/first' },
      init: async reg => {
        reg.addCommand({
          path: ['repo', 'test'],
          description: 'First test command',
          execute: async () => {},
        });
      },
    });
    const secondModule = createCliModule({
      packageJson: { name: '@example/second' },
      init: async reg => {
        reg.addCommand({
          path: ['repo', 'test'],
          description: 'Second test command',
          execute: async () => {},
        });
      },
    });

    await expect(
      runCli({
        modules: [firstModule, secondModule],
        name: 'example-cli',
      }),
    ).rejects.toThrow(
      'Command "repo test" from "@example/second" conflicts with an existing command from "@example/first"',
    );
  });

  it('reports conflicts between parent and nested commands', async () => {
    const nestedModule = createCliModule({
      packageJson: { name: '@example/nested' },
      init: async reg => {
        reg.addCommand({
          path: ['repo', 'test'],
          description: 'Nested command',
          execute: async () => {},
        });
      },
    });
    const parentModule = createCliModule({
      packageJson: { name: '@example/parent' },
      init: async reg => {
        reg.addCommand({
          path: ['repo'],
          description: 'Parent command',
          execute: async () => {},
        });
      },
    });

    await expect(
      runCli({
        modules: [nestedModule, parentModule],
        name: 'example-cli',
      }),
    ).rejects.toThrow(
      'Command "repo" from "@example/parent" conflicts with an existing command from "@example/nested"',
    );

    await expect(
      runCli({
        modules: [parentModule, nestedModule],
        name: 'example-cli',
      }),
    ).rejects.toThrow(
      'Command "repo test" from "@example/nested" conflicts with an existing command from "@example/parent"',
    );
  });

  it('selects toggleable package commands based on the current package', async () => {
    const mockDir = createMockDirectory();
    mockDir.setContent({
      vitest: {
        'package.json': JSON.stringify({ name: 'vitest-pkg', version: '0' }),
        src: {},
      },
      plain: {
        'package.json': JSON.stringify({ name: 'plain-pkg', version: '0' }),
      },
    });
    const calls: string[] = [];
    const usesVitest = ({ packageJson }: { packageJson: { name: string } }) =>
      packageJson.name.startsWith('vitest');
    const modules = [
      createCliModule({
        packageJson: { name: '@example/jest' },
        init: async reg => {
          reg.addCommand({
            path: ['package', 'test'],
            description: 'Test with Jest',
            execute: async ({ args }) => {
              calls.push(`jest ${args.join(' ')}`);
            },
          });
        },
      }),
      createCliModule({
        packageJson: { name: '@example/vitest' },
        init: async reg => {
          reg.addPackageCommand({
            path: ['test'],
            description: 'Test with Vitest',
            if: usesVitest,
            execute: async ({ args }) => {
              calls.push(`vitest ${args.join(' ')}`);
            },
          });
        },
      }),
    ];
    const cwdSpy = jest.spyOn(process, 'cwd');
    process.argv = ['node', 'cli', 'package', 'test', '--watch'];

    cwdSpy.mockReturnValue(mockDir.resolve('vitest/src'));
    await runCli({ modules, name: 'example-cli' });
    cwdSpy.mockReturnValue(mockDir.resolve('plain'));
    await runCli({ modules, name: 'example-cli' });

    expect(calls).toEqual(['vitest --watch', 'jest --watch']);
    expect(process.exit).toHaveBeenCalledTimes(2);
    expect(process.exit).toHaveBeenNthCalledWith(1, 0);
    expect(process.exit).toHaveBeenNthCalledWith(2, 0);

    // Help shows the description of the first registered variant
    process.argv = ['node', 'cli', 'package'];
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    await runCli({ modules, name: 'example-cli' });
    const helpOutput = stripVTControlCharacters(
      logSpy.mock.calls.flat().join('\n'),
    );
    expect(helpOutput).toContain('Test with Jest');
    expect(helpOutput).not.toContain('Test with Vitest');
  });

  it('describes a toggleable command by its fallback variant in group help', async () => {
    const modules = [
      createCliModule({
        packageJson: { name: '@example/vitest' },
        init: async reg => {
          reg.addPackageCommand({
            path: ['test'],
            description: 'Test with Vitest',
            if: () => true,
            execute: async () => {},
          });
        },
      }),
      createCliModule({
        packageJson: { name: '@example/jest' },
        init: async reg => {
          reg.addCommand({
            path: ['package', 'test'],
            description: 'Test with Jest',
            execute: async () => {},
          });
        },
      }),
    ];
    process.argv = ['node', 'cli', 'package'];
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});

    await runCli({ modules, name: 'example-cli' });

    const helpOutput = stripVTControlCharacters(
      logSpy.mock.calls.flat().join('\n'),
    );
    expect(helpOutput).toContain('Test with Jest');
    expect(helpOutput).not.toContain('Test with Vitest');
  });

  it('exits with an error when no toggleable variant is enabled', async () => {
    const mockDir = createMockDirectory();
    mockDir.setContent({
      'package.json': JSON.stringify({ name: 'some-pkg', version: '0' }),
    });
    jest.spyOn(process, 'cwd').mockReturnValue(mockDir.path);
    const stderrSpy = jest
      .spyOn(process.stderr, 'write')
      .mockImplementation(() => true);
    const execute = jest.fn(async () => {});
    process.argv = ['node', 'cli', 'package', 'test'];

    await runCli({
      modules: [
        createCliModule({
          packageJson: { name: '@example/vitest' },
          init: async reg => {
            reg.addPackageCommand({
              path: ['test'],
              description: 'Test with Vitest',
              if: () => false,
              execute,
            });
          },
        }),
      ],
      name: 'example-cli',
    });

    expect(execute).not.toHaveBeenCalled();
    expect(process.exit).toHaveBeenCalledWith(127);
    expect(stderrSpy.mock.calls.flat().join('')).toContain(
      'Command "package test" is not enabled for package "some-pkg". Candidate modules: "@example/vitest"',
    );
  });

  it('registers the unhandled rejection handler once', async () => {
    process.argv = ['node', 'cli'];

    await runCli({
      modules: [],
      name: 'example-cli',
    });
    const listenerCount = process.listenerCount('unhandledRejection');

    await runCli({
      modules: [],
      name: 'example-cli',
    });

    expect(process.listenerCount('unhandledRejection')).toBe(listenerCount);
  });

  it('registers repo run only when a module provides run targets', async () => {
    const module = (
      name: string,
      repoRun: CliRepoRunOptions = {},
      path = 'test',
    ) =>
      createCliModule({
        packageJson: { name },
        init: async reg =>
          reg.addPackageCommand({
            path: [path],
            description: 'Run tests',
            execute: async () => {},
            // Only one registration of a command may omit `if`
            if: name === '@example/two' ? () => true : undefined,
            repoRun,
          }),
      });
    const writes = new Array<string>();
    jest.spyOn(process.stdout, 'write').mockImplementation(((
      chunk: unknown,
      cb?: () => void,
    ) => {
      writes.push(String(chunk));
      cb?.();
      return true;
    }) as never);
    jest.spyOn(console, 'log').mockImplementation(() => {});

    process.argv = ['node', 'cli', 'repo', 'run', '--help'];
    await runCli({
      modules: [module('@example/one'), module('@example/two', {}, 'lint')],
      name: 'example-cli',
    });
    expect(writes.join('')).toContain('test  Run tests');

    // Registrations of the same command merge into one target
    writes.length = 0;
    await runCli({
      modules: [
        module('@example/one', { packageArgs: ['--x'] }),
        module('@example/two', { packageArgs: ['--y'], workerFlags: ['-i'] }),
      ],
      name: 'example-cli',
    });
    expect(writes.join('').match(/test {2}Run tests/g)).toHaveLength(1);

    await expect(
      runCli({
        modules: [
          module('@example/one', { flags: { mode: { type: String } } }),
          module('@example/two', { flags: { mode: { type: Number } } }),
        ],
        name: 'example-cli',
      }),
    ).rejects.toThrow(
      'Run target "test" declares the flag "mode" with different types in "@example/one" and "@example/two"',
    );

    writes.length = 0;
    process.argv = ['node', 'cli', 'repo'];
    await runCli({
      modules: [
        createCliModule({
          packageJson: { name: '@example/none' },
          init: async reg =>
            reg.addCommand({
              path: ['repo', 'build'],
              description: 'Build',
              execute: async () => {},
            }),
        }),
      ],
      name: 'example-cli',
    });
    expect(writes.join('')).not.toContain('run');
  });

  it('attaches a directly registered run target to every command variant', async () => {
    const targetModule = createCliModule({
      packageJson: { name: '@example/lint' },
      init: async reg => {
        reg.addRunTarget({
          name: 'lint',
          description: 'Lint all packages',
          packageCommand: ['package', 'lint'],
          flags: {
            fix: { type: Boolean, description: 'Attempt to fix' },
            maxWarnings: { type: Number, description: 'Fail on warnings' },
          },
        });
      },
    });
    const commandModule = (name: string, condition?: () => boolean) =>
      createCliModule({
        packageJson: { name },
        init: async reg =>
          reg.addPackageCommand({
            path: ['lint'],
            description: 'Lint a package',
            execute: async () => {},
            ...(condition ? { if: condition } : {}),
          }),
      });

    const writes = new Array<string>();
    jest.spyOn(process.stdout, 'write').mockImplementation(((
      chunk: unknown,
      cb?: () => void,
    ) => {
      writes.push(String(chunk));
      cb?.();
      return true;
    }) as never);
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});

    // The target's flags show up even though no command registration carries
    // a target of its own, and both variants accept them
    process.argv = ['node', 'cli', 'repo', 'run', 'lint', '--help'];
    await runCli({
      modules: [
        targetModule,
        commandModule('@example/eslint'),
        commandModule('@example/oxlint', () => false),
      ],
      name: 'example-cli',
    });
    const output = stripVTControlCharacters(
      writes.join('') + logSpy.mock.calls.flat().join('\n'),
    );
    expect(output).toContain('repo run lint');
    expect(output).toContain('--fix');
    expect(output).toContain('--max-warnings');
    logSpy.mockRestore();
  });
});
