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
  tsconfig?: string;
  init?: boolean;
  allow?: string[];
  warn?: string[];
  deny?: string[];
  disableUnicornPlugin?: boolean;
  disableOxcPlugin?: boolean;
  disableTypescriptPlugin?: boolean;
  importPlugin?: boolean;
  reactPlugin?: boolean;
  jsdocPlugin?: boolean;
  jestPlugin?: boolean;
  vitestPlugin?: boolean;
  jsxA11yPlugin?: boolean;
  nextjsPlugin?: boolean;
  reactPerfPlugin?: boolean;
  promisePlugin?: boolean;
  nodePlugin?: boolean;
  vuePlugin?: boolean;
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
  ignorePath?: string;
  ignorePattern?: string[];
  noIgnore?: boolean;
  quiet?: boolean;
  denyWarnings?: boolean;
  /**
   * Fail if more than this number of warnings are reported. `-1` allows
   * warnings. Defaults to oxlint's own default of no limit.
   */
  maxWarnings?: number;
  /**
   * Use a specific output format, one of oxlint's native formats, for
   * example `unix`, `stylish`, `json`, `sarif`, `agent`, or `github`.
   */
  format?: string;
  /** Debug output, for example `files` or `timings`. */
  debug?: string;
  silent?: boolean;
  threads?: number;
  reportUnusedDisableDirectives?: boolean;
  reportUnusedDisableDirectivesSeverity?: string;
  /** List all currently registered rules. */
  rules?: boolean;
  disableNestedConfig?: boolean;
  /**
   * Enable type-aware rules. Overrides the `options.typeAware` setting from
   * the configuration file when both are set.
   */
  typeAware?: boolean;
  /**
   * Enable type checking. Overrides the `options.typeCheck` setting from the
   * configuration file when both are set.
   */
  typeCheck?: boolean;
  /**
   * Print the resolved configuration instead of linting. Only
   * config-related options are forwarded in this mode.
   */
  printConfig?: boolean;
  /** Start the language server. Only config options are forwarded in this mode. */
  lsp?: boolean;
  oxlintBin?: string;
}

interface ResolvedTarget {
  target: OxlintTarget;
  configPath: string | undefined;
}

function resolveTargetConfig(
  target: OxlintTarget,
  explicitConfig?: string,
): ResolvedTarget {
  return {
    target,
    configPath: explicitConfig ?? resolveOxlintConfig(target.configDir),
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
  // to commits whose staged files are all ignored.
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
  const maxWarnings = resolved.target.maxWarnings ?? options.maxWarnings;
  if (maxWarnings !== undefined) {
    args.push('--max-warnings', String(maxWarnings));
  }
  args.push(...resolved.target.directories);
  return args;
}

function runOxlint(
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
        // possible in this module, so each package streams its own.
        stdio: ['inherit', 'inherit', 'inherit'],
      },
    );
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
  // leave earlier ones half linted.
  const resolved = options.targets.map(target =>
    resolveTargetConfig(target, options.config),
  );
  const unconfigured = resolved
    .filter(entry => !entry.configPath)
    .map(entry => entry.target.configDir);
  if (unconfigured.length) {
    const shown = unconfigured.slice(0, 5).join(', ');
    const rest = unconfigured.length - 5;
    throw new Error(
      `No Oxlint config file found for ${
        unconfigured.length
      } target(s): ${shown}${rest > 0 ? ` (and ${rest} more)` : ''}`,
    );
  }

  let status = 0;
  for (const entry of resolved) {
    // Repository runs dispatch per package; targets here are sequential.
    const code = await runOxlint(entry, options, oxlintBin);
    if (code !== 0) {
      status = code;
    }
  }
  if (status !== 0) {
    throw new ExitCodeError(status);
  }
}
