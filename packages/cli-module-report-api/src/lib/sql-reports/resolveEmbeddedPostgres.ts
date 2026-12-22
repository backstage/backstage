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

import { targetPaths } from '@backstage/cli-common';
import { PackageGraph } from '@backstage/cli-node';
import { readJson } from 'fs-extra';
import { createRequire, findPackageJSON } from 'node:module';
import { join } from 'node:path';
import semver from 'semver';

export async function resolveEmbeddedPostgres() {
  const root = targetPaths.installationRootDir;
  const packages = [
    { dir: root, packageJson: await readJson(join(root, 'package.json')) },
    ...(await PackageGraph.listTargetPackages()),
  ];
  let highest: { version: string; modulePath: string } | undefined;

  // Resolve from the declaring workspace so isolated installs work too.
  for (const { dir, packageJson } of packages) {
    const dependencies = {
      ...packageJson.dependencies,
      ...packageJson.devDependencies,
      ...packageJson.optionalDependencies,
    };
    for (const [name, spec] of Object.entries(dependencies)) {
      if (
        !/^embedded-postgres(?:-\d+)?$/.test(name) &&
        !/^npm:embedded-postgres(?:@|$)/.test(String(spec))
      ) {
        continue;
      }

      const from = join(dir, 'package.json');
      let manifest;
      try {
        manifest = findPackageJSON(name, from);
      } catch (error) {
        if (error.code === 'ERR_MODULE_NOT_FOUND') continue;
        throw error;
      }
      if (!manifest) continue;
      const pkg = await readJson(manifest);
      if (pkg.name !== 'embedded-postgres' || !semver.valid(pkg.version)) {
        continue;
      }
      if (!highest || semver.gt(pkg.version, highest.version)) {
        highest = {
          version: pkg.version,
          modulePath: createRequire(from).resolve(name),
        };
      }
    }
  }

  if (!highest) {
    throw new Error(
      'SQL reports require embedded-postgres. Install it as a dev dependency in your project or omit --sql-reports.',
    );
  }
  return highest;
}
