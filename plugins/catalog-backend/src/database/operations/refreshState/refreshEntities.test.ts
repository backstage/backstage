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
import { NotFoundError } from '@backstage/errors';
import { Knex } from 'knex';
import { applyDatabaseMigrations } from '../../migrations';
import { DbRefreshStateRow } from '../../tables';
import { refreshEntities } from './refreshEntities';

jest.setTimeout(60_000);

const databases = TestDatabases.create();

describe.each(databases.eachSupportedId())(
  'refreshEntities, %p',
  databaseId => {
    let knex: Knex;

    beforeEach(async () => {
      knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
    });

    let nextId = 1;
    function makeEntity(ref: string) {
      return {
        entity_id: String(nextId++),
        entity_ref: ref,
        source_type: 'provider' as const,
        source_key: 'test',
        unprocessed_entity: JSON.stringify({
          kind: 'Location',
          apiVersion: '1.0.0',
          metadata: {
            name: 'xyz',
          },
        }),
        errors: '[]',
        next_update_at: '2019-01-01 23:00:00',
        last_discovery_at: '2021-04-01 13:37:00',
      };
    }

    it('rejects an unknown entity with its normalized ref', async () => {
      await expect(
        knex.transaction(tx =>
          refreshEntities({ tx, entityRef: 'Component:default/Missing' }),
        ),
      ).rejects.toThrow(
        new NotFoundError('Entity component:default/missing not found'),
      );
    });

    it('rejects a missing parent for a non-orphan candidate', async () => {
      const entityRef = 'component:default/child';
      await knex('refresh_state').insert({
        ...makeEntity(entityRef),
        source_type: 'entity',
        source_key: 'missing',
      });

      await expect(
        knex.transaction(tx => refreshEntities({ tx, entityRef })),
      ).rejects.toThrow(
        new NotFoundError(
          `Entity ${entityRef} has a broken parent reference chain at missing`,
        ),
      );
    });

    it('increments only the requested entity revision on every refresh', async () => {
      await knex<DbRefreshStateRow>('refresh_state').insert([
        makeEntity('component:default/a'),
        makeEntity('component:default/b'),
      ]);

      await knex.transaction(async tx => {
        await refreshEntities({ tx, entityRef: 'Component:default/A' });
        await refreshEntities({ tx, entityRef: 'component:default/a' });
      });

      const revisions = await knex('refresh_state')
        .orderBy('entity_ref')
        .pluck('processing_revision');
      expect(revisions.map(Number)).toEqual([2, 0]);
    });

    it('refreshes a wide level of parents and their children once each', async () => {
      const entityRef = 'component:default/shared';
      const parents = Array.from({ length: 501 }, (_, i) =>
        makeEntity(`location:default/parent-${i}`),
      );
      const children = parents.map(parent => ({
        ...makeEntity(entityRef),
        source_type: 'entity',
        source_key: parent.entity_id,
      }));
      await knex.batchInsert('refresh_state', [...parents, ...children], 50);
      const bindings: number[] = [];
      await knex.transaction(async tx => {
        tx.on('query', query => {
          if (query.sql.includes('refresh_state'))
            bindings.push(query.bindings.length);
        });
        await refreshEntities({ tx, entityRef });
      });
      // One ref lookup, then 501 parents to read and 1,002 candidates to update.
      expect(bindings).toEqual(
        databaseId.startsWith('POSTGRES')
          ? [1, 1, 1]
          : [1, 500, 1, 500, 500, 2],
      );
      expect(
        await knex('refresh_state')
          .where({ processing_revision: 1 })
          .pluck('entity_id'),
      ).toHaveLength(1002);
    });

    it('allows the full 32 ancestors without counting the requested candidate', async () => {
      const rows = Array.from({ length: 33 }, (_, i) =>
        makeEntity(`location:default/l${i}`),
      );
      await knex('refresh_state').insert(
        rows.map((row, i) =>
          i === 0
            ? row
            : {
                ...row,
                source_type: 'entity',
                source_key: rows[i - 1].entity_id,
              },
        ),
      );
      await knex.transaction(tx =>
        refreshEntities({ tx, entityRef: rows[32].entity_ref }),
      );
      const revisions = await knex('refresh_state').pluck(
        'processing_revision',
      );
      expect(revisions.map(Number)).toEqual(rows.map(() => 1));
    });

    it('can refresh a retained orphan whose original parent is gone', async () => {
      const orphan = makeEntity('component:default/orphan');
      await knex('refresh_state').insert({
        ...orphan,
        source_type: 'entity',
        source_key: 'missing',
        orphan: true,
      });
      await knex.transaction(tx =>
        refreshEntities({ tx, entityRef: orphan.entity_ref }),
      );
      const revisions = await knex('refresh_state').pluck(
        'processing_revision',
      );
      expect(revisions.map(Number)).toEqual([1]);
    });

    it('refreshes both ownership chains and their shared ancestor exactly once', async () => {
      const root = makeEntity('location:default/root');
      const ref = 'component:default/shared';
      const parents = ['a', 'b'].map(name => ({
        ...makeEntity(`location:default/${name}`),
        source_type: 'entity',
        source_key: root.entity_id,
      }));
      await knex('refresh_state').insert([
        root,
        ...parents,
        ...parents.map(parent => ({
          ...makeEntity(ref),
          source_type: 'entity',
          source_key: parent.entity_id,
        })),
      ]);
      await knex.transaction(tx => refreshEntities({ tx, entityRef: ref }));
      const revisions = await knex('refresh_state').pluck(
        'processing_revision',
      );
      expect(revisions.map(Number)).toEqual([1, 1, 1, 1, 1]);
    });

    it('follows exact parent IDs instead of cached ancestor refs', async () => {
      const grandparent = makeEntity('location:default/root-2');
      const parent = makeEntity('location:default/root-1');
      await knex<DbRefreshStateRow>('refresh_state').insert([
        { ...makeEntity('location:default/stale'), ancestor_chain: '[]' },
        { ...grandparent, ancestor_chain: '[]' },
        {
          ...parent,
          source_type: 'entity',
          source_key: grandparent.entity_id,
          ancestor_chain: JSON.stringify([grandparent.entity_ref]),
        },
        {
          ...makeEntity('component:default/foobar'),
          source_type: 'entity',
          source_key: parent.entity_id,
          ancestor_chain: JSON.stringify([
            parent.entity_ref,
            'location:default/stale',
          ]),
        },
      ]);

      await knex.transaction(tx =>
        refreshEntities({ tx, entityRef: 'component:default/foobar' }),
      );
      const refreshed = await knex('refresh_state')
        .where('processing_revision', 1)
        .orderBy('entity_ref')
        .pluck('entity_ref');
      expect(refreshed).toEqual([
        'component:default/foobar',
        parent.entity_ref,
        grandparent.entity_ref,
      ]);
    });
  },
);
