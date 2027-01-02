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
import { Knex } from 'knex';
import { performance } from 'node:perf_hooks';
import { applyDatabaseMigrations } from '../../migrations';
import { deleteCandidates } from './deleteCandidates';

jest.setTimeout(60_000);

const databases = TestDatabases.create();

describe.each(databases.eachSupportedId())(
  'deleteCandidates, %p',
  databaseId => {
    let knex: Knex;

    async function insert(
      ref: string,
      sourceType: string,
      sourceKey: string,
      db: Knex = knex,
    ) {
      await db('refresh_state').insert({
        entity_id: `id-${ref}`,
        entity_ref: ref,
        source_type: sourceType,
        source_key: sourceKey,
        unprocessed_entity: '{}',
        errors: '[]',
        processing_revision: 7,
        next_update_at: '2037-01-01 00:00:00',
        last_discovery_at: '2021-04-01 13:37:00',
      });
    }

    beforeEach(async () => {
      knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
      await insert('root', 'provider', 'P');
      await insert('child', 'entity', 'id-root');
      await insert('leaf', 'entity', 'id-child');
      await insert('peer', 'provider', 'id-root');
      await insert('other', 'entity', 'root');
    });

    it('orphans and restitches direct children without rescheduling processing', async () => {
      const before = await knex('refresh_state')
        .where({ entity_ref: 'child' })
        .first();
      await expect(
        knex.transaction(tx => deleteCandidates(tx, ['id-root', 'id-root'])),
      ).resolves.toBe(1);

      const child = await knex('refresh_state')
        .where({ entity_ref: 'child' })
        .first();
      expect(Boolean(child.orphan)).toBe(true);
      expect(child.processing_revision).toEqual(before.processing_revision);
      expect(child.next_update_at).toEqual(before.next_update_at);
      await expect(
        knex('refresh_state')
          .where({ orphan: false, processing_revision: 7 })
          .orderBy('entity_ref')
          .pluck('entity_ref'),
      ).resolves.toEqual(['leaf', 'other', 'peer']);
      await expect(
        knex('stitch_queue').orderBy('entity_ref').pluck('entity_ref'),
      ).resolves.toEqual(['child', 'root']);
    });

    it('invalidates claims and resets retries atomically with deletion', async () => {
      await knex('stitch_queue').insert(
        ['root', 'child'].map(entity_ref => ({
          entity_ref,
          stitch_ticket: `claim-${entity_ref}`,
          pending: false,
          failure_count: entity_ref === 'root' ? 0 : 3,
          next_stitch_at: '2099-01-01 00:00:00',
        })),
      );
      const before = await knex('stitch_queue').orderBy('entity_ref');
      await expect(
        knex.transaction(async tx => {
          await deleteCandidates(tx, ['id-root']);
          const queue = tx('stitch_queue').where({
            pending: true,
            failure_count: 0,
          });
          const [child, root] = await queue.clone().orderBy('entity_ref');
          expect(root).toMatchObject({
            stitch_ticket: 'claim-root',
            next_stitch_at: before[1].next_stitch_at,
          });
          expect(child.stitch_ticket).toBe('claim-child');
          expect(
            await queue
              .where('next_stitch_at', '<=', tx.fn.now())
              .pluck('entity_ref'),
          ).toEqual(databaseId.startsWith('POSTGRES') ? ['child'] : []);
          throw new Error('abort deletion');
        }),
      ).rejects.toThrow('abort deletion');
      expect(await knex('stitch_queue').orderBy('entity_ref')).toEqual(before);
      expect(await knex('refresh_state').where({ orphan: false })).toHaveLength(
        5,
      );
    });

    it('deletes overlapping subtrees once and restitches surviving relation sources', async () => {
      await insert('twig', 'entity', 'id-leaf');
      await knex('relations').insert({
        originating_entity_id: 'id-twig',
        source_entity_ref: 'peer',
        target_entity_ref: 'other',
        type: 'fake',
      });
      await expect(
        knex.transaction(tx =>
          deleteCandidates(tx, ['id-root', 'id-child'], true),
        ),
      ).resolves.toBe(4);
      await expect(
        knex('refresh_state').orderBy('entity_ref').pluck('entity_ref'),
      ).resolves.toEqual(['other', 'peer']);
      await expect(
        knex('stitch_queue').orderBy('entity_ref').pluck('entity_ref'),
      ).resolves.toEqual(['child', 'leaf', 'peer', 'root', 'twig']);
    });

    if (databaseId.startsWith('POSTGRES')) {
      it('queues peers and deletes a wide subtree without splitting the ID list', async () => {
        await knex.raw(`INSERT INTO refresh_state
          (entity_id, entity_ref, source_type, source_key, unprocessed_entity, errors, next_update_at, last_discovery_at)
          SELECT 'id-' || i, 'ref-' || i, 'entity', 'id-child', '{}', '[]', now(), now()
          FROM generate_series(1, 1000) i`);
        await knex.transaction(async tx => {
          const updates = async () =>
            (
              await tx('pg_stat_xact_user_tables')
                .whereRaw('schemaname = current_schema()')
                .where({ relname: 'refresh_state' })
                .first('n_tup_upd')
            ).n_tup_upd;
          await tx('relations').insert(
            ['id-root', 'id-999'].map(originating_entity_id => ({
              originating_entity_id,
              source_entity_ref: `peer-${originating_entity_id}`,
              target_entity_ref: 'root',
              type: 'fake',
            })),
          );
          const before = await updates();
          const queries: string[] = [];
          tx.on('query', ({ sql }: { sql: string }) =>
            queries.push(sql.toLowerCase()),
          );
          expect(await deleteCandidates(tx, ['id-root'], true)).toBe(1003);
          const enqueue = queries.findIndex(sql =>
            sql.includes('stitch_queue'),
          );
          expect(
            queries.slice(0, enqueue).filter(sql => sql.includes('relations')),
          ).toHaveLength(1);
          expect(
            queries.filter(sql => sql.includes('delete from')),
          ).toHaveLength(1);
          expect(
            queries.findIndex(sql => sql.includes('delete from')),
          ).toBeGreaterThan(enqueue);
          expect(await updates()).toBe(before);
          expect(await tx('stitch_queue').pluck('entity_ref')).toHaveLength(
            1005,
          );
        });
      });

      it('includes a new descendant committed while waiting for its parent lock', async () => {
        const processor = await knex.transaction();
        try {
          await processor('refresh_state')
            .where({ entity_id: 'id-child' })
            .forUpdate()
            .first();
          await insert('late', 'entity', 'id-child', processor);
          await knex.transaction(async remover => {
            await remover.raw("SET LOCAL lock_timeout = '10s'");
            const {
              rows: [{ pid }],
            } = await remover.raw('SELECT pg_backend_pid() AS pid');
            // Do not release the parent until the deletion has taken its snapshot.
            async function commitWhenBlocked() {
              const deadline = performance.now() + 5000;
              while (performance.now() < deadline) {
                const { rows } = await processor.raw(
                  'SELECT pg_backend_pid() = ANY(pg_blocking_pids(?)) AS blocked',
                  [pid],
                );
                if (rows[0].blocked) {
                  await processor.commit();
                  return;
                }
              }
              throw new Error('Deletion did not wait for the parent lock');
            }
            const [deleted] = await Promise.all([
              deleteCandidates(remover, ['id-root'], true),
              commitWhenBlocked(),
            ]);
            expect(deleted).toBe(4);
          });
        } finally {
          if (!processor.isCompleted()) await processor.rollback();
        }
        expect(
          await knex('refresh_state').orderBy('entity_ref').pluck('entity_ref'),
        ).toEqual(['other', 'peer']);
        expect(await knex('stitch_queue').pluck('entity_ref')).toContain(
          'late',
        );
      });
    }

    it('does not follow a missing parent ID', async () => {
      await expect(
        knex.transaction(tx => deleteCandidates(tx, ['root'], true)),
      ).resolves.toBe(0);
      await expect(knex('stitch_queue')).resolves.toEqual([]);
    });
  },
);
