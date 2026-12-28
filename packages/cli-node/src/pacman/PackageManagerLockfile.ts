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

import type { LockfileDiff } from '@backstage/cli-node';

/**
 * An entry for a single package in a {@link PackageManagerLockfile}.
 *
 * @alpha
 */
export type LockfileEntry = {
  range: string;
  version: string;
  /**
   * Set for a package that only other packages depend on, which pnpm lists
   * under the version that it resolved to. Its range is then that version, or
   * the source of a package from git or a tarball, not a range that a
   * `package.json` declares.
   */
  transitive?: boolean;
};

/**
 * A package that a lockfile resolves to, with the packages that it depends on.
 *
 * @alpha
 */
export type ResolvedLockfilePackage = {
  name: string;
  /**
   * Stays the same across lockfiles as long as the package resolves to the
   * same contents. Workspace packages are identified by their location.
   */
  id: string;
  /**
   * The packages that this one depends on, by their key in the map returned
   * from `getResolvedPackages`. A dependency without a key could not be
   * resolved, and its `id` describes what was asked for.
   */
  dependencies: Array<{ name: string; key?: string; id: string }>;
};

/**
 * Represents the lockfile for a package manager.
 *
 * @alpha
 */
export interface PackageManagerLockfile {
  /** Get the entries for a single package in the lockfile */
  get(name: string): LockfileEntry[] | undefined;

  /** Returns the names of all packages available in the lockfile */
  keys(): IterableIterator<string>;

  /**
   * Creates a simplified dependency graph from the lockfile data, where each
   * key is a package, and the value is a set of all packages that it depends on
   * across all versions.
   */
  createSimplifiedDependencyGraph(): Map<string, Set<string>>;

  /**
   * Diff with another lockfile, returning entries that have been
   * added, changed, and removed compared to the other lockfile.
   *
   * @remarks
   *
   * Both lockfiles must come from the same package manager.
   */
  diff(otherLockfile: PackageManagerLockfile): LockfileDiff;

  /**
   * Generates a sha1 hex hash of the dependency graph for a package.
   */
  getDependencyTreeHash(startName: string): string;

  /**
   * Returns every package that the given packages resolve to, directly or
   * transitively, including the given packages themselves.
   */
  getResolvedPackages(
    names: Iterable<string>,
  ): Map<string, ResolvedLockfilePackage>;
}
