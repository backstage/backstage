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
import { splitPlannedTreeUrlPath } from './skillSource';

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

const LOCK_FILE = 'skills-lock.json';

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
 * Returns undefined when it is missing or not in the expected format.
 */
export function readSkillsLock(dir: string): SkillsLock | undefined {
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(path.join(dir, LOCK_FILE), 'utf8'));
  } catch {
    // Missing or unreadable lock files mean that nothing is installed.
    return undefined;
  }
  if (!isRecord(parsed) || !isRecord(parsed.skills)) {
    return undefined;
  }
  // Like `skills`, take a lock without a version, or from before version 1,
  // for an empty one.
  if (typeof parsed.version !== 'number' || parsed.version < 1) {
    return undefined;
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
    version: parsed.version,
    skills,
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
 * according to `isPresent`. Returns the name it is recorded under, which
 * names its installed folder, or undefined when it is not installed.
 * `ghHost` is the `GH_HOST` that the skill is installed with, if any.
 */
export function installedSkillName(
  lock: SkillsLock | undefined,
  installUrl: string,
  isPresent: (skillName: string) => boolean,
  lockDir: string,
  ghHost?: string,
): string | undefined {
  if (!lock) return undefined;
  if (path.isAbsolute(installUrl)) {
    // Local sources are recorded relative to the directory of the lock file.
    return Object.entries(lock.skills).find(
      ([name, entry]) =>
        entry.sourceType === 'local' &&
        entry.source !== undefined &&
        realOrResolved(path.resolve(lockDir, entry.source)) === installUrl &&
        isPresent(sanitizeSkillName(name)),
    )?.[0];
  }
  // The path is taken from the original string rather than from `URL`, which
  // would percent-encode it differently than `skills` records it in the lock.
  let origin: string;
  let hostname: string;
  let segments: string[];
  try {
    const url = new URL(installUrl);
    origin = url.origin;
    hostname = url.hostname;
    const prefix = installUrl.match(/^https?:\/\/[^/?#]+/)?.[0] ?? '';
    segments = installUrl
      .slice(prefix.length)
      .split(/[?#]/)[0]
      .split('/')
      .filter(Boolean);
  } catch {
    return undefined;
  }
  const split = splitPlannedTreeUrlPath(hostname, segments, ghHost);
  if (!split) return undefined;
  const [ref, ...skillSegments] = split.afterTree;
  if (!ref || skillSegments.length === 0) return undefined;
  const skillDir = skillSegments.join('/');
  const repo = normalizeRepo(`${origin}/${split.repoSegments.join('/')}`);

  return Object.entries(lock.skills).find(([name, entry]) => {
    if (entry.ref !== ref) return false;
    const entryDir = entry.skillPath?.replace(/\/?SKILL\.md$/i, '');
    if (entryDir !== skillDir) return false;
    return (
      [entry.source, entry.sourceUrl].some(
        candidate => candidate && normalizeRepo(candidate) === repo,
      ) && isPresent(sanitizeSkillName(name))
    );
  })?.[0];
}

/** Whether the skill at a tree URL is installed, see {@link installedSkillName}. */
export function isSkillInstalled(
  lock: SkillsLock | undefined,
  installUrl: string,
  isPresent: (skillName: string) => boolean,
  lockDir: string,
  ghHost?: string,
): boolean {
  return (
    installedSkillName(lock, installUrl, isPresent, lockDir, ghHost) !==
    undefined
  );
}
