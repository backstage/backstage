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

import { TestDatabases, mockServices } from '@backstage/backend-test-utils';
import { Knex } from 'knex';
import { randomUUID as uuid } from 'node:crypto';
import { applyDatabaseMigrations } from '../../migrations';
import {
  DbRefreshStateReferencesRow,
  DbRefreshStateRow,
  DbRelationsRow,
  DbStitchQueueRow,
} from '../../tables';
import { deleteWithEagerPruningOfChildren } from './deleteWithEagerPruningOfChildren';
import { markForStitching } from '../stitcher/markForStitching';
import { performStitching } from '../stitcher/performStitching';
import { getDeferredStitchableEntities } from '../stitcher/getDeferredStitchableEntities';

jest.mock('../stitcher/markForStitching', () => {
  const actual = jest.requireActual('../stitcher/markForStitching');
  return { markForStitching: jest.fn(actual.markForStitching) };
});

jest.setTimeout(60_000);

const databases = TestDatabases.create();

describe.each(databases.eachSupportedId())(
  'deleteWithEagerPruningOfChildren, %p',
  databaseId => {
    async function createDatabase() {
      const knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
      return knex;
    }

    async function insertReference(
      knex: Knex,
      ...refs: DbRefreshStateReferencesRow[]
    ) {
      return knex<DbRefreshStateReferencesRow>(
        'refresh_state_references',
      ).insert(refs);
    }

    async function insertRelation(
      knex: Knex,
      ...relations: { from: string; to: string; origin?: string }[]
    ) {
      for (const rel of relations) {
        await knex<DbRelationsRow>('relations').insert({
          originating_entity_id: await knex<DbRefreshStateRow>('refresh_state')
            .where('entity_ref', rel.origin ?? rel.to)
            .select('entity_id')
            .then(rows => rows[0].entity_id),
          source_entity_ref: rel.from,
          target_entity_ref: rel.to,
          type: 'fake',
        });
      }
    }

    async function insertEntity(knex: Knex, ...entityRefs: string[]) {
      for (const ref of entityRefs) {
        await knex<DbRefreshStateRow>('refresh_state').insert({
          entity_id: uuid(),
          entity_ref: ref,
          unprocessed_entity: '{}',
          processed_entity: '{}',
          errors: '[]',
          next_update_at: '2021-04-01 13:37:00',
          last_discovery_at: '2021-04-01 13:37:00',
        });
      }
    }

    async function remainingEntities(knex: Knex) {
      const rows = await knex<DbRefreshStateRow>('refresh_state')
        .orderBy('entity_ref')
        .select('entity_ref');
      return rows.map(r => r.entity_ref);
    }

    // A trigger also queues every deleted ref, so that the stitcher can turn
    // its final row into a tombstone.
    function withDeletions(expected: string[], deleted: string[]) {
      return [...new Set([...expected, ...deleted])].sort();
    }

    async function entitiesMarkedForStitching(knex: Knex) {
      const rows = await knex('stitch_queue')
        .orderBy('entity_ref')
        .select('entity_ref');
      return rows.map(r => r.entity_ref);
    }

    it('rolls back root Knex deletion if stitching fails', async () => {
      const knex = await createDatabase();
      await insertEntity(knex, 'A', 'X');
      await insertReference(knex, { source_key: 'P1', target_entity_ref: 'X' });
      await insertRelation(knex, { from: 'A', to: 'X' });
      jest
        .mocked(markForStitching)
        .mockRejectedValueOnce(new Error('stitching failed'));

      await expect(
        deleteWithEagerPruningOfChildren({
          knex,
          sourceKey: 'P1',
          entityRefs: ['X'],
        }),
      ).rejects.toThrow('stitching failed');
      await expect(remainingEntities(knex)).resolves.toEqual(['A', 'X']);
      await expect(knex('relations')).resolves.toHaveLength(1);
      await expect(entitiesMarkedForStitching(knex)).resolves.toEqual([]);
    });

    if (databaseId.startsWith('MYSQL_')) {
      it('prunes a cycle when the removal reference differs only in case', async () => {
        const knex = await createDatabase();
        const root = 'component:default/root';
        const child = 'component:default/child';
        await insertEntity(knex, root, child);
        await insertReference(
          knex,
          { source_key: 'Owner', target_entity_ref: root },
          { source_entity_ref: root, target_entity_ref: child },
          { source_entity_ref: child, target_entity_ref: root },
        );

        await deleteWithEagerPruningOfChildren({
          knex,
          sourceKey: 'Owner',
          entityRefs: ['Component:default/root'],
        });
        await expect(remainingEntities(knex)).resolves.toEqual([]);
        await expect(entitiesMarkedForStitching(knex)).resolves.toEqual([
          child,
          root,
        ]);
      });

      it('does not remove a provider differing only in case', async () => {
        const knex = await createDatabase();
        await insertEntity(knex, 'root');
        await insertReference(knex, {
          source_key: 'Owner',
          target_entity_ref: 'root',
        });
        await deleteWithEagerPruningOfChildren({
          knex,
          sourceKey: 'owner',
          entityRefs: ['root'],
        });
        await expect(
          knex('refresh_state_references').pluck('source_key'),
        ).resolves.toEqual(['Owner']);
      });

      it('restitches a source committed after the transaction snapshot', async () => {
        const knex = await createDatabase();
        await insertEntity(knex, 'A', 'X');
        await insertReference(knex, {
          source_key: 'P1',
          target_entity_ref: 'X',
        });

        await knex.transaction(
          async tx => {
            await tx('relations').select('source_entity_ref');
            await insertRelation(knex, { from: 'A', to: 'X' });
            await deleteWithEagerPruningOfChildren({
              knex: tx,
              sourceKey: 'P1',
              entityRefs: ['X'],
            });
          },
          { isolationLevel: 'repeatable read' },
        );
        await expect(entitiesMarkedForStitching(knex)).resolves.toContain('A');
      });
    }

    if (databaseId.startsWith('POSTGRES') || databaseId.startsWith('MYSQL')) {
      it.each(['child', 'parent'])(
        'preserves the subtree when another source acquires the %s during pruning',
        async acquired => {
          const knex = await createDatabase();
          await insertEntity(knex, 'root', 'child', 'leaf', 'other');
          await insertReference(
            knex,
            { source_key: 'P1', target_entity_ref: 'root' },
            { source_entity_ref: 'root', target_entity_ref: 'child' },
            { source_entity_ref: 'child', target_entity_ref: 'leaf' },
            acquired === 'child'
              ? { source_key: 'P2', target_entity_ref: 'other' }
              : { source_entity_ref: 'other', target_entity_ref: 'child' },
          );

          // The transferred subtree alone must span multiple candidate batches,
          // regardless of the order returned by the recursive query.
          if (acquired === 'child') {
            const leaves = Array.from({ length: 1_000 }, (_, i) => `leaf-${i}`);
            await knex.batchInsert(
              'refresh_state',
              leaves.map(entity_ref => ({
                entity_id: uuid(),
                entity_ref,
                unprocessed_entity: '{}',
                errors: '[]',
                next_update_at: knex.fn.now(),
                last_discovery_at: knex.fn.now(),
              })),
              100,
            );
            await knex.batchInsert(
              'refresh_state_references',
              leaves.map(target_entity_ref => ({
                source_entity_ref: 'child',
                target_entity_ref,
              })),
              100,
            );
          }
          const survivors = () =>
            knex('refresh_state')
              .whereNot('entity_ref', 'root')
              .orderBy('entity_ref')
              .select('entity_ref', 'entity_id');
          const before = await survivors();

          const transfer = async (tx: Knex.Transaction) => {
            await tx('refresh_state')
              .where('entity_ref', acquired === 'child' ? 'child' : 'other')
              .forUpdate()
              .first();
            if (acquired === 'parent') {
              await insertReference(tx, {
                source_key: 'P2',
                target_entity_ref: 'other',
              });
              return;
            }
            await tx('refresh_state_references')
              .where('target_entity_ref', 'child')
              .delete();
            await insertReference(tx, {
              source_entity_ref: 'other',
              target_entity_ref: 'child',
            });
          };
          const prune = (tx: Knex.Transaction) =>
            deleteWithEagerPruningOfChildren({
              knex: tx,
              sourceKey: 'P1',
              entityRefs: ['root'],
            });

          const removed = await knex.transaction(async tx => {
            if (databaseId.startsWith('MYSQL')) {
              // Establish the repeatable-read snapshot before the transfer.
              await tx('refresh_state_references').first();
              await knex.transaction(transfer);
              return prune(tx);
            }

            await tx.raw("SET LOCAL lock_timeout = '10s'");
            const {
              rows: [{ pid }],
            } = await tx.raw('SELECT pg_backend_pid() AS pid');
            const writer = await knex.transaction();
            try {
              await transfer(writer);
              const commitWhenBlocked = async () => {
                const deadline = Date.now() + 5_000;
                while (Date.now() < deadline) {
                  const { rows } = await writer.raw(
                    'SELECT pg_backend_pid() = ANY(pg_blocking_pids(?)) AS blocked',
                    [pid],
                  );
                  if (rows[0].blocked) {
                    await writer.commit();
                    return;
                  }
                }
                throw new Error('Pruning did not wait for the transfer');
              };
              const [count] = await Promise.all([
                prune(tx),
                commitWhenBlocked(),
              ]);
              return count;
            } finally {
              if (!writer.isCompleted()) {
                await writer.rollback();
              }
            }
          });
          expect(removed).toBe(1);
          await expect(survivors()).resolves.toEqual(before);
          await expect(
            knex('refresh_state_references')
              .where('target_entity_ref', 'child')
              .pluck('source_entity_ref'),
          ).resolves.toEqual(['other']);
          await expect(entitiesMarkedForStitching(knex)).resolves.toEqual([
            'root',
          ]);
        },
      );
    }

    it('leaves queued deleted entities for the stitcher to settle', async () => {
      const knex = await createDatabase();
      await insertEntity(knex, 'E1', 'E2');
      await insertReference(
        knex,
        { source_key: 'P1', target_entity_ref: 'E1' },
        { source_entity_ref: 'E1', target_entity_ref: 'E2' },
      );
      await markForStitching({ knex, entityRefs: ['E1', 'E2'] });
      const queued = await knex('stitch_queue').orderBy('entity_ref');
      await deleteWithEagerPruningOfChildren({
        knex,
        sourceKey: 'P1',
        entityRefs: ['E1'],
      });
      await expect(remainingEntities(knex)).resolves.toEqual([]);
      // The deletion replaces the tickets but keeps each row's schedule, so
      // the stitcher still settles them.
      const withoutTicket = ({ stitch_ticket: _, ...row }: DbStitchQueueRow) =>
        row;
      await expect(
        knex<DbStitchQueueRow>('stitch_queue')
          .orderBy('entity_ref')
          .then(rows => rows.map(withoutTicket)),
      ).resolves.toEqual(queued.map(withoutTicket));
      const claims = await getDeferredStitchableEntities({
        knex,
        batchSize: 10,
        stitchTimeout: { minutes: 1 },
      });
      for (const item of claims) {
        await expect(
          performStitching({
            knex,
            logger: mockServices.logger.mock(),
            ...item,
          }),
        ).resolves.toBe('abandoned');
      }
      await expect(knex('stitch_queue')).resolves.toEqual([]);
    });

    it('can stitch a reintroduced ref from work retained through deletion', async () => {
      const knex = await createDatabase();
      const entityRef = 'k:ns/n';
      await insertEntity(knex, entityRef);
      await insertReference(knex, {
        source_key: 'P1',
        target_entity_ref: entityRef,
      });
      await markForStitching({ knex, entityRefs: [entityRef] });
      expect(
        await deleteWithEagerPruningOfChildren({
          knex,
          sourceKey: 'P1',
          entityRefs: [entityRef],
        }),
      ).toBe(1);
      await insertEntity(knex, entityRef);
      await insertReference(knex, {
        source_key: 'P1',
        target_entity_ref: entityRef,
      });
      await knex('refresh_state')
        .where('entity_ref', entityRef)
        .update({
          processed_entity: JSON.stringify({
            apiVersion: 'a',
            kind: 'k',
            metadata: { name: 'n', namespace: 'ns' },
            spec: { reintroduced: true },
          }),
        });
      const replacement = await knex('refresh_state')
        .where('entity_ref', entityRef)
        .first();
      const [claim] = await getDeferredStitchableEntities({
        knex,
        batchSize: 1,
        stitchTimeout: { minutes: 1 },
      });
      await expect(
        performStitching({
          knex,
          logger: mockServices.logger.mock(),
          ...claim,
        }),
      ).resolves.toBe('changed');
      const final = await knex('final_entities').first();
      expect(JSON.parse(final.final_entity)).toMatchObject({
        metadata: { uid: replacement.entity_id },
        spec: { reintroduced: true },
      });
      await expect(knex('stitch_queue')).resolves.toEqual([]);
    });

    it('restitches a relation source when a third entity emitted the relation', async () => {
      const knex = await createDatabase();
      await insertEntity(knex, 'A', 'B', 'X');
      await insertReference(knex, {
        source_key: 'provider',
        target_entity_ref: 'X',
      });
      await insertRelation(knex, { from: 'A', to: 'B', origin: 'X' });
      await deleteWithEagerPruningOfChildren({
        knex,
        entityRefs: ['X'],
        sourceKey: 'provider',
      });
      expect(await knex('relations')).toEqual([]);
      expect(await entitiesMarkedForStitching(knex)).toEqual(['A', 'X']);
    });

    it('works for the simple path', async () => {
      /*
          P1 - E1 - E2

          P1 - E3

          P1 - E4

          P2 - E5

          Scenario: P1 issues delete for E1 and E3

          Result: E1, E2, and E3 deleted; E4 and E5 remain; E4 marked for stitching because it had a relation to a deleted entity
       */
      const knex = await createDatabase();
      await insertEntity(knex, 'E1', 'E2', 'E3', 'E4', 'E5');
      await insertReference(
        knex,
        { source_key: 'P1', target_entity_ref: 'E1' },
        { source_entity_ref: 'E1', target_entity_ref: 'E2' },
        { source_key: 'P1', target_entity_ref: 'E3' },
        { source_key: 'P1', target_entity_ref: 'E4' },
        { source_key: 'P2', target_entity_ref: 'E5' },
      );
      await insertRelation(knex, { from: 'E4', to: 'E2' });
      await deleteWithEagerPruningOfChildren({
        knex,
        sourceKey: 'P1',
        entityRefs: ['E1', 'E3'],
      });
      await expect(remainingEntities(knex)).resolves.toEqual(['E4', 'E5']);
      await expect(entitiesMarkedForStitching(knex)).resolves.toEqual(
        withDeletions(['E4'], ['E1', 'E2', 'E3']),
      );
    });

    it('works when there are multiple identical references', async () => {
      /*
          P1
            \
             E1
            /
          P1

          P1 - E2

          Scenario: P1 issues delete for E1

          Result: E1 deleted; E2 remains; E2 marked for stitching because it had a relation to a deleted entity
       */
      const knex = await createDatabase();
      await insertEntity(knex, 'E1', 'E2');
      await insertReference(
        knex,
        { source_key: 'P1', target_entity_ref: 'E1' },
        { source_key: 'P1', target_entity_ref: 'E1' },
        { source_key: 'P1', target_entity_ref: 'E2' },
      );
      await insertRelation(knex, { from: 'E2', to: 'E1' });
      await deleteWithEagerPruningOfChildren({
        knex,
        sourceKey: 'P1',
        entityRefs: ['E1'],
      });
      await expect(remainingEntities(knex)).resolves.toEqual(['E2']);
      await expect(entitiesMarkedForStitching(knex)).resolves.toEqual(
        withDeletions(['E2'], ['E1']),
      );
    });

    it('does not treat an unrooted parent as another provider', async () => {
      const knex = await createDatabase();
      const chain = Array.from({ length: 600 }, (_, i) => `parent-${i}`);
      await insertEntity(knex, 'root', 'child');
      await knex.batchInsert(
        'refresh_state',
        chain.map(entity_ref => ({
          entity_id: uuid(),
          entity_ref,
          unprocessed_entity: '{}',
          errors: '[]',
          next_update_at: knex.fn.now(),
          last_discovery_at: knex.fn.now(),
        })),
        100,
      );
      await knex.batchInsert(
        'refresh_state_references',
        chain.map((parent, i) => ({
          source_entity_ref: parent,
          target_entity_ref: chain[i - 1] ?? 'child',
        })),
        100,
      );
      await insertReference(
        knex,
        { source_key: 'P1', target_entity_ref: 'root' },
        { source_entity_ref: 'root', target_entity_ref: 'child' },
      );
      const queries = jest.fn();
      knex.on('query', queries);
      await deleteWithEagerPruningOfChildren({
        knex,
        sourceKey: 'P1',
        entityRefs: ['root'],
      });
      knex.off('query', queries);
      expect(queries.mock.calls.length).toBeLessThan(25);
      expect((await remainingEntities(knex)).sort()).toEqual(chain.sort());
    });

    it('leaves out things that have roots in other source keys', async () => {
      /*
          P1 - E1
                 \
                   E2
                 /
          P2 - E3

          Scenario: P1 issues delete for E1

          Result: E1 deleted; E2 and E3 remain; E2 marked for stitching because it had a relation to a deleted entity
       */
      const knex = await createDatabase();
      await insertEntity(knex, 'E1', 'E2', 'E3');
      await insertReference(
        knex,
        { source_key: 'P1', target_entity_ref: 'E1' },
        { source_entity_ref: 'E1', target_entity_ref: 'E2' },
        { source_key: 'P2', target_entity_ref: 'E3' },
        { source_entity_ref: 'E3', target_entity_ref: 'E2' },
      );
      await insertRelation(
        knex,
        { from: 'E2', to: 'E1' },
        { from: 'E3', to: 'E2' },
      );
      await deleteWithEagerPruningOfChildren({
        knex,
        sourceKey: 'P1',
        entityRefs: ['E1'],
      });
      await expect(remainingEntities(knex)).resolves.toEqual(['E2', 'E3']);
      await expect(entitiesMarkedForStitching(knex)).resolves.toEqual(
        withDeletions(['E2'], ['E1']),
      );
    });

    it('leaves out things that have several different roots for the same source key', async () => {
      /*
          P1 - E1
                 \
                   E2
                 /
          P1 - E3

          Scenario: P1 issues delete for E1

          Result: E1 deleted; E2 and E3 remain
       */
      const knex = await createDatabase();
      await insertEntity(knex, 'E1', 'E2', 'E3');
      await insertReference(
        knex,
        { source_key: 'P1', target_entity_ref: 'E1' },
        { source_entity_ref: 'E1', target_entity_ref: 'E2' },
        { source_key: 'P1', target_entity_ref: 'E3' },
        { source_entity_ref: 'E3', target_entity_ref: 'E2' },
      );
      await deleteWithEagerPruningOfChildren({
        knex,
        sourceKey: 'P1',
        entityRefs: ['E1'],
      });
      await expect(remainingEntities(knex)).resolves.toEqual(['E2', 'E3']);
      await expect(entitiesMarkedForStitching(knex)).resolves.toEqual(
        withDeletions([], ['E1']),
      );
    });

    it('handles cycles and diamonds gracefully', async () => {
      /*
          P1 - E1 <-> E2
                        \
                   E4    E6
                  /  \  /
          P1 -- E3 -- E5

          Scenario: P1 issues delete for E1, then for E3

          Result: Everything deleted, but in two steps; E4 marked for stitching in the first step because it had a relation to a deleted entity
       */
      const knex = await createDatabase();
      await insertEntity(knex, 'E1', 'E2', 'E3', 'E4', 'E5', 'E6');
      await insertReference(
        knex,
        { source_key: 'P1', target_entity_ref: 'E1' },
        { source_entity_ref: 'E1', target_entity_ref: 'E2' },
        { source_entity_ref: 'E2', target_entity_ref: 'E1' },
        { source_entity_ref: 'E2', target_entity_ref: 'E6' },
        { source_key: 'P1', target_entity_ref: 'E3' },
        { source_entity_ref: 'E3', target_entity_ref: 'E4' },
        { source_entity_ref: 'E4', target_entity_ref: 'E5' },
        { source_entity_ref: 'E3', target_entity_ref: 'E5' },
        { source_entity_ref: 'E5', target_entity_ref: 'E6' },
      );
      await insertRelation(knex, { from: 'E4', to: 'E2' });
      await deleteWithEagerPruningOfChildren({
        knex,
        sourceKey: 'P1',
        entityRefs: ['E1'],
      });
      await expect(remainingEntities(knex)).resolves.toEqual([
        'E3',
        'E4',
        'E5',
        'E6',
      ]);
      await expect(entitiesMarkedForStitching(knex)).resolves.toEqual(
        withDeletions(['E4'], ['E1', 'E2']),
      );
      await deleteWithEagerPruningOfChildren({
        knex,
        sourceKey: 'P1',
        entityRefs: ['E3'],
      });
      await expect(remainingEntities(knex)).resolves.toEqual([]);
      await expect(entitiesMarkedForStitching(knex)).resolves.toEqual(
        withDeletions(['E4'], ['E1', 'E2', 'E3', 'E5', 'E6']),
      );
    });

    it('silently ignores attempts to delete things that are not your own and/or are not roots', async () => {
      /*
          P1 - E1 - E2

          P1 - E3

          P2 - E4

          Scenario: P1 issues delete for E2, E3, and E4

          Result: E3 is deleted; E1, E2 and E4 remain
       */
      const knex = await createDatabase();
      await insertEntity(knex, 'E1', 'E2', 'E3', 'E4');
      await insertReference(
        knex,
        { source_key: 'P1', target_entity_ref: 'E1' },
        { source_entity_ref: 'E1', target_entity_ref: 'E2' },
        { source_key: 'P1', target_entity_ref: 'E3' },
        { source_key: 'P2', target_entity_ref: 'E4' },
      );
      await deleteWithEagerPruningOfChildren({
        knex,
        sourceKey: 'P1',
        entityRefs: ['E2', 'E3', 'E4'],
      });
      await expect(remainingEntities(knex)).resolves.toEqual([
        'E1',
        'E2',
        'E4',
      ]);
      await expect(entitiesMarkedForStitching(knex)).resolves.toEqual(
        withDeletions([], ['E3']),
      );
    });
  },
);
