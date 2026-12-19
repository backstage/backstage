/*
 * Copyright 2020 The Backstage Authors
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

import fs from 'fs-extra';
import { minimatch } from 'minimatch';
import { resolve as resolvePath } from 'node:path';
import { detectYarnVersion } from './yarn';
import { runOutput, targetPaths } from '@backstage/cli-common';
import { BackstagePackageJson, PackageGraph } from '@backstage/cli-node';
import { NotFoundError } from '@backstage/errors';

const DEP_TYPES = [
  'dependencies',
  'devDependencies',
  'peerDependencies',
  'optionalDependencies',
] as const;

// Package data as returned by `yarn info`
export type YarnInfoInspectData = {
  name: string;
  'dist-tags': Record<string, string>;
  versions: string[];
  time: { [version: string]: string };
};

// Possible `yarn info` output
type YarnInfo = {
  type: 'inspect';
  data: YarnInfoInspectData | { type: string; data: unknown };
};

type PkgVersionInfo = {
  range: string;
  name: string;
  location: string;
};

export async function fetchPackageInfo(
  name: string,
): Promise<YarnInfoInspectData> {
  const yarnVersion = await detectYarnVersion();

  const cmd = yarnVersion === 'classic' ? ['info'] : ['npm', 'info'];
  try {
    const output = await runOutput(['yarn', ...cmd, '--json', name]);

    if (!output) {
      throw new NotFoundError(
        `No package information found for package ${name}`,
      );
    }

    if (yarnVersion === 'berry') {
      return JSON.parse(output) as YarnInfoInspectData;
    }

    const info = JSON.parse(output) as YarnInfo;
    if (info.type !== 'inspect') {
      throw new Error(`Received unknown yarn info for ${name}, ${output}`);
    }

    return info.data as YarnInfoInspectData;
  } catch (error) {
    if (yarnVersion === 'classic') {
      throw error;
    }

    if (
      error instanceof Error &&
      'stdout' in error &&
      typeof error.stdout === 'string' &&
      error.stdout.includes('Response Code: 404')
    ) {
      throw new NotFoundError(
        `No package information found for package ${name}`,
      );
    }

    throw error;
  }
}

/**
 * Map all dependencies of the Backstage installation as dependency =>
 * dependents. The dependents are the workspace packages of the installation
 * and the package in its root, which in a larger pnpm workspace leaves out
 * the packages of other projects.
 */
export async function mapDependencies(
  pattern: string,
): Promise<Map<string, PkgVersionInfo[]>> {
  const { installationRootDir } = targetPaths;

  // PackageGraph reads the packages of a pnpm workspace from
  // pnpm-workspace.yaml, also when the root package.json still has a
  // workspaces field from before a migration
  const packages = new Map<
    string,
    { dir: string; packageJson: BackstagePackageJson }
  >();
  for (const pkg of await PackageGraph.listTargetPackages()) {
    packages.set(pkg.dir, pkg);
  }

  // Include the package.json in the root of the installation too, if it has one
  if (!packages.has(installationRootDir)) {
    const rootPackageJsonPath = resolvePath(
      installationRootDir,
      'package.json',
    );
    if (await fs.pathExists(rootPackageJsonPath)) {
      packages.set(installationRootDir, {
        dir: installationRootDir,
        packageJson: await fs.readJson(rootPackageJsonPath),
      });
    }
  }

  const dependencyMap = new Map<string, PkgVersionInfo[]>();
  for (const pkg of packages.values()) {
    const deps = DEP_TYPES.flatMap(
      t => Object.entries(pkg.packageJson[t] ?? {}) as [string, string][],
    );

    for (const [name, range] of deps) {
      if (minimatch(name, pattern)) {
        dependencyMap.set(
          name,
          (dependencyMap.get(name) ?? []).concat({
            range,
            name: pkg.packageJson.name,
            location: pkg.dir,
          }),
        );
      }
    }
  }

  return dependencyMap;
}
