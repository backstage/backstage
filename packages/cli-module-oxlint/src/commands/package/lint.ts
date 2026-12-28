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

import path from 'node:path';
import { cli } from 'cleye';
import { targetPaths } from '@backstage/cli-common';
import type { CliCommandContext } from '@backstage/cli-node';
import { lintCommandFlags } from '@backstage/cli-node';
import { executeOxlint } from '../../lib/executeOxlint';
import {
  lintFlagOptions,
  resolveLintOptionsFromConfig,
  resolveTargetLintOptions,
} from '../../lib/lintTargets';

export default async ({ args, info }: CliCommandContext) => {
  const { flags, _: directories } = cli(
    {
      booleanFlagNegation: true,
      flags: {
        config: {
          description:
            'Explicit Oxlint configuration file (defaults to discovery from the package directory)',
          type: String,
        },
        ...lintCommandFlags,
        printConfig: {
          description:
            'Print the resolved Oxlint configuration instead of linting',
          type: Boolean,
        },
      },
      help: { ...info, usage: `${info.usage} [directories...]` },
      parameters: ['[directories...]'],
    },
    undefined,
    args,
  );

  // Only a nested-safe config needs the root-only flags: it cannot carry
  // them itself, while a legacy .oxlintrc.js has Oxlint honor them in
  // place. Passing the flags in both places would be a double
  // specification. An explicit --config that is a nested config gets its
  // flags, exactly like a discovered one.
  // Absolutized once, relative to the package directory: both the option
  // resolver and `oxlint -c` receive the same absolute path
  const config = flags.config
    ? path.resolve(targetPaths.dir, flags.config)
    : undefined;
  const targetOptions = await (config
    ? resolveLintOptionsFromConfig(config)
    : resolveTargetLintOptions(targetPaths.dir));
  const nestedOptions = targetOptions?.nestedSafe ? targetOptions : undefined;

  await executeOxlint({
    command: 'package lint',
    cwd: targetPaths.dir,
    targets: [
      {
        configDir: targetPaths.dir,
        directories: directories.length ? directories : ['.'],
      },
    ],
    ...(nestedOptions ? lintFlagOptions(nestedOptions) : {}),
    ...flags,
    // The absolutized form of the --config value wins over the raw flag
    ...(config ? { config } : {}),
    // The command line flags spread above carry unset keys as undefined,
    // so a config max-warnings must be restored when the CLI does not set
    // one of its own
    ...(nestedOptions?.maxWarnings !== undefined &&
    flags.maxWarnings === undefined
      ? { maxWarnings: nestedOptions.maxWarnings }
      : {}),
  });
};
