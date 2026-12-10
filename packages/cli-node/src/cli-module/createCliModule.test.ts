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

  it('collects repoRun targets and validates their flags', async () => {
    const register = (repoRun: unknown, path = ['lint', 'test']) =>
      OpaqueCliModule.toInternal(
        createCliModule({
          packageJson: { name: '@example/repo' },
          init: async reg =>
            reg.addPackageCommand({
              path,
              description: 'Test the package',
              execute: async () => {},
              repoRun: repoRun as never,
            }),
        }),
      ).runTargets;

    await expect(register({})).resolves.toEqual([
      {
        name: 'test',
        options: {
          description: 'Test the package',
          packageCommand: ['package', 'lint', 'test'],
        },
      },
    ]);
    await expect(
      register({ description: 'Run it', packageArgs: ['--x'] }),
    ).resolves.toEqual([
      {
        name: 'test',
        options: {
          description: 'Run it',
          packageArgs: ['--x'],
          packageCommand: ['package', 'lint', 'test'],
        },
      },
    ]);
    await expect(register(undefined)).resolves.toEqual([]);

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
});
