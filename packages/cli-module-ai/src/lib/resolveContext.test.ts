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
import os from 'node:os';
import path from 'node:path';
import type { Entity } from '@backstage/catalog-model';
import { resolveSelection, type ResolveSelectionDeps } from './resolveContext';
import { queryAllEntities, type CatalogReader } from './catalogClient';

const mockClient: jest.Mocked<CatalogReader> = {
  queryEntities: jest.fn(),
  getEntitiesByRefs: jest.fn(),
  getEntityByRef: jest.fn(),
};

const rel = (type: string, targetRef: string) => ({ type, targetRef });
const component = (
  name: string,
  relations: Entity['relations'] = [],
): Entity => ({
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Component',
  metadata: { name, namespace: 'default' },
  spec: {},
  relations,
});
const group = (name: string, parents: string[] = []): Entity => ({
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'Group',
  metadata: { name, namespace: 'default' },
  spec: {},
  relations: parents.map(p => rel('childOf', p)),
});
const skill = (
  name: string,
  owner: string,
  dependsOn: string[] = [],
): Entity => ({
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'AiResource',
  metadata: {
    name,
    namespace: 'default',
    annotations: {
      'backstage.io/source-location': `url:https://github.com/acme/skills/tree/main/skills/${name}`,
    },
  },
  spec: { type: 'skill', lifecycle: 'production', owner },
  relations: [
    rel('ownedBy', owner),
    ...dependsOn.map(d => rel('dependsOn', d)),
  ],
});

// A `queryEntities` response with the fields the real client always returns.
const page = (items: Entity[], nextCursor?: string) => ({
  items,
  totalItems: items.length,
  pageInfo: nextCursor ? { nextCursor } : {},
});

// A `getEntitiesByRefs` implementation backed by an in-memory lookup.
const lookup =
  (entities: Record<string, Entity>) =>
  async ({ entityRefs }: { entityRefs: string[] }) => ({
    items: entityRefs.map(r => entities[r]),
  });

beforeEach(() => {
  jest.resetAllMocks();
});

describe('queryAllEntities', () => {
  it('follows cursors until the last page', async () => {
    mockClient.queryEntities
      .mockResolvedValueOnce(page([component('a')], 'c1'))
      .mockResolvedValueOnce(page([component('b')]));
    const items = await queryAllEntities(mockClient, {
      query: { kind: 'Component' },
    });
    expect(items.map(i => i.metadata.name)).toEqual(['a', 'b']);
    expect(mockClient.queryEntities).toHaveBeenNthCalledWith(2, {
      cursor: 'c1',
    });
  });
});

describe('resolveSelection', () => {
  let cwd: string;
  let root: string;

  const makeDeps = (
    overrides: Partial<ResolveSelectionDeps> = {},
  ): ResolveSelectionDeps => ({
    auth: jest.fn().mockResolvedValue({
      baseUrl: 'https://b.example.com',
      accessToken: 'tok',
    }),
    fetchIdentity: jest.fn().mockResolvedValue({
      sub: 'user:default/jane',
      ent: ['user:default/jane', 'group:default/team-a'],
    }),
    createCatalog: () => mockClient,
    cwd: () => cwd,
    repoRoot: jest.fn().mockResolvedValue(undefined),
    loadHostKindResolver: jest
      .fn()
      .mockResolvedValue({ hostKind: () => undefined }),
    ...overrides,
  });

  beforeEach(async () => {
    root = fs.realpathSync(
      fs.mkdtempSync(path.join(os.tmpdir(), 'cli-module-ai-')),
    );
    cwd = root;
  });
  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  it('queries every skill, classifies the scope client-side, and fetches dependencies only of in-scope candidates', async () => {
    const comp = component('svc', [
      rel('ownedBy', 'group:default/team-a'),
      rel('partOf', 'system:default/payments'),
    ]);
    let skillQuery: unknown;
    mockClient.getEntityByRef.mockResolvedValue(comp);
    mockClient.queryEntities.mockImplementation(async request => {
      skillQuery = request;
      return page([
        skill('mine', 'group:default/org-x', [
          'airesource:default/base',
          'airesource:default/shared',
        ]),
        skill('shared', 'group:default/elsewhere'),
        skill('theirs', 'group:default/elsewhere', [
          'airesource:default/never-fetched',
        ]),
      ]);
    });
    mockClient.getEntitiesByRefs.mockImplementation(
      lookup({
        'group:default/team-a': group('team-a', ['group:default/org-x']),
        'group:default/org-x': group('org-x'),
        'airesource:default/base': skill('base', 'group:default/elsewhere'),
      }),
    );

    const result = await resolveSelection(
      { entity: 'svc', agents: ['claude-code'] },
      makeDeps(),
    );

    expect(result.context).toMatchObject({
      user: 'user:default/jane',
      componentRef: 'component:default/svc',
      owner: 'group:default/team-a',
      system: 'system:default/payments',
      groupRefs: ['group:default/team-a'],
      ancestorGroupRefs: ['group:default/org-x'],
    });
    const byName = Object.fromEntries(
      result.decisions.map(d => [d.name, d]),
    ) as Record<string, (typeof result.decisions)[number]>;
    expect(byName.mine).toMatchObject({ status: 'selected', via: 'scope' });
    expect(byName.base).toMatchObject({
      status: 'selected',
      via: 'dependency',
    });
    // A dependency that is itself an out-of-scope candidate is not fetched
    // again: it is already among the candidates.
    expect(byName.shared).toMatchObject({
      status: 'selected',
      via: 'dependency',
    });
    expect(byName.theirs).toMatchObject({
      status: 'skipped',
      via: 'scope',
      reason: 'outside the component scope',
    });
    // The query returns every skill, so that selectSkills can explain misses.
    expect(JSON.stringify(skillQuery)).toContain('"kind":"AiResource"');
    expect(JSON.stringify(skillQuery)).toContain('"spec.type":"skill"');
    expect(JSON.stringify(skillQuery)).not.toContain('$any');
    // Dependencies of out-of-scope candidates are never fetched, and
    // candidate dependencies are not re-fetched.
    const requested = mockClient.getEntitiesByRefs.mock.calls.flatMap(
      ([request]) => request.entityRefs,
    );
    expect(requested).toContain('airesource:default/base');
    expect(requested).not.toContain('airesource:default/never-fetched');
    expect(requested).not.toContain('airesource:default/shared');
  });

  it('follows the dependencies of a dependency that is already among the candidates', async () => {
    mockClient.getEntityByRef.mockResolvedValue(
      component('svc', [rel('ownedBy', 'group:default/team-a')]),
    );
    mockClient.queryEntities.mockResolvedValue(
      page([
        skill('mine', 'group:default/team-a', ['airesource:default/shared']),
        skill('shared', 'group:default/elsewhere', ['airesource:default/rule']),
      ]),
    );
    const rule: Entity = {
      ...skill('rule', 'group:default/elsewhere'),
      spec: { type: 'rule', owner: 'group:default/elsewhere' },
    };
    mockClient.getEntitiesByRefs.mockImplementation(
      lookup({
        'group:default/team-a': group('team-a'),
        'airesource:default/rule': rule,
      }),
    );

    const result = await resolveSelection(
      { entity: 'svc', agents: ['claude-code'] },
      makeDeps(),
    );

    const requested = mockClient.getEntitiesByRefs.mock.calls.flatMap(
      ([request]) => request.entityRefs,
    );
    expect(requested).toContain('airesource:default/rule');
    expect(requested).not.toContain('airesource:default/shared');
    const byName = Object.fromEntries(
      result.decisions.map(d => [d.name, d]),
    ) as Record<string, (typeof result.decisions)[number]>;
    expect(byName.shared).toMatchObject({ status: 'selected' });
    // The rule is found but is not a skill, so it is not reported as missing.
    expect(JSON.stringify(result.decisions)).not.toContain(
      'not found in the catalog',
    );
  });

  it('includes the signed-in user in the scope even when the ownership claims omit it, and fetches no dependencies of skills for other agents', async () => {
    mockClient.getEntityByRef.mockResolvedValue(component('svc'));
    const cursorOnly = skill('cursor-only', 'group:default/team-a', [
      'airesource:default/never-fetched',
    ]);
    (cursorOnly.spec as { agents?: string[] }).agents = ['cursor'];
    mockClient.queryEntities.mockResolvedValue(
      page([skill('mine', 'user:default/jane'), cursorOnly]),
    );
    mockClient.getEntitiesByRefs.mockImplementation(
      lookup({ 'group:default/team-a': group('team-a') }),
    );

    const result = await resolveSelection(
      { entity: 'svc', agents: ['codex'] },
      makeDeps({
        fetchIdentity: jest.fn().mockResolvedValue({
          sub: 'user:default/jane',
          ent: ['group:default/team-a'],
        }),
      }),
    );

    const byName = Object.fromEntries(
      result.decisions.map(d => [d.name, d]),
    ) as Record<string, (typeof result.decisions)[number]>;
    expect(byName.mine).toMatchObject({ status: 'selected', via: 'scope' });
    expect(byName['cursor-only']).toMatchObject({ status: 'skipped' });
    const requested = mockClient.getEntitiesByRefs.mock.calls.flatMap(
      ([request]) => request.entityRefs,
    );
    expect(requested).not.toContain('airesource:default/never-fetched');
  });

  it('unions all component owners into the scope and expands ancestors of each', async () => {
    mockClient.getEntityByRef.mockResolvedValue(
      component('svc', [
        rel('ownedBy', 'group:default/team-a'),
        rel('ownedBy', 'group:default/team-b'),
      ]),
    );
    mockClient.queryEntities.mockResolvedValue(
      page([skill('b-skill', 'group:default/team-b')]),
    );
    mockClient.getEntitiesByRefs.mockImplementation(
      lookup({
        'group:default/team-a': group('team-a', ['group:default/org-x']),
        'group:default/team-b': group('team-b', ['group:default/org-y']),
        'group:default/org-x': group('org-x'),
        'group:default/org-y': group('org-y'),
      }),
    );

    const result = await resolveSelection(
      { entity: 'svc', agents: ['codex'] },
      makeDeps(),
    );

    expect(result.context.owner).toBe('group:default/team-a');
    expect(result.context.ancestorGroupRefs).toEqual(
      expect.arrayContaining(['group:default/org-x', 'group:default/org-y']),
    );
    expect(result.decisions).toHaveLength(1);
    expect(result.decisions[0]).toMatchObject({
      name: 'b-skill',
      status: 'selected',
      reason: 'owned by group:default/team-b',
    });
  });

  it('keeps refs case-preserving through the catalog fetches', async () => {
    mockClient.getEntityByRef.mockResolvedValue(
      component('svc', [rel('ownedBy', 'group:default/Team-A')]),
    );
    mockClient.queryEntities.mockResolvedValue(
      page([skill('mine', 'group:default/team-a')]),
    );
    mockClient.getEntitiesByRefs.mockImplementation(
      lookup({
        // The catalog keeps the raw case of the refs. The real catalog
        // backend lowercases refs itself, so a lowercased ref would work
        // there too; case is preserved for display and for catalogs that
        // compare refs case-sensitively.
        'group:default/Team-A': group('Team-A', ['group:default/Org-X']),
        'group:default/Org-X': group('Org-X'),
      }),
    );

    const result = await resolveSelection(
      { entity: 'svc', agents: ['codex'] },
      makeDeps({
        fetchIdentity: jest
          .fn()
          .mockResolvedValue({ sub: 'user:default/jane', ent: [] }),
      }),
    );

    expect(result.context.ancestorGroupRefs).toEqual(['group:default/Org-X']);
    expect(result.decisions[0]).toMatchObject({
      name: 'mine',
      status: 'selected',
      reason: 'owned by group:default/team-a',
    });
    const requested = mockClient.getEntitiesByRefs.mock.calls.flatMap(
      ([request]) => request.entityRefs,
    );
    expect(requested).toContain('group:default/Team-A');
    expect(requested).not.toContain('group:default/team-a');
  });

  it('stops the ancestor walk after the maximum group depth', async () => {
    const ref = (i: number) => `group:default/g${i}`;
    const chain = Object.fromEntries(
      Array.from({ length: 40 }, (_, i) => [
        ref(i),
        group(`g${i}`, [ref(i + 1)]),
      ]),
    );
    mockClient.getEntityByRef.mockResolvedValue(
      component('svc', [rel('ownedBy', ref(0))]),
    );
    mockClient.queryEntities.mockResolvedValue(page([]));
    mockClient.getEntitiesByRefs.mockImplementation(lookup(chain));

    const result = await resolveSelection(
      { entity: 'svc', agents: ['codex'] },
      makeDeps({
        fetchIdentity: jest
          .fn()
          .mockResolvedValue({ sub: 'user:default/jane', ent: [] }),
      }),
    );

    // MAX_GROUP_DEPTH levels are followed, starting at the owner's parent.
    expect(result.context.ancestorGroupRefs).toEqual(
      Array.from({ length: 20 }, (_, i) => ref(i + 1)),
    );
  });

  it('fetches an explicit --entity with defaulted kind and namespace, and rejects entities that are not found or not Components', async () => {
    mockClient.getEntityByRef.mockResolvedValue(undefined);
    mockClient.queryEntities.mockResolvedValue(page([]));
    await expect(
      resolveSelection({ entity: 'svc', agents: ['codex'] }, makeDeps()),
    ).rejects.toThrow(/component:default\/svc.*not found in the catalog/);
    expect(mockClient.getEntityByRef).toHaveBeenCalledWith(
      'component:default/svc',
    );

    mockClient.getEntityByRef.mockResolvedValue(group('payments'));
    mockClient.getEntitiesByRefs.mockResolvedValue({ items: [] });
    await expect(
      resolveSelection(
        { entity: 'group:default/payments', agents: ['codex'] },
        makeDeps(),
      ),
    ).rejects.toThrow(
      /group:default\/payments is not a Component, but a Group/,
    );

    // The kind check is case-insensitive, like the ref parsing.
    const lowercase = { ...component('svc'), kind: 'component' as const };
    mockClient.getEntityByRef.mockResolvedValue(lowercase);
    const result = await resolveSelection(
      { entity: 'svc', agents: ['codex'] },
      makeDeps(),
    );
    expect(result.context.componentRef).toBe('component:default/svc');
  });

  it('reads hosts from the repository root, or the current directory outside one', async () => {
    const loadHostKindResolver = jest
      .fn()
      .mockResolvedValue({ hostKind: () => undefined });
    mockClient.getEntityByRef.mockResolvedValue(component('svc'));
    mockClient.queryEntities.mockResolvedValue(page([]));
    mockClient.getEntitiesByRefs.mockResolvedValue({ items: [] });

    // Inside a repository the app-config of the repository root is read.
    await resolveSelection(
      { entity: 'svc', agents: ['codex'] },
      makeDeps({
        repoRoot: jest.fn().mockResolvedValue('/work/repo'),
        loadHostKindResolver,
      }),
    );
    expect(loadHostKindResolver).toHaveBeenCalledWith('/work/repo');

    // Outside one, the current directory is used.
    loadHostKindResolver.mockClear();
    const outside = fs.realpathSync(
      fs.mkdtempSync(path.join(os.tmpdir(), 'cli-module-ai-')),
    );
    cwd = outside;
    await resolveSelection(
      { entity: 'svc', agents: ['codex'] },
      makeDeps({
        repoRoot: jest.fn().mockResolvedValue(undefined),
        loadHostKindResolver,
      }),
    );
    expect(loadHostKindResolver).toHaveBeenCalledWith(outside);
    fs.rmSync(outside, { recursive: true, force: true });
  });

  it('reads source locations with what is known about their hosts', async () => {
    mockClient.getEntityByRef.mockResolvedValue(
      component('svc', [rel('ownedBy', 'group:default/team-a')]),
    );
    mockClient.getEntitiesByRefs.mockImplementation(lookup({}));
    const location = 'url:https://git.acme.com/o/r/tree/main/x/-/tree/y/z';
    const ambiguous = {
      ...skill('mine', 'group:default/team-a'),
      metadata: {
        name: 'mine',
        namespace: 'default',
        annotations: { 'backstage.io/source-location': location },
      },
    };
    mockClient.queryEntities.mockResolvedValue(page([ambiguous]));

    const withNote = makeDeps({
      loadHostKindResolver: jest.fn().mockResolvedValue({
        hostKind: () => undefined,
        note: 'the config could not be read',
      }),
    });
    const unknown = await resolveSelection(
      { entity: 'svc', agents: ['codex'] },
      withNote,
    );
    expect(unknown.decisions[0]).toMatchObject({
      status: 'skipped',
      reason: expect.stringMatching(/is not known.*config could not be read/),
    });

    const known = makeDeps({
      loadHostKindResolver: jest
        .fn()
        .mockResolvedValue({ hostKind: () => 'github' }),
    });
    const selected = await resolveSelection(
      { entity: 'svc', agents: ['codex'] },
      known,
    );
    expect(selected.decisions[0]).toMatchObject({
      status: 'selected',
      source: { repoUrl: 'https://git.acme.com/o/r', ghHost: 'git.acme.com' },
    });
  });

  it('still queries every skill when there is no scope at all, reporting each as outside the scope', async () => {
    mockClient.getEntityByRef.mockResolvedValue(component('bare'));
    mockClient.queryEntities.mockResolvedValue(
      page([skill('theirs', 'group:default/elsewhere')]),
    );

    const result = await resolveSelection(
      { entity: 'bare', agents: ['codex'] },
      makeDeps({
        fetchIdentity: jest
          .fn()
          .mockResolvedValue({ sub: 'user:default/jane', ent: [] }),
      }),
    );

    expect(mockClient.queryEntities).toHaveBeenCalledTimes(1);
    expect(result.context.owner).toBeUndefined();
    expect(result.decisions).toHaveLength(1);
    expect(result.decisions[0]).toMatchObject({
      status: 'skipped',
      reason: 'outside the component scope',
    });
  });
});
