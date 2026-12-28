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

  it('registers commands with an optional condition', async () => {
    const condition = () => true;
    const module = createCliModule({
      packageJson: { name: '@example/package' },
      init: async reg => {
        reg.addCommand({
          path: ['repo', 'lint'],
          description: 'Lint the repository',
          if: condition,
          execute: async () => {},
        });
      },
    });

    const commands = (await OpaqueCliModule.toInternal(module).commands).map(
      unwrapCliCommand,
    );
    expect(commands).toEqual([
      {
        command: expect.objectContaining({ path: ['repo', 'lint'] }),
        if: condition,
      },
    ]);
  });

  it('unwraps plain commands from modules created by older versions', () => {
    const command = {
      path: ['repo', 'test'],
      description: 'Test the repository',
      execute: async () => {},
    };
    expect(unwrapCliCommand(command)).toEqual({ command });
  });

  it('keeps repoRun settings on the command registration and validates their flags', async () => {
    const register = (repoRun: unknown) =>
      OpaqueCliModule.toInternal(
        createCliModule({
          packageJson: { name: '@example/repo' },
          init: async reg =>
            reg.addPackageCommand({
              path: ['lint'],
              description: 'Lint the package',
              execute: async () => {},
              repoRun: repoRun as never,
            }),
        }),
      ).commands.then(entries => entries.map(unwrapCliCommand));

    // The settings stay on the command registration itself, where the
    // dispatch finds them, rather than becoming a run target entry
    await expect(register({ packageArgs: ['--x'] })).resolves.toEqual([
      expect.objectContaining({ repoRun: { packageArgs: ['--x'] } }),
    ]);
    await expect(register(undefined)).resolves.toEqual([
      expect.not.objectContaining({ repoRun: expect.anything() }),
    ]);

    await expect(
      register({ flags: { since: { type: String } } }),
    ).rejects.toThrow('reserved flag "--since"');
    await expect(
      register({ flags: { mode: { type: 'string' } } }),
    ).rejects.toThrow('unsupported type');
    await expect(
      register({ flags: { 'max-warnings': { type: Number } } }),
    ).rejects.toThrow('camelCase identifiers');
  });

  it('registers run targets directly, validating their flags', async () => {
    const module = createCliModule({
      packageJson: { name: '@example/repo' },
      init: async reg => {
        reg.addRunTarget({
          name: 'lint',
          description: 'Lint all packages that lint with backstage-cli',
          packageCommand: ['package', 'lint'],
          flags: { fix: { type: Boolean } },
        });
      },
    });

    await expect(
      OpaqueCliModule.toInternal(module).runTargets,
    ).resolves.toEqual([
      {
        name: 'lint',
        options: {
          description: 'Lint all packages that lint with backstage-cli',
          packageCommand: ['package', 'lint'],
          flags: { fix: { type: Boolean } },
        },
      },
    ]);

    const register = (flags: unknown) =>
      OpaqueCliModule.toInternal(
        createCliModule({
          packageJson: { name: '@example/repo' },
          init: async reg =>
            reg.addRunTarget({
              name: 'lint',
              description: 'Lint all packages that lint with backstage-cli',
              packageCommand: ['package', 'lint'],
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
  });
});
