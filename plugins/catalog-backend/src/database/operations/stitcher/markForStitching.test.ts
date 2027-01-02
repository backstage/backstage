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
import {
  applyStitchRequests,
  markForStitching,
  StitchPublicationSupersededError,
} from './markForStitching';
import { getDeferredStitchableEntities } from './getDeferredStitchableEntities';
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
        pending: false,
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
      entityRefs: ['k:ns/three', 'k:ns/three'],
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

    const request = await knex('stitch_queue')
      .where({ entity_ref: 'k:ns/four' })
      .first();
    expect(request.stitch_ticket).toBe('old');
    expect(Boolean(request.pending)).toBe(true);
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
          pending: false,
          next_stitch_at: knex.fn.now(),
        })),
      );

      let releaseFirstAttempts!: () => void;
      const firstAttemptsReady = new Promise<void>(resolve => {
        releaseFirstAttempts = resolve;
      });
      let arrivals = 0;
      const attempts = [0, 0];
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

              await markForStitching({
                knex: trx,
                entityRefs: [entityRefs[1 - index]],
              });
            }),
          knex,
        );

      const results = await Promise.allSettled([run(0), run(1)]);
      expect(results).toEqual([
        { status: 'fulfilled', value: undefined },
        { status: 'fulfilled', value: undefined },
      ]);
      expect(attempts.slice().sort()).toEqual([1, 2]);

      const finalState = await knex<DbStitchQueueRow>('stitch_queue')
        .select('entity_ref', 'next_stitch_at', 'stitch_ticket', 'pending')
        .orderBy('entity_ref');

      expect(finalState.map(row => row.entity_ref)).toEqual(entityRefs);
      for (const row of finalState) {
        expect(row.stitch_ticket).toBe('old-ticket');
        expect(Boolean(row.pending)).toBe(true);
      }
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
        pending: false,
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

      expect(row.stitch_ticket).toBe('in-progress-ticket');
      expect(Boolean(row.pending)).toBe(true);
      // Timestamp should NOT be yanked back to now — the in-progress
      // worker's timeout must be respected
      expect(row.next_stitch_at).toEqual(before!.next_stitch_at);
    });

    if (databaseId.startsWith('POSTGRES')) {
      it('waits for earlier peers before locking its own claim', async () => {
        const knex = await databases.init(databaseId);
        await applyDatabaseMigrations(knex);
        await markForStitching({ knex, entityRefs: ['b'] });
        const consume = await getDeferredStitchableEntities({
          knex,
          batchSize: 1,
          stitchTimeout: { minutes: 1 },
        });
        await markForStitching({ knex, entityRefs: ['a', 'c'] });
        const blocker = await knex.transaction();
        await blocker('stitch_queue').where({ entity_ref: 'a' }).forUpdate();
        const publication = knex.transaction(tx =>
          applyStitchRequests({ tx, consume, request: ['c', 'a'] }),
        );
        try {
          const deadline = Date.now() + 5000;
          let waiter;
          while (!waiter && Date.now() < deadline) {
            waiter = await blocker('pg_locks')
              .where({ granted: false })
              .whereRaw('pg_backend_pid() = ANY(pg_blocking_pids(pid))')
              .first('pid');
          }
          expect(waiter).toBeDefined();
          // A competing processing transaction holding a can still request b.
          expect(
            await blocker('stitch_queue')
              .whereIn('entity_ref', ['b', 'c'])
              .orderBy('entity_ref')
              .forUpdate()
              .skipLocked()
              .pluck('entity_ref'),
          ).toEqual(['b', 'c']);
          await markForStitching({ knex: blocker, entityRefs: ['a', 'b'] });
          await blocker.commit();
        } finally {
          if (!blocker.isCompleted()) await blocker.rollback();
          await expect(publication).rejects.toThrow(
            StitchPublicationSupersededError,
          );
        }
        expect(
          await knex('stitch_queue')
            .where({ pending: true })
            .orderBy('entity_ref')
            .pluck('entity_ref'),
        ).toEqual(['a', 'b', 'c']);
      });
    }

    it('retains an invalidation between members of the same publication batch', async () => {
      const knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
      await markForStitching({ knex, entityRefs: ['a', 'b'] });
      const consume = await getDeferredStitchableEntities({
        knex,
        batchSize: 2,
        stitchTimeout: { minutes: 1 },
      });
      expect(consume).toHaveLength(2);
      await knex.transaction(tx =>
        applyStitchRequests({ tx, consume, request: ['b', 'c', 'c'] }),
      );
      const fresh = await getDeferredStitchableEntities({
        knex,
        batchSize: 3,
        stitchTimeout: { minutes: 1 },
      });
      expect(fresh.map(c => c.entityRef).sort()).toEqual(['b', 'c']);
      expect(fresh[0].stitchTicket).not.toBe(consume[0].stitchTicket);
      await markForStitching({ knex, entityRefs: [fresh[1].entityRef] });
      const before = await knex('stitch_queue').orderBy('entity_ref');
      await expect(
        knex.transaction(tx =>
          applyStitchRequests({ tx, consume: fresh, request: ['a', 'd'] }),
        ),
      ).rejects.toThrow(StitchPublicationSupersededError);
      expect(await knex('stitch_queue').orderBy('entity_ref')).toEqual(before);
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
