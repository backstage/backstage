/*
 * Copyright 2020 The Backstage Authors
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
import { EventParams, EventsService } from '@backstage/plugin-events-node';
import { Knex } from 'knex';
import { applyDatabaseMigrations } from '../../database/migrations';
import { EntityChangeEventPublisher } from './EntityChangeEventPublisher';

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

describe('EntityChangeEventPublisher', () => {
  it.each(databases.eachSupportedId())(
    'publishes changes after the starting position, %p',
    async databaseId => {
      const knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
      await setUpGenerations(
        knex,
        [{ ref: 'k:ns/existing', generation: '9007199254740993' }],
        '9007199254740993',
      );

      const published: EventParams[] = [];
      let fail = false;
      const events = {
        publish: jest.fn(async (params: EventParams) => {
          if (fail) {
            throw new Error('unavailable');
          }
          published.push(params);
        }),
      } as unknown as EventsService;
      const publisher = new EntityChangeEventPublisher({
        knex,
        events,
        logger: mockServices.logger.mock(),
        batchSize: 1,
      });

      // The first run starts at the current position, without publishing
      // existing entities
      await publisher.run();
      expect(published).toEqual([]);
      expect(await knex('catalog_generation_cursors').select('name')).toEqual([
        { name: 'entity-change-events' },
      ]);

      await setUpGenerations(
        knex,
        [
          { ref: 'k:ns/a', generation: '9007199254740994' },
          { ref: 'k:ns/b', generation: '9007199254740995', deleted: true },
        ],
        '9007199254740995',
      );

      // A failed publish leaves the position, so the changes are published
      // again by the next run
      fail = true;
      await expect(publisher.run()).rejects.toThrow('unavailable');
      fail = false;

      await publisher.run();
      expect(published).toEqual([
        {
          topic: 'experimental.catalog.entity.changes',
          eventPayload: {
            entityRef: 'k:ns/a',
            generation: '9007199254740994',
            deleted: false,
          },
        },
        {
          topic: 'experimental.catalog.entity.changes',
          eventPayload: {
            entityRef: 'k:ns/b',
            generation: '9007199254740995',
            deleted: true,
          },
        },
      ]);

      await publisher.run();
      expect(published).toHaveLength(2);
    },
  );
});
