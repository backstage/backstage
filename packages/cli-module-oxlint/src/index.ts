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
import { hasOxlintConfig, repoHasOxlintConfigs } from './lib/lintTargets';
import { lintBatch } from './repo/batch';

/**
 * The Oxlint module of the Backstage CLI: it lints packages that carry an
 * Oxlint configuration with `package lint`, contributes the Oxlint batch
 * of the `repo run lint` target, and takes over `repo lint` once the
 * workspace contains Oxlint configurations.
 */
export default createCliModule({
  init: reg => {
    reg.addCommand({
      path: ['repo', 'lint'],
      description: 'Lint the repository using Oxlint',
      // Takes over the `repo lint` command when the workspace contains
      // Oxlint configurations, replacing the bundled ESLint lint. The
      // takeover is all-or-nothing: the command errors on selections that
      // are not uniform, pointing at `repo run lint` for mixed ones.
      if: async () => repoHasOxlintConfigs(),
      execute: { loader: async () => import('./commands/repo/lint') },
    });

    reg.addPackageCommand({
      path: ['lint'],
      description: 'Lint a package using oxlint',
      // Ambiguous or broken Oxlint configuration must not abort command
      // resolution; select the Oxlint variant and fail loudly inside the
      // command instead
      if: ({ dir }) => hasOxlintConfig(dir),
      execute: { loader: async () => import('./commands/package/lint') },
      // The lint run target is registered by @backstage/cli-module-lint;
      // this variant contributes only its batch implementation. Plain runs
      // of a uniform selection are linted by one root-level Oxlint process
      // per type-aware flag group; the command declines the packages that
      // cannot join, and the run target lints those per package as usual
      repoRun: {
        batch: lintBatch,
      },
    });
  },
  packageJson,
});
