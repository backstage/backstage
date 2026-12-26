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
  // Packages with a config-level threshold never join the batch, so the
  // groups carry no threshold of their own.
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
      // A run-level threshold applies across all groups; the groups
      // themselves never carry a config-level one, because a package with
      // its own budget is declined to per-package dispatch
      const groupFlags = lintFlagOptions(group);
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
 * that were not linted, and the failure of the batched run when there was
 * one: the declined directories are dispatched per package first, and the
 * failure is rethrown afterwards so that it still fails the run.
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
}): Promise<{
  declined: DeclinedLintTarget[];
  error?: Error;
}> {
  const targets = options.resolved ?? (await resolveLintOptions(options.dirs));
  // The caller may pass a pre-resolved superset of these dirs, so only
  // the outcomes of the requested dirs are returned
  const dirs = new Set(options.dirs);
  const { groups, declined } = groupDirsByLintOptions({
    dirs: options.dirs,
    resolved: targets.resolved,
  });
  let error: Error | undefined;
  if (groups.length > 0) {
    try {
      await executeLintGroups({
        command: options.command,
        groups,
        lintOptions: options.lintOptions,
        ...(options.signal ? { signal: options.signal } : {}),
      });
    } catch (error_) {
      // The declined packages still run per package; the batched failure
      // is reported after their runs, by the caller that rethrows it
      error = error_ instanceof Error ? error_ : new Error(String(error_));
    }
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
    error,
  };
}

/**
 * Lints the given packages from the repository root, in as few Oxlint
 * processes as their configs allow. Returns the directories that could not
 * join a root-level run, so that the caller runs their package command
 * instead. A failure of the root-level run throws only after those
 * per-package runs, through an error that also carries the declined
 * directories.
 */
export async function runRepoLintBatch(options: {
  dirs: string[];
  flagValues: Record<string, unknown>;
  command: string;
  signal: AbortSignal;
}): Promise<string[]> {
  // Flag validation runs before anything else, so an unknown flag fails
  // loudly even when every package ends up declined to per-package dispatch
  const lintOptions = lintOptionsFromFlagValues(options.flagValues);
  const { declined, error } = await lintDirs({
    command: options.command,
    dirs: options.dirs,
    lintOptions,
    signal: options.signal,
  });
  if (error) {
    // The run target dispatches the declined packages per package before
    // this error surfaces, honoring the declined directories it carries
    const failure = error as Error & { declined?: string[] };
    failure.declined = declined.map(entry => entry.dir);
    throw failure;
  }
  return declined.map(entry => entry.dir);
}
