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

import type { CliRepoRunOptions } from '@backstage/cli-node';

type LintBatchModule = typeof import('../lib/lintBatch');

/**
 * Native dynamic imports of CommonJS only expose the exports object as the
 * default export, the same as for run targets in the CLI
 */
function moduleExports(
  mod: LintBatchModule | { default: LintBatchModule },
): LintBatchModule {
  return 'runLintBatch' in mod ? mod : mod.default;
}

/**
 * The batch implementation of the `repo run lint` target. Packages with a
 * nested-safe config are linted by one root-level Oxlint process per
 * value of the `--type-aware` script flag, with a result for each package,
 * and the other packages are declined to be linted per package.
 */
export const lintBatch: NonNullable<CliRepoRunOptions['batch']> = async ({
  dirs,
  scriptArgs,
  flagValues,
  signal,
  report,
  message,
}) => {
  const { runLintBatch } = moduleExports(await import('../lib/lintBatch'));
  await runLintBatch({
    dirs,
    flagValues,
    message,
    report,
    scriptArgs,
    signal,
  });
};
