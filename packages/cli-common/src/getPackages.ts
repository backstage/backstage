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

/**
 * Wrappers around `@manypkg/get-packages` that fail clearly when the
 * monorepo cannot be detected, instead of silently falling back to a
 * single package.
 *
 */

import {
  getPackages,
  getPackagesSync,
  type Packages,
} from '@manypkg/get-packages';

/**
 * Like `getPackages` from `@manypkg/get-packages`, but with one important
 * difference: when the monorepo tool cannot be detected (for example
 * because a workspace was copied without its lockfile, as can happen in a
 * Docker build stage), the package falls back to a single "root" tool and
 * only returns the root package. Tools built on top of it then silently
 * operate on far fewer packages than expected.
 *
 * In that situation this throws an error instead, as long as the root
 * package.json does declare workspaces.
 *
 * @public
 */
export async function getPackagesChecked(dir: string): Promise<Packages> {
  const repo = await getPackages(dir);
  throwIfUndetectedMonorepo(repo);
  return repo;
}

/**
 * Synchronous counterpart to {@link getPackagesChecked}.
 *
 * @public
 */
export function getPackagesSyncChecked(dir: string): Packages {
  const repo = getPackagesSync(dir);
  throwIfUndetectedMonorepo(repo);
  return repo;
}

function throwIfUndetectedMonorepo(repo: Packages): void {
  if (repo.tool.type !== 'root') {
    return;
  }
  const packageJson = repo.rootPackage?.packageJson as
    | { workspaces?: unknown }
    | undefined;
  if (packageJson?.workspaces) {
    throw new Error(
      `Detected a package.json with "workspaces" in ${repo.rootDir}, but no lockfile next to it, so the monorepo tool cannot be detected. ` +
        'Check that the lockfile (for example yarn.lock, package-lock.json or pnpm-workspace.yaml) is copied along with the workspace.',
    );
  }
}
