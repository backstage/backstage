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
import { DbRefreshStateRow } from './tables';
import { LoggerService } from '@backstage/backend-plugin-api';
import { PrepareUnprocessedEntitiesOptions, Transaction } from './types';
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
            ? { type, sourceKey: 'test', entities: items }
            : { type, sourceKey: 'test', added: items, removed: [] },
        );
        expect(prepared.items).toHaveLength(items.length);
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
        removed.map((_, index) => `component:default/component-${index}`),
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

      expect(prepared.removed).toEqual(removed.map(item => item.entityRef));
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

    async function replace(
      db: DefaultProviderDatabase,
      tx: Transaction,
      mutation: PrepareUnprocessedEntitiesOptions,
    ) {
      await db.replaceUnprocessedEntities(
        tx,
        await db.prepareUnprocessedEntities(mutation),
      );
    }

    const insertRefreshStateRow = async (db: Knex, row: DbRefreshStateRow) => {
      await db<DbRefreshStateRow>('refresh_state').insert(row);
    };

    async function createLocation(
      db: Knex,
      name: string,
      source: string | DbRefreshStateRow,
    ) {
      const parent = typeof source === 'string' ? undefined : source;
      const row: DbRefreshStateRow = {
        entity_id: uuid(),
        entity_ref: `location:default/${name}`,
        source_type: parent ? 'entity' : 'provider',
        source_key: typeof source === 'string' ? source : source.entity_id,
        ancestor_chain: parent
          ? JSON.stringify([
              parent.entity_ref,
              ...JSON.parse(parent.ancestor_chain ?? '[]'),
            ])
          : '[]',
        unprocessed_entity: '{}',
        processed_entity: '{}',
        errors: '[]',
        next_update_at: '2021-04-01 13:37:00',
        last_discovery_at: '2021-04-01 13:37:00',
      };
      await insertRefreshStateRow(db, row);
      return row;
    }

    describe('replaceUnprocessedEntities', () => {
      it('reuses prepared entity references while writing', async () => {
        const { knex, db } = await createDatabase();
        const prepared = await db.prepareUnprocessedEntities({
          type: 'full',
          sourceKey: 'test',
          entities: [
            {
              entity: {
                apiVersion: 'backstage.io/v1alpha1',
                kind: 'Component',
                metadata: { name: 'test' },
              },
            },
          ],
        });
        prepared.items[0].entityRef = 'component:default/prepared';

        await db.transaction(tx => db.replaceUnprocessedEntities(tx, prepared));

        await expect(
          knex<DbRefreshStateRow>('refresh_state').pluck('entity_ref'),
        ).resolves.toEqual(['component:default/prepared']);
      });

      it('replaces all existing state correctly for simple dependency chains', async () => {
        const { knex, db } = await createDatabase();
        const root = await createLocation(knex, 'root', 'config');
        await createLocation(knex, 'root-1', root);
        const second = await createLocation(knex, 'second', 'database');
        const retained = await createLocation(knex, 'root-2', second);
        await db.transaction(tx =>
          replace(db, tx, {
            type: 'full',
            sourceKey: 'config',
            entities: [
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

        expect(await knex('refresh_state').orderBy('entity_ref')).toMatchObject(
          [
            {
              entity_ref: 'location:default/new-root',
              source_type: 'provider',
              source_key: 'config',
              bucket: '',
              ancestor_chain: '[]',
            },
            {
              entity_ref: retained.entity_ref,
              entity_id: retained.entity_id,
              source_type: 'entity',
              source_key: second.entity_id,
            },
            {
              entity_ref: second.entity_ref,
              entity_id: second.entity_id,
              source_type: 'provider',
              source_key: 'database',
            },
          ],
        );
      });

      it('should work for more complex chains', async () => {
        const { knex, db } = await createDatabase();
        const root = await createLocation(knex, 'root', 'config');
        const branch = await createLocation(knex, 'root-1', root);
        const sibling = await createLocation(knex, 'root-1a', root);
        await createLocation(knex, 'root-2', branch);
        await createLocation(knex, 'root-2a', sibling);
        await db.transaction(async tx => {
          await replace(db, tx, {
            type: 'full',
            sourceKey: 'config',
            entities: [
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

        expect(currentRefreshState).toMatchObject([
          {
            entity_ref: 'location:default/new-root',
            source_type: 'provider',
            source_key: 'config',
          },
        ]);
      });

      it('should add new locations using the delta options', async () => {
        const { knex, db } = await createDatabase();

        const existing = await createLocation(knex, 'existing', 'lols');

        await db.transaction(async tx => {
          await replace(db, tx, {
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

        expect(await knex('refresh_state').orderBy('entity_ref')).toMatchObject(
          [
            {
              entity_ref: existing.entity_ref,
              entity_id: existing.entity_id,
              source_type: 'provider',
              source_key: 'lols',
            },
            {
              entity_ref: 'location:default/new-root',
              source_type: 'provider',
              source_key: 'lols',
            },
          ],
        );
      });

      it('keeps a location taken over by another provider when its former owner omits it', async () => {
        const { knex, db } = await createDatabase();
        const item = {
          entity: {
            kind: 'Location',
            apiVersion: '1',
            metadata: { name: 'root' },
          },
          locationKey: 'same',
        };
        const emit = (sourceKey: string, entities: DeferredEntity[]) =>
          db.transaction(tx =>
            replace(db, tx, { type: 'full', sourceKey, entities }),
          );
        await emit('config-1', [item]);
        const initial = await knex('refresh_state').first();
        await emit('config-2', [item]);
        await emit('config-1', []);
        expect(await knex('refresh_state')).toMatchObject([
          {
            entity_ref: 'location:default/root',
            entity_id: initial.entity_id,
            source_type: 'provider',
            source_key: 'config-2',
          },
        ]);
      });

      it('should remove old locations using the delta options', async () => {
        const { knex, db } = await createDatabase();
        await createLocation(knex, 'new-root', 'lols');

        await db.transaction(async tx => {
          await replace(db, tx, {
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

        expect(currentRefreshState).toEqual([]);
      });

      it('should update the location key during full replace', async () => {
        const { knex, db } = await createDatabase();
        await createLocation(knex, 'removed', 'lols');
        const id = uuid();
        await insertRefreshStateRow(knex, {
          entity_id: id,
          source_type: 'provider',
          source_key: 'lols',
          entity_ref: 'location:default/replaced',
          unprocessed_entity: '{}',
          processed_entity: '{}',
          errors: '[]',
          next_update_at: '2021-04-01 13:37:00',
          last_discovery_at: '2021-04-01 13:37:00',
          location_key: 'file:///tmp/old',
        });

        await db.transaction(async tx => {
          await replace(db, tx, {
            type: 'full',
            sourceKey: 'lols',
            entities: [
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
            entity_id: id,
            source_type: 'provider',
            source_key: 'lols',
            entity_ref: 'location:default/replaced',
            location_key: 'file:///tmp/foobar',
          }),
        ]);
      });

      it('should support replacing modified entities during a full update', async () => {
        const { knex, db } = await createDatabase();

        await db.transaction(async tx => {
          await replace(db, tx, {
            type: 'full',
            sourceKey: 'lols',
            entities: [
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
        expect(state).toHaveLength(2);
        const initial = new Map(state.map(row => [row.entity_ref, row]));
        for (const row of state) {
          expect(row).toMatchObject({
            source_type: 'provider',
            source_key: 'lols',
            entity_id: expect.anything(),
          });
        }

        await db.transaction(async tx => {
          await replace(db, tx, {
            type: 'full',
            sourceKey: 'lols',
            entities: [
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
        expect(state).toHaveLength(2);
        for (const row of state) {
          expect(row).toMatchObject({
            source_type: 'provider',
            source_key: 'lols',
            entity_id: initial.get(row.entity_ref)!.entity_id,
          });
        }
        expect(
          state.find(row => row.entity_ref === 'component:default/b'),
        ).toEqual(initial.get('component:default/b'));
      });

      it('takes over a keyless candidate from another provider during a full sync', async () => {
        const logger = mockServices.logger.mock();
        const { knex, db } = await createDatabase(logger);
        const entity = {
          kind: 'Component',
          apiVersion: '1',
          metadata: { name: 'a' },
        };
        await db.transaction(tx =>
          replace(db, tx, {
            type: 'full',
            sourceKey: 'other',
            entities: [{ entity }],
          }),
        );
        const initial = await knex('refresh_state').first();

        await db.transaction(async tx => {
          await replace(db, tx, {
            type: 'full',
            sourceKey: 'lols',
            entities: [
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
        expect(logger.warn).not.toHaveBeenCalled();
        expect(logger.debug).not.toHaveBeenCalledWith(
          expect.stringContaining('Fast insert path failed'),
        );
        expect(await knex('refresh_state')).toMatchObject([
          {
            entity_id: initial.entity_id,
            source_type: 'provider',
            source_key: 'lols',
          },
        ]);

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

      it.each(['full', 'delta'] as const)(
        'normalizes %s emissions before comparing with stored state',
        async type => {
          const logger = mockServices.logger.mock();
          const { knex, db } = await createDatabase(logger);
          const item = (
            name: string,
            apiVersion: string,
            locationKey?: string,
          ) => ({
            entity: { kind: 'Component', metadata: { name }, apiVersion },
            locationKey,
          });
          const emit = (items: DeferredEntity[]) =>
            db.transaction(tx =>
              replace(
                db,
                tx,
                type === 'full'
                  ? { type, sourceKey: 'test', entities: items }
                  : { type, sourceKey: 'test', added: items, removed: [] },
              ),
            );
          const keyless = item('a', 'last', '');
          await emit([item('a', 'first'), keyless]);
          const initial = await knex('refresh_state').first();
          expect(initial).toMatchObject({
            location_key: '',
            unprocessed_entity: JSON.stringify(keyless.entity),
          });
          await emit([keyless]);
          expect(await knex('refresh_state').first()).toEqual(initial);
          const winner = item('a', 'last', 'A');
          await emit([item('a', 'original', 'B')]);
          const items = [
            item('a', 'keyless'),
            item('A', 'first', 'A'),
            item('a', 'ignored', 'B'),
            winner,
            item('a', 'ignored'),
          ];
          await emit(items);
          const state = await knex('refresh_state').select();
          expect(state).toMatchObject([
            {
              location_key: 'A',
              unprocessed_entity: JSON.stringify(winner.entity),
            },
          ]);
          expect(logger.warn).toHaveBeenCalledWith(
            expect.stringMatching(
              /component:default\/a.*test.*first location key A/,
            ),
          );
          await emit(items);
          expect(await knex('refresh_state').select()).toEqual(state);
        },
      );

      it('should keep the last copy of duplicate entities during a full update', async () => {
        const fakeLogger = mockServices.logger.mock();
        const { knex, db } = await createDatabase(fakeLogger);

        await db.transaction(async tx => {
          await replace(db, tx, {
            type: 'full',
            sourceKey: 'lols',
            entities: [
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
          expect.stringContaining('Fast insert path failed'),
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

        expect(state[0]).toMatchObject({
          source_type: 'provider',
          source_key: 'lols',
        });
      });

      it('deletes a duplicate emission once when omitted during a full sync', async () => {
        const { knex, db } = await createDatabase();
        const item = {
          entity: {
            kind: 'Component',
            apiVersion: '1',
            metadata: { name: 'a' },
          },
        };
        await db.transaction(tx =>
          replace(db, tx, {
            type: 'full',
            sourceKey: 'a',
            entities: [item, item],
          }),
        );
        expect(await knex('refresh_state').pluck('entity_ref')).toEqual([
          'component:default/a',
        ]);

        await db.transaction(async tx => {
          await replace(db, tx, {
            type: 'full',
            sourceKey: 'a',
            entities: [],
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
          source_type: 'provider',
          source_key: 'my-provider',
          entity_ref: stringifyEntityRef(entity1Before),
          last_discovery_at: new Date(),
          next_update_at: new Date(),
          errors: '[]',
          unprocessed_entity: JSON.stringify(entity1Before),
          unprocessed_entity_hash: generateStableHash(entity1Before),
        });

        await insertRefreshStateRow(knex, {
          entity_id: 'id2',
          source_type: 'provider',
          source_key: 'my-provider',
          entity_ref: stringifyEntityRef(entity2Before),
          last_discovery_at: new Date(),
          next_update_at: new Date(),
          errors: '[]',
          unprocessed_entity: JSON.stringify(entity2Before),
          unprocessed_entity_hash: generateStableHash(entity2After), // lie about the hash!
        });

        await insertRefreshStateRow(knex, {
          entity_id: 'id4',
          source_type: 'provider',
          source_key: 'my-provider',
          entity_ref: stringifyEntityRef(entity4),
          last_discovery_at: new Date(),
          next_update_at: new Date(),
          errors: '[]',
          unprocessed_entity: JSON.stringify(entity4),
          unprocessed_entity_hash: generateStableHash(entity4),
        });

        await insertRefreshStateRow(knex, {
          entity_id: 'id5',
          source_type: 'provider',
          source_key: 'my-provider',
          entity_ref: stringifyEntityRef(entity5),
          last_discovery_at: new Date(),
          next_update_at: new Date(),
          errors: '[]',
          unprocessed_entity: JSON.stringify(entity5),
          unprocessed_entity_hash: generateStableHash(entity5),
        });

        await insertRefreshStateRow(knex, {
          entity_id: 'id6',
          source_type: 'provider',
          source_key: 'my-provider',
          entity_ref: stringifyEntityRef(entity6),
          last_discovery_at: new Date(),
          next_update_at: new Date(),
          errors: '[]',
          unprocessed_entity: JSON.stringify(entity6),
          unprocessed_entity_hash: generateStableHash(entity6),
          location_key: 'old',
        });

        await db.transaction(async tx => {
          await replace(db, tx, {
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
            'unprocessed_entity_hash',
            'location_key',
          ])
          .orderBy('entity_ref');

        expect(state).toEqual([
          {
            entity_ref: stringifyEntityRef(entity1After),
            unprocessed_entity: JSON.stringify(entity1After),
            unprocessed_entity_hash: generateStableHash(entity1After),
            location_key: null,
          },
          {
            entity_ref: stringifyEntityRef(entity2After),
            unprocessed_entity: JSON.stringify(entity2Before), // didn't change
            unprocessed_entity_hash: generateStableHash(entity2After),
            location_key: null,
          },
          {
            entity_ref: stringifyEntityRef(entity3),
            unprocessed_entity: JSON.stringify(entity3),
            unprocessed_entity_hash: generateStableHash(entity3),
            location_key: null,
          },
          // entity4 was deleted here
          {
            entity_ref: stringifyEntityRef(entity5),
            unprocessed_entity: JSON.stringify(entity5),
            unprocessed_entity_hash: generateStableHash(entity5),
            location_key: 'new', // permitted to change, because it was null before
          },
          {
            entity_ref: stringifyEntityRef(entity6),
            unprocessed_entity: JSON.stringify(entity6),
            unprocessed_entity_hash: generateStableHash(entity6),
            location_key: 'new', // managed to update only the location key
          },
        ]);
      });

      it('adds an unchanged child as a root when removing its parent in the same delta', async () => {
        const { knex, db } = await createDatabase();
        const item = (name: string) => ({
          entity: { apiVersion: 'v1', kind: 'Location', metadata: { name } },
          locationKey: 'key',
        });
        const parent = item('parent');
        const child = item('child');
        const other = item('other');
        const parentRef = stringifyEntityRef(parent.entity);
        const childRef = stringifyEntityRef(child.entity);
        const otherRef = stringifyEntityRef(other.entity);
        const emit = (
          added: DeferredEntity[],
          removed: { entityRef: string }[],
        ) =>
          db.transaction(tx =>
            replace(db, tx, {
              type: 'delta',
              sourceKey: 'owner',
              added,
              removed,
            }),
          );

        await emit([parent, child, other], []);
        const parentRow = await knex('refresh_state')
          .where({ entity_ref: parentRef })
          .first();
        await knex('refresh_state')
          .where({ entity_ref: childRef })
          .update({
            source_type: 'entity',
            source_key: parentRow.entity_id,
            ancestor_chain: JSON.stringify([parentRef]),
          });
        const otherRow = () =>
          knex('refresh_state').where('entity_ref', otherRef).first();
        const before = await otherRow();

        await emit([child, other], [{ entityRef: parentRef }]);

        expect(
          await knex('refresh_state')
            .select('source_key', 'entity_ref')
            .orderBy('entity_ref'),
        ).toEqual([
          { source_key: 'owner', entity_ref: childRef },
          { source_key: 'owner', entity_ref: otherRef },
        ]);
        await expect(
          knex('refresh_state').where('entity_ref', childRef).first(),
        ).resolves.toMatchObject({
          source_type: 'provider',
          ancestor_chain: '[]',
          location_key: 'key',
          unprocessed_entity: JSON.stringify(child.entity),
        });
        await expect(otherRow()).resolves.toEqual(before);
      });

      async function setupKeyedEntity(initialOwner = 'owner') {
        const { knex, db } = await createDatabase();
        const entity = {
          apiVersion: 'v1',
          kind: 'Location',
          metadata: { name: 'test' },
        };
        const original = { entity, locationKey: 'old' };
        const emit = (added: DeferredEntity[], sourceKey = 'owner') =>
          db.transaction(tx =>
            replace(db, tx, {
              type: 'delta',
              sourceKey,
              added,
              removed: [],
            }),
          );

        await emit([original], initialOwner);
        return { knex, entity, original, emit };
      }

      describe.each(['provider', 'entity'])(
        'when owned by another %s',
        source => {
          it.each(['new', undefined])(
            'rejects key %p without changing the owner',
            async locationKey => {
              const { knex, entity, emit } = await setupKeyedEntity();
              const ref = stringifyEntityRef(entity);
              const parent = await createLocation(knex, 'parent', 'other');
              await knex('refresh_state')
                .where({ entity_ref: ref })
                .update({
                  source_type: source,
                  source_key: source === 'entity' ? parent.entity_id : 'other',
                  ancestor_chain: JSON.stringify(
                    source === 'entity' ? [parent.entity_ref] : [],
                  ),
                });
              const before = await knex('refresh_state').orderBy('entity_ref');
              await emit([{ entity, locationKey }]);
              expect(await knex('refresh_state').orderBy('entity_ref')).toEqual(
                before,
              );
              expect(
                await knex('refresh_state')
                  .where({ entity_ref: ref })
                  .pluck('source_key'),
              ).toEqual([source === 'entity' ? parent.entity_id : 'other']);
            },
          );
        },
      );

      it('does not rescue a rejected move with a discarded copy', async () => {
        const { knex, entity, original, emit } = await setupKeyedEntity(
          'other',
        );
        await emit([{ entity, locationKey: 'new' }, original]);
        expect(
          await knex('refresh_state').orderBy('source_key').pluck('source_key'),
        ).toEqual(['other']);
        expect(await knex('refresh_state').pluck('location_key')).toEqual([
          'old',
        ]);
      });

      it('distinguishes case-sensitive location keys and provider names', async () => {
        const { knex, entity, emit } = await setupKeyedEntity('OWNER');
        await emit([{ entity, locationKey: 'OLD' }]);
        expect(await knex('refresh_state').pluck('location_key')).toEqual([
          'old',
        ]);
        expect(await knex('refresh_state').pluck('source_key')).toEqual([
          'OWNER',
        ]);
      });

      it('allows a key change with duplicate emissions from the same provider', async () => {
        const { knex, entity, emit } = await setupKeyedEntity();
        const moved = { entity, locationKey: 'new' };
        await emit([moved, moved]);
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
          expect(await knex('refresh_state').pluck('source_key')).toEqual([
            'owner',
          ]);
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
            replace(db, tx, {
              type: 'delta',
              sourceKey: 'owner',
              added,
              removed,
            }),
          );

        await db.transaction(tx =>
          replace(db, tx, {
            type: 'full',
            sourceKey: 'other',
            entities: [original],
          }),
        );
        const initial = await knex('refresh_state').first();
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
            .where({ entity_ref: entityRef })
            .select(
              'entity_id',
              'source_key',
              'location_key',
              'unprocessed_entity',
            ),
        ).toEqual([
          {
            entity_id: initial.entity_id,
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
            replace(db, tx, {
              type: 'delta',
              sourceKey,
              added: [{ entity, locationKey }],
              removed: [],
            }),
          );
        const state = () =>
          knex('refresh_state').first(
            'entity_id',
            'source_key',
            'location_key',
          );

        await emit('owner', 'old');
        const original = await state();
        await emit('other', 'new');
        expect(await state()).toEqual(original);
        await db.transaction(tx =>
          replace(db, tx, {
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
          replace(db, tx, {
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
        expect(await state()).toEqual({ ...original, location_key: 'newer' });
        await emit('owner');
        expect(await state()).toEqual({ ...original, location_key: null });
        await emit('other', 'claimed');
        expect(await state()).toEqual({
          ...original,
          source_key: 'other',
          location_key: 'claimed',
        });
      });

      if (databaseId.startsWith('POSTGRES')) {
        it('moves an entity after a concurrent same-key update by the same owner', async () => {
          const { knex, db } = await createDatabase();
          const emit = (
            tx: Knex.Transaction,
            locationKey: string,
            title: string,
          ) =>
            replace(db, tx, {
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
          await knex.transaction(async mover => {
            await mover.raw("SET LOCAL lock_timeout = '10s'");
            const {
              rows: [{ pid }],
            } = await mover.raw('SELECT pg_backend_pid() AS pid');
            const writer = await knex.transaction();
            try {
              await emit(writer, 'A', 'changed');
              // Commit only once the move is waiting on the uncommitted update.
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
                throw new Error('Move did not block on the same-key update');
              };
              await Promise.all([
                emit(mover, 'B', 'moved'),
                commitWhenBlocked(),
              ]);
            } finally {
              if (!writer.isCompleted()) {
                await writer.rollback();
              }
            }
          });

          expect(
            await knex('refresh_state').select('source_key', 'location_key'),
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
              await replace(db, tx, {
                type: 'delta',
                sourceKey: 'owner',
                removed: [],
                added: [{ entity, locationKey }],
              });
            });
          await emit('old');
          await knex.transaction(async transfer => {
            await transfer('refresh_state')
              .where({ source_key: 'owner' })
              .update({ source_key: 'other' });
            // Block at the ownership check, before changing the key.
            await expect(emit('new')).rejects.toMatchObject({
              code: '55P03',
              message: expect.stringMatching(
                /from "refresh_state".*for update/i,
              ),
            });
          });
          await emit('new');
          expect(await knex('refresh_state').first('location_key')).toEqual({
            location_key: 'old',
          });
        });
      }

      it('batches owned moves without replacing candidates or processing state', async () => {
        const { knex, db } = await createDatabase();
        const emit = (target: string) =>
          db.transaction(tx =>
            replace(db, tx, {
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
            .select(
              'source_type',
              'bucket',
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
          'unprocessed_entity_hash',
        );
        expect(rows).toHaveLength(120);
        for (const row of rows) {
          const entity = JSON.parse(row.unprocessed_entity);
          const i = Number(entity.metadata.name.slice(1));
          expect(entity.metadata.title).toBe('new');
          expect(row.location_key).toBe(i % 2 ? `new-${i}` : null);
          expect(row.unprocessed_entity_hash).toBe(generateStableHash(entity));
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
          await replace(db, tx, {
            type: 'delta',
            sourceKey: 'my-provider',
            added: [
              ...entities,
              // Resolve duplicates even when they are many batches apart.
              {
                entity: { ...entities[0].entity, apiVersion: '2' },
                locationKey: 'duplicate',
              },
            ],
            removed: [],
          });
        });

        const state = await knex<DbRefreshStateRow>('refresh_state')
          .select([
            'entity_ref',
            'unprocessed_entity',
            'unprocessed_entity_hash',
          ])
          .orderBy('entity_ref');

        expect(state).toHaveLength(count);
        expect(state[0]).toEqual({
          entity_ref: stringifyEntityRef(entities[0].entity),
          unprocessed_entity: JSON.stringify({
            ...entities[0].entity,
            apiVersion: '2',
          }),
          unprocessed_entity_hash: generateStableHash({
            ...entities[0].entity,
            apiVersion: '2',
          }),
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
      it('returns the source_keys from "refresh_state"', async () => {
        const { knex, db } = await createDatabase();

        await createLocation(knex, 'root', 'foo');
        await createLocation(knex, 'root-1', 'bar');

        const res = await db.transaction(async tx =>
          db.listReferenceSourceKeys(tx),
        );

        expect(res).toEqual(['bar', 'foo']);
      });

      it('returns only unique source_keys', async () => {
        const { knex, db } = await createDatabase();

        await createLocation(knex, 'root', 'foo');
        await createLocation(knex, 'root-1', 'foo');

        const res = await db.transaction(async tx =>
          db.listReferenceSourceKeys(tx),
        );

        expect(res).toEqual(['foo']);
      });

      it('excludes entity and unknown sources', async () => {
        const { knex, db } = await createDatabase();

        const root = await createLocation(knex, 'root', 'foo');
        await createLocation(knex, 'root-1', root);
        const orphan = await createLocation(knex, 'orphan', root);
        await knex('refresh_state')
          .where({ entity_id: orphan.entity_id })
          .update({
            source_type: 'unknown',
            source_key: orphan.entity_id,
            ancestor_chain: '[]',
            orphan: true,
          });

        const res = await db.transaction(async tx =>
          db.listReferenceSourceKeys(tx),
        );

        expect(res).toEqual(['foo']);
      });
    });
  },
);
