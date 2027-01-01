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
import chalk from 'chalk';
import { OptionValues } from 'commander';
import { command as generateClient } from './client';
import { command as generateServer } from './server';
import chokidar from 'chokidar';
import {
  getPathToCurrentOpenApiSpec,
  parseClientRuntimes,
  loadAndValidateOpenApiYaml,
} from '../../../../../lib/openapi/helpers';
import { debounce } from 'lodash';
import { ClientRuntime } from '../../../../../lib/openapi/constants';
import { block } from '../../../../../lib/runner';
import { SignalError } from '@backstage/cli-common';

export async function command(opts: OptionValues) {
  if (!opts.clientPackage && !opts.server) {
    console.log(
      chalk.red('Either --client-package or --server must be defined.'),
    );
    process.exit(1);
  }

  let clientRuntimes: ClientRuntime[];
  try {
    clientRuntimes = parseClientRuntimes(opts.clientRuntimes);
  } catch (err) {
    console.log(chalk.red(err.message));
    process.exit(1);
  }
  if (clientRuntimes.length > 0 && !opts.clientPackage) {
    console.log(chalk.red('--client-runtimes requires --client-package.'));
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
          clientRuntimes,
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
      failure => failure.reason instanceof SignalError,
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
          if (err instanceof SignalError) {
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
