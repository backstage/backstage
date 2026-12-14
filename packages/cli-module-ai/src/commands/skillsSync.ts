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
import { getRepoRoot } from '../lib/gitRemote';
import { resolveTargetAgents } from '../lib/detectAgent';
import { resolveSelection } from '../lib/resolveContext';
import {
  assertDistinctInstallFolders,
  planInstall,
  planSkillsInvocations,
  type SkillsInvocation,
} from '../lib/skillsPlan';
import {
  assertSkillsNodeVersion,
  createSkillsRunner,
  runPending,
  runSkills,
} from '../lib/skillsRunner';
import { formatSkillsCommand } from '../lib/skillsFormat';
import { escapeControl } from '../lib/escape';
import { shortName, style, symbols } from '../lib/format';
import { errorMessage } from '../lib/errorMessage';
import { checkSkill } from '../lib/skillCheck';
import {
  installedSkillName,
  readSkillsLock,
  restoreLockRef,
  sanitizeSkillName,
  type SkillsLock,
} from '../lib/skillsLock';
import { splitInstallUrl } from '../lib/skillSource';
import {
  assertSafeInstallTargets,
  assertSafeSkillFolder,
} from '../lib/installTargets';

const SYNC_FLAGS = {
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
    description: 'Print the pending skills commands without running them',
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
};

const parseSyncFlags = (usage: string, args: string[]) =>
  cli({ name: usage, flags: SYNC_FLAGS }, undefined, args).flags;

/** The flags of `ai skills sync`, derived from the cli() declaration. */
type SyncFlags = ReturnType<typeof parseSyncFlags>;

/**
 * Escapes a message and collapses it to one line, for the single-line
 * stderr contract of hook mode.
 */
const hookMessage = (message: string) =>
  escapeControl(message.replace(/\s*\n\s*/g, ' ').trim());

/**
 * Plan and run both sync modes with a shared lock snapshot.
 */
async function syncSkills(flags: SyncFlags, mode: 'hook' | 'interactive') {
  const hook = mode === 'hook';
  const warn = (message: string) =>
    process.stderr.write(
      hook
        ? `Backstage: ${hookMessage(message)}\n`
        : `${escapeControl(message)}\n`,
    );
  if (hook && flags.global)
    throw new Error('--hook cannot be combined with --global');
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
  if (!flags['dry-run']) assertSkillsNodeVersion();
  const cwd = flags.global
    ? undefined
    : (await getRepoRoot()) ?? (hook ? process.cwd() : undefined);
  const root = cwd ?? process.cwd();
  let lock: SkillsLock | undefined;
  if (!flags.global) {
    const read = readSkillsLock(root);
    lock = read.lock;
    if (read.warning) warn(read.warning);
  }
  const plans = planInstall(invocations, (invocation, targets) =>
    installedSkillName({
      lock,
      installUrl: invocation.source,
      rootDir: root,
      agents: targets,
      ghHost: invocation.env.GH_HOST,
    }),
  );
  if (flags['dry-run']) {
    for (const { invocation, stale } of plans) {
      if (stale.length) {
        process.stdout.write(
          `${formatSkillsCommand({
            ...invocation,
            agents: stale,
            skill: '<name from SKILL.md>',
          })}\n`,
        );
      }
    }
    if (!plans.some(plan => plan.stale.length)) {
      if (!hook)
        process.stdout.write(`${symbols.ok} Everything is up to date.\n`);
    } else if (!hook) {
      process.stderr.write(
        'The skill name is resolved after fetching the source.\n',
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
        } into ${escapeControl(agents.join(', '))}`,
      )}`,
    );
  }

  const staleAgents = plans.flatMap(plan => plan.stale);
  if (!flags.global && staleAgents.length > 0) {
    assertSafeInstallTargets(root, staleAgents);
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
    // The folder that another agent already has the skill in stays reserved
    // when the skill cannot be fetched, so that no other skill replaces it.
    if (installed !== undefined) {
      resolved.push({ invocation, folder: sanitizeSkillName(installed) });
    }
    try {
      const { name, folder, commit } = await checkSkill(invocation);
      if (!flags.global) assertSafeSkillFolder(root, stale, folder);
      resolved.push({ invocation, folder });
      pending.push({ ...invocation, agents: stale, skill: name, commit });
    } catch (error) {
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
        createSkillsRunner(undefined, { quiet: hook || !flags.verbose }),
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
  if (!flags.global) {
    for (const invocation of pending) {
      if (!invocation.commit || failed.includes(invocation.ref)) continue;
      const split = splitInstallUrl(invocation.source, invocation.env.GH_HOST);
      if (!split) continue;
      try {
        restoreLockRef(root, {
          commit: invocation.commit,
          ref: split.ref,
          skillDir: split.skillDir,
        });
      } catch (error) {
        warn(
          `could not update skills-lock.json for ${
            invocation.ref
          }, so it is installed again by the next sync: ${errorMessage(error)}`,
        );
      }
    }
  }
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
        // Claude Code finds skills before session start hooks finish, unless
        // the hook asks for them to be loaded again.
        // https://code.claude.com/docs/en/hooks#reload-skills-that-a-hook-installs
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
      )}${failed.length ? ' (run again with --verbose for details)' : ''}`,
    );
  }
  out(
    pending.length === 0
      ? `\n${symbols.ok} All ${invocations.length} skill(s) are up to date.`
      : `\n${symbols.ok} Installed ${
          pending.length
        } skill(s) into ${escapeControl(
          agents.join(', '),
        )}, ${upToDate} up to date. Start a new agent session to use them.`,
  );
}

export default async ({ args, info }: CliCommandContext) => {
  const flags = parseSyncFlags(info.usage, args);
  if (flags.hook) {
    try {
      await syncSkills(flags, 'hook');
    } catch (error) {
      process.stderr.write(
        `Backstage: ${hookMessage(
          `skills sync skipped: ${errorMessage(error)}`,
        )}\n`,
      );
    }
    return;
  }
  await syncSkills(flags, 'interactive');
};
