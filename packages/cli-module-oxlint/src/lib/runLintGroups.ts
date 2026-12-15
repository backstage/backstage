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

import { isError } from '@backstage/errors';
import { ExitCodeError, targetPaths } from '@backstage/cli-common';
import { executeOxlint } from './executeOxlint';
import type {
  DeclinedLintTarget,
  LintGroup,
  LintOptions,
  ResolvedLintTargets,
} from './lintTargets';
import {
  groupDirsByLintOptions,
  lintFlagOptions,
  lintOptionsFromFlagValues,
  resolveLintOptions,
} from './lintTargets';

/** Matches the warning count in Oxlint's default summary line */
const WARNING_SUMMARY = /Found (\d+) warnings?/;

/**
 * Runs one root-level Oxlint process per group of packages, passing the
 * root-only options of the group as command line flags.
 */
export async function executeLintGroups(options: {
  groups: LintGroup[];
  lintOptions: LintOptions;
  command: string;
  signal?: AbortSignal;
}): Promise<void> {
  // A warning threshold of the run is enforced across all groups: each
  // process only sees its own warnings, so a per-group threshold would allow
  // the limit once per group. A negative threshold means no limit, like -1.
  // A run-level threshold also replaces a config-level one, like the
  // package-local command line flag does.
  const { maxWarnings, ...lintOptions } = options.lintOptions;
  const enforceMaxWarnings =
    maxWarnings !== undefined && maxWarnings >= 0 ? maxWarnings : undefined;
  let warnings = 0;
  // Every group runs even when an earlier one fails, so that the findings
  // of the whole selection are visible in one pass
  let status: number | undefined;
  let failure: Error | undefined;
  // The groups run one at a time through a promise chain, not a loop with
  // awaits, so that an abort between groups stops the remaining ones and
  // each group sees the outcome of the previous one
  const runGroup = async (group: LintGroup, previous: Promise<void>) => {
    await previous;
    if (options.signal?.aborted) {
      return;
    }
    let output = '';
    // A real exit code of this group wins over the count check below
    let exitFailed = false;
    try {
      // A run-level threshold wins over the group's config value, whatever
      // the value; the cross-group tally only applies to finite limits
      const groupFlags = lintFlagOptions(group);
      if (maxWarnings !== undefined) {
        delete groupFlags.maxWarnings;
      }
      await executeOxlint({
        targets: [
          {
            configDir: targetPaths.rootDir,
            directories: group.dirs,
          },
        ],
        cwd: targetPaths.rootDir,
        command: options.command,
        nestedConfig: true,
        ...groupFlags,
        ...lintOptions,
        signal: options.signal,
        ...(enforceMaxWarnings !== undefined
          ? {
              // The default format prints its warning summary only when
              // requested explicitly over a pipe
              format: 'default',
              onStdout: (data: string) => (output += data),
              onStderr: (data: string) => (output += data),
            }
          : {}),
      });
    } catch (error) {
      if (options.signal?.aborted) {
        // The process was killed by the interrupt; the caller handles the
        // interrupted state
        throw error;
      }
      if (isError(error) && error.name === 'ExitCodeError') {
        if ('code' in error && typeof error.code === 'number') {
          status = error.code;
        } else {
          status ??= 1;
        }
        exitFailed = true;
      } else {
        // A spawn failure must not stop the remaining groups either
        failure ??= isError(error) ? error : new Error(String(error));
      }
    }
    if (
      enforceMaxWarnings !== undefined &&
      !exitFailed &&
      !WARNING_SUMMARY.test(output)
    ) {
      // Counted like a failure, but the remaining groups still run
      failure ??= new Error(
        `${
          options.command
        }: could not count the warnings of a group, its output did not contain an Oxlint summary. Rerun without --max-warnings or report the output below as a bug.\n${output.slice(
          -4096,
        )}`,
      );
    } else {
      warnings += Number(WARNING_SUMMARY.exec(output)?.[1] ?? 0);
    }
  };
  await options.groups.reduce(
    async (previous, group) => runGroup(group, previous),
    Promise.resolve(),
  );
  if (enforceMaxWarnings !== undefined && warnings > enforceMaxWarnings) {
    process.stdout.write(
      `${options.command}: ${warnings} warnings exceed the --max-warnings limit of ${enforceMaxWarnings}\n`,
    );
    status ??= 1;
  }
  if (failure) {
    throw failure;
  }
  if (status !== undefined) {
    throw new ExitCodeError(status, options.command);
  }
}

/**
 * Resolves, groups and lints package directories in as few root-level
 * Oxlint processes as their configs allow. Packages whose config cannot be
 * loaded are declined to per-package dispatch, where the error is reported
 * the same way as for a plain `repo run lint`. Returns the directories
 * that were not linted.
 *
 * `resolved` lets a caller that already resolved the lint options of the
 * directories pass them in, so a run resolves each package's config once.
 */
export async function lintDirs(options: {
  dirs: string[];
  lintOptions: LintOptions;
  command: string;
  signal?: AbortSignal;
  resolved?: ResolvedLintTargets;
}): Promise<{ declined: DeclinedLintTarget[] }> {
  const targets = options.resolved ?? (await resolveLintOptions(options.dirs));
  // The caller may pass a pre-resolved superset of these dirs, so only
  // the outcomes of the requested dirs are returned
  const dirs = new Set(options.dirs);
  const { groups, declined } = groupDirsByLintOptions({
    dirs: options.dirs,
    resolved: targets.resolved,
  });
  if (groups.length > 0) {
    await executeLintGroups({
      command: options.command,
      groups,
      lintOptions: options.lintOptions,
      ...(options.signal ? { signal: options.signal } : {}),
    });
  }
  return {
    declined: [
      ...targets.declined.filter(entry => dirs.has(entry.dir)),
      ...declined,
      // A package whose config cannot be loaded is run per package, where
      // the error is reported the same way as for a plain `repo run lint`
      ...targets.errors
        .filter(entry => dirs.has(entry.dir))
        .map(entry => ({
          dir: entry.dir,
          reason: 'the Oxlint configuration could not be loaded',
        })),
    ],
  };
}

/**
 * Lints the given packages from the repository root, in as few Oxlint
 * processes as their configs allow. Returns the directories that could not
 * join a root-level run, so that the caller runs their package command
 * instead.
 */
export async function runRepoLintBatch(options: {
  dirs: string[];
  flagValues: Record<string, unknown>;
  command: string;
  signal: AbortSignal;
}): Promise<{ declined: DeclinedLintTarget[] }> {
  // Flag validation runs before anything else, so an unknown flag fails
  // loudly even when every package ends up declined to per-package dispatch
  const lintOptions = lintOptionsFromFlagValues(options.flagValues);
  return lintDirs({
    command: options.command,
    dirs: options.dirs,
    lintOptions,
    signal: options.signal,
  });
}
