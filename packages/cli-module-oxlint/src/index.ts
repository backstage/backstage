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
import { createCliModule } from '@backstage/cli-node';
import packageJson from '../package.json';
import { resolveOxlintConfig } from './lib/oxlint';

export default createCliModule({
  packageJson,
  init: async reg => {
    reg.addPackageCommand({
      path: ['lint'],
      description: 'Lint a package using oxlint',
      // Ambiguous or broken Oxlint configuration must not abort command
      // resolution; select the Oxlint variant and fail loudly inside the
      // command instead
      if: ({ dir }) => {
        try {
          return Boolean(resolveOxlintConfig(dir));
        } catch {
          return true;
        }
      },
      execute: { loader: () => import('./commands/package/lint') },
      // Keep in sync with the untoggled registration in @backstage/cli-module-lint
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
  },
});
