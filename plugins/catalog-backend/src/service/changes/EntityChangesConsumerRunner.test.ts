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
import { HumanDuration } from '@backstage/types';
import { Knex } from 'knex';
import { applyDatabaseMigrations } from '../../database/migrations';
import * as readGenerationChangesModule from '../../database/operations/changes/readGenerationChanges';
import { EntityChangesConsumerRunner } from './EntityChangesConsumerRunner';

jest.mock('../../database/operations/changes/readGenerationChanges', () => {
  const actual = jest.requireActual(
    '../../database/operations/changes/readGenerationChanges',
  );
  return {
    ...actual,
    readGenerationChanges: jest.fn(actual.readGenerationChanges),
  };
});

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

  it.each(databases.eachSupportedId())(
    'stops in time, and keeps the position safe when runs overlap, %p',
    async databaseId => {
      const knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
      await setUpGenerations(knex, [], '1');

      const readPosition = async () =>
        String((await knex('catalog_generation_cursors').first()).generation);
      const logger = mockServices.logger.mock();
      const consume = jest.fn();
      const createRunner = (options?: {
        runBudget?: { milliseconds: number };
      }) =>
        new EntityChangesConsumerRunner({
          knex,
          logger,
          batchSize: 1,
          consumer: { id: 'test', consume },
          ...options,
        });

      await createRunner().start();
      await setUpGenerations(
        knex,
        [
          { ref: 'k:ns/a', generation: '2' },
          { ref: 'k:ns/b', generation: '3' },
        ],
        '3',
      );

      // A run that is aborted while reading doesn't call the consumer
      const cancelled = new AbortController();
      jest
        .mocked(readGenerationChangesModule.readGenerationChanges)
        .mockImplementationOnce(async (...args) => {
          cancelled.abort();
          return jest
            .requireActual(
              '../../database/operations/changes/readGenerationChanges',
            )
            .readGenerationChanges(...args);
        });
      await expect(createRunner().run(cancelled.signal)).rejects.toThrow();
      expect(consume).not.toHaveBeenCalled();
      expect(await readPosition()).toBe('1');

      // When the run's signal aborts, the run gives up on the call even if
      // the consumer ignores the signal, and the position stays
      const aborted = new AbortController();
      consume.mockImplementationOnce(async () => {
        aborted.abort(new Error('timed out'));
        await new Promise(() => {});
      });
      await expect(createRunner().run(aborted.signal)).rejects.toThrow(
        'timed out',
      );
      expect(await readPosition()).toBe('1');
      // Aborts aren't counted as failures
      expect(
        Number(
          (await knex('catalog_generation_cursors').first()).failure_count,
        ),
      ).toBe(0);

      // When a call outlives its run's lock and another run moves the
      // position meanwhile, the first run stops without moving it back
      let release: () => void = () => {};
      consume.mockImplementationOnce(
        () => new Promise<void>(resolve => (release = resolve)),
      );
      const slow = createRunner().run(new AbortController().signal);
      await new Promise<void>(resolve => {
        const check = () =>
          consume.mock.calls.length === 2 ? resolve() : setTimeout(check, 5);
        check();
      });
      await createRunner().run(new AbortController().signal);
      expect(await readPosition()).toBe('3');
      release();
      await slow;
      expect(logger.warn).toHaveBeenCalledWith(
        "Stopped handing out entity changes to 'test', since another run moved its position",
      );
      expect(await readPosition()).toBe('3');

      // A run stops starting batches once its time budget is spent
      consume.mockClear();
      await setUpGenerations(
        knex,
        [
          { ref: 'k:ns/c', generation: '4' },
          { ref: 'k:ns/d', generation: '5' },
        ],
        '5',
      );
      await createRunner({ runBudget: { milliseconds: 0 } }).run(
        new AbortController().signal,
      );
      expect(consume.mock.calls.map(call => call[0])).toEqual([
        { entityRefs: ['k:ns/c'] },
      ]);
      expect(await readPosition()).toBe('4');
    },
  );

  it.each(databases.eachSupportedId())(
    'backs off after failures, %p',
    async databaseId => {
      const knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
      await setUpGenerations(knex, [], '1');

      const readCursor = async () => {
        const row = await knex('catalog_generation_cursors').first();
        return {
          generation: String(row.generation),
          failureCount: Number(row.failure_count),
        };
      };
      const consume = jest.fn(async (): Promise<void> => {
        throw new Error('unavailable');
      });
      const createRunner = (backoff: HumanDuration[], batchSize?: number) =>
        new EntityChangesConsumerRunner({
          knex,
          logger: mockServices.logger.mock(),
          consumer: { id: 'test', consume },
          backoff,
          batchSize,
        });
      const quick = [{ milliseconds: 1 }];

      await createRunner(quick).start();
      await setUpGenerations(knex, [{ ref: 'k:ns/a', generation: '2' }], '2');

      // Failures are counted, and the errors still reach the scheduler
      const signal = new AbortController().signal;
      await expect(createRunner(quick).run(signal)).rejects.toThrow(
        'unavailable',
      );
      await expect(createRunner(quick).run(signal)).rejects.toThrow(
        'unavailable',
      );
      expect(await readCursor()).toEqual({ generation: '1', failureCount: 2 });

      // A run waits according to the failures before reading, and an abort
      // while waiting ends the run without calling the consumer
      const waiting = new AbortController();
      const run = createRunner([{ milliseconds: 1 }, { minutes: 10 }]).run(
        waiting.signal,
      );
      await new Promise(resolve => setTimeout(resolve, 50));
      waiting.abort();
      await expect(run).rejects.toThrow();
      expect(consume).toHaveBeenCalledTimes(2);

      // The count is capped
      await knex('catalog_generation_cursors').update({ failure_count: 1000 });
      await expect(createRunner(quick).run(signal)).rejects.toThrow(
        'unavailable',
      );
      expect((await readCursor()).failureCount).toBe(1000);

      // A run whose position was moved by another run leaves the other run's
      // failures alone
      await knex('catalog_generation_cursors').update({ failure_count: 1 });
      await setUpGenerations(knex, [{ ref: 'k:ns/b', generation: '3' }], '3');
      let release: () => void = () => {};
      consume
        .mockImplementationOnce(
          () => new Promise<void>(resolve => (release = resolve)),
        )
        .mockResolvedValueOnce(undefined);
      const slow = createRunner(quick, 1).run(signal);
      await new Promise<void>(resolve => {
        const check = () =>
          consume.mock.calls.length === 4 ? resolve() : setTimeout(check, 5);
        check();
      });
      // The other run moves past 'a', and then fails on 'b'
      await expect(createRunner(quick, 1).run(signal)).rejects.toThrow(
        'unavailable',
      );
      expect(await readCursor()).toEqual({ generation: '2', failureCount: 1 });
      release();
      await slow;
      expect(await readCursor()).toEqual({ generation: '2', failureCount: 1 });

      // A failure that is recorded after another run moved the position
      // doesn't count against the newer position
      let fail: (error: Error) => void = () => {};
      consume.mockImplementationOnce(
        () => new Promise<void>((_, reject) => (fail = reject)),
      );
      await knex('catalog_generation_cursors').update({ failure_count: 0 });
      const late = createRunner(quick).run(signal);
      await new Promise<void>(resolve => {
        const check = () =>
          consume.mock.calls.length === 7 ? resolve() : setTimeout(check, 5);
        check();
      });
      consume.mockResolvedValueOnce(undefined);
      await createRunner(quick).run(signal);
      expect(await readCursor()).toEqual({ generation: '3', failureCount: 0 });
      fail(new Error('unavailable'));
      await expect(late).rejects.toThrow('unavailable');
      expect(await readCursor()).toEqual({ generation: '3', failureCount: 0 });

      // A success resets the count
      await setUpGenerations(knex, [{ ref: 'k:ns/c', generation: '4' }], '4');
      await knex('catalog_generation_cursors').update({ failure_count: 2 });
      consume.mockResolvedValueOnce(undefined);
      await createRunner(quick).run(signal);
      expect(await readCursor()).toEqual({ generation: '4', failureCount: 0 });
    },
  );
});
