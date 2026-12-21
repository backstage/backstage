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
import os from 'node:os';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import { errorMessage } from './errorMessage';
import { childEnv } from './skillsEnv';
import type { SkillsInvocation } from './skillsPlan';
import { sanitizeSkillName } from './skillsLock';
import { splitInstallUrl } from './skillSource';

export interface CheckedSkill {
  /** The name in the SKILL.md of the skill, which `skills add` selects it by. */
  name: string;
  /** The folder that the skill is installed into in each skills directory. */
  folder: string;
  /**
   * The commit that the skill was fetched at, which `skills add` installs
   * from so that it installs what was checked even if the ref has moved
   * since. Not set for a local skill, which is installed from its directory.
   */
  commit?: string;
}

/**
 * Runs git, or the GitHub CLI when `command` is `gh`, with the given arguments
 * in a directory, rejecting on failure. Resolves with the output of the
 * command.
 */
export type GitRunner = (
  args: string[],
  env: NodeJS.ProcessEnv,
  cwd: string,
  options?: { command?: 'git' | 'gh'; timeoutMs?: number },
) => Promise<string | void>;

/** The git command in the arguments, after any `-c` options. */
function gitCommand(args: string[]): string {
  return args.find((arg, i) => arg !== '-c' && args[i - 1] !== '-c') ?? '';
}

export const runGit: GitRunner = (args, env, cwd, options) =>
  new Promise((resolve, reject) => {
    const command = options?.command ?? 'git';
    const child = spawn(command, args, {
      cwd,
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: options?.timeoutMs ?? 120_000,
    });
    let stderr = '';
    let stdout = '';
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', chunk => {
      stdout += chunk;
    });
    child.stderr.setEncoding('utf8');
    child.stderr.on('data', chunk => {
      stderr += chunk;
    });
    child.on('error', error =>
      reject(
        (error as NodeJS.ErrnoException).code === 'ENOENT'
          ? new Error(`${command} is not installed or not on the PATH`)
          : error,
      ),
    );
    child.on('close', (code, signal) => {
      if (code === 0) {
        resolve(`${stdout}${stderr}`);
        return;
      }
      // A spawn timeout stops the process with SIGTERM; any other signal
      // is an external kill, such as the OOM killer.
      let reason: string;
      if (code !== null) {
        reason = `failed with exit code ${code}: ${stderr.trim()}`;
      } else if (signal && signal !== 'SIGTERM') {
        reason = `was killed by ${signal}`;
      } else {
        reason = `timed out after ${(options?.timeoutMs ?? 120_000) / 1000}s`;
      }
      reject(new Error(`${command} ${gitCommand(args)} ${reason}`));
    });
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
 * Walks a skill directory the way `skills add --copy` copies it, following
 * symlinks and leaving out broken ones, and reading a linked directory whole.
 * Throws for a symlink that leads outside the directory, and for anything that
 * is not a regular file or a directory, such as a device or a FIFO.
 */
function assertSkillTree(root: string, rootExclusions: Exclusions): void {
  const realRoot = fs.realpathSync(root);
  const visit = (dir: string, exclusions: Exclusions, linkedDirs: string[]) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!exclusions.dirs.has(entry.name)) {
          visit(full, exclusions, linkedDirs);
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
        visit(target, NO_EXCLUSIONS, [...linkedDirs, target]);
      } else if (!stat.isFile()) {
        throw new Error(`${full} is not a regular file or a directory`);
      }
    }
  };
  visit(root, rootExclusions, [realRoot]);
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
  let metadata: unknown;
  if (frontMatter) {
    try {
      ({ name, description, metadata } = parseYaml(frontMatter) ?? {});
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
  // skills leaves out internal skills unless INSTALL_INTERNAL_SKILLS is set.
  if (
    typeof metadata === 'object' &&
    metadata !== null &&
    (metadata as { internal?: unknown }).internal === true &&
    !['1', 'true'].includes(process.env.INSTALL_INTERNAL_SKILLS ?? '')
  ) {
    throw new Error(
      `${file} is marked metadata.internal, which skills does not install`,
    );
  }
  const trimmed = name.trim();
  // skills sanitizes names before it matches --skill, so a name with line
  // breaks or other control characters could never be selected.
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/.test(trimmed)) {
    throw new Error(
      `${file} has a name with line breaks or control characters, which skills cannot select`,
    );
  }
  if (trimmed.startsWith('-') || trimmed === '*') {
    throw new Error(
      `${file} has the name "${trimmed}", which skills cannot select; give the skill a name that does not start with "-"`,
    );
  }
  return trimmed;
}

/** Splits the tree URL that is passed to `skills add` into what git needs. */
function parseInstallUrl(invocation: SkillsInvocation) {
  const split = splitInstallUrl(invocation.source, invocation.env.GH_HOST);
  if (!split) throw new Error(`${invocation.source} is not a skill tree URL`);
  return {
    host: split.hostname,
    repoSegments: split.segments,
    repoUrl: `${split.origin}/${split.segments.join('/')}`,
    ref: split.ref,
    skillDir: split.skillDir,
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

/** The commit hash in the output of `git rev-parse`, SHA-1 or SHA-256. */
function parseCommit(output: string | void): string {
  const commit = String(output ?? '').match(
    /^([0-9a-f]{40}|[0-9a-f]{64})$/m,
  )?.[1];
  if (!commit) {
    throw new Error('could not read the commit that was fetched');
  }
  return commit;
}

function resetDir(dir: string) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

/**
 * Clones a repository with the GitHub CLI into `tmp`, the way `skills` does
 * when HTTPS is refused: only when `gh` is logged in to the host, over SSH if
 * that is the protocol that `gh` is set up with. The environment has the same
 * token policy as for git. Returns whether it cloned.
 */
async function ghClone(options: {
  git: GitRunner;
  env: NodeJS.ProcessEnv;
  tmp: string;
  slug: string;
  sshUrl: string;
  ref: string;
}): Promise<boolean> {
  const { git, tmp, slug, sshUrl, ref } = options;
  const host = sshUrl.match(/^git@([^:]+):/)?.[1] ?? 'github.com';
  // The host is given both ways, so that `gh` never resolves the repository
  // against another host than the one that `skills` installs from.
  const env = { ...options.env, GH_HOST: host };
  let target = `${host}/${slug}`;
  try {
    const status = await git(['auth', 'status', '-h', host], env, tmp, {
      command: 'gh',
      timeoutMs: 5_000,
    });
    if (/Git operations protocol:\s+ssh/i.test(String(status ?? ''))) {
      target = sshUrl;
    }
    resetDir(tmp);
    await git(
      ['repo', 'clone', target, tmp, '--', '--depth=1', '--branch', ref],
      { ...env, GIT_LFS_SKIP_SMUDGE: '1' },
      tmp,
      { command: 'gh' },
    );
    return true;
  } catch {
    return false;
  }
}

/** Fetches one skill directory at a ref into a new temporary directory. */
async function fetchSkill(
  invocation: SkillsInvocation,
  tmp: string,
  git: GitRunner,
): Promise<{ skillDir: string; commit: string }> {
  const { host, repoSegments, repoUrl, ref, skillDir } =
    parseInstallUrl(invocation);
  if (ref.startsWith('-')) {
    throw new Error(`the ref "${ref}" is not valid`);
  }
  const env = gitEnv(invocation);
  const fetch = (url: string, fetchEnv: NodeJS.ProcessEnv) =>
    git(['fetch', '-q', '--depth', '1', '--', url, ref], fetchEnv, tmp);
  let cloned = false;
  let commit: string;
  try {
    await git(['init', '-q'], env, tmp);
    try {
      await fetch(repoUrl, env);
    } catch (error) {
      // Like `skills`, try the GitHub CLI and then SSH when HTTPS is refused
      // for a GitHub repository.
      const sshUrl = gitHubSshUrl(invocation, host, repoSegments);
      if (!sshUrl || !isAuthFailure(errorMessage(error))) {
        throw error;
      }
      cloned = await ghClone({
        git,
        env,
        tmp,
        slug: repoSegments.join('/').replace(/\.git$/, ''),
        sshUrl,
        ref,
      });
      if (!cloned) {
        // The clone may have left files behind.
        resetDir(tmp);
        await git(['init', '-q'], env, tmp);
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
    }
    if (!cloned) {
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
    }
    // Checking out a path leaves HEAD unset in the freshly initialized repository.
    const revision = cloned ? 'HEAD' : 'FETCH_HEAD^{commit}';
    commit = parseCommit(
      await git(
        ['rev-parse', '--verify', '--end-of-options', revision],
        env,
        tmp,
      ),
    );
  } catch (error) {
    throw new Error(
      `Could not fetch ${repoUrl} at ${ref} to check it before installing. Check your network connection and your access to the repository: ${errorMessage(
        error,
      )}`,
    );
  }
  return { skillDir: path.join(tmp, skillDir), commit };
}

/**
 * Checks the skill at the source of an invocation before it is installed,
 * and returns the name that `skills add --skill` selects it by. A skill from a
 * repository is fetched at its ref, and the commit that this resolved to is
 * returned so that it can be installed from the same commit. A local skill is
 * read from its directory. Throws when the source cannot be fetched, and when the source is
 * not a skill that `skills add` would install by itself.
 */
export async function checkSkill(
  invocation: SkillsInvocation,
  git: GitRunner = runGit,
): Promise<CheckedSkill> {
  const tmp = path.isAbsolute(invocation.source)
    ? undefined
    : fs.mkdtempSync(path.join(os.tmpdir(), 'backstage-ai-skill-'));
  try {
    const fetched = tmp ? await fetchSkill(invocation, tmp, git) : undefined;
    const skillDir = fetched?.skillDir ?? invocation.source;
    // A repository can make the skill directory a symlink, which must not
    // lead out of the checkout, as that would make it the trusted root.
    if (
      tmp &&
      fs.existsSync(skillDir) &&
      !isInside(fs.realpathSync(skillDir), fs.realpathSync(tmp))
    ) {
      throw new Error(
        `${invocation.source} links to a directory outside the fetched repository`,
      );
    }
    if (!fs.existsSync(path.join(skillDir, 'SKILL.md'))) {
      throw new Error(`${path.join(skillDir, 'SKILL.md')} does not exist`);
    }
    assertSkillTree(skillDir, COPY_EXCLUSIONS);
    const name = readSkillName(skillDir);
    return {
      name,
      folder: sanitizeSkillName(name),
      ...(fetched && { commit: fetched.commit }),
    };
  } finally {
    if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
  }
}
