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
import { markForStitching } from './markForStitching';
import { DbRefreshStateRow, DbStitchQueueRow } from '../../tables';
import { retryOnDeadlock } from '../../util';

jest.setTimeout(60_000);

const databases = TestDatabases.create();

it.each(databases.eachSupportedId())(
  'marks the right rows %p',
  async databaseId => {
    const knex = await databases.init(databaseId);
    await applyDatabaseMigrations(knex);

    await knex<DbRefreshStateRow>('refresh_state').insert([
      {
        entity_id: '1',
        entity_ref: 'k:ns/one',
        source_type: 'provider',
        source_key: 'test',
        unprocessed_entity: '{}',
        processed_entity: '{}',
        errors: '[]',
        next_update_at: knex.fn.now(),
        last_discovery_at: knex.fn.now(),
      },
      {
        entity_id: '2',
        entity_ref: 'k:ns/two',
        source_type: 'provider',
        source_key: 'test',
        unprocessed_entity: '{}',
        processed_entity: '{}',
        errors: '[]',
        next_update_at: knex.fn.now(),
        last_discovery_at: knex.fn.now(),
      },
      {
        entity_id: '3',
        entity_ref: 'k:ns/three',
        source_type: 'provider',
        source_key: 'test',
        unprocessed_entity: '{}',
        processed_entity: '{}',
        errors: '[]',
        next_update_at: knex.fn.now(),
        last_discovery_at: knex.fn.now(),
      },
      {
        entity_id: '4',
        entity_ref: 'k:ns/four',
        source_type: 'provider',
        source_key: 'test',
        unprocessed_entity: '{}',
        processed_entity: '{}',
        errors: '[]',
        next_update_at: knex.fn.now(),
        last_discovery_at: knex.fn.now(),
      },
    ]);
    // Entity 4 has an existing stitch_queue row with old stitch data
    await knex<DbStitchQueueRow>('stitch_queue').insert([
      {
        entity_ref: 'k:ns/four',
        stitch_ticket: 'old',
        next_stitch_at: '1971-01-01T00:00:00.000',
      },
    ]);

    async function result() {
      return knex<DbStitchQueueRow>('stitch_queue')
        .select('entity_ref', 'next_stitch_at', 'stitch_ticket')
        .orderBy('entity_ref', 'asc');
    }

    // Initially only entity 4 has a stitch_queue row
    const original = await result();
    expect(original).toEqual([
      {
        entity_ref: 'k:ns/four',
        next_stitch_at: expect.anything(),
        stitch_ticket: 'old',
      },
    ]);

    // Calling with empty set should not create any new rows
    await markForStitching({
      knex,
      entityRefs: new Set(),
    });
    await expect(result()).resolves.toEqual([
      {
        entity_ref: 'k:ns/four',
        next_stitch_at: expect.anything(),
        stitch_ticket: 'old',
      },
    ]);

    // Mark entity 1 - should create a new stitch_queue row
    await markForStitching({
      knex,
      entityRefs: new Set(['k:ns/one']),
    });
    await expect(result()).resolves.toEqual([
      {
        entity_ref: 'k:ns/four',
        next_stitch_at: expect.anything(),
        stitch_ticket: 'old',
      },
      {
        entity_ref: 'k:ns/one',
        next_stitch_at: expect.anything(),
        stitch_ticket: expect.anything(),
      },
    ]);

    // Mark entity 2 - should create another new stitch_queue row
    await markForStitching({
      knex,
      entityRefs: ['k:ns/two'],
    });
    await expect(result()).resolves.toEqual([
      {
        entity_ref: 'k:ns/four',
        next_stitch_at: expect.anything(),
        stitch_ticket: 'old',
      },
      {
        entity_ref: 'k:ns/one',
        next_stitch_at: expect.anything(),
        stitch_ticket: expect.anything(),
      },
      {
        entity_ref: 'k:ns/two',
        next_stitch_at: expect.anything(),
        stitch_ticket: expect.anything(),
      },
    ]);

    // Both candidates for three must enqueue a single ref in this upsert.
    await knex<DbRefreshStateRow>('refresh_state').insert({
      entity_id: '5',
      entity_ref: 'k:ns/three',
      source_type: 'provider',
      source_key: 'second',
      unprocessed_entity: '{}',
      errors: '[]',
      next_update_at: knex.fn.now(),
      last_discovery_at: knex.fn.now(),
    });
    await markForStitching({
      knex,
      entityIds: ['3', '4', '5'],
    });
    await expect(result()).resolves.toEqual([
      {
        entity_ref: 'k:ns/four',
        next_stitch_at: expect.anything(),
        stitch_ticket: expect.anything(),
      },
      {
        entity_ref: 'k:ns/one',
        next_stitch_at: expect.anything(),
        stitch_ticket: expect.anything(),
      },
      {
        entity_ref: 'k:ns/three',
        next_stitch_at: expect.anything(),
        stitch_ticket: expect.anything(),
      },
      {
        entity_ref: 'k:ns/two',
        next_stitch_at: expect.anything(),
        stitch_ticket: expect.anything(),
      },
    ]);

    // Entity 4's ticket should have been updated (was 'old', now something else)
    const final = await result();
    const entity4Final = final.find(r => r.entity_ref === 'k:ns/four');
    expect(entity4Final?.stitch_ticket).not.toEqual('old');
  },
);

describe.each(databases.eachSupportedId())(
  'stitch enqueue deadlock recovery, %p',
  databaseId => {
    // SQLite has no concurrent row-locking transactions to exercise here.
    if (databaseId === 'SQLITE_3') {
      return;
    }
    it('retries the whole transaction after a deadlock', async () => {
      const knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);

      const entityRefs = ['k:ns/entity-a', 'k:ns/entity-b'];

      await knex<DbRefreshStateRow>('refresh_state').insert(
        entityRefs.map((ref, i) => ({
          entity_id: `${i + 1}`,
          entity_ref: ref,
          source_type: 'provider' as const,
          source_key: 'test',
          unprocessed_entity: '{}',
          processed_entity: '{}',
          errors: '[]',
          next_update_at: knex.fn.now(),
          last_discovery_at: knex.fn.now(),
        })),
      );

      // Use existing rows to avoid making MySQL gap locks part of the test.
      await knex<DbStitchQueueRow>('stitch_queue').insert(
        entityRefs.map(ref => ({
          entity_ref: ref,
          stitch_ticket: 'old-ticket',
          next_stitch_at: knex.fn.now(),
        })),
      );

      let releaseFirstAttempts!: () => void;
      const firstAttemptsReady = new Promise<void>(resolve => {
        releaseFirstAttempts = resolve;
      });
      let arrivals = 0;
      const attempts = [0, 0];
      const committedTickets: string[] = [];
      const run = (index: number) =>
        retryOnDeadlock(
          () =>
            knex.transaction(async trx => {
              attempts[index]++;
              await markForStitching({
                knex: trx,
                entityRefs: [entityRefs[index]],
              });

              // Both first attempts hold different row locks before requesting
              // each other's row. The retry skips this barrier so the surviving
              // transaction can commit and release its locks.
              if (attempts[index] === 1) {
                arrivals++;
                if (arrivals === 2) {
                  releaseFirstAttempts();
                }
                await firstAttemptsReady;
              }

              // Save the first write's ticket so the final rows prove that the
              // retried attempt persisted both of its enqueue requests.
              const firstRow = await trx<DbStitchQueueRow>('stitch_queue')
                .where({ entity_ref: entityRefs[index] })
                .first();
              await markForStitching({
                knex: trx,
                entityRefs: [entityRefs[1 - index]],
              });
              return firstRow!.stitch_ticket!;
            }),
          knex,
        ).then(ticket => {
          committedTickets[index] = ticket;
        });

      const results = await Promise.allSettled([run(0), run(1)]);
      expect(results).toEqual([
        { status: 'fulfilled', value: undefined },
        { status: 'fulfilled', value: undefined },
      ]);
      expect(attempts.slice().sort()).toEqual([1, 2]);

      const finalState = await knex<DbStitchQueueRow>('stitch_queue')
        .select('entity_ref', 'next_stitch_at', 'stitch_ticket')
        .orderBy('entity_ref');

      expect(finalState.map(row => row.entity_ref)).toEqual(entityRefs);
      const retriedIndex = attempts.indexOf(2);
      expect(finalState[retriedIndex].stitch_ticket).toBe(
        committedTickets[retriedIndex],
      );
      finalState.forEach(row => {
        expect(row.next_stitch_at).not.toBeNull();
        expect(row.stitch_ticket).not.toBeNull();
        expect(row.stitch_ticket).not.toBe('old-ticket');
      });
      expect(finalState[1 - retriedIndex].stitch_ticket).not.toBe(
        committedTickets[1 - retriedIndex],
      );
    });
  },
);

describe.each(databases.eachSupportedId())(
  'stitch queue overlap prevention, %p',
  databaseId => {
    it('does not overwrite next_stitch_at when a stitch is in progress', async () => {
      const knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);

      // Simulate a claimed entry: next_stitch_at far in the future
      const futureTimestamp = '2099-01-01T00:00:00.000';
      await knex<DbStitchQueueRow>('stitch_queue').insert({
        entity_ref: 'k:ns/target',
        stitch_ticket: 'in-progress-ticket',
        next_stitch_at: futureTimestamp,
      });
      const before = await knex<DbStitchQueueRow>('stitch_queue')
        .where({ entity_ref: 'k:ns/target' })
        .first();

      // A new stitch request comes in while the stitch is in progress
      await markForStitching({ knex, entityRefs: ['k:ns/target'] });

      const [row] = await knex<DbStitchQueueRow>('stitch_queue').where(
        'entity_ref',
        'k:ns/target',
      );

      // Ticket should be updated (new stitch requested)
      expect(row.stitch_ticket).not.toBe('in-progress-ticket');
      // Timestamp should NOT be yanked back to now — the in-progress
      // worker's timeout must be respected
      expect(row.next_stitch_at).toEqual(before!.next_stitch_at);
    });

    it('sets next_stitch_at to now for new entries', async () => {
      const knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);

      await markForStitching({ knex, entityRefs: ['k:ns/brand-new'] });

      const [row] = await knex<DbStitchQueueRow>('stitch_queue').where(
        'entity_ref',
        'k:ns/brand-new',
      );

      expect(row.stitch_ticket).toBeDefined();
      const nextStitch = new Date(row.next_stitch_at as string);
      expect(nextStitch.getTime()).toBeLessThanOrEqual(Date.now() + 5000);
    });
  },
);
