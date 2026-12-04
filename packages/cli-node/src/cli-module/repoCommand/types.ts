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
import type { CliRepoRunOptions } from '../types';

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
  /** Values of the flags the target declared, formatted to forward to the package command */
  forwardArgs: string[];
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
  /** The name of the package that registered the target */
  moduleName: string;
}
