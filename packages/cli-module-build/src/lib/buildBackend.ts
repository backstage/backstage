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

import os from 'node:os';
import fs from 'fs-extra';
import { resolve as resolvePath } from 'node:path';
import { createTarArchive } from './packager/createTarArchive';
import { createDistWorkspace, getDefaultWorkspaceFiles } from './packager';
import { buildPackage, Output } from './builder';
import { PackageGraph } from '@backstage/cli-node';
import { detectPackageManager } from '@backstage/cli-node/alpha';

const BUNDLE_FILE = 'bundle.tar.gz';
const SKELETON_FILE = 'skeleton.tar.gz';

interface BuildBackendOptions {
  targetDir: string;
  skipBuildDependencies: boolean;
  configPaths?: string[];
  minify?: boolean;
}

export async function buildBackend(options: BuildBackendOptions) {
  const { targetDir, skipBuildDependencies, configPaths, minify } = options;
  const pkg = await fs.readJson(resolvePath(targetDir, 'package.json'));

  // The dist workspace is installed from the lockfile, so a missing one
  // fails the build before anything is built
  await getDefaultWorkspaceFiles(await detectPackageManager());

  // We build the target package without generating type declarations.
  await buildPackage({
    targetDir,
    packageJson: pkg,
    role: 'backend',
    outputs: new Set([Output.cjs]),
    minify,
    workspacePackages: await PackageGraph.listTargetPackages(),
  });

  const tmpDir = await fs.mkdtemp(resolvePath(os.tmpdir(), 'backstage-bundle'));
  try {
    await createDistWorkspace([pkg.name], {
      targetDir: tmpDir,
      configPaths,
      buildDependencies: !skipBuildDependencies,
      buildExcludes: [pkg.name],
      skeleton: SKELETON_FILE,
      minify,
    });

    // We built the target backend package using the regular build process, but the result of
    // that has now been packed into the dist workspace, so clean up the dist dir.
    const distDir = resolvePath(targetDir, 'dist');
    await fs.remove(distDir);
    await fs.mkdir(distDir);

    // Move out skeleton.tar.gz before we create the main bundle, no point having that included up twice.
    await fs.move(
      resolvePath(tmpDir, SKELETON_FILE),
      resolvePath(distDir, SKELETON_FILE),
    );

    // Create main bundle.tar.gz, with some tweaks to make it more likely hit Docker build cache.
    await createTarArchive(
      {
        file: resolvePath(distDir, BUNDLE_FILE),
        cwd: tmpDir,
        portable: true,
        noMtime: true,
        gzip: true,
      },
      [''],
    );
  } finally {
    await fs.remove(tmpDir);
  }
}
