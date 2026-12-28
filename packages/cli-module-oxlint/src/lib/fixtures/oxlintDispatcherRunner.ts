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

// Stand-in CLI that registers the lint command around executeOxlint, so
// the dispatcher can be driven through runCli in a real subprocess. The
// test copies this file into a temporary workspace. CommonJS semantics are
// required: the TS sources it loads go through the repo's node transform,
// which registers a require hook that ESM imports bypass.
import type { CliCommand } from '@backstage/cli-node';

const path = require('node:path');

const root = process.env.BACKSTAGE_TEST_ROOT;
require(path.join(root, 'packages/cli/config/nodeTransform.cjs'));

const { createCliModule } = require(path.join(
  root,
  'packages/cli-node/src/cli-module/createCliModule.ts',
));
const { runCli } = require(path.join(
  root,
  'packages/cli-node/src/cli-module/runCli.ts',
));
const { executeOxlint } = require(path.join(
  root,
  'packages/cli-module-oxlint/src/lib/executeOxlint.ts',
));

const cliPlugin = createCliModule({
  init: (registry: { addCommand: (command: CliCommand) => void }) =>
    registry.addCommand({
      description: 'Run Oxlint fixture',
      execute: () =>
        executeOxlint({
          command: 'lint',
          cwd: root,
          fix: process.env.OXLINT_FIX === 'true',
          maxWarnings:
            process.env.OXLINT_MAX_WARNINGS === undefined ||
            process.env.OXLINT_MAX_WARNINGS === ''
              ? undefined
              : Number(process.env.OXLINT_MAX_WARNINGS),
          nestedConfig: process.env.OXLINT_NESTED === 'true' || undefined,
          oxlintBin: process.env.OXLINT_BIN || undefined,
          targets: JSON.parse(process.env.OXLINT_TARGETS ?? '[]'),
          typeAware: process.env.OXLINT_TYPE_AWARE === 'true' || undefined,
          typeCheck: process.env.OXLINT_TYPE_CHECK === 'true' || undefined,
        }),
      path: ['lint'],
    }),
  packageJson: { name: '@backstage/oxlint-dispatcher-test' },
});
runCli({ modules: [cliPlugin], name: 'oxlint-test-cli' });
