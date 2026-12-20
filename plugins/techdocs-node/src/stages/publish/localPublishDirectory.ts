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

import { isChildPath, LoggerService } from '@backstage/backend-plugin-api';
import { targetPaths } from '@backstage/cli-common';
import fs from 'fs-extra';
import { resolve as resolvePath } from 'node:path';

/**
 * Returns the directory that the local publisher stores the generated docs
 * in by default, given the `static/docs` directory of
 * `@backstage/plugin-techdocs-backend`.
 *
 * @remarks
 *
 * That directory is used when it's inside the project, which is the
 * workspace root found from the working directory, as it is when the
 * dependencies of the backend are installed in the `node_modules` of the
 * project. When it's outside, for example in the global virtual store of
 * pnpm, which projects share, `node_modules/.cache/backstage/techdocs` in the
 * Backstage installation root is used instead. When no project is found from
 * the working directory, the directory is used as is.
 *
 * @param packageDocsDir - The `static/docs` directory of the TechDocs backend.
 * @param logger - Told where the docs are stored when they are moved.
 * @alpha
 */
export function resolveLocalPublishDirectory(
  packageDocsDir: string,
  logger: LoggerService,
): string {
  const workspaceRoot = targetPaths.workspaceRootDir;
  // Without a package.json, the working directory isn't in a project, and
  // the root is only the working directory itself
  if (!fs.existsSync(resolvePath(workspaceRoot, 'package.json'))) {
    return packageDocsDir;
  }
  // Resolves symlinks, so a package linked into node_modules from inside the
  // project counts as inside
  if (isChildPath(workspaceRoot, packageDocsDir)) {
    return packageDocsDir;
  }
  const cacheDir = targetPaths.resolveInstallationRoot(
    'node_modules',
    '.cache',
    'backstage',
    'techdocs',
  );
  logger.info(
    `The static/docs directory of @backstage/plugin-techdocs-backend, ${packageDocsDir}, is outside of the project in ${workspaceRoot}, ` +
      `for example in the global virtual store of pnpm, so the local publisher stores the generated docs in ${cacheDir} instead. ` +
      `Set techdocs.publisher.local.publishDirectory to choose the directory.`,
  );
  return cacheDir;
}
