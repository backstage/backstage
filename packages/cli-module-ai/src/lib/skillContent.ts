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
import { parse as parseYaml } from 'yaml';
import { AGENT_SKILLS_DIRS } from './agentSkillsDirs';
import { errorMessage } from './errorMessage';
import { childEnv, type SkillsInvocation } from './runSkills';
import { sanitizeSkillName } from './skillsLock';
import { splitPlannedTreeUrlPath } from './skillSource';

/** Whether an agent's installed copy of a skill matches its source. */
export type CopyState = 'ok' | 'missing' | 'differs';

export interface InstalledCopies {
  /** The name in the SKILL.md of the skill, which `skills add` selects it by. */
  name: string;
  /** The folder that the skill is installed into in each skills directory. */
  folder: string;
  /** The state of the copy of each target agent, empty without a root. */
  states: Record<string, CopyState>;
}

/** Runs git with the given arguments in a directory, rejecting on failure. */
export type GitRunner = (
  args: string[],
  env: NodeJS.ProcessEnv,
  cwd: string,
) => Promise<void>;

/** The git command in the arguments, after any `-c` options. */
function gitCommand(args: string[]): string {
  return args.find((arg, i) => arg !== '-c' && args[i - 1] !== '-c') ?? '';
}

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
              `git ${gitCommand(
                args,
              )} failed with exit code ${code}: ${stderr.trim()}`,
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

function isInside(target: string, root: string): boolean {
  return target === root || target.startsWith(`${root}${path.sep}`);
}

/**
 * Where a symlink resolves to, or undefined when it is broken. Throws when it
 * resolves outside the root, so that a skill cannot have files outside its
 * own directory read.
 */
function resolveLink(link: string, root: string): string | undefined {
  let target: string;
  try {
    target = fs.realpathSync(link);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    target = path.resolve(
      fs.realpathSync(path.dirname(link)),
      fs.readlinkSync(link),
    );
    if (isInside(target, root)) return undefined;
  }
  if (!isInside(target, root)) {
    throw new Error(`${link} links to ${target}, outside the skill directory`);
  }
  return target;
}

/**
 * Reads a skill directory into a map from relative path to the executable
 * bits and a digest of the content. For a source, this is what
 * `skills add --copy` copies: it follows symlinks and leaves out broken ones,
 * and it reads a linked directory whole. Throws for a symlink that leads
 * outside the directory, and for anything that is not a regular file or a
 * directory, such as a device or a FIFO that would never finish reading.
 */
function readSkillTree(
  root: string,
  rootExclusions: Exclusions,
  agent?: string,
): Map<string, string> {
  const realRoot = fs.realpathSync(root);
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
      let target = full;
      if (entry.isSymbolicLink()) {
        const resolved = resolveLink(full, realRoot);
        if (!resolved) continue;
        target = resolved;
      }
      const stat = fs.statSync(target);
      if (stat.isDirectory()) {
        if (linkedDirs.includes(target)) {
          throw new Error(`${full} links to a directory that contains it`);
        }
        visit(target, name, NO_EXCLUSIONS, [...linkedDirs, target]);
      } else if (stat.isFile()) {
        const content = fs.readFileSync(target);
        const { digest, mode } =
          agent === 'eve' && entry.name.toLowerCase() === 'skill.md'
            ? eveSkillMarkdown(content)
            : {
                digest: createHash('sha256').update(content).digest('hex'),
                mode: stat.mode & 0o111,
              };
        files.set(name, `${mode.toString(8)}:${digest}`);
      } else {
        throw new Error(`${full} is not a regular file or a directory`);
      }
    }
  };
  visit(root, '', rootExclusions, [realRoot]);
  return files;
}

/**
 * `skills` rewrites the front matter of the SKILL.md files that it installs
 * for the eve agent. It keeps only the fields that eve supports, and writes
 * the file without the executable bits of the source. They are compared by
 * those fields and by what follows the front matter.
 */
function eveSkillMarkdown(content: Buffer): { digest: string; mode: number } {
  const raw = content.toString('utf8');
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---[ \t]*(\r?\n|$)/);
  const body = (match ? raw.slice(match[0].length) : raw).replace(/^\r?\n/, '');
  let data: Record<string, unknown> = {};
  if (match) {
    try {
      const parsed = parseYaml(match[1]);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        data = parsed;
      }
    } catch {
      // Front matter that cannot be read is compared as it is.
      data = { unreadable: match[1] };
    }
  }
  const kept: Record<string, unknown> = {};
  for (const key of ['name', 'description', 'license']) {
    if (typeof data[key] === 'string') kept[key] = data[key];
  }
  if (data.compatibility !== undefined) kept.compatibility = data.compatibility;
  if (typeof data.version === 'string' || typeof data.version === 'number') {
    kept.version = data.version;
  }
  const { metadata } = data;
  if (metadata && typeof metadata === 'object' && !Array.isArray(metadata)) {
    kept.metadata = metadata;
  }
  return {
    digest: createHash('sha256')
      .update(JSON.stringify([stableValue(kept), body]))
      .digest('hex'),
    mode: 0,
  };
}

/** Sorts object keys, so that equal values serialize equally. */
function stableValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stableValue);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, item]) => [key, stableValue(item)]),
    );
  }
  return value;
}

function sameSkillTree(
  expected: Map<string, string>,
  installed: Map<string, string>,
): boolean {
  return (
    expected.size === installed.size &&
    [...expected].every(([name, hash]) => installed.get(name) === hash)
  );
}

/**
 * The name from the front matter of a SKILL.md, which names the installed
 * folder. `skills add` installs the SKILL.md at the source only when its front
 * matter has both a name and a description, and otherwise installs whatever
 * skills it finds in the folders below, so both are required. The name is
 * passed to `skills add --skill`, which cannot take a name that starts with
 * `-` or that is `*`.
 */
function readSkillName(skillDir: string): string {
  const file = path.join(skillDir, 'SKILL.md');
  const frontMatter = fs
    .readFileSync(file, 'utf8')
    .match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1];
  let name: unknown;
  let description: unknown;
  if (frontMatter) {
    try {
      ({ name, description } = parseYaml(frontMatter) ?? {});
    } catch (error) {
      throw new Error(
        `${file} has invalid YAML in its front matter: ${errorMessage(error)}`,
      );
    }
  }
  if (typeof name !== 'string' || !name.trim()) {
    throw new Error(`${file} has no name in its front matter`);
  }
  if (typeof description !== 'string' || !description.trim()) {
    throw new Error(`${file} has no description in its front matter`);
  }
  const trimmed = name.trim();
  if (trimmed.startsWith('-') || trimmed === '*') {
    throw new Error(
      `${file} has the name "${trimmed}", which skills cannot select; give the skill a name that does not start with "-"`,
    );
  }
  return trimmed;
}

/** Splits the tree URL that is passed to `skills add` into what git needs. */
function parseInstallUrl(invocation: SkillsInvocation) {
  const installUrl = invocation.source;
  const url = new URL(installUrl);
  const prefix = installUrl.match(/^https?:\/\/[^/?#]+/)?.[0] ?? '';
  const segments = installUrl
    .slice(prefix.length)
    .split(/[?#]/)[0]
    .split('/')
    .filter(Boolean);
  const split = splitPlannedTreeUrlPath(
    url.hostname,
    segments,
    invocation.env.GH_HOST,
  );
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
    host: url.hostname,
    repoSegments: split.repoSegments,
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

/** Git failures that other credentials could fix, as `skills` matches them. */
function isAuthFailure(message: string): boolean {
  return /Authentication failed|could not read Username|Permission denied|Repository not found|requested URL returned error: 403|SAML SSO|enforced SSO/i.test(
    message,
  );
}

/**
 * The SSH URL of a GitHub repository, which `skills` falls back to when it
 * cannot clone over HTTPS. Only for github.com and the GitHub Enterprise host
 * in `GH_HOST`, and only for an `owner/repo` path.
 */
function gitHubSshUrl(
  invocation: SkillsInvocation,
  host: string,
  repoSegments: string[],
): string | undefined {
  const gitHubHost = (invocation.env.GH_HOST ?? process.env.GH_HOST)
    ?.trim()
    .toLowerCase();
  const name = host.toLowerCase();
  if (
    (name !== 'github.com' && name !== gitHubHost) ||
    repoSegments.length !== 2
  ) {
    return undefined;
  }
  const [owner, repo] = repoSegments;
  return `git@${host}:${owner}/${repo.replace(/\.git$/, '')}.git`;
}

/**
 * Checks out with the Git LFS filters off, like `skills` does, so that LFS
 * files are compared as the pointer files that it installs.
 */
const NO_LFS = [
  '-c',
  'filter.lfs.required=false',
  '-c',
  'filter.lfs.smudge=',
  '-c',
  'filter.lfs.clean=',
  '-c',
  'filter.lfs.process=',
];

/** Fetches one skill directory at a ref into a new temporary directory. */
async function fetchSkill(
  invocation: SkillsInvocation,
  tmp: string,
  git: GitRunner,
): Promise<string> {
  const { host, repoSegments, repoUrl, ref, skillDir } =
    parseInstallUrl(invocation);
  if (ref.startsWith('-')) {
    throw new Error(`the ref "${ref}" is not valid`);
  }
  const env = gitEnv(invocation);
  const fetch = (url: string, fetchEnv: NodeJS.ProcessEnv) =>
    git(['fetch', '-q', '--depth', '1', '--', url, ref], fetchEnv, tmp);
  try {
    await git(['init', '-q'], env, tmp);
    try {
      await fetch(repoUrl, env);
    } catch (error) {
      // Like `skills`, try SSH when HTTPS is refused for a GitHub repository.
      const sshUrl = gitHubSshUrl(invocation, host, repoSegments);
      if (!sshUrl || !isAuthFailure(errorMessage(error))) {
        throw error;
      }
      try {
        await fetch(sshUrl, {
          ...env,
          GIT_SSH_COMMAND: env.GIT_SSH_COMMAND ?? 'ssh -o BatchMode=yes',
        });
      } catch (sshError) {
        throw new Error(
          `${errorMessage(error)}, and over SSH: ${errorMessage(sshError)}`,
        );
      }
    }
    await git(
      [
        ...NO_LFS,
        'checkout',
        '-q',
        'FETCH_HEAD',
        '--',
        `:(literal)${skillDir}`,
      ],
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
 * current, and when the source is not a skill that `skills add` would install
 * by itself. Without a root directory, only the source is checked.
 */
export async function compareInstalledCopies(
  invocation: SkillsInvocation,
  rootDir: string | undefined,
  git: GitRunner = runGit,
): Promise<InstalledCopies> {
  const tmp = path.isAbsolute(invocation.source)
    ? undefined
    : fs.mkdtempSync(path.join(os.tmpdir(), 'backstage-ai-skill-'));
  try {
    const expected = tmp
      ? await fetchSkill(invocation, tmp, git)
      : invocation.source;
    // A repository can make the skill directory a symlink, which must not
    // lead out of the checkout, as that would make it the trusted root.
    if (
      tmp &&
      fs.existsSync(expected) &&
      !isInside(fs.realpathSync(expected), fs.realpathSync(tmp))
    ) {
      throw new Error(
        `${invocation.source} links to a directory outside the fetched repository`,
      );
    }
    if (!fs.existsSync(path.join(expected, 'SKILL.md'))) {
      throw new Error(`${path.join(expected, 'SKILL.md')} does not exist`);
    }
    // Reading the tree first checks every file, SKILL.md too, before
    // anything is read.
    readSkillTree(expected, COPY_EXCLUSIONS);
    const name = readSkillName(expected);
    const folder = sanitizeSkillName(name);
    const states: Record<string, CopyState> = {};
    for (const agent of invocation.agents) {
      if (rootDir === undefined) break;
      const dir = Object.hasOwn(AGENT_SKILLS_DIRS, agent)
        ? AGENT_SKILLS_DIRS[agent]
        : undefined;
      const installed = dir && path.join(rootDir, dir, folder);
      if (!installed || !fs.existsSync(installed)) {
        states[agent] = 'missing';
      } else {
        states[agent] = sameSkillTree(
          readSkillTree(expected, COPY_EXCLUSIONS, agent),
          readSkillTree(installed, INSTALLED_EXCLUSIONS, agent),
        )
          ? 'ok'
          : 'differs';
      }
    }
    return { name, folder, states };
  } finally {
    if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
  }
}
