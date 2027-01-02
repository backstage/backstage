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
import { Knex } from 'knex';
import { DateTime } from 'luxon';
import { timestampToDateTime } from '../../conversion';
import { applyDatabaseMigrations } from '../../migrations';
import { getProcessableEntities } from './getProcessableEntities';

jest.setTimeout(60_000);

const databases = TestDatabases.create();

describe.each(databases.eachSupportedId())(
  'getProcessableEntities, %p',
  databaseId => {
    let knex: Knex;
    const due = '2021-04-01 13:37:00';
    const candidate = (id: string, nextUpdateAt = due) => ({
      source_type: 'provider',
      source_key: 'provider',
      entity_id: id,
      entity_ref: `location:default/${id}`,
      unprocessed_entity: JSON.stringify({
        kind: 'Location',
        apiVersion: 'v1',
        metadata: { name: id },
      }),
      errors: '[]',
      next_update_at: nextUpdateAt,
      last_discovery_at: due,
    });

    beforeEach(async () => {
      knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
    });

    it('claims the oldest due candidates first, up to the batch size', async () => {
      await knex('refresh_state').insert([
        candidate('later'),
        candidate('future', '2099-01-01 00:00:00'),
        candidate('first', '2019-01-01 23:00:00'),
      ]);
      await knex.transaction(async tx => {
        const claim = () =>
          getProcessableEntities({
            knex: tx,
            intervalSeconds: 100,
            processBatchSize: 1,
          });
        expect((await claim()).items).toMatchObject([
          {
            id: 'first',
            entityRef: 'location:default/first',
            unprocessedEntity: { metadata: { name: 'first' } },
          },
        ]);
        expect((await claim()).items).toMatchObject([{ id: 'later' }]);
        await expect(claim()).resolves.toEqual({ items: [] });
      });
    });

    if (databaseId !== 'SQLITE_3') {
      it('skips a concurrent claim and rolls back the schedule without changing the revision', async () => {
        await knex('refresh_state').insert(candidate('locked'));
        const claim = (db: Knex) =>
          getProcessableEntities({
            knex: db,
            intervalSeconds: 100,
            processBatchSize: 1,
          });
        const tx = await knex.transaction();
        try {
          expect((await claim(tx)).items[0].processingRevision).toBe('0');
          await expect(claim(knex)).resolves.toEqual({ items: [] });
        } finally {
          await tx.rollback();
        }
        expect((await claim(knex)).items[0].processingRevision).toBe('0');
      });
    }

    it('returns the original schedule and commits the supplied interval', async () => {
      await knex('refresh_state').insert(candidate('scheduled'));
      const before = DateTime.local();
      const { items } = await getProcessableEntities({
        knex,
        intervalSeconds: 100,
        processBatchSize: 1,
      });
      const row = await knex('refresh_state').first();
      const next = timestampToDateTime(row.next_update_at);
      expect(items[0].nextUpdateAt.year).toBe(2021);
      expect(next.diff(before, 'seconds').seconds).toBeGreaterThanOrEqual(99);
      expect(
        next.diff(DateTime.local(), 'seconds').seconds,
      ).toBeLessThanOrEqual(101);
    });
  },
);
