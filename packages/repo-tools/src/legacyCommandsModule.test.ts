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

import { Command } from 'commander';
import { registerCommands } from './commands';
import { LEGACY_COMMANDS, runLegacy } from './legacyCommandsModule';

function collectLeafCommands(
  command: Command,
  parentPath: string[] = [],
  parentHidden = false,
): Array<{ path: string[]; description: string; hidden: boolean }> {
  const visible = new Set(command.createHelp().visibleCommands(command));
  return command.commands.flatMap(child => {
    const path = [...parentPath, child.name()];
    const hidden = parentHidden || !visible.has(child);
    if (child.commands.length > 0) {
      return collectLeafCommands(child, path, hidden);
    }
    return [{ path, description: child.description(), hidden }];
  });
}

describe('legacyCommandsModule', () => {
  it('lists every command registered with commander', () => {
    const program = new Command();
    registerCommands(program);
    const leaves = collectLeafCommands(program);

    const byPath = (a: { path: string[] }, b: { path: string[] }) =>
      a.path.join(' ').localeCompare(b.path.join(' '));

    // Commands without a description in commander get one in the table
    expect(
      LEGACY_COMMANDS.map(command => ({
        path: command.path,
        hidden: Boolean(command.deprecated || command.experimental),
      })).sort(byPath),
    ).toEqual(
      leaves.map(({ path, hidden }) => ({ path, hidden })).sort(byPath),
    );
    expect(
      LEGACY_COMMANDS.filter(command =>
        leaves.some(
          leaf =>
            leaf.description && leaf.path.join(' ') === command.path.join(' '),
        ),
      )
        .map(({ path, description }) => ({ path, description }))
        .sort(byPath),
    ).toEqual(
      leaves
        .filter(leaf => leaf.description)
        .map(({ path, description }) => ({ path, description }))
        .sort(byPath),
    );
  });

  it('forwards the command path and arguments to commander', async () => {
    let output = '';
    const writeSpy = jest
      .spyOn(process.stdout, 'write')
      .mockImplementation(chunk => {
        output += String(chunk);
        return true;
      });
    const exitSpy = jest
      .spyOn(process, 'exit')
      .mockImplementation((code?: string | number | null) => {
        throw new Error(`exit ${code}`);
      });

    try {
      await expect(
        runLegacy(['package', 'schema', 'openapi', 'generate', '--help']),
      ).rejects.toThrow('exit 0');
    } finally {
      writeSpy.mockRestore();
      exitSpy.mockRestore();
    }

    expect(output).toContain(
      'Usage: backstage-repo-tools package schema openapi generate [options]',
    );
    expect(output).toContain('--client-package [package]');
  });
});
