/*
 * Copyright 2024 The Backstage Authors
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

import type { BackstagePackageJson } from '../monorepo';

/**
 * Information about the package that a package command is being run in,
 * used to decide whether a toggleable command is enabled.
 *
 * @public
 */
export interface CliPackageContext {
  /**
   * The absolute path to the package directory, which is the directory of
   * the nearest `package.json` at or above the current working directory.
   */
  dir: string;
  /**
   * The contents of the package's `package.json`.
   */
  packageJson: BackstagePackageJson;
}

/**
 * The context provided to a CLI command at the time of execution.
 *
 * Contains the parsed arguments and metadata about the command being run.
 *
 * @public
 */
export interface CliCommandContext {
  /**
   * The remaining arguments passed to the command after the command path
   * has been resolved. This includes both positional arguments and flags.
   *
   * For example, running `backstage-cli repo test --verbose src/` would
   * result in `args` being `['--verbose', 'src/']`.
   */
  args: string[];
  /**
   * Metadata about the command being executed.
   */
  info: {
    /**
     * The full usage string of the command including the program name,
     * for example `"backstage-cli repo test"`.
     */
    usage: string;
    /**
     * The name of the command as defined by its path,
     * for example `"repo test"`.
     */
    name: string;
  };
}

/**
 * A command definition for a Backstage CLI plugin.
 *
 * Each command is identified by a `path` that determines its position in
 * the command tree. For example, a path of `['repo', 'test']` registers
 * the command as `backstage-cli repo test`.
 *
 * Commands can either provide an `execute` function directly, or use a
 * `loader` for deferred loading of the implementation. The loader pattern
 * is recommended for commands with heavy dependencies, as it avoids
 * loading the implementation until the command is actually invoked.
 *
 * @public
 */
export interface CliCommand {
  /**
   * The path segments that define the command's position in the CLI tree.
   * For example, `['repo', 'test']` maps to `backstage-cli repo test`.
   */
  path: string[];
  /**
   * A short description of the command, displayed in help output.
   */
  description: string;
  /**
   * If `true`, the command is deprecated and will be hidden from help output
   * but can still be invoked.
   */
  deprecated?: boolean;
  /**
   * If `true`, the command is experimental and will be hidden from help
   * output but can still be invoked.
   */
  experimental?: boolean;
  /**
   * Run this command's help in a separate process when generating CLI reports.
   * Use this for commands that forward to another CLI or change global state.
   */
  isolatedHelp?: boolean;
  /**
   * The command implementation, either as a direct function or as a loader
   * that returns the implementation as a default export. The loader form
   * is useful for deferring heavy imports until the command is invoked.
   *
   * @example
   * Direct execution:
   * ```
   * execute: async ({ args }) => { ... }
   * ```
   *
   * @example
   * Deferred loading:
   * ```
   * execute: { loader: () => import('./my-command') }
   * ```
   */
  execute:
    | ((context: CliCommandContext) => Promise<void>)
    | {
        loader: () => Promise<{
          default: (context: CliCommandContext) => Promise<void>;
        }>;
      };
}

/**
 * A command that runs in the context of a single package, registered with
 * `addPackageCommand`. It is available as `backstage-cli package <path>`.
 *
 * Several modules may register the same package command as long as at most
 * one of them omits `if`. When the command is invoked, the `if` condition of
 * each registration is evaluated against the package at the current working
 * directory. If exactly one is enabled it is run, and if several are enabled
 * an error is thrown. If none are enabled, the registration without `if` is
 * run as a fallback, and if there is no fallback an error is thrown.
 *
 * @public
 */
export interface CliPackageCommand extends Omit<CliCommand, 'path'> {
  /**
   * The path segments of the command, relative to `package`. For example,
   * `['lint']` maps to `backstage-cli package lint`.
   */
  path: string[];
  /**
   * An optional condition that makes the command toggleable per package.
   *
   * @example
   * ```
   * if: ({ packageJson }) => Boolean(packageJson.devDependencies?.vitest)
   * ```
   */
  if?: (context: CliPackageContext) => boolean | Promise<boolean>;
  /**
   * Makes the command available as a target of `backstage-cli repo run`,
   * which runs it in every package of the workspace. The target is named
   * after the last segment of `path`.
   */
  repoRun?: CliRepoRunOptions;
}

/**
 * A flag that a `repo run` target declares and forwards to the package command.
 *
 * The flag is accepted by `repo run <name>` and the value is passed on to
 * the package command, after the command's own arguments. This makes it
 * possible to expose ad-hoc options, such as a build mode or a test filter,
 * without putting them in each package's script.
 *
 * The flag is named after its key on the command line, in kebab-case, so the
 * key `maxWarnings` is accepted as `--max-warnings`. Array flags can be
 * repeated.
 *
 * @public
 */
export interface CliRunTargetFlag {
  /**
   * The value type of the flag, either `String`, `Number`, `Boolean`, or an
   * array of `String` or `Number` for a flag that can be repeated.
   */
  type:
    | StringConstructor
    | NumberConstructor
    | BooleanConstructor
    | Array<StringConstructor | NumberConstructor>;
  /**
   * A short description of the flag, shown in the help output of the target.
   */
  description?: string;
}

/**
 * Opts a package command into `backstage-cli repo run <name>`, and carries
 * the settings of the resulting run target. Set it through the `repoRun`
 * option of {@link CliPackageCommand}.
 *
 * The target is named after the last segment of the command path, so
 * `['test']` becomes `repo run test`. It runs the package command once per
 * package in the workspace, in a separate process, and supports the
 * `--since`, `--include-dependents` and `--watch` flags.
 *
 * A package opts in to the target through the `package.json` script named
 * after the last segment of the command path, for example `test` for
 * `package test`. The script must start with
 * `backstage-cli package <path>`, and any further arguments and environment
 * variable assignments in the script are passed on to the package command.
 *
 * Several registrations of the same package command, such as toggled
 * variants from different modules, share one target. Conditional variants
 * may have different settings, selected per package through `if`. Multiple
 * unconditional registrations must have matching `packageArgs`, `workerArgs`,
 * `workerFlags` and `sharedFiles`; functions must be the same reference. The
 * target accepts the flags of all variants, but passes only the flags of the
 * enabled variant to each package. The description comes from the variant
 * without `if`, or else the first one. It is an error if two variants declare
 * the same flag with different types.
 *
 * @public
 */
export interface CliRepoRunOptions {
  /**
   * A short description of the target, displayed in the `repo run` help
   * output. Defaults to the description of the command.
   */
  description?: string;
  /**
   * Arguments that are always passed to the package command, for example
   * `['--no-watch']`.
   */
  packageArgs?: string[];
  /**
   * Flags that the target declares and forwards to the package command, for
   * example `{ mode: { type: String } }` to accept `repo run <name> --mode`.
   * The value passed to the flag is forwarded to every package command. The
   * forwarded values are appended after `packageArgs`.
   */
  flags?: Record<string, CliRunTargetFlag>;
  /**
   * Splits the CPU budget between packages and the workers that each package
   * command may start, such as the Jest workers of a test run.
   *
   * `repo run` runs several packages at once, and a command that sizes its own
   * worker pool by the CPU count would oversubscribe the machine. For each
   * package, this is called with the number of workers that the package may
   * use, which is the CPU count divided by the number of packages running at
   * the same time, and never less than 1. The returned arguments are appended
   * to the package command, for example `--maxWorkers=4` for 4 workers.
   *
   * Nothing is appended for a package where the same flag is already passed,
   * either in the package script or as a declared flag, so that an explicit
   * choice always wins.
   */
  workerArgs?: (workers: number) => string[];
  /**
   * Other flags that also set the number of workers, and that therefore
   * conflict with the arguments from `workerArgs`, for example `-i` and
   * `--runInBand` for Jest. Nothing is appended for a package where one of
   * these is passed, in the same way as for the flag in `workerArgs`.
   */
  workerFlags?: string[];
  /**
   * Files outside of the packages that affect the result of the command, for
   * example a shared test setup file referenced from the root Jest options.
   * Paths are resolved against the root of the Backstage installation.
   *
   * The files are part of the `--success-cache` keys of every package, and
   * changing them triggers a re-run of every package in `--watch` mode.
   * Missing files are ignored.
   */
  sharedFiles?: string[];
  /**
   * Inherited environment variables that affect the command and must be
   * included in success-cache keys, even if normally excluded as volatile.
   */
  env?: string[];
}

/**
 * A run target registered directly through the `addRunTarget` registry
 * method of {@link createCliModule}.
 *
 * Use this instead of the `repoRun` option of {@link CliPackageCommand} when
 * several modules provide different implementations of the same command, for
 * example alternative lint engines. The target is then defined in one place,
 * while each module registers only its own command implementation.
 *
 * @public
 */
export interface CliRunTargetRegistration extends CliRepoRunOptions {
  /**
   * The name of the target, and the last segment of the package command path
   * that the target runs in every package, for example `lint` for
   * `backstage-cli repo run lint` running `backstage-cli package lint`.
   */
  name: string;
  /** The package command that the target runs, for example `['package', 'lint']`. */
  packageCommand: string[];
  /** A short description of the target, displayed in the `repo run` help output. */
  description: string;
}

/**
 * An opaque representation of a Backstage CLI plugin, created
 * using {@link createCliModule}.
 *
 * @public
 */
export interface CliModule {
  readonly $$type: '@backstage/CliModule';
}
