#!/usr/bin/env node
/* eslint-disable @backstage/no-undeclared-imports */
/*
 * Copyright 2020 The Backstage Authors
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

// This script is used to determine whether a particular commit has changes
// that should lead to a release. It is run as part of the main master build
// to determine whether the release flow should be run as well.
//
// It has the following output which can be used later in GitHub actions:
//
// needs_release = 'true' | 'false'

import { execFile as execFileCb } from 'node:child_process';
import { resolve as resolvePath } from 'node:path';
import { promises as fs } from 'node:fs';
import { promisify } from 'node:util';
import { EOL } from 'node:os';
import { execErrorDetails } from './script-utils.ts';

const parentRef = process.env.COMMIT_SHA_BEFORE || 'HEAD^';

const execFile = promisify(execFileCb);

async function runPlain(cmd: string, ...args: string[]): Promise<string> {
  try {
    const { stdout } = await execFile(cmd, args, { shell: true });
    return stdout.trim();
  } catch (error) {
    const { code, stderr } = execErrorDetails(error);
    if (stderr) {
      process.stderr.write(stderr);
    }
    if (code === undefined) {
      throw error;
    }
    throw new Error(
      `Command '${[cmd, ...args].join(' ')}' failed with code ${code}`,
    );
  }
}

async function main() {
  process.chdir(resolvePath(import.meta.dirname, '..'));

  const githubOutput = process.env.GITHUB_OUTPUT;
  if (!githubOutput) {
    throw new Error('GITHUB_OUTPUT environment variable not set');
  }

  const diff = await runPlain(
    'git',
    'diff',
    '--name-only',
    parentRef,
    "'*/package.json'", // Git treats this as what would usually be **/package.json
  );
  const packageList = diff
    .split('\n')
    .filter(path => path.match(/^(packages|plugins)\/[^/]+\/package\.json$/));

  const packageVersions = await Promise.all(
    packageList.map(async path => {
      let name: string = '';
      let newVersion: string | undefined;
      let oldVersion: string | undefined;

      try {
        const data = JSON.parse(
          await runPlain('git', 'show', `${parentRef}:${path}`),
        ) as { name?: string; version?: string };
        name = data.name ?? '';
        oldVersion = data.version;
      } catch {
        oldVersion = '<none>';
      }

      try {
        const data = JSON.parse(await fs.readFile(path, 'utf8')) as {
          name?: string;
          version?: string;
        };
        name = data.name ?? '';
        newVersion = data.version;
      } catch (error) {
        if (execErrorDetails(error).code === 'ENOENT') {
          newVersion = '<none>';
        }
      }

      return { name, oldVersion, newVersion };
    }),
  );

  const newVersions = packageVersions.filter(
    ({ oldVersion, newVersion }) =>
      oldVersion !== newVersion &&
      oldVersion !== '<none>' &&
      newVersion !== '<none>',
  );

  if (newVersions.length === 0) {
    console.log('No package version bumps detected, no release needed');
    await fs.appendFile(githubOutput, `needs_release=false${EOL}`);
    return;
  }

  console.log('Package version bumps detected, a new release is needed');
  const maxLength = Math.max(...newVersions.map(_ => _.name.length));
  for (const { name, oldVersion, newVersion } of newVersions) {
    console.log(
      `  ${name.padEnd(maxLength, ' ')} ${oldVersion} to ${newVersion}`,
    );
  }
  await fs.appendFile(githubOutput, `needs_release=true${EOL}`);
}

main().catch(error => {
  console.error(error.stack);
  process.exit(1);
});
