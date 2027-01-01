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

import { resolvePackagePath } from '@backstage/backend-plugin-api';
import { ForwardedError } from '@backstage/errors';
import chalk from 'chalk';
import fs from 'fs-extra';
import { resolve } from 'node:path';
import {
  ClientRuntime,
  OPENAPI_IGNORE_FILES,
  OUTPUT_PATH,
} from '../../../../../lib/openapi/constants';
import { createImportOrganizer } from '../../../../../lib/openapi/organize-imports';
import { SignalError, targetPaths } from '@backstage/cli-common';
import { runOutputWithStderr } from '../../../../../lib/runOutputWithStderr';
import {
  getClientRuntimeProperties,
  getDisabledClientRuntimeFiles,
  getOpenApiGeneratorKey,
  getPathToCurrentOpenApiSpec,
  toGeneratorAdditionalProperties,
} from '../../../../../lib/openapi/helpers';
import { writeManifest } from '../../../../../lib/openapi/manifest';

async function generate(
  outputDirectory: string,
  clientAdditionalProperties: string | undefined,
  clientRuntimes: ClientRuntime[],
  abortSignal?: AbortController,
) {
  const resolvedOpenapiPath = await getPathToCurrentOpenApiSpec();
  const resolvedOutputDirectory = targetPaths.resolveInstallationRoot(
    outputDirectory,
    OUTPUT_PATH,
  );
  const additionalProperties = toGeneratorAdditionalProperties({
    initialValue: clientAdditionalProperties,
    defaultValue: getClientRuntimeProperties(clientRuntimes),
  });
  const generatorKey = await getOpenApiGeneratorKey(resolvedOpenapiPath);

  const organizeImportsInDirectory = createImportOrganizer();
  await fs.emptyDir(resolvedOutputDirectory);

  await fs.writeFile(
    resolve(resolvedOutputDirectory, '.openapi-generator-ignore'),
    OPENAPI_IGNORE_FILES.join('\n'),
  );

  await runOutputWithStderr(
    [
      'node',
      require.resolve('@openapitools/openapi-generator-cli/main.js'),
      '--openapitools',
      resolvePackagePath(import.meta.url, 'openapitools.json'),
      'generate',
      '-i',
      resolvedOpenapiPath,
      '-o',
      resolvedOutputDirectory,
      '-g',
      'typescript',
      '-c',
      resolvePackagePath(
        import.meta.url,
        'templates/typescript-backstage-client.yaml',
      ),
      '--generator-key',
      generatorKey,
      ...(additionalProperties
        ? [`--additional-properties=${additionalProperties}`]
        : []),
    ],
    {
      signal: abortSignal?.signal,
      cwd: resolvePackagePath(import.meta.url),
    },
  );

  // The generator ignore file can not re-ignore the files that `!apis/*.client.ts`
  // keeps, so drop the runtimes that are not enabled here instead.
  for (const file of getDisabledClientRuntimeFiles(clientRuntimes)) {
    fs.removeSync(resolve(resolvedOutputDirectory, file));
  }

  const parentDirectory = resolve(resolvedOutputDirectory, '..');

  await fs.writeFile(
    resolve(parentDirectory, 'index.ts'),
    `//\nexport * from './generated';\n`,
  );

  // Merge duplicate imports and remove unused ones in generated files
  organizeImportsInDirectory(resolvedOutputDirectory);

  await runOutputWithStderr(
    ['yarn', 'backstage-cli', 'package', 'lint', '--fix', parentDirectory],
    { signal: abortSignal?.signal },
  );

  fs.removeSync(resolve(resolvedOutputDirectory, '.openapi-generator-ignore'));
  fs.removeSync(resolve(resolvedOutputDirectory, '.gitattributes'));

  fs.rmSync(resolve(resolvedOutputDirectory, 'docs'), {
    recursive: true,
    force: true,
  });
  fs.rmSync(resolve(resolvedOutputDirectory, '.openapi-generator'), {
    recursive: true,
    force: true,
  });

  await writeManifest({
    kind: 'client',
    generatedDir: resolvedOutputDirectory,
    specPath: resolvedOpenapiPath,
    additionalProperties,
  });
}

export async function command(
  outputPackage: string,
  clientAdditionalProperties?: string,
  clientRuntimes: ClientRuntime[] = [],
  {
    abortSignal,
    isWatch = false,
  }: { abortSignal?: AbortController; isWatch?: boolean } = {},
): Promise<void> {
  try {
    await generate(
      outputPackage,
      clientAdditionalProperties,
      clientRuntimes,
      abortSignal,
    );
    console.log(
      chalk.green(`Generated client in ${outputPackage}/${OUTPUT_PATH}`),
    );
  } catch (err) {
    if (err.name === 'AbortError') {
      console.debug('Client generation aborted.');
      return;
    }
    // An interrupted run must stop the command, even in watch mode.
    if (err instanceof SignalError) {
      throw err;
    }
    if (isWatch) {
      console.log(chalk.red(`Client generation failed:`));
      console.group();
      console.log(chalk.red(err.message));
      console.groupEnd();
      return;
    }
    throw new ForwardedError('OpenAPI client generation failed', err);
  }
}
