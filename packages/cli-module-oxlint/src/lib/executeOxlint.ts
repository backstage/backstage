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

import { spawn } from 'node:child_process';
import { ExitCodeError } from '@backstage/cli-common';
import { formatList } from './formatList';
import { resolveOxlintBin, resolveOxlintConfig } from './oxlint';

export interface OxlintTarget {
  configDir: string;
  directories: string[];
  /**
   * Fail when the target produces more than this number of warnings.
   * Takes the strictest of the per-target and per-invocation values.
   */
  maxWarnings?: number;
}

export interface OxlintExecutionOptions {
  targets: OxlintTarget[];
  cwd: string;
  /** Command name used in error messages, for example `package lint`. */
  command: string;
  /** Explicit configuration path; overrides config discovery. */
  config?: string;
  fix?: boolean;
  /**
   * Apply auto-fixable suggestions. May change program behavior, so this is
   * strictly opt-in.
   */
  fixSuggestions?: boolean;
  /**
   * Apply fixes and suggestions that Oxlint considers dangerous.
   */
  fixDangerously?: boolean;
  /**
   * Fail if more than this number of warnings are reported. `-1` allows
   * warnings. Defaults to oxlint's own default of no limit.
   */
  maxWarnings?: number;
  /** Run type-aware rules, passing `--type-aware` to Oxlint. */
  typeAware?: boolean;
  /** Run type checking, passing `--type-check` to Oxlint. */
  typeCheck?: boolean;
  /** Make warnings produce a non-zero exit code, passing `--deny-warnings`. */
  denyWarnings?: boolean;
  /**
   * Report unused disable directives, passing
   * `--report-unused-disable-directives-severity=<value>` for a string or
   * `--report-unused-disable-directives` for `true`.
   */
  reportUnusedDisableDirectives?: string | boolean;
  /**
   * The output format to pass to `--format`, for callers that parse the
   * report. The default format prints a `Found N warnings and M errors.`
   * summary line only when it is requested explicitly over a pipe.
   */
  format?: string;
  /**
   * Let Oxlint discover a nested config for each linted file instead of
   * passing an explicit config, which is how a root-level repository run
   * works. Targets then need no config of their own.
   */
  nestedConfig?: boolean;
  /**
   * Print the resolved configuration instead of linting.
   */
  printConfig?: boolean;
  /**
   * Receives Oxlint's stdout while it is also written through to the
   * terminal, for callers that aggregate results across processes.
   */
  onStdout?: (data: string) => void;
  /** Like {@link onStdout}, for Oxlint's stderr. */
  onStderr?: (data: string) => void;
  /** Kills Oxlint when the signal is aborted, for interruptible runs. */
  signal?: AbortSignal;
  oxlintBin?: string;
}

interface ResolvedTarget {
  target: OxlintTarget;
  configPath: string | undefined;
}

function resolveTargetConfig(
  target: OxlintTarget,
  options: Pick<OxlintExecutionOptions, 'config' | 'nestedConfig'>,
): ResolvedTarget {
  return {
    target,
    // An explicit `-c` points Oxlint at one root config and disables its
    // nested discovery, so a nested run never discovers and never passes one
    configPath:
      options.config ??
      (options.nestedConfig
        ? undefined
        : resolveOxlintConfig(target.configDir)),
  };
}

function makeArgs(
  resolved: ResolvedTarget,
  options: OxlintExecutionOptions,
): string[] {
  const args: string[] = [];
  const configPath = options.config ?? resolved.configPath;
  if (configPath) {
    args.push('-c', configPath);
  }
  if (options.printConfig) {
    args.push('--print-config');
    return args;
  }
  // Exiting zero on an empty selection keeps the repository hook resilient
  // To commits whose staged files are all ignored.
  args.push('--no-error-on-unmatched-pattern');
  if (options.fix) {
    args.push('--fix');
  }
  if (options.fixSuggestions) {
    args.push('--fix-suggestions');
  }
  if (options.fixDangerously) {
    args.push('--fix-dangerously');
  }
  // Takes the strictest of the per-target and per-invocation values: the
  // smallest non-negative limit wins, and any negative value (no limit)
  // only applies when no non-negative limit is set
  const warningLimits = [
    resolved.target.maxWarnings,
    options.maxWarnings,
  ].filter((value): value is number => value !== undefined);
  const finiteLimits = warningLimits.filter(value => value >= 0);
  let maxWarnings: number | undefined;
  if (finiteLimits.length > 0) {
    maxWarnings = Math.min(...finiteLimits);
  } else if (warningLimits.length > 0) {
    maxWarnings = -1;
  }
  if (maxWarnings !== undefined) {
    args.push('--max-warnings', String(maxWarnings));
  }
  if (options.typeAware) {
    args.push('--type-aware');
  }
  if (options.typeCheck) {
    args.push('--type-check');
  }
  if (options.denyWarnings) {
    args.push('--deny-warnings');
  }
  if (typeof options.reportUnusedDisableDirectives === 'string') {
    args.push(
      `--report-unused-disable-directives-severity=${options.reportUnusedDisableDirectives}`,
    );
  } else if (options.reportUnusedDisableDirectives) {
    args.push('--report-unused-disable-directives');
  }
  if (options.format) {
    args.push('--format', options.format);
  }
  args.push(...resolved.target.directories);
  return args;
}

async function runOxlint(
  resolved: ResolvedTarget,
  options: OxlintExecutionOptions,
  oxlintBin: string,
): Promise<number> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(
      process.execPath,
      [oxlintBin, ...makeArgs(resolved, options)],
      {
        cwd: options.cwd,
        // Oxlint formats its own output and parallelizes work itself; it
        // only needs its streams passed through. Merging reports is not
        // possible in this module, so each package streams its own. Callers
        // that aggregate output get it piped and written through — piped
        // per stream, so an unpiped stream never fills up unread
        stdio: [
          'inherit',
          options.onStdout ? 'pipe' : 'inherit',
          options.onStderr ? 'pipe' : 'inherit',
        ],
      },
    );
    if (options.onStdout && child.stdout) {
      child.stdout.on('data', (data: Buffer) => {
        process.stdout.write(data);
        options.onStdout!(data.toString());
      });
    }
    if (options.onStderr && child.stderr) {
      child.stderr.on('data', (data: Buffer) => {
        process.stderr.write(data);
        options.onStderr!(data.toString());
      });
    }
    if (options.signal) {
      const onAbort = () => child.kill();
      const { signal } = options;
      if (signal.aborted) {
        onAbort();
      } else {
        signal.addEventListener('abort', onAbort);
        child.once('close', () => signal.removeEventListener('abort', onAbort));
      }
    }
    child.once('error', reject);
    child.once('close', (code, signal) => {
      if (signal) {
        reject(new Error(`${options.command}: Oxlint was killed by ${signal}`));
        return;
      }
      resolvePromise(code ?? 1);
    });
  });
}

export async function executeOxlint(
  options: OxlintExecutionOptions,
): Promise<void> {
  const oxlintBin = options.oxlintBin ?? resolveOxlintBin();
  // Resolve every config before spawning so that one bad package cannot
  // Leave earlier ones half linted.
  const resolved = options.targets.map(target =>
    resolveTargetConfig(target, options),
  );
  const unconfigured = resolved
    .filter(entry => !entry.configPath)
    .map(entry => entry.target.configDir);
  if (!options.nestedConfig && unconfigured.length) {
    throw new Error(
      `No Oxlint config file found for ${
        unconfigured.length
      } target(s): ${formatList(unconfigured, dir => dir)}`,
    );
  }

  // Targets run in parallel; each streams its own report. Wait for all of
  // them before deciding: one target crashing or hanging must not cut the
  // other reports short, and a failed spawn fails the command rather than
  // folding into an exit code. A crash beats a nonzero exit code; otherwise
  // the first nonzero exit code in target order decides the overall status.
  const results = await Promise.allSettled(
    resolved.map(async entry => runOxlint(entry, options, oxlintBin)),
  );
  const rejection = results.find(
    (result): result is PromiseRejectedResult => result.status === 'rejected',
  );
  if (rejection) {
    throw rejection.reason;
  }
  const status = results.reduce(
    (current, result) =>
      current === 0 && result.status === 'fulfilled' ? result.value : current,
    0,
  );
  if (status !== 0) {
    throw new ExitCodeError(status);
  }
}
