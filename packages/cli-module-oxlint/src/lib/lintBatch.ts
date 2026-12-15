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
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { targetPaths } from '@backstage/cli-common';
import type { CliRepoRunBatchResult } from '@backstage/cli-node';
import { CONFIG_NAMES, resolveOxlintBin, resolveOxlintConfig } from './oxlint';
import {
  attributeDiagnostics,
  evaluatePackage,
  parseOxlintJsonReport,
} from './oxlintJsonReport';
import type { OxlintDiagnostic } from './oxlintJsonReport';

/**
 * The config files that a root-level Oxlint process discovers as nested
 * configs. Oxlint does not discover `.oxlintrc.js`, and `oxlint.config.ts`
 * does not load cleanly without a module type, so packages that use them
 * are linted per package.
 */
const NESTED_CONFIG_NAMES = new Set([
  '.oxlintrc.json',
  '.oxlintrc.jsonc',
  'oxlint.config.mts',
]);

/** The script arguments that a batch maps to root-level process flags */
const SUPPORTED_SCRIPT_ARGS = new Set(['--type-aware']);

/** The flags of a root-level process, shared by the packages of a group */
export interface LintGroupFlags {
  typeAware: boolean;
}

/** Loads a JavaScript or TypeScript config module, for its default export */
export type ConfigModuleLoader = (path: string) => Promise<unknown>;

/** The output of a root-level Oxlint process */
export interface OxlintProcessResult {
  code: number;
  stdout: string;
  stderr: string;
}

/** Runs Oxlint with the given arguments from the repository root */
export type OxlintRunner = (options: {
  args: string[];
  cwd: string;
  signal: AbortSignal;
}) => Promise<OxlintProcessResult>;

const loadConfigModule: ConfigModuleLoader = async path => {
  const mod: unknown = await import(pathToFileURL(path).href);
  return typeof mod === 'object' && mod !== null && 'default' in mod
    ? mod.default
    : mod;
};

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function readConfig(
  configPath: string,
  loadModule: ConfigModuleLoader,
): Promise<unknown> {
  if (configPath.endsWith('.mts')) {
    return loadModule(configPath);
  }
  return JSON.parse(readFileSync(configPath, 'utf8'));
}

/**
 * Checks that the config of a package applies to it in the same way when
 * a root-level process discovers it as a nested config, as when a
 * package-local process is given it with `-c`. Returns why not, if not.
 */
export async function checkNestedConfig(options: {
  dir: string;
  loadModule?: ConfigModuleLoader;
}): Promise<string | undefined> {
  const { dir, loadModule = loadConfigModule } = options;
  let configPath: string | undefined;
  try {
    configPath = resolveOxlintConfig(dir);
  } catch (error) {
    return `its Oxlint config cannot be resolved, ${errorMessage(error)}`;
  }
  if (!configPath) {
    return 'it has no Oxlint config';
  }
  if (dirname(configPath) !== resolve(dir)) {
    return `its Oxlint config is not in the package directory, but ${relative(
      targetPaths.rootDir,
      configPath,
    )}`;
  }
  const name = basename(configPath);
  if (!NESTED_CONFIG_NAMES.has(name)) {
    return `${name} is not discovered by nested config`;
  }
  // JSONC is left to Oxlint itself, which rejects root-only options in a
  // nested config, in which case the group is declined as a whole
  if (name.endsWith('.jsonc')) {
    return undefined;
  }
  let config: unknown;
  try {
    config = await readConfig(configPath, loadModule);
  } catch (error) {
    return `its Oxlint config cannot be loaded, ${errorMessage(error)}`;
  }
  if (!isRecord(config)) {
    return 'its Oxlint config is not an object';
  }
  // Every Oxlint option is root-only, and a nested config with any of them
  // fails to load
  if (isRecord(config.options)) {
    const rootOnly = Object.keys(config.options).filter(
      key => isRecord(config.options) && config.options[key] !== undefined,
    );
    if (rootOnly.length > 0) {
      return `config sets root-only option ${rootOnly.join(', ')}`;
    }
  }
  return undefined;
}

/**
 * The flags that the script arguments of a package ask for, or why they
 * cannot be mapped onto a root-level process.
 */
export function groupFlagsOf(
  scriptArgs: string[],
): LintGroupFlags | { reason: string } {
  // Type checking reports the TypeScript diagnostics of the program that a
  // file is part of, and a root process can build a different program for
  // a file than a package process, for example with global declarations
  // from other packages, so its diagnostics can differ
  if (scriptArgs.includes('--type-check')) {
    return {
      reason:
        'its script passes --type-check, whose TypeScript diagnostics can differ in a root process',
    };
  }
  const unsupported = scriptArgs.filter(arg => !SUPPORTED_SCRIPT_ARGS.has(arg));
  if (unsupported.length > 0) {
    return {
      reason: `its script passes ${unsupported.join(
        ' ',
      )}, which a batch does not support`,
    };
  }
  return { typeAware: scriptArgs.includes('--type-aware') };
}

const runOxlintProcess: OxlintRunner = async ({ args, cwd, signal }) =>
  new Promise((resolvePromise, reject) => {
    const child = spawn(process.execPath, [resolveOxlintBin(), ...args], {
      cwd,
      signal,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', (data: string) => {
      stdout += data;
    });
    child.stderr.setEncoding('utf8').on('data', (data: string) => {
      stderr += data;
    });
    child.once('error', reject);
    child.once('close', (code, signalName) => {
      if (signalName) {
        reject(new Error(`Oxlint was killed by ${signalName}`));
        return;
      }
      resolvePromise({ code: code ?? 1, stderr, stdout });
    });
  });

/** Why a root-level process cannot be trusted, for a declined group */
function crashReason(stderr: string, cause: string): string {
  const firstLine = stderr
    .split(/\r?\n/)
    .find(line => line.trim())
    ?.trim();
  return `root Oxlint process failed: ${firstLine ?? cause}`;
}

/**
 * Lints one group of packages from the repository root with a JSON report,
 * and returns the diagnostics of each package, or a reason to decline the
 * group when the process failed or its report cannot be attributed.
 */
async function lintGroup(options: {
  dirs: string[];
  allDirs: string[];
  flags: LintGroupFlags;
  fix: boolean;
  signal: AbortSignal;
  runOxlint: OxlintRunner;
}): Promise<Map<string, OxlintDiagnostic[]> | { reason: string }> {
  const { dirs, flags } = options;
  const args = [
    '--format',
    'json',
    '--no-error-on-unmatched-pattern',
    ...(options.fix ? ['--fix'] : []),
    ...(flags.typeAware ? ['--type-aware'] : []),
    ...dirs,
  ];
  let result: OxlintProcessResult;
  try {
    result = await options.runOxlint({
      args,
      cwd: targetPaths.rootDir,
      signal: options.signal,
    });
  } catch (error) {
    if (options.signal.aborted) {
      throw error;
    }
    return {
      reason: crashReason('', errorMessage(error)),
    };
  }
  // Exit code 1 means findings, which the report lists; anything else is a
  // failure that the report cannot be trusted for
  if (result.code !== 0 && result.code !== 1) {
    return {
      reason: crashReason(result.stderr, `exited with code ${result.code}`),
    };
  }
  try {
    return attributeDiagnostics({
      allDirs: options.allDirs,
      diagnostics: parseOxlintJsonReport(result.stdout),
      groupDirs: dirs,
      rootDir: targetPaths.rootDir,
    });
  } catch (error) {
    return {
      reason: crashReason(result.stderr, errorMessage(error)),
    };
  }
}

/**
 * Lints the given packages from the repository root, with one Oxlint
 * process with and one without the `--type-aware` script flag, and reports a
 * result for each package. Packages whose config or script cannot be
 * honoured by a root-level process, and the packages of a group whose
 * process failed, are declined, so that they are linted per package.
 */
export async function runLintBatch(options: {
  dirs: string[];
  scriptArgs: Record<string, string[]>;
  flagValues: Record<string, unknown>;
  signal: AbortSignal;
  report: (result: CliRepoRunBatchResult) => void;
  message: (text: string) => void;
  runOxlint?: OxlintRunner;
  loadModule?: ConfigModuleLoader;
}): Promise<void> {
  const { dirs, report, signal } = options;
  const fix = options.flagValues.fix === true;
  const maxWarnings =
    typeof options.flagValues.maxWarnings === 'number'
      ? options.flagValues.maxWarnings
      : undefined;

  // A config at the root is the root config of a root-level process, and
  // its options and rules would apply to every package
  const rootConfig = CONFIG_NAMES.find(name =>
    existsSync(join(targetPaths.rootDir, name)),
  );
  if (rootConfig) {
    for (const dir of dirs) {
      report({
        dir,
        reason: `the repository root has ${rootConfig}, which a root Oxlint process would apply to every package`,
        status: 'decline',
      });
    }
    return;
  }

  const groups = new Map<string, { flags: LintGroupFlags; dirs: string[] }>();
  const checks = await Promise.all(
    dirs.map(async dir => ({
      dir,
      reason: await checkNestedConfig({
        dir: resolve(targetPaths.rootDir, dir),
        loadModule: options.loadModule,
      }),
    })),
  );
  for (const { dir, reason } of checks) {
    if (reason) {
      report({ dir, reason, status: 'decline' });
      continue;
    }
    const flags = groupFlagsOf(options.scriptArgs[dir] ?? []);
    if ('reason' in flags) {
      report({ dir, reason: flags.reason, status: 'decline' });
      continue;
    }
    const key = String(flags.typeAware);
    let group = groups.get(key);
    if (!group) {
      group = { dirs: [], flags };
      groups.set(key, group);
    }
    group.dirs.push(dir);
  }

  const lintAndReport = async (group: {
    flags: LintGroupFlags;
    dirs: string[];
  }) => {
    if (signal.aborted) {
      return;
    }
    const outcome = await lintGroup({
      allDirs: dirs,
      dirs: group.dirs,
      fix,
      flags: group.flags,
      runOxlint: options.runOxlint ?? runOxlintProcess,
      signal,
    });
    if ('reason' in outcome) {
      options.message(
        `${group.dirs.length} package(s) are linted per package instead, the ${outcome.reason}`,
      );
      for (const dir of group.dirs) {
        report({ dir, reason: outcome.reason, status: 'decline' });
      }
      return;
    }
    for (const [dir, diagnostics] of outcome) {
      report(evaluatePackage({ diagnostics, dir, maxWarnings }));
    }
  };
  // Groups run one after another, since each process already uses every
  // CPU, and the results of a group are reported as soon as it is done
  let chain = Promise.resolve();
  for (const group of groups.values()) {
    chain = chain.then(async () => lintAndReport(group));
  }
  await chain;
}
