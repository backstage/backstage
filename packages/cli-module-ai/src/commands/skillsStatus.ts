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

import { cli } from 'cleye';
import type { CliCommandContext } from '@backstage/cli-node';
import { AGENT_SKILLS_DIRS } from '../lib/agentSkillsDirs';
import { getRepoRoot } from '../lib/gitRemote';
import { resolveTargetAgents } from '../lib/detectAgent';
import { escapeControl } from '../lib/escape';
import { shortName, style, symbols } from '../lib/format';
import { selectionFlags } from '../lib/flags';
import { resolveSelection } from '../lib/resolveContext';
import { planSkillsInvocations } from '../lib/runSkills';
import { missingAgents, readSkillsLock } from '../lib/skillsLock';

export default async ({ args, info }: CliCommandContext) => {
  const { flags } = cli(
    {
      name: info.usage,
      flags: {
        ...selectionFlags,
        check: {
          type: Boolean,
          description:
            'Exit with an error when any skill is not installed for every target agent',
        },
      },
    },
    undefined,
    args,
  );

  const agents = resolveTargetAgents(flags.agent);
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

  const { context, decisions } = await resolveSelection({
    entity: flags.entity,
    instance: flags.instance,
    agents,
    allowFileSources: Boolean(flags['allow-file-sources']),
  });
  for (const decision of decisions) {
    if (decision.status === 'skipped') {
      process.stderr.write(
        `Skipped ${escapeControl(decision.ref)}: ${escapeControl(
          decision.reason,
        )}\n`,
      );
    }
  }
  // Planned per decision, so that each skill is checked against its own
  // target agents rather than the union for a source they share.
  const invocations = planSkillsInvocations(decisions, {
    agents,
    global: false,
    mergeBySource: false,
  });
  if (invocations.length === 0) {
    process.stdout.write('No applicable skills.\n');
    return;
  }

  const cwd = (await getRepoRoot()) ?? process.cwd();
  const { lock, warning } = readSkillsLock(cwd);
  if (warning) process.stderr.write(`${escapeControl(warning)}\n`);
  const lines = [
    `${style.heading('Skill status')}${style.muted(
      `${
        context.componentRef
          ? ` for ${escapeControl(context.componentRef)}`
          : ''
      } (${escapeControl(agents.join(', '))})`,
    )}`,
  ];
  const missing: string[] = [];
  const width = Math.max(
    0,
    ...invocations.map(i => escapeControl(shortName(i.ref)).length),
  );
  for (const invocation of invocations) {
    // Checked per agent, as the skill folder can differ between agents.
    const missingFor = missingAgents(invocation, lock, cwd);
    if (missingFor.length > 0) missing.push(shortName(invocation.ref));
    lines.push(
      `  ${missingFor.length === 0 ? symbols.ok : symbols.fail} ${style.ref(
        escapeControl(shortName(invocation.ref)).padEnd(width),
      )}  ${style.muted(
        missingFor.length === 0
          ? 'installed'
          : `missing (${escapeControl(missingFor.join(', '))})`,
      )}`,
    );
  }
  lines.push(
    '',
    missing.length > 0
      ? `${invocations.length - missing.length} installed, ${
          missing.length
        } missing. Run "ai skills sync" to install them.`
      : `${invocations.length} installed, 0 missing.`,
  );
  process.stdout.write(`${lines.join('\n')}\n`);

  if (flags.check && missing.length > 0) {
    throw new Error(
      `${missing.length} skill(s) are not installed: ${missing
        .map(ref => escapeControl(ref))
        .join(', ')}`,
    );
  }
};
