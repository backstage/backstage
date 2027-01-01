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
import { LOCK_FILE } from './skillsLock';

/** Throws when the path exists and is a symlink. */
function assertNotSymlink(file: string): void {
  let stat: fs.Stats;
  try {
    stat = fs.lstatSync(file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
    throw error;
  }
  if (stat.isSymbolicLink()) {
    throw new Error(
      `Refusing to install skills: ${file} is a symlink, so files outside the repository could be deleted or overwritten. Replace it with a regular file or directory.`,
    );
  }
}

/**
 * Throws when `skills` would write through a symlink into a project: when
 * the skills directory of an agent, or any directory above it inside the
 * project, is a symlink, or when `skills-lock.json` is. `skills` deletes and
 * replaces the folders of the skills that it installs and rewrites the lock
 * file, which would reach files outside the repository. Paths that do not
 * exist yet are fine, `skills` creates them as regular directories.
 */
export function assertSafeInstallTargets(
  rootDir: string,
  agents: string[],
): void {
  assertNotSymlink(path.join(rootDir, LOCK_FILE));
  for (const agent of agents) {
    const dir = Object.hasOwn(AGENT_SKILLS_DIRS, agent)
      ? AGENT_SKILLS_DIRS[agent]
      : undefined;
    if (dir === undefined) continue;
    let current = rootDir;
    for (const part of dir.split('/')) {
      current = path.join(current, part);
      assertNotSymlink(current);
    }
  }
}

/**
 * Throws when the folder that a skill is installed into is a symlink in the
 * skills directory of any of the agents, for the same reason as
 * {@link assertSafeInstallTargets}.
 */
export function assertSafeSkillFolder(
  rootDir: string,
  agents: string[],
  folder: string,
): void {
  for (const agent of agents) {
    const dir = Object.hasOwn(AGENT_SKILLS_DIRS, agent)
      ? AGENT_SKILLS_DIRS[agent]
      : undefined;
    if (dir !== undefined) assertNotSymlink(path.join(rootDir, dir, folder));
  }
}
