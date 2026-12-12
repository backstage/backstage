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
import { shellQuote as quote } from './shellQuote';
import type { SkillDecision } from './selectSkills';

export interface SkillsInvocation {
  /** Entity ref of the skill, for reporting. */
  ref: string;
  /** Source argument for `skills add`: the skill's own tree URL. */
  source: string;
  agents: string[];
  global: boolean;
  /** Extra environment variables, `GH_HOST` for GitHub Enterprise sources. */
  env: Record<string, string>;
  /**
   * The name in the SKILL.md at the source, once it has been checked. It is
   * passed to `skills add --skill`, so that only that skill is installed and
   * never other skills in folders below it.
   */
  skill?: string;
}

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

/** Plans one `skills add` per distinct skill source. */
export function planSkillsInvocations(
  decisions: SkillDecision[],
  options: { agents: string[]; global: boolean },
): SkillsInvocation[] {
  const bySource = new Map<string, SkillsInvocation>();
  const ordered = [...decisions].sort((a, b) => a.ref.localeCompare(b.ref));
  for (const decision of ordered) {
    if (decision.status !== 'selected' || !decision.source) continue;
    const { installUrl, ghHost } = decision.source;
    const agents = decision.agents ?? options.agents;
    const existing = bySource.get(installUrl);
    if (existing) {
      // A shared source is installed once, into every agent that any of its
      // skills targets.
      existing.agents = options.agents.filter(
        agent => existing.agents.includes(agent) || agents.includes(agent),
      );
      continue;
    }
    bySource.set(installUrl, {
      ref: decision.ref,
      source: installUrl,
      agents,
      global: options.global,
      env: ghHost ? { GH_HOST: ghHost } : {},
    });
  }
  return [...bySource.values()].sort((a, b) =>
    a.source.localeCompare(b.source),
  );
}

/**
 * Throws when two skills have the same name, so that the second would replace
 * the first. The folder of each skill comes from the name in its SKILL.md.
 * `skills` records skills by name, in `skills-lock.json` for a project and in
 * its global lock file, so two skills with the same name replace each other
 * in the lock file even when they target agents with separate skills
 * directories. Agents can also share a skills directory, such as Codex and
 * Cursor in `.agents/skills`.
 */
export function assertDistinctInstallFolders(
  resolved: { invocation: SkillsInvocation; folder: string }[],
): void {
  const owners = new Map<string, SkillsInvocation>();
  const conflicts: string[] = [];
  for (const { invocation, folder } of resolved) {
    const owner = owners.get(folder);
    if (!owner) {
      owners.set(folder, invocation);
    } else if (owner !== invocation) {
      conflicts.push(
        `${owner.ref} and ${invocation.ref} are both installed as "${folder}"`,
      );
    }
  }
  if (conflicts.length > 0) {
    throw new Error(
      `Some skills have the same name and would replace each other, so nothing was installed: ${conflicts.join(
        '; ',
      )}. Give each skill a distinct name in its SKILL.md.`,
    );
  }
}

export function buildSkillsArgs(invocation: SkillsInvocation): string[] {
  return [
    'add',
    invocation.source,
    ...invocation.agents.flatMap(agent => ['-a', agent]),
    ...(invocation.skill ? ['--skill', invocation.skill] : []),
    '-y',
    // Copy into each agent's own skills directory. By default skills copies
    // into the shared .agents/skills and symlinks from there, which would
    // also expose the skill to agents that it does not target.
    '--copy',
    // Makes a failed installation exit with a failing status.
    '--json',
    ...(invocation.global ? ['-g'] : []),
  ];
}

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
 * Tokens that `skills` or `gh` send to the host in `GH_HOST`. `skills` sends
 * `GITHUB_TOKEN` and `GH_TOKEN` to `https://$GH_HOST/api/v3`, and `gh` sends
 * the enterprise tokens to `GH_HOST`.
 */
const HOST_TOKEN_VARIABLES = [
  'GITHUB_TOKEN',
  'GH_TOKEN',
  'GH_ENTERPRISE_TOKEN',
  'GITHUB_ENTERPRISE_TOKEN',
];

/**
 * Whether tokens must be kept from the invocation's GH_HOST. That host comes
 * from catalog data, so unless it is the host the user set themselves, tokens
 * for other hosts must stay away from it.
 */
export function keepsTokensFromHost(env: Record<string, string>): boolean {
  return Boolean(
    env.GH_HOST &&
      env.GH_HOST.toLowerCase() !== process.env.GH_HOST?.trim().toLowerCase(),
  );
}

export function childEnv(env: Record<string, string>): NodeJS.ProcessEnv {
  const result: NodeJS.ProcessEnv = {
    DISABLE_TELEMETRY: '1',
    ...process.env,
    ...env,
  };
  if (keepsTokensFromHost(env)) {
    for (const name of HOST_TOKEN_VARIABLES) {
      delete result[name];
    }
  }
  return result;
}

/**
 * Formats the command that the runner would run, for the user to run
 * themselves, with the same environment policy as the runner. Only the names
 * of inherited tokens are printed, never their values.
 */
export function formatSkillsCommand(invocation: SkillsInvocation): string {
  const unset = keepsTokensFromHost(invocation.env)
    ? HOST_TOKEN_VARIABLES.filter(name => process.env[name] !== undefined)
    : [];
  const assignments = Object.entries({
    ...(process.env.DISABLE_TELEMETRY === undefined
      ? { DISABLE_TELEMETRY: '1' }
      : {}),
    ...invocation.env,
  }).map(([name, value]) => `${name}=${quote(value)}`);
  // Control characters in values from the catalog are made visible, so that
  // printing the command cannot send escape sequences to the terminal.
  return escapeControl(
    [
      ...(unset.length > 0
        ? ['env', ...unset.flatMap(name => ['-u', name])]
        : []),
      ...assignments,
      'skills',
      ...buildSkillsArgs(invocation).map(quote),
    ].join(' '),
  );
}

/**
 * Prints the JSON result that `skills add --json` writes to standard output
 * as one line per skill, or as it is when it is not the expected array.
 */
export function formatSkillsJson(output: string): string {
  let results: unknown;
  try {
    results = JSON.parse(output);
  } catch {
    return output;
  }
  if (!Array.isArray(results)) {
    return output;
  }
  return results
    .map((result: { name?: string; status?: string; error?: string }) =>
      result.status === 'installed'
        ? `Installed ${result.name}`
        : `${result.name ?? 'skill'}: ${result.status ?? 'failed'}${
            result.error ? ` (${result.error})` : ''
          }`,
    )
    .join('\n');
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
          process.stdout.write(`${formatSkillsJson(output.trim())}\n`);
        }
        resolve(code ?? 1);
      });
    });
}
