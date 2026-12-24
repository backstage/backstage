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
import { Knex } from 'knex';
import { randomUUID as uuid } from 'node:crypto';
import { Logger } from 'winston';
import { DateTime } from 'luxon';
import { applyDatabaseMigrations } from './migrations';
import { DefaultProcessingDatabase } from './DefaultProcessingDatabase';
import { markForStitching } from './operations/stitcher/markForStitching';
import { DefaultProviderDatabase } from './DefaultProviderDatabase';
import {
  DbRefreshKeysRow,
  DbRefreshStateReferencesRow,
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

    const insertRefRow = async (db: Knex, ref: DbRefreshStateReferencesRow) => {
      return db<DbRefreshStateReferencesRow>('refresh_state_references').insert(
        ref,
      );
    };

    const insertRefreshStateRow = async (db: Knex, ref: DbRefreshStateRow) => {
      await db<DbRefreshStateRow>('refresh_state').insert(ref);
    };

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

      it('fails when an entity is processed with a different locationKey', async () => {
        const { db } = await createDatabase();
        await db.transaction(async tx => {
          await expect(() =>
            db.updateProcessedEntity(tx, {
              id,
              processedEntity,
              resultHash: '',
              relations: [],
              deferredEntities: [],
              refreshKeys: [],
            }),
          ).rejects.toThrow(
            `Conflicting write of processing result for ${id} with location key 'undefined'`,
          );
        });
      });

      it('fails when the locationKey is different', async () => {
        const options = {
          id,
          processedEntity,
          resultHash: '',
          relations: [],
          deferredEntities: [],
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
          location_key: 'key',
          errors: '[]',
          next_update_at: '2021-04-01 13:37:00',
          last_discovery_at: '2021-04-01 13:37:00',
        });
        await db.transaction(tx => db.updateProcessedEntity(tx, options));

        const entities = await knex<DbRefreshStateRow>(
          'refresh_state',
        ).select();
        expect(entities.length).toBe(1);

        await db.transaction(tx =>
          expect(
            db.updateProcessedEntity(tx, {
              ...options,
              resultHash: '',
              locationKey: 'fail',
              refreshKeys: [],
            }),
          ).rejects.toThrow(
            `Conflicting write of processing result for ${id} with location key 'fail'`,
          ),
        );
      });

      it('updates the refresh state entry with the cache, processed entity and errors', async () => {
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

        await db.transaction(tx =>
          db.updateProcessedEntity(tx, {
            id,
            processedEntity,
            resultHash: '',
            relations: [],
            deferredEntities: [],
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
            processedEntity,
            resultHash: 'new-result-hash',
            relations: [],
            deferredEntities: [],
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
              processedEntity,
              resultHash: 'new-result-hash',
              relations: [],
              deferredEntities: [],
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
                processedEntity,
                resultHash: 'new-result-hash',
                relations: [],
                deferredEntities: [],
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
          await provider.transaction(tx =>
            provider.replaceUnprocessedEntities(tx, {
              type: 'full',
              sourceKey: 'provider',
              items: entities.map(entity => ({ entity })),
            }),
          );
          const c = await knex<DbRefreshStateRow>('refresh_state')
            .where('entity_ref', 'component:default/c')
            .first();
          const b = await knex<DbRefreshStateRow>('refresh_state')
            .where('entity_ref', 'component:default/b')
            .first();
          await knex<DbRelationsRow>('relations').insert({
            originating_entity_id: b!.entity_id,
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

          const results = await Promise.allSettled([
            provider.transaction(async tx => {
              attempts.provider++;
              try {
                // A mixed provider mutation removes first, then upserts. Split
                // those phases only to coordinate the real database operations.
                await provider.replaceUnprocessedEntities(tx, {
                  type: 'delta',
                  sourceKey: 'provider',
                  removed: [{ entityRef: 'component:default/a' }],
                  added: [],
                });
                providerReady();
                if (attempts.provider === 1) {
                  await processingLockedRefresh;
                }
                await provider.replaceUnprocessedEntities(tx, {
                  type: 'delta',
                  sourceKey: 'provider',
                  removed: [],
                  added: [{ entity: input }],
                });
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
                        deferredEntities: [],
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
          expect(results).toEqual([
            { status: 'fulfilled', value: undefined },
            { status: 'fulfilled', value: undefined },
          ]);
          expect(Object.values(attempts).sort()).toEqual([1, 2]);
          const rows = await knex<DbRefreshStateRow>('refresh_state').orderBy(
            'entity_ref',
          );
          expect(rows.map(row => row.entity_ref)).toEqual([
            'component:default/b',
            'component:default/c',
          ]);
          expect(JSON.parse(rows[1].unprocessed_entity)).toEqual(input);
          expect(JSON.parse(rows[1].processed_entity!)).toEqual(output);
          expect(rows[1].result_hash).toBe('new-result');
          expect(
            await knex<DbRelationsRow>('relations')
              .select('source_entity_ref', 'target_entity_ref', 'type')
              .orderBy('target_entity_ref'),
          ).toEqual([
            {
              source_entity_ref: 'component:default/b',
              target_entity_ref: 'component:default/a',
              type: 'dependsOn',
            },
            {
              source_entity_ref: 'component:default/b',
              target_entity_ref: 'component:default/c',
              type: 'dependsOn',
            },
          ]);
          const queued = await knex<DbStitchQueueRow>('stitch_queue').orderBy(
            'entity_ref',
          );
          // The removed entity is queued too, so that the stitcher can turn
          // its final row into a tombstone.
          expect(queued.map(row => row.entity_ref)).toEqual([
            'component:default/a',
            'component:default/b',
            'component:default/c',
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
                  processedEntity,
                  resultHash: 'new-result-hash',
                  errors: '["processing error"]',
                  relations: [],
                  deferredEntities: [],
                  refreshKeys: [],
                });
              } else {
                await db.updateProcessedEntityErrors(tx, {
                  id,
                  processedEntity,
                  relations: [],
                  deferredEntities: [],
                  refreshKeys: [],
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
            processedEntity,
            resultHash: '',
            relations: relations,
            deferredEntities: [],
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
            processedEntity,
            resultHash: '',
            relations: relations,
            deferredEntities: [],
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
            processedEntity,
            resultHash: '',
            relations: [],
            deferredEntities,
            refreshKeys: [],
          }),
        );

        const refreshStateEntries = await knex<DbRefreshStateRow>(
          'refresh_state',
        )
          .where({ entity_ref: stringifyEntityRef(deferredEntities[0].entity) })
          .select();

        expect(refreshStateEntries).toHaveLength(1);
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
          unprocessed_hash: generateStableHash({} as any),
          processed_entity: '{}',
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
              testKey: 'd',
              expectedTestKey: 'c',
              expectConflict: true,
            },
            {
              locationKey: undefined,
              expectedLocationKey: 'x',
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
          ];
          for (const step of steps) {
            mockLogger.debug.mockClear();
            mockLogger.warn.mockClear();
            mockLogger.error.mockClear();

            await db.updateProcessedEntity(tx, {
              id,
              processedEntity,
              resultHash: '',
              relations: [],
              refreshKeys: [],
              deferredEntities: [
                {
                  entity: {
                    apiVersion: '1',
                    kind: 'Component',
                    metadata: {
                      name: '1',
                    },
                    spec: {
                      type: step.testKey,
                    },
                  },
                  locationKey: step.locationKey,
                },
              ],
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

            await expect(
              knexTx<DbRefreshStateReferencesRow>(
                'refresh_state_references',
              ).select(),
            ).resolves.toEqual(
              step.expectConflict
                ? []
                : [
                    // eslint-disable-next-line jest/no-conditional-expect
                    expect.objectContaining({
                      source_entity_ref: 'location:default/fakelocation',
                      target_entity_ref: 'component:default/1',
                    }),
                  ],
            );

            expect(mockLogger.error).not.toHaveBeenCalled();
          }
        });
      });

      it('preserves multi-ancestry when multiple null-key parents emit the same child entity', async () => {
        const { knex, db } = await createDatabase();

        const locationAId = 'locationAId';
        const locationBId = 'locationBId';
        const processedEntityA: Entity = {
          apiVersion: '1',
          kind: 'Location',
          metadata: { name: 'location-a' },
        };
        const processedEntityB: Entity = {
          apiVersion: '1',
          kind: 'Location',
          metadata: { name: 'location-b' },
        };
        await insertRefreshStateRow(knex, {
          entity_id: locationAId,
          entity_ref: stringifyEntityRef(processedEntityA),
          unprocessed_entity: '{}',
          processed_entity: '{}',
          errors: '[]',
          next_update_at: '2021-04-01 13:37:00',
          last_discovery_at: '2021-04-01 13:37:00',
        });
        await insertRefreshStateRow(knex, {
          entity_id: locationBId,
          entity_ref: stringifyEntityRef(processedEntityB),
          unprocessed_entity: '{}',
          processed_entity: '{}',
          errors: '[]',
          next_update_at: '2021-04-01 13:37:00',
          last_discovery_at: '2021-04-01 13:37:00',
        });

        const sharedChild: Entity = {
          apiVersion: '1',
          kind: 'Component',
          metadata: { name: 'shared' },
        };

        // Location A (no location key) emits the shared child
        await db.transaction(tx =>
          db.updateProcessedEntity(tx, {
            id: locationAId,
            processedEntity: processedEntityA,
            resultHash: '',
            relations: [],
            deferredEntities: [{ entity: sharedChild }],
            refreshKeys: [],
          }),
        );

        // Location B (no location key) also emits the same shared child
        await db.transaction(tx =>
          db.updateProcessedEntity(tx, {
            id: locationBId,
            processedEntity: processedEntityB,
            resultHash: '',
            relations: [],
            deferredEntities: [{ entity: sharedChild }],
            refreshKeys: [],
          }),
        );

        // Both location A and location B should remain as ancestors of the shared child
        const refs = await knex<DbRefreshStateReferencesRow>(
          'refresh_state_references',
        ).select();
        const ancestorRefs = refs
          .map(r => r.source_entity_ref)
          .filter(Boolean)
          .sort();
        expect(ancestorRefs).toEqual([
          'location:default/location-a',
          'location:default/location-b',
        ]);
      });

      it('steals references when a keyed location claims an entity previously owned with null key, %p', async () => {
        const { knex, db } = await createDatabase();

        const nullKeyLocationId = 'nullKeyLocationId';
        const keyedLocationId = 'keyedLocationId';
        const processedEntityNullKey: Entity = {
          apiVersion: '1',
          kind: 'Location',
          metadata: { name: 'null-key-location' },
        };
        const processedEntityKeyed: Entity = {
          apiVersion: '1',
          kind: 'Location',
          metadata: { name: 'keyed-location' },
        };
        await insertRefreshStateRow(knex, {
          entity_id: nullKeyLocationId,
          entity_ref: stringifyEntityRef(processedEntityNullKey),
          unprocessed_entity: '{}',
          processed_entity: '{}',
          errors: '[]',
          next_update_at: '2021-04-01 13:37:00',
          last_discovery_at: '2021-04-01 13:37:00',
        });
        await insertRefreshStateRow(knex, {
          entity_id: keyedLocationId,
          entity_ref: stringifyEntityRef(processedEntityKeyed),
          unprocessed_entity: '{}',
          processed_entity: '{}',
          errors: '[]',
          next_update_at: '2021-04-01 13:37:00',
          last_discovery_at: '2021-04-01 13:37:00',
        });

        const sharedChild: Entity = {
          apiVersion: '1',
          kind: 'Component',
          metadata: { name: 'shared' },
        };

        // Null-key location emits the child (weak/null ownership)
        await db.transaction(tx =>
          db.updateProcessedEntity(tx, {
            id: nullKeyLocationId,
            processedEntity: processedEntityNullKey,
            resultHash: '',
            relations: [],
            deferredEntities: [{ entity: sharedChild }],
            refreshKeys: [],
          }),
        );

        // Keyed location claims the same child (strong ownership, steals from null-key location)
        await db.transaction(tx =>
          db.updateProcessedEntity(tx, {
            id: keyedLocationId,
            processedEntity: processedEntityKeyed,
            resultHash: '',
            relations: [],
            deferredEntities: [
              { entity: sharedChild, locationKey: 'specific-key' },
            ],
            refreshKeys: [],
          }),
        );

        // Only the keyed location should remain as ancestor (it stole from null-key location)
        const refs = await knex<DbRefreshStateReferencesRow>(
          'refresh_state_references',
        ).select();
        const ancestorRefs = refs.map(r => r.source_entity_ref).filter(Boolean);
        expect(ancestorRefs).toEqual(['location:default/keyed-location']);
      });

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
            processedEntity,
            resultHash: '',
            relations: [],
            deferredEntities,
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
            processedEntity,
            resultHash: '',
            relations: [],
            deferredEntities,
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

        await knex<DbRefreshStateRow>('refresh_state').insert({
          entity_id: '2',
          entity_ref: 'location:default/new-root',
          unprocessed_entity: entity,
          errors: '[]',
          next_update_at: '2019-01-01 23:00:00',
          last_discovery_at: '2021-04-01 13:37:00',
        });

        await knex<DbRefreshStateRow>('refresh_state').insert({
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

      it('should update the next_refresh interval with a timestamp that includes refresh spread', async () => {
        const { knex, db } = await createDatabase();
        const entity = JSON.stringify({
          kind: 'Location',
          apiVersion: '1.0.0',
          metadata: {
            name: 'xyz',
          },
        } as Entity);
        await knex<DbRefreshStateRow>('refresh_state').insert({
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
      let nextId = 1;
      function makeEntity(ref: string) {
        return {
          entity_id: String(nextId++),
          entity_ref: ref,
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

      it('should return parents', async () => {
        const { knex, db } = await createDatabase();

        await knex<DbRefreshStateRow>('refresh_state').insert(
          makeEntity('location:default/root-1'),
        );
        await knex<DbRefreshStateRow>('refresh_state').insert(
          makeEntity('location:default/root-2'),
        );
        await knex<DbRefreshStateRow>('refresh_state').insert(
          makeEntity('component:default/foobar'),
        );

        await insertRefRow(knex, {
          source_key: 'source',
          target_entity_ref: 'location:default/root-2',
        });
        await insertRefRow(knex, {
          source_entity_ref: 'location:default/root-2',
          target_entity_ref: 'location:default/root-1',
        });
        await insertRefRow(knex, {
          source_entity_ref: 'location:default/root-1',
          target_entity_ref: 'component:default/foobar',
        });
        await insertRefRow(knex, {
          source_entity_ref: 'location:default/root-2',
          target_entity_ref: 'component:default/foobar',
        });

        const result1 = await db.transaction(async tx =>
          db.listParents(tx, { entityRefs: ['component:default/foobar'] }),
        );
        expect(result1.entityRefs).toEqual([
          'location:default/root-1',
          'location:default/root-2',
        ]);

        const result2 = await db.transaction(async tx =>
          db.listParents(tx, { entityRefs: ['location:default/root-1'] }),
        );
        expect(result2.entityRefs).toEqual(['location:default/root-2']);

        const result3 = await db.transaction(async tx =>
          db.listParents(tx, { entityRefs: ['location:default/root-2'] }),
        );
        expect(result3.entityRefs).toEqual([]);
        expect(result3.unreferencedRefs.size).toBe(0);
      });

      it('distinguishes retained orphans from missing entities', async () => {
        const { knex, db } = await createDatabase();
        const orphan = 'component:default/orphan';
        const missing = 'component:default/missing';
        await insertRefreshStateRow(knex, makeEntity(orphan));

        const { unreferencedRefs } = await db.transaction(tx =>
          db.listParents(tx, { entityRefs: [orphan, missing, orphan] }),
        );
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
