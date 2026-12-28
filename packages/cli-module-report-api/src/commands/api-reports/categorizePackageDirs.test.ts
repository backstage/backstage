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

import { createMockDirectory } from '@backstage/backend-test-utils';
import { overrideTargetPaths } from '@backstage/cli-common/testUtils';
import { categorizePackageDirs } from './categorizePackageDirs';

it('continues scanning after skipping packages without roles and inline packages', async () => {
  const project = createMockDirectory();
  overrideTargetPaths(project.path);
  // Fill the entire worker pool with skipped packages before the CLI module.
  const skipped = Array.from({ length: 20 }, (_, i) => `skip-${i}`);
  project.setContent({
    tools: {
      'package.json': JSON.stringify({ backstage: { role: 'cli-module' } }),
      migrations: { '001.js': '' },
    },
    ...Object.fromEntries(
      skipped.map((dir, i) => [
        dir,
        {
          'package.json': JSON.stringify(
            i % 2 ? {} : { backstage: { role: 'node-library', inline: true } },
          ),
        },
      ]),
    ),
  });

  await expect(categorizePackageDirs(['tools', ...skipped])).resolves.toEqual({
    tsPackageDirs: ['tools'],
    cliPackageDirs: ['tools'],
    sqlPackageDirs: ['tools'],
  });
});
