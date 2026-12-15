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

import {
  parseEntityRef,
  stringifyEntityRef,
  type Entity,
} from '@backstage/catalog-model';
import {
  isSkillAiResourceEntity,
  type SkillAiResourceEntityV1alpha1,
} from '@backstage/catalog-model/alpha';
import type { FilterPredicate } from '@backstage/filter-predicates';
import {
  createCatalogClient,
  getEntitiesInBatches,
  queryAllEntities,
  type CatalogReader,
} from './catalogClient';
import { findComponentInCatalogFile } from './catalogFile';
import { getRepoRoot } from './gitRemote';
import { fetchIdentity } from './identity';
import { loadHostKindResolver } from './integrationHosts';
import { resolveAuth } from './resolveAuth';
import {
  checkInstallable,
  isInScope,
  relationTargets,
  selectSkills,
  type SelectionScope,
  type SkillDecision,
} from './selectSkills';

export interface ResolvedContext {
  user: string;
  ownershipRefs: string[];
  componentRef: string;
  /** The first owner of the component, for display; all owners are in scope. */
  owner?: string;
  system?: string;
  /** Group refs from the user's ownership claim. */
  groupRefs: string[];
  /** Ancestor groups of the user's groups and the component owners. */
  ancestorGroupRefs: string[];
}

/** Group hierarchy levels followed before the ancestor lookup stops. */
const MAX_GROUP_DEPTH = 20;

/** Every skill entity in the catalog; `selectSkills` classifies the scope. */
const SKILL_QUERY: FilterPredicate = {
  $all: [{ kind: 'AiResource' }, { 'spec.type': 'skill' }],
};

const isKind = (ref: string, kind: string) =>
  parseEntityRef(ref).kind.toLocaleLowerCase('en-US') === kind;

/**
 * Finds the component to resolve against. With an explicit entity, that
 * entity is fetched and must be a Component. Otherwise the component is found
 * from the nearest `catalog-info.yaml`, see
 * {@link findComponentInCatalogFile}.
 */
async function findComponent(options: {
  client: CatalogReader;
  entity?: string;
  cwd: string;
  repoRoot: string | undefined;
}): Promise<Entity> {
  const { client, cwd, repoRoot } = options;
  if (!options.entity) {
    return findComponentInCatalogFile({ cwd, repoRoot, catalog: client });
  }
  const refString = stringifyEntityRef(
    parseEntityRef(options.entity, {
      defaultKind: 'Component',
      defaultNamespace: 'default',
    }),
  );
  const entity = await client.getEntityByRef(refString);
  if (!entity) {
    throw new Error(`Entity ${refString} was not found in the catalog`);
  }
  if (entity.kind.toLocaleLowerCase('en-US') !== 'component') {
    throw new Error(
      `Entity ${refString} is not a Component, but a ${entity.kind}. Pass the ref of a Component with --entity.`,
    );
  }
  return entity;
}

function readOwnerAndSystem(component: Entity): {
  owners: string[];
  system?: string;
} {
  return {
    owners: relationTargets(component, 'ownedBy'),
    system: relationTargets(component, 'partOf').find(ref =>
      isKind(ref, 'system'),
    ),
  };
}

async function collectAncestorGroups(
  client: CatalogReader,
  startRefs: string[],
): Promise<string[]> {
  const lower = (ref: string) => ref.toLocaleLowerCase('en-US');
  const visited = new Set<string>();
  const ancestors: string[] = [];
  let frontier: string[] = [];
  for (const ref of startRefs) {
    if (visited.has(lower(ref))) continue;
    visited.add(lower(ref));
    if (isKind(ref, 'group')) frontier.push(ref);
  }
  for (let depth = 0; depth < MAX_GROUP_DEPTH && frontier.length > 0; depth++) {
    const entities = await getEntitiesInBatches(client, frontier, [
      'kind',
      'metadata.name',
      'metadata.namespace',
      'relations',
    ]);
    const next: string[] = [];
    for (const entity of entities) {
      if (!entity) continue;
      for (const parent of relationTargets(entity, 'childOf')) {
        if (!visited.has(lower(parent))) {
          visited.add(lower(parent));
          ancestors.push(parent);
          next.push(parent);
        }
      }
    }
    frontier = next.filter(ref => isKind(ref, 'group'));
  }
  return ancestors;
}

async function fetchDependencies(
  client: CatalogReader,
  roots: Entity[],
  // Every entity already held by the caller, so that a dependency that is
  // among them is not fetched again.
  knownSeed: Entity[],
  /** Whether the dependencies of a skill can end up selected. */
  isSelectable: (entity: SkillAiResourceEntityV1alpha1) => boolean,
): Promise<Entity[]> {
  const lower = (ref: string) => ref.toLocaleLowerCase('en-US');
  const known = new Map(
    knownSeed.map(entity => [lower(stringifyEntityRef(entity)), entity]),
  );
  // Tracks which refs were reached, apart from `known`, so that a known
  // entity is traversed once without being fetched again.
  const reached = new Set<string>();
  const fetched: Entity[] = [];
  let pending = new Set<string>();
  const queue: Entity[] = [...roots];
  for (const root of roots) {
    reached.add(lower(stringifyEntityRef(root)));
  }
  while (queue.length > 0 || pending.size > 0) {
    for (const candidate of queue.splice(0)) {
      if (!isSkillAiResourceEntity(candidate) || !isSelectable(candidate)) {
        continue;
      }
      for (const ref of relationTargets(candidate, 'dependsOn')) {
        const key = lower(ref);
        if (reached.has(key)) continue;
        reached.add(key);
        const alreadyKnown = known.get(key);
        if (alreadyKnown) {
          queue.push(alreadyKnown);
        } else {
          pending.add(ref);
        }
      }
    }
    if (pending.size > 0) {
      const items = await getEntitiesInBatches(client, [...pending]);
      pending = new Set();
      for (const item of items) {
        if (!item) continue;
        fetched.push(item);
        known.set(lower(stringifyEntityRef(item)), item);
        queue.push(item);
      }
    }
  }
  return fetched;
}

export interface ResolveSelectionOptions {
  entity?: string;
  instance?: string;
  agents: string[];
  allowFileSources?: boolean;
}

/** The collaborators of {@link resolveSelection}, injectable for tests. */
export interface ResolveSelectionDeps {
  auth: typeof resolveAuth;
  fetchIdentity: typeof fetchIdentity;
  createCatalog: (baseUrl: string, accessToken: string) => CatalogReader;
  cwd: () => string;
  /** Finds the git repository root of the working directory. */
  repoRoot: typeof getRepoRoot;
  loadHostKindResolver: typeof loadHostKindResolver;
}

const defaultDeps: ResolveSelectionDeps = {
  auth: resolveAuth,
  fetchIdentity,
  createCatalog: createCatalogClient,
  cwd: () => process.cwd(),
  repoRoot: getRepoRoot,
  loadHostKindResolver,
};

export interface ResolveSelectionResult {
  context: ResolvedContext;
  agents: string[];
  decisions: SkillDecision[];
}

/** The shared flow behind `ai resolve` and `ai skills sync`. */
export async function resolveSelection(
  options: ResolveSelectionOptions,
  deps: ResolveSelectionDeps = defaultDeps,
): Promise<ResolveSelectionResult> {
  const { baseUrl, accessToken } = await deps.auth(options.instance);
  const client = deps.createCatalog(baseUrl, accessToken);
  const identity = await deps.fetchIdentity(baseUrl, accessToken);

  const cwd = deps.cwd();
  const repoRoot = await deps.repoRoot(cwd);
  const component = await findComponent({
    client,
    entity: options.entity,
    cwd,
    repoRoot,
  });
  const { owners: componentOwners, system } = readOwnerAndSystem(component);

  const ownershipRefs = identity.ent;
  const groupRefs = ownershipRefs.filter(ref => isKind(ref, 'group'));
  const ancestorGroupRefs = await collectAncestorGroups(client, [
    ...groupRefs,
    ...componentOwners,
  ]);

  // The ownership claims may omit the user itself.
  const owners = [
    ...new Set([
      ...componentOwners,
      identity.sub,
      ...ownershipRefs,
      ...ancestorGroupRefs,
    ]),
  ];
  const scope: SelectionScope = { system, owners };

  const candidates = await queryAllEntities(client, { query: SKILL_QUERY });
  const { hostKind, note: hostKindNote } = await deps.loadHostKindResolver(
    repoRoot ?? cwd,
  );
  // Only in-scope skills for the target agents and with an installable source
  // can end up selected, so only their dependencies are fetched. Every
  // candidate is already known, so a dependency that is one of them is not
  // fetched again.
  const inScope = candidates.filter(entity => isInScope(entity, scope));
  const dependencies = await fetchDependencies(
    client,
    inScope,
    candidates,
    entity =>
      checkInstallable(entity, {
        agents: options.agents,
        allowFileSources: options.allowFileSources,
        hostKind,
        hostKindNote,
      }).ok,
  );

  const decisions = selectSkills({
    candidates,
    dependencies,
    scope,
    agents: options.agents,
    allowFileSources: options.allowFileSources,
    hostKind,
    hostKindNote,
  });

  return {
    context: {
      user: identity.sub,
      ownershipRefs,
      componentRef: stringifyEntityRef(component),
      owner: componentOwners[0],
      system,
      groupRefs,
      ancestorGroupRefs,
    },
    agents: options.agents,
    decisions,
  };
}
