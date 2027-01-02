/*
 * Copyright 2023 The Backstage Authors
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
import { applyDatabaseMigrations } from '../../migrations';
import { deleteOrphanedEntities } from './deleteOrphanedEntities';

jest.setTimeout(60_000);

const databases = TestDatabases.create();

describe.each(databases.eachSupportedId())(
  'deleteOrphanedEntities, %p',
  databaseId => {
    it.each(['root', 'transaction'])(
      'deletes flagged orphans and their descendants with a %s Knex instance',
      async mode => {
        const knex = await databases.init(databaseId);
        await applyDatabaseMigrations(knex);
        const candidate = {
          unprocessed_entity: '{}',
          errors: '[]',
          next_update_at: '2021-04-01 13:37:00',
          last_discovery_at: '2021-04-01 13:37:00',
        };
        await knex('refresh_state').insert([
          {
            ...candidate,
            entity_id: 'id-A',
            entity_ref: 'A',
            source_type: 'unknown',
            source_key: 'id-A',
            orphan: true,
          },
          {
            ...candidate,
            entity_id: 'id-B',
            entity_ref: 'B',
            source_type: 'entity',
            source_key: 'id-A',
            orphan: false,
          },
          {
            ...candidate,
            entity_id: 'id-C',
            entity_ref: 'C',
            source_type: 'provider',
            source_key: 'P',
            orphan: false,
          },
        ]);
        await knex('relations').insert({
          originating_entity_id: 'id-B',
          source_entity_ref: 'C',
          target_entity_ref: 'B',
          type: 'fake',
        });
        const count =
          mode === 'root'
            ? await deleteOrphanedEntities({ knex })
            : await knex.transaction(tx =>
                deleteOrphanedEntities({ knex: tx }),
              );
        expect(count).toBe(2);
        await expect(
          knex('refresh_state').pluck('entity_ref'),
        ).resolves.toEqual(['C']);
        await expect(
          knex('stitch_queue').orderBy('entity_ref').pluck('entity_ref'),
        ).resolves.toEqual(['A', 'B', 'C']);
        await expect(deleteOrphanedEntities({ knex })).resolves.toBe(0);
      },
    );
  },
);
