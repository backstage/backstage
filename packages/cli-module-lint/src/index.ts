/*
 * Copyright 2025 The Backstage Authors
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
import { createCliModule } from '@backstage/cli-node';
import packageJson from '../package.json';

export default createCliModule({
  packageJson,
  init: async reg => {
    reg.addPackageCommand({
      path: ['lint'],
      description: 'Lint a package',
      execute: { loader: () => import('./commands/package/lint') },
      // Keep in sync with the toggled registration in @backstage/cli-module-oxlint
      repoRun: {
        description: 'Lint all packages that lint with backstage-cli',
        flags: {
          fix: {
            type: Boolean,
            description: 'Attempt to automatically fix violations',
          },
          format: { type: String, description: 'Lint report output format' },
          maxWarnings: {
            type: Number,
            description:
              'Fail if more than this number of warnings. -1 allows warnings.',
          },
        },
      },
    });

    reg.addCommand({
      path: ['repo', 'lint'],
      description: 'Lint a repository',
      execute: { loader: () => import('./commands/repo/lint') },
    });
  },
});
