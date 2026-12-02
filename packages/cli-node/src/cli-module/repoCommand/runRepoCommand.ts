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
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import chokidar from 'chokidar';
import { ExitCodeError, run, targetPaths } from '@backstage/cli-common';
import { Lockfile, PackageGraph } from '../../monorepo';
import type { BackstagePackage } from '../../monorepo';
import { SuccessCache } from '../../cache';
import { createPackageHasher } from './packageHash';
import { InputError } from '@backstage/errors';
import type { CliCommandContext, CliRunTargetOptions } from '../types';
import { RunInterrupt } from './interrupt';
import { createReporter } from './reporter';
import type { PackageStatus } from './reporter';
import type { SelectedPackage } from './types';
import { parseRepoArgs } from './parseRepoArgs';
import {
  filterByChanged,
  matchPackages,
  buildPackageMatchers,
  selectPackages,
} from './selectPackages';

const execFileAsync = promisify(execFile);

const DEBOUNCE_MS = 200;

/** Output and cache directories that never trigger a re-run */
const IGNORED_WATCH_PATHS =
  /(^|[/\\])(node_modules|dist|dist-types|coverage|\.cache|\.turbo|\.git)([/\\]|$)/;

/** Checks whether Git ignores a file, for example through a .gitignore */
async function isGitIgnored(file: string): Promise<boolean> {
  try {
    await execFileAsync('git', ['check-ignore', '--quiet', file], {
      cwd: path.dirname(file),
    });
    return true;
  } catch {
    // Exit code 1 means not ignored, and any other failure, such as not being
    // in a Git repository, is treated the same way
    return false;
  }
}

/**
 * A `--watch` session. The watcher is started before the initial run, so
 * that edits made while it is running are queued and re-run afterwards.
 */
function createWatchSession(options: {
  /** All packages, used to map changed files to their owning package */
  packages: Array<{ pkg: BackstagePackage }>;
  selected: SelectedPackage[];
  graph: PackageGraph;
  target: RunRepoOptions;
  settings: RunSettings;
  includeDependents: boolean;
  interrupt: RunInterrupt;
}) {
  const {
    packages,
    selected,
    graph,
    target,
    settings,
    includeDependents,
    interrupt,
  } = options;
  const pending = new Set<string>();
  const gitIgnoreCache = new Map<string, Promise<boolean>>();
  let timer: NodeJS.Timeout | undefined;
  // True while a run is in flight, including the initial run
  let running = true;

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
      while (pending.size > 0) {
        const changedNames = Array.from(pending);
        pending.clear();
        const toRun = filterByChanged({
          selected,
          graph,
          changedNames,
          includeDependents,
        });
        const failed = await runPackages(toRun, target, settings, interrupt);
        if (failed.length > 0) {
          interrupt.trackFailure();
          reportFailures(failed);
        }
      }
    } finally {
      running = false;
      if (pending.size > 0) {
        scheduleFlush();
      }
    }
  }

  const matchers = buildPackageMatchers(packages);
  const watcher = chokidar.watch(
    packages.map(({ pkg }) => pkg.dir),
    {
      ignored: IGNORED_WATCH_PATHS,
      ignoreInitial: true,
    },
  );
  const ready = new Promise<void>((resolve, reject) => {
    watcher.once('ready', () => resolve());
    watcher.once('error', reject);
  });
  watcher.on('all', (_event, file) => {
    const owner = matchers.find(
      ({ dir }) => file === dir || file.startsWith(dir + path.sep),
    );
    if (!owner) {
      return;
    }
    let ignoredPromise = gitIgnoreCache.get(file);
    if (!ignoredPromise) {
      ignoredPromise = isGitIgnored(file);
      gitIgnoreCache.set(file, ignoredPromise);
    }
    void ignoredPromise.then(ignored => {
      if (ignored) {
        return;
      }
      pending.add(owner.name);
      scheduleFlush();
    });
  });

  return {
    /** Resolves once the watcher has finished its initial scan */
    ready,
    /** Marks the initial run as finished, flushing anything that was queued */
    initialRunFinished() {
      running = false;
      if (pending.size > 0) {
        scheduleFlush();
      }
    },
    /** Never resolves, the watch runs until the process is interrupted */
    done(): Promise<never> {
      return new Promise<never>(() => {});
    },
  };
}

interface RunSettings {
  concurrency: number;
  verbose: boolean;
  /** Values of the flags the target declared, to forward to the package command */
  forwardArgs?: string[];
  /** The number of workers that each package command may use */
  workers: number;
  /** Names of packages skipped by the target's includePackage gate, with the reason */
  preSkipped?: string[];
  successCache?: {
    cache: SuccessCache;
    lockfile: Lockfile;
    graph: PackageGraph;
    targetName: string;
  };
}

/** Treats `--maxWorkers` and `--max-workers` as the same flag */
function normalizeFlag(flag: string) {
  return flag.replace(/-/g, '').toLowerCase();
}

/**
 * The arguments that give a package its share of the CPU budget, unless the
 * flag has been set by the target, the package script or the user.
 */
function workerArgs(
  options: CliRunTargetOptions,
  item: SelectedPackage,
  settings: RunSettings,
): string[] {
  const { workerArgs: spec } = options;
  if (!spec) {
    return [];
  }
  const alreadySet = [
    ...item.scriptArgs,
    ...(options.packageArgs ?? []),
    ...(settings.forwardArgs ?? []),
  ].some(arg => normalizeFlag(arg.split('=')[0]) === normalizeFlag(spec.flag));
  return alreadySet ? [] : spec.args(settings.workers);
}

async function runPackages(
  selected: SelectedPackage[],
  options: CliRunTargetOptions,
  settings: RunSettings,
  interrupt: RunInterrupt,
): Promise<string[]> {
  const failed = new Array<string>();
  const reporter = createReporter({
    verbose: settings.verbose,
    isTTY: Boolean(process.stdout.isTTY),
    write: text => process.stdout.write(text),
  });
  const cacheSettings = settings.successCache;
  const cacheEntries = cacheSettings
    ? await cacheSettings.cache.read()
    : undefined;
  const hashPackage = cacheSettings
    ? createPackageHasher({
        graph: cacheSettings.graph,
        lockfile: cacheSettings.lockfile,
        target: {
          name: cacheSettings.targetName,
          packageCommand: options.packageCommand,
          scriptName:
            options.scriptName ??
            options.packageCommand[options.packageCommand.length - 1],
        },
      })
    : undefined;
  reporter.begin([
    ...(settings.preSkipped ?? []),
    ...selected.map(item => item.pkg.packageJson.name),
  ]);
  for (const name of settings.preSkipped ?? []) {
    reporter.onSkipped(name, 'not enabled');
  }
  const stopListening = interrupt.onInterrupt(() => reporter.interrupt());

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
      hash = await hashPackage?.(item, options.packageArgs ?? []);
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
          ...(options.packageArgs ?? []),
          ...(settings.forwardArgs ?? []),
          ...workerArgs(options, item, settings),
        ],
        {
          cwd: item.pkg.dir,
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
    if (error && !interrupt.interrupted && !(error instanceof ExitCodeError)) {
      reporter.message(`${name}: ${error.message}`);
    }
    reporter.onFinish(name, status);
    untrack();
    // Written right away so that progress is kept if the run is interrupted
    if (hash && status === 'PASS') {
      try {
        await cacheSettings?.cache.write([hash]);
      } catch (cacheError) {
        // The package passed, so a cache failure must not abort the other
        // packages that are still running
        reporter.message(
          `${name}: Failed to write to the success cache, ${cacheError}`,
        );
      }
    }
  };

  // A simple pool where each worker takes the next package until none are left
  const queue = [...selected];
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
  try {
    await Promise.all(workers);
  } finally {
    stopListening();
    if (!interrupt.interrupted) {
      reporter.end();
    }
  }

  return failed;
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
export interface RunRepoOptions extends CliRunTargetOptions {
  /** The name of the run target, used in cache keys */
  name: string;
}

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
  const includeDependents =
    flags.includeDependents ?? options.includeDependents ?? true;
  const scriptName =
    options.scriptName ??
    options.packageCommand[options.packageCommand.length - 1];

  const packages = await PackageGraph.listTargetPackages();
  const graph = PackageGraph.fromPackages(packages);
  let selected = selectPackages({
    packages,
    packageCommand: options.packageCommand,
    scriptName,
  });

  if (flags.packages.length > 0) {
    const { matched, unmatched } = matchPackages({
      selected,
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
    selected = filterByChanged({
      selected,
      graph,
      changedNames: matched.map(({ pkg }) => pkg.packageJson.name),
      includeDependents,
    });
  }

  if (flags.since) {
    const changed = await graph.listChangedPackages({
      ref: flags.since,
      analyzeLockfile: true,
    });
    selected = filterByChanged({
      selected,
      graph,
      changedNames: changed.map(pkg => pkg.name),
      includeDependents,
    });
    if (selected.length === 0) {
      process.stdout.write(`No packages changed since ${flags.since}\n`);
      return;
    }
  }

  // The gate applies after all selection refinements, so that a package
  // that is filtered out is reported as skipped, not as unmatched
  let preSkipped: string[] | undefined;
  if (options.includePackage) {
    const included: SelectedPackage[] = [];
    const skipped: string[] = [];
    for (const item of selected) {
      if (options.includePackage(item.pkg)) {
        included.push(item);
      } else {
        skipped.push(item.pkg.packageJson.name);
      }
    }
    selected = included;
    preSkipped = skipped;
  }

  if (selected.length === 0) {
    if (preSkipped?.length) {
      process.stdout.write(
        `No packages are enabled for "${scriptName}" (${preSkipped.length} skipped by the target's includePackage gate)\n`,
      );
      return;
    }
    process.stdout.write(
      `No packages have a "${scriptName}" script that runs "backstage-cli ${options.packageCommand.join(
        ' ',
      )}"\n`,
    );
    return;
  }

  // Packages run side by side, so each one only gets its share of the CPUs
  const effectiveConcurrency = Math.min(flags.concurrency, selected.length);
  const settings: RunSettings = {
    concurrency: flags.concurrency,
    workers: Math.max(1, Math.floor(os.cpus().length / effectiveConcurrency)),
    verbose: flags.verbose,
    forwardArgs: flags.forwardArgs,
    preSkipped,
    successCache: flags.successCache
      ? {
          cache: SuccessCache.create({
            name: `run-${options.name}`,
            basePath: flags.successCacheDir,
          }),
          lockfile: await Lockfile.load(targetPaths.resolveRoot('yarn.lock')),
          graph,
          targetName: options.name,
        }
      : undefined,
  };
  // The watcher is set up before the initial run, so that edits made while
  // it is running are queued and re-run afterwards
  const watch = flags.watch
    ? createWatchSession({
        packages: packages.map(pkg => ({ pkg })),
        selected,
        graph,
        target: options,
        settings,
        includeDependents,
        interrupt,
      })
    : undefined;
  // Edits made before the watcher has scanned the packages would be missed
  await watch?.ready;
  const failed = await runPackages(selected, options, settings, interrupt);
  if (failed.length > 0) {
    interrupt.trackFailure();
    reportFailures(failed);
  }

  if (!flags.watch) {
    if (failed.length > 0) {
      throw new ExitCodeError(1, context.info.name);
    }
    return;
  }
  watch!.initialRunFinished();
  await watch!.done();
}
