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

import type { SkillDecision } from './selectSkills';
import { splitInstallUrl } from './skillSource';

export interface SkillsInvocation {
  /** Entity ref of the skill, for reporting. */
  ref: string;
  /** Source argument for `skills add`: the skill's own tree URL. */
  source: string;
  agents: string[];
  global: boolean;
  /** Extra environment variables, `GH_HOST` for GitHub Enterprise sources. */
  env: Record<string, string>;
  /**
   * The name in the SKILL.md at the source, once it has been checked. It is
   * passed to `skills add --skill`, so that only that skill is installed and
   * never other skills in folders below it.
   */
  skill?: string;
  /**
   * The commit that the skill was checked at. `skills add` installs from this
   * commit instead of the ref in `source`, so that what is installed is what
   * was checked.
   */
  commit?: string;
}

/**
 * The tree URL of a skill at a commit instead of at the ref of its tree URL.
 * Throws when the URL is not a tree URL.
 */
export function pinInstallUrl(
  installUrl: string,
  commit: string,
  ghHost?: string,
): string {
  const split = splitInstallUrl(installUrl, ghHost);
  if (!split) throw new Error(`${installUrl} is not a skill tree URL`);
  return `${split.origin}/${split.segments.join('/')}${
    split.dashed ? '/-' : ''
  }/tree/${commit}/${split.skillDir}`;
}

/**
 * The `GH_HOST` that a skill is installed with. A github.com source is
 * installed with `GH_HOST=github.com` when the environment names another
 * host, because the installer's `gh` fallback would otherwise clone the same
 * owner and repository from that host instead of the one that was checked.
 */
function invocationHost(
  installUrl: string,
  ghHost: string | undefined,
): Record<string, string> {
  if (ghHost) {
    return { GH_HOST: ghHost };
  }
  const inherited = process.env.GH_HOST?.trim().toLowerCase();
  if (
    inherited &&
    inherited !== 'github.com' &&
    /^https:\/\/github\.com\//i.test(installUrl)
  ) {
    return { GH_HOST: 'github.com' };
  }
  return {};
}

/**
 * Plans the `skills add` invocations: one per distinct skill source when
 * `mergeBySource` is set (the default), or one per source and agent set in
 * the order of the skills' refs when it is not.
 */
export function planSkillsInvocations(
  decisions: SkillDecision[],
  options: {
    agents: string[];
    global: boolean;
    /**
     * Whether skills that share a source are planned as one invocation,
     * which installs them together into the union of their agents. The
     * default. Without it, every decision is planned on its own, so that each
     * skill is checked against its own target agents.
     *
     * Either way, duplicates are keyed by source (and, without merging, by
     * the agent set regardless of its order), so a skill behind more than
     * one identical decision is planned only once and later duplicates are
     * dropped.
     */
    mergeBySource?: boolean;
  },
): SkillsInvocation[] {
  const mergeBySource = options.mergeBySource ?? true;
  const planned = new Map<string, SkillsInvocation>();
  const ordered = [...decisions].sort((a, b) => a.ref.localeCompare(b.ref));
  for (const decision of ordered) {
    if (decision.status !== 'selected' || !decision.source) continue;
    const { installUrl, ghHost } = decision.source;
    const agents = decision.agents ?? options.agents;
    // With merging, a shared source is installed once, into every agent that
    // any of its skills targets. Without it, the same skill behind more than
    // one decision is still planned only once.
    const key = mergeBySource
      ? installUrl
      : `${installUrl}\u0000${[...agents].sort().join('\u0000')}`;
    const existing = planned.get(key);
    if (existing) {
      if (mergeBySource) {
        existing.agents = options.agents.filter(
          agent => existing.agents.includes(agent) || agents.includes(agent),
        );
      }
      continue;
    }
    planned.set(key, {
      ref: decision.ref,
      source: installUrl,
      agents,
      global: options.global,
      env: invocationHost(installUrl, ghHost),
    });
  }
  const invocations = [...planned.values()];
  return mergeBySource
    ? invocations.sort((a, b) => a.source.localeCompare(b.source))
    : invocations;
}

/**
 * Determines, for each invocation, which of its target agents the skill is
 * missing for, from one installed-folder lookup. The `installed` name is
 * reused to keep installed skills apart from each other. For a global
 * install every agent is pending, because the global lock file is not read.
 */
export function planInstall(
  invocations: SkillsInvocation[],
  installedFolder: (
    invocation: SkillsInvocation,
    agents: string[],
  ) => string | undefined,
) {
  return invocations.map(invocation => {
    const present = invocation.global
      ? []
      : invocation.agents.map(agent => ({
          agent,
          name: installedFolder(invocation, [agent]),
        }));
    const stale = invocation.global
      ? invocation.agents
      : present.filter(item => item.name === undefined).map(item => item.agent);
    return {
      invocation,
      stale,
      installed: present.find(item => item.name !== undefined)?.name,
    };
  });
}

/**
 * Throws when two skills have the same name, so that the second would replace
 * the first. The folder of each skill comes from the name in its SKILL.md.
 * `skills` records skills by name, in `skills-lock.json` for a project and in
 * its global lock file, so two skills with the same name replace each other
 * in the lock file even when they target agents with separate skills
 * directories. Agents can also share a skills directory, such as Codex and
 * Cursor in `.agents/skills`.
 */
export function assertDistinctInstallFolders(
  resolved: { invocation: SkillsInvocation; folder: string }[],
): void {
  const owners = new Map<string, SkillsInvocation>();
  const conflicts: string[] = [];
  for (const { invocation, folder } of resolved) {
    const owner = owners.get(folder);
    if (!owner) {
      owners.set(folder, invocation);
    } else if (owner !== invocation) {
      conflicts.push(
        `${owner.ref} and ${invocation.ref} are both installed as "${folder}"`,
      );
    }
  }
  if (conflicts.length > 0) {
    throw new Error(
      `Some skills have the same name and would replace each other, so nothing was installed: ${conflicts.join(
        '; ',
      )}. Give each skill a distinct name in its SKILL.md.`,
    );
  }
}

export function buildSkillsArgs(invocation: SkillsInvocation): string[] {
  return [
    'add',
    invocation.commit
      ? pinInstallUrl(
          invocation.source,
          invocation.commit,
          invocation.env.GH_HOST,
        )
      : invocation.source,
    ...invocation.agents.flatMap(agent => ['-a', agent]),
    ...(invocation.skill ? ['--skill', invocation.skill] : []),
    '-y',
    // Copy into each agent's own skills directory. By default skills copies
    // into the shared .agents/skills and symlinks from there, which would
    // also expose the skill to agents that it does not target.
    '--copy',
    // Makes a failed installation exit with a failing status.
    '--json',
    ...(invocation.global ? ['-g'] : []),
  ];
}
