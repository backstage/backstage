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

import { OpaqueCliModule, unwrapCliCommand } from '@internal/cli';
import { createCliModule } from './createCliModule';

describe('createCliModule', () => {
  it('registers package commands under package, with an optional condition', async () => {
    const condition = () => true;
    const module = createCliModule({
      packageJson: { name: '@example/package' },
      init: async reg => {
        reg.addCommand({
          path: ['repo', 'test'],
          description: 'Test the repository',
          execute: async () => {},
        });
        reg.addPackageCommand({
          path: ['lint'],
          description: 'Lint the package',
          if: condition,
          execute: async () => {},
        });
        reg.addPackageCommand({
          path: ['test', 'unit'],
          description: 'Test the package',
          execute: async () => {},
        });
      },
    });

    const commands = (await OpaqueCliModule.toInternal(module).commands).map(
      unwrapCliCommand,
    );
    expect(commands).toEqual([
      {
        command: expect.objectContaining({ path: ['repo', 'test'] }),
      },
      {
        command: expect.objectContaining({ path: ['package', 'lint'] }),
        if: condition,
      },
      {
        command: expect.objectContaining({ path: ['package', 'test', 'unit'] }),
        if: undefined,
      },
    ]);
    expect(commands[0].if).toBeUndefined();
  });

  it('unwraps plain commands from modules created by older versions', () => {
    const command = {
      path: ['repo', 'test'],
      description: 'Test the repository',
      execute: async () => {},
    };
    expect(unwrapCliCommand(command)).toEqual({ command });
  });

  it('validates and collects run targets', async () => {
    const register = (
      name: string,
      packageCommand: string[],
      twice: boolean = false,
    ) =>
      OpaqueCliModule.toInternal(
        createCliModule({
          packageJson: { name: '@example/repo' },
          init: async reg => {
            reg.addRunTarget(name, { description: 'Test', packageCommand });
            if (twice) {
              reg.addRunTarget(name, { description: 'Test', packageCommand });
            }
          },
        }),
      ).runTargets;

    await expect(register('test', ['package', 'test'])).resolves.toEqual([
      {
        name: 'test',
        options: { description: 'Test', packageCommand: ['package', 'test'] },
      },
    ]);
    await expect(register('test', ['repo', 'test'])).rejects.toThrow(
      'Run target "test" from "@example/repo" must target a package command, got "repo test"',
    );
    await expect(register('test', ['package'])).rejects.toThrow(
      'must target a package command',
    );
    await expect(register('a b', ['package', 'test'])).rejects.toThrow(
      'without whitespace',
    );
    await expect(register('test', ['package', 'test'], true)).rejects.toThrow(
      'Run target "test" is registered more than once by "@example/repo"',
    );
  });

  it('validates the flags of a run target', async () => {
    const register = (flags: unknown) =>
      OpaqueCliModule.toInternal(
        createCliModule({
          packageJson: { name: '@example/repo' },
          init: async reg =>
            reg.addRunTarget('test', {
              description: 'Test',
              packageCommand: ['package', 'test'],
              flags: flags as never,
            }),
        }),
      ).runTargets;

    await expect(register({ since: { type: String } })).rejects.toThrow(
      'reserved flag "--since"',
    );
    await expect(register({ mode: { type: 'string' } })).rejects.toThrow(
      'unsupported type',
    );
    await expect(
      register({ 'max-warnings': { type: Number } }),
    ).rejects.toThrow('camelCase identifiers');
  });

  it('validates the worker budget of a run target', async () => {
    const register = (workerArgs: unknown) =>
      OpaqueCliModule.toInternal(
        createCliModule({
          packageJson: { name: '@example/repo' },
          init: async reg =>
            reg.addRunTarget('test', {
              description: 'Test',
              packageCommand: ['package', 'test'],
              workerArgs: workerArgs as never,
            }),
        }),
      ).runTargets;

    const args = (n: number) => [`--maxWorkers=${n}`];
    await expect(
      register({ flag: '--maxWorkers', args }),
    ).resolves.toHaveLength(1);
    await expect(register({ flag: 'maxWorkers', args })).rejects.toThrow(
      'declares invalid workerArgs',
    );
    await expect(
      register({ flag: '--maxWorkers', args: '--maxWorkers=1' }),
    ).rejects.toThrow('declares invalid workerArgs');
  });
});
