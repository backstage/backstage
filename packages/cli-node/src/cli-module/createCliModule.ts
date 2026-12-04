/*
 * Copyright 2024 The Backstage Authors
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

import {
  OpaqueCliCommand,
  OpaqueCliModule,
  OpaqueCliPackageCommand,
} from '@internal/cli';
import type { CliCommandRegistration } from '@internal/cli';
import { CliCommand, CliModule, CliPackageCommand } from './types';
import type { RunTargetOptions } from './repoCommand/types';
import { InputError } from '@backstage/errors';
import { validateTargetFlags } from './repoCommand/parseRepoArgs';

/**
 * Creates a new CLI plugin that provides commands to the Backstage CLI.
 *
 * The `init` callback is invoked immediately at creation time and is used
 * to register commands via the provided registry. The commands are then
 * made available to the CLI host once the returned promise resolves.
 *
 * @example
 * ```
 * import { createCliModule } from '@backstage/cli-node';
 * import packageJson from '../package.json';
 *
 * export default createCliModule({
 *   packageJson,
 *   init: async reg => {
 *     reg.addCommand({
 *       path: ['repo', 'test'],
 *       description: 'Run tests across the repository',
 *       execute: { loader: () => import('./commands/test') },
 *     });
 *   },
 * });
 * ```
 *
 * @public
 */
export function createCliModule(options: {
  /** The `package.json` contents of the plugin package, used to identify the plugin. */
  packageJson: { name: string };
  /**
   * An initialization callback that registers commands with the CLI.
   * Called immediately when the plugin is created.
   */
  init: (registry: {
    /** Registers a new command with the CLI. */
    addCommand: (command: CliCommand) => void;
    /**
     * Registers a command under `package`, with an optional `if` condition
     * that enables it only for matching packages, and an optional `repoRun`
     * setting that also makes it available as a `repo run` target.
     */
    addPackageCommand: (command: CliPackageCommand) => void;
  }) => Promise<void>;
}): CliModule {
  if (!options.packageJson.name) {
    throw new InputError(
      'The packageJson provided to createCliModule must have a name',
    );
  }

  const commands: CliCommandRegistration[] = [];
  const addCommand = (command: CliCommand) => {
    commands.push(OpaqueCliCommand.createInstance('v1', { command }));
  };
  const runTargets: Array<{
    name: string;
    options: RunTargetOptions;
    if?: CliPackageCommand['if'];
  }> = [];
  const addPackageCommand = ({
    path,
    if: condition,
    repoRun,
    ...rest
  }: CliPackageCommand) => {
    commands.push(
      OpaqueCliPackageCommand.createInstance('v1', {
        command: { ...rest, path: ['package', ...path] },
        if: condition,
      }),
    );
    if (repoRun) {
      const name = path[path.length - 1];
      validateTargetFlags(repoRun.flags, name, options.packageJson.name);
      runTargets.push({
        name,
        options: {
          ...repoRun,
          description: repoRun.description ?? rest.description,
          packageCommand: ['package', ...path],
        },
        if: condition,
      });
    }
  };
  const initPromise = Promise.resolve().then(() =>
    options.init({ addCommand, addPackageCommand }),
  );
  const commandsPromise = initPromise.then(() => commands);
  const runTargetsPromise = initPromise.then(() => runTargets);
  // Failures are reported to whoever awaits each promise, this only prevents
  // an unhandled rejection when just one of them is awaited.
  commandsPromise.catch(() => {});
  runTargetsPromise.catch(() => {});

  return OpaqueCliModule.createInstance('v1', {
    packageName: options.packageJson.name,
    commands: commandsPromise,
    runTargets: runTargetsPromise,
  });
}
