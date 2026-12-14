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
  type SkillsLock,
} from '../lib/skillsLock';

interface SyncFlags {
  entity?: string;
  agent: string[];
  global?: boolean;
  'dry-run'?: boolean;
  instance?: string;
  'allow-file-sources'?: boolean;
  verbose?: boolean;
}

/**
 * The agents that skills-lock.json does not record the skill for, from the
 * same repository, ref, and directory, or whose skills directory does not
 * have the skill folder. The lock file is trusted, so the skills themselves
 * are not fetched and compared.
 */
function staleAgents(
  invocation: SkillsInvocation,
  lock: SkillsLock | undefined,
  root: string,
): string[] {
  return invocation.agents.filter(
    agent =>
      installedSkillName(
        lock,
        invocation.source,
        skillPresence(root, [agent]),
        root,
        invocation.env.GH_HOST,
      ) === undefined,
  );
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

/**
 * Picks the skills to install, each for the agents given by `stale`, and
 * checks only those. A skill that is installed is not fetched, and its folder
 * comes from the lock file. Every skill that is installed is passed to
 * `skills add --skill` by the name in its SKILL.md, so that nothing else from
 * its source is installed, and no two skills may share a folder, so that they
 * do not replace each other. A skill that fails its check is reported to
 * `onInvalid` and skipped, or throws without it.
 */
async function planInstall(options: {
  invocations: SkillsInvocation[];
  stale: (invocation: SkillsInvocation) => string[];
  lock: SkillsLock | undefined;
  root: string;
  onInvalid?: (invocation: SkillsInvocation, error: unknown) => void;
}): Promise<SkillsInvocation[]> {
  const { invocations, stale, lock, root, onInvalid } = options;
  const resolved: { invocation: SkillsInvocation; folder: string }[] = [];
  const pending: SkillsInvocation[] = [];
  for (const invocation of invocations) {
    const agents = stale(invocation);
    if (agents.length === 0) {
      const installed = installedSkillName(
        lock,
        invocation.source,
        skillPresence(root, invocation.agents),
        root,
        invocation.env.GH_HOST,
      );
      if (installed !== undefined) {
        resolved.push({ invocation, folder: sanitizeSkillName(installed) });
      }
      continue;
    }
    try {
      const { name, folder } = await checkSkill(invocation);
      resolved.push({ invocation, folder });
      pending.push({ ...invocation, agents, skill: name });
    } catch (error) {
      // The message is printed as is by the CLI, and may contain a catalog ref.
      if (!onInvalid) throw new Error(escapeControl(errorMessage(error)));
      onInvalid(invocation, error);
    }
  }
  assertDistinctInstallFolders(resolved);
  return pending;
}

/**
 * Runs from an agent session start hook. It never fails, never prompts, only
 * installs skills that are not recorded in the lock file yet, and keeps
 * standard output to a single summary line, because agents add the output of
 * session start hooks to the session context.
 */
async function syncInHook(flags: SyncFlags) {
  const warn = (message: string) =>
    process.stderr.write(
      `Backstage: ${escapeControl(message.replace(/\s*\n\s*/g, ' ').trim())}\n`,
    );
  try {
    if (flags.global) {
      throw new Error('--hook cannot be combined with --global');
    }
    // A dry run prints the commands without running an installer.
    if (!flags['dry-run']) {
      assertSkillsNodeVersion();
    }
    const agents = resolveTargetAgents(flags.agent);
    const { decisions } = await resolveSelection({
      entity: flags.entity,
      instance: flags.instance,
      agents,
      allowFileSources: Boolean(flags['allow-file-sources']),
    });
    const invocations = planSkillsInvocations(decisions, {
      agents,
      global: false,
    });

    const cwd = (await getRepoRoot()) ?? process.cwd();
    if (flags['dry-run']) {
      const lock = readSkillsLock(cwd);
      for (const invocation of invocations) {
        const stale = staleAgents(invocation, lock, cwd);
        if (stale.length > 0) {
          process.stdout.write(
            `${formatSkillsCommand({ ...invocation, agents: stale })}\n`,
          );
        }
      }
      return;
    }
    const lock = readSkillsLock(cwd);
    // Counted before installing, as installing recreates missing folders.
    const upToDate = invocations.filter(
      invocation => staleAgents(invocation, lock, cwd).length === 0,
    ).length;
    const pending = await planInstall({
      invocations,
      stale: invocation => staleAgents(invocation, lock, cwd),
      lock,
      root: cwd,
      onInvalid: (invocation, error) =>
        warn(`skipped ${invocation.ref}: ${errorMessage(error)}`),
    });
    const { failed } = await runPending(pending, cwd, toRun =>
      runSkills(
        toRun,
        createSkillsRunner(undefined, { quiet: true }),
        warn,
        cwd,
      ),
    );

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
  } catch (error) {
    warn(`skills sync skipped: ${errorMessage(error)}`);
  }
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

  if (flags.hook) {
    await syncInHook(flags);
    return;
  }

  const agents = resolveTargetAgents(flags.agent);
  const selection = await resolveSelection({
    entity: flags.entity,
    instance: flags.instance,
    agents,
    allowFileSources: Boolean(flags['allow-file-sources']),
  });
  const { decisions } = selection;

  for (const decision of decisions) {
    if (decision.status === 'skipped') {
      process.stderr.write(
        `Skipped ${escapeControl(decision.ref)}: ${escapeControl(
          decision.reason,
        )}\n`,
      );
    }
  }

  const invocations = planSkillsInvocations(decisions, {
    agents,
    global: Boolean(flags.global),
  });
  if (invocations.length === 0) {
    process.stdout.write('No applicable skills to install.\n');
    return;
  }

  if (flags['dry-run']) {
    for (const invocation of invocations) {
      process.stdout.write(`${formatSkillsCommand(invocation)}\n`);
    }
    return;
  }

  assertSkillsNodeVersion();

  const { context } = selection;
  const out = (line: string) => process.stdout.write(`${line}\n`);
  out(
    `${style.heading(`Syncing ${invocations.length} skill(s)`)}${style.muted(
      `${
        context.componentRef
          ? ` for ${escapeControl(context.componentRef)}`
          : ''
      } into ${agents.join(', ')}`,
    )}`,
  );

  // skills installs project skills into its working directory, so run it from
  // the repository root rather than wherever the command was started.
  const cwd = flags.global ? undefined : await getRepoRoot();

  const install = async () => {
    // Project installs trust skills-lock.json: a skill that it records from
    // this source, with its folder present for an agent, is not installed
    // again for that agent. Global installs are always installed again,
    // because the global lock file is not read.
    const root = cwd ?? process.cwd();
    const lock = flags.global ? undefined : readSkillsLock(root);
    const pending = await planInstall({
      invocations,
      stale: invocation =>
        flags.global ? invocation.agents : staleAgents(invocation, lock, root),
      lock,
      root,
    });
    for (const invocation of invocations) {
      if (!pending.some(({ source }) => source === invocation.source)) {
        out(
          `  ${symbols.ok} ${style.ref(
            escapeControl(shortName(invocation.ref)),
          )} ${style.muted('up to date')}`,
        );
      }
    }

    const { failed } = await runPending(
      pending,
      flags.global ? undefined : root,
      toRun =>
        runSkills(
          toRun,
          createSkillsRunner(undefined, { quiet: !flags.verbose }),
          undefined,
          cwd,
          (invocation, ok) =>
            out(
              `  ${ok ? symbols.ok : symbols.fail} ${style.ref(
                escapeControl(shortName(invocation.ref)),
              )}`,
            ),
        ),
    );
    if (failed.length > 0) {
      throw new Error(
        `skills add failed for: ${escapeControl(
          failed.join(', '),
        )} (run again with --verbose for details)`,
      );
    }
    out(
      pending.length === 0
        ? `\n${symbols.ok} All ${invocations.length} skill(s) are up to date.`
        : `\n${symbols.ok} Installed ${
            pending.length
          } skill(s) into ${agents.join(', ')}, ${
            invocations.length - pending.length
          } up to date. Start a new agent session to use them.`,
    );
  };

  await install();
};
