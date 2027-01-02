/*
 * Copyright 2021 The Backstage Authors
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
  TestDatabases,
  mockCredentials,
  mockServices,
} from '@backstage/backend-test-utils';
import { metricsServiceMock } from '@backstage/backend-test-utils/alpha';
import { Entity, stringifyEntityRef } from '@backstage/catalog-model';
import { FilterPredicate } from '@backstage/filter-predicates';
import { createDeferred } from '@backstage/types';
import { Knex } from 'knex';
import { randomUUID as uuid } from 'node:crypto';
import {
  QueryEntitiesCursorRequest,
  QueryEntitiesInitialRequest,
} from '../catalog/types';
import { DefaultProcessingDatabase } from '../database/DefaultProcessingDatabase';
import { applyDatabaseMigrations } from '../database/migrations';
import { removeEntityByUid } from '../database/operations/refreshState/removeEntityByUid';
import { getDeferredStitchableEntities } from '../database/operations/stitcher/getDeferredStitchableEntities';
import { markForStitching } from '../database/operations/stitcher/markForStitching';
import { performStitching } from '../database/operations/stitcher/performStitching';
import { StaleProcessingError } from '../database/types';
import {
  DbFinalEntitiesRow,
  DbRefreshStateRow,
  DbSearchRow,
} from '../database/tables';
import { DefaultEntitiesCatalog } from './DefaultEntitiesCatalog';
import { AuthorizedEntitiesCatalog } from './AuthorizedEntitiesCatalog';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { queryEntitiesCountByKind } from '../database/metrics';
import { EntitiesRequest } from '../catalog/types';
import { buildEntitySearch } from '../database/operations/stitcher/buildEntitySearch';
import { entitiesResponseToObjects } from './response';
import { INDIRECT_IN_MIN_VALUES } from './request/longInLists';

jest.setTimeout(60_000);

const databases = TestDatabases.create();

describe.each(databases.eachSupportedId())(
  'DefaultEntitiesCatalog, %p',
  databaseId => {
    let knex: Knex;

    async function createDatabase() {
      knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
    }

    async function addCandidate(
      entity: Entity,
      parentId?: string,
      provider = 'test',
    ) {
      const id = uuid();
      const entityRef = stringifyEntityRef(entity);
      const entityJson = JSON.stringify(entity);

      const owner =
        parentId &&
        (await knex<DbRefreshStateRow>('refresh_state')
          .where('entity_id', parentId)
          .first('entity_ref', 'ancestor_chain'));
      await knex<DbRefreshStateRow>('refresh_state').insert({
        entity_id: id,
        entity_ref: entityRef,
        source_type: parentId ? 'entity' : 'provider',
        source_key: parentId ?? provider,
        ancestor_chain: owner
          ? JSON.stringify([
              owner.entity_ref,
              ...JSON.parse(owner.ancestor_chain ?? '[]'),
            ])
          : '[]',
        unprocessed_entity: entityJson,
        errors: '[]',
        next_update_at: '2031-01-01 23:00:00',
        last_discovery_at: '2021-04-01 13:37:00',
      });

      return id;
    }

    async function addEntity(entity: Entity, parentId?: string) {
      const id = await addCandidate(entity, parentId);
      await knex<DbFinalEntitiesRow>('final_entities').insert({
        entity_id: id,
        entity_ref: stringifyEntityRef(entity),
        final_entity: JSON.stringify(entity),
        hash: 'h',
      });

      const search = await buildEntitySearch(id, entity);
      await knex<DbSearchRow>('search').insert(search);

      return id;
    }

    async function addEntityToSearch(entity: Entity) {
      const id = entity.metadata.uid || uuid();
      const entityRef = stringifyEntityRef(entity);
      const entityJson = JSON.stringify(entity);

      await knex<DbRefreshStateRow>('refresh_state').insert({
        entity_id: id,
        entity_ref: entityRef,
        source_type: 'provider',
        source_key: 'test',
        unprocessed_entity: entityJson,
        errors: '[]',
        next_update_at: '2031-01-01 23:00:00',
        last_discovery_at: '2021-04-01 13:37:00',
      });

      await knex<DbFinalEntitiesRow>('final_entities').insert({
        entity_id: id,
        entity_ref: entityRef,
        final_entity: entityJson,
        hash: 'h',
      });

      for (const row of buildEntitySearch(id, entity)) {
        await knex<DbSearchRow>('search').insert({
          entity_id: id,
          key: row.key,
          value: row.value,
          original_value: row.original_value,
        });
      }
    }

    afterEach(() => {
      jest.resetAllMocks();
    });

    describe('entityAncestry', () => {
      it('should return the ancestry with one parent', async () => {
        await createDatabase();

        const grandparent: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'grandparent' },
          spec: {},
        };
        const parent: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'parent' },
          spec: {},
        };
        const root: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'root' },
          spec: {},
        };

        const grandparentId = await addEntity(grandparent);
        const parentId = await addEntity(parent, grandparentId);
        await addEntity(root, parentId);

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });
        const result = await catalog.entityAncestry('k:default/root');
        expect(result.rootEntityRef).toEqual('k:default/root');

        expect(result.items).toEqual(
          expect.arrayContaining([
            {
              entity: expect.objectContaining({ metadata: { name: 'root' } }),
              parentEntityRefs: ['k:default/parent'],
            },
            {
              entity: expect.objectContaining({ metadata: { name: 'parent' } }),
              parentEntityRefs: ['k:default/grandparent'],
            },
            {
              entity: expect.objectContaining({
                metadata: { name: 'grandparent' },
              }),
              parentEntityRefs: [],
            },
          ]),
        );
      });

      it('does not expose a withdrawn parent as current ancestry', async () => {
        await createDatabase();
        const parent = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'parent' },
        };
        const child = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'child' },
        };
        const parentId = await addEntity(parent);
        const uid = await addEntity(child, parentId);
        await knex('refresh_state')
          .where({ entity_id: uid })
          .update({ orphan: true });
        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });
        expect((await catalog.entityAncestry('k:default/child')).items).toEqual(
          [{ entity: child, parentEntityRefs: [] }],
        );
      });

      it('should throw error if the entity does not exist', async () => {
        await createDatabase();
        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });
        await expect(() =>
          catalog.entityAncestry('k:default/root'),
        ).rejects.toThrow('No such entity k:default/root');
      });

      it('stops when the published parent belongs to another candidate', async () => {
        await createDatabase();
        const parent = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'parent' },
        };
        const root = { apiVersion: 'a', kind: 'k', metadata: { name: 'root' } };
        const parentId = await addEntity(parent);
        const rootId = await addEntity(root);
        const winner = await addCandidate(root, parentId);
        const otherParent = await addCandidate(parent, undefined, 'other');
        await knex('final_entities')
          .where('entity_id', rootId)
          .update({ winner_candidate_id: winner });

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });
        expect((await catalog.entityAncestry('k:default/root')).items).toEqual([
          { entity: root, parentEntityRefs: ['k:default/parent'] },
          { entity: parent, parentEntityRefs: [] },
        ]);
        await knex('final_entities')
          .where('entity_id', parentId)
          .update({ winner_candidate_id: otherParent });
        const result = await catalog.entityAncestry('k:default/root');
        expect(result.items).toEqual([{ entity: root, parentEntityRefs: [] }]);
      });
    });

    describe('entities', () => {
      it('should return correct entity for simple filter', async () => {
        await createDatabase();
        const entity1: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'one' },
          spec: {},
        };
        const entity2: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'two' },
          spec: {
            test: 'test value',
          },
        };
        await addEntityToSearch(entity1);
        await addEntityToSearch(entity2);
        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        const res = await catalog.entities({
          filter: { 'spec.test': { $exists: true } },
          credentials: mockCredentials.none(),
        });
        const entities = entitiesResponseToObjects(res.entities);

        expect(entities.length).toBe(1);
        expect(entities[0]).toEqual(entity2);
      });

      it('should return correct entity for negation filter', async () => {
        await createDatabase();
        const entity1: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'one' },
          spec: {},
        };
        const entity2: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'two' },
          spec: {
            test: 'test value',
          },
        };
        await addEntityToSearch(entity1);
        await addEntityToSearch(entity2);
        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        const testFilter = {
          $not: {
            'spec.test': { $exists: true },
          },
        };
        const res = await catalog.entities({
          filter: testFilter,
          credentials: mockCredentials.none(),
        });
        const entities = entitiesResponseToObjects(res.entities);

        expect(entities.length).toBe(1);
        expect(entities[0]).toEqual(entity1);
      });

      it('should return correct entities for nested filter', async () => {
        await createDatabase();
        const entity1: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'one', org: 'a', desc: 'description' },
          spec: {},
        };
        const entity2: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'two', org: 'b', desc: 'description' },
          spec: {},
        };
        const entity3: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'three', org: 'b', color: 'red' },
          spec: {},
        };
        const entity4: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'four', org: 'b', color: 'blue' },
          spec: {},
        };
        await addEntityToSearch(entity1);
        await addEntityToSearch(entity2);
        await addEntityToSearch(entity3);
        await addEntityToSearch(entity4);
        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        const res = await catalog.entities({
          filter: {
            $all: [
              { 'metadata.org': 'b' },
              {
                $any: [
                  { 'metadata.desc': { $exists: true } },
                  { 'metadata.color': 'blue' },
                  { $not: { 'metadata.color': 'red' } },
                ],
              },
            ],
          },
          credentials: mockCredentials.none(),
        });
        const entities = entitiesResponseToObjects(res.entities);

        expect(entities.length).toBe(2);
        expect(entities).toContainEqual(entity2);
        expect(entities).toContainEqual(entity4);
      });

      it('should return correct entities for complex negation filter', async () => {
        await createDatabase();
        const entity1: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'one', org: 'a', desc: 'description' },
          spec: {},
        };
        const entity2: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'two', org: 'b', desc: 'description' },
          spec: {},
        };
        await addEntityToSearch(entity1);
        await addEntityToSearch(entity2);
        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        const res = await catalog.entities({
          filter: {
            $not: {
              $all: [
                { 'metadata.org': 'b' },
                { 'metadata.desc': { $exists: true } },
              ],
            },
          },

          credentials: mockCredentials.none(),
        });
        const entities = entitiesResponseToObjects(res.entities);

        expect(entities.length).toBe(1);
        expect(entities).toContainEqual(entity1);
      });

      it('should return no matches for an empty values array', async () => {
        // NOTE: An empty values array is not a sensible input in a realistic scenario.
        await createDatabase();
        const entity1: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'one' },
          spec: {},
        };
        const entity2: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'two' },
          spec: {},
        };
        await addEntityToSearch(entity1);
        await addEntityToSearch(entity2);
        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        const res = await catalog.entities({
          filter: { kind: { $in: [] } },
          credentials: mockCredentials.none(),
        });
        const entities = entitiesResponseToObjects(res.entities);

        expect(entities.length).toBe(0);
      });

      it('handles inversion both for existing and missing keys', async () => {
        await createDatabase();

        const entity1: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n1' },
          spec: { a: 'foo' },
        };
        const entity2: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n2' },
          spec: { a: 'bar', b: 'lonely' },
        };
        const entity3: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n3' },
          spec: { a: 'baz', b: 'only' },
        };
        await addEntityToSearch(entity1);
        await addEntityToSearch(entity2);
        await addEntityToSearch(entity3);

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        function f(
          request: Omit<EntitiesRequest, 'credentials'>,
        ): Promise<string[]> {
          return catalog
            .entities({ ...request, credentials: mockCredentials.none() })
            .then(response =>
              entitiesResponseToObjects(response.entities)
                .map(e => e!.metadata.name)
                .toSorted(),
            );
        }

        await expect(
          f({
            filter: { 'spec.b': 'lonely' },
          }),
        ).resolves.toEqual(['n2']);

        await expect(
          f({
            filter: { $not: { 'spec.b': 'lonely' } },
          }),
        ).resolves.toEqual(['n1', 'n3']);
      });

      it('can order and combine with filtering', async () => {
        await createDatabase();

        const entity1: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n1' },
          spec: { a: 'foo' },
        };
        const entity2: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n2' },
          spec: { a: 'bar' },
        };
        const entity3: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n3' },
          spec: { a: 'bar', b: 'lonely' },
        };
        const entity4: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n4' },
          spec: { a: 'baz', b: 'only' },
        };
        await addEntityToSearch(entity1);
        await addEntityToSearch(entity2);
        await addEntityToSearch(entity3);
        await addEntityToSearch(entity4);

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        function f(
          request: Omit<EntitiesRequest, 'credentials'>,
        ): Promise<string[]> {
          return catalog
            .entities({ ...request, credentials: mockCredentials.none() })
            .then(response =>
              entitiesResponseToObjects(response.entities).map(
                e => e!.metadata.name,
              ),
            );
        }

        await expect(
          f({ order: [{ field: 'metadata.name', order: 'asc' }] }),
        ).resolves.toEqual(['n1', 'n2', 'n3', 'n4']);

        await expect(
          f({ order: [{ field: 'metadata.name', order: 'desc' }] }),
        ).resolves.toEqual(['n4', 'n3', 'n2', 'n1']);

        await expect(
          f({
            order: [
              { field: 'spec.a', order: 'asc' },
              { field: 'metadata.name', order: 'desc' },
            ],
          }),
        ).resolves.toEqual(['n3', 'n2', 'n4', 'n1']);

        await expect(
          f({
            filter: { $not: { 'spec.b': 'lonely' } },
            order: [
              { field: 'spec.a', order: 'asc' },
              { field: 'metadata.name', order: 'desc' },
            ],
          }),
        ).resolves.toEqual(['n2', 'n4', 'n1']);

        // only n3 and n4 has spec.b, nulls (no match) always goes last no matter the order
        await expect(
          f({
            order: [
              { field: 'spec.b', order: 'asc' },
              { field: 'metadata.name', order: 'asc' },
            ],
          }),
        ).resolves.toEqual(['n3', 'n4', 'n1', 'n2']);

        // only n3 and n4 has spec.b, nulls (no match) always goes last no matter the order
        await expect(
          f({
            order: [
              { field: 'spec.b', order: 'desc' },
              { field: 'metadata.name', order: 'asc' },
            ],
          }),
        ).resolves.toEqual(['n4', 'n3', 'n1', 'n2']);
      });

      it('paginates correctly through single-field ordering', async () => {
        await createDatabase();

        // All four entities have metadata.name — fast path uses Phase 1 only
        for (const name of ['n1', 'n2', 'n3', 'n4']) {
          await addEntityToSearch({
            apiVersion: 'a',
            kind: 'k',
            metadata: { name },
          });
        }

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        async function page(limit: number, offset?: number): Promise<string[]> {
          const r = await catalog.entities({
            order: [{ field: 'metadata.name', order: 'asc' }],
            pagination: { limit, offset },
            credentials: mockCredentials.none(),
          });
          return entitiesResponseToObjects(r.entities).map(
            e => e!.metadata.name,
          );
        }

        async function hasNext(
          limit: number,
          offset?: number,
        ): Promise<boolean> {
          const r = await catalog.entities({
            order: [{ field: 'metadata.name', order: 'asc' }],
            pagination: { limit, offset },
            credentials: mockCredentials.none(),
          });
          return r.pageInfo.hasNextPage;
        }

        await expect(page(2)).resolves.toEqual(['n1', 'n2']);
        expect(await hasNext(2)).toBe(true);

        await expect(page(2, 2)).resolves.toEqual(['n3', 'n4']);
        expect(await hasNext(2, 2)).toBe(false);

        await expect(page(2, 1)).resolves.toEqual(['n2', 'n3']);
        expect(await hasNext(2, 1)).toBe(true);

        await expect(page(100)).resolves.toEqual(['n1', 'n2', 'n3', 'n4']);
      });

      it('paginates across the Phase 1 / Phase 2 boundary', async () => {
        await createDatabase();

        // n1 and n2 have spec.b (Phase 1); n3 and n4 do not (Phase 2).
        // Explicit UIDs pin Phase 2 ordering (entity_id ASC) to a known sequence.
        await addEntityToSearch({
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n1' },
          spec: { b: 'alpha' },
        });
        await addEntityToSearch({
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n2' },
          spec: { b: 'beta' },
        });
        await addEntityToSearch({
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n3', uid: 'aaaa-n3' },
        });
        await addEntityToSearch({
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n4', uid: 'bbbb-n4' },
        });

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        async function page(
          limit: number,
          offset?: number,
          order: 'asc' | 'desc' = 'asc',
        ): Promise<string[]> {
          const r = await catalog.entities({
            order: [{ field: 'spec.b', order }],
            pagination: { limit, offset },
            credentials: mockCredentials.none(),
          });
          return entitiesResponseToObjects(r.entities).map(
            e => e!.metadata.name,
          );
        }

        // Page that straddles the Phase 1 / Phase 2 boundary
        await expect(page(3)).resolves.toEqual(['n1', 'n2', 'n3']);
        await expect(page(3, 1)).resolves.toEqual(['n2', 'n3', 'n4']);

        // Phase 2 entities (no spec.b) are always ordered ASC by entity_id
        // regardless of the primary sort direction
        await expect(page(4, 0, 'asc')).resolves.toEqual([
          'n1',
          'n2',
          'n3',
          'n4',
        ]);
        await expect(page(4, 0, 'desc')).resolves.toEqual([
          'n2',
          'n1',
          'n3',
          'n4',
        ]);
      });

      it('treats a null sort-field value the same as a missing sort field', async () => {
        await createDatabase();

        // n1 has spec.b with a real value (Phase 1)
        // n2 has spec.b explicitly set to null — buildEntitySearch stores value=NULL
        // n3 has no spec.b at all
        // n2 and n3 must both end up in the NULLS-LAST bucket (Phase 2),
        // ordered by entity_id, regardless of primary sort direction.
        await addEntityToSearch({
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n1' },
          spec: { b: 'alpha' },
        });
        await addEntityToSearch({
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n2', uid: 'aaaa-n2' },
          spec: { b: null },
        });
        await addEntityToSearch({
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n3', uid: 'bbbb-n3' },
        });

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        async function page(order: 'asc' | 'desc'): Promise<string[]> {
          const r = await catalog.entities({
            order: [{ field: 'spec.b', order }],
            credentials: mockCredentials.none(),
          });
          return entitiesResponseToObjects(r.entities).map(
            e => e!.metadata.name,
          );
        }

        // n2 (null value) and n3 (missing key) must sort together after n1,
        // ordered by entity_id ASC, regardless of primary direction
        await expect(page('asc')).resolves.toEqual(['n1', 'n2', 'n3']);
        await expect(page('desc')).resolves.toEqual(['n1', 'n2', 'n3']);
      });
    });

    describe('entitiesBatch', () => {
      it('queries for entities by ref, including duplicates, and gracefully returns null for missing entities', async () => {
        await createDatabase();

        await addEntity({
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'one' },
          spec: {},
          relations: [],
        });
        await addEntity({
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'two' },
          spec: {},
          relations: [],
        });

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        const res = await catalog.entitiesBatch({
          entityRefs: [
            'k:default/two',
            'k:default/one',
            'k:default/two',
            'not-even-a-ref',
            'k:default/does-not-exist',
            'k:default/two',
          ],
          credentials: mockCredentials.none(),
        });
        const items = entitiesResponseToObjects(res.items);

        expect(items.map(e => e && stringifyEntityRef(e))).toEqual([
          'k:default/two',
          'k:default/one',
          'k:default/two',
          null,
          null,
          'k:default/two',
        ]);
      });

      it('matches entity refs case insensitively, preserving order and returning null for missing or malformed refs', async () => {
        await createDatabase();

        await addEntity({
          apiVersion: 'a',
          kind: 'Component',
          metadata: { name: 'My-Service' },
          spec: {},
          relations: [],
        });
        await addEntity({
          apiVersion: 'a',
          kind: 'Component',
          metadata: { name: 'other' },
          spec: {},
          relations: [],
        });

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        const res = await catalog.entitiesBatch({
          entityRefs: [
            'component:default/My-Service',
            'not a ref',
            'component:default/my-service',
            'component:default/does-not-exist',
            'COMPONENT:DEFAULT/MY-SERVICE',
            'Component:Default/Other',
            'component:default/My-Service',
            'component:My-Service',
          ],
          credentials: mockCredentials.none(),
        });
        const items = entitiesResponseToObjects(res.items);

        expect(items).toHaveLength(8);
        expect(items.map(e => e && stringifyEntityRef(e))).toEqual([
          'component:default/my-service',
          null,
          'component:default/my-service',
          null,
          'component:default/my-service',
          'component:default/other',
          'component:default/my-service',
          null,
        ]);
        expect(items[0]?.metadata.name).toBe('My-Service');
        expect(items[4]).toEqual(items[0]);
      });

      it('handles more than 200 refs without chunking on PostgreSQL', async () => {
        await createDatabase();

        const names = Array.from({ length: 250 }, (_, i) => `item-${i}`);
        for (const name of names) {
          await addEntity({
            apiVersion: 'a',
            kind: 'k',
            metadata: { name },
            spec: {},
            relations: [],
          });
        }

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        const refs = names.map(n => `k:default/${n}`);
        const res = await catalog.entitiesBatch({
          entityRefs: [...refs, 'k:default/does-not-exist'],
          credentials: mockCredentials.none(),
        });
        const items = entitiesResponseToObjects(res.items);

        expect(items.filter(Boolean)).toHaveLength(250);
        expect(items[items.length - 1]).toBeNull();
      });

      it('queries for entities by ref, including filtering', async () => {
        await createDatabase();

        await addEntity({
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'one' },
          spec: {},
          relations: [],
        });
        await addEntity({
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'two' },
          spec: { owner: 'me' },
          relations: [],
        });

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        const res = await catalog.entitiesBatch({
          entityRefs: ['k:default/two', 'k:default/one'],
          filter: { 'spec.owner': 'me' },
          credentials: mockCredentials.none(),
        });
        const items = entitiesResponseToObjects(res.items);

        expect(items.map(e => e && stringifyEntityRef(e))).toEqual([
          'k:default/two',
          null,
        ]);
      });
    });

    describe('queryEntities', () => {
      it.each(['asc', 'desc'] as const)(
        'should page through tied sort values with a range condition on the cursor, %s',
        async order => {
          await createDatabase();

          // Titles tie in pairs, so pages split ties and the entity ID
          // tie-breaker decides the order within them.
          const entities = [
            ['a', 'x', '00000000-0000-0000-0000-000000000004'],
            ['b', 'x', '00000000-0000-0000-0000-000000000002'],
            ['c', 'y', '00000000-0000-0000-0000-000000000003'],
            ['d', 'y', '00000000-0000-0000-0000-000000000001'],
            ['e', 'z', '00000000-0000-0000-0000-000000000005'],
          ].map(([name, title, uid]) => entityFrom(name, { title, uid }));
          await Promise.all(entities.map(e => addEntityToSearch(e)));

          const catalog = new DefaultEntitiesCatalog({
            database: knex,
            logger: mockServices.logger.mock(),
          });

          const sorted = [...entities].sort((x, y) => {
            const byTitle = x.metadata.title!.localeCompare(y.metadata.title!);
            const cmp =
              byTitle || x.metadata.uid!.localeCompare(y.metadata.uid!);
            return order === 'asc' ? cmp : -cmp;
          });
          const expected = sorted.map(e => e.metadata.name);

          const queries: string[] = [];
          const onQuery = (q: { sql: string }) => queries.push(q.sql);
          knex.on('query', onQuery);

          const names = (r: { items: unknown }) =>
            entitiesResponseToObjects(r.items as any).map(
              e => e!.metadata.name,
            );

          // Forward
          const forward: string[] = [];
          let response = await catalog.queryEntities({
            filter: { 'spec.should_include_this': { $exists: true } },
            orderFields: [{ field: 'metadata.title', order }],
            limit: 2,
            credentials: mockCredentials.none(),
          });
          forward.push(...names(response));
          const pages = [response];
          while (response.pageInfo.nextCursor) {
            response = await catalog.queryEntities({
              cursor: response.pageInfo.nextCursor,
              limit: 2,
              credentials: mockCredentials.none(),
            });
            forward.push(...names(response));
            pages.push(response);
          }
          expect(forward).toEqual(expected);

          // Backward, from the last page
          const backward: string[] = [];
          response = pages[pages.length - 1];
          while (response.pageInfo.prevCursor) {
            response = await catalog.queryEntities({
              cursor: response.pageInfo.prevCursor,
              limit: 2,
              credentials: mockCredentials.none(),
            });
            backward.unshift(...names(response));
          }
          expect([...backward, ...names(pages[pages.length - 1])]).toEqual(
            expected,
          );

          knex.removeListener('query', onQuery);

          // Every page after the first bounds the sort value on its own, so
          // that the ordered scan can start at the cursor.
          const pageQueries = queries.filter(
            q =>
              /with [`"]filtered[`"]/i.test(q) &&
              /[`"]filtered[`"]\.[`"]entity_id[`"] [<>]/.test(q),
          );
          expect(pageQueries.length).toBeGreaterThan(0);
          for (const q of pageQueries) {
            expect(q).toMatch(/[`"]filtered[`"]\.[`"]value[`"] [<>]= /);
          }
        },
      );

      it('should count exactly the entities that sorted pages can reach', async () => {
        await createDatabase();

        // A name too long to index has a null search value, so that entity
        // is not on pages sorted by name
        const longName = 'x'.repeat(201);
        const entities: Entity[] = ['a', 'b', 'c', 'd', longName].map(name => ({
          apiVersion: 'a',
          kind: 'k',
          metadata: { name },
          spec: name === 'd' || name === longName ? {} : { owner: `o-${name}` },
        }));
        await Promise.all(entities.map(e => addEntityToSearch(e)));

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        const sqls: string[] = [];
        const onQuery = (q: { sql: string }) => sqls.push(q.sql);
        const countSql = () => {
          const result = sqls.filter(sql => sql.includes('count(*)'));
          sqls.length = 0;
          expect(result).toHaveLength(1);
          return result[0];
        };

        knex.on('query', onQuery);
        try {
          // Every entity has one name row, so the count only checks for a
          // null one, and leaves out the entity whose name is too long
          const byName = await catalog.queryEntities({
            filter: { kind: 'k' },
            orderFields: [{ field: 'metadata.name', order: 'asc' }],
            limit: 2,
            credentials: mockCredentials.none(),
          });
          expect(byName.totalItems).toBe(4);
          const byNameCount = countSql();
          expect(byNameCount).not.toMatch(
            /["`]search["`]\.["`]value["`] is not null/,
          );
          expect(byNameCount).toMatch(/not exists/i);
          const names: string[] = [];
          let page = byName;
          for (;;) {
            names.push(
              ...entitiesResponseToObjects(page.items).map(
                e => e!.metadata.name,
              ),
            );
            if (!page.pageInfo.nextCursor) {
              break;
            }
            page = await catalog.queryEntities({
              cursor: page.pageInfo.nextCursor,
              limit: 2,
              credentials: mockCredentials.none(),
            });
          }
          expect(names).toEqual(['a', 'b', 'c', 'd']);
          sqls.length = 0;

          // Not every entity has an owner, so the count still checks for it
          // and matches the entities that the pages can reach
          const byOwner = await catalog.queryEntities({
            filter: { kind: 'k' },
            orderFields: [{ field: 'spec.owner', order: 'asc' }],
            limit: 2,
            credentials: mockCredentials.none(),
          });
          expect(byOwner.totalItems).toBe(3);
          expect(countSql()).toMatch(
            /["`]search["`]\.["`]value["`] is not null/,
          );
          const owners: string[] = [];
          let response = byOwner;
          for (;;) {
            owners.push(
              ...entitiesResponseToObjects(response.items).map(
                e => e!.metadata.name,
              ),
            );
            if (!response.pageInfo.nextCursor) {
              break;
            }
            response = await catalog.queryEntities({
              cursor: response.pageInfo.nextCursor,
              limit: 2,
              credentials: mockCredentials.none(),
            });
          }
          expect(owners).toEqual(['a', 'b', 'c']);
        } finally {
          knex.removeListener('query', onQuery);
        }
      });

      it('should return paginated entities and scroll the items accordingly', async () => {
        await createDatabase();

        const names = ['B', 'F', 'A', 'G', 'D', 'C', 'E'];
        const entities: Entity[] = names.map(name => entityFrom(name));

        const notFoundEntities: Entity[] = [
          {
            apiVersion: 'a',
            kind: 'k',
            metadata: { name: 'something' },
            spec: {},
          },
          {
            apiVersion: 'a',
            kind: 'k',
            metadata: { name: 'something else' },
            spec: {},
          },
        ];

        await Promise.all(
          entities.concat(notFoundEntities).map(e => addEntityToSearch(e)),
        );

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        const filter = {
          'spec.should_include_this': { $exists: true },
        };

        const limit = 2;

        // initial request
        const request1: QueryEntitiesInitialRequest = {
          filter,
          limit,
          orderFields: [{ field: 'metadata.name', order: 'asc' }],
          credentials: mockCredentials.none(),
        };
        const response1 = await catalog.queryEntities(request1);
        expect(entitiesResponseToObjects(response1.items)).toEqual([
          entityFrom('A'),
          entityFrom('B'),
        ]);
        expect(response1.pageInfo.nextCursor).toBeDefined();
        expect(response1.pageInfo.prevCursor).toBeUndefined();
        expect(response1.totalItems).toBe(names.length);

        // second request (forward)
        const request2: QueryEntitiesCursorRequest = {
          cursor: response1.pageInfo.nextCursor!,
          limit,
          credentials: mockCredentials.none(),
        };
        const response2 = await catalog.queryEntities(request2);
        expect(entitiesResponseToObjects(response2.items)).toEqual([
          entityFrom('C'),
          entityFrom('D'),
        ]);
        expect(response2.pageInfo.nextCursor).toBeDefined();
        expect(response2.pageInfo.prevCursor).toBeDefined();
        expect(response2.totalItems).toBe(names.length);

        // third request (forward)
        const request3: QueryEntitiesCursorRequest = {
          cursor: response2.pageInfo.nextCursor!,
          limit,
          credentials: mockCredentials.none(),
        };
        const response3 = await catalog.queryEntities(request3);
        expect(entitiesResponseToObjects(response3.items)).toEqual([
          entityFrom('E'),
          entityFrom('F'),
        ]);
        expect(response3.pageInfo.nextCursor).toBeDefined();
        expect(response3.pageInfo.prevCursor).toBeDefined();
        expect(response3.totalItems).toBe(names.length);

        // fourth request (backwards)
        const request4: QueryEntitiesCursorRequest = {
          cursor: response3.pageInfo.prevCursor!,
          limit,
          credentials: mockCredentials.none(),
        };
        const response4 = await catalog.queryEntities(request4);
        expect(entitiesResponseToObjects(response4.items)).toEqual([
          entityFrom('C'),
          entityFrom('D'),
        ]);
        expect(response4.pageInfo.nextCursor).toBeDefined();
        expect(response4.pageInfo.prevCursor).toBeDefined();
        expect(response4.totalItems).toBe(names.length);

        // fifth request (backwards)
        const request5: QueryEntitiesCursorRequest = {
          cursor: response4.pageInfo.prevCursor!,
          limit,
          credentials: mockCredentials.none(),
        };
        const response5 = await catalog.queryEntities(request5);
        expect(entitiesResponseToObjects(response5.items)).toEqual([
          entityFrom('A'),
          entityFrom('B'),
        ]);
        expect(response5.pageInfo.nextCursor).toBeDefined();
        expect(response5.pageInfo.prevCursor).toBeUndefined();
        expect(response5.totalItems).toBe(names.length);

        // sixth request (forward)
        const request6: QueryEntitiesCursorRequest = {
          cursor: response5.pageInfo.nextCursor!,
          limit,
          credentials: mockCredentials.none(),
        };
        const response6 = await catalog.queryEntities(request6);
        expect(entitiesResponseToObjects(response6.items)).toEqual([
          entityFrom('C'),
          entityFrom('D'),
        ]);
        expect(response6.pageInfo.nextCursor).toBeDefined();
        expect(response6.pageInfo.prevCursor).toBeDefined();
        expect(response6.totalItems).toBe(names.length);

        // seventh request (forward)
        const request7: QueryEntitiesCursorRequest = {
          cursor: response6.pageInfo.nextCursor!,
          limit,
          credentials: mockCredentials.none(),
        };
        const response7 = await catalog.queryEntities(request7);
        expect(entitiesResponseToObjects(response7.items)).toEqual([
          entityFrom('E'),
          entityFrom('F'),
        ]);
        expect(response7.pageInfo.nextCursor).toBeDefined();
        expect(response7.pageInfo.prevCursor).toBeDefined();
        expect(response7.totalItems).toBe(names.length);

        // seventh.2 request (forward with a different limit)
        const request7bis: QueryEntitiesCursorRequest = {
          cursor: response6.pageInfo.nextCursor!,
          limit: limit + 1,
          credentials: mockCredentials.none(),
        };
        const response7bis = await catalog.queryEntities(request7bis);
        expect(entitiesResponseToObjects(response7bis.items)).toEqual([
          entityFrom('E'),
          entityFrom('F'),
          entityFrom('G'),
        ]);
        expect(response7bis.pageInfo.nextCursor).toBeUndefined();
        expect(response7bis.pageInfo.prevCursor).toBeDefined();
        expect(response7bis.totalItems).toBe(names.length);

        // last request (forward)
        const request8: QueryEntitiesCursorRequest = {
          cursor: response7.pageInfo.nextCursor!,
          limit,
          credentials: mockCredentials.none(),
        };
        const response8 = await catalog.queryEntities(request8);
        expect(entitiesResponseToObjects(response8.items)).toEqual([
          entityFrom('G'),
        ]);
        expect(response8.pageInfo.nextCursor).toBeUndefined();
        expect(response8.pageInfo.prevCursor).toBeDefined();
        expect(response8.totalItems).toBe(names.length);
      });

      it('should return paginated entities ordered in descending order and scroll the items accordingly', async () => {
        await createDatabase();

        const names = ['B', 'F', 'A', 'G', 'D', 'C', 'E'];
        const entities: Entity[] = names.map(name => entityFrom(name));

        const notFoundEntities: Entity[] = [
          {
            apiVersion: 'a',
            kind: 'k',
            metadata: { name: 'something' },
            spec: {},
          },
          {
            apiVersion: 'a',
            kind: 'k',
            metadata: { name: 'something else' },
            spec: {},
          },
        ];

        await Promise.all(
          entities.concat(notFoundEntities).map(e => addEntityToSearch(e)),
        );

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        const filter = {
          'spec.should_include_this': { $exists: true },
        };

        const limit = 2;

        // initial request
        const request1: QueryEntitiesInitialRequest = {
          filter,
          limit,
          orderFields: [{ field: 'metadata.name', order: 'desc' }],
          credentials: mockCredentials.none(),
        };
        const response1 = await catalog.queryEntities(request1);
        expect(entitiesResponseToObjects(response1.items)).toEqual([
          entityFrom('G'),
          entityFrom('F'),
        ]);
        expect(response1.pageInfo.nextCursor).toBeDefined();
        expect(response1.pageInfo.prevCursor).toBeUndefined();
        expect(response1.totalItems).toBe(names.length);

        // second request (forward)
        const request2: QueryEntitiesCursorRequest = {
          cursor: response1.pageInfo.nextCursor!,
          limit,
          credentials: mockCredentials.none(),
        };
        const response2 = await catalog.queryEntities(request2);
        expect(entitiesResponseToObjects(response2.items)).toEqual([
          entityFrom('E'),
          entityFrom('D'),
        ]);
        expect(response2.pageInfo.nextCursor).toBeDefined();
        expect(response2.pageInfo.prevCursor).toBeDefined();
        expect(response2.totalItems).toBe(names.length);

        // third request (forward)
        const request3: QueryEntitiesCursorRequest = {
          cursor: response2.pageInfo.nextCursor!,
          limit,
          credentials: mockCredentials.none(),
        };
        const response3 = await catalog.queryEntities(request3);
        expect(entitiesResponseToObjects(response3.items)).toEqual([
          entityFrom('C'),
          entityFrom('B'),
        ]);
        expect(response3.pageInfo.nextCursor).toBeDefined();
        expect(response3.pageInfo.prevCursor).toBeDefined();
        expect(response3.totalItems).toBe(names.length);

        // fourth request (backwards)
        const request4: QueryEntitiesCursorRequest = {
          cursor: response3.pageInfo.prevCursor!,
          limit,
          credentials: mockCredentials.none(),
        };
        const response4 = await catalog.queryEntities(request4);

        expect(entitiesResponseToObjects(response4.items)).toEqual([
          entityFrom('E'),
          entityFrom('D'),
        ]);
        expect(response4.pageInfo.nextCursor).toBeDefined();
        expect(response4.pageInfo.prevCursor).toBeDefined();
        expect(response4.totalItems).toBe(names.length);

        // fifth request (backwards)
        const request5: QueryEntitiesCursorRequest = {
          cursor: response4.pageInfo.prevCursor!,
          limit,
          credentials: mockCredentials.none(),
        };
        const response5 = await catalog.queryEntities(request5);
        expect(entitiesResponseToObjects(response5.items)).toEqual([
          entityFrom('G'),
          entityFrom('F'),
        ]);
        expect(response5.pageInfo.nextCursor).toBeDefined();
        expect(response5.pageInfo.prevCursor).toBeUndefined();
        expect(response5.totalItems).toBe(names.length);

        // sixth request (forward)
        const request6: QueryEntitiesCursorRequest = {
          cursor: response5.pageInfo.nextCursor!,
          limit,
          credentials: mockCredentials.none(),
        };
        const response6 = await catalog.queryEntities(request6);
        expect(entitiesResponseToObjects(response6.items)).toEqual([
          entityFrom('E'),
          entityFrom('D'),
        ]);
        expect(response6.pageInfo.nextCursor).toBeDefined();
        expect(response6.pageInfo.prevCursor).toBeDefined();
        expect(response6.totalItems).toBe(names.length);

        // seventh request (forward)
        const request7: QueryEntitiesCursorRequest = {
          cursor: response6.pageInfo.nextCursor!,
          limit,
          credentials: mockCredentials.none(),
        };
        const response7 = await catalog.queryEntities(request7);
        expect(entitiesResponseToObjects(response7.items)).toEqual([
          entityFrom('C'),
          entityFrom('B'),
        ]);
        expect(response7.pageInfo.nextCursor).toBeDefined();
        expect(response7.pageInfo.prevCursor).toBeDefined();
        expect(response7.totalItems).toBe(names.length);

        // seventh.2 request (forward with a different limit)
        const request7bis: QueryEntitiesCursorRequest = {
          cursor: response6.pageInfo.nextCursor!,
          limit: limit + 1,
          credentials: mockCredentials.none(),
        };
        const response7bis = await catalog.queryEntities(request7bis);
        expect(entitiesResponseToObjects(response7bis.items)).toEqual([
          entityFrom('C'),
          entityFrom('B'),
          entityFrom('A'),
        ]);
        expect(response7bis.pageInfo.nextCursor).toBeUndefined();
        expect(response7bis.pageInfo.prevCursor).toBeDefined();
        expect(response7bis.totalItems).toBe(names.length);

        // last request (forward)
        const request8: QueryEntitiesCursorRequest = {
          cursor: response7.pageInfo.nextCursor!,
          limit,
          credentials: mockCredentials.none(),
        };
        const response8 = await catalog.queryEntities(request8);
        expect(entitiesResponseToObjects(response8.items)).toEqual([
          entityFrom('A'),
        ]);
        expect(response8.pageInfo.nextCursor).toBeUndefined();
        expect(response8.pageInfo.prevCursor).toBeDefined();
        expect(response8.totalItems).toBe(names.length);
      });

      it('should filter the results when query is provided', async () => {
        await createDatabase();

        const names = ['lion', 'cat', 'atcatss', 'dog', 'dogcat', 'aa', 's'];
        const entities: Entity[] = names.map(name => entityFrom(name));

        const notFoundEntities: Entity[] = [
          {
            apiVersion: 'a',
            kind: 'k',
            metadata: { name: 'something' },
            spec: {},
          },
          {
            apiVersion: 'a',
            kind: 'k',
            metadata: { name: 'something else' },
            spec: {},
          },
        ];

        await Promise.all(
          entities.concat(notFoundEntities).map(e => addEntityToSearch(e)),
        );

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        const filter = {
          'spec.should_include_this': { $exists: true },
        };

        const request: QueryEntitiesInitialRequest = {
          filter,
          limit: 100,
          orderFields: [{ field: 'metadata.name', order: 'asc' }],
          fullTextFilter: { term: 'cAt ' },
          credentials: mockCredentials.none(),
        };
        const response = await catalog.queryEntities(request);
        expect(entitiesResponseToObjects(response.items)).toEqual([
          entityFrom('atcatss'),
          entityFrom('cat'),
          entityFrom('dogcat'),
        ]);
        expect(response.pageInfo.nextCursor).toBeUndefined();
        expect(response.pageInfo.prevCursor).toBeUndefined();
        expect(response.totalItems).toBe(3);
      });

      it('should filter the results when query is provided with fullTextFilter for camelCase fields', async () => {
        await createDatabase();

        const entities: Entity[] = [
          {
            apiVersion: 'a',
            kind: 'k',
            metadata: {
              name: 'camelCase',
            },
            spec: {
              shouldSearchCamelCase: 'searched',
            },
          },
        ];

        const notFoundEntities: Entity[] = [
          {
            apiVersion: 'a',
            kind: 'k',
            metadata: { name: 'something' },
            spec: {},
          },
        ];

        await Promise.all(
          entities.concat(notFoundEntities).map(e => addEntityToSearch(e)),
        );

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        const request: QueryEntitiesInitialRequest = {
          limit: 100,
          orderFields: [{ field: 'metadata.name', order: 'asc' }],
          fullTextFilter: {
            term: 'sear',
            fields: ['spec.shouldSearchCamelCase'],
          },
          credentials: mockCredentials.none(),
        };
        const response = await catalog.queryEntities(request);
        expect(entitiesResponseToObjects(response.items)).toEqual(entities);
        expect(response.pageInfo.nextCursor).toBeUndefined();
        expect(response.pageInfo.prevCursor).toBeUndefined();
        expect(response.totalItems).toBe(1);
      });

      it('matches literal search terms before paginating and counting', async () => {
        await createDatabase();
        const match = entityFrom('payments_api', {
          title: 'reports\\100%.csv',
        });
        await addEntityToSearch(
          entityFrom('payments-api', { title: 'reports/1000.csv' }),
        );
        await addEntityToSearch(match);
        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        for (const fullTextFilter of [
          { term: 'PAYMENTS_' },
          { term: '100%', fields: ['metadata.name', 'metadata.title'] },
          { term: 'reports\\', fields: ['metadata.title'] },
        ]) {
          const response = await catalog.queryEntities({
            credentials: mockCredentials.none(),
            orderFields: [{ field: 'metadata.name', order: 'asc' }],
            fullTextFilter,
            limit: 1,
          });

          expect(entitiesResponseToObjects(response.items)).toEqual([match]);
          expect(response.totalItems).toBe(1);
          expect(response.pageInfo.nextCursor).toBeUndefined();
        }
      });

      it('should filter the text results when sortOrder is not provided', async () => {
        await createDatabase();

        const names = ['lion', 'cat', 'atcatss', 'dog', 'dogcat', 'aa', 's'];
        const entities: Entity[] = names.map((name, index) =>
          // Need a stable search since default filtering is by uid, and those get generated on the fly
          //  during the test case.
          entityFrom(`${index}`, { uid: `id${index}`, title: name }),
        );

        const notFoundEntities: Entity[] = [
          {
            apiVersion: 'a',
            kind: 'k',
            metadata: { name: 'something' },
            spec: {},
          },
          {
            apiVersion: 'a',
            kind: 'k',
            metadata: { name: 'something else' },
            spec: {},
          },
        ];

        await Promise.all(
          entities.concat(notFoundEntities).map(e => addEntityToSearch(e)),
        );

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        const filter = {
          'spec.should_include_this': { $exists: true },
        };

        const request: QueryEntitiesInitialRequest = {
          filter,
          limit: 100,
          fullTextFilter: { term: 'cAt ', fields: ['metadata.title'] },
          credentials: mockCredentials.none(),
        };
        const response = await catalog.queryEntities(request);
        expect(entitiesResponseToObjects(response.items)).toEqual([
          entityFrom('1', { uid: 'id1', title: 'cat' }),
          entityFrom('2', { uid: 'id2', title: 'atcatss' }),
          entityFrom('4', { uid: 'id4', title: 'dogcat' }),
        ]);
        expect(response.pageInfo.nextCursor).toBeUndefined();
        expect(response.pageInfo.prevCursor).toBeUndefined();
        expect(response.totalItems).toBe(3);

        const paginatedResponse = await catalog.queryEntities({
          ...request,
          limit: 2,
        });
        expect(entitiesResponseToObjects(paginatedResponse.items)).toEqual([
          entityFrom('1', { uid: 'id1', title: 'cat' }),
          entityFrom('2', { uid: 'id2', title: 'atcatss' }),
        ]);
        expect(paginatedResponse.pageInfo.nextCursor).not.toBeUndefined();
        expect(paginatedResponse.pageInfo.prevCursor).toBeUndefined();
        expect(paginatedResponse.totalItems).toBe(3);

        const paginatedResponseNext = await catalog.queryEntities({
          cursor: paginatedResponse.pageInfo.nextCursor!,
          credentials: mockCredentials.none(),
        });
        expect(entitiesResponseToObjects(paginatedResponseNext.items)).toEqual([
          entityFrom('4', { uid: 'id4', title: 'dogcat' }),
        ]);
        expect(paginatedResponseNext.pageInfo.nextCursor).toBeUndefined();
        expect(paginatedResponseNext.pageInfo.prevCursor).not.toBeUndefined();
        expect(paginatedResponseNext.totalItems).toBe(3);

        const paginatedResponsePrev = await catalog.queryEntities({
          cursor: paginatedResponseNext.pageInfo.prevCursor!,
          credentials: mockCredentials.none(),
        });
        expect(paginatedResponsePrev).toMatchObject(paginatedResponse);
      });

      it('should filter the text results by multiple search fields if provided', async () => {
        await createDatabase();

        const defs = [
          {
            title: 'lion',
            name: 'KingOfTheJungle',
          },
          { title: 'cat', name: 'NotKingOfTheJungle' },
          { title: 'atcatss', name: 'NotACatKing' },
          { title: 'king', name: '123' },
          { title: 'dogcat', name: 'dogcat' },
          { title: 'aa', name: 'test123' },
          { title: 's', name: 'idk' },
        ];
        const entities: Entity[] = defs.map(({ title, name }, index) =>
          // Need a stable search since default filtering is by uid, and those get generated on the fly
          //  during the test case.
          entityFrom(name, { uid: `id${index}`, title }),
        );

        const notFoundEntities: Entity[] = [
          {
            apiVersion: 'a',
            kind: 'k',
            metadata: { name: 'something' },
            spec: {},
          },
          {
            apiVersion: 'a',
            kind: 'k',
            metadata: { name: 'something else' },
            spec: {},
          },
        ];

        await Promise.all(
          entities.concat(notFoundEntities).map(e => addEntityToSearch(e)),
        );

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        const filter = {
          'spec.should_include_this': { $exists: true },
        };

        const request: QueryEntitiesInitialRequest = {
          filter,
          limit: 100,
          fullTextFilter: {
            term: 'KiNg ',
            fields: ['metadata.title', 'metadata.name'],
          },
          credentials: mockCredentials.none(),
        };
        const response = await catalog.queryEntities(request);

        expect(entitiesResponseToObjects(response.items)).toEqual([
          entityFrom('KingOfTheJungle', { uid: 'id0', title: 'lion' }),
          entityFrom('NotKingOfTheJungle', { uid: 'id1', title: 'cat' }),
          entityFrom('NotACatKing', { uid: 'id2', title: 'atcatss' }),
          entityFrom('123', { uid: 'id3', title: 'king' }),
        ]);
        expect(response.pageInfo.nextCursor).toBeUndefined();
        expect(response.pageInfo.prevCursor).toBeUndefined();
        expect(response.totalItems).toBe(4);

        const paginatedResponse = await catalog.queryEntities({
          ...request,
          limit: 2,
        });
        expect(entitiesResponseToObjects(paginatedResponse.items)).toEqual([
          entityFrom('KingOfTheJungle', { uid: 'id0', title: 'lion' }),
          entityFrom('NotKingOfTheJungle', { uid: 'id1', title: 'cat' }),
        ]);
        expect(paginatedResponse.pageInfo.nextCursor).not.toBeUndefined();
        expect(paginatedResponse.pageInfo.prevCursor).toBeUndefined();
        expect(paginatedResponse.totalItems).toBe(4);

        const paginatedResponseNext = await catalog.queryEntities({
          cursor: paginatedResponse.pageInfo.nextCursor!,
          credentials: mockCredentials.none(),
        });
        expect(entitiesResponseToObjects(paginatedResponseNext.items)).toEqual([
          entityFrom('NotACatKing', { uid: 'id2', title: 'atcatss' }),
          entityFrom('123', { uid: 'id3', title: 'king' }),
        ]);
        expect(paginatedResponseNext.pageInfo.nextCursor).toBeUndefined();
        expect(paginatedResponseNext.pageInfo.prevCursor).not.toBeUndefined();
        expect(paginatedResponseNext.totalItems).toBe(4);

        const paginatedResponsePrev = await catalog.queryEntities({
          cursor: paginatedResponseNext.pageInfo.prevCursor!,
          credentials: mockCredentials.none(),
        });
        expect(paginatedResponsePrev).toMatchObject(paginatedResponse);
      });

      it('should include totalItems and empty entities in the response in case limit is zero', async () => {
        await createDatabase();

        await Promise.all(
          Array(20)
            .fill(0)
            .map(() =>
              addEntityToSearch({
                apiVersion: 'a',
                kind: 'k',
                metadata: { name: uuid() },
              }),
            ),
        );

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        const request: QueryEntitiesInitialRequest = {
          limit: 0,
          credentials: mockCredentials.none(),
        };
        const response = await catalog.queryEntities(request);
        expect(response).toEqual({
          totalItems: 20,
          items: { type: 'raw', entities: [] },
          pageInfo: {},
        });
      });

      it('can skip totalItems', async () => {
        await createDatabase();

        await Promise.all(
          Array(15)
            .fill(0)
            .map(() =>
              addEntityToSearch({
                apiVersion: 'a',
                kind: 'k',
                metadata: { name: uuid() },
              }),
            ),
        );

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        const request: QueryEntitiesInitialRequest = {
          limit: 10,
          credentials: mockCredentials.none(),
          totalItems: 'exclude',
        };
        let response = await catalog.queryEntities(request);
        expect(response).toEqual({
          totalItems: 0,
          items: {
            type: 'raw',
            entities: expect.any(Array),
          },
          pageInfo: { nextCursor: expect.anything() },
        });
        expect(response.items.entities).toHaveLength(10);
        response = await catalog.queryEntities({
          ...request,
          cursor: response.pageInfo.nextCursor!,
        });
        expect(response).toEqual({
          totalItems: 0,
          items: {
            type: 'raw',
            entities: expect.any(Array),
          },
          pageInfo: { prevCursor: expect.anything() },
        });
        expect(response.items.entities).toHaveLength(5);
      });

      it('should paginate results accordingly in case of clashing items', async () => {
        await createDatabase();

        await Promise.all([
          addEntityToSearch(entityFrom('AA')),
          addEntityToSearch(entityFrom('AA', { namespace: 'namespace2' })),
          addEntityToSearch(entityFrom('AA', { namespace: 'namespace3' })),
          addEntityToSearch(entityFrom('AA', { namespace: 'namespace4' })),
          addEntityToSearch(entityFrom('CC')),
          addEntityToSearch(entityFrom('DD')),
        ]);

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        const limit = 2;

        // initial request
        const request1: QueryEntitiesInitialRequest = {
          limit,
          orderFields: [{ field: 'metadata.name', order: 'asc' }],
          credentials: mockCredentials.none(),
        };
        const response1 = await catalog.queryEntities(request1);
        expect(entitiesResponseToObjects(response1.items)).toMatchObject([
          entityFrom('AA'),
          entityFrom('AA'),
        ]);
        expect(response1.pageInfo.nextCursor).toBeDefined();
        expect(response1.pageInfo.prevCursor).toBeUndefined();
        expect(response1.totalItems).toBe(6);

        // second request (forward)
        const request2: QueryEntitiesCursorRequest = {
          cursor: response1.pageInfo.nextCursor!,
          limit,
          credentials: mockCredentials.none(),
        };
        const response2 = await catalog.queryEntities(request2);
        expect(entitiesResponseToObjects(response2.items)).toMatchObject([
          entityFrom('AA'),
          entityFrom('AA'),
        ]);
        expect(response2.pageInfo.nextCursor).toBeDefined();
        expect(response2.pageInfo.prevCursor).toBeDefined();
        expect(response2.totalItems).toBe(6);

        // third request (forward)
        const request3: QueryEntitiesCursorRequest = {
          cursor: response2.pageInfo.nextCursor!,
          limit,
          credentials: mockCredentials.none(),
        };
        const response3 = await catalog.queryEntities(request3);
        expect(entitiesResponseToObjects(response3.items)).toEqual([
          entityFrom('CC'),
          entityFrom('DD'),
        ]);
        expect(response3.pageInfo.nextCursor).toBeUndefined();
        expect(response3.pageInfo.prevCursor).toBeDefined();
        expect(response3.totalItems).toBe(6);

        // forth request (backward)
        const request4: QueryEntitiesCursorRequest = {
          cursor: response3.pageInfo.prevCursor!,
          limit,
          credentials: mockCredentials.none(),
        };
        const response4 = await catalog.queryEntities(request4);
        expect(entitiesResponseToObjects(response4.items)).toMatchObject([
          entityFrom('AA'),
          entityFrom('AA'),
        ]);
        expect(response4.pageInfo.nextCursor).toBeDefined();
        expect(response4.pageInfo.prevCursor).toBeDefined();
        expect(response4.totalItems).toBe(6);

        // fifth request (backward)
        const request5: QueryEntitiesCursorRequest = {
          cursor: response4.pageInfo.prevCursor!,
          limit,
          credentials: mockCredentials.none(),
        };
        const response5 = await catalog.queryEntities(request5);
        expect(entitiesResponseToObjects(response5.items)).toMatchObject([
          entityFrom('AA'),
          entityFrom('AA'),
        ]);
        expect(response5.pageInfo.nextCursor).toBeDefined();
        expect(response5.pageInfo.prevCursor).toBeUndefined();
        expect(response5.totalItems).toBe(6);
      });

      it('should exclude filtered entities when paginating', async () => {
        await createDatabase();

        await Promise.all([
          addEntityToSearch(entityFrom('AA', { uid: '1', kind: 'included' })),
          addEntityToSearch(
            entityFrom('AA', {
              namespace: 'namespace2',
              kind: 'included',
              uid: '2',
            }),
          ),
          addEntityToSearch(
            entityFrom('AA', {
              namespace: 'ns',
              kind: 'excluded',
              uid: '3',
            }),
          ),
          addEntityToSearch(
            entityFrom('AA', {
              namespace: 'namespace3',
              uid: '4',
              kind: 'included',
            }),
          ),
          addEntityToSearch(
            entityFrom('AA', {
              namespace: 'namespace4',
              uid: '5',
              kind: 'included',
            }),
          ),
          addEntityToSearch(entityFrom('CC', { uid: '6', kind: 'included' })),
          addEntityToSearch(entityFrom('DD', { uid: '7', kind: 'included' })),
        ]);

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        const limit = 2;

        // initial request
        const request1: QueryEntitiesInitialRequest = {
          limit,
          filter: { kind: 'included' },
          orderFields: [{ field: 'metadata.name', order: 'asc' }],
          credentials: mockCredentials.none(),
        };
        const response1 = await catalog.queryEntities(request1);
        expect(entitiesResponseToObjects(response1.items)).toMatchObject([
          entityFrom('AA', { uid: '1', kind: 'included' }),
          entityFrom('AA', { uid: '2', kind: 'included' }),
        ]);
        expect(response1.pageInfo.nextCursor).toBeDefined();
        expect(response1.pageInfo.prevCursor).toBeUndefined();
        expect(response1.totalItems).toBe(6);

        // second request (forward)
        const request2: QueryEntitiesCursorRequest = {
          cursor: response1.pageInfo.nextCursor!,
          limit,
          credentials: mockCredentials.none(),
        };
        const response2 = await catalog.queryEntities(request2);
        expect(entitiesResponseToObjects(response2.items)).toMatchObject([
          entityFrom('AA', { uid: '4', kind: 'included' }),
          entityFrom('AA', { uid: '5', kind: 'included' }),
        ]);
        expect(response2.pageInfo.nextCursor).toBeDefined();
        expect(response2.pageInfo.prevCursor).toBeDefined();
        expect(response2.totalItems).toBe(6);
      });

      it('should paginate results without sort fields', async () => {
        await createDatabase();

        await Promise.all([
          addEntityToSearch(entityFrom('AA', { uid: 'id1' })),
          addEntityToSearch(entityFrom('CC', { uid: 'id2' })),
          addEntityToSearch(
            entityFrom('AA', { namespace: 'namespace2', uid: 'id4' }),
          ),
          addEntityToSearch(
            entityFrom('AA', { namespace: 'namespace3', uid: 'id5' }),
          ),
          addEntityToSearch(
            entityFrom('AA', { namespace: 'namespace4', uid: 'id6' }),
          ),
          addEntityToSearch(entityFrom('DD', { uid: 'id3' })),
        ]);

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        const limit = 2;

        // initial request
        const request1: QueryEntitiesInitialRequest = {
          limit,
          credentials: mockCredentials.none(),
        };
        const response1 = await catalog.queryEntities(request1);
        expect(entitiesResponseToObjects(response1.items)).toMatchObject([
          entityFrom('AA'),
          entityFrom('CC'),
        ]);
        expect(response1.pageInfo.nextCursor).toBeDefined();
        expect(response1.pageInfo.prevCursor).toBeUndefined();
        expect(response1.totalItems).toBe(6);

        // second request (forward)
        const request2: QueryEntitiesCursorRequest = {
          cursor: response1.pageInfo.nextCursor!,
          limit,
          credentials: mockCredentials.none(),
        };
        const response2 = await catalog.queryEntities(request2);
        expect(entitiesResponseToObjects(response2.items)).toMatchObject([
          entityFrom('DD'),
          entityFrom('AA', { namespace: 'namespace2' }),
        ]);
        expect(response2.pageInfo.nextCursor).toBeDefined();
        expect(response2.pageInfo.prevCursor).toBeDefined();
        expect(response2.totalItems).toBe(6);

        // third request (forward)
        const request3: QueryEntitiesCursorRequest = {
          cursor: response2.pageInfo.nextCursor!,
          limit,
          credentials: mockCredentials.none(),
        };
        const response3 = await catalog.queryEntities(request3);
        expect(entitiesResponseToObjects(response3.items)).toMatchObject([
          entityFrom('AA', { namespace: 'namespace3' }),
          entityFrom('AA', { namespace: 'namespace4' }),
        ]);
        expect(response3.pageInfo.nextCursor).toBeUndefined();
        expect(response3.pageInfo.prevCursor).toBeDefined();
        expect(response3.totalItems).toBe(6);

        // forth request (backward)
        const request4: QueryEntitiesCursorRequest = {
          cursor: response3.pageInfo.prevCursor!,
          limit,
          credentials: mockCredentials.none(),
        };
        const response4 = await catalog.queryEntities(request4);
        expect(entitiesResponseToObjects(response4.items)).toMatchObject([
          entityFrom('DD'),
          entityFrom('AA', { namespace: 'namespace2' }),
        ]);
        expect(response4.pageInfo.nextCursor).toBeDefined();
        expect(response4.pageInfo.prevCursor).toBeDefined();
        expect(response4.totalItems).toBe(6);

        // fifth request (backward)
        const request5: QueryEntitiesCursorRequest = {
          cursor: response4.pageInfo.prevCursor!,
          limit,
          credentials: mockCredentials.none(),
        };
        const response5 = await catalog.queryEntities(request5);
        expect(entitiesResponseToObjects(response5.items)).toMatchObject([
          entityFrom('AA'),
          entityFrom('CC'),
        ]);
        expect(response5.pageInfo.nextCursor).toBeDefined();
        expect(response5.pageInfo.prevCursor).toBeUndefined();
        expect(response5.totalItems).toBe(6);
      });

      it('should sort properly for fields that do not exist on all entities', async () => {
        await createDatabase();

        await Promise.all([
          addEntityToSearch(entityFrom('AA', { uid: 'id1' })),
          addEntityToSearch(entityFrom('BB', { uid: 'id2', title: 'YY' })),
          addEntityToSearch(entityFrom('CC', { uid: 'id3', title: 'XX' })),
        ]);

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        // Entities without the sort field are excluded — sorting by a field
        // means "show me entities that have this field, in order." The count
        // also reflects only the entities that will be returned.
        const ascResult = await catalog.queryEntities({
          orderFields: [{ field: 'metadata.title', order: 'asc' }],
          credentials: mockCredentials.none(),
        });
        expect(
          entitiesResponseToObjects(ascResult.items).map(e => e!.metadata.name),
        ).toEqual(['CC', 'BB']);
        expect(ascResult.totalItems).toBe(2);

        const descResult = await catalog.queryEntities({
          orderFields: [{ field: 'metadata.title', order: 'desc' }],
          credentials: mockCredentials.none(),
        });
        expect(
          entitiesResponseToObjects(descResult.items).map(
            e => e!.metadata.name,
          ),
        ).toEqual(['BB', 'CC']);
        expect(descResult.totalItems).toBe(2);
      });

      it('should silently skip over entities that are not yet stitched', async () => {
        await createDatabase();

        const entity1 = entityFrom('AA', { uid: 'id1' });
        const entity2 = entityFrom('BB', { uid: 'id2' });
        await Promise.all([
          addEntityToSearch(entity1),
          addEntityToSearch(entity2),
        ]);

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        await expect(
          catalog
            .queryEntities({
              orderFields: [{ field: 'metadata.uid', order: 'asc' }],
              limit: 10,
              credentials: mockCredentials.none(),
            })
            .then(r =>
              entitiesResponseToObjects(r.items).map(e => e!.metadata.name),
            ),
        ).resolves.toEqual(['AA', 'BB']);

        // simulate a situation where stitching is not yet complete
        await knex('final_entities')
          .update({ final_entity: null })
          .where({ entity_ref: stringifyEntityRef(entity1) });

        await expect(
          catalog
            .queryEntities({
              orderFields: [{ field: 'metadata.uid', order: 'asc' }],
              limit: 10,
              credentials: mockCredentials.none(),
            })
            .then(r =>
              entitiesResponseToObjects(r.items).map(e => e!.metadata.name),
            ),
        ).resolves.toEqual(['BB']);
      });

      it('should not return duplicate entities when using orderField', async () => {
        await createDatabase();

        // Create a few test entities with different names to sort by
        const entities = [
          {
            apiVersion: 'a',
            kind: 'k',
            metadata: {
              name: 'a-entity',
              title: 'A Test Entity',
              uid: 'uid-a',
            },
            spec: {},
          },
          {
            apiVersion: 'a',
            kind: 'k',
            metadata: {
              name: 'b-entity',
              title: 'B Test Entity',
              uid: 'uid-b',
            },
            spec: {},
          },
          {
            apiVersion: 'a',
            kind: 'k',
            metadata: {
              name: 'c-entity',
              title: 'C Test Entity',
              uid: 'uid-c',
            },
            spec: {},
          },
        ];

        await Promise.all(entities.map(e => addEntityToSearch(e)));

        // The UNIQUE constraint on (entity_id, key, value) prevents
        // duplicate search rows. Verify that duplicates are silently
        // rejected and the query still returns correct results.
        await knex<DbSearchRow>('search')
          .insert([
            {
              entity_id: 'uid-a',
              key: 'metadata.title',
              value: 'a test entity',
              original_value: 'A Test Entity',
            },
            {
              entity_id: 'uid-b',
              key: 'metadata.title',
              value: 'b test entity',
              original_value: 'B Test Entity',
            },
          ])
          .onConflict()
          .ignore();

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        // Query with orderField
        const response = await catalog.queryEntities({
          orderFields: [{ field: 'metadata.title', order: 'asc' }],
          credentials: mockCredentials.none(),
        });

        const resultEntities = entitiesResponseToObjects(response.items);

        // Ensure we get exactly 3 entities back, sorted, with no duplicates
        expect(resultEntities.map(e => e!.metadata.name)).toEqual([
          'a-entity',
          'b-entity',
          'c-entity',
        ]);
      });

      it('should apply both filter and query when both are given', async () => {
        await createDatabase();

        // Add entities with different kinds and names
        await addEntityToSearch(entityFrom('A', { kind: 'component' }));
        await addEntityToSearch(entityFrom('B', { kind: 'component' }));
        await addEntityToSearch(entityFrom('C', { kind: 'api' }));
        await addEntityToSearch(entityFrom('D', { kind: 'api' }));

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        // Use filter to restrict to kind=component, and query to restrict to name=A
        const response = await catalog.queryEntities({
          filter: { $all: [{ kind: 'component' }, { 'metadata.name': 'a' }] },
          orderFields: [{ field: 'metadata.name', order: 'asc' }],
          credentials: mockCredentials.none(),
        });

        const resultEntities = entitiesResponseToObjects(response.items);
        expect(resultEntities).toEqual([
          entityFrom('A', { kind: 'component' }),
        ]);
      });

      it('should exclude entities with NULL sort-field values from all pages', async () => {
        await createDatabase();

        // n1, n2, n3 have spec.b with real values
        // n4 has spec.b with a value exceeding MAX_VALUE_LENGTH (200 chars),
        //   which buildEntitySearch stores as value=NULL in the search table
        // n5 has no spec.b at all
        //
        // When sorting by spec.b, queryEntities should exclude both n4
        // (NULL value from truncation) and n5 (missing key) from the
        // result set AND the totalItems count, so that cursor pagination
        // covers exactly the reachable set with no unreachable entities.
        await addEntityToSearch({
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n1', uid: 'uid-n1' },
          spec: { b: 'alpha', should_include_this: 'yes' },
        });
        await addEntityToSearch({
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n2', uid: 'uid-n2' },
          spec: { b: 'beta', should_include_this: 'yes' },
        });
        await addEntityToSearch({
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n3', uid: 'uid-n3' },
          spec: { b: 'gamma', should_include_this: 'yes' },
        });
        await addEntityToSearch({
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n4', uid: 'uid-n4' },
          spec: { b: 'x'.repeat(201), should_include_this: 'yes' },
        });
        await addEntityToSearch({
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'n5', uid: 'uid-n5' },
          spec: { should_include_this: 'yes' },
        });

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        const filter = { 'spec.should_include_this': { $exists: true } };

        // Page through all entities with limit=2, sorting by spec.b ASC.
        // We expect to see n1(alpha), n2(beta), n3(gamma) — and NOT n4 or n5.
        const response1 = await catalog.queryEntities({
          filter,
          limit: 2,
          orderFields: [{ field: 'spec.b', order: 'asc' }],
          credentials: mockCredentials.none(),
        });
        const page1 = entitiesResponseToObjects(response1.items).map(
          e => e!.metadata.name,
        );
        expect(page1).toEqual(['n1', 'n2']);
        expect(response1.pageInfo.nextCursor).toBeDefined();
        expect(response1.totalItems).toBe(3);

        // Page 2 via cursor
        const response2 = await catalog.queryEntities({
          cursor: response1.pageInfo.nextCursor!,
          limit: 2,
          credentials: mockCredentials.none(),
        });
        const page2 = entitiesResponseToObjects(response2.items).map(
          e => e!.metadata.name,
        );
        expect(page2).toEqual(['n3']);
        expect(response2.pageInfo.nextCursor).toBeUndefined();

        // Verify: all entities across all pages = n1, n2, n3 (no n4, no n5)
        expect([...page1, ...page2]).toEqual(['n1', 'n2', 'n3']);
      });

      it('should not inflate totalItems when a sort field has multiple search rows per entity', async () => {
        await createDatabase();

        // Entity e1 has TWO search rows for spec.tags: 'java' and 'go'.
        // When sorting by spec.tags, the list query may return e1 twice
        // (one row per tag value), but totalItems should still count e1
        // only once — not inflate the count.
        const e1 = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'e1', uid: 'uid-e1', tags: ['java', 'go'] },
          spec: {},
        };
        const e2 = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'e2', uid: 'uid-e2', tags: ['rust'] },
          spec: {},
        };

        await addEntityToSearch(e1);
        await addEntityToSearch(e2);

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        const response = await catalog.queryEntities({
          orderFields: [{ field: 'metadata.tags', order: 'asc' }],
          limit: 100,
          credentials: mockCredentials.none(),
        });

        // totalItems counts distinct entities, not search rows
        expect(response.totalItems).toBe(2);
      });
    });

    describe('removeEntityByUid', () => {
      if (databaseId.startsWith('POSTGRES')) {
        const commitWhenBlocked = async (tx: Knex.Transaction) => {
          // The other worker must have reached the conflicting statement,
          // not just scheduled it on a connection.
          const deadline = Date.now() + 5000;
          while (Date.now() < deadline) {
            const waiter = await tx('pg_locks')
              .where({ granted: false })
              .whereRaw('pg_backend_pid() = ANY(pg_blocking_pids(pid))')
              .first('pid');
            if (waiter) {
              await tx.commit();
              return;
            }
          }
          throw new Error('Worker did not block on the first transaction');
        };

        const child = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'child' },
        };
        const childRef = stringifyEntityRef(child);
        const setupChild = async () => {
          await createDatabase();
          const uid = await addEntity({ ...child, metadata: { name: 'root' } });
          const id = await addEntity(child, uid);
          await knex('refresh_state')
            .where({ entity_id: id })
            .update({
              processing_revision: 7,
              processed_entity: JSON.stringify(child),
            });
          return { uid, id };
        };

        const processedEntity = { ...child, spec: { updated: true } };
        const processChild = (tx: Knex.Transaction, id: string) => {
          const db = new DefaultProcessingDatabase({
            database: knex,
            logger: mockServices.logger.mock(),
            metrics: metricsServiceMock.mock(),
            refreshInterval: () => 60,
          });
          return db.updateProcessedEntity(tx, {
            id,
            processingRevision: '7',
            processedEntity,
            resultHash: 'updated',
            relations: [],
            deferredEntities: new Map(),
            refreshKeys: [],
          });
        };

        const readOrphan = async (id: string) => {
          const rows = await knex('refresh_state');
          expect(rows).toHaveLength(1);
          expect(rows[0]).toMatchObject({ entity_id: id, orphan: true });
          expect(Number(rows[0].processing_revision)).toBe(8);
          expect(
            await knex('stitch_queue')
              .orderBy('entity_ref')
              .pluck('entity_ref'),
          ).toEqual([childRef, 'k:default/root']);
          return JSON.parse(rows[0].processed_entity);
        };

        it('preserves the child result committed while deletion waits', async () => {
          const { uid, id } = await setupChild();
          const tx = await knex.transaction();
          try {
            await processChild(tx, id);
            await Promise.all([
              knex.transaction(other => removeEntityByUid(other, uid)),
              commitWhenBlocked(tx),
            ]);
          } finally {
            if (!tx.isCompleted()) await tx.rollback();
          }
          expect(await readOrphan(id)).toEqual(processedEntity);
        });

        it('rejects a stale child result waiting on deletion', async () => {
          const { uid, id } = await setupChild();
          const tx = await knex.transaction();
          try {
            await removeEntityByUid(tx, uid);
            await Promise.all([
              expect(
                knex.transaction(other => processChild(other, id)),
              ).rejects.toThrow(StaleProcessingError),
              commitWhenBlocked(tx),
            ]);
          } finally {
            if (!tx.isCompleted()) await tx.rollback();
          }
          expect(await readOrphan(id)).toEqual(child);
        });

        it('abandons an in-flight child stitch without losing the pending request', async () => {
          const { uid, id } = await setupChild();
          const logger = mockServices.logger.mock();
          const claim = () =>
            getDeferredStitchableEntities({
              knex,
              batchSize: 2,
              stitchTimeout: { seconds: 60 },
            });
          await markForStitching({ knex, entityRefs: [childRef] });
          const [stale] = await claim();
          const tx = await knex.transaction();
          try {
            // The stitcher reads the pre-delete child, then waits to consume
            // its ticket behind the uncommitted replacement.
            await removeEntityByUid(tx, uid);
            const replacement = await tx('stitch_queue')
              .where({ entity_ref: childRef })
              .first('stitch_ticket', 'pending');
            expect(replacement).toEqual({
              stitch_ticket: stale.stitchTicket,
              pending: true,
            });
            await Promise.all([
              expect(
                performStitching({ knex, logger, ...stale }),
              ).resolves.toBe('abandoned'),
              commitWhenBlocked(tx),
            ]);
            expect(
              await knex('stitch_queue')
                .where({ entity_ref: childRef })
                .first('stitch_ticket', 'pending'),
            ).toEqual(replacement);
          } finally {
            if (!tx.isCompleted()) await tx.rollback();
          }
          const slot = () =>
            knex('final_entities').where({ entity_id: id }).first();
          expect((await slot()).hash).toBe('h');
          const claims = await claim();
          expect(claims.map(c => c.entityRef).sort()).toEqual([
            childRef,
            'k:default/root',
          ]);
          const fresh = claims.find(c => c.entityRef === childRef)!;
          await expect(
            performStitching({ knex, logger, ...fresh }),
          ).resolves.toBe('changed');
          expect(
            JSON.parse((await slot()).final_entity).metadata.annotations[
              'backstage.io/orphan'
            ],
          ).toBe('true');
          expect(await knex('stitch_queue').pluck('entity_ref')).toEqual([
            'k:default/root',
          ]);
        });

        it('rolls back the deletion if a peer cannot be queued', async () => {
          await createDatabase();
          const entity = (name: string) => ({
            apiVersion: 'a',
            kind: 'k',
            metadata: { name },
          });
          const peerId = await addEntity(entity('peer'));
          const uid = await addEntity(entity('root'), peerId);
          await knex('relations').insert({
            originating_entity_id: uid,
            type: 't',
            source_entity_ref: 'k:default/peer',
            target_entity_ref: 'k:default/root',
          });
          await knex.raw(
            `ALTER TABLE stitch_queue ADD CONSTRAINT reject_peer CHECK (entity_ref <> 'k:default/peer')`,
          );
          const catalog = new DefaultEntitiesCatalog({
            database: knex,
            logger: mockServices.logger.mock(),
          });
          await expect(catalog.removeEntityByUid(uid)).rejects.toThrow(
            'reject_peer',
          );
          expect(
            await knex('refresh_state').where('entity_id', uid),
          ).toHaveLength(1);
          expect(await knex('relations')).toHaveLength(1);
          expect(await knex('stitch_queue')).toEqual([]);
        });
      }
      if (databaseId === 'MYSQL_8') {
        it('queues a peer added while deletion waits for the processor', async () => {
          await createDatabase();
          const entity = (name: string) => ({
            apiVersion: 'a',
            kind: 'k',
            metadata: { name },
          });
          await addEntity(entity('peer'));
          const uid = await addEntity(entity('root'));
          const catalog = new DefaultEntitiesCatalog({
            database: knex,
            logger: mockServices.logger.mock(),
          });

          const pending = await knex.transaction(async processor => {
            await processor('refresh_state')
              .where('entity_id', uid)
              .forUpdate()
              .first();
            await processor('relations').insert({
              originating_entity_id: uid,
              type: 't',
              source_entity_ref: 'k:default/root',
              target_entity_ref: 'k:default/peer',
            });

            // Commit when deletion issues its locking read, after any earlier
            // consistent read would have taken a snapshot without the relation.
            const lockingRead = createDeferred();
            const onQuery = ({ sql }: { sql: string }) => {
              if (/for update/i.test(sql)) {
                lockingRead.resolve();
              }
            };
            knex.on('query', onQuery);
            try {
              const deletion = catalog.removeEntityByUid(uid);
              await Promise.race([lockingRead, deletion]);
              return { deletion };
            } finally {
              knex.removeListener('query', onQuery);
            }
          });
          await pending.deletion;
          expect(await knex('relations')).toHaveLength(0);
          expect(await knex('stitch_queue').pluck('entity_ref')).toContain(
            'k:default/peer',
          );
        });
      }
      it('invalidates only the owning parent', async () => {
        await createDatabase();

        const grandparent: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'grandparent' },
          spec: {},
        };
        const parent1: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'parent1' },
          spec: {},
        };
        const parent2: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'parent2' },
          spec: {},
        };
        const root: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'root' },
          spec: {},
        };
        const unrelated1: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'unrelated1' },
          spec: {},
        };
        const unrelated2: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'unrelated2' },
          spec: {},
        };

        const grandparentId = await addEntity(grandparent);
        const parentId = await addEntity(parent1, grandparentId);
        await addEntity(parent2, grandparentId);
        const uid = await addEntity(root, parentId);
        await addEntity(unrelated1);
        await addEntity(unrelated2);
        await knex('refresh_state').update({
          result_hash: 'not-changed',
          processing_revision: 7,
        });
        await knex('relations').insert({
          originating_entity_id: uid,
          type: 't',
          source_entity_ref: 'k:default/root',
          target_entity_ref: 'k:default/unrelated1',
        });
        await knex('relations').insert({
          originating_entity_id: uid,
          type: 't',
          source_entity_ref: 'k:default/unrelated2',
          target_entity_ref: 'k:default/root',
        });

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });
        await catalog.removeEntityByUid(uid);

        await expect(
          knex
            .from('refresh_state')
            .select('entity_ref', 'result_hash')
            .orderBy('entity_ref'),
        ).resolves.toEqual([
          { entity_ref: 'k:default/grandparent', result_hash: 'not-changed' },
          { entity_ref: 'k:default/parent1', result_hash: 'child-was-deleted' },
          { entity_ref: 'k:default/parent2', result_hash: 'not-changed' },
          { entity_ref: 'k:default/unrelated1', result_hash: 'not-changed' },
          { entity_ref: 'k:default/unrelated2', result_hash: 'not-changed' },
        ]);
        const revisions = await knex('refresh_state')
          .orderBy('entity_ref')
          .pluck('processing_revision');
        expect(revisions.map(Number)).toEqual([7, 8, 7, 7, 7]);
        const stitchQueue = await knex('stitch_queue')
          .select('entity_ref')
          .orderBy('entity_ref');
        // The deleted entity is queued too, so that the stitcher can turn its
        // final row into a tombstone.
        expect(stitchQueue.map(r => r.entity_ref)).toEqual([
          'k:default/root',
          'k:default/unrelated1',
          'k:default/unrelated2',
        ]);
      });
    });

    describe('tombstones', () => {
      it('hides tombstones from every read path', async () => {
        await createDatabase();
        const live: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'live' },
          spec: { shared: 'x' },
        };
        const gone: Entity = {
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'gone' },
          spec: { shared: 'x' },
        };
        await addEntity(live);
        const goneId = await addEntity(gone);
        // What the stitcher leaves behind once the candidate is deleted.
        await knex('refresh_state').where('entity_id', goneId).delete();
        await knex<DbSearchRow>('search').where('entity_id', goneId).delete();
        await knex<DbFinalEntitiesRow>('final_entities')
          .where('entity_id', goneId)
          .update({ final_entity: null, hash: '', deleted_at: knex.fn.now() });

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });
        const credentials = mockCredentials.none();
        const names = (entities: (Entity | null)[]) =>
          entities.map(e => e?.metadata.name ?? null);

        // Unfiltered, filtered, and ordered listing
        const unfiltered = await catalog.entities({ credentials });
        expect(names(entitiesResponseToObjects(unfiltered.entities))).toEqual([
          'live',
        ]);
        const filtered = await catalog.entities({
          filter: { 'spec.shared': 'x' },
          credentials,
        });
        expect(names(entitiesResponseToObjects(filtered.entities))).toEqual([
          'live',
        ]);
        const ordered = await catalog.entities({
          order: [{ field: 'metadata.name', order: 'asc' }],
          credentials,
        });
        expect(names(entitiesResponseToObjects(ordered.entities))).toEqual([
          'live',
        ]);

        // Paginated queries, with and without sort fields, and their counts
        for (const orderFields of [
          undefined,
          [{ field: 'metadata.name', order: 'asc' as const }],
        ]) {
          const response = await catalog.queryEntities({
            limit: 10,
            orderFields,
            credentials,
          });
          expect(names(entitiesResponseToObjects(response.items))).toEqual([
            'live',
          ]);
          expect(response.totalItems).toBe(1);
        }

        // By ref, a tombstone looks exactly like a ref that never existed
        const batch = await catalog.entitiesBatch({
          entityRefs: ['k:default/gone', 'k:default/live', 'k:default/never'],
          credentials,
        });
        expect(names(entitiesResponseToObjects(batch.items))).toEqual([
          null,
          'live',
          null,
        ]);

        // Facets, ancestry and metrics
        await expect(
          catalog.facets({ facets: ['kind'], credentials }),
        ).resolves.toEqual({ facets: { kind: [{ value: 'k', count: 1 }] } });
        await expect(catalog.entityAncestry('k:default/gone')).rejects.toThrow(
          'No such entity k:default/gone',
        );
        await expect(queryEntitiesCountByKind(knex)).resolves.toEqual(
          new Map([['k', 1]]),
        );
      });
    });

    describe('facets', () => {
      it('can filter and collect properly', async () => {
        await createDatabase();

        await addEntityToSearch({
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'one' },
          spec: {},
        });
        await addEntityToSearch({
          apiVersion: 'a',
          kind: 'k',
          metadata: { name: 'two' },
          spec: {},
        });
        await addEntityToSearch({
          apiVersion: 'a',
          kind: 'k2',
          metadata: { name: 'two' },
          spec: {},
        });
        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        await expect(
          catalog.facets({
            facets: ['kind'],
            credentials: mockCredentials.none(),
          }),
        ).resolves.toEqual({
          facets: {
            kind: [
              { value: 'k', count: 2 },
              { value: 'k2', count: 1 },
            ],
          },
        });

        await expect(
          catalog.facets({
            facets: ['kind'],
            filter: { 'metadata.name': 'two' },
            credentials: mockCredentials.none(),
          }),
        ).resolves.toEqual({
          facets: {
            kind: [
              { value: 'k', count: 1 },
              { value: 'k2', count: 1 },
            ],
          },
        });

        await expect(
          catalog.facets({
            facets: ['kind'],
            filter: { $not: { 'metadata.name': 'two' } },
            credentials: mockCredentials.none(),
          }),
        ).resolves.toEqual({
          facets: {
            kind: [{ value: 'k', count: 1 }],
          },
        });
      });

      it('can match on annotations and labels with dots in them', async () => {
        await createDatabase();

        await addEntityToSearch({
          apiVersion: 'a',
          kind: 'k',
          metadata: {
            name: 'one',
            annotations: { 'a.b/c.d': 'annotation1' },
            labels: { 'e.f/g.h': 'label1' },
          },
          spec: {},
        });
        await addEntityToSearch({
          apiVersion: 'a',
          kind: 'k',
          metadata: {
            name: 'two',
            annotations: { 'a.b/c.d': 'annotation2' },
            labels: { 'e.f/g.h': 'label2' },
          },
          spec: {},
        });
        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        await expect(
          catalog.facets({
            facets: ['metadata.annotations.a.b/c.d', 'metadata.labels.e.f/g.h'],
            credentials: mockCredentials.none(),
          }),
        ).resolves.toEqual({
          facets: {
            'metadata.annotations.a.b/c.d': [
              { value: 'annotation1', count: 1 },
              { value: 'annotation2', count: 1 },
            ],
            'metadata.labels.e.f/g.h': [
              { value: 'label1', count: 1 },
              { value: 'label2', count: 1 },
            ],
          },
        });
      });

      it('can match on strings in arrays', async () => {
        await createDatabase();

        await addEntityToSearch({
          apiVersion: 'a',
          kind: 'k',
          metadata: {
            name: 'one',
            tags: ['java', 'rust'],
          },
          spec: {},
        });
        await addEntityToSearch({
          apiVersion: 'a',
          kind: 'k',
          metadata: {
            name: 'two',
            tags: ['java', 'node'],
          },
          spec: {},
        });
        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        await expect(
          catalog.facets({
            facets: ['metadata.tags'],
            credentials: mockCredentials.none(),
          }),
        ).resolves.toEqual({
          facets: {
            'metadata.tags': expect.arrayContaining([
              { value: 'java', count: 2 },
              { value: 'node', count: 1 },
              { value: 'rust', count: 1 },
            ]),
          },
        });
      });

      it('works with a mixture of present and missing facets', async () => {
        await createDatabase();

        await addEntityToSearch({
          apiVersion: 'a',
          kind: 'k',
          metadata: {
            name: 'one',
          },
          spec: {},
        });
        await addEntityToSearch({
          apiVersion: 'a',
          kind: 'k',
          metadata: {
            name: 'two',
          },
          spec: {},
        });
        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        await expect(
          catalog.facets({
            facets: ['metadata.name', 'missing'],
            credentials: mockCredentials.none(),
          }),
        ).resolves.toEqual({
          facets: {
            'metadata.name': expect.arrayContaining([
              { value: 'one', count: 1 },
              { value: 'two', count: 1 },
            ]),
            missing: [],
          },
        });
      });

      it('works when the entity is duplicated in search results', async () => {
        await createDatabase();

        await addEntityToSearch({
          apiVersion: 'a',
          kind: 'k',
          metadata: {
            name: 'one',
            uid: 'uid-a',
          },
          spec: {},
        });

        // Attempt to insert a duplicate — the UNIQUE constraint silently
        // rejects it via ON CONFLICT IGNORE.
        await knex<DbSearchRow>('search')
          .insert([
            {
              entity_id: 'uid-a',
              key: 'metadata.name',
              value: 'one',
              original_value: 'one',
            },
          ])
          .onConflict()
          .ignore();

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        await expect(
          catalog.facets({
            facets: ['metadata.name'],
            credentials: mockCredentials.none(),
          }),
        ).resolves.toEqual({
          facets: {
            'metadata.name': [{ value: 'one', count: 1 }],
          },
        });
      });

      async function setupFacetsCatalog(entities: Entity[]) {
        await createDatabase();
        for (const entity of entities) {
          await addEntityToSearch(entity);
        }
        return new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });
      }

      it('excludes not-yet-stitched entities from filtered facets', async () => {
        await createDatabase();

        await addEntityToSearch({
          apiVersion: 'a',
          kind: 'Component',
          metadata: { name: 'stitched' },
          spec: {},
        });

        // Insert an unstitched entity: final_entity is NULL but search
        // rows exist. This simulates a race or future tombstone state.
        const unstitchedId = uuid();
        await knex<DbRefreshStateRow>('refresh_state').insert({
          entity_id: unstitchedId,
          entity_ref: 'component:default/unstitched',
          source_type: 'provider',
          source_key: 'test',
          unprocessed_entity: '{}',
          errors: '[]',
          next_update_at: '2031-01-01 23:00:00',
          last_discovery_at: '2021-04-01 13:37:00',
        });
        await knex<DbFinalEntitiesRow>('final_entities').insert({
          entity_id: unstitchedId,
          entity_ref: 'component:default/unstitched',
          hash: '',
        });
        await knex<DbSearchRow>('search').insert([
          {
            entity_id: unstitchedId,
            key: 'kind',
            value: 'component',
            original_value: 'Component',
          },
          {
            entity_id: unstitchedId,
            key: 'metadata.name',
            value: 'unstitched',
            original_value: 'unstitched',
          },
        ]);

        const catalog = new DefaultEntitiesCatalog({
          database: knex,
          logger: mockServices.logger.mock(),
        });

        // With filter: unstitched entity should be excluded because the
        // inner entityIdSubquery requires final_entity IS NOT NULL
        await expect(
          catalog.facets({
            facets: ['metadata.name'],
            filter: { kind: 'component' },
            credentials: mockCredentials.none(),
          }),
        ).resolves.toEqual({
          facets: {
            'metadata.name': [{ value: 'stitched', count: 1 }],
          },
        });
      });

      it('filters with a predicate query', async () => {
        const catalog = await setupFacetsCatalog([
          {
            apiVersion: 'a',
            kind: 'Component',
            metadata: { name: 'one' },
            spec: { type: 'service' },
          },
          {
            apiVersion: 'a',
            kind: 'Component',
            metadata: { name: 'two' },
            spec: { type: 'library' },
          },
          {
            apiVersion: 'a',
            kind: 'API',
            metadata: { name: 'three' },
            spec: { type: 'openapi' },
          },
        ]);

        const result = await catalog.facets({
          facets: ['spec.type'],
          filter: { kind: 'component' },
          credentials: mockCredentials.none(),
        });
        expect(result.facets['spec.type']).toHaveLength(2);
        expect(result).toEqual({
          facets: {
            'spec.type': expect.arrayContaining([
              { value: 'library', count: 1 },
              { value: 'service', count: 1 },
            ]),
          },
        });
      });

      it('filters with a predicate query using $in', async () => {
        const catalog = await setupFacetsCatalog([
          {
            apiVersion: 'a',
            kind: 'Component',
            metadata: { name: 'one' },
            spec: { type: 'service' },
          },
          {
            apiVersion: 'a',
            kind: 'API',
            metadata: { name: 'two' },
            spec: { type: 'openapi' },
          },
          {
            apiVersion: 'a',
            kind: 'System',
            metadata: { name: 'three' },
            spec: {},
          },
        ]);

        const result = await catalog.facets({
          facets: ['kind'],
          filter: { kind: { $in: ['component', 'api'] } },
          credentials: mockCredentials.none(),
        });
        expect(result.facets.kind).toHaveLength(2);
        expect(result).toEqual({
          facets: {
            kind: expect.arrayContaining([
              { value: 'API', count: 1 },
              { value: 'Component', count: 1 },
            ]),
          },
        });
      });

      it('filters with compound allOf filter', async () => {
        const catalog = await setupFacetsCatalog([
          {
            apiVersion: 'a',
            kind: 'Component',
            metadata: { name: 'one' },
            spec: { type: 'service' },
          },
          {
            apiVersion: 'a',
            kind: 'Component',
            metadata: { name: 'two' },
            spec: { type: 'library' },
          },
          {
            apiVersion: 'a',
            kind: 'API',
            metadata: { name: 'three' },
            spec: { type: 'openapi' },
          },
        ]);

        await expect(
          catalog.facets({
            facets: ['metadata.name'],
            filter: {
              $all: [{ kind: 'component' }, { 'spec.type': 'service' }],
            },
            credentials: mockCredentials.none(),
          }),
        ).resolves.toEqual({
          facets: {
            'metadata.name': [{ value: 'one', count: 1 }],
          },
        });
      });

      it('filters with compound anyOf filter', async () => {
        const catalog = await setupFacetsCatalog([
          {
            apiVersion: 'a',
            kind: 'Component',
            metadata: { name: 'one' },
            spec: { type: 'service' },
          },
          {
            apiVersion: 'a',
            kind: 'API',
            metadata: { name: 'two' },
            spec: { type: 'openapi' },
          },
          {
            apiVersion: 'a',
            kind: 'System',
            metadata: { name: 'three' },
            spec: {},
          },
        ]);

        await expect(
          catalog.facets({
            facets: ['metadata.name'],
            filter: {
              $any: [{ kind: 'component' }, { kind: 'api' }],
            },
            credentials: mockCredentials.none(),
          }),
        ).resolves.toEqual({
          facets: {
            'metadata.name': expect.arrayContaining([
              { value: 'one', count: 1 },
              { value: 'two', count: 1 },
            ]),
          },
        });
      });

      it('filters facets and counts with a permission style filter', async () => {
        const catalog = await setupFacetsCatalog([
          {
            apiVersion: 'a',
            kind: 'Component',
            metadata: { name: 'owned' },
            spec: {},
            relations: [{ type: 'ownedBy', targetRef: 'group:default/a' }],
          },
          {
            apiVersion: 'a',
            kind: 'Component',
            metadata: { name: 'unrestricted' },
            spec: {},
            relations: [{ type: 'ownedBy', targetRef: 'group:default/b' }],
          },
          {
            apiVersion: 'a',
            kind: 'API',
            metadata: {
              name: 'readable',
              annotations: { 'example.com/readers': 'group:default/a' },
            },
            spec: {},
          },
          {
            apiVersion: 'a',
            kind: 'API',
            metadata: {
              name: 'restricted',
              annotations: { 'example.com/readers': 'group:default/b' },
            },
            spec: {},
          },
          {
            apiVersion: 'a',
            kind: 'Template',
            metadata: { name: 'template' },
            spec: {},
          },
        ]);

        const claims = ['user:default/me', 'group:default/a'];
        const filter: FilterPredicate = {
          $all: [
            {
              $any: [
                { 'relations.ownedBy': { $in: claims } },
                { 'metadata.annotations.example.com/readers': { $in: claims } },
                {
                  $not: {
                    'metadata.annotations.example.com/readers': {
                      $exists: true,
                    },
                  },
                },
              ],
            },
            { $not: { kind: 'template' } },
          ],
        };

        await expect(
          catalog.facets({
            facets: ['metadata.name'],
            filter,
            credentials: mockCredentials.none(),
          }),
        ).resolves.toEqual({
          facets: {
            'metadata.name': [
              { value: 'owned', count: 1 },
              { value: 'readable', count: 1 },
              { value: 'unrestricted', count: 1 },
            ],
          },
        });

        const response = await catalog.queryEntities({
          filter,
          orderFields: [{ field: 'metadata.name', order: 'asc' }],
          limit: 2,
          credentials: mockCredentials.none(),
        });
        expect(response.totalItems).toBe(3);
        expect(
          entitiesResponseToObjects(response.items).map(e => e!.metadata.name),
        ).toEqual(['owned', 'readable']);
      });

      it('gives the same results for long $in lists as for short ones', async () => {
        const catalog = await setupFacetsCatalog([
          {
            apiVersion: 'a',
            kind: 'Component',
            metadata: { name: 'owned' },
            spec: {},
            relations: [
              { type: 'ownedBy', targetRef: 'group:default/a' },
              { type: 'ownedBy', targetRef: 'user:default/me' },
            ],
          },
          {
            apiVersion: 'a',
            kind: 'Component',
            metadata: { name: 'unrestricted' },
            spec: {},
            relations: [{ type: 'ownedBy', targetRef: 'group:default/b' }],
          },
          {
            apiVersion: 'a',
            kind: 'API',
            metadata: {
              name: 'readable',
              annotations: { 'example.com/readers': 'group:default/a' },
            },
            spec: {},
          },
          {
            apiVersion: 'a',
            kind: 'API',
            metadata: {
              name: 'restricted',
              annotations: { 'example.com/readers': 'group:default/b' },
            },
            spec: {},
          },
          {
            apiVersion: 'a',
            kind: 'Template',
            metadata: { name: 'template' },
            spec: {},
          },
        ]);

        const permissionFilter = (claims: string[]): FilterPredicate => ({
          $all: [
            {
              $any: [
                { 'relations.ownedBy': { $in: claims } },
                { 'metadata.annotations.example.com/readers': { $in: claims } },
                {
                  $not: {
                    'metadata.annotations.example.com/readers': {
                      $exists: true,
                    },
                  },
                },
              ],
            },
            { $not: { 'relations.ownedBy': { $in: claims } } },
          ],
        });
        const shortClaims = ['user:default/me', 'group:default/a'];
        // Long enough to be matched as sets inside the $any and the $not
        const longClaims = [
          ...shortClaims,
          ...Array.from(
            { length: INDIRECT_IN_MIN_VALUES },
            (_, i) => `group:default/other-${i}`,
          ),
        ];

        const collect = async (filter: FilterPredicate) => {
          const names = (
            items: Parameters<typeof entitiesResponseToObjects>[0],
          ) => entitiesResponseToObjects(items).map(e => e!.metadata.name);
          const pages: string[][] = [];
          let response = await catalog.queryEntities({
            filter,
            orderFields: [{ field: 'metadata.name', order: 'asc' }],
            limit: 1,
            credentials: mockCredentials.none(),
          });
          const totalItems = response.totalItems;
          pages.push(names(response.items));
          while (response.pageInfo.nextCursor) {
            response = await catalog.queryEntities({
              cursor: response.pageInfo.nextCursor,
              limit: 1,
              credentials: mockCredentials.none(),
            });
            pages.push(names(response.items));
          }
          // More than a small first page, which would probe the lists per row
          const unordered = await catalog.queryEntities({
            filter,
            limit: 1000,
            credentials: mockCredentials.none(),
          });
          const { entities } = await catalog.entities({
            filter,
            credentials: mockCredentials.none(),
          });
          const batch = await catalog.entitiesBatch({
            entityRefs: [
              'component:default/owned',
              'component:default/unrestricted',
              'api:default/readable',
              'api:default/restricted',
            ],
            filter,
            credentials: mockCredentials.none(),
          });
          const facets = await catalog.facets({
            facets: ['kind'],
            filter,
            credentials: mockCredentials.none(),
          });
          return {
            pages,
            totalItems,
            unordered: names(unordered.items).toSorted(),
            entities: names(entities).toSorted(),
            batch: entitiesResponseToObjects(batch.items).map(
              e => e?.metadata.name ?? null,
            ),
            facets,
          };
        };

        const expected = await collect(permissionFilter(shortClaims));
        expect(expected.pages).toEqual([
          ['readable'],
          ['template'],
          ['unrestricted'],
        ]);
        await expect(collect(permissionFilter(longClaims))).resolves.toEqual(
          expected,
        );
      });

      it('matches long $in lists the same way on every page of a permissioned query', async () => {
        const inner = await setupFacetsCatalog(
          ['a', 'b', 'c', 'd', 'e'].map(name => ({
            apiVersion: 'a',
            kind: 'Component',
            metadata: { name },
            spec: {},
            relations: [
              {
                type: 'ownedBy',
                targetRef: name === 'b' ? 'group:default/x' : 'group:default/a',
              },
              {
                type: 'partOf',
                targetRef:
                  name === 'e' ? 'system:default/t' : 'system:default/s',
              },
            ],
          })),
        );
        const claims = [
          'group:default/a',
          ...Array.from({ length: 20 }, (_, i) => `group:default/other-${i}`),
        ];
        const catalog = new AuthorizedEntitiesCatalog(
          inner,
          mockServices.permissions.mock({
            authorizeConditional: async () => [
              {
                result: AuthorizeResult.CONDITIONAL,
                pluginId: 'catalog',
                resourceType: 'catalog-entity',
                conditions: {
                  rule: 'IS_ENTITY_OWNER',
                  resourceType: 'catalog-entity',
                  params: { claims },
                },
              },
            ],
          }),
          () => ({ key: 'relations.ownedBy', values: claims }),
        );

        // Collects the form of the long list in each page's main query
        const sqls: string[] = [];
        const onQuery = (q: { sql: string }) => sqls.push(q.sql);
        // Whether each page's list query sorts its matches after matching,
        // by ordering on an expression rather than the sort field itself
        const sortsAfter: boolean[] = [];
        const forms = () => {
          for (const sql of sqls.filter(q => q.includes('order by'))) {
            sortsAfter.push(
              sql.includes(`order by ("filtered"."value" || '')`),
            );
          }
          const result = sqls
            .filter(sql => sql.includes('final_entities'))
            .map(sql => {
              if (sql.includes('in_set_')) {
                return 'join';
              }
              return sql.includes('"entity_id" in (select') ? 'in' : 'row';
            });
          sqls.length = 0;
          return result;
        };

        knex.on('query', onQuery);
        try {
          const names: string[][] = [];
          const pageForms: string[][] = [];
          let response = await catalog.queryEntities({
            filter: { 'relations.partOf': 'system:default/s' },
            orderFields: [{ field: 'metadata.name', order: 'asc' }],
            limit: 2,
            credentials: mockCredentials.none(),
          });
          for (;;) {
            names.push(
              entitiesResponseToObjects(response.items).map(
                e => e!.metadata.name,
              ),
            );
            pageForms.push(forms());
            if (!response.pageInfo.nextCursor) {
              break;
            }
            response = await catalog.queryEntities({
              cursor: response.pageInfo.nextCursor,
              limit: 2,
              credentials: mockCredentials.none(),
            });
          }

          expect(names).toEqual([['a', 'c'], ['d']]);
          // The partOf condition is narrower than the list on every page
          expect(pageForms.flat()).not.toContain('join');
          expect(pageForms.flat().includes('in')).toBe(
            databaseId.startsWith('POSTGRES'),
          );
          // The list is a direct condition, so on PostgreSQL every page sorts
          // its matches instead of walking the index of the sort field
          expect(sortsAfter).toHaveLength(2);
          expect(sortsAfter).toEqual(
            Array(2).fill(databaseId.startsWith('POSTGRES')),
          );

          // The same holds in descending order and when fetching backwards,
          // where the order is inverted in the query and the rows reversed
          sortsAfter.length = 0;
          const first = await catalog.queryEntities({
            filter: { 'relations.partOf': 'system:default/s' },
            orderFields: [{ field: 'metadata.name', order: 'desc' }],
            limit: 2,
            credentials: mockCredentials.none(),
          });
          const second = await catalog.queryEntities({
            cursor: first.pageInfo.nextCursor!,
            limit: 2,
            credentials: mockCredentials.none(),
          });
          const back = await catalog.queryEntities({
            cursor: second.pageInfo.prevCursor!,
            limit: 2,
            credentials: mockCredentials.none(),
          });
          forms();
          expect(
            [first, second, back].map(r =>
              entitiesResponseToObjects(r.items).map(e => e!.metadata.name),
            ),
          ).toEqual([['d', 'c'], ['a'], ['d', 'c']]);
          expect(second.pageInfo.nextCursor).toBeUndefined();
          expect(sortsAfter).toEqual(
            Array(3).fill(databaseId.startsWith('POSTGRES')),
          );
        } finally {
          knex.removeListener('query', onQuery);
        }
      });

      it('filters with both filter and query combined', async () => {
        const catalog = await setupFacetsCatalog([
          {
            apiVersion: 'a',
            kind: 'Component',
            metadata: { name: 'one' },
            spec: { type: 'service' },
          },
          {
            apiVersion: 'a',
            kind: 'Component',
            metadata: { name: 'two' },
            spec: { type: 'library' },
          },
          {
            apiVersion: 'a',
            kind: 'API',
            metadata: { name: 'three' },
            spec: { type: 'openapi' },
          },
        ]);

        await expect(
          catalog.facets({
            facets: ['spec.type'],
            filter: {
              $all: [{ kind: 'component' }, { 'metadata.name': 'one' }],
            },
            credentials: mockCredentials.none(),
          }),
        ).resolves.toEqual({
          facets: {
            'spec.type': [{ value: 'service', count: 1 }],
          },
        });
      });
    });
  },
);

function entityFrom(
  name: string,
  {
    uid,
    namespace,
    title,
    kind = 'k',
  }: { uid?: string; namespace?: string; title?: string; kind?: string } = {},
) {
  return {
    apiVersion: 'a',
    kind,
    metadata: {
      name,
      ...(!!namespace && { namespace }),
      ...(!!uid && { uid }),
      ...(!!title && { title }),
    },
    spec: { should_include_this: 'yes' },
  };
}
