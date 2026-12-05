/*
 * Copyright 2022 The Backstage Authors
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
import { detectProjectPackageManager } from '@backstage/cli-common/alpha';
import fs from 'fs-extra';
import yaml from 'yaml';

/**
 * Returns true if the current project is a monorepo.
 *
 * Uses a simple presence check on the `packages` field of a
 * `pnpm-workspace.yaml` file or the `workspaces` field in the root
 * `package.json`. Empty or invalid workspace config is treated as a monorepo;
 * we do not validate patterns. Like the lookup of the workspace root, a
 * `pnpm-workspace.yaml` file in a Yarn project is not read.
 *
 * @public
 */
export async function isMonoRepo(): Promise<boolean> {
  const rootPackageJsonPath = targetPaths.resolveWorkspaceRoot('package.json');
  const pkg = await fs.readJson(rootPackageJsonPath).catch(() => undefined);

  // pnpm declares workspace packages in pnpm-workspace.yaml rather than
  // package.json. Without a packages field the file only holds settings, and
  // the workspace only includes its root.
  const pnpmWorkspacePath = targetPaths.resolveWorkspaceRoot(
    'pnpm-workspace.yaml',
  );
  // Like the lookup of the workspace root, a Yarn project needs a package.json
  const isYarnProject =
    pkg !== undefined &&
    detectProjectPackageManager(targetPaths.workspaceRootDir, pkg).name ===
      'yarn';
  if ((await fs.pathExists(pnpmWorkspacePath)) && !isYarnProject) {
    try {
      const data = yaml.parse(await fs.readFile(pnpmWorkspacePath, 'utf8'));
      if (Array.isArray(data?.packages)) {
        return true;
      }
    } catch {
      return true;
    }
  }
  return Boolean(pkg?.workspaces);
}
