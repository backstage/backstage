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

import { mockServices, TestDatabases } from '@backstage/backend-test-utils';
import { CatalogEntityChangesBatch } from '@backstage/plugin-catalog-node/alpha';
import { Knex } from 'knex';
import { applyDatabaseMigrations } from '../../database/migrations';
import { EntityChangesConsumerRunner } from './EntityChangesConsumerRunner';

jest.setTimeout(60_000);
const databases = TestDatabases.create();

/**
 * Inserts final rows and then sets their generations and the counter
 * directly, since the PostgreSQL trigger would otherwise assign its own.
 */
async function setUpGenerations(
  knex: Knex,
  rows: Array<{ ref: string; generation: string; deleted?: boolean }>,
  counter: string,
) {
  for (const row of rows) {
    await knex('final_entities').insert({
      entity_id: row.ref,
      entity_ref: row.ref,
      hash: 'h',
      final_entity: row.deleted ? null : '{}',
    });
    await knex('final_entities')
      .where('entity_ref', row.ref)
      .update({ generation: row.generation });
  }
  await knex('catalog_generation_counter').update({ generation: counter });
}

describe('EntityChangesConsumerRunner', () => {
  it.each(databases.eachSupportedId())(
    'hands out changes after the starting position, %p',
    async databaseId => {
      const knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
      await setUpGenerations(
        knex,
        [{ ref: 'k:ns/existing', generation: '9007199254740993' }],
        '9007199254740993',
      );

      const consumed: CatalogEntityChangesBatch[] = [];
      let fail = false;
      const createRunner = (id: string) =>
        new EntityChangesConsumerRunner({
          knex,
          logger: mockServices.logger.mock(),
          batchSize: 1,
          consumer: {
            id,
            consume: async batch => {
              if (fail) {
                throw new Error('unavailable');
              }
              consumed.push(batch);
            },
          },
        });
      const runner = createRunner('test');
      const signal = new AbortController().signal;

      // The position starts at the latest change, so existing entities
      // aren't handed out
      await runner.start();
      await runner.run(signal);
      expect(consumed).toEqual([]);

      await setUpGenerations(
        knex,
        [
          { ref: 'k:ns/a', generation: '9007199254740994' },
          { ref: 'k:ns/b', generation: '9007199254740995', deleted: true },
        ],
        '9007199254740995',
      );

      // Starting again, as another instance would, doesn't move the position
      await runner.start();

      // A failed batch leaves the position, so the changes are handed out
      // again by the next run
      fail = true;
      await expect(runner.run(signal)).rejects.toThrow('unavailable');
      fail = false;

      await runner.run(signal);
      expect(consumed).toEqual([
        { entityRefs: ['k:ns/a'] },
        { entityRefs: ['k:ns/b'] },
      ]);

      await runner.run(signal);
      expect(consumed).toHaveLength(2);

      // Each consumer has its own position, which starts at the latest change
      const other = createRunner('other');
      await other.start();
      await other.run(signal);
      expect(consumed).toHaveLength(2);
      expect(
        await knex('catalog_generation_cursors').select('name').orderBy('name'),
      ).toEqual([{ name: 'consumer:other' }, { name: 'consumer:test' }]);
    },
  );
});
