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

const mockResolveAuth = jest.fn();
const mockFetchIdentity = jest.fn();
const mockGetRepoRoot = jest.fn();
const mockLoadHostKind = jest.fn();
const mockClient: jest.Mocked<CatalogReader> = {
  queryEntities: jest.fn(),
  getEntitiesByRefs: jest.fn(),
  getEntityByRef: jest.fn(),
};
jest.mock('./resolveAuth', () => ({
  resolveAuth: (...args: unknown[]) => mockResolveAuth(...args),
}));
jest.mock('./identity', () => ({
  fetchIdentity: (...args: unknown[]) => mockFetchIdentity(...args),
}));
jest.mock('./catalogClient', () => ({
  ...jest.requireActual('./catalogClient'),
  createCatalogClient: () => mockClient,
}));
jest.mock('./integrationHosts', () => ({
  loadHostKindResolver: (...args: unknown[]) => mockLoadHostKind(...args),
}));
jest.mock('./gitRemote', () => ({
  ...jest.requireActual('./gitRemote'),
  getRepoRoot: (...args: unknown[]) => mockGetRepoRoot(...args),
}));

import type { Entity } from '@backstage/catalog-model';
import {
  buildSkillQuery,
  collectAncestorGroups,
  fetchDependencies,
  findComponent,
  MAX_GROUP_DEPTH,
  readOwnerAndSystem,
  resolveSelection,
} from './resolveContext';
import { queryAllEntities, type CatalogReader } from './catalogClient';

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

const beforeEachHook1 = () => {
  jest.resetAllMocks();
};
beforeEach(beforeEachHook1);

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

describe('findComponent', () => {
  it('fetches an explicit --entity, defaulting kind and namespace', async () => {
    mockClient.getEntityByRef.mockResolvedValue(component('svc'));
    await findComponent({ client: mockClient, entity: 'svc' });
    expect(mockClient.getEntityByRef).toHaveBeenCalledWith(
      'component:default/svc',
    );
    mockClient.getEntityByRef.mockResolvedValue(undefined);
    await expect(
      findComponent({ client: mockClient, entity: 'svc' }),
    ).rejects.toThrow(/component:default\/svc.*not found/);
  });
});

describe('readOwnerAndSystem', () => {
  it('uses ownedBy and only partOf targets of kind system', () => {
    expect(
      readOwnerAndSystem(
        component('svc', [
          rel('ownedBy', 'group:default/team-a'),
          rel('partOf', 'component:default/parent'),
          rel('partOf', 'system:default/payments'),
        ]),
      ),
    ).toEqual({
      owner: 'group:default/team-a',
      system: 'system:default/payments',
    });
    expect(readOwnerAndSystem(component('bare'))).toEqual({
      owner: undefined,
      system: undefined,
    });
  });
});

describe('collectAncestorGroups', () => {
  it('walks childOf to the root in batches, skips users, and stops on cycles; stops after the maximum group depth and returns the ancestors found so far', async () => {
    // walks childOf to the root in batches, skips users, and stops on cycles
    await (async () => {
      mockClient.getEntitiesByRefs.mockImplementation(
        lookup({
          'group:default/team-a': group('team-a', ['group:default/org-x']),
          'group:default/org-x': group('org-x', ['group:default/root']),
          'group:default/root': group('root', ['group:default/team-a']),
        }),
      );
      const result = await collectAncestorGroups(mockClient, [
        'user:default/jane',
        'group:default/team-a',
      ]);
      expect(result).toEqual(['group:default/org-x', 'group:default/root']);
      // user refs are never fetched
      const requested = mockClient.getEntitiesByRefs.mock.calls.flatMap(
        ([request]) => request.entityRefs,
      );
      expect(requested).not.toContain('user:default/jane');
      expect(mockClient.getEntitiesByRefs).toHaveBeenCalledTimes(3);
    })();

    await beforeEachHook1();
    // stops after the maximum group depth and returns the ancestors found so far
    await (async () => {
      const ref = (i: number) => `group:default/g${i}`;
      const chain = Object.fromEntries(
        Array.from({ length: MAX_GROUP_DEPTH + 10 }, (_, i) => [
          ref(i),
          group(`g${i}`, [ref(i + 1)]),
        ]),
      );
      mockClient.getEntitiesByRefs.mockImplementation(lookup(chain));
      const result = await collectAncestorGroups(mockClient, [ref(0)]);
      expect(result).toEqual(
        Array.from({ length: MAX_GROUP_DEPTH }, (_, i) => ref(i + 1)),
      );
      expect(mockClient.getEntitiesByRefs).toHaveBeenCalledTimes(
        MAX_GROUP_DEPTH,
      );
    })();
  });
});

describe('buildSkillQuery', () => {
  it('matches system or owners, omits empty parts, and returns undefined without scope', () => {
    expect(
      buildSkillQuery({
        system: 'system:default/payments',
        owners: ['group:default/a', 'user:default/jane'],
      }),
    ).toEqual({
      $all: [
        { kind: 'AiResource' },
        { 'spec.type': 'skill' },
        {
          $any: [
            {
              relations: {
                $contains: {
                  type: 'partOf',
                  targetRef: 'system:default/payments',
                },
              },
            },
            {
              relations: {
                $contains: {
                  type: 'ownedBy',
                  targetRef: { $in: ['group:default/a', 'user:default/jane'] },
                },
              },
            },
          ],
        },
      ],
    });
    const noOwners = JSON.stringify(
      buildSkillQuery({ system: 'system:default/payments', owners: [] }),
    );
    expect(noOwners).not.toContain('$in');
    const noSystem = JSON.stringify(
      buildSkillQuery({ owners: ['group:default/a'] }),
    );
    expect(noSystem).not.toContain('partOf');
    expect(buildSkillQuery({ owners: [] })).toBeUndefined();
  });
});

describe('fetchDependencies', () => {
  it('follows dependsOn only from skills, not from other entities', async () => {
    const dependsOnComponent: Entity = {
      ...component('lib', [rel('dependsOn', 'airesource:default/hidden')]),
    };
    mockClient.getEntitiesByRefs.mockImplementation(
      lookup({
        'airesource:default/base': skill('base', 'group:default/a', [
          'airesource:default/nested',
          'component:default/lib',
        ]),
        'airesource:default/nested': skill('nested', 'group:default/a'),
        'component:default/lib': dependsOnComponent,
        'airesource:default/hidden': skill('hidden', 'group:default/a'),
      }),
    );
    const fetched = await fetchDependencies(mockClient, [
      skill('mine', 'group:default/a', ['airesource:default/base']),
    ]);
    expect(fetched.map(e => e.metadata.name)).toEqual([
      'base',
      'nested',
      'lib',
    ]);
  });
});

describe('resolveSelection', () => {
  const beforeEachHook3 = () => {
    mockLoadHostKind.mockResolvedValue({ hostKind: () => undefined });
  };
  beforeEach(beforeEachHook3);

  it('resolves identity, component, ancestors, candidates and dependencies end to end; reads source locations with what is known about their hosts; skips the candidate query when there is no scope at all', async () => {
    // resolves identity, component, ancestors, candidates and dependencies end to end
    await (async () => {
      mockResolveAuth.mockResolvedValue({
        baseUrl: 'https://b.example.com',
        accessToken: 'tok',
      });
      mockFetchIdentity.mockResolvedValue({
        sub: 'user:default/jane',
        ent: ['user:default/jane', 'group:default/team-a'],
      });
      mockGetRepoRoot.mockResolvedValue(undefined);
      const comp = {
        ...component('svc', [
          rel('ownedBy', 'group:default/team-a'),
          rel('partOf', 'system:default/payments'),
        ]),
        metadata: {
          name: 'svc',
          namespace: 'default',
          annotations: {
            'backstage.io/source-location':
              'url:https://github.com/acme/svc/tree/main/',
            'backstage.io/managed-by-location':
              'url:https://github.com/acme/svc/blob/main/catalog-info.yaml',
          },
        },
      };
      const dep = skill('base', 'group:default/elsewhere');
      let skillQuery: unknown;
      mockClient.getEntityByRef.mockResolvedValue(comp);
      mockClient.queryEntities.mockImplementation(async request => {
        skillQuery = request;
        return page([
          skill('mine', 'group:default/org-x', ['airesource:default/base']),
        ]);
      });
      mockClient.getEntitiesByRefs.mockImplementation(
        lookup({
          'group:default/team-a': group('team-a', ['group:default/org-x']),
          'group:default/org-x': group('org-x'),
          'airesource:default/base': dep,
        }),
      );

      const result = await resolveSelection({
        entity: 'svc',
        agents: ['claude-code'],
      });

      expect(result.context).toMatchObject({
        user: 'user:default/jane',
        componentRef: 'component:default/svc',
        owner: 'group:default/team-a',
        system: 'system:default/payments',
        groupRefs: ['group:default/team-a'],
        ancestorGroupRefs: ['group:default/org-x'],
      });
      expect(result.decisions.map(d => [d.name, d.status, d.via])).toEqual([
        ['base', 'selected', 'dependency'],
        ['mine', 'selected', 'scope'],
      ]);
      // The skill query includes the ancestor group, not just the user's own groups.
      expect(JSON.stringify(skillQuery)).toContain('group:default/org-x');
      // Only skills are requested; selectSkills does not reject other AiResources.
      expect(JSON.stringify(skillQuery)).toContain('"spec.type":"skill"');
      // Hosts are known from the config in the repository, or the current
      // directory outside one.
      expect(mockLoadHostKind).toHaveBeenCalledWith(process.cwd());
    })();

    await beforeEachHook1();
    await beforeEachHook3();
    // reads source locations with what is known about their hosts
    await (async () => {
      mockResolveAuth.mockResolvedValue({
        baseUrl: 'https://b.example.com',
        accessToken: 'tok',
      });
      mockFetchIdentity.mockResolvedValue({
        sub: 'user:default/jane',
        ent: ['group:default/team-a'],
      });
      mockGetRepoRoot.mockResolvedValue('/work/repo');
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

      mockLoadHostKind.mockResolvedValue({
        hostKind: () => undefined,
        note: 'the config could not be read',
      });
      const unknown = await resolveSelection({
        entity: 'svc',
        agents: ['codex'],
      });
      expect(mockLoadHostKind).toHaveBeenLastCalledWith('/work/repo');
      expect(unknown.decisions[0]).toMatchObject({
        status: 'skipped',
        reason: expect.stringMatching(/is not known.*config could not be read/),
      });

      mockLoadHostKind.mockResolvedValue({ hostKind: () => 'github' });
      const known = await resolveSelection({
        entity: 'svc',
        agents: ['codex'],
      });
      expect(known.decisions[0]).toMatchObject({
        status: 'selected',
        source: { repoUrl: 'https://git.acme.com/o/r', ghHost: 'git.acme.com' },
      });
    })();

    await beforeEachHook1();
    await beforeEachHook3();
    // skips the candidate query when there is no scope at all
    await (async () => {
      mockResolveAuth.mockResolvedValue({
        baseUrl: 'https://b.example.com',
        accessToken: 'tok',
      });
      mockFetchIdentity.mockResolvedValue({
        sub: 'user:default/jane',
        ent: [],
      });
      mockClient.getEntityByRef.mockResolvedValue(component('bare'));
      const result = await resolveSelection({
        entity: 'bare',
        agents: ['codex'],
      });
      expect(result.decisions).toEqual([]);
      expect(result.context.owner).toBeUndefined();
      expect(mockClient.queryEntities).not.toHaveBeenCalled();
    })();
  });
});
