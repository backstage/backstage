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
import { PackageGraph } from '../../monorepo';
import { detectPackageManager } from '../../pacman';
import type { PackageManagerLockfile } from '../../pacman';
import type { BackstagePackage } from '../../monorepo';
import { SuccessCache } from '../../cache';
import { createPackageHasher } from './packageHash';
import { InputError, isError } from '@backstage/errors';
import type { CliCommandContext } from '../types';
import { RunInterrupt } from './interrupt';
import { createReporter } from './reporter';
import type { MergedRunTarget, PackageStatus, SelectedPackage } from './types';
import type { CliRepoRunOptions } from '../types';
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
      cwd: targetPaths.workspaceRootDir,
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

  // The packages are inside the installation, and the shared files include
  // the lockfile in the workspace root
  const watchPaths = [targetPaths.installationRootDir, ...sharedFiles];
  const watcher = chokidar.watch(watchPaths, {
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
  // The cache keys depend on the lockfile, so without one there is no cache.
  // It is loaded for each run, so that a watch run sees lockfile changes.
  let lockfile: PackageManagerLockfile | undefined;
  if (settings.successCache) {
    const packageManager = await detectPackageManager();
    try {
      lockfile = await packageManager.loadLockfile();
    } catch (error) {
      process.stderr.write(
        `Failed to read ${packageManager.lockfileName()}, running without the success cache, ${error}\n`,
      );
    }
  }
  const cacheSettings = lockfile ? settings.successCache : undefined;
  const cacheEntries = cacheSettings
    ? await cacheSettings.cache.read()
    : undefined;
  const hashPackage =
    cacheSettings && lockfile
      ? createPackageHasher({
          graph: cacheSettings.graph,
          lockfile,
          sharedFiles: cacheSettings.sharedFiles,
          excludeDirs: cacheSettings.cacheDir ? [cacheSettings.cacheDir] : [],
          target: {
            name: cacheSettings.targetName,
            packageCommand: options.packageCommand,
            scriptName: getScriptName(options),
          },
        })
      : undefined;
  // Packages run side by side, so each one only gets its share of the CPUs
  const packageWorkers = Math.max(
    1,
    Math.floor(
      os.cpus().length /
        Math.max(1, Math.min(settings.concurrency, selected.length)),
    ),
  );
  reporter.begin(selected.map(item => item.pkg.packageJson.name));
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

  // The shared configuration belongs to the Backstage installation
  const rootDir = targetPaths.installationRootDir;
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
    // The changed files are listed by git, which runs in the workspace root
    const sharedPaths = new Set(
      sharedFiles.map(file =>
        path
          .relative(targetPaths.workspaceRootDir, file)
          .split(path.sep)
          .join(path.posix.sep),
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
        sharedFiles: [
          ...sharedFiles,
          targetPaths.resolveWorkspaceRoot(
            (await detectPackageManager()).lockfileName(),
          ),
        ],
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
