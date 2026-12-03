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
import { getEnvironmentConcurrency } from '../../concurrency/concurrency';
import type { RepoCommandFlags } from './types';

function kebabFlagName(key: string) {
  return key.replace(/([A-Z])/g, part => `-${part.toLowerCase()}`);
}

/** The repo run flags, used as the single source for cleye and the unknown-flag scan */
const BUILT_IN_FLAGS = {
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
    // Resolved when parsing, so that BACKSTAGE_CLI_CONCURRENCY is read late
    default: () => getEnvironmentConcurrency(),
    description:
      'Maximum number of packages to run at the same time, (default: half the CPU count)',
  },
  verbose: {
    type: Boolean,
    default: false,
    description: 'Stream the output of each package instead of a progress view',
  },
  successCache: {
    type: Boolean,
    default: false,
    description: 'Skip packages that passed before and have not changed since',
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
} as const;

const FLAG_DEFS = Object.entries(BUILT_IN_FLAGS).map(([key, def]) => ({
  kebab: kebabFlagName(key),
  takesValue:
    def.type === String || def.type === Number || Array.isArray(def.type),
  isBoolean: def.type === Boolean,
}));

/** Boolean flags with optional negation, such as --watch and --no-watch */
const KNOWN_BOOLEAN_FLAGS = new Set([
  ...FLAG_DEFS.filter(def => def.isBoolean).flatMap(def => [
    `--${def.kebab}`,
    `--no-${def.kebab}`,
  ]),
  '--help',
  '-h',
]);
const VALUE_FLAG_PREFIXES = FLAG_DEFS.filter(def => def.takesValue).map(
  def => `--${def.kebab}=`,
);
const BOOLEAN_VALUE_PATTERN = new RegExp(
  `^--(no-)?(${FLAG_DEFS.filter(def => def.isBoolean)
    .map(def => def.kebab)
    .join('|')})=(true|false)$`,
);
const VALUE_FLAG_NAMES = new Set(
  FLAG_DEFS.filter(def => def.takesValue).map(def => `--${def.kebab}`),
);

/**
 * Parses the flags and package selectors of the repo command. Positional
 * arguments select packages, and nothing is passed on to the package command.
 *
 * @internal
 */
export function parseRepoArgs(
  allArgs: string[],
  name: string,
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
      flags: BUILT_IN_FLAGS,
      ignoreArgv: type => type === 'unknown-flag' || type === 'argument',
    },
    undefined,
    // cleye consumes the array that it is given
    [...args],
  );

  const selectors = new Array<string>();
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (VALUE_FLAG_NAMES.has(arg) || arg === '-p') {
      i += 1;
    } else if (
      VALUE_FLAG_PREFIXES.some(prefix => arg.startsWith(prefix)) ||
      KNOWN_BOOLEAN_FLAGS.has(arg) ||
      BOOLEAN_VALUE_PATTERN.test(arg)
    ) {
      // consumed, cleye handles an explicit boolean value
    } else if (arg.startsWith('-')) {
      throw new InputError(`Unknown option "${arg}" for "${name}"`);
    } else {
      selectors.push(arg);
    }
  }

  return {
    since: flags.since || undefined,
    packages: [...flags.package, ...selectors],
    includeDependents: flags.includeDependents,
    watch: flags.watch,
    concurrency: flags.concurrency,
    verbose: flags.verbose,
    successCache: flags.successCache,
    successCacheDir: flags.successCacheDir || undefined,
  };
}

/**
 * Returns the extra arguments and the environment variable assignments of a
 * package script if it invokes the given `backstage-cli` command, or
 * undefined if it does not. Command wrappers (`yarn`, `npx`, `cross-env`)
 * before the command are allowed and ignored.
 *
 * @internal
 */
export function parseScriptArgs(
  script: string | undefined,
  packageCommand: string[],
  packageName?: string,
): { args: string[]; env: Record<string, string> } | undefined {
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
  const env: Record<string, string> = {};
  let commandIndex = -1;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (typeof token === 'string') {
      const assignment = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/s.exec(token);
      if (assignment) {
        // An environment assignment like CI=true, passed on to the command
        env[assignment[1]] = assignment[2];
        continue;
      }
    } else {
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
  return { args: rest as string[], env };
}
