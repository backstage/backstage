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
  assertSkillsNodeVersion,
  createSkillsRunner,
  formatSkillsCommand,
  planSkillsInvocations,
  runSkills,
  type SkillsInvocation,
} from '../lib/runSkills';
import { shortName, style, symbols } from '../lib/format';
import { errorMessage } from '../lib/errorMessage';
import { compareInstalledCopies } from '../lib/skillContent';
import {
  installedSkillName,
  readSkillsLock,
  sanitizeSkillName,
  skillPresence,
  type SkillsLock,
} from '../lib/skillsLock';
import { withSyncLock } from '../lib/syncLock';

/**
 * How long a hook waits for another sync in the same project. Claude Code
 * stops a hook after 120 seconds, and resolving the skills takes time too.
 */
const HOOK_LOCK_WAIT_MS = 60_000;
/** How long `ai skills sync` waits for another sync in the same project. */
const SYNC_LOCK_WAIT_MS = 600_000;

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
 * Runs from an agent session start hook. It never fails, never prompts, only
 * installs skills that are not recorded in the lock file yet, and keeps
 * standard output to a single summary line, because agents add the output of
 * session start hooks to the session context.
 */
async function syncInHook(flags: SyncFlags) {
  const warn = (message: string) =>
    process.stderr.write(
      `Backstage: ${message.replace(/\s*\n\s*/g, ' ').trim()}\n`,
    );
  try {
    if (flags.global) {
      throw new Error('--hook cannot be combined with --global');
    }
    assertSkillsNodeVersion();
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
    const findInstalled = (
      lock: SkillsLock | undefined,
      invocation: SkillsInvocation,
    ) =>
      installedSkillName(
        lock,
        invocation.source,
        skillPresence(cwd, invocation.agents),
        cwd,
        invocation.env.GH_HOST,
      );
    if (flags['dry-run']) {
      const lock = readSkillsLock(cwd);
      for (const invocation of invocations) {
        if (findInstalled(lock, invocation) === undefined) {
          process.stdout.write(`${formatSkillsCommand(invocation)}\n`);
        }
      }
      return;
    }
    await withSyncLock(
      cwd,
      async signal => {
        // Installed skills are not fetched, which keeps a hook with nothing
        // to install fast. Their folders come from the lock file, so that a
        // new skill can still be checked against them.
        const resolved: { invocation: SkillsInvocation; folder: string }[] = [];
        const pending: SkillsInvocation[] = [];
        const lock = readSkillsLock(cwd);
        for (const invocation of invocations) {
          signal.throwIfAborted();
          const installed = findInstalled(lock, invocation);
          if (installed !== undefined) {
            resolved.push({ invocation, folder: sanitizeSkillName(installed) });
            continue;
          }
          try {
            const { name, folder } = await compareInstalledCopies(
              invocation,
              undefined,
            );
            resolved.push({ invocation, folder });
            pending.push({ ...invocation, skill: name });
          } catch (error) {
            warn(`skipped ${invocation.ref}: ${errorMessage(error)}`);
          }
        }
        assertDistinctInstallFolders(resolved);
        const { failed } = await runSkills(
          pending,
          createSkillsRunner(undefined, { quiet: true }),
          warn,
          cwd,
          undefined,
          signal,
        );

        const installed = pending.length - failed.length;
        if (installed > 0) {
          const upToDate = resolved.length - pending.length;
          const names = pending
            .filter(invocation => !failed.includes(invocation.ref))
            .map(invocation => shortName(invocation.ref))
            .join(', ');
          process.stdout.write(
            `Backstage: installed ${installed} skill(s) (${names}), ${upToDate} up to date.\n`,
          );
        }
      },
      { waitMs: HOOK_LOCK_WAIT_MS },
    );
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
            'Component to resolve against (skips git remote detection)',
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
      process.stderr.write(`Skipped ${decision.ref}: ${decision.reason}\n`);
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
        context.componentRef ? ` for ${context.componentRef}` : ''
      } into ${agents.join(', ')}`,
    )}`,
  );

  // skills installs project skills into its working directory, so run it from
  // the repository root rather than wherever the command was started.
  const cwd = flags.global ? undefined : await getRepoRoot();

  const install = async (signal?: AbortSignal) => {
    // Every skill is fetched to check that it is a single skill and to read
    // the folder it is installed into. Project installs are also compared
    // with the installed copies, and only the agents whose copy of a skill is
    // missing or differs from its source are installed. Global installs are
    // always installed again, because the global skills directories are not
    // compared.
    const resolved = [];
    for (const invocation of invocations) {
      signal?.throwIfAborted();
      resolved.push({
        invocation,
        ...(await compareInstalledCopies(
          invocation,
          flags.global ? undefined : cwd ?? process.cwd(),
        )),
      });
    }
    // Two skills with the same name would replace each other on every sync.
    assertDistinctInstallFolders(resolved);
    const root = cwd ?? process.cwd();
    const lock = flags.global ? undefined : readSkillsLock(root);
    const pending: SkillsInvocation[] = [];
    for (const { invocation, name, states } of resolved) {
      // A skill whose copies match but that skills-lock.json does not record
      // from this source, for example after its ref changed, is installed
      // again into every agent, so that the lock file is brought up to date.
      const recorded =
        flags.global ||
        installedSkillName(
          lock,
          invocation.source,
          skillPresence(root, invocation.agents),
          root,
          invocation.env.GH_HOST,
        ) !== undefined;
      const stale =
        flags.global || !recorded
          ? invocation.agents
          : invocation.agents.filter(agent => states[agent] !== 'ok');
      if (stale.length > 0) {
        pending.push({ ...invocation, agents: stale, skill: name });
      } else {
        out(
          `  ${symbols.ok} ${style.ref(
            shortName(invocation.ref),
          )} ${style.muted('up to date')}`,
        );
      }
    }

    const { failed } = await runSkills(
      pending,
      createSkillsRunner(undefined, { quiet: !flags.verbose }),
      undefined,
      cwd,
      (invocation, ok) =>
        out(
          `  ${ok ? symbols.ok : symbols.fail} ${style.ref(
            shortName(invocation.ref),
          )}`,
        ),
      signal,
    );
    if (failed.length > 0) {
      throw new Error(
        `skills add failed for: ${failed.join(
          ', ',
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

  if (flags.global) {
    await install();
  } else {
    await withSyncLock(cwd ?? process.cwd(), install, {
      waitMs: SYNC_LOCK_WAIT_MS,
      onWait: () =>
        out(
          style.muted(
            '  Waiting for another skills sync in this project to finish',
          ),
        ),
    });
  }
};
