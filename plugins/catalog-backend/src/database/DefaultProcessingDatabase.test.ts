/*
 * Copyright 2021 The Backstage Authors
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
import { Entity, stringifyEntityRef } from '@backstage/catalog-model';
import { DeferredEntity } from '@backstage/plugin-catalog-node';
import { createDeferred } from '@backstage/types';
import { Knex } from 'knex';
import { randomUUID as uuid } from 'node:crypto';
import { Logger } from 'winston';
import { DateTime } from 'luxon';
import { applyDatabaseMigrations } from './migrations';
import { StaleProcessingError } from './types';
import { DefaultCatalogDatabase } from './DefaultCatalogDatabase';
import { DefaultProcessingDatabase } from './DefaultProcessingDatabase';
import { markForStitching } from './operations/stitcher/markForStitching';
import { DefaultProviderDatabase } from './DefaultProviderDatabase';
import {
  DbRefreshKeysRow,
  DbRefreshStateRow,
  DbRelationsRow,
  DbStitchQueueRow,
} from './tables';
import { createRandomProcessingInterval } from '../processing/refresh';
import { timestampToDateTime } from './conversion';
import { generateStableHash, retryOnDeadlock } from './util';
import { LoggerService } from '@backstage/backend-plugin-api';
import { metricsServiceMock } from '@backstage/backend-test-utils/alpha';
import { getDeferredStitchableEntities } from './operations/stitcher/getDeferredStitchableEntities';

jest.setTimeout(60_000);

const databases = TestDatabases.create();

function byRef(items: DeferredEntity[]) {
  return new Map(items.map(item => [stringifyEntityRef(item.entity), item]));
}

describe.each(databases.eachSupportedId())(
  'DefaultProcessingDatabase, %p',
  databaseId => {
    const defaultLogger = mockServices.logger.mock();

    async function createDatabase(logger: LoggerService = defaultLogger) {
      const knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
      return {
        knex,
        db: new DefaultProcessingDatabase({
          database: knex,
          logger,
          refreshInterval: createRandomProcessingInterval({
            minSeconds: 100,
            maxSeconds: 150,
          }),
          events: mockServices.events.mock(),
          metrics: metricsServiceMock.mock(),
        }),
      };
    }

    const insertRefreshStateRow = async (
      db: Knex,
      row: Omit<DbRefreshStateRow, 'source_type' | 'source_key'> &
        Partial<Pick<DbRefreshStateRow, 'source_type' | 'source_key'>>,
    ) => {
      await db<DbRefreshStateRow>('refresh_state').insert({
        source_type: 'provider',
        source_key: 'provider',
        ...row,
      });
    };

    it('validates the revision and location key for unchanged errors', async () => {
      const { knex, db } = await createDatabase();
      const id = uuid();
      await insertRefreshStateRow(knex, {
        entity_id: id,
        entity_ref: 'location:default/unchanged',
        location_key: 'A',
        processing_revision: '2',
        unprocessed_entity: '{}',
        errors: '["unchanged"]',
        next_update_at: '2021-04-01 13:37:00',
        last_discovery_at: '2021-04-01 13:37:00',
      });
      const claim = { id, locationKey: 'A', processingRevision: '2' };
      await expect(db.assertProcessingClaim(claim)).resolves.toBeUndefined();
      await expect(
        db.assertProcessingClaim({ ...claim, processingRevision: '1' }),
      ).rejects.toThrow(StaleProcessingError);
      await expect(
        db.assertProcessingClaim({ ...claim, locationKey: 'B' }),
      ).rejects.toThrow(StaleProcessingError);
    });

    describe('updateProcessedEntity', () => {
      let id: string;
      let processedEntity: Entity;

      beforeEach(() => {
        id = uuid();
        processedEntity = {
          apiVersion: '1',
          kind: 'Location',
          metadata: {
            name: 'fakelocation',
          },
          spec: {
            type: 'url',
            target: 'somethingelse',
          },
        };
      });

      if (databaseId.startsWith('POSTGRES')) {
        it('rejects the stale processor after opposing subtree moves deadlock and retry', async () => {
          const { db, knex } = await createDatabase();
          const roots = ['a', 'b'].map(name => ({
            ...processedEntity,
            metadata: { name },
          }));
          for (const entity of roots) {
            await insertRefreshStateRow(knex, {
              entity_id: uuid(),
              entity_ref: stringifyEntityRef(entity),
              unprocessed_entity: JSON.stringify(entity),
              errors: '[]',
              next_update_at: new Date(),
              last_discovery_at: new Date(),
            });
          }
          const locked = createDeferred();
          let attempts = 0;
          const moves = await Promise.allSettled(
            roots.map(async (entity, i) => {
              const parent = await knex('refresh_state')
                .where({ entity_ref: stringifyEntityRef(entity) })
                .first();
              const claim = {
                id: parent.entity_id,
                processingRevision: String(parent.processing_revision),
              };
              return retryOnDeadlock(
                () =>
                  knex.transaction(async tx => {
                    await tx.raw("SET LOCAL lock_timeout = '10s'");
                    // Force both processors to hold their own parent before either
                    // attempts to claim the other. Reuse the original claim on retry.
                    await tx('refresh_state')
                      .where({ entity_id: claim.id })
                      .forUpdate()
                      .first();
                    if (++attempts === 2) locked.resolve();
                    await locked;
                    await db.updateProcessedEntity(tx, {
                      ...claim,
                      processedEntity: entity,
                      resultHash: 'result',
                      relations: [],
                      refreshKeys: [],
                      deferredEntities: byRef([{ entity: roots[1 - i] }]),
                    });
                  }),
                knex,
              );
            }),
          );
          expect(attempts).toBe(3);
          expect(moves).toEqual(
            expect.arrayContaining([
              { status: 'fulfilled', value: undefined },
              { status: 'rejected', reason: expect.any(StaleProcessingError) },
            ]),
          );
          const root = await knex('refresh_state')
            .where({ source_type: 'provider' })
            .first();
          const child = await knex('refresh_state')
            .where({ source_type: 'entity' })
            .first();
          expect(child.source_key).toBe(root.entity_id);
          expect(JSON.parse(child.ancestor_chain)).toEqual([root.entity_ref]);
        });
      }

      it('records only the first successful result and preserves unknown legacy times', async () => {
        const { db, knex } = await createDatabase();
        await insertRefreshStateRow(knex, {
          entity_id: id,
          entity_ref: stringifyEntityRef(processedEntity),
          unprocessed_entity: '{}',
          errors: '[]',
          next_update_at: new Date(),
          last_discovery_at: new Date(),
        });
        const process = () =>
          db.transaction(tx =>
            db.updateProcessedEntity(tx, {
              id,
              processingRevision: '0',
              processedEntity,
              resultHash: 'result',
              relations: [],
              deferredEntities: new Map(),
              refreshKeys: [],
            }),
          );
        const row = () => knex('refresh_state').where({ entity_id: id });
        await process();
        expect((await row().first()).ready_at).not.toBeNull();
        await row().update({ ready_at: '2021-04-01 13:37:00' });
        const first = await row().first();
        await process();
        expect((await row().first()).ready_at).toEqual(first.ready_at);
        await row().update({ ready_at: null });
        await process();
        expect(await row().first()).toMatchObject({
          ready_at: null,
          created_at: null,
        });
      });

      it('fails when an entity is processed with a different locationKey', async () => {
        const { db } = await createDatabase();
        await db.transaction(async tx => {
          await expect(() =>
            db.updateProcessedEntity(tx, {
              id,
              processingRevision: '0',
              processedEntity,
              resultHash: '',
              relations: [],
              deferredEntities: new Map(),
              refreshKeys: [],
            }),
          ).rejects.toThrow(
            `Conflicting write of processing result for ${id} with location key 'undefined'`,
          );
        });
      });

      it.each(['other', 'KEY', undefined])(
        'rejects stale writes with stored key %p',
        async locationKey => {
          const options = {
            id,
            processingRevision: '0',
            processedEntity,
            resultHash: '',
            relations: [],
            deferredEntities: new Map(),
            locationKey: 'key',
            refreshKeys: [],
            errors: "['something broke']",
          };
          const { knex, db } = await createDatabase();
          await insertRefreshStateRow(knex, {
            entity_id: id,
            entity_ref: 'location:default/fakelocation',
            unprocessed_entity: '{}',
            processed_entity: '{}',
            location_key: locationKey,
            errors: '[]',
            next_update_at: '2021-04-01 13:37:00',
            last_discovery_at: '2021-04-01 13:37:00',
          });
          await db.transaction(async tx => {
            const conflict = `Conflicting write of processing result for ${id} with location key 'key'`;
            await expect(db.updateProcessedEntity(tx, options)).rejects.toThrow(
              conflict,
            );
            await expect(db.updateEntityCache(tx, options)).rejects.toThrow(
              conflict,
            );
            await expect(
              db.updateProcessedEntityErrors(tx, options),
            ).rejects.toThrow(conflict);
          });
        },
      );

      it.each([
        { scenario: 'a move from A to B and back to A', moves: ['B', 'A'] },
        { scenario: 'an explicit refresh', moves: [] },
      ])(
        'rejects stale processing writes after $scenario',
        async ({ moves }) => {
          const { knex, db } = await createDatabase();
          const entityRef = stringifyEntityRef(processedEntity);
          const hash = generateStableHash(processedEntity);
          const due = '2021-04-01 13:37:00';
          await insertRefreshStateRow(knex, {
            entity_id: id,
            entity_ref: entityRef,
            location_key: 'A',
            unprocessed_entity: JSON.stringify(processedEntity),
            unprocessed_entity_hash: hash,
            errors: '[]',
            next_update_at: due,
            last_discovery_at: due,
          });

          const claim = async () => {
            const { items } = await db.transaction(tx =>
              db.getProcessableEntities(tx, { processBatchSize: 1 }),
            );
            expect(items).toHaveLength(1);
            return items[0];
          };
          const first = await claim();
          const parent = () =>
            knex<DbRefreshStateRow>('refresh_state').where({ entity_id: id });
          const provider = new DefaultProviderDatabase({
            database: knex,
            logger: defaultLogger,
          });
          for (const locationKey of moves) {
            const added = [{ entity: processedEntity, locationKey }];
            await provider.transaction(async tx =>
              provider.replaceUnprocessedEntities(
                tx,
                await provider.prepareUnprocessedEntities({
                  type: 'delta',
                  sourceKey: 'provider',
                  added,
                  removed: [],
                }),
              ),
            );
            expect((await parent().first())?.location_key).toBe(locationKey);
          }
          if (moves.length === 0) {
            const catalog = new DefaultCatalogDatabase({
              database: knex,
              logger: defaultLogger,
            });
            await catalog.transaction(tx => catalog.refresh(tx, { entityRef }));
          }
          const stale = {
            id,
            locationKey: 'A',
            processingRevision: first.processingRevision,
            state: { processor: { value: 'stale' } },
            errors: '["stale"]',
            resultHash: 'stale',
            processedEntity,
            relations: [],
            refreshKeys: [],
            deferredEntities: byRef([
              { entity: { ...processedEntity, metadata: { name: 'child' } } },
            ]),
          };
          const before = await parent().first();
          expect(before?.location_key).toBe('A');
          await db.transaction(async tx => {
            await expect(db.updateEntityCache(tx, stale)).rejects.toThrow(
              StaleProcessingError,
            );
            await expect(
              db.updateProcessedEntityErrors(tx, stale),
            ).rejects.toThrow(StaleProcessingError);
            await expect(db.updateProcessedEntity(tx, stale)).rejects.toThrow(
              StaleProcessingError,
            );
          });
          expect(await knex('refresh_state').select()).toEqual([before]);

          await parent().update({ next_update_at: due });
          const current = await claim();
          expect(current.processingRevision).not.toBe(first.processingRevision);
          await db.transaction(tx =>
            db.updateProcessedEntity(tx, {
              ...stale,
              processingRevision: current.processingRevision,
              resultHash: 'current',
              errors: '[]',
            }),
          );
          expect(await parent().first()).toMatchObject({
            result_hash: 'current',
          });
          expect(await knex('refresh_state').pluck('entity_ref')).toContain(
            'location:default/child',
          );
        },
      );

      it('keeps an in-flight child claim when its parent repeats the same input', async () => {
        const { knex, db } = await createDatabase();
        const future = '2037-04-01 13:37:00';
        await insertRefreshStateRow(knex, {
          entity_id: id,
          entity_ref: stringifyEntityRef(processedEntity),
          unprocessed_entity: JSON.stringify(processedEntity),
          errors: '[]',
          next_update_at: future,
          last_discovery_at: '2021-04-01 13:37:00',
        });
        const child = { ...processedEntity, metadata: { name: 'child' } };
        const sibling = { ...processedEntity, metadata: { name: 'sibling' } };
        const emit = (title: string, ...entities: Entity[]) =>
          db.transaction(tx =>
            db.updateProcessedEntity(tx, {
              id,
              processingRevision: '0',
              processedEntity: {
                ...processedEntity,
                metadata: { ...processedEntity.metadata, title },
              },
              resultHash: title,
              errors: '[]',
              relations: [],
              refreshKeys: [],
              deferredEntities: byRef(
                entities.map(entity => ({
                  entity,
                  locationKey: 'A',
                })),
              ),
            }),
          );
        await emit('first', child, sibling);
        const row = () =>
          knex('refresh_state').where('entity_ref', stringifyEntityRef(child));
        await row().update({ next_update_at: '2021-04-01 13:37:00' });
        const {
          items: [claim],
        } = await db.transaction(tx =>
          db.getProcessableEntities(tx, { processBatchSize: 1 }),
        );
        const before = await row().first();
        await emit('second', child);
        expect(await row().first()).toEqual(before);
        expect(
          await knex('refresh_state')
            .where({ source_type: 'entity', source_key: id, orphan: false })
            .pluck('entity_ref'),
        ).toEqual([stringifyEntityRef(child)]);
        expect(
          await knex('refresh_state')
            .where({ orphan: true })
            .pluck('entity_ref'),
        ).toEqual([stringifyEntityRef(sibling)]);
        const grandchild = { ...child, metadata: { name: 'grandchild' } };
        await db.transaction(tx =>
          db.updateProcessedEntity(tx, {
            id: claim.id,
            processingRevision: claim.processingRevision,
            locationKey: 'A',
            processedEntity: child,
            resultHash: 'child',
            errors: '[]',
            relations: [],
            refreshKeys: [],
            deferredEntities: byRef([{ entity: grandchild }]),
          }),
        );
        expect(
          await knex('refresh_state')
            .where({ entity_ref: stringifyEntityRef(grandchild) })
            .first(),
        ).toMatchObject({
          source_type: 'entity',
          source_key: claim.id,
          ancestor_chain: JSON.stringify([
            stringifyEntityRef(child),
            stringifyEntityRef(processedEntity),
          ]),
        });
        await emit('third', {
          ...child,
          metadata: { name: 'child', title: 'changed' },
        });
        expect(String((await row().first()).processing_revision)).toBe('1');
      });

      it.each(['orphan', 'different parent', 'provider'])(
        'reschedules an identical child when taking ownership from: %s',
        async scenario => {
          const { knex, db } = await createDatabase();
          const parentRef = stringifyEntityRef(processedEntity);
          const child = { ...processedEntity, metadata: { name: 'child' } };
          const childRef = stringifyEntityRef(child);
          const otherRef = 'location:default/other';
          const claim = {
            id: uuid(),
            processingRevision: '0',
            locationKey: 'A',
          };
          const scheduled = {
            errors: '[]',
            next_update_at: '2037-04-01 13:37:00',
            last_discovery_at: '2021-04-01 13:37:00',
          };
          await insertRefreshStateRow(knex, {
            ...scheduled,
            entity_id: id,
            entity_ref: parentRef,
            unprocessed_entity: JSON.stringify(processedEntity),
          });
          const otherId = uuid();
          if (scenario === 'different parent') {
            await insertRefreshStateRow(knex, {
              ...scheduled,
              entity_id: otherId,
              entity_ref: otherRef,
              unprocessed_entity: '{}',
            });
          }
          const fromProvider = scenario === 'provider';
          const previousParent =
            scenario === 'orphan'
              ? { id, ref: parentRef }
              : { id: otherId, ref: otherRef };
          await insertRefreshStateRow(knex, {
            ...scheduled,
            entity_id: claim.id,
            entity_ref: childRef,
            source_type: fromProvider ? 'provider' : 'entity',
            source_key: fromProvider ? 'provider' : previousParent.id,
            orphan: scenario === 'orphan',
            ancestor_chain: JSON.stringify(
              fromProvider ? [] : [previousParent.ref],
            ),
            location_key: claim.locationKey,
            unprocessed_entity: JSON.stringify(child),
            unprocessed_entity_hash: generateStableHash(child),
          });
          await db.assertProcessingClaim(claim);
          await db.transaction(tx =>
            db.updateProcessedEntity(tx, {
              id,
              processingRevision: '0',
              processedEntity,
              resultHash: 'parent',
              errors: '[]',
              relations: [],
              refreshKeys: [],
              deferredEntities: byRef([
                { entity: child, locationKey: claim.locationKey },
              ]),
            }),
          );
          await expect(db.assertProcessingClaim(claim)).rejects.toBeInstanceOf(
            StaleProcessingError,
          );
          expect(
            await knex('refresh_state')
              .where({ entity_ref: childRef, orphan: false })
              .first(),
          ).toMatchObject({
            entity_id: claim.id,
            source_type: 'entity',
            source_key: id,
            ancestor_chain: JSON.stringify([parentRef]),
          });
          const { items } = await db.transaction(tx =>
            db.getProcessableEntities(tx, { processBatchSize: 1 }),
          );
          expect(items).toMatchObject([{ ...claim, processingRevision: '1' }]);
        },
      );

      if (databaseId.startsWith('POSTGRES')) {
        it('batches changed child inputs without rewriting retained ownership', async () => {
          const { knex, db } = await createDatabase();
          const parentRef = stringifyEntityRef(processedEntity);
          const children = Array.from({ length: 1_002 }, (_, i) => ({
            entity: { ...processedEntity, metadata: { name: `child-${i}` } },
            locationKey: i % 2 ? 'A' : undefined,
          }));
          const rows = children.map(({ entity, locationKey }, i) => ({
            entity_id: uuid(),
            entity_ref: stringifyEntityRef(entity),
            source_type: 'entity',
            source_key: id,
            ancestor_chain: JSON.stringify([parentRef]),
            location_key: locationKey ?? null,
            unprocessed_entity: JSON.stringify(entity),
            unprocessed_entity_hash: generateStableHash(entity),
            processing_revision: i === 0 ? '9007199254740993' : '0',
            errors: '[]',
            next_update_at: '2037-04-01 13:37:00',
            last_discovery_at: '2021-04-01 13:37:00',
          }));
          await insertRefreshStateRow(knex, {
            entity_id: id,
            entity_ref: parentRef,
            unprocessed_entity: '{}',
            errors: '[]',
            next_update_at: '2037-04-01 13:37:00',
            last_discovery_at: '2021-04-01 13:37:00',
          });
          await knex.batchInsert('refresh_state', rows, 500);
          const ownership = () =>
            knex('refresh_state')
              .orderBy('entity_ref')
              .select(
                'entity_id',
                'entity_ref',
                'source_type',
                'source_key',
                'ancestor_chain',
              );
          const before = await ownership();
          const changed = children.map(({ entity, locationKey }, i) => ({
            entity:
              i === 1
                ? entity
                : {
                    ...entity,
                    metadata: { ...entity.metadata, title: `new ${i}` },
                  },
            locationKey,
          }));
          const writes: string[] = [];
          await db.transaction(async tx => {
            (tx as Knex.Transaction).on('query', ({ sql }) => {
              if (/^update .*refresh_state/i.test(sql)) writes.push(sql);
            });
            await db.updateProcessedEntity(tx, {
              id,
              processingRevision: '0',
              processedEntity,
              resultHash: 'parent',
              errors: '[]',
              relations: [],
              refreshKeys: [],
              deferredEntities: byRef(changed),
            });
          });
          // One parent update and three batches of up to 500 children.
          expect(writes).toHaveLength(4);
          expect(await ownership()).toEqual(before);
          const claim = {
            id: rows[0].entity_id,
            processingRevision: rows[0].processing_revision,
          };
          await expect(db.assertProcessingClaim(claim)).rejects.toBeInstanceOf(
            StaleProcessingError,
          );
          await db.assertProcessingClaim({
            id: rows[1].entity_id,
            processingRevision: '0',
            locationKey: 'A',
          });
          const due = await knex('refresh_state')
            .where('next_update_at', '<=', knex.fn.now())
            .select();
          expect(due).toHaveLength(1_001);
          for (const i of [0, 1_001]) {
            expect(
              due.find(row => row.entity_id === rows[i].entity_id),
            ).toMatchObject({
              processing_revision: i === 0 ? '9007199254740994' : '1',
              unprocessed_entity: JSON.stringify(changed[i].entity),
              unprocessed_entity_hash: generateStableHash(changed[i].entity),
              location_key: rows[i].location_key,
            });
          }
        });
      }

      it('allows a slow worker to commit after another periodic claim of the same input', async () => {
        const { knex, db } = await createDatabase();
        const due = '2021-04-01 13:37:00';
        await insertRefreshStateRow(knex, {
          entity_id: id,
          entity_ref: stringifyEntityRef(processedEntity),
          unprocessed_entity: JSON.stringify(processedEntity),
          errors: '[]',
          next_update_at: due,
          last_discovery_at: due,
        });
        const claim = () =>
          db.transaction(tx =>
            db.getProcessableEntities(tx, { processBatchSize: 1 }),
          );
        const {
          items: [first],
        } = await claim();
        await knex('refresh_state')
          .where({ entity_id: id })
          .update({ next_update_at: due });
        const {
          items: [second],
        } = await claim();
        expect(first.processingRevision).toBe('0');
        expect(second.processingRevision).toBe(first.processingRevision);

        await db.transaction(tx =>
          db.updateProcessedEntity(tx, {
            id: first.id,
            processingRevision: first.processingRevision,
            processedEntity,
            resultHash: 'slow',
            relations: [],
            deferredEntities: new Map(),
            refreshKeys: [],
          }),
        );
        expect(
          await knex('refresh_state').where({ entity_id: id }).first(),
        ).toMatchObject({
          result_hash: 'slow',
        });
      });

      it('updates the refresh state entry with the cache, processed entity and errors', async () => {
        const { knex, db } = await createDatabase();
        await insertRefreshStateRow(knex, {
          entity_id: id,
          location_key: 'key',
          entity_ref: 'location:default/fakelocation',
          unprocessed_entity: '{}',
          processed_entity: '{}',
          errors: '[]',
          next_update_at: '2021-04-01 13:37:00',
          last_discovery_at: '2021-04-01 13:37:00',
        });

        await db.transaction(tx =>
          db.updateProcessedEntity(tx, {
            id,
            processingRevision: '0',
            processedEntity,
            resultHash: '',
            relations: [],
            deferredEntities: new Map(),
            locationKey: 'key',
            refreshKeys: [],
            errors: "['something broke']",
          }),
        );

        const entities = await knex<DbRefreshStateRow>(
          'refresh_state',
        ).select();
        expect(entities.length).toBe(1);
        expect(entities[0].processed_entity).toEqual(
          JSON.stringify(processedEntity),
        );
        expect(entities[0].errors).toEqual("['something broke']");
        expect(entities[0].location_key).toEqual('key');
      });

      it('commits processing and stitch scheduling together', async () => {
        const { knex, db } = await createDatabase();
        await insertRefreshStateRow(knex, {
          entity_id: id,
          entity_ref: 'location:default/fakelocation',
          unprocessed_entity: '{}',
          processed_entity: '{}',
          errors: '[]',
          next_update_at: '2021-04-01 13:37:00',
          last_discovery_at: '2021-04-01 13:37:00',
        });

        await db.transaction(async tx => {
          await db.updateProcessedEntity(tx, {
            id,
            processingRevision: '0',
            processedEntity,
            resultHash: 'new-result-hash',
            relations: [],
            deferredEntities: new Map(),
            refreshKeys: [],
          });
          await markForStitching({
            knex: tx as Knex.Transaction,
            entityRefs: ['location:default/fakelocation'],
          });
        });

        await expect(
          knex<DbRefreshStateRow>('refresh_state')
            .where({ entity_id: id })
            .first(),
        ).resolves.toEqual(
          expect.objectContaining({
            processed_entity: JSON.stringify(processedEntity),
            result_hash: 'new-result-hash',
          }),
        );
        await expect(
          knex<DbStitchQueueRow>('stitch_queue').select('entity_ref'),
        ).resolves.toEqual([{ entity_ref: 'location:default/fakelocation' }]);
      });

      it('rolls back processing and stitch scheduling together', async () => {
        const { knex, db } = await createDatabase();
        await insertRefreshStateRow(knex, {
          entity_id: id,
          entity_ref: 'location:default/fakelocation',
          unprocessed_entity: '{}',
          processed_entity: '{}',
          errors: '[]',
          next_update_at: '2021-04-01 13:37:00',
          last_discovery_at: '2021-04-01 13:37:00',
        });

        await expect(
          db.transaction(async tx => {
            await db.updateProcessedEntity(tx, {
              id,
              processingRevision: '0',
              processedEntity,
              resultHash: 'new-result-hash',
              relations: [],
              deferredEntities: new Map(),
              refreshKeys: [],
            });
            await markForStitching({
              knex: tx as Knex.Transaction,
              entityRefs: ['location:default/fakelocation'],
            });
            throw new Error('rollback');
          }),
        ).rejects.toThrow('rollback');

        await expect(
          knex<DbRefreshStateRow>('refresh_state')
            .where({ entity_id: id })
            .first(),
        ).resolves.toEqual(
          expect.objectContaining({
            processed_entity: '{}',
            result_hash: null,
          }),
        );
        await expect(knex<DbStitchQueueRow>('stitch_queue')).resolves.toEqual(
          [],
        );
      });

      if (databaseId.startsWith('POSTGRES')) {
        it.each(['commit', 'rollback'] as const)(
          'does not claim uncommitted processing work before %s',
          async outcome => {
            const { knex, db } = await createDatabase();
            const entityRef = 'location:default/fakelocation';
            await insertRefreshStateRow(knex, {
              entity_id: id,
              entity_ref: entityRef,
              unprocessed_entity: '{}',
              processed_entity: '{}',
              errors: '[]',
              next_update_at: '2021-04-01 13:37:00',
              last_discovery_at: '2021-04-01 13:37:00',
            });
            await knex('stitch_queue').insert({
              entity_ref: entityRef,
              stitch_ticket: 'previous-request',
              next_stitch_at: '1971-01-01T00:00:00.000',
            });
            let ready!: () => void;
            const staged = new Promise<void>(resolve => {
              ready = resolve;
            });
            let release!: () => void;
            const released = new Promise<void>(resolve => {
              release = resolve;
            });
            const processing = db.transaction(async tx => {
              await db.updateProcessedEntity(tx, {
                id,
                processingRevision: '0',
                processedEntity,
                resultHash: 'new-result-hash',
                relations: [],
                deferredEntities: new Map(),
                refreshKeys: [],
              });
              await markForStitching({
                knex: tx as Knex.Transaction,
                entityRefs: [entityRef],
              });
              ready();
              await released;
              if (outcome === 'rollback') throw new Error('rollback');
            });
            // Attach rejection handling before coordinating concurrent work.
            const settled = processing.then(
              () => undefined,
              error => error,
            );
            try {
              await Promise.race([staged, processing]);
              const claims = await knex.transaction(async tx => {
                await tx.raw("set local statement_timeout = '2s'");
                return getDeferredStitchableEntities({
                  knex: tx,
                  batchSize: 1,
                  stitchTimeout: { minutes: 1 },
                });
              });
              expect(claims).toEqual([]);
              await expect(
                knex('refresh_state').where('entity_id', id).first(),
              ).resolves.toMatchObject({
                processed_entity: '{}',
                result_hash: null,
              });
            } finally {
              release();
              await settled;
            }
            expect(await settled).toEqual(
              outcome === 'commit' ? undefined : new Error('rollback'),
            );
            const request = await knex('stitch_queue').first();
            expect(request.stitch_ticket === 'previous-request').toBe(
              outcome === 'rollback',
            );
            const [claim] = await getDeferredStitchableEntities({
              knex,
              batchSize: 1,
              stitchTimeout: { minutes: 1 },
            });
            expect(claim.entityRef).toBe(entityRef);
            expect(claim.stitchTicket).not.toBe(request.stitch_ticket);
            await expect(
              knex('refresh_state').where('entity_id', id).first(),
            ).resolves.toMatchObject({
              processed_entity:
                outcome === 'commit' ? JSON.stringify(processedEntity) : '{}',
              result_hash: outcome === 'commit' ? 'new-result-hash' : null,
            });
          },
        );
        it('recovers provider and processing transactions from a refresh-state/queue deadlock', async () => {
          const { knex, db } = await createDatabase();
          const provider = new DefaultProviderDatabase({
            database: knex,
            logger: defaultLogger,
          });
          const entities: Entity[] = ['a', 'b', 'c'].map(name => ({
            apiVersion: 'backstage.io/v1alpha1',
            kind: 'Component',
            metadata: { name },
          }));
          await provider.transaction(async tx =>
            provider.replaceUnprocessedEntities(
              tx,
              await provider.prepareUnprocessedEntities({
                type: 'full',
                sourceKey: 'provider',
                entities: entities.map(entity => ({ entity })),
              }),
            ),
          );
          // Deleting a cascades to its relation and queues the source b.
          const a = await knex<DbRefreshStateRow>('refresh_state')
            .where('entity_ref', 'component:default/a')
            .first();
          await knex<DbRelationsRow>('relations').insert({
            originating_entity_id: a!.entity_id,
            source_entity_ref: 'component:default/b',
            target_entity_ref: 'component:default/a',
            type: 'dependsOn',
          });
          await knex<DbStitchQueueRow>('stitch_queue').insert({
            entity_ref: 'component:default/b',
            stitch_ticket: 'old-ticket',
            next_stitch_at: knex.fn.now(),
          });

          let providerReady!: () => void;
          let processingReady!: () => void;
          const providerLockedQueue = new Promise<void>(resolve => {
            providerReady = resolve;
          });
          const processingLockedRefresh = new Promise<void>(resolve => {
            processingReady = resolve;
          });
          const attempts = { provider: 0, processing: 0 };
          const input = { ...entities[2], spec: { input: 'new' } };
          const output = { ...entities[2], spec: { output: 'new' } };

          // Deadlock retries must reuse the original claim, not adopt new input.
          const c = await knex<DbRefreshStateRow>('refresh_state')
            .where('entity_ref', 'component:default/c')
            .first();
          const results = await Promise.allSettled([
            provider.transaction(async tx => {
              attempts.provider++;
              try {
                // A mixed provider mutation removes first, then upserts. Split
                // those phases only to coordinate the real database operations.
                await provider.replaceUnprocessedEntities(
                  tx,
                  await provider.prepareUnprocessedEntities({
                    type: 'delta',
                    sourceKey: 'provider',
                    removed: [{ entityRef: 'component:default/a' }],
                    added: [],
                  }),
                );
                providerReady();
                if (attempts.provider === 1) {
                  await processingLockedRefresh;
                }
                await provider.replaceUnprocessedEntities(
                  tx,
                  await provider.prepareUnprocessedEntities({
                    type: 'delta',
                    sourceKey: 'provider',
                    removed: [],
                    added: [{ entity: input }],
                  }),
                );
              } finally {
                providerReady();
              }
            }),
            retryOnDeadlock(
              () =>
                db.transaction(async tx => {
                  attempts.processing++;
                  try {
                    const { relationsChange } = await db.updateProcessedEntity(
                      tx,
                      {
                        id: c!.entity_id,
                        processingRevision: String(c!.processing_revision),
                        processedEntity: output,
                        resultHash: 'new-result',
                        errors: '[]',
                        relations: [
                          {
                            source: {
                              kind: 'Component',
                              namespace: 'default',
                              name: 'b',
                            },
                            target: {
                              kind: 'Component',
                              namespace: 'default',
                              name: 'c',
                            },
                            type: 'dependsOn',
                          },
                        ],
                        deferredEntities: new Map(),
                        refreshKeys: [],
                      },
                    );
                    processingReady();
                    if (attempts.processing === 1) {
                      await providerLockedQueue;
                    }
                    await markForStitching({
                      knex: tx as Knex.Transaction,
                      entityRefs: [
                        'component:default/c',
                        ...relationsChange.inserted.map(
                          r => r.source_entity_ref,
                        ),
                        ...relationsChange.deleted.map(
                          r => r.source_entity_ref,
                        ),
                      ],
                    });
                  } finally {
                    processingReady();
                  }
                }),
              knex,
            ),
          ]);
          expect(Object.values(attempts).sort()).toEqual([1, 2]);
          const stale = attempts.processing === 2;
          const rejected = {
            status: 'rejected',
            reason: expect.any(StaleProcessingError),
          };
          expect(results).toEqual([
            { status: 'fulfilled', value: undefined },
            stale ? rejected : { status: 'fulfilled', value: undefined },
          ]);
          const rows = await knex<DbRefreshStateRow>('refresh_state').orderBy(
            'entity_ref',
          );
          expect(rows.map(row => row.entity_ref)).toEqual([
            'component:default/b',
            'component:default/c',
          ]);
          expect(JSON.parse(rows[1].unprocessed_entity)).toEqual(input);
          expect(JSON.parse(rows[1].processed_entity!)).toEqual(
            stale ? null : output,
          );
          expect(rows[1].result_hash).toBe(stale ? null : 'new-result');
          expect(
            await knex<DbRelationsRow>('relations')
              .select('source_entity_ref', 'target_entity_ref', 'type')
              .orderBy('target_entity_ref'),
          ).toEqual(
            (stale ? [] : ['c']).map(name => ({
              source_entity_ref: 'component:default/b',
              target_entity_ref: `component:default/${name}`,
              type: 'dependsOn',
            })),
          );
          const queued = await knex<DbStitchQueueRow>('stitch_queue').orderBy(
            'entity_ref',
          );
          // The removed entity is queued too, so that the stitcher can turn
          // its final row into a tombstone.
          expect(queued.map(row => row.entity_ref)).toEqual([
            'component:default/a',
            'component:default/b',
            ...(stale ? [] : ['component:default/c']),
          ]);
          expect(
            queued.find(row => row.entity_ref === 'component:default/b')!
              .stitch_ticket,
          ).not.toBe('old-ticket');
        });
      }

      it.each(['success', 'errors'] as const)(
        'rolls back %s persistence when stitch scheduling fails',
        async result => {
          const { knex, db } = await createDatabase();
          await insertRefreshStateRow(knex, {
            entity_id: id,
            entity_ref: 'location:default/fakelocation',
            unprocessed_entity: '{}',
            processed_entity: '{}',
            errors: '[]',
            next_update_at: '2021-04-01 13:37:00',
            last_discovery_at: '2021-04-01 13:37:00',
          });

          await expect(
            db.transaction(async tx => {
              if (result === 'success') {
                await db.updateProcessedEntity(tx, {
                  id,
                  processingRevision: '0',
                  processedEntity,
                  resultHash: 'new-result-hash',
                  errors: '["processing error"]',
                  relations: [],
                  deferredEntities: new Map(),
                  refreshKeys: [],
                });
              } else {
                await db.updateProcessedEntityErrors(tx, {
                  id,
                  processingRevision: '0',
                  resultHash: 'new-result-hash',
                  errors: '["processing error"]',
                });
              }
              await expect(
                (tx as Knex.Transaction)<DbRefreshStateRow>('refresh_state')
                  .where({ entity_id: id })
                  .first(),
              ).resolves.toEqual(
                expect.objectContaining({
                  processed_entity:
                    result === 'success'
                      ? JSON.stringify(processedEntity)
                      : '{}',
                  result_hash: 'new-result-hash',
                  errors: '["processing error"]',
                }),
              );
              // Exercise a real enqueue failure: entity_ref is NOT NULL.
              // The first chunk is valid, so its inserts must roll back too.
              await markForStitching({
                knex: tx as Knex.Transaction,
                entityRefs: [
                  ...Array.from(
                    { length: 100 },
                    (_, i) => `component:default/item-${i}`,
                  ),
                  null as unknown as string,
                ],
              });
            }),
          ).rejects.toMatchObject({
            message: expect.stringMatching(/not[- ]null|cannot be null/i),
          });

          await expect(
            knex<DbRefreshStateRow>('refresh_state')
              .where({ entity_id: id })
              .first(),
          ).resolves.toEqual(
            expect.objectContaining({
              processed_entity: '{}',
              result_hash: null,
              errors: '[]',
            }),
          );
          await expect(knex<DbStitchQueueRow>('stitch_queue')).resolves.toEqual(
            [],
          );
        },
      );

      it('removes old relations and stores the new relationships', async () => {
        const { knex, db } = await createDatabase();
        await insertRefreshStateRow(knex, {
          entity_id: id,
          entity_ref: 'location:default/fakelocation',
          unprocessed_entity: '{}',
          processed_entity: '{}',
          errors: '[]',
          next_update_at: '2021-04-01 13:37:00',
          last_discovery_at: '2021-04-01 13:37:00',
        });

        const relations = [
          {
            source: {
              kind: 'Component',
              namespace: 'Default',
              name: 'foo',
            },
            target: {
              kind: 'Component',
              namespace: 'Default',
              name: 'foo',
            },
            type: 'memberOf',
          },
        ];

        let updateResult = await db.transaction(tx =>
          db.updateProcessedEntity(tx, {
            id,
            processingRevision: '0',
            processedEntity,
            resultHash: '',
            relations: relations,
            deferredEntities: new Map(),
            refreshKeys: [],
          }),
        );

        let savedRelations = await knex<DbRelationsRow>('relations')
          .where({ originating_entity_id: id })
          .select();
        expect(savedRelations.length).toBe(1);
        expect(savedRelations[0]).toEqual({
          originating_entity_id: id,
          source_entity_ref: 'component:default/foo',
          type: 'memberOf',
          target_entity_ref: 'component:default/foo',
        });
        expect(updateResult.relationsChange).toEqual({
          deleted: [],
          inserted: [
            {
              source_entity_ref: 'component:default/foo',
              type: 'memberOf',
              target_entity_ref: 'component:default/foo',
            },
          ],
        });

        updateResult = await db.transaction(tx =>
          db.updateProcessedEntity(tx, {
            id,
            processingRevision: '0',
            processedEntity,
            resultHash: '',
            relations: relations,
            deferredEntities: new Map(),
            refreshKeys: [],
          }),
        );

        savedRelations = await knex<DbRelationsRow>('relations')
          .where({ originating_entity_id: id })
          .select();
        expect(savedRelations.length).toBe(1);
        expect(savedRelations[0]).toEqual({
          originating_entity_id: id,
          source_entity_ref: 'component:default/foo',
          type: 'memberOf',
          target_entity_ref: 'component:default/foo',
        });
        // Same relations as before — no changes
        expect(updateResult.relationsChange).toEqual({
          deleted: [],
          inserted: [],
        });
      });

      it('adds deferred entities to the refresh_state table to be picked up later', async () => {
        const { knex, db } = await createDatabase();
        await insertRefreshStateRow(knex, {
          entity_id: id,
          entity_ref: 'location:default/fakelocation',
          unprocessed_entity: '{}',
          processed_entity: '{}',
          errors: '[]',
          next_update_at: '2021-04-01 13:37:00',
          last_discovery_at: '2021-04-01 13:37:00',
        });

        const deferredEntities = [
          {
            entity: {
              apiVersion: '1',
              kind: 'Location',
              metadata: {
                name: 'next',
              },
            },
            locationKey: 'mock',
          },
        ];

        await db.transaction(tx =>
          db.updateProcessedEntity(tx, {
            id,
            processingRevision: '0',
            processedEntity,
            resultHash: '',
            relations: [],
            deferredEntities: byRef(deferredEntities),
            refreshKeys: [],
          }),
        );

        const refreshStateEntries = await knex<DbRefreshStateRow>(
          'refresh_state',
        )
          .where({ entity_ref: stringifyEntityRef(deferredEntities[0].entity) })
          .select();

        expect(refreshStateEntries).toMatchObject([
          {
            source_type: 'entity',
            source_key: id,
            bucket: '',
            ancestor_chain: JSON.stringify([
              stringifyEntityRef(processedEntity),
            ]),
          },
        ]);
      });

      it('updates unprocessed entities with varying location keys', async () => {
        const mockLogger = {
          debug: jest.fn(),
          error: jest.fn(),
          warn: jest.fn(),
        };
        const { knex, db } = await createDatabase(
          mockLogger as unknown as Logger,
        );

        await insertRefreshStateRow(knex, {
          entity_id: id,
          entity_ref: 'location:default/fakelocation',
          unprocessed_entity: '{}',
          unprocessed_entity_hash: generateStableHash({} as any),
          processed_entity: '{}',
          errors: '[]',
          next_update_at: '2021-04-01 13:37:00',
          last_discovery_at: '2021-04-01 13:37:00',
        });

        const otherId = uuid();
        const otherParent = { ...processedEntity, metadata: { name: 'other' } };
        await insertRefreshStateRow(knex, {
          entity_id: otherId,
          entity_ref: 'location:default/other',
          unprocessed_entity: '{}',
          errors: '[]',
          next_update_at: '2021-04-01 13:37:00',
          last_discovery_at: '2021-04-01 13:37:00',
        });

        await db.transaction(async tx => {
          const knexTx = tx as Knex.Transaction;

          const steps = [
            {
              locationKey: undefined,
              expectedLocationKey: null,
              testKey: 'a',
              expectedTestKey: 'a',
            },
            {
              locationKey: undefined,
              expectedLocationKey: null,
              testKey: 'b',
              expectedTestKey: 'b',
            },
            {
              locationKey: 'x',
              expectedLocationKey: 'x',
              testKey: 'c',
              expectedTestKey: 'c',
            },
            {
              locationKey: 'y',
              expectedLocationKey: 'x',
              otherParent: true,
              testKey: 'd',
              expectedTestKey: 'c',
              expectConflict: true,
            },
            {
              locationKey: undefined,
              expectedLocationKey: 'x',
              otherParent: true,
              testKey: 'e',
              expectedTestKey: 'c',
              expectConflict: true,
            },
            {
              locationKey: 'x',
              expectedLocationKey: 'x',
              testKey: 'f',
              expectedTestKey: 'f',
            },
            {
              locationKey: 'y',
              expectedLocationKey: 'y',
              testKey: 'g',
              expectedTestKey: 'g',
            },
            {
              locationKey: undefined,
              expectedLocationKey: null,
              testKey: 'h',
              expectedTestKey: 'h',
            },
          ];
          for (const step of steps) {
            mockLogger.debug.mockClear();
            mockLogger.warn.mockClear();
            mockLogger.error.mockClear();

            const child = {
              apiVersion: '1',
              kind: 'Component',
              metadata: { name: '1' },
              spec: { type: step.testKey },
            };
            await db.updateProcessedEntity(tx, {
              id: step.otherParent ? otherId : id,
              processingRevision: '0',
              processedEntity: step.otherParent ? otherParent : processedEntity,
              resultHash: '',
              relations: [],
              refreshKeys: [],
              deferredEntities: byRef([
                { entity: child, locationKey: step.locationKey },
              ]),
            });

            if (step.expectConflict) {
              // eslint-disable-next-line jest/no-conditional-expect
              expect(mockLogger.warn).toHaveBeenCalledWith(
                // eslint-disable-next-line jest/no-conditional-expect
                expect.stringMatching(/^Detected conflicting entityRef/),
              );
            } else {
              // eslint-disable-next-line jest/no-conditional-expect
              expect(mockLogger.warn).not.toHaveBeenCalled();
            }

            const states = await knexTx<DbRefreshStateRow>(
              'refresh_state',
            ).select();
            expect(states).toEqual(
              expect.arrayContaining([
                expect.objectContaining({
                  entity_ref: 'component:default/1',
                  location_key: step.expectedLocationKey,
                }),
                expect.objectContaining({
                  entity_ref: 'location:default/fakelocation',
                  location_key: null,
                }),
              ]),
            );
            const unprocessed = states.find(
              state => state.entity_ref === 'component:default/1',
            )!;
            const entity = JSON.parse(unprocessed.unprocessed_entity) as Entity;
            expect(entity.spec?.type).toEqual(step.expectedTestKey);

            expect(unprocessed).toMatchObject({
              source_type: 'entity',
              source_key: id,
              ancestor_chain: JSON.stringify([
                stringifyEntityRef(processedEntity),
              ]),
            });

            expect(mockLogger.error).not.toHaveBeenCalled();
          }
        });
      });

      const otherSource = 'other parent';
      const provider = 'provider';
      const sameSource = 'same parent';
      it.each([
        { source: otherSource, locationKey: 'new', expectedKey: 'old' },
        { source: otherSource, locationKey: undefined, expectedKey: 'old' },
        { source: provider, locationKey: 'new', expectedKey: 'old' },
        { source: provider, locationKey: undefined, expectedKey: 'old' },
        { source: sameSource, locationKey: 'new', expectedKey: 'new' },
      ])(
        'stores $expectedKey when emitting $locationKey for a child owned by $source',
        async ({ source, locationKey, expectedKey }) => {
          const { knex, db } = await createDatabase();
          const parentRef = stringifyEntityRef(processedEntity);
          const childRef = 'component:default/child';
          const parent = {
            entity_id: id,
            entity_ref: parentRef,
            unprocessed_entity: '{}',
            errors: '[]',
            next_update_at: '2021-04-01 13:37:00',
            last_discovery_at: '2021-04-01 13:37:00',
          };
          const otherId = uuid();
          const otherRef = 'location:default/other';
          await insertRefreshStateRow(knex, parent);
          await insertRefreshStateRow(knex, {
            ...parent,
            entity_id: otherId,
            entity_ref: otherRef,
          });

          const emit = (key: string | undefined, type: string) => {
            const entity = {
              apiVersion: '1',
              kind: 'Component',
              metadata: { name: 'child' },
              spec: { type },
            };
            return db.transaction(tx =>
              db.updateProcessedEntity(tx, {
                id,
                processingRevision: '0',
                processedEntity,
                resultHash: '',
                relations: [],
                refreshKeys: [],
                deferredEntities: byRef([{ entity, locationKey: key }]),
              }),
            );
          };

          await emit('old', 'old');
          const owner =
            source === provider
              ? {
                  source_type: 'provider',
                  source_key: 'provider',
                  ancestor_chain: '[]',
                }
              : {
                  source_type: 'entity',
                  source_key: source === sameSource ? id : otherId,
                  ancestor_chain: JSON.stringify([
                    source === sameSource ? parentRef : otherRef,
                  ]),
                };
          await knex('refresh_state')
            .where({ entity_ref: childRef })
            .update(owner);
          await emit(locationKey, 'new');

          const child = await knex<DbRefreshStateRow>('refresh_state')
            .where({ entity_ref: childRef })
            .first();
          expect(child?.location_key).toBe(expectedKey);
          const entity = JSON.parse(child!.unprocessed_entity) as Entity;
          expect(entity.spec?.type).toBe(expectedKey);
          expect(child).toMatchObject(owner);
        },
      );

      it('stores the refresh keys for the entity where key length is 255 chars or less', async () => {
        const mockLogger = {
          debug: jest.fn(),
          error: jest.fn(),
          warn: jest.fn(),
        };
        const { knex, db } = await createDatabase(
          mockLogger as unknown as Logger,
        );
        await insertRefreshStateRow(knex, {
          entity_id: id,
          entity_ref: 'location:default/fakelocation',
          unprocessed_entity: '{}',
          processed_entity: '{}',
          errors: '[]',
          next_update_at: '2021-04-01 13:37:00',
          last_discovery_at: '2021-04-01 13:37:00',
        });

        const deferredEntities = [
          {
            entity: {
              apiVersion: '1',
              kind: 'Location',
              metadata: {
                name: 'next',
              },
            },
            locationKey: 'mock',
          },
        ];

        await db.transaction(tx =>
          db.updateProcessedEntity(tx, {
            id,
            processingRevision: '0',
            processedEntity,
            resultHash: '',
            relations: [],
            deferredEntities: byRef(deferredEntities),
            refreshKeys: [{ key: 'protocol:foo-bar.com' }],
          }),
        );

        const refreshKeys = await knex<DbRefreshKeysRow>('refresh_keys')
          .where({ entity_id: id })
          .select();

        expect(refreshKeys[0]).toEqual({
          entity_id: id,
          key: 'protocol:foo-bar.com',
        });
      });

      it('stores the refresh keys for the entity where key length is greater than 255 chars', async () => {
        const mockLogger = {
          debug: jest.fn(),
          error: jest.fn(),
          warn: jest.fn(),
        };
        const { knex, db } = await createDatabase(
          mockLogger as unknown as Logger,
        );
        await insertRefreshStateRow(knex, {
          entity_id: id,
          entity_ref: 'location:default/fakelocation',
          unprocessed_entity: '{}',
          processed_entity: '{}',
          errors: '[]',
          next_update_at: '2021-04-01 13:37:00',
          last_discovery_at: '2021-04-01 13:37:00',
        });

        const deferredEntities = [
          {
            entity: {
              apiVersion: '1',
              kind: 'Location',
              metadata: {
                name: 'next',
              },
            },
            locationKey: 'mock',
          },
        ];

        await db.transaction(tx =>
          db.updateProcessedEntity(tx, {
            id,
            processingRevision: '0',
            processedEntity,
            resultHash: '',
            relations: [],
            deferredEntities: byRef(deferredEntities),
            refreshKeys: [
              {
                key: `url:https://example.com/foo-bar-test-group/very-long-group-name-that-exceeds-255-characters-just-to-test-the-limits-of-url-length-in-the-catalog-info-yaml-file-and-see-how-the-backstage-system-handles-it-making/test-this-alright-1/-/blob/main/catalog-info.yaml`,
              },
            ],
          }),
        );

        const refreshKeys = await knex<DbRefreshKeysRow>('refresh_keys')
          .where({ entity_id: id })
          .select();

        expect(refreshKeys[0]).toEqual({
          entity_id: id,
          key: `url:https://example.com/foo-bar-test-group/very-long-group-name-that-exceeds-255-characters-just-to-test-the-limits-of-url-length-in-the-catalog-info-yaml-file-and-see-how-the-back#sha256:edfb606500d184900e63891e5279d35bf0069ea251e90d15c0a430de6023d905`,
        });
      });
    });

    describe('updateEntityCache', () => {
      it('updates the entityCache', async () => {
        const { knex, db } = await createDatabase();
        const id = '123';
        await insertRefreshStateRow(knex, {
          entity_id: id,
          entity_ref: 'location:default/fakelocation',
          unprocessed_entity: '{}',
          processed_entity: '{}',
          errors: '[]',
          next_update_at: '2021-04-01 13:37:00',
          last_discovery_at: '2021-04-01 13:37:00',
        });

        const state = { hello: { t: 'something' } };

        await db.transaction(tx =>
          db.updateEntityCache(tx, {
            id,
            processingRevision: '0',
            state,
          }),
        );

        const entities = await knex<DbRefreshStateRow>(
          'refresh_state',
        ).select();
        expect(entities.length).toBe(1);
        expect(entities[0].cache).toEqual(JSON.stringify(state));

        await db.transaction(tx =>
          db.updateEntityCache(tx, {
            id,
            processingRevision: '0',
            state: undefined,
          }),
        );

        const entities2 = await knex<DbRefreshStateRow>(
          'refresh_state',
        ).select();
        expect(entities2.length).toBe(1);
        expect(entities2[0].cache).toEqual('{}');
      });
    });

    describe('getProcessableEntities', () => {
      it('should return entities to process', async () => {
        const { knex, db } = await createDatabase();
        const entity = JSON.stringify({
          kind: 'Location',
          apiVersion: '1.0.0',
          metadata: {
            name: 'xyz',
          },
        } as Entity);

        await insertRefreshStateRow(knex, {
          entity_id: '2',
          entity_ref: 'location:default/new-root',
          unprocessed_entity: entity,
          errors: '[]',
          next_update_at: '2019-01-01 23:00:00',
          last_discovery_at: '2021-04-01 13:37:00',
        });

        await insertRefreshStateRow(knex, {
          entity_id: '1',
          entity_ref: 'location:default/foobar',
          unprocessed_entity: entity,
          errors: '[]',
          next_update_at: '2042-01-01 23:00:00',
          last_discovery_at: '2021-04-01 13:37:00',
        });

        await db.transaction(async tx => {
          // request two items but only one can be processed.
          const result = await db.getProcessableEntities(tx, {
            processBatchSize: 2,
          });
          expect(result.items.length).toEqual(1);
          expect(result.items[0].entityRef).toEqual(
            'location:default/new-root',
          );

          // should not return the same item as there's nothing left to process.
          await expect(
            db.getProcessableEntities(tx, {
              processBatchSize: 2,
            }),
          ).resolves.toEqual({ items: [] });
        });
      });

      if (databaseId !== 'SQLITE_3') {
        it('skips a concurrent claim and rolls back the schedule without changing the revision', async () => {
          const { knex, db } = await createDatabase();
          const due = '2021-04-01 13:37:00';
          await insertRefreshStateRow(knex, {
            entity_id: uuid(),
            entity_ref: 'location:default/locked',
            unprocessed_entity: '{}',
            errors: '[]',
            next_update_at: due,
            last_discovery_at: due,
          });
          const claim = () =>
            db.getProcessableEntities(knex, { processBatchSize: 1 });
          const tx = await knex.transaction();
          try {
            const first = await db.getProcessableEntities(tx, {
              processBatchSize: 1,
            });
            expect(first.items[0].processingRevision).toBe('0');
            await expect(claim()).resolves.toEqual({ items: [] });
          } finally {
            await tx.rollback();
          }
          const afterRollback = await claim();
          expect(afterRollback.items[0].processingRevision).toBe('0');
        });
      }

      it('distinguishes adjacent revisions beyond Number.MAX_SAFE_INTEGER', async () => {
        const { knex, db } = await createDatabase();
        const id = uuid();
        await insertRefreshStateRow(knex, {
          entity_id: id,
          entity_ref: 'location:default/large',
          unprocessed_entity: '{}',
          processing_revision: '9007199254740993',
          errors: '[]',
          next_update_at: '2021-04-01 13:37:00',
          last_discovery_at: '2021-04-01 13:37:00',
        });
        const { items } = await db.transaction(tx =>
          db.getProcessableEntities(tx, { processBatchSize: 1 }),
        );
        expect(items[0].processingRevision).toBe('9007199254740993');
        await expect(
          db.transaction(tx =>
            db.updateEntityCache(tx, {
              id,
              processingRevision: '9007199254740992',
              state: {},
            }),
          ),
        ).rejects.toThrow(StaleProcessingError);
        const state = { processor: { value: 'current' } };
        await db.transaction(tx =>
          db.updateEntityCache(tx, {
            id,
            processingRevision: items[0].processingRevision,
            state,
          }),
        );
        expect(await knex('refresh_state').first()).toMatchObject({
          cache: JSON.stringify(state),
        });
      });

      it('should update the next_refresh interval with a timestamp that includes refresh spread', async () => {
        const { knex, db } = await createDatabase();
        const entity = JSON.stringify({
          kind: 'Location',
          apiVersion: '1.0.0',
          metadata: {
            name: 'xyz',
          },
        } as Entity);
        await insertRefreshStateRow(knex, {
          entity_id: '2',
          entity_ref: 'location:default/new-root',
          unprocessed_entity: entity,
          errors: '[]',
          next_update_at: '2019-01-01 23:00:00',
          last_discovery_at: '2021-04-01 13:37:00',
        });
        await db.transaction(async tx => {
          // Result does not include the updated timestamp
          await db.getProcessableEntities(tx, {
            processBatchSize: 1,
          });
        });
        const now = DateTime.local();
        const result = await knex<DbRefreshStateRow>('refresh_state')
          .where('entity_ref', 'location:default/new-root')
          .select();
        const nextUpdate = timestampToDateTime(result[0].next_update_at);
        const nextUpdateDiff = nextUpdate.diff(now, 'seconds');
        expect(nextUpdateDiff.seconds).toBeGreaterThanOrEqual(90);
      });
    });

    describe('listParents', () => {
      function makeEntity(
        ref: string,
        ancestors: DbRefreshStateRow[] = [],
      ): DbRefreshStateRow {
        return {
          entity_id: uuid(),
          entity_ref: ref,
          source_type: ancestors.length ? 'entity' : 'provider',
          source_key: ancestors[0]?.entity_id ?? 'source',
          ancestor_chain: JSON.stringify(ancestors.map(row => row.entity_ref)),
          unprocessed_entity: JSON.stringify({
            kind: 'Location',
            apiVersion: '1.0.0',
            metadata: {
              name: 'xyz',
            },
          }),
          errors: '[]',
          next_update_at: '2019-01-01 23:00:00',
          last_discovery_at: '2021-04-01 13:37:00',
        };
      }

      it('returns parents in one statement', async () => {
        const { knex, db } = await createDatabase();

        const root = makeEntity('location:default/root-2');
        const parent = makeEntity('location:default/root-1', [root]);
        const child = makeEntity('component:default/foobar', [parent, root]);
        await knex<DbRefreshStateRow>('refresh_state').insert([
          root,
          parent,
          child,
        ]);

        const onQuery = jest.fn();
        knex.on('query', onQuery);
        const result1 = await db.listParents({
          entityRefs: [child.entity_ref, parent.entity_ref],
        });
        knex.off('query', onQuery);
        expect(onQuery).toHaveBeenCalledTimes(1);
        expect(result1.entityRefs.sort()).toEqual([
          'location:default/root-1',
          'location:default/root-2',
        ]);

        const result2 = await db.listParents({
          entityRefs: ['location:default/root-1'],
        });
        expect(result2.entityRefs).toEqual(['location:default/root-2']);

        const result3 = await db.listParents({
          entityRefs: ['location:default/root-2'],
        });
        expect(result3.entityRefs).toEqual([]);
        expect(result3.unreferencedRefs.size).toBe(0);
      });

      it('distinguishes retained orphans from missing entities', async () => {
        const { knex, db } = await createDatabase();
        const orphan = 'component:default/orphan';
        const missing = 'component:default/missing';
        const retained = makeEntity(orphan);
        await insertRefreshStateRow(knex, {
          ...retained,
          source_type: 'unknown',
          source_key: retained.entity_id,
          orphan: true,
        });

        const { unreferencedRefs } = await db.listParents({
          entityRefs: [orphan, missing, orphan],
        });
        expect(unreferencedRefs).toEqual(new Set([orphan, missing]));
        await expect(db.hasMissingEntities(unreferencedRefs)).resolves.toBe(
          true,
        );

        await insertRefreshStateRow(knex, makeEntity(missing));
        await expect(db.hasMissingEntities(unreferencedRefs)).resolves.toBe(
          false,
        );
      });
    });
  },
);
