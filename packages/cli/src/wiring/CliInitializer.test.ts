/*
 * Copyright 2025 The Backstage Authors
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
import { createMockDirectory } from '@backstage/backend-test-utils';
import eslintModule from '@backstage/cli-module-eslint';
import lintModule from '@backstage/cli-module-lint';
import oxlintModule from '@backstage/cli-module-oxlint';
import { CliInitializer } from './CliInitializer';
import { createCliModule } from './factory';

const originalArgv = process.argv;
const originalUnhandledRejectionListeners = new Set(
  process.listeners('unhandledRejection'),
);

describe('createCliModule', () => {
  it('should throw if packageJson has no name', () => {
    expect(() =>
      createCliModule({
        packageJson: { name: '' },
        init: async () => {},
      }),
    ).toThrow('The packageJson provided to createCliModule must have a name');

    expect(() =>
      createCliModule({
        packageJson: {} as any,
        init: async () => {},
      }),
    ).toThrow('The packageJson provided to createCliModule must have a name');
  });
});

describe('CliInitializer', () => {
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

  it('should run commands', async () => {
    expect.assertions(2);
    process.argv = ['node', 'cli', 'test'];
    const initializer = new CliInitializer();
    initializer.add(
      createCliModule({
        packageJson: { name: '@backstage/test' },
        init: async reg =>
          reg.addCommand({
            path: ['test'],
            description: 'test',
            execute: ({ args }) => {
              expect(args).toEqual([]);
              return Promise.resolve();
            },
          }),
      }),
    );
    await initializer.run();
    expect(process.exit).toHaveBeenCalledWith(0);
  });

  it('should pass positional args to the subcommand', async () => {
    expect.assertions(2);
    process.argv = ['node', 'cli', 'test', '[positional]', '<arg>'];
    const initializer = new CliInitializer();
    initializer.add(
      createCliModule({
        packageJson: { name: '@backstage/test' },
        init: async reg =>
          reg.addCommand({
            path: ['test'],
            description: 'test',
            execute: ({ args }) => {
              expect(args).toEqual(['[positional]', '<arg>']);
              return Promise.resolve();
            },
          }),
      }),
    );
    await initializer.run();
    expect(process.exit).toHaveBeenCalledWith(0);
  });

  it('should run commands using a loader', async () => {
    expect.assertions(2);
    process.argv = ['node', 'cli', 'test', '--verbose'];
    const initializer = new CliInitializer();
    initializer.add(
      createCliModule({
        packageJson: { name: '@backstage/test' },
        init: async reg =>
          reg.addCommand({
            path: ['test'],
            description: 'test',
            execute: {
              loader: async () => ({
                default: async ({ args }) => {
                  expect(args).toEqual(['--verbose']);
                },
              }),
            },
          }),
      }),
    );
    await initializer.run();
    expect(process.exit).toHaveBeenCalledWith(0);
  });

  it('should run experimental commands but exclude them from help output', async () => {
    expect.assertions(4);
    process.argv = ['node', 'cli', 'secret'];
    const initializer = new CliInitializer();
    initializer.add(
      createCliModule({
        packageJson: { name: '@backstage/test' },
        init: async reg => {
          reg.addCommand({
            path: ['visible'],
            description: 'A visible command',
            execute: () => Promise.resolve(),
          });
          reg.addCommand({
            path: ['secret'],
            description: 'An experimental command',
            experimental: true,
            execute: ({ args }) => {
              expect(args).toEqual([]);
              return Promise.resolve();
            },
          });
        },
      }),
    );
    await initializer.run();
    expect(process.exit).toHaveBeenCalledWith(0);

    process.argv = ['node', 'cli', '--help'];
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    const initializer2 = new CliInitializer();
    initializer2.add(
      createCliModule({
        packageJson: { name: '@backstage/test' },
        init: async reg => {
          reg.addCommand({
            path: ['visible'],
            description: 'A visible command',
            execute: () => Promise.resolve(),
          });
          reg.addCommand({
            path: ['secret'],
            description: 'An experimental command',
            experimental: true,
            execute: () => Promise.resolve(),
          });
        },
      }),
    );
    await initializer2.run();
    const helpOutput = logSpy.mock.calls.flat().join('\n');
    expect(helpOutput).toContain('visible');
    expect(helpOutput).not.toContain('secret');
  });

  it('should hide tree nodes when all children are experimental', async () => {
    process.argv = ['node', 'cli', '--help'];
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    const initializer = new CliInitializer();
    initializer.add(
      createCliModule({
        packageJson: { name: '@backstage/test' },
        init: async reg => {
          reg.addCommand({
            path: ['visible'],
            description: 'A visible command',
            execute: () => Promise.resolve(),
          });
          reg.addCommand({
            path: ['group', 'alpha'],
            description: 'First experimental command',
            experimental: true,
            execute: () => Promise.resolve(),
          });
          reg.addCommand({
            path: ['group', 'beta'],
            description: 'Second experimental command',
            experimental: true,
            execute: () => Promise.resolve(),
          });
        },
      }),
    );
    await initializer.run();
    const helpOutput = logSpy.mock.calls.flat().join('\n');
    expect(helpOutput).toContain('visible');
    expect(helpOutput).not.toContain('group');
  });

  it('should show tree nodes when some children are visible', async () => {
    process.argv = ['node', 'cli', '--help'];
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    const initializer = new CliInitializer();
    initializer.add(
      createCliModule({
        packageJson: { name: '@backstage/test' },
        init: async reg => {
          reg.addCommand({
            path: ['group', 'alpha'],
            description: 'A visible nested command',
            execute: () => Promise.resolve(),
          });
          reg.addCommand({
            path: ['group', 'beta'],
            description: 'An experimental nested command',
            experimental: true,
            execute: () => Promise.resolve(),
          });
        },
      }),
    );
    await initializer.run();
    const helpOutput = logSpy.mock.calls.flat().join('\n');
    expect(helpOutput).toContain('group');
  });

  it('should pass positional args to the subcommand if nested', async () => {
    expect.assertions(2);
    process.argv = [
      'node',
      'cli',
      'test',
      'nested',
      'command',
      '[positional]',
      '<arg>',
    ];
    const initializer = new CliInitializer();
    initializer.add(
      createCliModule({
        packageJson: { name: '@backstage/test' },
        init: async reg =>
          reg.addCommand({
            path: ['test', 'nested', 'command'],
            description: 'test',
            execute: ({ args }) => {
              expect(args).toEqual(['[positional]', '<arg>']);
              return Promise.resolve();
            },
          }),
      }),
    );
    await initializer.run();
    expect(process.exit).toHaveBeenCalledWith(0);
  });

  it('should silently override array-sourced module with conflicting individual module while keeping siblings', async () => {
    expect.assertions(3);
    process.argv = ['node', 'cli', 'test'];
    const initializer = new CliInitializer();

    const individualModule = createCliModule({
      packageJson: { name: '@backstage/individual' },
      init: async reg =>
        reg.addCommand({
          path: ['test'],
          description: 'individual test',
          execute: ({ args }) => {
            expect(args).toEqual([]);
            return Promise.resolve();
          },
        }),
    });

    const conflictingArrayModule = createCliModule({
      packageJson: { name: '@backstage/array-conflict' },
      init: async reg =>
        reg.addCommand({
          path: ['test'],
          description: 'array test (should be skipped)',
          execute: () => Promise.resolve(),
        }),
    });

    const nonConflictingArrayModule = createCliModule({
      packageJson: { name: '@backstage/array-sibling' },
      init: async reg =>
        reg.addCommand({
          path: ['other'],
          description: 'other command',
          execute: () => Promise.resolve(),
        }),
    });

    initializer.add(individualModule);
    initializer.add([conflictingArrayModule, nonConflictingArrayModule]);

    await initializer.run();
    expect(process.exit).toHaveBeenCalledWith(0);

    // Verify the sibling command is available by running it
    process.argv = ['node', 'cli', 'other'];
    const initializer2 = new CliInitializer();
    initializer2.add(individualModule);
    initializer2.add([conflictingArrayModule, nonConflictingArrayModule]);
    await initializer2.run();
    expect(process.exit).toHaveBeenCalledTimes(2);
  });

  it('should keep array-sourced modules as the fallback for toggleable individual commands', async () => {
    const calls: string[] = [];
    const toggledModule = createCliModule({
      packageJson: { name: '@backstage/toggled' },
      init: async reg =>
        reg.addPackageCommand({
          path: ['test'],
          description: 'toggled test',
          if: ({ packageJson }) => packageJson.name === 'toggled-pkg',
          execute: async () => {
            calls.push('toggled');
          },
        }),
    });
    const fallbackArrayModule = createCliModule({
      packageJson: { name: '@backstage/array-fallback' },
      init: async reg =>
        reg.addCommand({
          path: ['package', 'test'],
          description: 'fallback test',
          execute: async () => {
            calls.push('fallback');
          },
        }),
    });
    const cwdSpy = jest.spyOn(process, 'cwd');
    const packageJson = (name: string) =>
      JSON.stringify({ name, version: '0' });
    const mockDir = createMockDirectory();
    mockDir.setContent({
      toggled: { 'package.json': packageJson('toggled-pkg') },
      other: { 'package.json': packageJson('other-pkg') },
    });

    process.argv = ['node', 'cli', 'package', 'test'];
    for (const dir of ['toggled', 'other']) {
      cwdSpy.mockReturnValue(mockDir.resolve(dir));
      const initializer = new CliInitializer();
      initializer.add(toggledModule);
      initializer.add([fallbackArrayModule]);
      await initializer.run();
    }

    expect(calls).toEqual(['toggled', 'fallback']);
    expect(process.exit).toHaveBeenCalledTimes(2);
    expect(process.exit).toHaveBeenNthCalledWith(1, 0);
    expect(process.exit).toHaveBeenNthCalledWith(2, 0);
  });

  it('should skip array-sourced modules that are also added individually', async () => {
    const calls: string[] = [];
    const createToggledModule = () =>
      createCliModule({
        packageJson: { name: '@backstage/toggled' },
        init: async reg =>
          reg.addPackageCommand({
            path: ['test'],
            description: 'toggled test',
            if: () => true,
            execute: async () => {
              calls.push('toggled');
            },
          }),
      });
    const cwdSpy = jest.spyOn(process, 'cwd');
    const mockDir = createMockDirectory();
    mockDir.setContent({
      'package.json': JSON.stringify({ name: 'pkg', version: '0' }),
    });
    cwdSpy.mockReturnValue(mockDir.path);

    process.argv = ['node', 'cli', 'package', 'test'];
    const initializer = new CliInitializer();
    initializer.add(createToggledModule());
    initializer.add([createToggledModule()]);
    await initializer.run();

    expect(calls).toEqual(['toggled']);
    expect(process.exit).toHaveBeenCalledWith(0);
  });

  it('should let an installed module win regardless of add order', async () => {
    const calls: string[] = [];
    const createModule = (name: string) =>
      createCliModule({
        packageJson: { name },
        init: async reg =>
          reg.addCommand({
            path: ['test'],
            description: name,
            execute: async () => {
              calls.push(name);
            },
          }),
      });

    process.argv = ['node', 'cli', 'test'];
    const initializer = new CliInitializer();
    initializer.add([createModule('@backstage/default')]);
    initializer.add(createModule('@backstage/installed'));
    await initializer.run();

    expect(calls).toEqual(['@backstage/installed']);
    expect(process.exit).toHaveBeenCalledWith(0);
  });

  it('should keep the non-overlapping commands of an array-sourced module', async () => {
    const calls: string[] = [];
    const individualModule = createCliModule({
      packageJson: { name: '@backstage/individual' },
      init: async reg => {
        reg.addCommand({
          path: ['repo', 'lint'],
          description: 'individual repo lint',
          execute: async () => {
            calls.push('individual repo lint');
          },
        });
        reg.addPackageCommand({
          path: ['lint'],
          description: 'toggled package lint',
          if: () => false,
          execute: async () => {
            calls.push('toggled package lint');
          },
        });
      },
    });
    const defaultModule = createCliModule({
      packageJson: { name: '@backstage/default' },
      init: async reg => {
        reg.addCommand({
          path: ['repo', 'lint'],
          description: 'default repo lint',
          execute: async () => {
            calls.push('default repo lint');
          },
        });
        reg.addCommand({
          path: ['package', 'lint'],
          description: 'default package lint',
          execute: async () => {
            calls.push('default package lint');
          },
        });
      },
    });
    const cwdSpy = jest.spyOn(process, 'cwd');
    const mockDir = createMockDirectory();
    mockDir.setContent({
      pkg: { 'package.json': JSON.stringify({ name: 'pkg', version: '0' }) },
    });
    cwdSpy.mockReturnValue(mockDir.resolve('pkg'));

    for (const argv of [
      ['repo', 'lint'],
      ['package', 'lint'],
    ]) {
      process.argv = ['node', 'cli', ...argv];
      const initializer = new CliInitializer();
      initializer.add(individualModule);
      initializer.add([defaultModule]);
      await initializer.run();
    }

    expect(calls).toEqual(['individual repo lint', 'default package lint']);
  });

  it('should keep toggled array-sourced commands next to an individual fallback', async () => {
    const calls: string[] = [];
    const individualModule = createCliModule({
      packageJson: { name: '@backstage/individual' },
      init: async reg =>
        reg.addPackageCommand({
          path: ['test'],
          description: 'individual fallback',
          execute: async () => {
            calls.push('fallback');
          },
        }),
    });
    const toggledArrayModule = createCliModule({
      packageJson: { name: '@backstage/array-toggled' },
      init: async reg =>
        reg.addPackageCommand({
          path: ['test'],
          description: 'array toggled',
          if: ({ packageJson }) => packageJson.name === 'toggled-pkg',
          execute: async () => {
            calls.push('toggled');
          },
        }),
    });
    const cwdSpy = jest.spyOn(process, 'cwd');
    const mockDir = createMockDirectory();
    const packageJson = (name: string) =>
      JSON.stringify({ name, version: '0' });
    mockDir.setContent({
      toggled: { 'package.json': packageJson('toggled-pkg') },
      other: { 'package.json': packageJson('other-pkg') },
    });

    process.argv = ['node', 'cli', 'package', 'test'];
    for (const dir of ['toggled', 'other']) {
      cwdSpy.mockReturnValue(mockDir.resolve(dir));
      const initializer = new CliInitializer();
      initializer.add(individualModule);
      initializer.add([toggledArrayModule]);
      await initializer.run();
    }

    expect(calls).toEqual(['toggled', 'fallback']);
  });

  it('should let the oxlint repo lint take over only when configs exist', async () => {
    const dir = createMockDirectory();
    dir.setContent({
      'oxlint-pkg': {
        'package.json': JSON.stringify({ name: 'oxlint-pkg', version: '0' }),
        'oxlint.config.mts': 'export default {};',
      },
    });
    const { PackageGraph } = require('@backstage/cli-node');
    const listTargetPackages = jest.spyOn(PackageGraph, 'listTargetPackages');
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});

    try {
      // A workspace with an Oxlint config resolves the oxlint variant of
      // the shared `repo lint` command
      listTargetPackages.mockResolvedValue([
        { dir: dir.resolve('oxlint-pkg') } as never,
      ]);
      process.argv = ['node', 'cli', 'repo', 'lint', '--help'];
      const withConfigs = new CliInitializer();
      withConfigs.add(eslintModule);
      withConfigs.add(lintModule);
      withConfigs.add(oxlintModule);
      await withConfigs.run();

      // The flag surface identifies the variant: the oxlint one has the
      // fix flags, the ESLint one does not
      const oxlintHelp = logSpy.mock.calls.flat().join('\n');
      expect(oxlintHelp).toContain('--fix-suggestions');
      expect(oxlintHelp).not.toContain('--output-file');

      // Without configs, the plain ESLint registration serves instead
      logSpy.mockClear();
      listTargetPackages.mockResolvedValue([]);
      const withoutConfigs = new CliInitializer();
      withoutConfigs.add(eslintModule);
      withoutConfigs.add(lintModule);
      withoutConfigs.add(oxlintModule);
      await withoutConfigs.run();

      const plainHelp = logSpy.mock.calls.flat().join('\n');
      expect(plainHelp).toContain('--output-file');
      expect(plainHelp).not.toContain('--fix-suggestions');
    } finally {
      logSpy.mockRestore();
      listTargetPackages.mockRestore();
      await fs.remove(dir.path);
    }
  });

  it('should error with package names when two individual modules conflict', async () => {
    const initializer = new CliInitializer();

    initializer.add(
      createCliModule({
        packageJson: { name: '@backstage/module-a' },
        init: async reg =>
          reg.addCommand({
            path: ['conflicting'],
            description: 'from module A',
            execute: () => Promise.resolve(),
          }),
      }),
    );

    initializer.add(
      createCliModule({
        packageJson: { name: '@backstage/module-b' },
        init: async reg =>
          reg.addCommand({
            path: ['conflicting'],
            description: 'from module B',
            execute: () => Promise.resolve(),
          }),
      }),
    );

    await expect(initializer.run()).rejects.toThrow(
      'Command "conflicting" from "@backstage/module-b" conflicts with an existing command from "@backstage/module-a"',
    );
  });

  it('should error with package names when two array-sourced modules conflict', async () => {
    const initializer = new CliInitializer();

    const moduleA = createCliModule({
      packageJson: { name: '@backstage/array-a' },
      init: async reg =>
        reg.addCommand({
          path: ['shared'],
          description: 'from array A',
          execute: () => Promise.resolve(),
        }),
    });

    const moduleB = createCliModule({
      packageJson: { name: '@backstage/array-b' },
      init: async reg =>
        reg.addCommand({
          path: ['shared'],
          description: 'from array B',
          execute: () => Promise.resolve(),
        }),
    });

    initializer.add([moduleA]);
    initializer.add([moduleB]);

    await expect(initializer.run()).rejects.toThrow(
      'Command "shared" from "@backstage/array-b" conflicts with an existing command from "@backstage/array-a"',
    );
  });

  it('should keep a bundled module that only registers run targets, and drop its targets when no command backs them', async () => {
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

    const targetOnlyModule = createCliModule({
      packageJson: { name: '@backstage/lint' },
      init: async reg =>
        reg.addRunTarget({
          name: 'lint',
          description: 'Lint all packages',
          packageCommand: ['package', 'lint'],
          flags: { fix: { type: Boolean } },
        }),
    });
    const commandModule = createCliModule({
      packageJson: { name: '@backstage/eslint' },
      init: async reg =>
        reg.addPackageCommand({
          path: ['lint'],
          description: 'Lint a package',
          execute: async () => {},
        }),
    });

    // The bundled target-only module survives, because an installed module
    // provides the command that its target runs
    process.argv = ['node', 'cli', 'repo', 'run', '--help'];
    const initializer = new CliInitializer();
    initializer.add([targetOnlyModule]);
    initializer.add(commandModule);
    await initializer.run();
    expect(writes.join('')).toContain('lint  Lint all packages');

    // Nothing registers `package lint` here, so the target is dropped with it
    writes.length = 0;
    const orphan = new CliInitializer();
    orphan.add([targetOnlyModule]);
    orphan.add(
      createCliModule({
        packageJson: { name: '@backstage/other' },
        init: async reg =>
          reg.addCommand({
            path: ['repo', 'build'],
            description: 'Build',
            execute: async () => {},
          }),
      }),
    );
    await orphan.run();
    expect(writes.join('')).not.toContain('lint');
  });
});
