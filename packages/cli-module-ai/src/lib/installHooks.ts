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

import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { errorMessage } from './errorMessage';
import { defaultExec, type ExecFn } from './gitRemote';
import { shellQuote } from './shellQuote';

/** Marks the hook entry that this module owns, so that it can be replaced. */
const HOOK_MARKER = 'ai skills sync --hook';
const SESSION_START_MATCHER = 'startup|resume';
const HOOK_TIMEOUT_SECONDS = 120;

/**
 * Hooks are only installed in files that are meant for one developer.
 *
 * - Claude Code: https://code.claude.com/docs/en/hooks. Project hooks that
 *   are personal go in `.claude/settings.local.json`.
 * - Codex: https://learn.chatgpt.com/docs/hooks. Project hooks go in
 *   `.codex/hooks.json`, with the same `hooks.SessionStart` format and
 *   `timeout` in seconds. Plain text on stdout is added as developer context,
 *   as for Claude Code. Codex has no personal project file, so this one may be
 *   committed and shared; `ensureNotTracked` refuses to put one machine's
 *   absolute paths in a tracked file, and the file is added to the git
 *   exclude list.
 *
 * Cursor is not supported. Its project hooks (`.cursor/hooks.json`,
 * https://cursor.com/docs/agent/hooks) are meant to be committed and shared
 * within a team, and it expects JSON on stdout.
 */
const HOOK_FILES: Record<string, string> = {
  'claude-code': path.join('.claude', 'settings.local.json'),
  codex: path.join('.codex', 'hooks.json'),
};

/** Extra instructions to show after an agent's hook was written. */
const HOOK_NOTICES: Record<string, string> = {
  codex:
    'Codex only runs new project hooks after you review and trust them: run /hooks in Codex.',
};

export interface HookCommandOptions {
  /** The Node.js binary that runs the CLI. */
  execPath: string;
  /** The entry point of the CLI that runs `ai hooks install`. */
  scriptPath: string;
  agent: string;
  instance?: string;
  /** Passes --allow-file-sources to the hook command. */
  allowFileSources?: boolean;
}

/** Builds the shell command that the agent hook runs. */
export function buildHookCommand(options: HookCommandOptions): string {
  return [
    options.execPath,
    options.scriptPath,
    'ai',
    'skills',
    'sync',
    '--hook',
    '--agent',
    options.agent,
    ...(options.instance ? ['--instance', options.instance] : []),
    ...(options.allowFileSources ? ['--allow-file-sources'] : []),
  ]
    .map(shellQuote)
    .join(' ');
}

type JsonObject = Record<string, unknown>;

const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function mergeHook(existing: unknown, command: string, file: string) {
  const fail = (message: string): never => {
    throw new Error(`Cannot update ${file}: ${message}`);
  };
  if (!isObject(existing)) {
    return fail('it must contain a JSON object');
  }
  const hooks = existing.hooks ?? {};
  if (!isObject(hooks)) {
    return fail('"hooks" must be an object');
  }
  const sessionStart = hooks.SessionStart ?? [];
  if (!Array.isArray(sessionStart)) {
    return fail('"hooks.SessionStart" must be an array');
  }

  const kept: unknown[] = [];
  for (const group of sessionStart) {
    if (!isObject(group) || !Array.isArray(group.hooks)) {
      return fail('each "hooks.SessionStart" entry must have a "hooks" array');
    }
    const remaining = group.hooks.filter(
      hook =>
        !(
          isObject(hook) &&
          typeof hook.command === 'string' &&
          hook.command.includes(HOOK_MARKER)
        ),
    );
    if (remaining.length > 0) {
      kept.push({ ...group, hooks: remaining });
    }
  }
  kept.push({
    matcher: SESSION_START_MATCHER,
    hooks: [{ type: 'command', command, timeout: HOOK_TIMEOUT_SECONDS }],
  });
  return { ...existing, hooks: { ...hooks, SessionStart: kept } };
}

export interface InstallHooksOptions {
  agents: string[];
  /** The project root that the hook files are written under. */
  rootDir: string;
  execPath: string;
  scriptPath: string;
  instance?: string;
  allowFileSources?: boolean;
  dryRun?: boolean;
  /** Runs git, injectable for tests. */
  exec?: ExecFn;
}

const INSTANCE_PATTERN = /^[A-Za-z0-9_.][A-Za-z0-9_.-]*$/;

export interface InstallHooksResult {
  agent: string;
  file: string;
  written: boolean;
  /** Something the user still has to do for the hook to run. */
  notice?: string;
  /** Set to the git exclude file that the hook file was added to. */
  excludedFrom?: string;
  /** The resulting file content, set on a dry run. */
  json?: string;
  /** The session start command that was added. */
  command: string;
  /** Number of top-level settings in the file that were left as they were. */
  preservedSettings: number;
}

/**
 * Adds or replaces the session start hook for each agent. Everything is
 * validated and merged before the first file is written.
 */
export async function installHooks(
  options: InstallHooksOptions,
): Promise<InstallHooksResult[]> {
  if (
    options.instance !== undefined &&
    !INSTANCE_PATTERN.test(options.instance)
  ) {
    throw new Error(
      `Invalid --instance "${options.instance}": use letters, digits, ".", "_" and "-", and do not start with "-"`,
    );
  }
  const unsupported = options.agents.filter(agent => !HOOK_FILES[agent]);
  if (unsupported.length > 0) {
    throw new Error(
      `${unsupported
        .map(agent => `hooks are not supported for ${agent} yet`)
        .join('; ')}. Supported agents: ${Object.keys(HOOK_FILES).join(', ')}`,
    );
  }

  const exec = options.exec ?? defaultExec;
  const planned: Array<{
    agent: string;
    file: string;
    json: string;
    command: string;
    preservedSettings: number;
  }> = [];
  for (const agent of new Set(options.agents)) {
    const file = path.join(options.rootDir, HOOK_FILES[agent]);
    const text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    let existing: unknown = {};
    if (text.trim()) {
      try {
        existing = JSON.parse(text);
      } catch {
        throw new Error(`Cannot update ${file}: it is not valid JSON`);
      }
    }
    const command = buildHookCommand({ ...options, agent });
    const merged = mergeHook(existing, command, file);
    const json = `${JSON.stringify(merged, null, 2)}\n`;
    await ensureNotTracked(options.rootDir, file, exec);
    const preservedSettings = Object.keys(merged).filter(
      key => key !== 'hooks',
    ).length;
    planned.push({ agent, file, json, command, preservedSettings });
  }

  const results: InstallHooksResult[] = [];
  for (const { agent, file, json, command, preservedSettings } of planned) {
    if (options.dryRun) {
      results.push({
        agent,
        file,
        written: false,
        json,
        command,
        preservedSettings,
      });
      continue;
    }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    // Write next to the target and rename, so that a crash cannot leave a
    // partly written settings file behind. Settings can hold secrets, so the
    // replacement keeps the permissions of the existing file.
    // The name is unpredictable and the file is created exclusively, so that a
    // file or symlink that is already there is never written through.
    const temp = `${file}.${process.pid}.${randomBytes(6).toString('hex')}.tmp`;
    const mode = fs.existsSync(file) ? fs.statSync(file).mode : undefined;
    try {
      fs.writeFileSync(temp, json, { mode, flag: 'wx' });
      fs.renameSync(temp, file);
    } catch (error) {
      fs.rmSync(temp, { force: true });
      throw error;
    }
    const excludedFrom = await excludeFromGit(
      options.rootDir,
      HOOK_FILES[agent],
      file,
      exec,
    );
    results.push({
      agent,
      file,
      written: true,
      excludedFrom,
      notice: HOOK_NOTICES[agent],
      command,
      preservedSettings,
    });
  }
  return results;
}

/**
 * Claude Code only adds `settings.local.json` to the global git excludes
 * when it writes the file itself, so make sure that a file we created is not
 * committed by accident. Returns the exclude file that was changed, if any.
 */
async function excludeFromGit(
  rootDir: string,
  relativeFile: string,
  file: string,
  exec: ExecFn,
): Promise<string | undefined> {
  try {
    await exec('git', ['-C', rootDir, 'check-ignore', '-q', file]);
    return undefined;
  } catch (error) {
    // Exit code 1 means "not ignored"; anything else, such as 128 outside
    // a git repository, means there is nothing to exclude from.
    if ((error as { code?: number }).code !== 1) {
      return undefined;
    }
  }
  try {
    const { stdout } = await exec('git', [
      '-C',
      rootDir,
      'rev-parse',
      '--git-path',
      'info/exclude',
    ]);
    const excludeFile = path.resolve(rootDir, stdout.trim());
    fs.mkdirSync(path.dirname(excludeFile), { recursive: true });
    const current = fs.existsSync(excludeFile)
      ? fs.readFileSync(excludeFile, 'utf8')
      : '';
    const separator = current === '' || current.endsWith('\n') ? '' : '\n';
    const entry = `/${relativeFile.split(path.sep).join('/')}`;
    fs.writeFileSync(excludeFile, `${current}${separator}${entry}\n`);
    // A rule in a .gitignore, such as a negation, can take precedence over the
    // exclude file, so check that the file is ignored now.
    try {
      await exec('git', ['-C', rootDir, 'check-ignore', '-q', file]);
    } catch (error) {
      if ((error as { code?: number }).code === 1) {
        process.stderr.write(
          `${file} is still not ignored by git after it was added to ${excludeFile}, ` +
            `because of a rule in a .gitignore file. Do not commit it.\n`,
        );
      }
    }
    return excludeFile;
  } catch (error) {
    process.stderr.write(
      `Could not add ${file} to the git exclude list: ${errorMessage(error)}\n`,
    );
    return undefined;
  }
}

/** Refuses to write machine-specific paths into a file that git tracks. */
async function ensureNotTracked(
  rootDir: string,
  file: string,
  exec: ExecFn,
): Promise<void> {
  try {
    await exec('git', [
      '-C',
      rootDir,
      'ls-files',
      '--error-unmatch',
      '--',
      file,
    ]);
  } catch {
    // Not tracked, or not in a git repository.
    return;
  }
  throw new Error(
    `${file} is tracked by git. The hook contains paths that are specific to your machine, so it is not added to a shared file. Remove the file from git or install the hook yourself.`,
  );
}
