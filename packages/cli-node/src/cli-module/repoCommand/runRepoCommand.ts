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

import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import chokidar from 'chokidar';
import { ExitCodeError, run, targetPaths } from '@backstage/cli-common';
import { Lockfile, PackageGraph } from '../../monorepo';
import type { BackstagePackage } from '../../monorepo';
import { SuccessCache } from '../../cache';
import { createPackageHasher } from './packageHash';
import { InputError, isError } from '@backstage/errors';
import type { CliCommandContext } from '../types';
import { RunInterrupt } from './interrupt';
import { createReporter } from './reporter';
import type {
  MergedRunTarget,
  PackageStatus,
  RunReporter,
  SelectedPackage,
} from './types';
import type { CliRepoRunBatchResult, CliRepoRunOptions } from '../types';
import { selectVariant } from '../resolveCommandVariant';
import { formatForwardArgs, parseRepoArgs } from './parseRepoArgs';
import { GitUtils } from '../../git';
import {
  expandToDependents,
  matchPackages,
  buildPackageMatchers,
  findPackageOwner,
  selectPackages,
} from './selectPackages';

const DEBOUNCE_MS = 200;

/** Output and cache directories that never trigger a re-run */
const IGNORED_WATCH_PATHS =
  /(^|[/\\])(node_modules|dist|dist-types|coverage|\.cache|\.turbo|\.git)([/\\]|$)/;

/** Bounds the number of Git processes, as a branch switch can touch thousands of files */
const gitIgnoreSlots = {
  free: 8,
  waiting: new Array<() => void>(),
  async acquire() {
    if (this.free > 0) {
      this.free -= 1;
      return;
    }
    await new Promise<void>(resolve => this.waiting.push(resolve));
  },
  release() {
    const next = this.waiting.shift();
    if (next) {
      next();
    } else {
      this.free += 1;
    }
  },
};

/** Checks all changed paths together against the current Git ignore rules. */
async function ignoredFiles(files: string[]): Promise<Set<string>> {
  if (files.length === 0) return new Set();
  await gitIgnoreSlots.acquire();
  try {
    const result = spawnSync('git', ['check-ignore', '-z', '--stdin'], {
      cwd: targetPaths.resolveRoot(),
      input: `${files.join('\0')}\0`,
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    });
    return new Set(
      result.status === 0 ? result.stdout.split('\0').filter(Boolean) : [],
    );
  } finally {
    gitIgnoreSlots.release();
  }
}

/**
 * A `--watch` session. The watcher is started before the initial run, so
 * that edits made while it is running are queued and re-run afterwards.
 */
function createWatchSession(options: {
  /** All packages, used to map changed files to their owning package */
  packages: Array<{ pkg: BackstagePackage }>;
  /** Files that affect every package, a change re-runs the whole selection */
  sharedFiles: string[];
  /** Reads the current scope and graph again, so that re-runs see edited manifests, scripts and dependency ranges */
  getScope: () => Promise<{
    scope: SelectedPackage[];
    graph: PackageGraph;
    packages: BackstagePackage[];
  }>;
  target: RunRepoOptions;
  settings: RunSettings;
  includeDependents: boolean;
  interrupt: RunInterrupt;
}) {
  const {
    packages,
    sharedFiles,
    getScope,
    target,
    settings,
    includeDependents,
    interrupt,
  } = options;
  const cacheDir = settings.successCache?.cacheDir;
  const pending = new Set<string>();
  // True when a shared file changed, meaning every package is re-run
  let runAll = false;
  let matchers = buildPackageMatchers(packages);
  let timer: NodeJS.Timeout | undefined;
  // True while a run is in flight, including the initial run
  let running = true;

  // Shared file changes do not add to `pending`, but are work all the same
  const hasWork = () => pending.size > 0 || runAll;

  function scheduleFlush() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      flush().catch(error => {
        process.stderr.write(
          `Failed to re-run packages: ${error.stack ?? error}\n`,
        );
      });
    }, DEBOUNCE_MS);
  }

  async function flush() {
    timer = undefined;
    if (running) {
      return;
    }
    running = true;
    try {
      while (hasWork()) {
        const changedFiles = Array.from(pending);
        const all = runAll;
        runAll = false;
        pending.clear();
        const ignored = await ignoredFiles(changedFiles);
        const { scope, graph, packages: freshPackages } = await getScope();
        const freshMatchers = buildPackageMatchers(
          freshPackages.map(pkg => ({ pkg })),
        );
        const changedNames = new Set<string>();
        let manifestChanged = false;
        for (const file of changedFiles) {
          if (!ignored.has(file)) {
            const owner =
              findPackageOwner(file, freshMatchers) ??
              findPackageOwner(file, matchers);
            if (owner) {
              if (path.basename(file) === 'package.json')
                manifestChanged = true;
              changedNames.add(owner.name);
            }
          }
        }
        matchers = freshMatchers;
        const toRun =
          all || manifestChanged
            ? scope
            : expandToDependents({
                selected: scope,
                graph,
                changedNames: Array.from(changedNames),
                includeDependents,
              });
        if (toRun.length === 0) {
          continue;
        }
        // The success cache hashes through the graph, so it needs the
        // refreshed one to see dependency edges added since the start
        const runSettings: RunSettings = settings.successCache
          ? { ...settings, successCache: { ...settings.successCache, graph } }
          : settings;
        const failed = await runPackages(toRun, target, runSettings, interrupt);
        if (failed.length > 0) {
          interrupt.markFailed();
          reportFailures(failed);
        }
      }
    } finally {
      running = false;
      if (hasWork()) {
        scheduleFlush();
      }
    }
  }

  const watcher = chokidar.watch([targetPaths.resolveRoot(), ...sharedFiles], {
    ignored: (file: string) =>
      IGNORED_WATCH_PATHS.test(file) ||
      (cacheDir !== undefined &&
        (file === cacheDir || file.startsWith(cacheDir + path.sep))),
    ignoreInitial: true,
  });
  const ready = new Promise<void>((resolve, reject) => {
    watcher.once('ready', () => resolve());
    watcher.once('error', reject);
  });
  watcher.on('all', (_event, file) => {
    if (sharedFiles.includes(file)) {
      runAll = true;
      scheduleFlush();
      return;
    }
    // Unknown package manifests can introduce new workspaces. Other files
    // only matter once their owning package is known.
    if (
      !findPackageOwner(file, matchers) &&
      path.basename(file) !== 'package.json'
    ) {
      return;
    }
    pending.add(file);
    scheduleFlush();
  });

  return {
    /** Resolves once the watcher has finished its initial scan */
    ready,
    /** Marks the initial run as finished, flushing anything that was queued */
    initialRunFinished() {
      running = false;
      if (hasWork()) {
        scheduleFlush();
      }
    },
    /** Never resolves, the watch runs until the process is interrupted */
    waitForInterrupt(): Promise<never> {
      return new Promise<never>(() => {});
    },
  };
}

interface RunSettings {
  concurrency: number;
  /** True in `--watch` mode, which never runs a batch */
  watch: boolean;
  verbose: boolean;
  /** Parsed values of the flags that the target declares */
  flagValues: Record<string, unknown>;
  successCache?: {
    cache: SuccessCache;
    graph: PackageGraph;
    /** Files that affect every package, such as the root package.json */
    sharedFiles: string[];
    targetName: string;
    /** Where the cache markers are written, which never counts as a change */
    cacheDir?: string;
  };
}

/** Treats `--maxWorkers` and `--max-workers` as the same flag */
function normalizeFlag(flag: string) {
  return flag.replace(/-/g, '').toLowerCase();
}

/**
 * Selects the variant of a target for a package, in the same way as for the
 * package command itself. One enabled variant is used, more than one is an
 * error, and none falls back to the variant without an `if` condition.
 */
async function resolveVariant(
  target: MergedRunTarget,
  pkg: SelectedPackage['pkg'],
): Promise<CliRepoRunOptions> {
  const context = { dir: pkg.dir, packageJson: pkg.packageJson };
  // Select from all command variants, including those without repoRun settings.
  const selected = await selectVariant({
    variants: target.commandVariants ?? target.variants,
    getContext: async () => context,
    subject: `Run target "${target.name}"`,
    enabledUnit: 'it',
    describe: variant => `"${variant.moduleName}"`,
  });
  if (!selected.options) {
    throw new InputError(
      `Run target "${target.name}" is not enabled for package "${pkg.packageJson.name}": the selected package command implementation ("${selected.moduleName}") does not declare a repo run target. Add \`repoRun\` to its registration, or adjust the \`if\` conditions so an implementation that does is selected.`,
    );
  }
  return selected.options;
}

type PackageHasher = ReturnType<typeof createPackageHasher>;

/** A package directory relative to the root, with forward slashes */
function relativeToRoot(dir: string) {
  return path
    .relative(targetPaths.resolveRoot(), dir)
    .split(path.sep)
    .join(path.posix.sep);
}

/** A uniform selection that a target may run as a single batch process */
interface BatchSelection {
  variant: CliRepoRunOptions & {
    batch: NonNullable<CliRepoRunOptions['batch']>;
  };
  shareable: SelectedPackage[];
}

/** The outcome of the batch eligibility check, with a fallback reason */
interface BatchEligibility {
  batch?: BatchSelection;
  /** Why the selection falls back to per-package dispatch */
  reason?: string;
}

/**
 * Picks the packages that a target may run in a single batch process: a
 * run that is not in `--watch` mode, where every selected package
 * resolves to the same command variant, that variant declares a `batch`
 * implementation and no `env` of its own, and the packages run the
 * package command through scripts without environment assignments. Any other selection falls back to per-package
 * dispatch, with a reason that names the cause.
 */
async function selectBatch(
  options: MergedRunTarget,
  selected: SelectedPackage[],
  settings: RunSettings,
): Promise<BatchEligibility> {
  if (settings.watch) {
    return { reason: 'the run is in watch mode' };
  }
  let variant: BatchSelection['variant'] | undefined;
  for (const item of selected) {
    let resolved: CliRepoRunOptions;
    try {
      resolved = await resolveVariant(options, item.pkg);
    } catch {
      // Not uniform: the per-package run reports the error for this package
      return { reason: 'the selection does not resolve to a single variant' };
    }
    if (!resolved.batch) {
      return {
        reason:
          'the selected implementation of the target declares no batch implementation',
      };
    }
    // A variant that declares `env` affects the success-cache keys of its
    // packages, which a batch run bypasses. An empty declaration has no
    // effect and must not disable batching
    if (resolved.env?.length) {
      return {
        reason:
          'the selected implementation of the target declares environment variables',
      };
    }
    // The batch stands in for the package command, so per-package args of
    // the variant cannot be honoured either
    if (resolved.packageArgs?.length) {
      return {
        reason:
          'the selected implementation of the target declares package arguments',
      };
    }
    if (resolved.workerArgs) {
      return {
        reason:
          'the selected implementation of the target declares worker arguments',
      };
    }
    if (variant && variant !== resolved) {
      return { reason: 'the selection is not uniform' };
    }
    variant = resolved as BatchSelection['variant'];
  }
  // Environment assignments in a script apply to the whole package
  // process, which a shared batch process cannot honour per package.
  // Script arguments are passed on, for the batch to accept or decline.
  const shareable = selected.filter(
    item => Object.keys(item.scriptEnv).length === 0,
  );
  if (shareable.length === 0) {
    return {
      reason:
        'every selected package adds environment assignments in its script',
    };
  }
  return { batch: { variant: variant!, shareable } };
}

/**
 * The arguments that give a package its share of the CPU budget, unless the
 * package script or a forwarded flag already sets the same flag, or one of
 * the variant's `workerFlags`.
 */
function workerArgs(
  variant: CliRepoRunOptions,
  item: SelectedPackage,
  forwardArgs: string[],
  workers: number,
): string[] {
  const args = variant.workerArgs?.(workers) ?? [];
  if (args.length === 0) {
    return [];
  }
  const flags = [args[0].split('=')[0], ...(variant.workerFlags ?? [])].map(
    normalizeFlag,
  );
  const alreadySet = [...item.scriptArgs, ...forwardArgs].some(arg =>
    flags.includes(normalizeFlag(arg.split('=')[0])),
  );
  return alreadySet ? [] : args;
}

function getScriptName(target: MergedRunTarget) {
  return target.packageCommand[target.packageCommand.length - 1];
}

/** Runs the packages of a batch selection, returning those it hands back */
async function runBatch(options: {
  batch: BatchSelection;
  target: MergedRunTarget;
  settings: RunSettings;
  interrupt: RunInterrupt;
  reporter: RunReporter;
  failed: string[];
  hashPackage?: PackageHasher;
  cacheEntries?: Set<string>;
  writeCache: (name: string, hash: string) => Promise<void>;
}): Promise<Set<SelectedPackage>> {
  const {
    batch,
    target,
    settings,
    interrupt,
    reporter,
    failed,
    hashPackage,
    cacheEntries,
    writeCache,
  } = options;
  const { variant } = batch;
  // Packages that are run per package after the batch
  const handBack = new Set<SelectedPackage>();
  // Package directories are passed to the batch relative to the root with
  // forward slashes, so that they work as command line arguments everywhere
  const toBatch = new Map<string, { item: SelectedPackage; hash?: string }>();
  const forwardArgs = formatForwardArgs(
    variant.flags ?? {},
    settings.flagValues,
  );
  for (const item of batch.shareable) {
    let hash: string | undefined;
    if (hashPackage) {
      try {
        // The same key as a per-package run, since a batched variant
        // declares no package or worker arguments of its own
        hash = await hashPackage(
          item,
          [...(variant.packageArgs ?? []), ...forwardArgs],
          variant.env,
        );
      } catch {
        // The per-package run hashes again and reports the failure
        handBack.add(item);
        continue;
      }
      if (cacheEntries?.has(hash)) {
        reporter.onSkipped(item.pkg.packageJson.name);
        continue;
      }
    }
    toBatch.set(relativeToRoot(item.pkg.dir), { item, hash });
  }
  if (toBatch.size === 0 || interrupt.interrupted) {
    return handBack;
  }

  for (const { item } of toBatch.values()) {
    reporter.onStart(item.pkg.packageJson.name);
  }
  reporter.message(
    `Running ${toBatch.size} package(s) of "${target.name}" in a single process`,
  );
  // Only the flags of the selected variant are passed on, with the values
  // that the run received; unset flags are omitted
  const flagValues: Record<string, unknown> = {};
  for (const key of Object.keys(variant.flags ?? {})) {
    const value = settings.flagValues[key];
    if (value !== undefined) {
      flagValues[key] = value;
    }
  }

  const reported = new Set<string>();
  const cacheWrites = new Array<Promise<void>>();
  // A result that breaks the contract is a bug in the batch, which fails
  // the run even if the batch catches the error thrown at it
  let contractError: Error | undefined;
  const report = (result: CliRepoRunBatchResult) => {
    // Once interrupted, the reporter has already labeled the packages
    if (interrupt.interrupted) {
      return;
    }
    const entry = toBatch.get(result.dir);
    let problem: string | undefined;
    if (!entry) {
      problem = `reported a directory that it was not given: ${result.dir}`;
    } else if (reported.has(result.dir)) {
      problem = `reported more than one result for ${result.dir}`;
    } else if (!['pass', 'fail', 'decline'].includes(result.status)) {
      problem = `reported an unknown status "${result.status}" for ${result.dir}`;
    }
    if (problem || !entry) {
      const error = new InputError(
        `The batch implementation of run target "${target.name}" ${problem}`,
      );
      contractError ??= error;
      throw error;
    }
    reported.add(result.dir);
    const name = entry.item.pkg.packageJson.name;
    if (result.status === 'decline') {
      handBack.add(entry.item);
      if (settings.verbose) {
        reporter.message(
          `${name}: declined by the batch, ${
            result.reason ?? 'no reason given'
          }`,
        );
      }
      return;
    }
    if (result.output) {
      reporter.onOutput(name, Buffer.from(result.output));
    }
    if (result.status === 'fail') {
      failed.push(name);
      interrupt.markFailed();
    }
    reporter.onFinish(
      name,
      result.status === 'pass' ? 'PASS' : 'FAIL',
      result.summary,
    );
    if (result.status === 'pass' && entry.hash) {
      cacheWrites.push(writeCache(name, entry.hash));
    }
  };

  let error: Error | undefined;
  // The batch stops the processes it started when the run is interrupted
  const abort = new AbortController();
  const stopAbort = interrupt.onInterrupt(() => abort.abort());
  try {
    await variant.batch({
      dirs: [...toBatch.keys()],
      scriptArgs: Object.fromEntries(
        Array.from(toBatch, ([dir, { item }]) => [dir, [...item.scriptArgs]]),
      ),
      flagValues,
      signal: abort.signal,
      report,
      message: text => {
        if (!interrupt.interrupted) {
          reporter.message(text);
        }
      },
    });
  } catch (e) {
    error = e as Error;
  } finally {
    stopAbort();
  }
  error = contractError ?? error;

  if (!interrupt.interrupted) {
    // A batch reports its own findings, so only errors that are not a plain
    // exit code from a batched process need to be pointed out
    if (error && (!isError(error) || error.name !== 'ExitCodeError')) {
      reporter.message(error.message);
    }
    // Packages without a result fail, whether or not the batch threw
    for (const [dir, { item }] of toBatch) {
      if (reported.has(dir)) {
        continue;
      }
      const name = item.pkg.packageJson.name;
      if (!error) {
        reporter.message(`${name}: the batch reported no result`);
      }
      failed.push(name);
      interrupt.markFailed();
      reporter.onFinish(name, 'FAIL');
    }
  }
  await Promise.all(cacheWrites);
  return handBack;
}

async function runPackages(
  selected: SelectedPackage[],
  options: MergedRunTarget,
  settings: RunSettings,
  interrupt: RunInterrupt,
): Promise<string[]> {
  const failed = new Array<string>();
  const reporter = createReporter({
    verbose: settings.verbose,
    isTTY: Boolean(process.stdout.isTTY),
    write: text => process.stdout.write(text),
  });
  const { batch, reason } = await selectBatch(options, selected, settings);
  if (!batch && reason && settings.verbose) {
    reporter.message(`Falling back to per-package dispatch: ${reason}`);
  }
  const cacheSettings = settings.successCache;
  const cacheEntries = cacheSettings
    ? await cacheSettings.cache.read()
    : undefined;
  const hashPackage = cacheSettings
    ? createPackageHasher({
        graph: cacheSettings.graph,
        // Loaded for each run, so that a watch run sees lockfile changes
        lockfile: await Lockfile.load(targetPaths.resolveRoot('yarn.lock')),
        sharedFiles: cacheSettings.sharedFiles,
        excludeDirs: cacheSettings.cacheDir ? [cacheSettings.cacheDir] : [],
        target: {
          name: cacheSettings.targetName,
          packageCommand: options.packageCommand,
          scriptName: getScriptName(options),
        },
      })
    : undefined;
  // Written right away so that progress is kept if the run is interrupted
  const writeCache = async (name: string, hash: string) => {
    try {
      await cacheSettings?.cache.write([hash]);
    } catch (cacheError) {
      // The package passed, so a cache failure must not abort the other
      // packages that are still running
      reporter.message(
        `${name}: Failed to write to the success cache, ${cacheError}`,
      );
    }
  };
  // The reporter and its interrupt listener start before the batch, so
  // that batched packages are part of the run's lifecycle: they appear in
  // the summary, and an interrupt during the batch labels them
  reporter.begin(selected.map(item => item.pkg.packageJson.name));
  const stopListening = interrupt.onInterrupt(() => reporter.interrupt());
  try {
    let perPackage = selected;
    if (batch) {
      const handBack = await runBatch({
        batch,
        target: options,
        settings,
        interrupt,
        reporter,
        failed,
        hashPackage,
        cacheEntries,
        writeCache,
      });
      // Packages the batch hands back are run per package, like the
      // packages that were never eligible for the batch
      const batched = new Set(batch.shareable);
      perPackage = selected.filter(
        item => !batched.has(item) || handBack.has(item),
      );
    }
    await runPerPackage({
      perPackage,
      options,
      settings,
      interrupt,
      reporter,
      failed,
      hashPackage,
      cacheEntries,
      writeCache,
    });
  } finally {
    stopListening();
    if (!interrupt.interrupted) {
      reporter.end();
    }
  }

  return failed;
}

async function runPerPackage(context: {
  perPackage: SelectedPackage[];
  options: MergedRunTarget;
  settings: RunSettings;
  interrupt: RunInterrupt;
  reporter: RunReporter;
  failed: string[];
  hashPackage?: PackageHasher;
  cacheEntries?: Set<string>;
  writeCache: (name: string, hash: string) => Promise<void>;
}) {
  const {
    perPackage,
    options,
    settings,
    interrupt,
    reporter,
    failed,
    hashPackage,
    cacheEntries,
    writeCache,
  } = context;
  // Packages run side by side, so each one only gets its share of the CPUs
  const packageWorkers = Math.max(
    1,
    Math.floor(
      os.cpus().length /
        Math.max(1, Math.min(settings.concurrency, perPackage.length)),
    ),
  );
  const runOne = async (item: SelectedPackage) => {
    const name = item.pkg.packageJson.name;
    const push = (data: Buffer) => reporter.onOutput(name, data);
    let error: Error | undefined;
    let untrack = () => {};
    let hash: string | undefined;
    let started = false;
    try {
      // A failure to hash only fails this package, so that the run can wind
      // down normally and other packages are not left running unattended
      // Only the flags declared by the variant of this package are forwarded
      const variant = await resolveVariant(options, item.pkg);
      const forwardArgs = formatForwardArgs(
        variant.flags ?? {},
        settings.flagValues,
      );
      const workers = workerArgs(variant, item, forwardArgs, packageWorkers);
      hash = await hashPackage?.(
        item,
        [...(variant.packageArgs ?? []), ...forwardArgs, ...workers],
        variant.env,
      );
      if (hash && cacheEntries?.has(hash)) {
        reporter.onSkipped(name);
        return;
      }
      reporter.onStart(name);
      started = true;
      const child = run(
        [
          process.execPath,
          process.argv[1],
          ...options.packageCommand,
          ...item.scriptArgs,
          ...(variant.packageArgs ?? []),
          ...forwardArgs,
          ...workers,
        ],
        {
          cwd: item.pkg.dir,
          env: item.scriptEnv,
          onStdout: push,
          onStderr: push,
          // Gives each package its own process group, so that it and any
          // workers it spawns can be killed together on interrupt
          detached: process.platform !== 'win32',
          stdio: ['ignore', 'pipe', 'pipe'],
        },
      );
      untrack = interrupt.track(child);
      await child.waitForExit();
    } catch (e) {
      error = e as Error;
      if (!interrupt.interrupted) {
        failed.push(name);
        // Recorded right away, so that an interrupt while other packages are
        // still running exits with code 1
        interrupt.markFailed();
      }
    }
    if (!started) {
      reporter.onStart(name);
    }
    // A child that was killed by a signal rejects with a SignalError, which
    // is a failure. Once an interrupt has been received the result is not
    // meaningful either way, so it is reported as interrupted.
    let status: PackageStatus = 'PASS';
    if (interrupt.interrupted) {
      status = 'INTERRUPTED';
    } else if (error) {
      status = 'FAIL';
    }
    if (
      error &&
      !interrupt.interrupted &&
      (!isError(error) || error.name !== 'ExitCodeError')
    ) {
      reporter.message(`${name}: ${error.message}`);
    }
    reporter.onFinish(name, status);
    untrack();
    if (hash && status === 'PASS') {
      await writeCache(name, hash);
    }
  };

  // A simple pool where each worker takes the next package until none are left
  const queue = [...perPackage];
  const workers = Array.from(
    { length: Math.max(1, Math.min(settings.concurrency, queue.length)) },
    async () => {
      while (!interrupt.interrupted) {
        const item = queue.shift();
        if (!item) {
          return;
        }
        await runOne(item);
      }
    },
  );
  await Promise.all(workers);
}

function reportFailures(failed: string[]) {
  if (failed.length > 0) {
    process.stdout.write(
      `\n${failed.length} package(s) failed:\n${failed
        .sort()
        .map(name => `  ${name}\n`)
        .join('')}`,
    );
  }
}

/** @internal */
export type RunRepoOptions = MergedRunTarget;

/** @internal */
export async function runRepoCommand(
  options: RunRepoOptions,
  context: CliCommandContext,
  interrupt: RunInterrupt = new RunInterrupt(),
): Promise<void> {
  const dispose = interrupt.install();
  try {
    await runRepoCommandInternal(options, context, interrupt);
  } finally {
    dispose();
  }
}

async function runRepoCommandInternal(
  options: RunRepoOptions,
  context: CliCommandContext,
  interrupt: RunInterrupt,
): Promise<void> {
  const flags = parseRepoArgs(context.args, context.info.usage, options.flags);
  if (!Number.isInteger(flags.concurrency) || flags.concurrency < 1) {
    throw new InputError(
      `Invalid --concurrency value, expected a positive integer but got ${flags.concurrency}`,
    );
  }
  // A change in a package can break the packages that depend on it
  const includeDependents = flags.includeDependents ?? true;
  const scriptName = getScriptName(options);

  const packages = await PackageGraph.listTargetPackages();
  const graph = PackageGraph.fromPackages(packages);
  const eligible = selectPackages({
    packages,
    packageCommand: options.packageCommand,
    scriptName,
  });

  if (eligible.length === 0) {
    process.stdout.write(
      `No packages have a "${scriptName}" script that runs "backstage-cli ${options.packageCommand.join(
        ' ',
      )}"\n`,
    );
    return;
  }

  // The scope is narrowed by the selectors, and is what the watcher
  // re-runs. A change to a package can break the packages that depend on it.
  let scoped = eligible;
  if (flags.packages.length > 0) {
    const { matched, unmatched } = matchPackages({
      selected: eligible,
      values: flags.packages,
      cwd: process.cwd(),
    });
    if (unmatched.length > 0) {
      throw new InputError(
        `No package with a "${scriptName}" script that runs "backstage-cli ${options.packageCommand.join(
          ' ',
        )}" matches ${unmatched.map(value => `"${value}"`).join(', ')}`,
      );
    }
    scoped = expandToDependents({
      selected: eligible,
      graph,
      changedNames: matched.map(({ pkg }) => pkg.packageJson.name),
      includeDependents,
    });
  }

  const rootDir = targetPaths.resolveRoot();
  const rootPackageJson = path.join(rootDir, 'package.json');
  const declaredShared = new Set<string>();
  for (const variant of options.variants) {
    for (const file of variant.options.sharedFiles ?? []) {
      declaredShared.add(file);
    }
  }
  const sharedFiles = [
    rootPackageJson,
    ...Array.from(declaredShared, file => path.resolve(rootDir, file)),
  ];

  // --since only limits the initial run, never the watch scope
  let selected = scoped;
  if (flags.since) {
    const [changed, changedFiles] = await Promise.all([
      graph.listChangedPackages({
        ref: flags.since,
        analyzeLockfile: true,
      }),
      GitUtils.listChangedFiles(flags.since),
    ]);
    const sharedPaths = new Set(
      sharedFiles.map(file =>
        path.relative(rootDir, file).split(path.sep).join(path.posix.sep),
      ),
    );
    if (changedFiles.some(file => sharedPaths.has(file))) {
      selected = scoped;
    } else {
      selected = expandToDependents({
        selected: scoped,
        graph,
        changedNames: changed.map(pkg => pkg.name),
        includeDependents,
      });
    }
    if (selected.length === 0) {
      process.stdout.write(`No packages changed since ${flags.since}\n`);
      if (!flags.watch) {
        return;
      }
    }
  }

  // Reads the packages and the graph again, so that watch re-runs see
  // edited manifests, scripts and dependency ranges, instead of the state
  // from when the command was started
  const computeScope = async (): Promise<{
    scope: SelectedPackage[];
    graph: PackageGraph;
    packages: BackstagePackage[];
  }> => {
    const freshPackages = await PackageGraph.listTargetPackages();
    const freshGraph = PackageGraph.fromPackages(freshPackages);
    let scope = selectPackages({
      packages: freshPackages,
      packageCommand: options.packageCommand,
      scriptName,
    });
    if (flags.packages.length > 0) {
      const { matched } = matchPackages({
        selected: scope,
        values: flags.packages,
        cwd: process.cwd(),
      });
      scope = expandToDependents({
        selected: scope,
        graph: freshGraph,
        changedNames: matched.map(({ pkg }) => pkg.packageJson.name),
        includeDependents,
      });
    }
    return { scope, graph: freshGraph, packages: freshPackages };
  };

  // Shared configuration, such as the Jest options in the root package.json,
  // affects every package, as do the files declared by the target. They are
  // part of the cache keys, and a change to them or to the lockfile re-runs
  // every package in watch mode.
  const settings: RunSettings = {
    concurrency: flags.concurrency,
    watch: Boolean(flags.watch),
    verbose: flags.verbose,
    flagValues: flags.flagValues,
    successCache: flags.successCache
      ? {
          cache: SuccessCache.create({
            name: `run-${options.name}`,
            basePath: flags.successCacheDir,
          }),
          graph,
          sharedFiles,
          targetName: options.name,
          cacheDir: flags.successCacheDir
            ? path.resolve(flags.successCacheDir, `run-${options.name}`)
            : undefined,
        }
      : undefined,
  };
  // The watcher is set up before the initial run, so that edits made while
  // it is running are queued and re-run afterwards
  const watch = flags.watch
    ? createWatchSession({
        packages: packages.map(pkg => ({ pkg })),
        sharedFiles: [...sharedFiles, targetPaths.resolveRoot('yarn.lock')],
        getScope: computeScope,
        target: options,
        settings,
        includeDependents,
        interrupt,
      })
    : undefined;
  // Edits made before the watcher has scanned the packages would be missed
  await watch?.ready;
  const failed =
    selected.length > 0
      ? await runPackages(selected, options, settings, interrupt)
      : [];
  if (failed.length > 0) {
    interrupt.markFailed();
    reportFailures(failed);
  }

  if (!flags.watch) {
    if (failed.length > 0) {
      throw new ExitCodeError(1, context.info.name);
    }
    return;
  }
  watch!.initialRunFinished();
  await watch!.waitForInterrupt();
}
