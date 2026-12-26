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

import { InputError } from '@backstage/errors';

/**
 * The lint flag definitions shared by the lint CLI modules, so that the
 * package command, the repo command and the run target of each module
 * accept the same flags with the same descriptions.
 *
 * The values fit both a cleye flag definition and a `repoRun` flag of
 * `@backstage/cli-node`. The descriptions are deliberately not part of
 * the exported type, so rewording them does not change the API report.
 *
 * @public
 */
export const lintCommandFlags: {
  fix: { type: BooleanConstructor; description: string };
  fixSuggestions: { type: BooleanConstructor; description: string };
  fixDangerously: { type: BooleanConstructor; description: string };
  maxWarnings: { type: NumberConstructor; description: string };
} = {
  fix: {
    type: Boolean,
    description: 'Attempt to automatically fix violations',
  },
  fixSuggestions: {
    type: Boolean,
    description: 'Apply auto-fixable suggestions; may change program behavior',
  },
  fixDangerously: {
    type: Boolean,
    description: 'Apply fixes and suggestions the linter considers dangerous',
  },
  maxWarnings: {
    type: Number,
    description:
      'Fail if more than this number of warnings are reported. -1 allows warnings. Defaults to no limit.',
  },
};

/**
 * Validates a --max-warnings value: a non-negative integer, or -1 meaning
 * no limit. An empty string like the value of a bare `--max-warnings=`
 * parses as 0, so it is rejected as well.
 *
 * @throws InputError when the value is not valid
 *
 * @public
 */
export function validateMaxWarnings(value: number | string): number {
  let parsed: number;
  if (typeof value === 'number') {
    parsed = value;
  } else if (value.trim() === '') {
    parsed = Number.NaN;
  } else {
    parsed = Number(value);
  }
  if (!Number.isInteger(parsed) || parsed < -1) {
    throw new InputError(
      `Invalid "--max-warnings" value, expected a non-negative integer or -1 but got ${JSON.stringify(
        value,
      )}`,
    );
  }
  return parsed;
}
