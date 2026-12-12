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

import { TestDatabases } from '@backstage/backend-test-utils';
import { Knex } from 'knex';
import { applyDatabaseMigrations } from '../../migrations';
import { readGenerationChanges } from './readGenerationChanges';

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

describe('readGenerationChanges', () => {
  it.each(databases.eachSupportedId())(
    'reads changes in order without splitting generations, %p',
    async databaseId => {
      const knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
      await setUpGenerations(
        knex,
        [
          { ref: 'k:ns/a', generation: '9007199254740993' },
          { ref: 'k:ns/b', generation: '9007199254740994', deleted: true },
          { ref: 'k:ns/c', generation: '9007199254740994' },
          { ref: 'k:ns/d', generation: '9007199254740995' },
          { ref: 'k:ns/untracked', generation: null as unknown as string },
        ],
        '9007199254740996',
      );

      // A limit that falls inside a generation reads the rest of it
      const first = await readGenerationChanges(knex, {
        afterGeneration: '9007199254740992',
        limit: 2,
      });
      expect(first).toEqual({
        changes: [
          {
            entityRef: 'k:ns/a',
            generation: '9007199254740993',
            deleted: false,
          },
          {
            entityRef: 'k:ns/b',
            generation: '9007199254740994',
            deleted: true,
          },
          {
            entityRef: 'k:ns/c',
            generation: '9007199254740994',
            deleted: false,
          },
        ],
        nextGeneration: '9007199254740994',
        caughtUp: false,
      });

      // A short read moves to the counter, past generations with no rows
      const second = await readGenerationChanges(knex, {
        afterGeneration: first.nextGeneration,
        limit: 2,
      });
      expect(second).toEqual({
        changes: [
          {
            entityRef: 'k:ns/d',
            generation: '9007199254740995',
            deleted: false,
          },
        ],
        nextGeneration: '9007199254740996',
        caughtUp: true,
      });

      await expect(
        readGenerationChanges(knex, {
          afterGeneration: second.nextGeneration,
          limit: 2,
        }),
      ).resolves.toEqual({
        changes: [],
        nextGeneration: '9007199254740996',
        caughtUp: true,
      });
    },
  );
});
