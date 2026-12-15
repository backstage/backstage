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

import { stringifyEntityRef, type Entity } from '@backstage/catalog-model';
import {
  isSkillAiResourceEntity,
  type SkillAiResourceEntityV1alpha1,
} from '@backstage/catalog-model/alpha';
import {
  parseSkillSource,
  type HostKindResolver,
  type LocalSkillProbe,
  type SkillSource,
} from './skillSource';

const SOURCE_LOCATION_ANNOTATION = 'backstage.io/source-location';

/** The component context that decides which skills apply. */
export interface SelectionScope {
  /** Ref of the component's system, if any, compared case-insensitively. */
  system?: string;
  /** All component owners, the user's ownership refs, and all ancestor groups. */
  owners: string[];
}

export interface SkillDecision {
  ref: string;
  name: string;
  status: 'selected' | 'skipped';
  via: 'scope' | 'dependency';
  reason: string;
  /** Only set when the skill is selected. */
  source?: SkillSource;
  /**
   * The target agents that the skill is installed into, only set when the
   * skill is selected. A skill that lists supported agents is installed into
   * the matching target agents only.
   */
  agents?: string[];
}

export interface SelectSkillsInput {
  /** Every skill entity in the catalog; the scope is applied client-side. */
  candidates: Entity[];
  /** Entities fetched because a skill depends on them. */
  dependencies: Entity[];
  scope: SelectionScope;
  /** Target `skills` agent IDs. */
  agents: string[];
  /** Whether skills with a `file:` source location may be selected. */
  allowFileSources?: boolean;
  /** Reads the file system for `file:` sources, defaults to the real one. */
  probe?: LocalSkillProbe;
  /** Tells GitHub and GitLab hosts apart in source locations. */
  hostKind?: HostKindResolver;
  /** Why the kind of hosts may be missing, see `parseSkillSource`. */
  hostKindNote?: string;
}

export function relationTargets(entity: Entity, type: string): string[] {
  return (entity.relations ?? [])
    .filter(relation => relation.type === type)
    .map(relation => relation.targetRef);
}

function scopeReason(
  entity: Entity,
  scope: SelectionScope,
): string | undefined {
  const system = scope.system?.toLocaleLowerCase('en-US');
  if (
    system &&
    relationTargets(entity, 'partOf')
      .map(ref => ref.toLocaleLowerCase('en-US'))
      .includes(system)
  ) {
    return `part of ${system}`;
  }
  const owners = new Set(scope.owners.map(o => o.toLocaleLowerCase('en-US')));
  const owner = relationTargets(entity, 'ownedBy').find(o =>
    owners.has(o.toLocaleLowerCase('en-US')),
  );
  return owner ? `owned by ${owner}` : undefined;
}

/** Whether an entity is inside the scope, case-insensitively. */
export function isInScope(entity: Entity, scope: SelectionScope): boolean {
  return scopeReason(entity, scope) !== undefined;
}

type InstallableCheck =
  | { ok: true; source: SkillSource; agents: string[] }
  | { ok: false; reason: string };

/**
 * Checks that a skill supports one of the target agents and has a source that
 * can be installed. A skill that fails the check is skipped, and so are its
 * dependencies.
 */
export function checkInstallable(
  entity: SkillAiResourceEntityV1alpha1,
  input: Pick<
    SelectSkillsInput,
    'agents' | 'allowFileSources' | 'probe' | 'hostKind' | 'hostKindNote'
  >,
): InstallableCheck {
  const supported = entity.spec.agents;
  const targetAgents =
    supported && supported.length > 0
      ? input.agents.filter(agent => supported.includes(agent))
      : input.agents;
  if (targetAgents.length === 0) {
    return {
      ok: false,
      reason: `supports agents [${supported?.join(
        ', ',
      )}], not [${input.agents.join(', ')}]`,
    };
  }

  const parsed = parseSkillSource(
    entity.metadata.annotations?.[SOURCE_LOCATION_ANNOTATION],
    {
      allowFileSources: input.allowFileSources,
      probe: input.probe,
      hostKind: input.hostKind,
      hostKindNote: input.hostKindNote,
    },
  );
  if (!parsed.ok) {
    return { ok: false, reason: `not installable: ${parsed.reason}` };
  }
  return { ok: true, source: parsed.source, agents: targetAgents };
}

/**
 * Applies the scope, agent and installable rules to skill entities and expands
 * `dependsOn` transitively. Pure: all catalog data is passed in.
 */
export function selectSkills(input: SelectSkillsInput): SkillDecision[] {
  const pool = new Map<string, Entity>();
  for (const entity of [...input.candidates, ...input.dependencies]) {
    pool.set(stringifyEntityRef(entity), entity);
  }
  const decisions = new Map<string, SkillDecision>();
  const queue: Array<{ ref: string; parent: string }> = [];
  const enqueued = new Set<string>();

  const enqueueDependencies = (entity: Entity) => {
    // Refs are lowercased for pool membership, which is how
    // stringifyEntityRef keys them; catalog fetches keep the raw case.
    const parent = stringifyEntityRef(entity);
    for (const target of relationTargets(entity, 'dependsOn')) {
      const ref = target.toLocaleLowerCase('en-US');
      if (!enqueued.has(ref)) {
        enqueued.add(ref);
        queue.push({ ref, parent });
      }
    }
  };

  const evaluate = (
    entity: SkillAiResourceEntityV1alpha1,
    via: SkillDecision['via'],
    selectedReason: string,
  ): SkillDecision => {
    const ref = stringifyEntityRef(entity);
    const name = entity.metadata.name;
    const skipped = (reason: string): SkillDecision => ({
      ref,
      name,
      status: 'skipped',
      via,
      reason,
    });

    const check = checkInstallable(entity, input);
    if (!check.ok) {
      return skipped(check.reason);
    }
    const { source, agents: targetAgents } = check;

    return {
      ref,
      name,
      status: 'selected',
      via,
      reason: selectedReason,
      source,
      agents: targetAgents,
    };
  };

  for (const entity of input.candidates) {
    const ref = stringifyEntityRef(entity);
    if (!isSkillAiResourceEntity(entity)) {
      decisions.set(ref, {
        ref,
        name: entity.metadata.name,
        status: 'skipped',
        via: 'scope',
        reason: 'not a skill',
      });
      continue;
    }
    const reason = scopeReason(entity, input.scope);
    if (!reason) {
      decisions.set(ref, {
        ref,
        name: entity.metadata.name,
        status: 'skipped',
        via: 'scope',
        reason: 'outside the component scope',
      });
      continue;
    }
    const decision = evaluate(entity, 'scope', reason);
    decisions.set(ref, decision);
    if (decision.status === 'selected') {
      enqueueDependencies(entity);
    }
  }

  while (queue.length > 0) {
    const { ref, parent } = queue.shift()!;
    if (decisions.get(ref)?.status === 'selected') {
      continue;
    }
    const entity = pool.get(ref);
    if (!entity) {
      decisions.set(ref, {
        ref,
        name: ref,
        status: 'skipped',
        via: 'dependency',
        reason: `dependency of ${parent} not found in the catalog`,
      });
      continue;
    }
    if (!isSkillAiResourceEntity(entity)) {
      decisions.set(ref, {
        ref,
        name: entity.metadata.name,
        status: 'skipped',
        via: 'dependency',
        reason: `dependency of ${parent} is not a skill`,
      });
      continue;
    }
    const decision = evaluate(entity, 'dependency', `dependency of ${parent}`);
    decisions.set(ref, decision);
    if (decision.status === 'selected') {
      enqueueDependencies(entity);
    }
  }

  return [...decisions.values()].sort((a, b) => a.ref.localeCompare(b.ref));
}
