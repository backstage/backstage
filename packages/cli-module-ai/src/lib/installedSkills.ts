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
import type { SkillsInvocation } from './runSkills';

const RECORD_FILE = 'backstage-ai-skills.json';

/**
 * What was installed for each agent: the source that each skill was last
 * installed from, by agent and then by catalog reference. `skills-lock.json`
 * is shared by all agents, so it cannot tell that one agent still has an
 * older copy of a skill that was updated for another agent.
 */
export interface InstalledSkillsRecord {
  version: 1;
  agents: Record<string, Record<string, string>>;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Reads the record next to the skills lock, or an empty one if it is missing or unreadable. */
export function readInstalledSkills(dir: string): InstalledSkillsRecord {
  try {
    const parsed = JSON.parse(
      fs.readFileSync(path.join(dir, RECORD_FILE), 'utf8'),
    );
    const agents = parsed?.agents;
    if (
      parsed?.version === 1 &&
      isPlainObject(agents) &&
      Object.values(agents).every(isPlainObject)
    ) {
      return parsed;
    }
  } catch {
    // A missing or unreadable record means that nothing is recorded.
  }
  return { version: 1, agents: {} };
}

/** Whether the invocation's source is the one recorded for every one of its agents. */
export function isInstalledForAgents(
  record: InstalledSkillsRecord,
  invocation: SkillsInvocation,
): boolean {
  return invocation.agents.every(
    agent =>
      Object.hasOwn(record.agents, agent) &&
      Object.hasOwn(record.agents[agent] ?? {}, invocation.ref) &&
      record.agents[agent][invocation.ref] === invocation.source,
  );
}

/** Records that the invocation was installed for each of its agents. */
export function recordInstalledSkill(
  dir: string,
  invocation: SkillsInvocation,
): void {
  const record = readInstalledSkills(dir);
  for (const agent of invocation.agents) {
    record.agents[agent] = {
      ...(Object.hasOwn(record.agents, agent) ? record.agents[agent] : {}),
      [invocation.ref]: invocation.source,
    };
  }
  // Replace the file through an exclusively created temporary file, so that a
  // symlink in its place is replaced rather than written through.
  const file = path.join(dir, RECORD_FILE);
  const temp = `${file}.${process.pid}.${randomBytes(6).toString('hex')}.tmp`;
  try {
    fs.writeFileSync(temp, `${JSON.stringify(record, null, 2)}\n`, {
      flag: 'wx',
    });
    fs.renameSync(temp, file);
  } catch (error) {
    fs.rmSync(temp, { force: true });
    throw error;
  }
}
