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

import { cli } from 'cleye';
import { parse as parseShellArgs } from 'shell-quote';
import { InputError } from '@backstage/errors';

const KNOWN_BOOLEAN_FLAGS = new Set([
  '--verbose',
  '--no-verbose',
  '--success-cache',
  '--no-success-cache',
  '--watch',
  '--no-watch',
  '--include-dependents',
  '--no-include-dependents',
  '--help',
  '-h',
]);

/** @internal */
export interface RepoCommandFlags {
  since?: string;
  /** Package names, globs or directories, from --package and positional arguments */
  packages: string[];
  /** Undefined unless explicitly set on the command line */
  includeDependents?: boolean;
  watch: boolean;
  concurrency: number;
  verbose: boolean;
  successCache: boolean;
  successCacheDir?: string;
  /** Values of the flags the target declared, formatted to forward to the package command */
  forwardArgs: string[];
}

/**
 * Parses the flags and package selectors of the repo command. Positional
 * arguments select packages, and nothing is passed on to the package command.
 *
 * @internal
 */
const RESERVED_FLAG_NAMES = new Set([
  'since',
  'package',
  'includeDependents',
  'concurrency',
  'verbose',
  'successCache',
  'successCacheDir',
  'watch',
]);

function kebabFlagName(key: string) {
  return key.replace(/([A-Z])/g, part => `-${part.toLowerCase()}`);
}

/**
 * Validates the flags of a run target, so that invalid targets fail when
 * they are registered, not on the first run.
 *
 * @internal
 */
export function validateTargetFlags(
  flags: Record<string, { type: unknown; description?: string }> | undefined,
  targetName: string,
  moduleName: string,
) {
  for (const [key, flag] of Object.entries(flags ?? {})) {
    if (!/^[a-z][a-zA-Z0-9]*$/.test(key)) {
      throw new InputError(
        `Run target "${targetName}" from "${moduleName}" declares the flag "${key}", flag names must be camelCase identifiers`,
      );
    }
    if (RESERVED_FLAG_NAMES.has(key)) {
      throw new InputError(
        `Run target "${targetName}" from "${moduleName}" declares the reserved flag "--${kebabFlagName(
          key,
        )}"`,
      );
    }
    const validType =
      flag?.type === String ||
      flag?.type === Number ||
      flag?.type === Boolean ||
      (Array.isArray(flag?.type) &&
        flag.type.length === 1 &&
        (flag.type[0] === String || flag.type[0] === Number));
    if (!validType) {
      throw new InputError(
        `Run target "${targetName}" from "${moduleName}" declares the flag "${key}" with an unsupported type, use String, Number, Boolean, or an array of String or Number`,
      );
    }
  }
}

function formatForwardArgs(
  flags: Record<string, { type: unknown }>,
  values: Record<string, unknown>,
): string[] {
  const result = new Array<string>();
  for (const key of Object.keys(flags)) {
    const value = values[key];
    if (value === undefined) {
      continue;
    }
    const name = `--${kebabFlagName(key)}`;
    if (typeof value === 'boolean') {
      result.push(value ? name : `--no-${kebabFlagName(key)}`);
    } else if (Array.isArray(value)) {
      for (const item of value) {
        result.push(name, String(item));
      }
    } else {
      result.push(name, String(value));
    }
  }
  return result;
}

export function parseRepoArgs(
  allArgs: string[],
  name: string,
  targetFlags?: Record<string, { type: any; description?: string }>,
): RepoCommandFlags {
  if (allArgs.includes('--')) {
    throw new InputError(
      `Arguments can't be passed to the package command from "${name}", remove "--" and everything after it`,
    );
  }
  // The short form with the value attached, like -pfoo or -p=foo, is split up
  const args = allArgs.flatMap(arg => {
    if (!/^-p(=|.)/.test(arg)) {
      return [arg];
    }
    const rest = arg.slice(2);
    return ['-p', rest.startsWith('=') ? rest.slice(1) : rest];
  });

  const { flags } = cli(
    {
      name,
      booleanFlagNegation: true,
      flags: {
        ...(targetFlags as Record<string, any>),
        since: {
          type: String,
          description: 'Only include packages changed since the specified ref',
        },
        package: {
          type: [String],
          alias: 'p',
          description:
            'Only include the given package, as a name, a name glob or a directory, can be repeated',
        },
        includeDependents: {
          type: Boolean,
          description:
            'Also include local dependents of changed packages, overrides the command default',
        },
        concurrency: {
          type: Number,
          default: 8,
          description: 'Maximum number of packages to run at the same time',
        },
        verbose: {
          type: Boolean,
          default: false,
          description:
            'Stream the output of each package instead of a progress view',
        },
        successCache: {
          type: Boolean,
          default: false,
          description:
            'Skip packages that passed before and have not changed since',
        },
        successCacheDir: {
          type: String,
          description:
            'Set the success cache location, (default: node_modules/.cache/backstage-cli)',
        },
        watch: {
          type: Boolean,
          default: false,
          description: 'Re-run packages when their files change',
        },
      },
      ignoreArgv: type => type === 'unknown-flag' || type === 'argument',
    },
    undefined,
    // cleye consumes the array that it is given
    [...args],
  );

  const declaredFlagTypes = new Map<string, unknown>(
    Object.entries(targetFlags ?? {}).map(([key, flag]) => [
      kebabFlagName(key),
      (flag as any)?.type,
    ]),
  );
  const isBooleanTargetFlag = (kebab: string) =>
    declaredFlagTypes.get(kebab) === Boolean;

  const selectors = new Array<string>();
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    const targetFlagMatch = /^--([a-z][a-zA-Z0-9-]*)(=|$)/.exec(arg);
    if (
      arg === '--since' ||
      arg === '--concurrency' ||
      arg === '--package' ||
      arg === '-p' ||
      arg === '--success-cache-dir'
    ) {
      i += 1;
    } else if (
      arg.startsWith('--since=') ||
      arg.startsWith('--concurrency=') ||
      arg.startsWith('--package=') ||
      arg.startsWith('--success-cache-dir=') ||
      KNOWN_BOOLEAN_FLAGS.has(arg) ||
      /^--(no-)?(verbose|success-cache|watch|include-dependents)=(true|false)$/.test(
        arg,
      )
    ) {
      // consumed, cleye handles an explicit boolean value
    } else if (targetFlagMatch && declaredFlagTypes.has(targetFlagMatch[1])) {
      // A flag declared by the target, consumed with its value if it takes one
      if (
        targetFlagMatch[2] === '' &&
        !isBooleanTargetFlag(targetFlagMatch[1])
      ) {
        i += 1;
      }
    } else if (
      arg.startsWith('--no-') &&
      declaredFlagTypes.has(arg.slice('--no-'.length)) &&
      isBooleanTargetFlag(arg.slice('--no-'.length))
    ) {
      // A negated boolean flag declared by the target
    } else if (arg.startsWith('-')) {
      throw new InputError(`Unknown option "${arg}" for "${name}"`);
    } else {
      selectors.push(arg);
    }
  }

  return {
    since: flags.since || undefined,
    packages: [...flags.package, ...selectors],
    forwardArgs: formatForwardArgs(
      targetFlags ?? {},
      flags as unknown as Record<string, unknown>,
    ),
    includeDependents: flags.includeDependents,
    watch: flags.watch,
    concurrency: flags.concurrency,
    verbose: flags.verbose,
    successCache: flags.successCache,
    successCacheDir: flags.successCacheDir || undefined,
  };
}

/**
 * Returns the extra arguments of a package script if it invokes the given
 * `backstage-cli` command, or undefined if it does not. Command wrappers
 * (`yarn`, `npx`, `cross-env`, environment assignments) before the command
 * are allowed and ignored.
 *
 * @internal
 */
export function parseScriptArgs(
  script: string | undefined,
  packageCommand: string[],
  packageName?: string,
): string[] | undefined {
  if (!script) {
    return undefined;
  }
  const tokens = parseShellArgs(script);
  // Command wrappers and environment assignments that a script legitimately
  // uses before the command, such as `cross-env CI=true yarn backstage-cli`.
  // Anything else before the command means the script does not run it.
  const skippable = new Set([
    'cross-env',
    'env',
    'yarn',
    'npm',
    'npx',
    'pnpx',
    'bunx',
    'run',
  ]);
  let commandIndex = -1;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (
      typeof token === 'object' ||
      (typeof token === 'string' && /^[A-Za-z_][A-Za-z0-9_]*=/.test(token))
    ) {
      // An environment assignment like CI=true
      continue;
    }
    if (token === 'backstage-cli') {
      commandIndex = i;
      break;
    }
    if (typeof token === 'string' && skippable.has(token)) {
      continue;
    }
    return undefined;
  }
  if (commandIndex === -1) {
    return undefined;
  }
  const command = tokens.slice(commandIndex + 1);
  if (
    command.length < packageCommand.length ||
    packageCommand.some((part, index) => command[index] !== part)
  ) {
    return undefined;
  }
  const rest = command.slice(packageCommand.length);
  const unsupported = rest.find(token => typeof token !== 'string');
  if (unsupported) {
    throw new InputError(
      `Can't determine the arguments of "${script}" in package "${
        packageName ?? 'unknown'
      }", remove the shell syntax "${String(unsupported)}" from the script`,
    );
  }
  return rest as string[];
}
