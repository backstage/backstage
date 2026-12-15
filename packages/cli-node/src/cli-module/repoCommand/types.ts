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

import type { BackstagePackage } from '../../monorepo';
import type {
  CliPackageContext,
  CliRepoRunOptions,
  CliRunTargetFlag,
} from '../types';

/** @internal */
export type PackageStatus = 'PASS' | 'FAIL' | 'INTERRUPTED' | 'SKIPPED';

/** Presents the progress of a repo run. @internal */
export interface RunReporter {
  begin(names: string[]): void;
  onStart(name: string): void;
  onOutput(name: string, data: Buffer): void;
  /** The summary, such as a count of problems, is shown next to the status */
  onFinish(name: string, status: PackageStatus, summary?: string): void;
  onSkipped(name: string): void;
  message(text: string): void;
  interrupt(): void;
  end(): void;
}

/** @internal */
export type RunTargetOptions = CliRepoRunOptions & {
  description: string;
  /** The package command to run, for example `['package', 'test']` */
  packageCommand: string[];
};

/** @internal */
export interface RepoCommandFlags {
  since?: string;
  /** Package names, globs or directories, from --package and positional arguments */
  packages: string[];
  /** Undefined unless explicitly set on the command line */
  includeDependents?: boolean;
  watch: boolean;
  concurrency: number;
  verbose: boolean;
  successCache: boolean;
  successCacheDir?: string;
  /** Parsed values of all flags that the target declares, before they are matched to variants */
  flagValues: Record<string, unknown>;
}

/** @internal */
export interface SelectedPackage {
  pkg: BackstagePackage;
  /** Extra arguments taken from the package script */
  scriptArgs: string[];
  /** Environment variable assignments taken from the package script */
  scriptEnv: Record<string, string>;
}

/** @internal */
export interface RegisteredRunTarget {
  name: string;
  options: RunTargetOptions;
  /**
   * The `if` condition of the package command that attached the target with
   * `repoRun`, and `undefined` for targets that were registered directly
   * with `addRunTarget`
   */
  if?: (context: CliPackageContext) => boolean | Promise<boolean>;
  /** The name of the package that registered the target */
  moduleName: string;
}

/** @internal */
export interface RunTargetVariant {
  moduleName: string;
  if?: (context: CliPackageContext) => boolean | Promise<boolean>;
  options: CliRepoRunOptions;
}

/**
 * A package command variant and the repo run settings registered for it, if
 * any. Used to select the same variant that the package command itself
 * would select for a package, and to tell whether that implementation has
 * opted in to `repo run`.
 *
 * @internal
 */
export interface PackageCommandVariant {
  moduleName: string;
  if?: (context: CliPackageContext) => boolean | Promise<boolean>;
  /** The repo run settings registered for the variant, undefined when it has not opted in */
  options?: CliRepoRunOptions;
}

/**
 * A run target with all the registrations of the same package command, each
 * with its own settings. The variant that applies to a package is selected
 * with the `if` conditions, like the package command itself.
 *
 * @internal
 */
export interface MergedRunTarget {
  name: string;
  description: string;
  /** The package command to run, for example `['package', 'test']` */
  packageCommand: string[];
  /** The flags of all variants, which are all accepted on the command line */
  flags: Record<string, CliRunTargetFlag>;
  variants: RunTargetVariant[];
  /**
   * All variants of the package command, whether or not they declared a
   * repo run target. Used to select the same variant that the child would
   * select for a package; set by the CLI when it registers the command.
   */
  commandVariants?: PackageCommandVariant[];
}
