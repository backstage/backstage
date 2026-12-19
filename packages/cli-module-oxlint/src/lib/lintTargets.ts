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

import { basename, resolve as resolvePath } from 'node:path';
import { InputError } from '@backstage/errors';
import { targetPaths } from '@backstage/cli-common';
import {
  PackageGraph,
  inspectPackageCommandScript,
  validateMaxWarnings,
} from '@backstage/cli-node';
import type { PackageLintOptions } from '../../config/factory';
import { formatList, formatNameList } from './formatList';
import { resolveOxlintConfig } from './oxlint';

export type { PackageLintOptions } from '../../config/factory';

/** Typed by the factory's declarations next to its source */
const factory: {
  ROOT_ONLY_OPTIONS: (readonly [
    (
      | 'typeAware'
      | 'typeCheck'
      | 'maxWarnings'
      | 'denyWarnings'
      | 'reportUnusedDisableDirectives'
      | 'respectEslintDisableDirectives'
    ),
    string,
  ])[];
  lintOptionsFromConfigFile: (file: string) => Promise<PackageLintOptions>;
  NESTED_CONFIG_NAMES: string[];
  findOxlintConfig: (
    startDir: string,
    options?: { rootDir?: string },
  ) => string | undefined;
  resolvePackageLintOptions: (
    startDir: string,
    options?: { rootDir?: string },
  ) => Promise<PackageLintOptions | undefined>;
} = require('../../config/factory');

/**
 * The root-only option names that a root-level Oxlint process passes as
 * flags, one list shared by the group type, the group key and the flag
 * mapping. Derived from the factory's own option list, which also carries
 * `respectEslintDisableDirectives` — the one option without a CLI flag.
 */
export const ROOT_ONLY_FLAG_NAMES = factory.ROOT_ONLY_OPTIONS.map(
  ([name]) => name,
).filter(name => name !== 'respectEslintDisableDirectives');

type RootOnlyFlagOptions = Pick<
  PackageLintOptions,
  (typeof ROOT_ONLY_FLAG_NAMES)[number]
>;

/** The lint options that a run of this module accepts */
export interface LintOptions {
  fix?: boolean;
  fixSuggestions?: boolean;
  fixDangerously?: boolean;
  maxWarnings?: number;
}

/**
 * A set of package directories that share the same root-only options. The
 * option fields are the ones that a root-level process passes as flags,
 * taken straight from {@link PackageLintOptions}.
 */
export type LintGroup = { dirs: string[] } & RootOnlyFlagOptions;

/**
 * The Oxlint execution options that carry a config's root-only lint
 * options as command line flags, for both package-local and root-level
 * runs. Options the config does not set are omitted.
 */
export function lintFlagOptions(
  options: RootOnlyFlagOptions,
): RootOnlyFlagOptions {
  return {
    typeAware: options.typeAware,
    typeCheck: options.typeCheck,
    ...(options.maxWarnings !== undefined
      ? { maxWarnings: options.maxWarnings }
      : {}),
    ...(options.denyWarnings ? { denyWarnings: true } : {}),
    ...(options.reportUnusedDisableDirectives
      ? { reportUnusedDisableDirectives: options.reportUnusedDisableDirectives }
      : {}),
  };
}

/**
 * Maps the flag values that `repo run lint` forwards to the batch into lint
 * options. Unknown flags are rejected, so that a flag the batch does not
 * know about fails loudly instead of being silently dropped.
 */
export function lintOptionsFromFlagValues(
  flagValues: Record<string, unknown>,
): LintOptions {
  const options: LintOptions = {};
  for (const [key, value] of Object.entries(flagValues)) {
    if (key === 'fix') {
      if (typeof value !== 'boolean') {
        throw new InputError(
          `Invalid value for the "fix" flag of the Oxlint batch: ${JSON.stringify(
            value,
          )}`,
        );
      }
      if (value) {
        options.fix = true;
      }
    } else if (key === 'maxWarnings') {
      // The batch contract is typed, so anything but a number is invalid,
      // including a numeric string
      if (typeof value !== 'number') {
        throw new InputError(
          `Invalid value for the "maxWarnings" flag of the Oxlint batch: ${JSON.stringify(
            value,
          )}`,
        );
      }
      options.maxWarnings = validateMaxWarnings(value);
    } else {
      throw new InputError(
        `Unknown "${key}" flag forwarded to the Oxlint batch`,
      );
    }
  }
  return options;
}

/**
 * The effective lint options of the package in `dir`, or `undefined` when
 * it has no Oxlint config at all. A config that exists but cannot be loaded
 * throws, so that callers fail loudly instead of silently dropping the
 * type-aware rules.
 */
export async function resolveTargetLintOptions(
  dir: string,
): Promise<PackageLintOptions | undefined> {
  const targets = await resolveLintOptions([dir]);
  const failure = targets.errors[0];
  if (failure) {
    throw failure.error;
  }
  return targets.resolved.get(dir);
}

/** Like {@link resolveTargetLintOptions}, for an explicit config file path. */
export async function resolveLintOptionsFromConfig(
  file: string,
): Promise<PackageLintOptions> {
  return factory.lintOptionsFromConfigFile(file);
}

/** A package that cannot join a root-level run, and why */
export interface DeclinedLintTarget {
  dir: string;
  reason: string;
}

/** The lint options of package directories, partitioned by outcome */
export interface ResolvedLintTargets {
  /** The options of every package whose config loaded, nested-safe or not */
  resolved: Map<string, PackageLintOptions>;
  /** Packages without an Oxlint config */
  declined: DeclinedLintTarget[];
  /** Packages whose config exists but cannot be loaded */
  errors: { dir: string; error: Error }[];
}

/**
 * Resolves the lint options of each package directory, in the same way that
 * Oxlint's nested config discovery finds the config: from the directory
 * upward. A directory without an Oxlint config, whose config cannot be
 * loaded, or whose config declares the root-only options inline cannot be
 * part of a root-level run; the outcomes are partitioned so that callers
 * never decode a union.
 */
export async function resolveLintOptions(
  dirs: string[],
): Promise<ResolvedLintTargets> {
  const entries = await Promise.all(
    dirs.map(async dir => {
      // Batch directories arrive relative to the repository root
      const absoluteDir = resolvePath(targetPaths.rootDir, dir);
      try {
        const result = await factory.resolvePackageLintOptions(absoluteDir, {
          // The same stopping rule that resolveOxlintConfig uses: a config
          // above the workspace root belongs to an enclosing installation
          rootDir: targetPaths.workspaceRootDir,
        });
        return [dir, result] as const;
      } catch (error) {
        return [
          dir,
          error instanceof Error ? error : new Error(String(error)),
        ] as const;
      }
    }),
  );
  const targets: ResolvedLintTargets = {
    declined: [],
    errors: [],
    resolved: new Map(),
  };
  for (const [dir, value] of entries) {
    if (value instanceof Error) {
      targets.errors.push({ dir, error: value });
    } else if (value === undefined) {
      targets.declined.push({
        dir,
        reason: 'no Oxlint configuration found',
      });
    } else {
      targets.resolved.set(dir, value);
    }
  }
  return targets;
}

/**
 * Groups package directories by the root-only options of their configs, so
 * that each group can be linted by a single root-level Oxlint process.
 * Directories that cannot join a root-level run are collected separately.
 */
export function groupDirsByLintOptions(options: {
  dirs: string[];
  resolved: Map<string, PackageLintOptions>;
}): {
  groups: LintGroup[];
  declined: DeclinedLintTarget[];
} {
  const groups = new Map<string, LintGroup>();
  const declined = new Array<DeclinedLintTarget>();
  for (const dir of options.dirs) {
    const resolved = options.resolved.get(dir);
    if (!resolved) {
      continue;
    }
    if (!resolved.nestedSafe) {
      // The config declares the root-only options inline, so the package
      // is linted by its own package command instead
      declined.push({ dir, reason: 'not nested-safe' });
      continue;
    }
    // A root-level process only discovers the JSON and TypeScript config
    // names on its own. A package that keeps its config in a plain
    // JavaScript file is linted by its own package command, which passes
    // the config explicitly with `-c`
    const configName = discoveredConfigName(dir);
    if (!configName.discoverable) {
      declined.push({
        dir,
        reason: `the Oxlint configuration file name "${configName.name}" is not discovered by a root-level run; use oxlint.config.mts`,
      });
      continue;
    }
    if (resolved.maxWarnings !== undefined && resolved.maxWarnings >= 0) {
      // One root-level process would share the limit across the whole
      // group, so a package with its own budget keeps its per-package run
      declined.push({
        dir,
        reason: 'the package sets its own max-warnings limit',
      });
      continue;
    }
    // `--type-check` includes the type-aware rules, so a config that only
    // sets typeCheck groups with typeAware+typeCheck. Falsy optional
    // flags are normalized away, so `false` and `undefined` do not form
    // distinct groups
    const group: LintGroup = {
      dirs: [],
      typeAware: resolved.typeAware || resolved.typeCheck,
      typeCheck: resolved.typeCheck,
      ...(resolved.denyWarnings ? { denyWarnings: true } : {}),
      ...(resolved.reportUnusedDisableDirectives
        ? {
            reportUnusedDisableDirectives:
              resolved.reportUnusedDisableDirectives,
          }
        : {}),
    };
    const key = JSON.stringify(ROOT_ONLY_FLAG_NAMES.map(name => group[name]));
    let existing = groups.get(key);
    if (!existing) {
      groups.set(key, group);
      existing = group;
    }
    existing.dirs.push(dir);
  }
  return {
    declined,
    groups: [...groups.values()],
  };
}

/**
 * The config file that a root-level Oxlint process discovers for a package
 * directory, and whether its name is one of the names that such a process
 * discovers on its own. Returns `undefined` as the name when no config is
 * found, which keeps the package batchable: the config then sits above the
 * repository root, and the run resolved its options from it.
 */
function discoveredConfigName(dir: string): {
  discoverable: boolean;
  name: string | undefined;
} {
  const file = factory.findOxlintConfig(resolvePath(targetPaths.rootDir, dir));
  if (!file) {
    return { discoverable: true, name: undefined };
  }
  const name = basename(file);
  return {
    discoverable: factory.NESTED_CONFIG_NAMES.includes(name),
    name,
  };
}

/**
 * Whether a package directory holds an Oxlint configuration that the
 * module's resolver can discover. A directory with several config files,
 * or whose config cannot be walked, counts as present: the command is
 * selected either way and fails loudly inside it instead of silently
 * falling back to another engine.
 */
export function hasOxlintConfig(dir: string): boolean {
  try {
    return Boolean(resolveOxlintConfig(dir));
  } catch {
    return true;
  }
}

/**
 * Whether any package of the workspace has an Oxlint configuration, which
 * makes the module take over the `repo lint` command. Ambiguous
 * configurations count as present, so that the command fails loudly instead
 * of silently falling back to another engine.
 */
export async function repoHasOxlintConfigs(): Promise<boolean> {
  const packages = await PackageGraph.listTargetPackages();
  return packages.some(pkg => hasOxlintConfig(pkg.dir));
}

/**
 * Checks that a selection of packages can be linted by a single engine from
 * the repository root, and throws an input error pointing at `repo run lint`
 * when it cannot. Packages with a lint script need a script that runs the
 * package command with nothing else and a nested-safe Oxlint config; the
 * error names each cause separately.
 */
export function assertUniformSelection(options: {
  packages: {
    name: string;
    dir: string;
    lintScript: string | undefined;
    lintOptions: PackageLintOptions | Error | undefined;
  }[];
}): void {
  const notOxlint = new Array<string>();
  const loadErrors = new Array<{ name: string; error: Error }>();
  const envAssignments = new Array<string>();
  const extraArgs = new Array<string>();
  const notBackstageCli = new Array<string>();
  const notNested = new Array<string>();
  for (const pkg of options.packages) {
    if (pkg.lintOptions instanceof Error) {
      loadErrors.push({ error: pkg.lintOptions, name: pkg.name });
      continue;
    }
    if (!pkg.lintOptions) {
      notOxlint.push(pkg.name);
      continue;
    }
    if (pkg.lintScript !== undefined) {
      const inspected = inspectPackageCommandScript(pkg.lintScript, [
        'package',
        'lint',
      ]);
      const plain =
        inspected !== undefined &&
        inspected !== 'unparseable' &&
        inspected.args.length === 0 &&
        Object.keys(inspected.env).length === 0;
      if (!plain) {
        if (
          inspected !== undefined &&
          inspected !== 'unparseable' &&
          Object.keys(inspected.env).length > 0
        ) {
          envAssignments.push(pkg.name);
        }
        if (inspected === undefined) {
          // The script runs a different engine, like plain ESLint or tsc
          notBackstageCli.push(pkg.name);
        } else if (inspected === 'unparseable' || inspected.args.length > 0) {
          extraArgs.push(pkg.name);
        }
        continue;
      }
    }
    if (!pkg.lintOptions.nestedSafe) {
      // The config was not built with the factory's nested mode, so it
      // either declares the root-only options inline or cannot be discovered
      // per file by a root-level process
      notNested.push(pkg.name);
    }
  }

  const runLintHint =
    'Use "backstage-cli repo run lint" to lint a mixed selection, which runs each package with its own engine and settings.';

  const sections = new Array<string>();
  if (notOxlint.length > 0) {
    sections.push(
      `${
        notOxlint.length
      } package(s) with a "lint" script have no Oxlint configuration: ${formatNameList(
        notOxlint,
      )}`,
    );
  }
  if (loadErrors.length > 0) {
    sections.push(
      `the Oxlint configuration of ${
        loadErrors.length
      } package(s) could not be read: ${formatList(
        loadErrors,
        entry =>
          `${entry.name}: ${
            entry.error instanceof Error ? entry.error.message : entry.error
          }`,
        ', ',
      )}`,
    );
  }
  if (envAssignments.length > 0) {
    sections.push(
      `${
        envAssignments.length
      } package(s) set environment variables in their "lint" script: ${formatNameList(
        envAssignments,
      )}. The script must run "backstage-cli package lint" with nothing else.`,
    );
  }
  if (extraArgs.length > 0) {
    sections.push(
      `${
        extraArgs.length
      } package(s) pass extra arguments in their "lint" script: ${formatNameList(
        extraArgs,
      )}. The script must run "backstage-cli package lint" with nothing else.`,
    );
  }
  if (notBackstageCli.length > 0) {
    sections.push(
      `${
        notBackstageCli.length
      } package(s) do not run "backstage-cli package lint" in their "lint" script: ${formatNameList(
        notBackstageCli,
      )}.`,
    );
  }
  if (notNested.length > 0) {
    sections.push(
      `the Oxlint configuration of ${
        notNested.length
      } package(s) is not nested-safe: ${formatNameList(
        notNested,
      )}. Build it with the factory's nested mode, by passing \`nested: true\`.`,
    );
  }

  if (sections.length > 0) {
    throw new InputError(
      `This repository does not lint uniformly with Oxlint — ${sections.join(
        '; ',
      )}. ${runLintHint}`,
    );
  }
}
