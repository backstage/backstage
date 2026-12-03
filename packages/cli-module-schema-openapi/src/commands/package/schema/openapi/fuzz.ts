/*
 * Copyright 2023 The Backstage Authors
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

import { cli } from 'cleye';
import type { CliCommandContext } from '@backstage/cli-node';
import fs from 'fs-extra';
import { run, runOutput, targetPaths } from '@backstage/cli-common';
import chalk from 'chalk';
import { getPathToCurrentOpenApiSpec } from '../../../../lib/openapi/helpers';
import { ConfigSources } from '@backstage/config-loader';
import { loadYaml } from '../../../../lib/yaml';
import { join } from 'node:path';
import { sync as existsSync } from 'command-exists';
import { waitForExitOrSignal } from '../../../../lib/waitForExitOrSignal';

type Options = {
  limit?: string;
  workers?: string;
  debug?: boolean;
  excludeChecks?: string;
  useGuest?: boolean;
};

async function fuzz(opts: Options) {
  const resolvedOpenapiPath = await getPathToCurrentOpenApiSpec();

  if (!existsSync('st')) {
    console.log(
      chalk.red(
        `Please install schemathesis globally with 'python -m pip install "schemathesis>=4"'. Then run this command again.`,
      ),
    );
    process.exit(1);
  }

  const version = await runOutput(['st', '--version']);
  if (Number(version.match(/version (\d+)\./)?.[1]) < 4) {
    console.log(
      chalk.red(
        `Schemathesis 4 or newer is required, found '${version}'. Please upgrade with 'python -m pip install "schemathesis>=4"'. Then run this command again.`,
      ),
    );
    process.exit(1);
  }

  const openapiSpec = loadYaml(
    await fs.readFile(resolvedOpenapiPath, 'utf8'),
  ) as { info: { title: string } };
  const configSource = ConfigSources.default({
    rootDir: targetPaths.installationRootDir,
  });
  const config = await ConfigSources.toConfig(configSource);
  const pluginId = openapiSpec.info.title;
  const args: string[] = [];
  if (opts.debug) {
    args.push(
      '--report-vcr-path',
      targetPaths.resolveInstallationRoot(
        join('.cassettes', `${pluginId}.yml`),
      ),
    );
  }

  if (opts.limit) {
    args.push('--max-examples', opts.limit);
  }
  args.push('--workers', opts.workers ?? '2');

  if (opts.useGuest) {
    // TODO: @sennyeya This should leverage the `guest-provider` if available.
    args.push('--header', `Authorization: Basic guest`);
  } else {
    // This is just here to prevent any "Invalid JWT" errors during execution.
    args.push('--header', `Authorization: Basic test`);
  }

  if (opts.excludeChecks) {
    args.push('--exclude-checks', opts.excludeChecks);
  }

  await waitForExitOrSignal(
    run(
      [
        'st',
        'run',
        '--checks',
        'all',
        ...args,
        `${config.getString('backend.baseUrl')}/api/${pluginId}/openapi.json`,
      ],
      {
        stdio: ['ignore', 'inherit', 'ignore'],
      },
    ),
  );
}

export async function command(opts: Options) {
  try {
    await fuzz(opts);
    console.log(chalk.green(`Successfully fuzzed.`));
  } catch (err) {
    console.log(chalk.red(`OpenAPI fuzzing failed.`));
    console.error(err);
    process.exit(1);
  }
}

export default async ({ args, info }: CliCommandContext) => {
  const {
    flags: { limit, workers, debug, excludeChecks },
  } = cli(
    {
      name: info.usage,
      flags: {
        limit: {
          type: String,
          description: 'Maximum number of requests to send.',
        },
        workers: {
          type: String,
          description: 'Number of workers to use',
          default: '2',
        },
        debug: {
          type: Boolean,
          description: `Enable debug mode, which will save cassettes to '.cassettes/{pluginId}.yml'`,
        },
        excludeChecks: {
          type: String,
          description: 'Exclude checks from schemathesis run',
        },
      },
    },
    undefined,
    args,
  );

  await command({ limit, workers, debug, excludeChecks });
};
