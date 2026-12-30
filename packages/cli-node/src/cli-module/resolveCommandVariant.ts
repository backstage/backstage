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

import { OpaqueCliModule } from '@internal/cli';
import { ForwardedError, InputError, NotFoundError } from '@backstage/errors';
import fs from 'fs-extra';
import { dirname, resolve as resolvePath } from 'node:path';
import type { CliCommand, CliModule, CliPackageContext } from './types';

/** A single implementation of a command path. */
export interface CommandVariant {
  command: CliCommand;
  if?: (context: CliPackageContext) => boolean | Promise<boolean>;
  module?: CliModule;
}

/**
 * Finds the nearest `package.json` at or above the given directory and
 * returns the package context for it, or `undefined` if there is none.
 */
export async function findCliPackageContext(
  startDir: string,
): Promise<CliPackageContext | undefined> {
  let dir = resolvePath(startDir);
  for (;;) {
    const packageJsonPath = resolvePath(dir, 'package.json');
    if (await fs.pathExists(packageJsonPath)) {
      try {
        return { dir, packageJson: await fs.readJson(packageJsonPath) };
      } catch (error) {
        throw new ForwardedError(`Failed to read ${packageJsonPath}`, error);
      }
    }
    const parent = dirname(dir);
    if (parent === dir) {
      return undefined;
    }
    dir = parent;
  }
}

function describeModule(variant: CommandVariant): string {
  if (variant.module && OpaqueCliModule.isType(variant.module)) {
    return `"${OpaqueCliModule.toInternal(variant.module).packageName}"`;
  }
  return '<unknown module>';
}

/**
 * A variant of a command or run target that may be toggled per package.
 *
 * @internal
 */
export interface ToggleableVariant {
  if?: (context: CliPackageContext) => boolean | Promise<boolean>;
}

/**
 * Selects which variant of a command or run target to use for a package,
 * in the same way for both.
 *
 * A single variant without `if` is returned directly. Otherwise, the `if`
 * predicates are evaluated against the package context: exactly one enabled
 * variant is selected, more than one is an error, and none falls back to the
 * variant without `if`, or is an error if there is no fallback.
 *
 * @param subject - Human readable subject used in error messages, e.g.
 *   `Command "package test"` or `Run target "test"`.
 * @param enabledUnit - How to refer to the selection in the error message
 *   when multiple variants are enabled, e.g. `this command` or `it`.
 */
export async function selectVariant<T extends ToggleableVariant>(options: {
  variants: ReadonlyArray<T>;
  getContext: () => Promise<CliPackageContext | undefined>;
  subject: string;
  enabledUnit: string;
  describe: (variant: T) => string;
}): Promise<T> {
  const { variants, getContext, subject, enabledUnit, describe } = options;
  if (variants.length === 0) {
    throw new Error(`${subject} has no implementations`);
  }
  const fallback = variants.find(v => !v.if);
  const toggled = variants.filter(v => v.if);
  if (toggled.length === 0) {
    return variants[0];
  }

  const context = await getContext();

  const enabled: T[] = [];
  if (context) {
    for (const variant of toggled) {
      if (await variant.if!(context)) {
        enabled.push(variant);
      }
    }
  }

  const packageDescription = context
    ? `package "${context.packageJson.name ?? context.dir}"`
    : 'the current directory, which is not inside a package';

  if (enabled.length > 1) {
    throw new InputError(
      `${subject} is enabled by multiple modules for ${packageDescription}: ${enabled
        .map(describe)
        .join(', ')}. Only one module may enable ${enabledUnit} per package.`,
    );
  }
  if (enabled.length === 1) {
    return enabled[0];
  }
  if (fallback) {
    return fallback;
  }
  throw new NotFoundError(
    `${subject} is not enabled for ${packageDescription}. Candidate modules: ${toggled
      .map(describe)
      .join(', ')}`,
  );
}

/**
 * Selects which variant of a command to run.
 *
 * A single variant without `if` is returned directly without looking
 * up the package context. Otherwise, the `if` predicates are evaluated
 * against the package context: exactly one enabled variant is selected, more
 * than one is an error, and none falls back to the variant without
 * `if`, or is an error if there is no fallback.
 */
export async function resolveCommandVariant(
  variants: ReadonlyArray<CommandVariant>,
  getPackageContext: () => Promise<CliPackageContext | undefined>,
): Promise<CliCommand> {
  const commandName = variants[0]?.command.path.join(' ') ?? 'unknown';
  const selected = await selectVariant({
    variants,
    getContext: getPackageContext,
    subject: `Command "${commandName}"`,
    enabledUnit: 'this command',
    describe: describeModule,
  });
  return selected.command;
}
