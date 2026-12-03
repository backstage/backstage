/*
 * Copyright 2024 The Backstage Authors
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
import chalk from 'chalk';
import { command as generateClient } from './client';
import { command as generateServer } from './server';
import chokidar from 'chokidar';
import {
  getPathToCurrentOpenApiSpec,
  loadAndValidateOpenApiYaml,
} from '../../../../../lib/openapi/helpers';
import { debounce } from 'lodash';
import { block } from '../../../../../lib/runner';
import { SignalTerminatedError } from '../../../../../lib/waitForExitOrSignal';

type Options = {
  clientPackage?: string;
  server?: boolean;
  clientAdditionalProperties?: string;
  serverAdditionalProperties?: string;
  watch?: boolean;
};

export async function command(opts: Options) {
  if (!opts.clientPackage && !opts.server) {
    console.log(
      chalk.red('Either --client-package or --server must be defined.'),
    );
    process.exit(1);
  }

  const sharedCommand = async (abortSignal?: AbortController) => {
    const resolvedOpenapiPath = await getPathToCurrentOpenApiSpec();
    await loadAndValidateOpenApiYaml(resolvedOpenapiPath);
    const promises = [];
    const options = {
      isWatch: opts.watch,
      abortSignal,
    };
    if (opts.clientPackage) {
      promises.push(
        generateClient(
          opts.clientPackage,
          opts.clientAdditionalProperties,
          options,
        ),
      );
    }
    if (opts.server) {
      promises.push(generateServer(options, opts.serverAdditionalProperties));
    }
    // Let all generators finish before failing, so none is cut off mid-run.
    const results = await Promise.allSettled(promises);
    const failures = results.filter(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    );
    const signalFailure = failures.find(
      failure => failure.reason instanceof SignalTerminatedError,
    );
    if (signalFailure) {
      throw signalFailure.reason;
    }
    if (failures.length === 1) {
      throw failures[0].reason;
    } else if (failures.length > 1) {
      throw new Error(
        failures
          .map(failure => String(failure.reason?.message ?? failure.reason))
          .join('\n'),
      );
    }
  };

  if (opts.watch) {
    try {
      const resolvedOpenapiPath = await getPathToCurrentOpenApiSpec();
      let abortController = new AbortController();
      const watcher = chokidar.watch(resolvedOpenapiPath);

      // The generate command currently takes ~8 seconds to run, so let's debounce calling it so we don't have to cancel it so much.
      const debouncedCommand = debounce(() => {
        console.log('Detected changes! Regenerating...');
        abortController.abort();
        abortController = new AbortController();
        sharedCommand(abortController).catch(async err => {
          console.error(chalk.red('Error: ', err));
          // An interrupted run must stop the watcher, not keep it alive.
          if (err instanceof SignalTerminatedError) {
            await watcher.close();
            process.exit(1);
          }
        });
      }, 500);

      watcher.on('change', () => {
        debouncedCommand();
      });
      watcher.on('error', error => {
        console.error('Error happened', error);
      });

      watcher.on('ready', async () => {
        console.log(
          'Watching for changes in OpenAPI spec. Press Ctrl+C to stop.',
        );
      });

      debouncedCommand();
      await block();
    } catch (err) {
      console.error(chalk.red('Error: ', err));
      process.exit(1);
    }
  } else {
    try {
      await sharedCommand();
    } catch (err) {
      console.error(chalk.red('Error: ', err));
      process.exit(1);
    }
  }
}

export default async ({ args, info }: CliCommandContext) => {
  const {
    flags: {
      clientPackage,
      server,
      clientAdditionalProperties,
      serverAdditionalProperties,
      watch,
    },
  } = cli(
    {
      name: info.usage,
      flags: {
        clientPackage: {
          type: String,
          description:
            'Top-level path to where the client should be generated, ie packages/catalog-client.',
        },
        server: {
          type: Boolean,
          description: 'Generate server stub',
        },
        clientAdditionalProperties: {
          type: String,
          description:
            'Additional properties that can be passed to @openapitools/openapi-generator-cli',
        },
        serverAdditionalProperties: {
          type: String,
          description:
            'Additional properties that can be passed to @openapitools/openapi-generator-cli',
        },
        watch: {
          type: Boolean,
          description:
            'Watch the OpenAPI spec for changes and regenerate on save.',
        },
      },
    },
    undefined,
    args,
  );

  await command({
    clientPackage,
    server,
    clientAdditionalProperties,
    serverAdditionalProperties,
    watch,
  });
};
