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
import { childEnv, type SkillsInvocation } from './runSkills';
import { sanitizeSkillName } from './skillsLock';
import { splitTreeUrlPath } from './skillSource';

/** Whether an agent's installed copy of a skill matches its source. */
export type CopyState = 'ok' | 'missing' | 'differs';

export interface InstalledCopies {
  /** The folder that the skill is installed into in each skills directory. */
  folder: string;
  /** The state of the copy of each target agent. */
  states: Record<string, CopyState>;
}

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

interface Exclusions {
  files: ReadonlySet<string>;
  dirs: ReadonlySet<string>;
}

/** What `skills add` leaves out when it copies a skill. */
const COPY_EXCLUSIONS: Exclusions = {
  files: new Set(['metadata.json']),
  dirs: new Set(['.git', '__pycache__', '__pypackages__']),
};
/**
 * What is ignored in an installed copy: directories that tools such as Python
 * create in it when the skill runs.
 */
const INSTALLED_EXCLUSIONS: Exclusions = {
  files: new Set(),
  dirs: COPY_EXCLUSIONS.dirs,
};
/** `skills add` copies a linked directory whole. */
const NO_EXCLUSIONS: Exclusions = { files: new Set(), dirs: new Set() };

/**
 * Reads a skill directory into a map from relative path to the executable
 * bits and a digest of the content. For a source, this is what
 * `skills add --copy` copies: it follows symlinks and leaves out broken ones,
 * and it reads a linked directory whole.
 */
function readSkillTree(root: string, rootExclusions: Exclusions) {
  const files = new Map<string, string>();
  const visit = (
    dir: string,
    rel: string,
    exclusions: Exclusions,
    linkedDirs: string[],
  ) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      const name = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (!exclusions.dirs.has(entry.name)) {
          visit(full, name, exclusions, linkedDirs);
        }
        continue;
      }
      if (exclusions.files.has(entry.name)) continue;
      let stat: fs.Stats;
      try {
        stat = fs.statSync(full);
      } catch (error) {
        if (
          entry.isSymbolicLink() &&
          (error as NodeJS.ErrnoException).code === 'ENOENT'
        ) {
          continue;
        }
        throw error;
      }
      if (stat.isDirectory()) {
        const real = fs.realpathSync(full);
        if (linkedDirs.includes(real)) {
          throw new Error(`${full} links to a directory that contains it`);
        }
        visit(full, name, NO_EXCLUSIONS, [...linkedDirs, real]);
      } else {
        const digest = createHash('sha256')
          .update(fs.readFileSync(full))
          .digest('hex');
        files.set(name, `${(stat.mode & 0o111).toString(8)}:${digest}`);
      }
    }
  };
  visit(root, '', rootExclusions, [fs.realpathSync(root)]);
  return files;
}

function sameSkillTree(expected: string, installed: string): boolean {
  const a = readSkillTree(expected, COPY_EXCLUSIONS);
  const b = readSkillTree(installed, INSTALLED_EXCLUSIONS);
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
  if (
    !split ||
    !ref ||
    skillSegments.length === 0 ||
    skillSegments.some(segment => segment === '.' || segment === '..')
  ) {
    throw new Error(`${installUrl} is not a skill tree URL`);
  }
  return {
    repoUrl: `${url.origin}/${split.repoSegments.join('/')}`,
    ref,
    skillDir: skillSegments.join('/'),
  };
}

/**
 * The environment for git. It has the same token policy as `skills`, so a
 * credential helper never receives tokens for a host that came from the
 * catalog. No token is passed to git, so private repositories are fetched
 * with the user's own git credentials.
 */
function gitEnv(invocation: SkillsInvocation): NodeJS.ProcessEnv {
  return { ...childEnv(invocation.env), GIT_TERMINAL_PROMPT: '0' };
}

/**
 * Fetches a repository at a ref into a new temporary directory, and returns
 * the skill directory in it. The whole tree is checked out, like `skills`
 * does, so that symlinks to files elsewhere in the repository resolve.
 */
async function fetchSkill(
  invocation: SkillsInvocation,
  tmp: string,
  git: GitRunner,
): Promise<string> {
  const { repoUrl, ref, skillDir } = parseInstallUrl(invocation.source);
  if (ref.startsWith('-')) {
    throw new Error(`the ref "${ref}" is not valid`);
  }
  const env = gitEnv(invocation);
  try {
    await git(['init', '-q'], env, tmp);
    await git(['fetch', '-q', '--depth', '1', '--', repoUrl, ref], env, tmp);
    await git(['checkout', '-q', '--detach', 'FETCH_HEAD'], env, tmp);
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
): Promise<InstalledCopies> {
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
    return { folder, states };
  } finally {
    if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
  }
}
