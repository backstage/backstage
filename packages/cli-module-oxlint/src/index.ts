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
import { lintBatch } from './repo/batch';

export default createCliModule({
  init: reg => {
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
      execute: { loader: async () => import('./commands/package/lint') },
      // The lint target itself is registered by @backstage/cli-module-lint.
      // This variant adds a batch implementation, which lints the packages
      // with a nested-safe config from the repository root, and declares
      // the same flags so that they are forwarded to the batch as well.
      repoRun: {
        flags: {
          fix: {
            type: Boolean,
            description: 'Attempt to automatically fix violations',
          },
          maxWarnings: {
            type: Number,
            description:
              'Fail if more than this number of warnings are reported. -1 allows warnings.',
          },
        },
        batch: lintBatch,
      },
    });
  },
  packageJson,
});
