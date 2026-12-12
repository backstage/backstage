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

import { readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Helper to detect workspaces that cannot be recognized by
 * `@manypkg/get-packages`, for example when the workspace was copied
 * without its lockfile.
 *
 */

/**
 * Minimal structural shape of the result of `getPackages` from
 * `@manypkg/get-packages`. Any object matching this shape can be checked,
 * which keeps this package independent from its types.
 *
 * @public
 */
export interface MonorepoInfo {
  /** The detected monorepo tool. `root` means no tool could be detected. */
  readonly tool: { readonly type: string };
  /** Absolute path of the directory that was detected as the monorepo root. */
  readonly rootDir: string;
  /** The root package, when the tool supports returning one. */
  readonly rootPackage?: {
    /** The raw contents of the root `package.json`. */
    readonly packageJson: unknown;
  };
}

/**
 * Checks the result of `getPackages` (or `getPackagesSync`) from
 * `@manypkg/get-packages`, which falls back to a single "root" tool when the
 * monorepo tool cannot be detected, for example when a workspace was copied
 * without its lockfile (as can happen in a Docker build stage). The result is
 * silently missing all workspace packages.
 *
 * If the tool is `root` and the root `package.json` does declare workspaces,
 * this either throws an error with guidance (default), or calls `onUndetected`
 * with the message and returns the repository unchanged.
 *
 * @param repo - the result of `getPackages` or `getPackagesSync`
 * @param onUndetected - called with a message describing the problem instead
 *   of throwing; useful for long-running services where failing hard is not desirable
 *
 * @public
 */
export function assertMonorepoDetected<T extends MonorepoInfo>(
  repo: T,
  onUndetected?: (message: string) => void,
): T {
  if (repo.tool.type === 'root') {
    const message = undetectedMonorepoMessage(repo);
    if (message) {
      if (!onUndetected) {
        throw new Error(message);
      }
      onUndetected(message);
    }
  }
  return repo;
}

function undetectedMonorepoMessage(repo: MonorepoInfo): string | undefined {
  const workspacesNote =
    'but no lockfile next to it, so the monorepo tool cannot be detected. ' +
    'Make sure the lockfile (for example yarn.lock, package-lock.json or ' +
    'pnpm-workspace.yaml) is copied along with the workspace.';
  const packageJson = repo.rootPackage?.packageJson as
    | { workspaces?: unknown }
    | undefined;
  if (packageJson?.workspaces) {
    return `Detected a package.json with "workspaces" in ${repo.rootDir}, ${workspacesNote}`;
  }
  // When the fallback returns a package nested inside an undetected
  // workspace (for example `packages/backend` copied without the root
  // lockfile), the nearest package.json has no workspaces field. Walk up
  // the ancestors to find the undetected workspace root instead.
  const ancestor = findAncestorWithWorkspaces(repo.rootDir);
  if (ancestor) {
    return `Detected a package.json with "workspaces" in ${ancestor}, ${workspacesNote}`;
  }
  return undefined;
}

function findAncestorWithWorkspaces(dir: string): string | undefined {
  let current = path.dirname(path.resolve(dir));
  for (;;) {
    try {
      const packageJson = JSON.parse(
        readFileSync(path.join(current, 'package.json'), 'utf8'),
      );
      if (packageJson?.workspaces) {
        return current;
      }
    } catch {
      // No (readable) package.json at this level, keep walking up
    }
    const parent = path.dirname(current);
    if (parent === current) {
      return undefined;
    }
    current = parent;
  }
}
