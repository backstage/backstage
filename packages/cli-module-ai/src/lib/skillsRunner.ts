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

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { errorMessage } from './errorMessage';
import { escapeControl } from './format';
import { childEnv } from './skillsEnv';
import { formatSkillsJson } from './skillsFormat';
import { buildSkillsArgs, type SkillsInvocation } from './skillsPlan';

/**
 * Runs `skills` with the given arguments and resolves with its exit code. An
 * aborted signal stops the process.
 */
export type SkillsRunner = (
  args: string[],
  env: Record<string, string>,
  cwd?: string,
  signal?: AbortSignal,
) => Promise<number>;

/** The oldest Node.js version that the pinned `skills` package supports. */
const MIN_SKILLS_NODE = [22, 20, 0];

/** Throws with a clear message when this Node.js is too old to run `skills`. */
export function assertSkillsNodeVersion(
  version: string = process.versions.node,
): void {
  const current = version.split('.').map(Number);
  for (let i = 0; i < MIN_SKILLS_NODE.length; i++) {
    const have = current[i] ?? 0;
    if (have !== MIN_SKILLS_NODE[i]) {
      if (have > MIN_SKILLS_NODE[i]) return;
      throw new Error(
        `Installing skills requires Node.js ${MIN_SKILLS_NODE.join(
          '.',
        )} or later, but you are running ${version}`,
      );
    }
  }
}

/**
 * Runs one `skills add` per invocation, continuing past failures. When the
 * signal is aborted, the running installation is stopped and the signal's
 * reason is thrown.
 */
export async function runSkills(
  invocations: SkillsInvocation[],
  run: SkillsRunner,
  log: (message: string) => void = message =>
    process.stderr.write(`${message}\n`),
  cwd?: string,
  onResult?: (invocation: SkillsInvocation, ok: boolean) => void,
  signal?: AbortSignal,
): Promise<{ failed: string[] }> {
  const failed: string[] = [];
  for (const invocation of invocations) {
    signal?.throwIfAborted();
    try {
      const code = await run(
        buildSkillsArgs(invocation),
        invocation.env,
        cwd,
        signal,
      );
      signal?.throwIfAborted();
      if (code !== 0) {
        failed.push(invocation.ref);
        log(`skills add failed for ${invocation.ref} (exit code ${code})`);
      }
      onResult?.(invocation, code === 0);
    } catch (error) {
      signal?.throwIfAborted();
      failed.push(invocation.ref);
      log(`skills add failed for ${invocation.ref}: ${errorMessage(error)}`);
      onResult?.(invocation, false);
    }
  }
  return { failed };
}

/** Finds the `skills` CLI entry point inside this module's own dependencies. */
export function resolveSkillsBin(): string {
  const packageJsonPath = require.resolve('skills/package.json');
  const pkg: { bin: { skills: string } } = JSON.parse(
    fs.readFileSync(packageJsonPath, 'utf8'),
  );
  return path.resolve(path.dirname(packageJsonPath), pkg.bin.skills);
}

/**
 * Creates a runner for `skills`. `skills` is run with `--json`, so its result
 * is read from standard output, and its progress goes to standard error. In
 * quiet mode both are discarded, so that
 * nothing but the caller's own output reaches it, and otherwise it is printed
 * as a short summary. Standard input is closed so that it can never prompt.
 */
export function createSkillsRunner(
  bin: string = resolveSkillsBin(),
  options: { quiet?: boolean } = {},
): SkillsRunner {
  return (args, env, cwd, signal) =>
    new Promise((resolve, reject) => {
      const child = spawn(process.execPath, [bin, ...args], {
        signal,
        // --json sends the installer's progress to stderr, so quiet mode
        // discards both streams.
        stdio: [
          'ignore',
          options.quiet ? 'ignore' : 'pipe',
          options.quiet ? 'ignore' : 'inherit',
        ],
        cwd,
        // skills reports telemetry that can include the source repository
        // path, so it is off unless the user has set DISABLE_TELEMETRY.
        env: childEnv(env),
      });
      let output = '';
      child.stdout?.setEncoding('utf8');
      child.stdout?.on('data', chunk => {
        output += chunk;
      });
      child.on('error', reject);
      child.on('close', code => {
        if (output.trim()) {
          process.stdout.write(
            `${escapeControl(formatSkillsJson(output.trim()))}\n`,
          );
        }
        resolve(code ?? 1);
      });
    });
}
