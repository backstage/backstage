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
import { Knex } from 'knex';
import { randomUUID as uuid } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { DefaultProviderDatabase } from './DefaultProviderDatabase';
import { applyDatabaseMigrations } from './migrations';
import { DbRefreshStateReferencesRow, DbRefreshStateRow } from './tables';
import { LoggerService } from '@backstage/backend-plugin-api';
import { generateStableHash } from './util';

jest.setTimeout(60_000);

const databases = TestDatabases.create();

describe('DefaultProviderDatabase mutation preparation', () => {
  it.each(['full', 'delta'] as const)(
    'yields to the event loop while preparing large %s mutations',
    async type => {
      let eventLoopTurnCompleted = false;
      const db = new DefaultProviderDatabase({
        database: {} as Knex,
        logger: mockServices.logger.mock(),
      });
      setImmediate(() => {
        eventLoopTurnCompleted = true;
      });
      let currentTime = 0;
      const nowSpy = jest
        .spyOn(performance, 'now')
        .mockImplementation(() => currentTime++);

      try {
        const items = Array.from({ length: 10 }, (_, index) => ({
          entity: {
            apiVersion: 'backstage.io/v1alpha1',
            kind: 'Component',
            metadata: { name: `component-${index}` },
          },
        }));
        const prepared = await db.prepareUnprocessedEntities(
          type === 'full'
            ? { type, sourceKey: 'test', items }
            : { type, sourceKey: 'test', added: items, removed: [] },
        );
        expect(prepared.preparedItems).toHaveLength(items.length);
      } finally {
        nowSpy.mockRestore();
      }

      expect(eventLoopTurnCompleted).toBe(true);
    },
  );

  it('yields while normalizing a large removal-only delta', async () => {
    let eventLoopTurnCompleted = false;
    const db = new DefaultProviderDatabase({
      database: {} as Knex,
      logger: mockServices.logger.mock(),
    });
    setImmediate(() => {
      eventLoopTurnCompleted = true;
    });
    let currentTime = 0;
    const nowSpy = jest
      .spyOn(performance, 'now')
      .mockImplementation(() => currentTime++);

    try {
      const removed = Array.from({ length: 10 }, (_, index) => ({
        entity: {
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'Component',
          metadata: { name: `component-${index}` },
        },
      }));
      const prepared = await db.prepareUnprocessedEntities({
        type: 'delta',
        sourceKey: 'test',
        added: [],
        removed,
      });
      if (prepared.type !== 'delta') {
        throw new Error('Expected a prepared delta mutation');
      }

      expect(prepared.removed).toEqual(
        removed.map((_, index) => ({
          entityRef: `component:default/component-${index}`,
          locationKey: undefined,
        })),
      );
    } finally {
      nowSpy.mockRestore();
    }

    expect(eventLoopTurnCompleted).toBe(true);
  });

  it('does not yield while copying already normalized removals', async () => {
    let eventLoopTurnCompleted = false;
    const eventLoopTurn = new Promise<void>(resolve => {
      setImmediate(() => {
        eventLoopTurnCompleted = true;
        resolve();
      });
    });
    const db = new DefaultProviderDatabase({
      database: {} as Knex,
      logger: mockServices.logger.mock(),
    });
    let currentTime = 0;
    const nowSpy = jest
      .spyOn(performance, 'now')
      .mockImplementation(() => currentTime++);

    try {
      const removed = Array.from({ length: 10 }, (_, index) => ({
        entityRef: `component:default/component-${index}`,
      }));
      const prepared = await db.prepareUnprocessedEntities({
        type: 'delta',
        sourceKey: 'test',
        added: [],
        removed,
      });
      if (prepared.type !== 'delta') {
        throw new Error('Expected a prepared delta mutation');
      }

      expect(prepared.removed).toEqual(removed);
      expect(eventLoopTurnCompleted).toBe(false);
    } finally {
      nowSpy.mockRestore();
      await eventLoopTurn;
    }
  });
});

describe.each(databases.eachSupportedId())(
  'DefaultProviderDatabase, %p',
  databaseId => {
    const defaultLogger = mockServices.logger.mock();

    async function createDatabase(logger: LoggerService = defaultLogger) {
      const knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
      return {
        knex,
        db: new DefaultProviderDatabase({
          database: knex,
          logger,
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

    const createLocations = async (db: Knex, entityRefs: string[]) => {
      for (const ref of entityRefs) {
        await insertRefreshStateRow(db, {
          entity_id: uuid(),
          entity_ref: ref,
          unprocessed_entity: '{}',
          processed_entity: '{}',
          errors: '[]',
          next_update_at: '2021-04-01 13:37:00',
          last_discovery_at: '2021-04-01 13:37:00',
        });
      }
    };

    describe('replaceUnprocessedEntities', () => {
      it('reuses prepared entity references while writing', async () => {
        const { knex, db } = await createDatabase();
        const prepared = await db.prepareUnprocessedEntities({
          type: 'full',
          sourceKey: 'test',
          items: [
            {
              entity: {
                apiVersion: 'backstage.io/v1alpha1',
                kind: 'Component',
                metadata: { name: 'test' },
              },
            },
          ],
        });
        if (prepared.type !== 'full' || !prepared.preparedItems) {
          throw new Error('Expected a prepared full mutation');
        }
        prepared.preparedItems[0].entityRef = 'component:default/prepared';

        await db.transaction(tx => db.replaceUnprocessedEntities(tx, prepared));

        await expect(
          knex<DbRefreshStateRow>('refresh_state').pluck('entity_ref'),
        ).resolves.toEqual(['component:default/prepared']);
      });

      it('replaces all existing state correctly for simple dependency chains', async () => {
        const { knex, db } = await createDatabase();
        /*
        config -> location:default/root -> location:default/root-1 -> location:default/root-2
        database -> location:default/second -> location:default/root-2
        */
        await createLocations(knex, [
          'location:default/root',
          'location:default/root-1',
          'location:default/root-2',
          'location:default/second',
        ]);

        await insertRefRow(knex, {
          source_key: 'config',
          target_entity_ref: 'location:default/root',
        });

        await insertRefRow(knex, {
          source_key: 'database',
          target_entity_ref: 'location:default/second',
        });

        await insertRefRow(knex, {
          source_entity_ref: 'location:default/root',
          target_entity_ref: 'location:default/root-1',
        });

        await insertRefRow(knex, {
          source_entity_ref: 'location:default/root-1',
          target_entity_ref: 'location:default/root-2',
        });

        await insertRefRow(knex, {
          source_entity_ref: 'location:default/second',
          target_entity_ref: 'location:default/root-2',
        });

        await db.transaction(tx =>
          db.replaceUnprocessedEntities(tx, {
            type: 'full',
            sourceKey: 'config',
            items: [
              {
                entity: {
                  apiVersion: '1.0.0',
                  metadata: {
                    name: 'new-root',
                  },
                  kind: 'Location',
                } as Entity,
                locationKey: 'file:///tmp/foobar',
              },
            ],
          }),
        );

        const currentRefreshState = await knex<DbRefreshStateRow>(
          'refresh_state',
        ).select();

        const currentRefRowState = await knex<DbRefreshStateReferencesRow>(
          'refresh_state_references',
        ).select();

        for (const ref of [
          'location:default/root',
          'location:default/root-1',
        ]) {
          expect(
            currentRefreshState.some(t => t.entity_ref === ref),
          ).toBeFalsy();
        }

        expect(
          currentRefreshState.some(
            t => t.entity_ref === 'location:default/new-root',
          ),
        ).toBeTruthy();

        expect(
          currentRefRowState.some(
            t =>
              t.source_entity_ref === 'location:default/root' &&
              t.target_entity_ref === 'location:default/root-1',
          ),
        ).toBeFalsy();

        expect(
          currentRefRowState.some(
            t =>
              t.source_entity_ref === 'location:default/root-1' &&
              t.target_entity_ref === 'location:default/root-2',
          ),
        ).toBeFalsy();

        expect(
          currentRefRowState.some(
            t =>
              t.target_entity_ref === 'location:default/root-1' &&
              t.source_key === 'config',
          ),
        ).toBeFalsy();

        expect(
          currentRefRowState.some(
            t =>
              t.target_entity_ref === 'location:default/new-root' &&
              t.source_key === 'config',
          ),
        ).toBeTruthy();
      });

      it('should work for more complex chains', async () => {
        const { knex, db } = await createDatabase();
        /*
        config -> location:default/root -> location:default/root-1 -> location:default/root-2
        config -> location:default/root -> location:default/root-1a -> location:default/root-2
        */
        await createLocations(knex, [
          'location:default/root',
          'location:default/root-1',
          'location:default/root-2',
          'location:default/root-1a',
        ]);

        await insertRefRow(knex, {
          source_key: 'config',
          target_entity_ref: 'location:default/root',
        });

        await insertRefRow(knex, {
          source_entity_ref: 'location:default/root',
          target_entity_ref: 'location:default/root-1',
        });

        await insertRefRow(knex, {
          source_entity_ref: 'location:default/root',
          target_entity_ref: 'location:default/root-1a',
        });

        await insertRefRow(knex, {
          source_entity_ref: 'location:default/root-1',
          target_entity_ref: 'location:default/root-2',
        });

        await insertRefRow(knex, {
          source_entity_ref: 'location:default/root-1a',
          target_entity_ref: 'location:default/root-2',
        });

        await db.transaction(async tx => {
          await db.replaceUnprocessedEntities(tx, {
            type: 'full',
            sourceKey: 'config',
            items: [
              {
                entity: {
                  apiVersion: '1.0.0',
                  metadata: {
                    name: 'new-root',
                  },
                  kind: 'Location',
                } as Entity,
                locationKey: 'file:/tmp/foobar',
              },
            ],
          });
        });

        const currentRefreshState = await knex<DbRefreshStateRow>(
          'refresh_state',
        ).select();

        const currentRefRowState = await knex<DbRefreshStateReferencesRow>(
          'refresh_state_references',
        ).select();

        const deletedRefs = [
          'location:default/root',
          'location:default/root-1',
          'location:default/root-1a',
          'location:default/root-2',
        ];

        for (const ref of deletedRefs) {
          expect(
            currentRefreshState.some(t => t.entity_ref === ref),
          ).toBeFalsy();
        }

        expect(
          currentRefreshState.some(
            t => t.entity_ref === 'location:default/new-root',
          ),
        ).toBeTruthy();

        expect(
          currentRefRowState.some(
            t =>
              t.source_key === 'config' &&
              t.target_entity_ref === 'location:default/new-root',
          ),
        ).toBeTruthy();

        expect(
          currentRefRowState.some(
            t =>
              t.source_key === 'config' &&
              t.target_entity_ref === 'location:default/root',
          ),
        ).toBeFalsy();

        expect(
          currentRefRowState.some(
            t =>
              t.source_entity_ref === 'location:default/root' &&
              t.target_entity_ref === 'location:default/root-1',
          ),
        ).toBeFalsy();

        expect(
          currentRefRowState.some(
            t =>
              t.source_entity_ref === 'location:default/root' &&
              t.target_entity_ref === 'location:default/root-1a',
          ),
        ).toBeFalsy();

        expect(
          currentRefRowState.some(
            t =>
              t.source_entity_ref === 'location:default/root-1' &&
              t.target_entity_ref === 'location:default/root-2',
          ),
        ).toBeFalsy();

        expect(
          currentRefRowState.some(
            t =>
              t.source_entity_ref === 'location:default/root-1a' &&
              t.target_entity_ref === 'location:default/root-2',
          ),
        ).toBeFalsy();
      });

      it('should add new locations using the delta options', async () => {
        const { knex, db } = await createDatabase();

        // Existing state and references should stay
        await createLocations(knex, ['location:default/existing']);
        await insertRefRow(knex, {
          source_key: 'lols',
          target_entity_ref: 'location:default/existing',
        });

        await db.transaction(async tx => {
          await db.replaceUnprocessedEntities(tx, {
            type: 'delta',
            sourceKey: 'lols',
            removed: [],
            added: [
              {
                entity: {
                  apiVersion: '1.0.0',
                  metadata: {
                    name: 'new-root',
                  },
                  kind: 'Location',
                } as Entity,
                locationKey: 'file:///tmp/foobar',
              },
            ],
          });
        });

        const currentRefreshState = await knex<DbRefreshStateRow>(
          'refresh_state',
        ).select();

        const currentRefRowState = await knex<DbRefreshStateReferencesRow>(
          'refresh_state_references',
        ).select();

        expect(
          currentRefreshState.some(
            t => t.entity_ref === 'location:default/new-root',
          ),
        ).toBeTruthy();

        expect(
          currentRefRowState.some(
            t =>
              t.source_key === 'lols' &&
              t.target_entity_ref === 'location:default/new-root',
          ),
        ).toBeTruthy();

        expect(
          currentRefreshState.some(
            t => t.entity_ref === 'location:default/existing',
          ),
        ).toBeTruthy();

        expect(
          currentRefRowState.some(
            t =>
              t.source_key === 'lols' &&
              t.target_entity_ref === 'location:default/existing',
          ),
        ).toBeTruthy();
      });

      it('should not remove locations that are referenced elsewhere', async () => {
        const { knex, db } = await createDatabase();
        /*
        config-1 -> location:default/root
        config-2 -> location:default/root
        */
        await createLocations(knex, ['location:default/root']);

        await insertRefRow(knex, {
          source_key: 'config-1',
          target_entity_ref: 'location:default/root',
        });
        await insertRefRow(knex, {
          source_key: 'config-2',
          target_entity_ref: 'location:default/root',
        });

        await db.transaction(async tx => {
          await db.replaceUnprocessedEntities(tx, {
            type: 'full',
            sourceKey: 'config-1',
            items: [],
          });
        });

        const currentRefreshState = await knex<DbRefreshStateRow>(
          'refresh_state',
        ).select();

        const currentRefRowState = await knex<DbRefreshStateReferencesRow>(
          'refresh_state_references',
        ).select();

        expect(currentRefRowState).toEqual([
          expect.objectContaining({
            source_key: 'config-2',
            target_entity_ref: 'location:default/root',
          }),
        ]);

        expect(currentRefreshState).toEqual([
          expect.objectContaining({
            entity_ref: 'location:default/root',
          }),
        ]);
      });

      it('should remove old locations using the delta options', async () => {
        const { knex, db } = await createDatabase();
        await createLocations(knex, ['location:default/new-root']);

        await insertRefRow(knex, {
          source_key: 'lols',
          target_entity_ref: 'location:default/new-root',
        });

        await db.transaction(async tx => {
          await db.replaceUnprocessedEntities(tx, {
            type: 'delta',
            sourceKey: 'lols',
            added: [],
            removed: [
              {
                entityRef: 'location:default/new-root',
                locationKey: 'file:/tmp/foobar',
              },
            ],
          });
        });

        const currentRefreshState = await knex<DbRefreshStateRow>(
          'refresh_state',
        ).select();

        const currentRefRowState = await knex<DbRefreshStateReferencesRow>(
          'refresh_state_references',
        ).select();

        expect(
          currentRefreshState.some(
            t => t.entity_ref === 'location:default/new-root',
          ),
        ).toBeFalsy();

        expect(
          currentRefRowState.some(
            t =>
              t.source_key === 'lols' &&
              t.target_entity_ref === 'location:default/new-root',
          ),
        ).toBeFalsy();
      });

      it('should update the location key during full replace', async () => {
        const { knex, db } = await createDatabase();
        await createLocations(knex, ['location:default/removed']);
        await insertRefreshStateRow(knex, {
          entity_id: uuid(),
          entity_ref: 'location:default/replaced',
          unprocessed_entity: '{}',
          processed_entity: '{}',
          errors: '[]',
          next_update_at: '2021-04-01 13:37:00',
          last_discovery_at: '2021-04-01 13:37:00',
          location_key: 'file:///tmp/old',
        });

        await insertRefRow(knex, {
          source_key: 'lols',
          target_entity_ref: 'location:default/removed',
        });
        await insertRefRow(knex, {
          source_key: 'lols',
          target_entity_ref: 'location:default/replaced',
        });

        await db.transaction(async tx => {
          await db.replaceUnprocessedEntities(tx, {
            type: 'full',
            sourceKey: 'lols',
            items: [
              {
                entity: {
                  apiVersion: '1.0.0',
                  metadata: {
                    name: 'replaced',
                  },
                  kind: 'Location',
                } as Entity,
                locationKey: 'file:///tmp/foobar',
              },
            ],
          });
        });

        const currentRefreshState = await knex<DbRefreshStateRow>(
          'refresh_state',
        ).select();
        expect(currentRefreshState).toEqual([
          expect.objectContaining({
            entity_ref: 'location:default/replaced',
            location_key: 'file:///tmp/foobar',
          }),
        ]);

        const currentRefRowState = await knex<DbRefreshStateReferencesRow>(
          'refresh_state_references',
        ).select();
        expect(currentRefRowState).toEqual([
          expect.objectContaining({
            source_key: 'lols',
            target_entity_ref: 'location:default/replaced',
          }),
        ]);
      });

      it('should support replacing modified entities during a full update', async () => {
        const { knex, db } = await createDatabase();

        await db.transaction(async tx => {
          await db.replaceUnprocessedEntities(tx, {
            type: 'full',
            sourceKey: 'lols',
            items: [
              {
                entity: {
                  apiVersion: '1',
                  kind: 'Component',
                  metadata: { name: 'a' },
                  spec: { marker: 'WILL_CHANGE' },
                } as Entity,
                locationKey: 'file:///tmp/a',
              },
              {
                entity: {
                  apiVersion: '1',
                  kind: 'Component',
                  metadata: { name: 'b' },
                  spec: { marker: 'NEVER_CHANGES' },
                } as Entity,
                locationKey: 'file:///tmp/b',
              },
            ],
          });
        });

        let state = await knex<DbRefreshStateRow>('refresh_state').select();
        expect(state).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              entity_ref: 'component:default/a',
              location_key: 'file:///tmp/a',
              unprocessed_entity: expect.stringContaining('WILL_CHANGE'),
            }),
            expect.objectContaining({
              entity_ref: 'component:default/b',
              location_key: 'file:///tmp/b',
              unprocessed_entity: expect.stringContaining('NEVER_CHANGES'),
            }),
          ]),
        );
        let references = await knex<DbRefreshStateReferencesRow>(
          'refresh_state_references',
        )
          .select()
          .orderBy('id');
        expect(references).toEqual([
          {
            id: expect.anything(),
            source_key: 'lols',
            source_entity_ref: null,
            target_entity_ref: 'component:default/a',
          },
          {
            id: expect.anything(),
            source_key: 'lols',
            source_entity_ref: null,
            target_entity_ref: 'component:default/b',
          },
        ]);

        await db.transaction(async tx => {
          await db.replaceUnprocessedEntities(tx, {
            type: 'full',
            sourceKey: 'lols',
            items: [
              {
                entity: {
                  apiVersion: '1',
                  kind: 'Component',
                  metadata: { name: 'a' },
                  spec: { marker: 'HAS_CHANGED' },
                } as Entity,
                locationKey: 'file:///tmp/a',
              },
              {
                entity: {
                  apiVersion: '1',
                  kind: 'Component',
                  metadata: { name: 'b' },
                  spec: { marker: 'NEVER_CHANGES' },
                } as Entity,
                locationKey: 'file:///tmp/b',
              },
            ],
          });
        });

        state = await knex<DbRefreshStateRow>('refresh_state').select();
        expect(state).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              entity_ref: 'component:default/a',
              location_key: 'file:///tmp/a',
              unprocessed_entity: expect.stringContaining('HAS_CHANGED'),
            }),
            expect.objectContaining({
              entity_ref: 'component:default/b',
              location_key: 'file:///tmp/b',
              unprocessed_entity: expect.stringContaining('NEVER_CHANGES'),
            }),
          ]),
        );
        references = await knex<DbRefreshStateReferencesRow>(
          'refresh_state_references',
        )
          .select()
          .orderBy('id');
        expect(references).toEqual([
          {
            id: expect.anything(),
            source_key: 'lols',
            source_entity_ref: null,
            target_entity_ref: 'component:default/b',
          },
          {
            id: expect.anything(),
            source_key: 'lols',
            source_entity_ref: null,
            target_entity_ref: 'component:default/a',
          },
        ]);
      });

      it('should successfully fall back from batch to individual mode on conflicts', async () => {
        const fakeLogger = mockServices.logger.mock();
        const { knex, db } = await createDatabase(fakeLogger);

        await createLocations(knex, ['component:default/a']);

        await insertRefRow(knex, {
          source_key: undefined,
          target_entity_ref: 'component:default/a',
        });

        await db.transaction(async tx => {
          await db.replaceUnprocessedEntities(tx, {
            type: 'full',
            sourceKey: 'lols',
            items: [
              {
                entity: {
                  apiVersion: '1',
                  kind: 'Component',
                  metadata: { name: 'a' },
                  spec: { marker: 'WILL_CHANGE' },
                } as Entity,
                locationKey: 'file:///tmp/a',
              },
            ],
          });
        });
        expect(fakeLogger.debug).toHaveBeenCalledWith(
          expect.stringMatching(
            /Fast insert path failed, falling back to slow path/,
          ),
        );

        const state = await knex<DbRefreshStateRow>('refresh_state').select();
        expect(state).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              entity_ref: 'component:default/a',
              location_key: 'file:///tmp/a',
              unprocessed_entity: expect.stringContaining('WILL_CHANGE'),
            }),
          ]),
        );
      });

      it('should keep the last copy of duplicate entities during a full update', async () => {
        const fakeLogger = mockServices.logger.mock();
        const { knex, db } = await createDatabase(fakeLogger);

        await db.transaction(async tx => {
          await db.replaceUnprocessedEntities(tx, {
            type: 'full',
            sourceKey: 'lols',
            items: [
              {
                entity: {
                  apiVersion: '1',
                  kind: 'Component',
                  metadata: { name: 'duplicate' },
                  spec: { marker: 'FIRST_COPY' },
                } as Entity,
                locationKey: 'bitbucketServer-provider:test',
              },
              {
                entity: {
                  apiVersion: '1',
                  kind: 'Component',
                  metadata: { name: 'duplicate' },
                  spec: { marker: 'SECOND_COPY' },
                } as Entity,
                locationKey: 'bitbucketServer-provider:test',
              },
            ],
          });
        });

        expect(fakeLogger.debug).not.toHaveBeenCalledWith(
          expect.stringMatching(
            /Fast insert path failed, falling back to slow path/,
          ),
        );

        const state = await knex<DbRefreshStateRow>('refresh_state').select();
        expect(state).toHaveLength(1);
        expect(state[0]).toEqual(
          expect.objectContaining({
            entity_ref: 'component:default/duplicate',
            location_key: 'bitbucketServer-provider:test',
            unprocessed_entity: expect.stringContaining('SECOND_COPY'),
          }),
        );

        const references = await knex<DbRefreshStateReferencesRow>(
          'refresh_state_references',
        ).select();
        expect(references).toHaveLength(1);
        expect(references[0]).toEqual(
          expect.objectContaining({
            source_key: 'lols',
            target_entity_ref: 'component:default/duplicate',
          }),
        );
      });

      it('keeps ownership when conflicting full snapshot copies change order', async () => {
        const logger = mockServices.logger.mock();
        const { knex, db } = await createDatabase(logger);
        const copy = (title: string, locationKey?: string) => ({
          entity: {
            apiVersion: '1',
            kind: 'Component',
            metadata: { name: 'duplicate', title },
          },
          locationKey,
        });
        const emit = (items: DeferredEntity[]) =>
          db.replaceUnprocessedEntities(knex, {
            type: 'full',
            sourceKey: 'owner',
            items,
          });
        const first = copy('first', 'A');
        const last = copy('last', 'A');
        const conflict = copy('conflict', 'B');
        const keyless = copy('keyless');

        await emit([keyless, first, conflict, last, keyless]);
        const before = await knex('refresh_state').first();
        expect(before).toMatchObject({
          location_key: 'A',
          unprocessed_entity: JSON.stringify(last.entity),
        });
        const references = () => knex('refresh_state_references').select();
        const edges = await references();
        expect(edges).toMatchObject([
          {
            source_key: 'owner',
            target_entity_ref: 'component:default/duplicate',
          },
        ]);
        expect(logger.warn).toHaveBeenCalled();

        await createLocations(knex, ['location:default/child']);
        await insertRefRow(knex, {
          source_entity_ref: before.entity_ref,
          target_entity_ref: 'location:default/child',
        });
        const subtree = () => knex('refresh_state').orderBy('entity_ref');
        const original = await subtree();
        await emit([conflict, first, last]);
        await expect(subtree()).resolves.toEqual(original);
        await expect(references()).resolves.toEqual(
          expect.arrayContaining(edges),
        );
        await expect(knex('stitch_queue').select()).resolves.toEqual([]);

        await emit([keyless, copy('new keyless')]);
        await expect(knex('refresh_state').select()).resolves.toMatchObject([
          {
            location_key: null,
            unprocessed_entity: JSON.stringify(copy('new keyless').entity),
          },
        ]);
      });

      it('uses the matching copy from a full snapshot when another provider owns the entity', async () => {
        const { knex, db } = await createDatabase();
        const copy = (name: string, locationKey: string, title: string) => ({
          entity: {
            apiVersion: '1',
            kind: 'Component',
            metadata: { name, title },
          },
          locationKey,
        });
        const emit = (sourceKey: string, items: DeferredEntity[]) =>
          db.replaceUnprocessedEntities(knex, {
            type: 'full',
            sourceKey,
            items,
          });
        await emit(
          'original',
          ['a', 'b', 'c'].map(name => copy(name, 'A', 'original')),
        );
        const rows = () =>
          knex('refresh_state')
            .join('refresh_state_references', 'entity_ref', 'target_entity_ref')
            .select(
              'entity_id',
              'source_key',
              'location_key',
              'unprocessed_entity',
            )
            .orderBy('entity_ref');
        const before = await rows();

        await emit('next', [
          copy('a', 'B', 'conflict'),
          copy('a', 'A', 'first'),
          copy('a', 'A', 'last'),
          copy('b', 'A', 'matching'),
          copy('b', 'B', 'conflict'),
          copy('c', 'B', 'conflict'),
          copy('c', 'C', 'conflict'),
        ]);
        expect(await rows()).toEqual([
          {
            ...before[0],
            source_key: 'next',
            unprocessed_entity: JSON.stringify(copy('a', 'A', 'last').entity),
          },
          {
            ...before[1],
            source_key: 'next',
            unprocessed_entity: JSON.stringify(
              copy('b', 'A', 'matching').entity,
            ),
          },
          before[2],
        ]);
      });

      it('should gracefully handle accidental duplicate refresh state references when deletion happens during a full sync', async () => {
        const fakeLogger = mockServices.logger.mock();
        const { knex, db } = await createDatabase(fakeLogger);

        await createLocations(knex, ['component:default/a']);

        await insertRefRow(knex, {
          source_key: 'a',
          target_entity_ref: 'component:default/a',
        });
        await insertRefRow(knex, {
          source_key: 'a',
          target_entity_ref: 'component:default/a',
        });

        await db.transaction(async tx => {
          await db.replaceUnprocessedEntities(tx, {
            type: 'full',
            sourceKey: 'a',
            items: [],
          });
        });

        const state = await knex<DbRefreshStateRow>('refresh_state').select();
        expect(state).toEqual([]);
      });

      it('should properly translate deltas into add/update/remove', async () => {
        const fakeLogger = mockServices.logger.mock();
        const { knex, db } = await createDatabase(fakeLogger);

        const entity1Before: Entity = {
          apiVersion: '1',
          kind: 'k',
          metadata: { namespace: 'ns', name: 'n1' },
        };
        const entity1After: Entity = {
          ...entity1Before,
          apiVersion: '2',
        };

        const entity2Before: Entity = {
          apiVersion: '1',
          kind: 'k',
          metadata: { namespace: 'ns', name: 'n2' },
        };
        const entity2After: Entity = {
          ...entity2Before,
          apiVersion: '2',
        };

        const entity3: Entity = {
          apiVersion: '1',
          kind: 'k',
          metadata: { namespace: 'ns', name: 'n3' },
        };

        const entity4: Entity = {
          apiVersion: '1',
          kind: 'k',
          metadata: { namespace: 'ns', name: 'n4' },
        };

        const entity5: Entity = {
          apiVersion: '1',
          kind: 'k',
          metadata: { namespace: 'ns', name: 'n5' },
        };

        const entity6: Entity = {
          apiVersion: '1',
          kind: 'k',
          metadata: { namespace: 'ns', name: 'n6' },
        };

        await insertRefreshStateRow(knex, {
          entity_id: 'id1',
          entity_ref: stringifyEntityRef(entity1Before),
          last_discovery_at: new Date(),
          next_update_at: new Date(),
          errors: '[]',
          unprocessed_entity: JSON.stringify(entity1Before),
          unprocessed_hash: generateStableHash(entity1Before),
        });
        await insertRefRow(knex, {
          source_key: 'my-provider',
          target_entity_ref: stringifyEntityRef(entity1Before),
        });
        await insertRefreshStateRow(knex, {
          entity_id: 'id2',
          entity_ref: stringifyEntityRef(entity2Before),
          last_discovery_at: new Date(),
          next_update_at: new Date(),
          errors: '[]',
          unprocessed_entity: JSON.stringify(entity2Before),
          unprocessed_hash: generateStableHash(entity2After), // lie about the hash!
        });
        await insertRefRow(knex, {
          source_key: 'my-provider',
          target_entity_ref: stringifyEntityRef(entity2Before),
        });
        await insertRefreshStateRow(knex, {
          entity_id: 'id4',
          entity_ref: stringifyEntityRef(entity4),
          last_discovery_at: new Date(),
          next_update_at: new Date(),
          errors: '[]',
          unprocessed_entity: JSON.stringify(entity4),
          unprocessed_hash: generateStableHash(entity4),
        });
        await insertRefRow(knex, {
          source_key: 'my-provider',
          target_entity_ref: stringifyEntityRef(entity4),
        });
        await insertRefreshStateRow(knex, {
          entity_id: 'id5',
          entity_ref: stringifyEntityRef(entity5),
          last_discovery_at: new Date(),
          next_update_at: new Date(),
          errors: '[]',
          unprocessed_entity: JSON.stringify(entity5),
          unprocessed_hash: generateStableHash(entity5),
        });
        await insertRefRow(knex, {
          source_key: 'my-provider',
          target_entity_ref: stringifyEntityRef(entity5),
        });
        await insertRefreshStateRow(knex, {
          entity_id: 'id6',
          entity_ref: stringifyEntityRef(entity6),
          last_discovery_at: new Date(),
          next_update_at: new Date(),
          errors: '[]',
          unprocessed_entity: JSON.stringify(entity6),
          unprocessed_hash: generateStableHash(entity6),
          location_key: 'old',
        });
        await insertRefRow(knex, {
          source_key: 'my-provider',
          target_entity_ref: stringifyEntityRef(entity6),
        });

        await db.transaction(async tx => {
          await db.replaceUnprocessedEntities(tx, {
            type: 'delta',
            sourceKey: 'my-provider',
            added: [
              // we used the right hashes for entity1, so this will turn into an update
              { entity: entity1After },
              // we lied about the hash for entity2, so this will become a no-op
              { entity: entity2After },
              // this didn't exist, so will become an add
              { entity: entity3 },
              // only the location key changed, so this will become an update
              { entity: entity5, locationKey: 'new' },
              // only the location key changed, so this will become an update
              { entity: entity6, locationKey: 'new' },
            ],
            removed: [{ entityRef: stringifyEntityRef(entity4) }],
          });
        });

        const state = await knex<DbRefreshStateRow>('refresh_state')
          .select([
            'entity_ref',
            'unprocessed_entity',
            'unprocessed_hash',
            'location_key',
          ])
          .orderBy('entity_ref');

        expect(state).toEqual([
          {
            entity_ref: stringifyEntityRef(entity1After),
            unprocessed_entity: JSON.stringify(entity1After),
            unprocessed_hash: generateStableHash(entity1After),
            location_key: null,
          },
          {
            entity_ref: stringifyEntityRef(entity2After),
            unprocessed_entity: JSON.stringify(entity2Before), // didn't change
            unprocessed_hash: generateStableHash(entity2After),
            location_key: null,
          },
          {
            entity_ref: stringifyEntityRef(entity3),
            unprocessed_entity: JSON.stringify(entity3),
            unprocessed_hash: generateStableHash(entity3),
            location_key: null,
          },
          // entity4 was deleted here
          {
            entity_ref: stringifyEntityRef(entity5),
            unprocessed_entity: JSON.stringify(entity5),
            unprocessed_hash: generateStableHash(entity5),
            location_key: 'new', // permitted to change, because it was null before
          },
          {
            entity_ref: stringifyEntityRef(entity6),
            unprocessed_entity: JSON.stringify(entity6),
            unprocessed_hash: generateStableHash(entity6),
            location_key: 'new', // managed to update only the location key
          },
        ]);
      });

      async function setupKeyedEntity() {
        const { knex, db } = await createDatabase();
        const entity = {
          apiVersion: 'v1',
          kind: 'Location',
          metadata: { name: 'test' },
        };
        const original = { entity, locationKey: 'old' };
        const emit = (added: DeferredEntity[]) =>
          db.transaction(tx =>
            db.replaceUnprocessedEntities(tx, {
              type: 'delta',
              sourceKey: 'owner',
              added,
              removed: [],
            }),
          );

        await emit([original]);
        return { knex, entity, original, emit };
      }

      describe.each([
        { source_key: 'other' },
        { source_entity_ref: 'location:default/parent' },
      ])('when also referenced by %p', source => {
        it.each(['new', undefined])(
          'rejects key %p and drops only the provider reference',
          async locationKey => {
            const { knex, entity, emit } = await setupKeyedEntity();
            const other = {
              ...source,
              target_entity_ref: stringifyEntityRef(entity),
            };
            if (source.source_entity_ref) {
              await createLocations(knex, [source.source_entity_ref]);
            }
            await insertRefRow(knex, other);
            const before = await knex('refresh_state').orderBy('entity_ref');

            await emit([{ entity, locationKey }]);

            expect(await knex('refresh_state').orderBy('entity_ref')).toEqual(
              before,
            );
            expect(
              await knex('refresh_state_references').select(),
            ).toMatchObject([other]);
          },
        );
      });

      it('keeps both references when an unchanged copy follows a rejected move', async () => {
        const { knex, entity, original, emit } = await setupKeyedEntity();
        await insertRefRow(knex, {
          source_key: 'other',
          target_entity_ref: stringifyEntityRef(entity),
        });
        await emit([{ entity, locationKey: 'new' }, original]);
        expect(
          await knex('refresh_state_references')
            .orderBy('source_key')
            .pluck('source_key'),
        ).toEqual(['other', 'owner']);
        expect(await knex('refresh_state').pluck('location_key')).toEqual([
          'old',
        ]);
      });

      it('distinguishes case-sensitive location keys and provider names', async () => {
        const { knex, entity, emit } = await setupKeyedEntity();
        await insertRefRow(knex, {
          source_key: 'OWNER',
          target_entity_ref: stringifyEntityRef(entity),
        });
        await emit([{ entity, locationKey: 'OLD' }]);
        expect(await knex('refresh_state').pluck('location_key')).toEqual([
          'old',
        ]);
        expect(
          await knex('refresh_state_references').pluck('source_key'),
        ).toEqual(['OWNER']);
      });

      it('allows a key change with duplicate references from the same provider', async () => {
        const { knex, entity, emit } = await setupKeyedEntity();
        await insertRefRow(knex, {
          source_key: 'owner',
          target_entity_ref: stringifyEntityRef(entity),
        });

        await emit([{ entity, locationKey: 'new' }]);
        expect(await knex('refresh_state').pluck('location_key')).toEqual([
          'new',
        ]);
      });

      it.each(['new', undefined])(
        'keeps an unchanged keyed copy when a duplicate has key %p',
        async locationKey => {
          const { knex, entity, original, emit } = await setupKeyedEntity();
          await knex('refresh_state').update({
            next_update_at: '2030-01-01 00:00:00',
          });
          const before = await knex('refresh_state').select();
          await emit([
            original,
            {
              entity: { ...entity, spec: { target: 'duplicate' } },
              locationKey,
            },
          ]);
          expect(await knex('refresh_state').select()).toEqual(before);
          expect(
            await knex('refresh_state_references').pluck('source_key'),
          ).toEqual(['owner']);
        },
      );

      it('keeps the first unchanged copy after an explicit removal and a conflicting addition', async () => {
        const { knex, db } = await createDatabase();
        const entity = {
          apiVersion: 'v1',
          kind: 'Location',
          metadata: { name: 'test' },
        };
        const original = { entity, locationKey: 'A' };
        const entityRef = stringifyEntityRef(entity);
        const emit = (
          added: DeferredEntity[],
          removed: { entityRef: string }[],
        ) =>
          db.transaction(tx =>
            db.replaceUnprocessedEntities(tx, {
              type: 'delta',
              sourceKey: 'owner',
              added,
              removed,
            }),
          );

        await emit([original], []);
        await knex('refresh_state_references').insert({
          source_key: 'other',
          target_entity_ref: entityRef,
        });
        await emit(
          [
            original,
            {
              entity: { ...entity, spec: { target: 'conflict' } },
              locationKey: 'B',
            },
          ],
          [{ entityRef }],
        );

        expect(
          await knex('refresh_state')
            .join('refresh_state_references', 'entity_ref', 'target_entity_ref')
            .where({ entity_ref: entityRef })
            .select('source_key', 'location_key', 'unprocessed_entity')
            .orderBy('source_key'),
        ).toEqual([
          {
            source_key: 'other',
            location_key: 'A',
            unprocessed_entity: JSON.stringify(entity),
          },
          {
            source_key: 'owner',
            location_key: 'A',
            unprocessed_entity: JSON.stringify(entity),
          },
        ]);
      });

      it('only lets the current provider change a non-null key in place', async () => {
        const { knex, db } = await createDatabase(mockServices.logger.mock());
        const entity = {
          apiVersion: 'v1',
          kind: 'Location',
          metadata: { name: 'test' },
        };
        const emit = (sourceKey: string, locationKey?: string) =>
          db.transaction(tx =>
            db.replaceUnprocessedEntities(tx, {
              type: 'delta',
              sourceKey,
              added: [{ entity, locationKey }],
              removed: [],
            }),
          );
        const state = () =>
          knex('refresh_state')
            .join('refresh_state_references', 'entity_ref', 'target_entity_ref')
            .first('entity_id', 'source_key', 'location_key');

        await emit('owner', 'old');
        const original = await state();
        await emit('other', 'new');
        expect(await state()).toEqual(original);
        await db.transaction(tx =>
          db.replaceUnprocessedEntities(tx, {
            type: 'delta',
            sourceKey: 'owner',
            removed: [],
            added: [
              { entity, locationKey: 'new' },
              { entity, locationKey: 'conflicting-copy' },
            ],
          }),
        );
        expect(await state()).toEqual({ ...original, location_key: 'new' });
        await db.transaction(tx =>
          db.replaceUnprocessedEntities(tx, {
            type: 'delta',
            sourceKey: 'owner',
            removed: [],
            added: [
              { entity },
              {
                entity: { ...entity, spec: { target: 'duplicate' } },
                locationKey: 'newer',
              },
            ],
          }),
        );
        expect(await state()).toEqual({ ...original, location_key: null });
        expect((await knex('refresh_state').first()).unprocessed_entity).toBe(
          JSON.stringify(entity),
        );
        await db.transaction(tx =>
          db.replaceUnprocessedEntities(tx, {
            type: 'delta',
            sourceKey: 'owner',
            removed: [],
            added: [{ entity }, { entity, locationKey: 'ignored-after-no-op' }],
          }),
        );
        expect(await state()).toEqual({ ...original, location_key: null });
        await emit('other', 'claimed');
        expect(await state()).toEqual({
          ...original,
          source_key: 'other',
          location_key: 'claimed',
        });
      });

      if (databaseId.startsWith('POSTGRES')) {
        const overlap = async (
          knex: Knex,
          write: (tx: Knex.Transaction) => Promise<void>,
          move: (tx: Knex.Transaction) => Promise<void>,
        ) => {
          await knex.transaction(async mover => {
            await mover.raw("SET LOCAL lock_timeout = '10s'");
            const {
              rows: [{ pid }],
            } = await mover.raw('SELECT pg_backend_pid() AS pid');
            const writer = await knex.transaction();
            try {
              await write(writer);
              // Commit only once the second mutation is waiting on the first.
              const commitWhenBlocked = async () => {
                const deadline = performance.now() + 5_000;
                while (performance.now() < deadline) {
                  const { rows } = await writer.raw(
                    'SELECT pg_backend_pid() = ANY(pg_blocking_pids(?)) AS blocked',
                    [pid],
                  );
                  if (rows[0].blocked) {
                    await writer.commit();
                    return;
                  }
                }
                throw new Error('Second mutation did not block on the first');
              };
              await Promise.all([move(mover), commitWhenBlocked()]);
            } finally {
              if (!writer.isCompleted()) {
                await writer.rollback();
              }
            }
          });
        };

        it.each([
          ['replacement', 'owner', 'B', 'B'],
          ['replacement', 'other', 'B', 'B'],
          ['first insert', 'owner', 'B', 'B'],
          ['first insert', 'other', 'B', 'B'],
          ['first insert', 'owner', 'C', 'A'],
          ['first insert', 'other', 'C', 'C'],
        ])(
          'reconciles a full snapshot after a concurrent %s by %s with key %s',
          async (operation, sourceKey, key, expectedKey) => {
            const { knex, db } = await createDatabase();
            const copy = (locationKey: string, title: string) => ({
              entity: {
                apiVersion: '1',
                kind: 'Location',
                metadata: { name: 'test', title },
              },
              locationKey,
            });
            const emit = (
              tx: Knex,
              source: string,
              ...items: DeferredEntity[]
            ) =>
              db.replaceUnprocessedEntities(tx, {
                type: 'full',
                sourceKey: source,
                items,
              });
            if (operation === 'replacement') {
              await emit(knex, sourceKey, copy('A', 'original'));
            }
            const first = copy('A', 'first');
            const latest = copy('B', 'latest');
            const concurrent = copy(key, 'concurrent');
            let writerId: string | undefined;
            await overlap(
              knex,
              async writer => {
                await emit(writer, sourceKey, concurrent);
                writerId = (await writer('refresh_state').first()).entity_id;
              },
              mover =>
                emit(mover, 'owner', first, copy('B', 'earlier'), latest),
            );
            const definitions = new Map([
              ['A', first],
              ['B', latest],
              ['C', concurrent],
            ]);
            const rows = await knex('refresh_state')
              .join(
                'refresh_state_references',
                'entity_ref',
                'target_entity_ref',
              )
              .select(
                'source_key',
                'location_key',
                'entity_id',
                'unprocessed_entity',
              );
            expect(rows[0].entity_id === writerId).toBe(expectedKey === key);
            expect(rows).toMatchObject([
              {
                source_key: expectedKey === 'C' ? 'other' : 'owner',
                location_key: expectedKey,
                unprocessed_entity: JSON.stringify(
                  definitions.get(expectedKey)!.entity,
                ),
              },
            ]);
          },
        );

        it('moves an entity after a concurrent same-key update reinserts the same owner', async () => {
          const { knex, db } = await createDatabase();
          const emit = (tx: Knex, locationKey: string, title: string) =>
            db.replaceUnprocessedEntities(tx, {
              type: 'delta',
              sourceKey: 'owner',
              removed: [],
              added: [
                {
                  entity: {
                    apiVersion: 'v1',
                    kind: 'Location',
                    metadata: { name: 'test', title },
                  },
                  locationKey,
                },
              ],
            });

          await knex.transaction(tx => emit(tx, 'A', 'original'));
          await overlap(
            knex,
            writer => emit(writer, 'A', 'changed'),
            mover => emit(mover, 'B', 'moved'),
          );

          expect(
            await knex('refresh_state')
              .join(
                'refresh_state_references',
                'entity_ref',
                'target_entity_ref',
              )
              .select('source_key', 'location_key'),
          ).toEqual([{ source_key: 'owner', location_key: 'B' }]);
        });

        it('does not move an entity while its ownership is being transferred', async () => {
          const { knex, db } = await createDatabase();
          const entity = {
            apiVersion: '1',
            kind: 'Location',
            metadata: { name: 'test' },
          };
          const emit = (locationKey: string) =>
            db.transaction(async tx => {
              await (tx as Knex.Transaction).raw(
                "SET LOCAL lock_timeout = '200ms'",
              );
              await db.replaceUnprocessedEntities(tx, {
                type: 'delta',
                sourceKey: 'owner',
                removed: [],
                added: [{ entity, locationKey }],
              });
            });
          await emit('old');
          await knex.transaction(async transfer => {
            await transfer('refresh_state_references')
              .where({ source_key: 'owner' })
              .update({ source_key: 'other' });
            // Block at the ownership check, not the later reference deletion.
            await expect(emit('new')).rejects.toMatchObject({
              code: '55P03',
              message: expect.stringMatching(
                /from "refresh_state_references".*for update/i,
              ),
            });
          });
          await emit('new');
          expect(await knex('refresh_state').first('location_key')).toEqual({
            location_key: 'old',
          });
        });
      }

      it('batches owned moves without replacing references or processing state', async () => {
        const { knex, db } = await createDatabase();
        const emit = (target: string) =>
          db.transaction(tx =>
            db.replaceUnprocessedEntities(tx, {
              type: 'delta',
              sourceKey: 'owner',
              removed: [],
              added: Array.from({ length: 120 }, (_, i) => ({
                entity: {
                  apiVersion: '1',
                  kind: 'Component',
                  metadata: { name: `e${i}`, title: target },
                },
                locationKey:
                  target === 'old' || i % 2 ? `${target}-${i}` : undefined,
              })),
            }),
          );
        await emit('old');
        await knex('refresh_state').update({
          errors: '["previous"]',
          result_hash: 'previous',
        });
        const identities = () =>
          knex('refresh_state')
            .join('refresh_state_references', 'entity_ref', 'target_entity_ref')
            .select(
              'id',
              'entity_id',
              'entity_ref',
              'source_key',
              'result_hash',
              'errors',
            )
            .orderBy('entity_ref');
        const original = await identities();
        const queries = jest.fn();
        knex.on('query', queries);
        try {
          await emit('new');
        } finally {
          knex.off('query', queries);
        }
        expect(queries.mock.calls.length).toBeLessThan(20);
        expect(await identities()).toEqual(original);
        const rows = await knex('refresh_state').select(
          'location_key',
          'unprocessed_entity',
          'unprocessed_hash',
        );
        expect(rows).toHaveLength(120);
        for (const row of rows) {
          const entity = JSON.parse(row.unprocessed_entity);
          const i = Number(entity.metadata.name.slice(1));
          expect(entity.metadata.title).toBe('new');
          expect(row.location_key).toBe(i % 2 ? `new-${i}` : null);
          expect(row.unprocessed_hash).toBe(generateStableHash(entity));
        }
      });

      it('can handle large deltas without exploding', async () => {
        const fakeLogger = mockServices.logger.mock();
        const { knex, db } = await createDatabase(fakeLogger);

        const count = 10000;
        const padded = (n: number) => String(n).padStart(8, '0');

        const entities = Array.from({ length: count }, (_, i) => ({
          entity: {
            apiVersion: '1',
            kind: 'k',
            metadata: { namespace: 'ns', name: padded(i) },
          },
        }));

        await db.transaction(async tx => {
          await db.replaceUnprocessedEntities(tx, {
            type: 'delta',
            sourceKey: 'my-provider',
            added: [
              ...entities,
              // This duplicate lands in a separate insert batch.
              {
                entity: { ...entities[0].entity, apiVersion: '2' },
                locationKey: 'duplicate',
              },
            ],
            removed: [],
          });
        });

        const state = await knex<DbRefreshStateRow>('refresh_state')
          .select(['entity_ref', 'unprocessed_entity', 'unprocessed_hash'])
          .orderBy('entity_ref');

        expect(state).toHaveLength(count);
        expect(state[0]).toEqual({
          entity_ref: stringifyEntityRef(entities[0].entity),
          unprocessed_entity: JSON.stringify(entities[0].entity),
          unprocessed_hash: generateStableHash(entities[0].entity),
        });
      });
    });

    describe('transaction', () => {
      it('retries the entire transaction on a PostgreSQL deadlock', async () => {
        const deadlockError = Object.assign(new Error('deadlock detected'), {
          code: '40P01',
        });
        const mockKnexInstance = {
          client: { config: { client: 'pg' } },
          transaction: jest.fn(async (fn: (tx: any) => Promise<void>) => {
            await fn({});
          }),
        } as unknown as Knex;
        const db = new DefaultProviderDatabase({
          database: mockKnexInstance,
          logger: mockServices.logger.mock(),
        });

        let attempt = 0;
        const inner = jest.fn(async () => {
          attempt++;
          if (attempt === 1) {
            throw deadlockError;
          }
          return 'ok';
        });

        const result = await db.transaction(inner);
        expect(result).toBe('ok');
        expect(inner).toHaveBeenCalledTimes(2);
        expect(
          (mockKnexInstance.transaction as jest.Mock).mock.calls,
        ).toHaveLength(2);
      });

      it('propagates the deadlock error after exhausting retries', async () => {
        const deadlockError = Object.assign(new Error('deadlock detected'), {
          code: '40P01',
        });
        const mockKnexInstance = {
          client: { config: { client: 'pg' } },
          transaction: jest.fn(async (fn: (tx: any) => Promise<void>) => {
            await fn({});
          }),
        } as unknown as Knex;
        const db = new DefaultProviderDatabase({
          database: mockKnexInstance,
          logger: mockServices.logger.mock(),
        });

        await expect(
          db.transaction(jest.fn().mockRejectedValue(deadlockError)),
        ).rejects.toThrow('deadlock detected');
        // 1 initial attempt + 3 retries (default)
        expect(
          (mockKnexInstance.transaction as jest.Mock).mock.calls,
        ).toHaveLength(4);
      });
    });

    describe('listReferenceSourceKeys', () => {
      it('returns the source_keys from "refresh_state_references"', async () => {
        const { knex, db } = await createDatabase();

        await createLocations(knex, [
          'location:default/root',
          'location:default/root-1',
        ]);

        await insertRefRow(knex, {
          source_key: 'foo',
          target_entity_ref: 'location:default/root',
        });
        await insertRefRow(knex, {
          source_key: 'bar',
          target_entity_ref: 'location:default/root-1',
        });

        const res = await db.transaction(async tx =>
          db.listReferenceSourceKeys(tx),
        );

        expect(res).toEqual(['bar', 'foo']);
      });

      it('returns only unique source_keys"', async () => {
        const { knex, db } = await createDatabase();

        await createLocations(knex, [
          'location:default/root',
          'location:default/root-1',
        ]);

        await insertRefRow(knex, {
          source_key: 'foo',
          target_entity_ref: 'location:default/root',
        });
        await insertRefRow(knex, {
          source_key: 'foo',
          target_entity_ref: 'location:default/root-1',
        });

        const res = await db.transaction(async tx =>
          db.listReferenceSourceKeys(tx),
        );

        expect(res).toEqual(['foo']);
      });

      it('does not return null source_keys"', async () => {
        const { knex, db } = await createDatabase();

        await createLocations(knex, [
          'location:default/root',
          'location:default/root-1',
        ]);

        await insertRefRow(knex, {
          source_key: 'foo',
          target_entity_ref: 'location:default/root',
        });
        await insertRefRow(knex, {
          target_entity_ref: 'location:default/root-1',
        });

        const res = await db.transaction(async tx =>
          db.listReferenceSourceKeys(tx),
        );

        expect(res).toEqual(['foo']);
      });
    });
  },
);
