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

// This script is used to verify that the branch that we're patching is correct, and that we're not patching branches like master

import { execFile as execFileCb } from 'node:child_process';
import { resolve as resolvePath } from 'node:path';
import { promises as fs } from 'node:fs';
import { promisify } from 'node:util';
import semver from 'semver';
import { execErrorDetails, errorMessage } from './script-utils.ts';

const baseRef = process.env.GITHUB_BASE_REF || 'master';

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

  const oldContent = await runPlain(
    'git',
    'show',
    `origin/${baseRef}:package.json`,
  );

  const { version: oldVersion } = JSON.parse(oldContent) as {
    version: string;
  };
  const { version: newVersion } = JSON.parse(
    await fs.readFile('package.json', 'utf8'),
  ) as { version: string };

  if (oldVersion === newVersion) {
    return;
  }

  const versionDiff = semver.diff(oldVersion, newVersion);
  if (baseRef === 'master' && versionDiff === 'patch') {
    throw new Error('Refusing to release a patch bump on the master branch');
  }
}

main().catch((error: unknown) => {
  console.error(errorMessage(error));
  process.exit(1);
});
