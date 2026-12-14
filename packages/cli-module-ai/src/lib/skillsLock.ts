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

import fs from 'node:fs';
import path from 'node:path';
import { AGENT_SKILLS_DIRS } from './agentSkillsDirs';
import type { SkillsInvocation } from './runSkills';
import { splitInstallUrl } from './skillSource';

/** The parts of an entry in `skills-lock.json` that we compare against. */
interface SkillsLockEntry {
  sourceType?: string;
  source?: string;
  sourceUrl?: string;
  ref?: string;
  skillPath?: string;
}

export interface SkillsLock {
  version: number;
  skills: Record<string, SkillsLockEntry>;
}

export const LOCK_FILE = 'skills-lock.json';

const LOCK_ENTRY_FIELDS = [
  'sourceType',
  'source',
  'sourceUrl',
  'ref',
  'skillPath',
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Reads the project lock file that `skills` maintains in the install root.
 * Returns `{}` when the file is missing, such as after a fresh clone. A lock
 * that cannot be read or parsed is ignored, with a `warning` that the caller
 * reports, and all of its skills are treated as not installed.
 */
export function readSkillsLock(dir: string): {
  lock?: SkillsLock;
  warning?: string;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(path.join(dir, LOCK_FILE), 'utf8'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return {};
    }
    return {
      warning:
        error instanceof SyntaxError
          ? 'Invalid skills-lock.json; treating all skills as not installed.'
          : 'Could not read skills-lock.json; treating all skills as not installed.',
    };
  }
  if (!isRecord(parsed) || !isRecord(parsed.skills)) {
    return {
      warning:
        'Invalid skills-lock.json; treating all skills as not installed.',
    };
  }
  // Like `skills`, take a lock without a version, or from before version 1,
  // for an empty one.
  if (typeof parsed.version !== 'number' || parsed.version < 1) {
    return {};
  }
  // Entries and fields that are not in the expected format are left out, so
  // that the skills they describe are treated as not installed.
  const skills: Record<string, SkillsLockEntry> = {};
  for (const [name, entry] of Object.entries(parsed.skills)) {
    if (!isRecord(entry)) continue;
    const kept: SkillsLockEntry = {};
    for (const key of LOCK_ENTRY_FIELDS) {
      const value = entry[key];
      if (typeof value === 'string') kept[key] = value;
    }
    skills[name] = kept;
  }
  return {
    lock: { version: parsed.version, skills },
  };
}

function realOrResolved(p: string): string {
  try {
    return fs.realpathSync(p);
  } catch {
    return p;
  }
}

/**
 * The directory name that `skills` installs a skill under. The lock records
 * the name from the front matter, which can differ from the directory name.
 */
export function sanitizeSkillName(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9._]+/g, '-')
      .replace(/^[.-]+|[.-]+$/g, '')
      .substring(0, 255) || 'unnamed-skill'
  );
}

/**
 * Normalizes a repository reference to `host/path`. `skills` records GitHub
 * repositories on github.com as `owner/repo` and other hosts as full URLs.
 */
function normalizeRepo(value: string): string | undefined {
  let normalized = value.trim();
  if (/^[\w.-]+\/[\w.-]+$/.test(normalized)) {
    normalized = `github.com/${normalized}`;
  } else if (/^[\w.-]+@[\w.-]+:(?!\/\/)/.test(normalized)) {
    // An SCP-style SSH source, such as git@github.com:acme/skills.git.
    normalized = normalized.replace(/^[\w.-]+@([\w.-]+):/, '$1/');
  } else {
    try {
      const url = new URL(normalized);
      normalized = `${url.host}${url.pathname}`;
    } catch {
      return undefined;
    }
  }
  return normalized
    .replace(/\/+$/, '')
    .replace(/\.git$/, '')
    .toLocaleLowerCase('en-US');
}

function isReadableFile(file: string): boolean {
  try {
    fs.accessSync(file, fs.constants.R_OK);
    return fs.statSync(file).isFile();
  } catch {
    return false;
  }
}

/**
 * Returns a check for whether a skill folder with a readable SKILL.md exists
 * in the project skills directory of every one of the given agents. The lock file has no agent
 * information, so it cannot tell which agents a skill was installed for.
 * Agents without a known skills directory are treated as not installed, so
 * that their skills are installed again, which is safe.
 */
export function skillPresence(
  rootDir: string,
  agents: string[],
): (skillName: string) => boolean {
  return skillName =>
    agents.every(agent => {
      const dir = Object.hasOwn(AGENT_SKILLS_DIRS, agent)
        ? AGENT_SKILLS_DIRS[agent]
        : undefined;
      return (
        dir !== undefined &&
        isReadableFile(path.join(rootDir, dir, skillName, 'SKILL.md'))
      );
    });
}

/**
 * The SKILL.md files of a skill that do not exist yet in the project skills
 * directory of each of the given agents. `skills` copies the files of a skill
 * one by one, so a failed installation can leave a SKILL.md behind without the
 * files that go with it. Such a folder would be taken for an installed skill.
 */
export function absentSkillFiles(
  rootDir: string,
  agents: string[],
  skillName: string,
): string[] {
  return agents.flatMap(agent => {
    const dir = Object.hasOwn(AGENT_SKILLS_DIRS, agent)
      ? AGENT_SKILLS_DIRS[agent]
      : undefined;
    const file =
      dir === undefined
        ? undefined
        : path.join(rootDir, dir, skillName, 'SKILL.md');
    return file && !fs.existsSync(file) ? [file] : [];
  });
}

/**
 * Finds the skill at a tree URL, as passed to `skills add`, in the lock: the
 * entry with the same repository, ref and directory that is present on disk
 * for every one of the given agents. Returns the name it is recorded under,
 * which names its installed folder, or undefined when it is not installed.
 * `ghHost` is the `GH_HOST` that the skill is installed with, if any.
 */
export function installedSkillName(options: {
  lock: SkillsLock | undefined;
  installUrl: string;
  /** Directory of the lock file, and of the agents' skills directories. */
  rootDir: string;
  agents: string[];
  ghHost?: string;
}): string | undefined {
  const { lock, installUrl, rootDir, agents, ghHost } = options;
  const isPresent = skillPresence(rootDir, agents);
  if (!lock) return undefined;
  if (path.isAbsolute(installUrl)) {
    // Local sources are recorded relative to the directory of the lock file.
    return Object.entries(lock.skills).find(
      ([name, entry]) =>
        entry.sourceType === 'local' &&
        entry.source !== undefined &&
        realOrResolved(path.resolve(rootDir, entry.source)) === installUrl &&
        isPresent(sanitizeSkillName(name)),
    )?.[0];
  }
  const split = splitInstallUrl(installUrl, ghHost);
  if (!split) return undefined;
  const { ref, skillDir } = split;
  const repo = normalizeRepo(`${split.origin}/${split.segments.join('/')}`);

  return Object.entries(lock.skills).find(([name, entry]) => {
    if (entry.ref !== ref) return false;
    const entryDir = entry.skillPath?.replace(/\/?SKILL\.md$/i, '');
    if (entryDir !== skillDir) return false;
    // The URL that skills recorded says which host the skill came from. A
    // shorthand `owner/repo` of a Git or GitLab entry without it could be on
    // any host, so it does not match a GitHub source.
    let recorded = entry.sourceUrl ?? entry.source;
    if (
      !entry.sourceUrl &&
      (entry.sourceType === 'git' || entry.sourceType === 'gitlab') &&
      !/^[a-z][a-z0-9+.-]*:|^git@/i.test(entry.source ?? '')
    ) {
      recorded = undefined;
    }
    return (
      recorded !== undefined &&
      normalizeRepo(recorded) === repo &&
      isPresent(sanitizeSkillName(name))
    );
  })?.[0];
}

/**
 * The agents that a planned skill installation is missing for: those for
 * which the lock file does not record the skill from the same repository,
 * ref, and directory, or whose skills directory does not have its folder. The
 * lock file is trusted, so the skill itself is not fetched and compared.
 */
export function missingAgents(
  invocation: SkillsInvocation,
  lock: SkillsLock | undefined,
  root: string,
): string[] {
  return invocation.agents.filter(
    agent =>
      installedSkillName({
        lock,
        installUrl: invocation.source,
        rootDir: root,
        agents: [agent],
        ghHost: invocation.env.GH_HOST,
      }) === undefined,
  );
}

/**
 * Records the ref of a skill that was installed from a commit under the ref
 * of its tree URL again. `skills` records the commit in the lock file, which
 * would never match the ref that the catalog gives the skill, so the skill
 * would be installed again by every sync. Entries are matched by the commit
 * and the directory of the skill. Throws when the lock file cannot be
 * updated, in which case the skill is simply installed again by the next
 * sync.
 */
export function restoreLockRef(
  dir: string,
  skill: { commit: string; ref: string; skillDir: string },
): void {
  const file = path.join(dir, LOCK_FILE);
  if (fs.lstatSync(file).isSymbolicLink()) {
    throw new Error(`${file} is a symlink`);
  }
  const parsed: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!isRecord(parsed) || !isRecord(parsed.skills)) return;
  let changed = false;
  for (const entry of Object.values(parsed.skills)) {
    if (
      isRecord(entry) &&
      entry.ref === skill.commit &&
      typeof entry.skillPath === 'string' &&
      entry.skillPath.replace(/\/?SKILL\.md$/i, '') === skill.skillDir
    ) {
      entry.ref = skill.ref;
      changed = true;
    }
  }
  if (changed) {
    fs.writeFileSync(file, `${JSON.stringify(parsed, null, 2)}\n`, 'utf8');
  }
}
