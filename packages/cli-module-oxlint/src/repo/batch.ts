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

/**
 * The batch implementation of the `repo run lint` target: plain runs of a
 * uniform Oxlint selection are linted by one root-level process per flag
 * group, and the packages that cannot join are returned to per-package
 * dispatch. A failing root-level run throws an error that carries the
 * declined directories, so that the run target dispatches those per package
 * first and the failure still fails the run afterwards.
 */
export const lintBatch: NonNullable<CliRepoRunOptions['batch']> = async ({
  dirs,
  flagValues,
  signal,
}) => {
  const { runRepoLintBatch } = await import('../lib/runLintGroups');
  // The run target expects plain directories; per-package dispatch and the
  // --verbose fallback reason surface them from the run target's own data
  return runRepoLintBatch({
    command: 'repo run lint',
    dirs,
    flagValues,
    signal,
  });
};
