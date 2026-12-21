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
import { validateInstance } from './validateInstance';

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
export type HookAgent = 'claude-code' | 'codex';

const HOOK_FILES: Record<HookAgent, string> = {
  'claude-code': path.join('.claude', 'settings.local.json'),
  codex: path.join('.codex', 'hooks.json'),
};

/**
 * Matches a whole command written by this module: the Node.js binary and the
 * CLI entry point, then the sync arguments. A command that only mentions them,
 * such as a reminder that is echoed, is not matched. The agent alternation is
 * derived from `HOOK_FILES`, so adding an agent cannot leave this regex
 * behind.
 */
const SHELL_WORD = String.raw`(?:'(?:[^']|'\\'')*'|[^\s']+)`;
export const HOOK_MARKER = new RegExp(
  `^${SHELL_WORD} ${SHELL_WORD} ai skills sync --hook --agent (?:${Object.keys(
    HOOK_FILES,
  )
    .map(agent => agent.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|')})(?: --instance ${SHELL_WORD})?(?: --allow-file-sources)?$`,
);

/** Extra instructions to show after an agent's hook was written. */
const HOOK_NOTICES: Partial<Record<HookAgent, string>> = {
  codex:
    'Codex only runs new project hooks after you review and trust them: run /hooks in Codex.',
};

function isHookAgent(agent: string): agent is HookAgent {
  return Object.hasOwn(HOOK_FILES, agent);
}

export interface HookCommandOptions {
  /** The Node.js binary that runs the CLI. */
  execPath: string;
  /** The entry point of the CLI that runs `ai hooks install`. */
  scriptPath: string;
  /** The agent that runs the hook; must be a key of `HOOK_FILES`. */
  agent: HookAgent;
  instance?: string;
  /** Passes --allow-file-sources to the hook command. */
  allowFileSources?: boolean;
}

/** Builds the shell command that the agent hook runs. */
export function buildHookCommand(options: HookCommandOptions): {
  command: string;
  displayCommand: string;
} {
  const args = [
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
  return {
    command: `${shellQuote(options.execPath)} ${shellQuote(
      options.scriptPath,
    )} ${args}`,
    displayCommand: `backstage-cli ${args}`,
  };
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
          HOOK_MARKER.test(hook.command)
        ),
    );
    if (remaining.length > 0 || group.hooks.length === 0) {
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
  /**
   * Agent-specific roots that override `rootDir`. An agent without an entry
   * falls back to `rootDir`; callers that support worktrees should pass a
   * root for every agent they install, because an agent may read its
   * personal settings from another checkout than `rootDir`.
   */
  agentRootDirs?: Partial<Record<HookAgent, string>>;
  execPath: string;
  scriptPath: string;
  instance?: string;
  allowFileSources?: boolean;
  dryRun?: boolean;
  /** Runs git, injectable for tests. */
  exec?: ExecFn;
}

interface InstallHooksResultBase {
  agent: HookAgent;
  file: string;
  /** The session start command that was added, for display. */
  displayCommand: string;
  /** Number of top-level settings in the file that were left as they were. */
  preservedSettings: number;
}

export type InstallHooksResult = InstallHooksResultBase &
  (
    | {
        written: false;
        json: string;
        notice?: never;
        excludedFrom?: never;
        warnings?: never;
      }
    | {
        written: true;
        json?: never;
        notice?: string;
        excludedFrom?: string;
        warnings: string[];
      }
  );

/**
 * Adds or replaces the session start hook for each agent. Validation and merge
 * finish before writing; a later I/O failure can leave earlier agents installed.
 */
export async function installHooks(
  options: InstallHooksOptions,
): Promise<InstallHooksResult[]> {
  if (process.platform === 'win32') {
    throw new Error(
      'Installing hooks is only supported on POSIX platforms, not Windows.',
    );
  }
  validateInstance(options.instance);
  const agents = [...new Set(options.agents)];
  const unsupported = agents.filter(agent => !isHookAgent(agent));
  if (unsupported.length > 0) {
    throw new Error(
      `${unsupported
        .map(agent => `hooks are not supported for ${agent} yet`)
        .join('; ')}. Supported agents: ${Object.keys(HOOK_FILES).join(', ')}`,
    );
  }

  const exec = gitExec(options.exec ?? defaultExec);
  const planned: Array<{
    agent: HookAgent;
    rootDir: string;
    file: string;
    json: string;
    displayCommand: string;
    preservedSettings: number;
  }> = [];
  for (const agent of agents.filter(isHookAgent)) {
    const rootDir = options.agentRootDirs?.[agent] ?? options.rootDir;
    const file = path.join(rootDir, HOOK_FILES[agent]);
    assertAgentDirInside(rootDir, file);
    const text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    let existing: unknown = {};
    if (text.trim()) {
      try {
        existing = JSON.parse(text);
      } catch {
        throw new Error(`Cannot update ${file}: it is not valid JSON`);
      }
    }
    const { command, displayCommand } = buildHookCommand({ ...options, agent });
    const merged = mergeHook(existing, command, file);
    const json = `${JSON.stringify(merged, null, 2)}\n`;
    await ensureNotTracked(rootDir, file, exec);
    const preservedSettings = Object.keys(merged).filter(
      key => key !== 'hooks',
    ).length;
    planned.push({
      agent,
      rootDir,
      file,
      json,
      displayCommand,
      preservedSettings,
    });
  }

  const results: InstallHooksResult[] = [];
  for (const {
    agent,
    rootDir,
    file,
    json,
    displayCommand,
    preservedSettings,
  } of planned) {
    if (options.dryRun) {
      results.push({
        agent,
        file,
        written: false,
        json,
        displayCommand,
        preservedSettings,
      });
      continue;
    }
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      // Write next to the target and rename, so that a crash cannot leave a
      // partly written settings file behind. Settings can hold secrets, so the
      // replacement keeps the permissions of the existing file.
      // The name is unpredictable and the file is created exclusively, so that a
      // file or symlink that is already there is never written through.
      const temp = `${file}.${process.pid}.${randomBytes(6).toString(
        'hex',
      )}.tmp`;
      const mode = fs.existsSync(file) ? fs.statSync(file).mode & 0o777 : 0o600;
      try {
        fs.writeFileSync(temp, json, { mode, flag: 'wx' });
        fs.renameSync(temp, file);
      } catch (error) {
        fs.rmSync(temp, { force: true });
        throw error;
      }
      const { excludedFrom, warnings } = await excludeFromGit(
        rootDir,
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
        warnings,
        displayCommand,
        preservedSettings,
      });
    } catch (error) {
      const completed = results
        .filter(result => result.written)
        .map(result => result.agent);
      throw new Error(
        `Failed to install ${agent} hook: ${errorMessage(error)}.${
          completed.length > 0
            ? ` Already installed: ${completed.join(', ')}.`
            : ''
        }`,
      );
    }
  }
  return results;
}

/** The exit code of a failing git command, if it has one. */
function gitExitCode(error: unknown): number | undefined {
  return (error as { code?: number }).code;
}

/**
 * Runs git with a stable locale, so the error-message probes below do not
 * depend on the language git is localized to.
 */
function gitExec(exec: ExecFn): ExecFn {
  return (file, args, options) =>
    exec(file, args, { ...options, env: { ...options?.env, LC_ALL: 'C' } });
}

/**
 * True when a failing git command only shows that this is not a git
 * repository. Git exits 128 for every fatal error, so the message is
 * checked: dubious ownership, a corrupt index and any other fatal are not
 * benign, and the caller fails closed on them.
 */
function isNotARepositoryError(error: unknown): boolean {
  const { message, stderr } = error as {
    message?: unknown;
    stderr?: unknown;
  };
  return (
    (typeof stderr === 'string' && /not a git repository/i.test(stderr)) ||
    (typeof message === 'string' && /not a git repository/i.test(message))
  );
}

/**
 * Claude Code only adds `settings.local.json` to the global git excludes
 * when it writes the file itself, so make sure that a file we created is not
 * committed by accident. Returns the exclude file that was changed, if any,
 * and warnings about git checks that could not be performed.
 */
async function excludeFromGit(
  rootDir: string,
  relativeFile: string,
  file: string,
  exec: ExecFn,
): Promise<{ excludedFrom: string | undefined; warnings: string[] }> {
  const warnings: string[] = [];
  try {
    await exec('git', ['-C', rootDir, 'check-ignore', '-q', file]);
    return { excludedFrom: undefined, warnings };
  } catch (error) {
    if (gitExitCode(error) === 128 && isNotARepositoryError(error)) {
      return { excludedFrom: undefined, warnings };
    }
    if (gitExitCode(error) !== 1) {
      warnings.push(
        `Could not check whether ${file} is ignored by git: ${errorMessage(
          error,
        )}`,
      );
      return { excludedFrom: undefined, warnings };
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
    const added = !current.split(/\r?\n/).includes(entry);
    if (added)
      fs.writeFileSync(excludeFile, `${current}${separator}${entry}\n`);
    // A rule in a .gitignore, such as a negation, can take precedence over the
    // exclude file, so check that the file is ignored now.
    try {
      await exec('git', ['-C', rootDir, 'check-ignore', '-q', file]);
    } catch (error) {
      if (gitExitCode(error) === 1) {
        warnings.push(
          `${file} is still not ignored by git despite its entry in ${excludeFile}, ` +
            `because of a rule in a .gitignore file. Do not commit it.`,
        );
      } else {
        warnings.push(
          `Could not check whether ${file} is ignored by git: ${errorMessage(
            error,
          )}`,
        );
      }
    }
    return { excludedFrom: added ? excludeFile : undefined, warnings };
  } catch (error) {
    warnings.push(
      `Could not add ${file} to the git exclude list: ${errorMessage(error)}`,
    );
    return { excludedFrom: undefined, warnings };
  }
}

/**
 * Refuses an agent directory, such as `.claude`, that is a symlink or that
 * resolves outside the repository. Git cannot tell that a file behind a
 * symlinked directory is untracked, so the hook would be written somewhere
 * that is not checked at all.
 */
function assertAgentDirInside(rootDir: string, file: string): void {
  const dir = path.dirname(file);
  let stat: fs.Stats;
  try {
    stat = fs.lstatSync(dir);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return;
    }
    throw new Error(`Cannot inspect ${dir}: ${errorMessage(error)}`);
  }
  const realRoot = fs.realpathSync(rootDir);
  const realDir = fs.realpathSync(dir);
  const relative = path.relative(realRoot, realDir);
  if (
    stat.isSymbolicLink() ||
    relative.startsWith('..') ||
    path.isAbsolute(relative)
  ) {
    throw new Error(
      `Refusing to install the hook: ${dir} is a symlink or resolves outside ${rootDir} (to ${realDir}). Replace it with a regular directory inside the repository.`,
    );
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
  } catch (error) {
    const code = gitExitCode(error);
    if (code === 1 || (code === 128 && isNotARepositoryError(error))) return;
    throw new Error(
      `Could not check whether ${file} is tracked by git: ${errorMessage(
        error,
      )}`,
    );
  }
  throw new Error(
    `${file} is tracked by git. The hook contains paths that are specific to your machine, so it is not added to a shared file. Remove the file from git or install the hook yourself.`,
  );
}
