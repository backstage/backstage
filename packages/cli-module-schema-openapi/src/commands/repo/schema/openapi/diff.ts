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
import { PackageGraph } from '@backstage/cli-node';
import { resolvePackagePath } from '@backstage/backend-plugin-api';
import { SignalError, targetPaths } from '@backstage/cli-common';
import { runOutputWithStderr } from '../../../../lib/runOutputWithStderr';
import {
  DEFAULT_BASE_REF,
  YAML_SCHEMA_PATH,
} from '../../../../lib/openapi/constants';
import { ensureOasdiffInstalled } from '../../../../lib/util';
import chalk from 'chalk';
import {
  relative as relativePath,
  resolve as resolvePath,
  join,
  sep,
  posix,
} from 'node:path';
import { pathExists } from 'fs-extra';

type Options = {
  since?: string;
};

// Output is parsed or printed as-is, so don't let run() force colors
const noColor = { env: { FORCE_COLOR: undefined } };

export async function command(opts: Options) {
  await ensureOasdiffInstalled();

  let packages = await PackageGraph.listTargetPackages();

  let since = '';
  if (opts.since) {
    since = await runOutputWithStderr(
      ['git', 'rev-parse', opts.since],
      noColor,
    );
    const changedFiles = await runOutputWithStderr(
      ['git', 'diff', '--name-only', '--relative', since],
      { cwd: targetPaths.installationRootDir, ...noColor },
    );

    const changedOpenApiSpecs = changedFiles
      .split('\n')
      .filter(e => e.endsWith(YAML_SCHEMA_PATH))
      .map(e => resolvePath(targetPaths.installationRootDir, e));

    packages = packages.filter(pkg =>
      changedOpenApiSpecs.some(e => e.startsWith(`${pkg.dir}${sep}`)),
    );
  }

  const packagesWithSpecs = [];
  for (const pkg of packages) {
    const specPath = join(pkg.dir, YAML_SCHEMA_PATH);
    if (await pathExists(specPath)) {
      packagesWithSpecs.push(pkg);
    }
  }

  if (packagesWithSpecs.length === 0) {
    console.log('No OpenAPI spec changes detected.');
    return;
  }

  // Git refs use paths relative to the repository, even for nested installations.
  const gitPrefix = await runOutputWithStderr(
    ['git', 'rev-parse', '--show-prefix'],
    { cwd: targetPaths.installationRootDir, ...noColor },
  );
  const sha = await runOutputWithStderr(['git', 'rev-parse', 'HEAD'], noColor);

  console.log(`### Summary for commit (${sha})\n`);

  const templatePath = resolvePackagePath(
    import.meta.url,
    'templates/oasdiff-changelog.tmpl',
  );

  let hasFailures = false;

  for (const pkg of packagesWithSpecs) {
    const specPath = join(pkg.dir, YAML_SCHEMA_PATH);
    const relativeSpecPath = relativePath(
      targetPaths.installationRootDir,
      specPath,
    )
      .split(sep)
      .join(posix.sep);
    const pkgName = relativePath(targetPaths.installationRootDir, pkg.dir)
      .split(sep)
      .join(posix.sep);
    const baseRef = since || DEFAULT_BASE_REF;
    const baseSpec = `${baseRef}:${gitPrefix}${relativeSpecPath}`;

    try {
      const output = await runOutputWithStderr(
        [
          'oasdiff',
          'changelog',
          baseSpec,
          relativeSpecPath,
          '--format',
          'markdown',
          '--template',
          templatePath,
        ],
        { cwd: targetPaths.installationRootDir, ...noColor },
      );
      if (output) {
        console.log(`## ${pkgName}\n`);
        console.log(output);
        console.log();
      }
    } catch (err) {
      // An interrupted run must stop the command, not move on to the next package.
      if (err instanceof SignalError) {
        throw err;
      }
      hasFailures = true;
      console.log(`## ${pkgName}\n`);
      console.error(
        chalk.red(
          `Failed to diff OpenAPI spec: ${
            err instanceof Error ? err.message : 'Unknown error'
          }\n`,
        ),
      );
    }
  }

  if (hasFailures) {
    process.exit(1);
  }
}

export default async ({ args, info }: CliCommandContext) => {
  const {
    flags: { since },
  } = cli(
    {
      name: info.usage,
      flags: {
        since: {
          type: String,
          description: 'Diff the API against a specific ref',
          default: DEFAULT_BASE_REF,
        },
      },
    },
    undefined,
    args,
  );

  await command({ since });
};
