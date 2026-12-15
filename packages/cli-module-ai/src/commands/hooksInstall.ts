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

import { cli } from 'cleye';
import fs from 'node:fs';
import type { CliCommandContext } from '@backstage/cli-node';
import { getMainCheckoutRoot, getRepoRoot } from '../lib/gitRemote';
import { style, symbols } from '../lib/format';
import { installHooks } from '../lib/installHooks';
import { errorMessage } from '../lib/errorMessage';

export default async ({ args, info }: CliCommandContext) => {
  const { flags } = cli(
    {
      name: info.usage,
      help: {
        description:
          'Install a session start hook that keeps catalog AI skills in sync. ' +
          'Supported on POSIX platforms only; the command fails with an error ' +
          'on Windows, also with --dry-run.',
      },
      flags: {
        agent: {
          type: [String] as const,
          description: 'Agent to install the hook for, repeatable (required)',
          default: [] as string[],
        },
        instance: {
          type: String,
          description: 'Name of the instance the hook uses',
        },
        'allow-file-sources': {
          type: Boolean,
          description:
            'Let the hook install skills whose source location is a local directory (file:)',
        },
        verbose: {
          type: Boolean,
          description: 'Print the full resulting hook files (dry run only)',
        },
        'dry-run': {
          type: Boolean,
          description: 'Print the resulting hook files without writing them',
        },
      },
    },
    undefined,
    args,
  );

  if (flags.agent.length === 0) {
    throw new Error(
      'Pass --agent <id> at least once (for example claude-code or codex).',
    );
  }
  if (flags.verbose && !flags['dry-run']) {
    throw new Error('--verbose can only be used with --dry-run');
  }
  if (process.platform === 'win32') {
    throw new Error(
      'Installing hooks is only supported on POSIX platforms, not Windows.',
    );
  }
  // The hook runs the CLI that is running this command, by absolute path.
  const entryPoint = process.argv[1];
  if (!entryPoint) {
    throw new Error('Could not determine the path of the running CLI');
  }

  let scriptPath: string;
  try {
    scriptPath = fs.realpathSync(entryPoint);
  } catch (error) {
    throw new Error(
      `Could not determine the path of the running CLI: ${errorMessage(error)}`,
    );
  }
  const repoRoot = await getRepoRoot();
  if (!repoRoot) {
    throw new Error(
      'Installing hooks requires a Git repository, but the current directory is not inside one.',
    );
  }
  // Claude Code reads personal settings from the main checkout in a worktree.
  const agentRootDirs = flags.agent.includes('claude-code')
    ? { 'claude-code': (await getMainCheckoutRoot()) ?? repoRoot }
    : undefined;
  const results = await installHooks({
    agents: flags.agent,
    rootDir: repoRoot,
    agentRootDirs,
    execPath: process.execPath,
    scriptPath,
    instance: flags.instance,
    allowFileSources: Boolean(flags['allow-file-sources']),
    dryRun: Boolean(flags['dry-run']),
  });

  for (const result of results) {
    const preserved =
      result.preservedSettings > 0
        ? `, ${result.preservedSettings} top-level ${
            result.preservedSettings === 1 ? 'setting' : 'settings'
          } kept`
        : '';
    if (result.written) {
      process.stdout.write(
        `${symbols.ok} Installed the ${result.agent} hook in ${result.file}\n`,
      );
      process.stdout.write(
        `  ${style.muted(`runs: ${result.displayCommand}`)}\n`,
      );
      if (result.notice) {
        process.stdout.write(`  ${result.notice}\n`);
      }
      for (const warning of result.warnings) {
        process.stderr.write(`${warning}\n`);
      }
      if (result.excludedFrom) {
        process.stdout.write(
          `  Added the file to ${result.excludedFrom} so that it is not committed\n`,
        );
      }
    } else {
      process.stdout.write(
        `Would write ${result.file} (${result.agent}${preserved})\n`,
      );
      process.stdout.write(
        `  SessionStart ${symbols.ok} ${style.muted(result.displayCommand)}\n`,
      );
      if (flags.verbose) {
        process.stdout.write(`\n${result.json}`);
      }
    }
  }
};
