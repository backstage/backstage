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

import {
  CliCommand,
  CliModule,
  CliPackageContext,
  CliRepoRunOptions,
} from '@backstage/cli-node';
import { createOpaqueType } from '@backstage/types';

/** @internal */
export interface CliCommandEntry {
  readonly $$type: '@backstage/CliCommand';
}

/** @internal */
export interface CliPackageCommandEntry {
  readonly $$type: '@backstage/CliPackageCommand';
}

/** A command registered with `addCommand`. */
export const OpaqueCliCommand = createOpaqueType<{
  public: CliCommandEntry;
  versions: {
    readonly version: 'v1';
    readonly command: CliCommand;
  };
}>({
  type: '@backstage/CliCommand',
  versions: ['v1'],
});

/**
 * A command registered with `addPackageCommand`. The command path is already
 * prefixed with `package`.
 */
export const OpaqueCliPackageCommand = createOpaqueType<{
  public: CliPackageCommandEntry;
  versions: {
    readonly version: 'v1';
    readonly command: CliCommand;
    readonly if?: (context: CliPackageContext) => boolean | Promise<boolean>;
    /** The `repoRun` settings of the command, kept on the registration rather than merged into the run targets */
    readonly repoRun?: CliRepoRunOptions;
  };
}>({
  type: '@backstage/CliPackageCommand',
  versions: ['v1'],
});

/**
 * Modules created by older versions of `@backstage/cli-node` hold plain
 * `CliCommand` objects instead of opaque entries.
 */
type LegacyCliCommand = CliCommand & { readonly $$type?: undefined };

/** @internal */
export type CliCommandRegistration =
  | CliCommandEntry
  | CliPackageCommandEntry
  | LegacyCliCommand;

/**
 * Unwraps a registered command into its command definition and the optional
 * condition, which only package commands can have.
 */
export function unwrapCliCommand(entry: CliCommandRegistration): {
  command: CliCommand;
  if?: (context: CliPackageContext) => boolean | Promise<boolean>;
  repoRun?: CliRepoRunOptions;
} {
  if (OpaqueCliPackageCommand.isType(entry)) {
    const {
      command,
      if: condition,
      repoRun,
    } = OpaqueCliPackageCommand.toInternal(entry);
    return { command, if: condition, repoRun };
  }
  if (OpaqueCliCommand.isType(entry)) {
    return { command: OpaqueCliCommand.toInternal(entry).command };
  }
  return { command: entry };
}

export const OpaqueCliModule = createOpaqueType<{
  public: CliModule;
  versions: {
    readonly version: 'v1';
    readonly packageName: string;
    readonly commands: Promise<ReadonlyArray<CliCommandRegistration>>;
    /** Missing in modules created before run targets were introduced */
    readonly runTargets?: Promise<
      ReadonlyArray<{
        name: string;
        options: CliRepoRunOptions & {
          description: string;
          packageCommand: string[];
        };
        if?: (context: CliPackageContext) => boolean | Promise<boolean>;
      }>
    >;
  };
}>({
  type: '@backstage/CliModule',
  versions: ['v1'],
});
