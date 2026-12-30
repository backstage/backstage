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

import { AGENT_SKILLS_DIRS } from './agentSkillsDirs';
import { escapeControl } from './escape';

/**
 * Environment variables set by agent harnesses, mapped to `skills` agent IDs.
 * Only variables that the harness vendor documents are listed. Codex sets no
 * documented variable, so it must be selected with `--agent codex`.
 */
const AGENT_ENV: ReadonlyArray<readonly [envVar: string, agentId: string]> = [
  // https://code.claude.com/docs/en/env-vars
  ['CLAUDECODE', 'claude-code'],
  // https://cursor.com/docs/agent/tools/terminal
  ['CURSOR_AGENT', 'cursor'],
];

/**
 * Rejects agent ids that `skills` has no skills directory for, so that a
 * typo in `--agent` fails before anything is installed or reported.
 */
function assertKnownAgents(agents: string[]): void {
  const unknown = agents.filter(
    agent => !Object.hasOwn(AGENT_SKILLS_DIRS, agent),
  );
  if (unknown.length > 0) {
    throw new Error(
      `Unknown agent ${unknown
        .map(agent => `"${escapeControl(agent)}"`)
        .join(
          ', ',
        )}. Pass a known agent id, such as claude-code, codex or cursor.`,
    );
  }
}

export function detectAgents(
  env: Record<string, string | undefined> = process.env,
): string[] {
  return AGENT_ENV.filter(([name]) => env[name] === '1').map(
    ([, agentId]) => agentId,
  );
}

export function resolveTargetAgents(
  flagValues: string[],
  env: Record<string, string | undefined> = process.env,
): string[] {
  if (flagValues.length > 0) {
    assertKnownAgents(flagValues);
    return flagValues;
  }
  const detected = detectAgents(env);
  if (detected.length === 0) {
    throw new Error(
      'Could not detect the current coding agent. Pass --agent <id> (for example claude-code, codex or cursor).',
    );
  }
  return detected;
}
