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
import { cli } from 'cleye';
import type { CliCommandContext } from '@backstage/cli-node';
import { getRepoRoot } from '../lib/gitRemote';
import { resolveTargetAgents } from '../lib/detectAgent';
import { resolveSelection } from '../lib/resolveContext';
import {
  assertDistinctInstallFolders,
  assertSkillsNodeVersion,
  createSkillsRunner,
  formatSkillsCommand,
  planSkillsInvocations,
  runSkills,
  type SkillsInvocation,
} from '../lib/runSkills';
import { escapeControl, shortName, style, symbols } from '../lib/format';
import { errorMessage } from '../lib/errorMessage';
import { checkSkill } from '../lib/skillCheck';
import {
  absentSkillFiles,
  installedSkillName,
  readSkillsLock,
  sanitizeSkillName,
  skillPresence,
} from '../lib/skillsLock';

interface SyncFlags {
  entity?: string;
  agent: string[];
  global?: boolean;
  'dry-run'?: boolean;
  instance?: string;
  'allow-file-sources'?: boolean;
  verbose?: boolean;
  hook?: boolean;
}

/**
 * Runs the installation of the pending skills. For a project install, the
 * SKILL.md that a failed installation created is removed again, so that the
 * folder is not taken for an installed skill by the next sync, which would
 * not repair the missing files.
 */
async function runPending(
  pending: SkillsInvocation[],
  root: string | undefined,
  run: (pending: SkillsInvocation[]) => Promise<{ failed: string[] }>,
): Promise<{ failed: string[] }> {
  const absentBefore = new Map(
    pending.map(invocation => [
      invocation.ref,
      root && invocation.skill
        ? absentSkillFiles(
            root,
            invocation.agents,
            sanitizeSkillName(invocation.skill),
          )
        : [],
    ]),
  );
  const result = await run(pending);
  for (const ref of result.failed) {
    for (const file of absentBefore.get(ref) ?? []) {
      fs.rmSync(file, { force: true });
    }
  }
  return result;
}

/** Determine pending agents from one installed-folder lookup. */
function planInstall(
  invocations: SkillsInvocation[],
  mode: 'project' | 'global',
  installedFolder: (
    invocation: SkillsInvocation,
    agents: string[],
  ) => string | undefined,
) {
  return invocations.map(invocation => {
    const present =
      mode === 'global'
        ? []
        : invocation.agents.map(agent => ({
            agent,
            name: installedFolder(invocation, [agent]),
          }));
    const stale =
      mode === 'global'
        ? invocation.agents
        : present
            .filter(item => item.name === undefined)
            .map(item => item.agent);
    return {
      invocation,
      stale,
      installed: present.find(item => item.name !== undefined)?.name,
    };
  });
}

/**
 * Plan and run both sync modes with a shared lock snapshot.
 */
async function syncSkills(
  flags: SyncFlags,
  policy: {
    onInvalid: 'throw' | 'warn';
    output: 'human' | 'hook-json';
    runnerQuiet: boolean;
  },
) {
  const hook = policy.output === 'hook-json';
  const warn = (message: string) =>
    process.stderr.write(
      hook
        ? `Backstage: ${escapeControl(
            message.replace(/\s*\n\s*/g, ' ').trim(),
          )}\n`
        : `${escapeControl(message)}\n`,
    );
  if (hook && flags.global)
    throw new Error('--hook cannot be combined with --global');
  if (hook && !flags['dry-run']) assertSkillsNodeVersion();
  const agents = resolveTargetAgents(flags.agent);
  const selection = await resolveSelection({
    entity: flags.entity,
    instance: flags.instance,
    agents,
    allowFileSources: Boolean(flags['allow-file-sources']),
  });
  if (!hook) {
    for (const decision of selection.decisions) {
      if (decision.status === 'skipped') {
        warn(`Skipped ${decision.ref}: ${decision.reason}`);
      }
    }
  }
  const invocations = planSkillsInvocations(selection.decisions, {
    agents,
    global: Boolean(flags.global),
  });
  if (!hook && invocations.length === 0) {
    process.stdout.write('No applicable skills to install.\n');
    return;
  }
  if (!hook && !flags['dry-run']) assertSkillsNodeVersion();
  const cwd = flags.global
    ? undefined
    : (await getRepoRoot()) ?? (hook ? process.cwd() : undefined);
  const root = cwd ?? process.cwd();
  const lock = flags.global ? undefined : readSkillsLock(root);
  const plans = planInstall(
    invocations,
    flags.global ? 'global' : 'project',
    (invocation, targets) =>
      installedSkillName(
        lock,
        invocation.source,
        skillPresence(root, targets),
        root,
        invocation.env.GH_HOST,
      ),
  );
  if (flags['dry-run']) {
    for (const { invocation, stale } of plans) {
      if (stale.length) {
        const skill = hook ? undefined : '<name from SKILL.md>';
        process.stdout.write(
          `${formatSkillsCommand({ ...invocation, agents: stale, skill })}\n`,
        );
      }
    }
    if (!hook && plans.some(plan => plan.stale.length)) {
      process.stdout.write(
        'The skill name is resolved after fetching its source.\n',
      );
    }
    return;
  }
  const out = (line: string) => process.stdout.write(`${line}\n`);
  if (!hook) {
    const { context } = selection;
    out(
      `${style.heading(`Syncing ${invocations.length} skill(s)`)}${style.muted(
        `${
          context.componentRef
            ? ` for ${escapeControl(context.componentRef)}`
            : ''
        } into ${agents.join(', ')}`,
      )}`,
    );
  }

  const pending: SkillsInvocation[] = [];
  const resolved: { invocation: SkillsInvocation; folder: string }[] = [];
  const invalid: string[] = [];
  for (const { invocation, stale, installed } of plans) {
    if (!stale.length) {
      if (installed !== undefined)
        resolved.push({ invocation, folder: sanitizeSkillName(installed) });
      if (!hook)
        out(
          `  ${symbols.ok} ${style.ref(
            escapeControl(shortName(invocation.ref)),
          )} ${style.muted('up to date')}`,
        );
      continue;
    }
    try {
      const { name, folder } = await checkSkill(invocation);
      resolved.push({ invocation, folder });
      pending.push({ ...invocation, agents: stale, skill: name });
    } catch (error) {
      if (policy.onInvalid === 'throw')
        throw new Error(escapeControl(errorMessage(error)));
      invalid.push(invocation.ref);
      warn(`skipped ${invocation.ref}: ${errorMessage(error)}`);
    }
  }
  assertDistinctInstallFolders(resolved);
  const { failed } = await runPending(
    pending,
    flags.global ? undefined : root,
    toRun =>
      runSkills(
        toRun,
        createSkillsRunner(undefined, { quiet: policy.runnerQuiet }),
        warn,
        cwd,
        hook
          ? undefined
          : (invocation, ok) =>
              out(
                `  ${ok ? symbols.ok : symbols.fail} ${style.ref(
                  escapeControl(shortName(invocation.ref)),
                )}`,
              ),
      ),
  );
  const upToDate = plans.filter(plan => plan.stale.length === 0).length;
  if (hook) {
    const installed = pending.length - failed.length;
    if (installed > 0) {
      const names = pending
        .filter(invocation => !failed.includes(invocation.ref))
        .map(invocation => escapeControl(shortName(invocation.ref)))
        .join(', ');
      const summary = `Backstage: installed ${installed} skill(s) (${names}), ${upToDate} up to date.`;
      if (agents.length === 1 && agents[0] === 'claude-code') {
        process.stdout.write(
          `${JSON.stringify({
            hookSpecificOutput: {
              hookEventName: 'SessionStart',
              additionalContext: summary,
              reloadSkills: true,
            },
          })}\n`,
        );
      } else {
        process.stdout.write(`${summary}\n`);
      }
    }
    return;
  }
  if (failed.length || invalid.length) {
    throw new Error(
      `skills sync failed for: ${escapeControl(
        [...invalid, ...failed].join(', '),
      )} (run again with --verbose for details)`,
    );
  }
  out(
    pending.length === 0
      ? `\n${symbols.ok} All ${invocations.length} skill(s) are up to date.`
      : `\n${symbols.ok} Installed ${
          pending.length
        } skill(s) into ${agents.join(
          ', ',
        )}, ${upToDate} up to date. Start a new agent session to use them.`,
  );
}

export default async ({ args, info }: CliCommandContext) => {
  const { flags } = cli(
    {
      name: info.usage,
      flags: {
        entity: {
          type: String,
          description:
            'Component to resolve against (skips the catalog-info.yaml lookup)',
        },
        agent: {
          type: [String] as const,
          description: 'Target agent, repeatable (default: detected)',
          default: [] as string[],
        },
        global: {
          type: Boolean,
          description:
            'Install into the user-level skills directories instead of the project',
        },
        'dry-run': {
          type: Boolean,
          description: 'Print the skills commands without running them',
        },
        instance: {
          type: String,
          description: 'Name of the instance to use',
        },
        'allow-file-sources': {
          type: Boolean,
          description:
            'Allow skills whose source location is a local directory (file:)',
        },
        verbose: {
          type: Boolean,
          description: 'Show the full output of skills while installing',
        },
        hook: {
          type: Boolean,
          description:
            'Run safely from an agent session start hook: never fails or prompts, skips installed skills',
        },
      },
    },
    undefined,
    args,
  );

  const syncFlags: SyncFlags = flags;
  if (syncFlags.hook) {
    try {
      await syncSkills(syncFlags, {
        onInvalid: 'warn',
        output: 'hook-json',
        runnerQuiet: true,
      });
    } catch (error) {
      process.stderr.write(
        `Backstage: ${escapeControl(
          `skills sync skipped: ${errorMessage(error)}`
            .replace(/\s*\n\s*/g, ' ')
            .trim(),
        )}\n`,
      );
    }
    return;
  }
  await syncSkills(syncFlags, {
    onInvalid: 'warn',
    output: 'human',
    runnerQuiet: !syncFlags.verbose,
  });
};
