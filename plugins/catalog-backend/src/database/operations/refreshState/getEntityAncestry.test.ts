/*
 * Copyright 2027 The Backstage Authors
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

import { TestDatabases } from '@backstage/backend-test-utils';
import { Entity, stringifyEntityRef } from '@backstage/catalog-model';
import { Knex } from 'knex';
import { randomUUID as uuid } from 'node:crypto';
import { applyDatabaseMigrations } from '../../migrations';
import { DbFinalEntitiesRow, DbRefreshStateRow } from '../../tables';
import { getEntityAncestry } from './getEntityAncestry';

jest.setTimeout(60_000);

const databases = TestDatabases.create();

describe.each(databases.eachSupportedId())(
  'getEntityAncestry, %p',
  databaseId => {
    let knex: Knex;

    beforeEach(async () => {
      knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
    });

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

      return id;
    }

    it('follows published parents to the top of the chain', async () => {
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

      const result = await getEntityAncestry({
        knex,
        rootRef: 'k:default/root',
      });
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
      const result = await getEntityAncestry({
        knex,
        rootRef: 'k:default/child',
      });
      expect(result.items).toEqual([{ entity: child, parentEntityRefs: [] }]);
    });

    it('should throw error if the entity does not exist', async () => {
      await expect(() =>
        getEntityAncestry({ knex, rootRef: 'k:default/root' }),
      ).rejects.toThrow('No such entity k:default/root');
    });

    it('stops when the published parent belongs to another candidate', async () => {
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

      const initial = await getEntityAncestry({
        knex,
        rootRef: 'k:default/root',
      });
      expect(initial.items).toEqual([
        { entity: root, parentEntityRefs: ['k:default/parent'] },
        { entity: parent, parentEntityRefs: [] },
      ]);
      await knex('final_entities')
        .where('entity_id', parentId)
        .update({ winner_candidate_id: otherParent });
      const result = await getEntityAncestry({
        knex,
        rootRef: 'k:default/root',
      });
      expect(result.items).toEqual([{ entity: root, parentEntityRefs: [] }]);
    });
  },
);
