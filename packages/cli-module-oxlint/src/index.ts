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
      if: ({ dir }) => Boolean(resolveOxlintConfig(dir)),
      execute: { loader: () => import('./commands/package/lint') },
    });

    reg.addRunTarget('lint', {
      description: 'Lint each package using oxlint',
      packageCommand: ['package', 'lint'],
      flags: {
        fix: {
          type: Boolean,
          description: 'Attempt to automatically fix violations',
        },
        maxWarnings: {
          type: Number,
          description:
            'Fail if a package has more than this number of warnings',
        },
      },
    });

    reg.addCommand({
      path: ['repo', 'lint'],
      description: 'Lint the repository using oxlint',
      execute: { loader: () => import('./commands/repo/lint') },
    });
  },
});
