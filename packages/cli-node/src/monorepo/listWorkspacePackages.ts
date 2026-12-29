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

import {
  dirname,
  resolve as resolvePath,
  relative as relativePath,
} from 'node:path';
import fs from 'fs-extra';
import globby from 'globby';
import { getPackages, Package } from '@manypkg/get-packages';
import { detectProjectWorkspace } from '@backstage/cli-common/alpha';

/**
 * Lists the packages of the workspace that has its root in
 * `workspaceRootDir`, without the root package. A directory that isn't the
 * root of a workspace is listed as the single package that contains it.
 *
 * Which kind of workspace the directory is the root of is decided by the rule
 * that the lookup of the workspace root uses, rather than by
 * `@manypkg/get-packages`, which has rules of its own:
 *
 * - It reads the `workspaces` field of the root `package.json` before it looks
 *   for a `pnpm-workspace.yaml` file. A project that moved from Yarn to pnpm
 *   can still have that field, with other patterns than the ones pnpm uses.
 *   The packages of a pnpm workspace are therefore read from its
 *   `pnpm-workspace.yaml` file here, and expanded in the same way as
 *   `@manypkg/get-packages` does it.
 * - It searches for a root of its own above a directory that is no root, and
 *   reads a `pnpm-workspace.yaml` file in a Yarn project. Such a directory is
 *   therefore listed here without it.
 */
export async function listWorkspacePackages(
  workspaceRootDir: string,
): Promise<Package[]> {
  const rootPackageJson = await fs
    .readJson(resolvePath(workspaceRootDir, 'package.json'))
    .catch(() => undefined);
  const workspace = detectProjectWorkspace(workspaceRootDir, rootPackageJson);
  if (!workspace) {
    const pkg = await readContainingPackage(workspaceRootDir);
    assertPackagesHaveNames(workspaceRootDir, [pkg]);
    return [pkg];
  }
  if (workspace.type !== 'pnpm') {
    const { packages } = await getPackages(workspaceRootDir);
    return packages;
  }
  if ('parseError' in workspace) {
    throw new Error(
      `Failed to parse pnpm-workspace.yaml in ${workspaceRootDir}, ${workspace.parseError}`,
    );
  }

  const relativeDirs = await globby(workspace.patterns, {
    cwd: workspaceRootDir,
    onlyDirectories: true,
    expandDirectories: false,
    ignore: ['**/node_modules'],
  });
  const dirs = relativeDirs.map(dir => resolvePath(workspaceRootDir, dir));

  const results = await Promise.all(
    dirs.sort().map(async (dir): Promise<Package | undefined> => {
      try {
        const packageJson = await fs.readJson(resolvePath(dir, 'package.json'));
        return { dir, packageJson };
      } catch (error) {
        if (error.code === 'ENOENT') {
          return undefined;
        }
        throw error;
      }
    }),
  );
  const packages = results.filter((pkg): pkg is Package => pkg !== undefined);

  assertPackagesHaveNames(workspaceRootDir, packages);

  return packages;
}

/** Reads the package in the nearest directory with a `package.json` file. */
async function readContainingPackage(dir: string): Promise<Package> {
  let packageDir = dir;
  for (;;) {
    const packageJsonPath = resolvePath(packageDir, 'package.json');
    if (await fs.pathExists(packageJsonPath)) {
      return {
        dir: packageDir,
        packageJson: await fs.readJson(packageJsonPath),
      };
    }
    const parentDir = dirname(packageDir);
    if (parentDir === packageDir) {
      throw new Error(
        `No package.json could be found upwards from the directory ${dir}`,
      );
    }
    packageDir = parentDir;
  }
}

// Like @manypkg/get-packages, which every other workspace is listed with
function assertPackagesHaveNames(
  workspaceRootDir: string,
  packages: Package[],
) {
  const withoutName = packages
    .filter(pkg => !pkg.packageJson.name)
    .map(pkg =>
      relativePath(workspaceRootDir, resolvePath(pkg.dir, 'package.json')),
    );
  if (withoutName.length > 0) {
    throw new Error(
      `The following package.jsons are missing the "name" field:\n${withoutName.join(
        '\n',
      )}`,
    );
  }
}
