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

import { isDeepStrictEqual } from 'node:util';
import { InputError } from '@backstage/errors';
import type { CliCommand } from '../types';
import type { MergedRunTarget, RegisteredRunTarget } from './types';

/**
 * Merges the registrations of the run targets of all modules. Registrations
 * of the same target, such as toggled variants of a package command, keep
 * their own settings, and the target accepts the flags of all of them. It is
 * an error if unconditional registrations have different execution options,
 * or if a flag has a different type in two registrations. The description
 * comes from the variant without an `if` condition, or else the first one.
 *
 * @internal
 */
export function mergeRunTargets(
  targets: ReadonlyArray<RegisteredRunTarget>,
): Map<string, MergedRunTarget> {
  const merged = new Map<string, MergedRunTarget>();
  const flagOwners = new Map<string, string>();
  for (const target of targets) {
    const { name, options, moduleName } = target;
    let entry = merged.get(name);
    if (!entry) {
      entry = {
        name,
        description: options.description,
        packageCommand: options.packageCommand,
        flags: {},
        variants: [],
      };
      merged.set(name, entry);
    } else if (
      !isDeepStrictEqual(entry.packageCommand, options.packageCommand)
    ) {
      throw new InputError(
        `Run target "${name}" is registered for different package commands: "${entry.packageCommand.join(
          ' ',
        )}" by "${
          entry.variants[0].moduleName
        }" and "${options.packageCommand.join(' ')}" by "${moduleName}"`,
      );
    }
    const previous = entry.variants.find(variant => !variant.if);
    if (!target.if && previous) {
      for (const key of [
        'packageArgs',
        'workerArgs',
        'workerFlags',
        'sharedFiles',
      ] as const) {
        if (!isDeepStrictEqual(previous.options[key], options[key])) {
          throw new InputError(
            `Run target "${name}" declares different ${key} in "${previous.moduleName}" and "${moduleName}"`,
          );
        }
      }
    }
    for (const [flag, definition] of Object.entries(options.flags ?? {})) {
      const existing = entry.flags[flag];
      if (existing && !isDeepStrictEqual(existing.type, definition.type)) {
        throw new InputError(
          `Run target "${name}" declares the flag "${flag}" with different types in "${flagOwners.get(
            `${name}:${flag}`,
          )}" and "${moduleName}"`,
        );
      }
      if (!existing) {
        entry.flags[flag] = definition;
        flagOwners.set(`${name}:${flag}`, moduleName);
      }
    }
    // The variant without a condition is the default and describes the target
    if (!target.if && entry.variants.every(variant => variant.if)) {
      entry.description = options.description;
    }
    entry.variants.push({ moduleName, if: target.if, options });
  }
  return merged;
}

function formatTargets(targets: Map<string, MergedRunTarget>): string[] {
  const width = Math.max(...Array.from(targets.keys(), name => name.length));
  return Array.from(targets.values())
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(({ name, description }) => `  ${name.padEnd(width)}  ${description}`);
}

/**
 * Creates the `repo run` command that dispatches to the registered targets.
 *
 * @internal
 */
export function createRunCommand(
  targets: Map<string, MergedRunTarget>,
): CliCommand {
  return {
    path: ['repo', 'run'],
    description: 'Run a package command in every package of the repository',
    // Hidden from help output while the command is still being stabilized
    experimental: true,
    execute: async context => {
      const [name, ...args] = context.args;
      if (!name || name === '--help' || name === '-h') {
        process.stdout.write(
          [
            `Usage: ${context.info.usage} <target> [options]`,
            '',
            'Run a package command in every package of the repository.',
            '',
            // The CLI report extraction only understands this section name
            'Commands:',
            ...formatTargets(targets),
            '',
            `Use "${context.info.usage} <target> --help" for the options of a target.`,
            '',
          ].join('\n'),
        );
        return;
      }
      const target = targets.get(name);
      if (!target) {
        throw new InputError(
          `Unknown run target "${name}", available targets are: ${Array.from(
            targets.keys(),
          )
            .sort()
            .join(', ')}`,
        );
      }
      const mod = await import('./runRepoCommand');
      // Native dynamic imports of CommonJS only expose the exports object
      // as the default export, same as for command loaders in runCli.
      const { runRepoCommand } =
        typeof mod.runRepoCommand === 'function'
          ? mod
          : (mod as unknown as { default: typeof mod }).default;
      await runRepoCommand(target, {
        args,
        info: {
          usage: `${context.info.usage} ${name}`,
          name: `${context.info.name} ${name}`,
        },
      });
    },
  };
}
