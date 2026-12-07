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
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AGENT_SKILLS_DIRS } from './agentSkillsDirs';
import { errorMessage } from './errorMessage';
import {
  childEnv,
  keepsTokensFromHost,
  type SkillsInvocation,
} from './runSkills';
import { sanitizeSkillName } from './skillsLock';
import { splitTreeUrlPath } from './skillSource';

/** Whether an agent's installed copy of a skill matches its source. */
export type CopyState = 'ok' | 'missing' | 'differs';

/** Runs git with the given arguments in a directory, rejecting on failure. */
export type GitRunner = (
  args: string[],
  env: NodeJS.ProcessEnv,
  cwd: string,
) => Promise<void>;

export const runGit: GitRunner = (args, env, cwd) =>
  new Promise((resolve, reject) => {
    const child = spawn('git', args, {
      cwd,
      env,
      stdio: ['ignore', 'ignore', 'pipe'],
      timeout: 120_000,
    });
    let stderr = '';
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', chunk => {
      stderr += chunk;
    });
    child.on('error', error =>
      reject(
        (error as NodeJS.ErrnoException).code === 'ENOENT'
          ? new Error('git is not installed or not on the PATH')
          : error,
      ),
    );
    child.on('close', code =>
      code === 0
        ? resolve()
        : reject(
            new Error(
              `git ${args[0]} failed with exit code ${code}: ${stderr.trim()}`,
            ),
          ),
    );
  });

/** Names that `skills add` leaves out when it copies a skill. */
const EXCLUDED_FILES = new Set(['metadata.json']);
const EXCLUDED_DIRS = new Set(['.git', '__pycache__', '__pypackages__']);

/** Reads a skill directory into a map from relative path to a content digest. */
function readSkillTree(root: string): Map<string, string> {
  const files = new Map<string, string>();
  const visit = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      const rel = path.relative(root, full).split(path.sep).join('/');
      if (entry.isDirectory()) {
        if (!EXCLUDED_DIRS.has(entry.name)) visit(full);
      } else if (!EXCLUDED_FILES.has(entry.name)) {
        files.set(
          rel,
          entry.isSymbolicLink()
            ? `link:${fs.readlinkSync(full)}`
            : `file:${createHash('sha256')
                .update(fs.readFileSync(full))
                .digest('hex')}`,
        );
      }
    }
  };
  visit(root);
  return files;
}

function sameSkillTree(expected: string, installed: string): boolean {
  const a = readSkillTree(expected);
  const b = readSkillTree(installed);
  return (
    a.size === b.size && [...a].every(([name, hash]) => b.get(name) === hash)
  );
}

/** The name from the front matter of a SKILL.md, which names the installed folder. */
function readSkillName(skillDir: string): string {
  const file = path.join(skillDir, 'SKILL.md');
  if (!fs.existsSync(file)) {
    throw new Error(`${file} does not exist`);
  }
  const frontMatter = fs
    .readFileSync(file, 'utf8')
    .match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const name = frontMatter?.[1]
    .match(/^name:\s*(.+?)\s*$/m)?.[1]
    ?.replace(/^(["'])(.*)\1$/, '$2');
  if (!name) {
    throw new Error(`${file} has no name in its front matter`);
  }
  return name;
}

/** Splits the tree URL that is passed to `skills add` into what git needs. */
function parseInstallUrl(installUrl: string) {
  const url = new URL(installUrl);
  const prefix = installUrl.match(/^https?:\/\/[^/?#]+/)?.[0] ?? '';
  const segments = installUrl
    .slice(prefix.length)
    .split(/[?#]/)[0]
    .split('/')
    .filter(Boolean);
  const split = splitTreeUrlPath(url.hostname, segments);
  const [ref, ...skillSegments] = split?.afterTree ?? [];
  if (!split || !ref || skillSegments.length === 0) {
    throw new Error(`${installUrl} is not a skill tree URL`);
  }
  return {
    host: url.hostname,
    repoUrl: `${url.origin}/${split.repoSegments.join('/')}`,
    ref,
    skillDir: skillSegments.join('/'),
  };
}

/**
 * The environment for git. It has the same token policy as `skills`, so tokens
 * never go to a host that came from the catalog. A token is only sent to
 * github.com or to the host that the user set in `GH_HOST`.
 */
function gitEnv(invocation: SkillsInvocation, host: string): NodeJS.ProcessEnv {
  const env = childEnv(invocation.env);
  const result: NodeJS.ProcessEnv = { ...env, GIT_TERMINAL_PROMPT: '0' };
  const tokenHost =
    host === 'github.com' ||
    (invocation.env.GH_HOST === host && !keepsTokensFromHost(invocation.env));
  const token =
    env.GH_TOKEN ??
    env.GITHUB_TOKEN ??
    env.GH_ENTERPRISE_TOKEN ??
    env.GITHUB_ENTERPRISE_TOKEN;
  if (tokenHost && token) {
    // Through the environment, so that the token is never in a command line.
    const basic = Buffer.from(`x-access-token:${token}`).toString('base64');
    result.GIT_CONFIG_COUNT = '1';
    result.GIT_CONFIG_KEY_0 = `http.https://${host}/.extraheader`;
    result.GIT_CONFIG_VALUE_0 = `Authorization: Basic ${basic}`;
  }
  return result;
}

/** Fetches one skill directory at a ref into a new temporary directory. */
async function fetchSkill(
  invocation: SkillsInvocation,
  tmp: string,
  git: GitRunner,
): Promise<string> {
  const { host, repoUrl, ref, skillDir } = parseInstallUrl(invocation.source);
  if (ref.startsWith('-')) {
    throw new Error(`the ref "${ref}" is not valid`);
  }
  const env = gitEnv(invocation, host);
  try {
    await git(['init', '-q'], env, tmp);
    await git(['fetch', '-q', '--depth', '1', '--', repoUrl, ref], env, tmp);
    await git(
      ['checkout', '-q', 'FETCH_HEAD', '--', `:(literal)${skillDir}`],
      env,
      tmp,
    );
  } catch (error) {
    throw new Error(
      `Could not fetch ${repoUrl} at ${ref} to compare it with the installed skills. Check your network connection and your access to the repository: ${errorMessage(
        error,
      )}`,
    );
  }
  return path.join(tmp, skillDir);
}

/**
 * Compares the copy of a skill in the project skills directory of each target
 * agent with the skill at its source. A skill from a repository is fetched at
 * its ref, and a local skill is read from its directory. Throws when the
 * source cannot be fetched, so that an outdated copy is never reported as
 * current.
 */
export async function compareInstalledCopies(
  invocation: SkillsInvocation,
  rootDir: string,
  git: GitRunner = runGit,
): Promise<Record<string, CopyState>> {
  const tmp = path.isAbsolute(invocation.source)
    ? undefined
    : fs.mkdtempSync(path.join(os.tmpdir(), 'backstage-ai-skill-'));
  try {
    const expected = tmp
      ? await fetchSkill(invocation, tmp, git)
      : invocation.source;
    const folder = sanitizeSkillName(readSkillName(expected));
    const states: Record<string, CopyState> = {};
    for (const agent of invocation.agents) {
      const dir = Object.hasOwn(AGENT_SKILLS_DIRS, agent)
        ? AGENT_SKILLS_DIRS[agent]
        : undefined;
      const installed = dir && path.join(rootDir, dir, folder);
      if (!installed || !fs.existsSync(installed)) {
        states[agent] = 'missing';
      } else {
        states[agent] = sameSkillTree(expected, installed) ? 'ok' : 'differs';
      }
    }
    return states;
  } finally {
    if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
  }
}
