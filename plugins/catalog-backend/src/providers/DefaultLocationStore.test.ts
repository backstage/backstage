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

import { TestDatabases } from '@backstage/backend-test-utils';
import {
  ANNOTATION_ORIGIN_LOCATION,
  stringifyEntityRef,
} from '@backstage/catalog-model';
import { ConflictError } from '@backstage/errors';
import { Knex } from 'knex';
import { randomUUID as uuid } from 'node:crypto';
import { applyDatabaseMigrations } from '../database/migrations';
import {
  DbFinalEntitiesRow,
  DbLocationsRow,
  DbRefreshStateRow,
  DbSearchRow,
} from '../database/tables';
import { DefaultLocationStore } from './DefaultLocationStore';
import { generateLocationEntityName } from '../util/conversion';
import { CatalogScmEventsServiceSubscriber } from '@backstage/plugin-catalog-node/alpha';
import waitFor from 'wait-for-expect';

jest.setTimeout(60_000);

const databases = TestDatabases.create();

describe.each(databases.eachSupportedId())(
  'DefaultLocationStore, %p',
  databaseId => {
    const mockScmEvents = {
      subscribe: jest.fn(),
      publish: jest.fn(),
      markEventActionTaken: jest.fn(),
    };
    let subscriber: CatalogScmEventsServiceSubscriber | undefined;

    beforeEach(() => {
      jest.clearAllMocks();

      subscriber = undefined;
      mockScmEvents.subscribe.mockImplementation(sub => {
        subscriber = sub;
        return { unsubscribe: () => {} };
      });
    });

    async function createLocationStore() {
      const knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
      const connection = { applyMutation: jest.fn(), refresh: jest.fn() };
      const store = new DefaultLocationStore(knex, mockScmEvents, {
        refresh: true,
        unregister: true,
        move: true,
      });
      await store.connect(connection);
      return { store, connection, knex };
    }

    it('should do a full sync with the locations on connect', async () => {
      const { connection } = await createLocationStore();

      expect(connection.applyMutation).toHaveBeenCalledWith({
        type: 'full',
        entities: [],
      });
    });

    describe('listLocations', () => {
      it('lists empty locations when there is no locations', async () => {
        const { store } = await createLocationStore();
        expect(await store.listLocations()).toEqual([]);
      });

      it('lists locations that are added to the db', async () => {
        const { store } = await createLocationStore();
        await store.createLocation({
          target:
            'https://github.com/backstage/demo/blob/master/catalog-info.yml',
          type: 'url',
        });

        const listLocations = await store.listLocations();
        expect(listLocations).toHaveLength(1);
        expect(listLocations).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              target:
                'https://github.com/backstage/demo/blob/master/catalog-info.yml',
              type: 'url',
            }),
          ]),
        );
      });
    });

    describe('createLocation', () => {
      it('throws when the location already exists', async () => {
        const { store } = await createLocationStore();
        const spec = {
          target:
            'https://github.com/backstage/demo/blob/master/catalog-info.yml',
          type: 'url',
        };
        await store.createLocation(spec);
        await expect(() => store.createLocation(spec)).rejects.toThrow(
          new RegExp(`Location ${spec.type}:${spec.target} already exists`),
        );
      });

      it('keeps one row per target under concurrent registrations', async () => {
        const { store, knex } = await createLocationStore();
        const target =
          'https://github.com/backstage/demo/blob/master/catalog-info.yml';
        const spec = { type: 'url', target };

        const rejecting = await Promise.allSettled(
          Array.from({ length: 5 }, () => store.createLocation(spec)),
        );
        expect(rejecting.filter(r => r.status === 'fulfilled')).toHaveLength(1);
        expect(
          rejecting.flatMap(r => (r.status === 'rejected' ? [r.reason] : [])),
        ).toEqual(
          Array(4).fill(
            new ConflictError(`Location url:${target} already exists`),
          ),
        );

        const refreshing = await Promise.all(
          Array.from({ length: 5 }, () =>
            store.createLocation(spec, { onConflict: 'refresh' }),
          ),
        );
        const rows = await knex<DbLocationsRow>('locations')
          .where({ type: 'url' })
          .select('id', 'location_entity_ref');
        expect(rows).toHaveLength(1);
        expect(refreshing.map(l => l.id)).toEqual(Array(5).fill(rows[0].id));
        expect(refreshing.map(l => l.entityRef)).toEqual(
          Array(5).fill(rows[0].location_entity_ref),
        );

        // Targets are matched exactly, including on MySQL
        const upper = await store.createLocation({
          type: 'url',
          target: target.toUpperCase(),
        });
        expect(upper.id).not.toBe(rows[0].id);
        expect(await store.listLocations()).toHaveLength(2);
      });

      it('calls apply mutation when adding a new location', async () => {
        const { store, connection } = await createLocationStore();
        await store.createLocation({
          target:
            'https://github.com/backstage/demo/blob/master/catalog-info.yml',
          type: 'url',
        });

        expect(connection.applyMutation).toHaveBeenCalledWith({
          type: 'delta',
          removed: [],
          added: expect.arrayContaining([
            {
              entity: expect.objectContaining({
                spec: {
                  target:
                    'https://github.com/backstage/demo/blob/master/catalog-info.yml',
                  type: 'url',
                },
              }),
              locationKey:
                'url:https://github.com/backstage/demo/blob/master/catalog-info.yml',
            },
          ]),
        });
      });

      it('updates refresh_state when onConflict is refresh', async () => {
        const { store, knex } = await createLocationStore();
        const spec = {
          type: 'url',
          target:
            'https://github.com/backstage/demo/blob/master/catalog-info.yml',
        };

        // Create the location initially
        const { entityRef } = await store.createLocation(spec);

        // Seed a refresh_state row for the corresponding Location entity
        const entityId = uuid();
        const oldDate = new Date('2020-01-01T00:00:00Z');
        const candidate = {
          entity_id: entityId,
          entity_ref: entityRef,
          source_type: 'provider' as const,
          source_key: store.getProviderName(),
          bucket: '',
          unprocessed_entity: '{}',
          errors: '[]',
          next_update_at: oldDate,
          last_discovery_at: oldDate,
          result_hash: 'old-hash',
          processing_revision: 7,
        };
        await knex<DbRefreshStateRow>('refresh_state').insert([
          candidate,
          { ...candidate, entity_id: uuid(), source_key: 'other' },
          { ...candidate, entity_id: uuid(), bucket: 'other' },
        ]);

        // Re-register the same location with onConflict: 'refresh'
        await store.createLocation(spec, { onConflict: 'refresh' });

        // Verify that the refresh_state row was updated
        const siblings = await knex('refresh_state').whereNot(
          'entity_id',
          entityId,
        );
        expect(siblings.map(s => s.result_hash)).toEqual([
          'old-hash',
          'old-hash',
        ]);
        expect(siblings.map(s => Number(s.processing_revision))).toEqual([
          7, 7,
        ]);
        const [row] = await knex<DbRefreshStateRow>('refresh_state').where({
          entity_id: entityId,
        });
        expect(row.result_hash).toBe('');
        expect(Number(row.processing_revision)).toBe(8);
        expect(new Date(row.next_update_at).getTime()).toBeGreaterThan(
          oldDate.getTime(),
        );
      });

      it('gives each new location a random ref that it keeps when moved', async () => {
        const { store, knex } = await createLocationStore();
        const oldTarget =
          'https://github.com/backstage/demo/blob/master/catalog-info.yml';
        const created = await store.createLocation({
          type: 'url',
          target: oldTarget,
        });

        const [row] = await knex<DbLocationsRow>('locations').where(
          'id',
          created.id,
        );
        expect(row.location_entity_ref).toMatch(
          /^location:default\/generated-[0-9a-f]{40}$/,
        );
        expect(created.entityRef).toBe(row.location_entity_ref);

        // The ref stays with the location when it moves, so a new location
        // at the old target must not get the same one
        const moved = await store.updateLocation(created.id, {
          type: 'url',
          target:
            'https://github.com/backstage/demo/blob/main/catalog-info.yml',
        });
        expect(moved.entityRef).toBe(created.entityRef);
        const recreated = await store.createLocation({
          type: 'url',
          target: oldTarget,
        });
        expect(recreated.entityRef).not.toBe(created.entityRef);
      });
    });

    describe('deleteLocation', () => {
      it('throws if the location does not exist', async () => {
        const { store } = await createLocationStore();
        const id = uuid();
        await expect(() => store.deleteLocation(id)).rejects.toThrow(
          new RegExp(`Found no location with ID ${id}`),
        );
      });

      it('calls apply mutation when adding a new location', async () => {
        const { store, connection } = await createLocationStore();

        const location = await store.createLocation({
          target:
            'https://github.com/backstage/demo/blob/master/catalog-info.yml',
          type: 'url',
        });

        await store.deleteLocation(location.id);

        expect(connection.applyMutation).toHaveBeenCalledWith({
          type: 'delta',
          added: [],
          removed: [
            {
              entity: expect.objectContaining({
                spec: {
                  target:
                    'https://github.com/backstage/demo/blob/master/catalog-info.yml',
                  type: 'url',
                },
              }),
              locationKey:
                'url:https://github.com/backstage/demo/blob/master/catalog-info.yml',
            },
          ],
        });
      });
    });

    describe('updateLocation', () => {
      it('throws if the location does not exist', async () => {
        const { store } = await createLocationStore();
        const id = uuid();
        await expect(() =>
          store.updateLocation(id, {
            type: 'url',
            target: 'https://example.com',
          }),
        ).rejects.toThrow(new RegExp(`Found no location with ID ${id}`));
      });

      it('throws ConflictError when updating to a type+target already used by another location', async () => {
        const { store } = await createLocationStore();

        await store.createLocation({
          type: 'url',
          target: 'https://example.com/a',
        });
        const b = await store.createLocation({
          type: 'url',
          target: 'https://example.com/b',
        });

        await expect(() =>
          store.updateLocation(b.id, {
            type: 'url',
            target: 'https://example.com/a',
          }),
        ).rejects.toThrow(/already exists/);
      });

      it('updates type and target and issues a delta mutation with the new entity', async () => {
        const { store, connection } = await createLocationStore();

        const created = await store.createLocation({
          type: 'url',
          target: 'https://example.com/old',
        });

        jest.clearAllMocks();

        const updated = await store.updateLocation(created.id, {
          type: 'url',
          target: 'https://example.com/new',
        });

        expect(updated.id).toBe(created.id);
        expect(updated.type).toBe('url');
        expect(updated.target).toBe('https://example.com/new');
        // entityRef (location_entity_ref) is stable across updates
        expect(updated.entityRef).toBe(created.entityRef);

        expect(connection.applyMutation).toHaveBeenCalledWith({
          type: 'delta',
          removed: [],
          added: [
            {
              entity: expect.objectContaining({
                spec: { type: 'url', target: 'https://example.com/new' },
              }),
              locationKey: 'url:https://example.com/new',
            },
          ],
        });
      });
    });

    describe('getLocationByEntity', () => {
      it('loads correctly', async () => {
        const { store, knex } = await createLocationStore();

        const entityId = uuid();
        const locationId = uuid();

        await knex<DbRefreshStateRow>('refresh_state').insert({
          entity_id: entityId,
          entity_ref: 'k:ns/n',
          source_type: 'provider',
          source_key: 'test',
          unprocessed_entity: '{}',
          errors: '[]',
          next_update_at: new Date(),
          last_discovery_at: new Date(),
        });

        await knex<DbFinalEntitiesRow>('final_entities').insert({
          entity_id: entityId,
          final_entity: '{}',
          hash: 'hash',
          last_updated_at: new Date(),
          entity_ref: 'k:ns/n',
        });

        await knex<DbSearchRow>('search').insert({
          entity_id: entityId,
          key: `metadata.annotations.${ANNOTATION_ORIGIN_LOCATION}`,
          value: `url:https://example.com`,
          original_value: `url:https://example.com`,
        });

        await knex<DbLocationsRow>('locations').insert({
          id: locationId,
          type: 'url',
          target: 'https://example.com',
          location_entity_ref: 'location:default/generated-example',
        });

        await expect(
          store.getLocationByEntity({ kind: 'k', namespace: 'ns', name: 'n' }),
        ).resolves.toEqual({
          id: locationId,
          type: 'url',
          target: 'https://example.com',
          entityRef: 'location:default/generated-example',
        });

        await expect(
          store.getLocationByEntity({ kind: 'k', namespace: 'ns', name: 'n2' }),
        ).rejects.toMatchInlineSnapshot(
          `[NotFoundError: found no entity for ref k:ns/n2]`,
        );
      });
    });

    describe('getLocationByEntity after re-creation', () => {
      it('finds search rows by the final row, not the candidate ID', async () => {
        const { store, knex } = await createLocationStore();
        const locationId = uuid();

        // The entity was deleted and created again: its final row and search
        // rows keep the original ID, while the new candidate has a new one.
        await knex<DbRefreshStateRow>('refresh_state').insert({
          entity_id: 'new-candidate',
          entity_ref: 'k:ns/n',
          source_type: 'provider',
          source_key: 'test',
          unprocessed_entity: '{}',
          errors: '[]',
          next_update_at: new Date(),
          last_discovery_at: new Date(),
        });
        await knex<DbFinalEntitiesRow>('final_entities').insert({
          entity_id: 'original-slot',
          final_entity: '{}',
          hash: 'hash',
          entity_ref: 'k:ns/n',
        });
        await knex<DbSearchRow>('search').insert({
          entity_id: 'original-slot',
          key: `metadata.annotations.${ANNOTATION_ORIGIN_LOCATION}`,
          value: `url:https://example.com`,
          original_value: `url:https://example.com`,
        });
        await knex<DbLocationsRow>('locations').insert({
          id: locationId,
          type: 'url',
          target: 'https://example.com',
          location_entity_ref: `location:default/${generateLocationEntityName()}`,
        });

        await expect(
          store.getLocationByEntity({ kind: 'k', namespace: 'ns', name: 'n' }),
        ).resolves.toEqual(expect.objectContaining({ id: locationId }));

        // A tombstone is not an entity.
        await knex<DbSearchRow>('search').delete();
        await knex<DbFinalEntitiesRow>('final_entities').update({
          final_entity: null,
        });
        await expect(
          store.getLocationByEntity({ kind: 'k', namespace: 'ns', name: 'n' }),
        ).rejects.toMatchInlineSnapshot(
          `[NotFoundError: found no entity for ref k:ns/n]`,
        );
      });
    });

    describe('SCM event handling', () => {
      it('handles location.deleted', async () => {
        const { store, knex, connection } = await createLocationStore();
        expect(subscriber).not.toBeUndefined();

        // Prepare

        const matchTarget =
          'https://github.com/backstage/demo/blob/master/folder/catalog-info.yaml';
        const otherTarget =
          'https://github.com/backstage/other/blob/master/folder/catalog-info.yaml';

        await store.createLocation({
          type: 'url',
          target: matchTarget,
        });
        await store.createLocation({
          type: 'url',
          target: otherTarget,
        });

        await waitFor(async () => {
          await expect(
            knex<DbLocationsRow>('locations')
              .select('id', 'type', 'target', 'location_entity_ref')
              .where('type', 'url')
              .orderBy('target', 'asc'),
          ).resolves.toEqual([
            {
              id: expect.any(String),
              type: 'url',
              target: matchTarget,
              location_entity_ref: expect.any(String),
            },
            {
              id: expect.any(String),
              type: 'url',
              target: otherTarget,
              location_entity_ref: expect.any(String),
            },
          ]);
        });

        await waitFor(async () => {
          expect(connection.applyMutation).toHaveBeenCalledWith({
            type: 'delta',
            added: [
              {
                entity: expect.objectContaining({
                  spec: {
                    target: matchTarget,
                    type: 'url',
                  },
                }),
                locationKey: `url:${matchTarget}`,
              },
            ],
            removed: [],
          });
          expect(connection.applyMutation).toHaveBeenCalledWith({
            type: 'delta',
            added: [
              {
                entity: expect.objectContaining({
                  spec: {
                    target: otherTarget,
                    type: 'url',
                  },
                }),
                locationKey: `url:${otherTarget}`,
              },
            ],
            removed: [],
          });
        });

        // Act

        await subscriber!.onEvents([
          { type: 'location.deleted', url: matchTarget },
        ]);

        // Verify

        await waitFor(async () => {
          await expect(
            knex<DbLocationsRow>('locations')
              .select('id', 'type', 'target', 'location_entity_ref')
              .where('type', 'url')
              .orderBy('target', 'asc'),
          ).resolves.toEqual([
            {
              id: expect.any(String),
              type: 'url',
              target: otherTarget,
              location_entity_ref: expect.any(String),
            },
          ]);

          expect(connection.applyMutation).toHaveBeenLastCalledWith({
            type: 'delta',
            added: [],
            removed: [
              {
                entity: expect.objectContaining({
                  spec: { target: matchTarget, type: 'url' },
                }),
              },
            ],
          });

          expect(mockScmEvents.markEventActionTaken).toHaveBeenCalledWith({
            count: 1,
            action: 'delete',
          });
        });
      });

      it('handles location.moved', async () => {
        const { store, knex, connection } = await createLocationStore();
        expect(subscriber).not.toBeUndefined();

        // Prepare

        const matchTarget =
          'https://github.com/backstage/demo/blob/master/folder/catalog-info.yaml';
        const otherTarget =
          'https://github.com/backstage/other/blob/master/folder/catalog-info.yaml';

        await store.createLocation({
          type: 'url',
          target: matchTarget,
        });
        await store.createLocation({
          type: 'url',
          target: otherTarget,
        });

        await waitFor(async () => {
          await expect(
            knex<DbLocationsRow>('locations')
              .select('id', 'type', 'target', 'location_entity_ref')
              .where('type', 'url')
              .orderBy('target', 'asc'),
          ).resolves.toEqual([
            {
              id: expect.any(String),
              type: 'url',
              target: matchTarget,
              location_entity_ref: expect.any(String),
            },
            {
              id: expect.any(String),
              type: 'url',
              target: otherTarget,
              location_entity_ref: expect.any(String),
            },
          ]);
        });

        await waitFor(async () => {
          expect(connection.applyMutation).toHaveBeenCalledWith({
            type: 'delta',
            added: [
              {
                entity: expect.objectContaining({
                  spec: {
                    target: matchTarget,
                    type: 'url',
                  },
                }),
                locationKey: `url:${matchTarget}`,
              },
            ],
            removed: [],
          });
          expect(connection.applyMutation).toHaveBeenCalledWith({
            type: 'delta',
            added: [
              {
                entity: expect.objectContaining({
                  spec: {
                    target: otherTarget,
                    type: 'url',
                  },
                }),
                locationKey: `url:${otherTarget}`,
              },
            ],
            removed: [],
          });
        });

        // Act

        await subscriber!.onEvents([
          {
            type: 'location.moved',
            fromUrl: matchTarget,
            toUrl:
              'https://github.com/backstage/freben/blob/master/catalog-info.yaml',
          },
        ]);

        // Verify

        await waitFor(async () => {
          await expect(
            knex<DbLocationsRow>('locations')
              .select('id', 'type', 'target', 'location_entity_ref')
              .where('type', 'url')
              .orderBy('target', 'asc'),
          ).resolves.toEqual([
            {
              id: expect.any(String),
              type: 'url',
              target:
                'https://github.com/backstage/freben/blob/master/catalog-info.yaml',
              location_entity_ref: expect.any(String),
            },
            {
              id: expect.any(String),
              type: 'url',
              target: otherTarget,
              location_entity_ref: expect.any(String),
            },
          ]);

          expect(connection.applyMutation).toHaveBeenLastCalledWith({
            type: 'delta',
            added: [
              {
                entity: expect.objectContaining({
                  spec: {
                    target:
                      'https://github.com/backstage/freben/blob/master/catalog-info.yaml',
                    type: 'url',
                  },
                }),
                locationKey: `url:https://github.com/backstage/freben/blob/master/catalog-info.yaml`,
              },
            ],
            removed: [],
          });

          expect(mockScmEvents.markEventActionTaken).toHaveBeenCalledWith({
            count: 1,
            action: 'delete',
          });
          expect(mockScmEvents.markEventActionTaken).toHaveBeenCalledWith({
            count: 1,
            action: 'create',
          });
        });
      });

      it('creates the rest when a moved-to target is registered concurrently', async () => {
        const knex = await databases.init(databaseId);
        await applyDatabaseMigrations(knex);
        const base = 'https://github.com/backstage/demo/blob/master';
        const [fromA, fromB, toA, toB] = ['a', 'b', 'c', 'd'].map(
          folder => `${base}/${folder}/catalog-info.yaml`,
        );

        // Registers toA from elsewhere right before the bulk insert
        let raced = false;
        const racingKnex = new Proxy(knex, {
          apply(target, thisArg, args) {
            const query: Knex.QueryBuilder = Reflect.apply(
              target,
              thisArg,
              args,
            );
            if (args[0] === 'locations') {
              const insert = query.insert.bind(query);
              Object.assign(query, {
                insert: async (rows: DbLocationsRow | DbLocationsRow[]) => {
                  if (Array.isArray(rows) && !raced) {
                    raced = true;
                    await knex<DbLocationsRow>('locations').insert({
                      id: uuid(),
                      type: 'url',
                      target: toA,
                      location_entity_ref: 'location:default/competing',
                    });
                  }
                  return insert(rows);
                },
              });
            }
            return query;
          },
        });
        const connection = { applyMutation: jest.fn(), refresh: jest.fn() };
        const store = new DefaultLocationStore(racingKnex, mockScmEvents, {
          refresh: true,
          unregister: true,
          move: true,
        });
        await store.connect(connection);
        await store.createLocation({ type: 'url', target: fromA });
        await store.createLocation({ type: 'url', target: fromB });
        connection.applyMutation.mockClear();

        await subscriber!.onEvents([
          { type: 'location.moved', fromUrl: fromA, toUrl: toA },
          { type: 'location.moved', fromUrl: fromB, toUrl: toB },
        ]);

        expect(raced).toBe(true);
        const [mutation] = connection.applyMutation.mock.lastCall!;
        await expect(
          knex<DbLocationsRow>('locations')
            .where('type', 'url')
            .orderBy('target', 'asc')
            .select('target', 'location_entity_ref'),
        ).resolves.toEqual([
          { target: toA, location_entity_ref: 'location:default/competing' },
          {
            target: toB,
            location_entity_ref: stringifyEntityRef(mutation.added[0].entity),
          },
        ]);
        expect(connection.applyMutation).toHaveBeenLastCalledWith({
          type: 'delta',
          added: [
            {
              entity: expect.objectContaining({
                spec: { type: 'url', target: toB },
              }),
              locationKey: `url:${toB}`,
            },
          ],
          removed: [],
        });
        expect(mockScmEvents.markEventActionTaken).toHaveBeenCalledWith({
          count: 1,
          action: 'create',
        });
      });

      it('ignores location.moved for untracked locations', async () => {
        const { store, knex, connection } = await createLocationStore();
        expect(subscriber).not.toBeUndefined();

        // Prepare
        const untrackedTarget =
          'https://github.com/backstage/demo/blob/master/untracked/catalog-info.yaml';
        const trackedTarget =
          'https://github.com/backstage/other/blob/master/folder/catalog-info.yaml';

        await store.createLocation({
          type: 'url',
          target: trackedTarget,
        });

        // Act
        await subscriber!.onEvents([
          {
            type: 'location.moved',
            fromUrl: untrackedTarget,
            toUrl:
              'https://github.com/backstage/demo/blob/master/new-location/catalog-info.yaml',
          },
        ]);

        // Verify
        await waitFor(async () => {
          await expect(
            knex<DbLocationsRow>('locations')
              .select('id', 'type', 'target', 'location_entity_ref')
              .where('type', 'url')
              .orderBy('target', 'asc'),
          ).resolves.toEqual([
            {
              id: expect.any(String),
              type: 'url',
              target: trackedTarget,
              location_entity_ref: expect.any(String),
            },
          ]);
        });

        expect(connection.applyMutation).not.toHaveBeenCalledWith(
          expect.objectContaining({
            added: expect.arrayContaining([
              expect.objectContaining({
                locationKey: expect.stringContaining('new-location'),
              }),
            ]),
          }),
        );
      });

      it('handles repository.deleted', async () => {
        const { store, knex, connection } = await createLocationStore();
        expect(subscriber).not.toBeUndefined();

        // Prepare

        const matchPrefix = 'https://github.com/backstage/demo';
        const matchTarget =
          'https://github.com/backstage/demo/blob/master/folder/catalog-info.yaml';
        const otherTarget =
          'https://github.com/backstage/other/blob/master/folder/catalog-info.yaml';

        await store.createLocation({
          type: 'url',
          target: matchTarget,
        });
        await store.createLocation({
          type: 'url',
          target: otherTarget,
        });

        await waitFor(async () => {
          await expect(
            knex<DbLocationsRow>('locations')
              .select('id', 'type', 'target', 'location_entity_ref')
              .where('type', 'url')
              .orderBy('target', 'asc'),
          ).resolves.toEqual([
            {
              id: expect.any(String),
              type: 'url',
              target: matchTarget,
              location_entity_ref: expect.any(String),
            },
            {
              id: expect.any(String),
              type: 'url',
              target: otherTarget,
              location_entity_ref: expect.any(String),
            },
          ]);
        });

        await waitFor(async () => {
          expect(connection.applyMutation).toHaveBeenCalledWith({
            type: 'delta',
            added: [
              {
                entity: expect.objectContaining({
                  spec: {
                    target: matchTarget,
                    type: 'url',
                  },
                }),
                locationKey: `url:${matchTarget}`,
              },
            ],
            removed: [],
          });
          expect(connection.applyMutation).toHaveBeenCalledWith({
            type: 'delta',
            added: [
              {
                entity: expect.objectContaining({
                  spec: {
                    target: otherTarget,
                    type: 'url',
                  },
                }),
                locationKey: `url:${otherTarget}`,
              },
            ],
            removed: [],
          });
        });

        // Act

        await subscriber!.onEvents([
          { type: 'repository.deleted', url: matchPrefix },
        ]);

        // Verify

        await waitFor(async () => {
          await expect(
            knex<DbLocationsRow>('locations')
              .select('id', 'type', 'target', 'location_entity_ref')
              .where('type', 'url')
              .orderBy('target', 'asc'),
          ).resolves.toEqual([
            {
              id: expect.any(String),
              type: 'url',
              target: otherTarget,
              location_entity_ref: expect.any(String),
            },
          ]);

          expect(connection.applyMutation).toHaveBeenLastCalledWith({
            type: 'delta',
            added: [],
            removed: [
              {
                entity: expect.objectContaining({
                  spec: { target: matchTarget, type: 'url' },
                }),
              },
            ],
          });

          expect(mockScmEvents.markEventActionTaken).toHaveBeenCalledWith({
            count: 1,
            action: 'delete',
          });
        });
      });

      it('handles repository.moved', async () => {
        const { store, knex, connection } = await createLocationStore();
        expect(subscriber).not.toBeUndefined();

        // Prepare

        const matchTarget =
          'https://github.com/backstage/demo/blob/master/folder/catalog-info.yaml';
        const otherTarget =
          'https://github.com/backstage/other/blob/master/folder/catalog-info.yaml';

        await store.createLocation({
          type: 'url',
          target: matchTarget,
        });
        await store.createLocation({
          type: 'url',
          target: otherTarget,
        });

        await waitFor(async () => {
          await expect(
            knex<DbLocationsRow>('locations')
              .select('id', 'type', 'target', 'location_entity_ref')
              .where('type', 'url')
              .orderBy('target', 'asc'),
          ).resolves.toEqual([
            {
              id: expect.any(String),
              type: 'url',
              target: matchTarget,
              location_entity_ref: expect.any(String),
            },
            {
              id: expect.any(String),
              type: 'url',
              target: otherTarget,
              location_entity_ref: expect.any(String),
            },
          ]);
        });

        await waitFor(async () => {
          expect(connection.applyMutation).toHaveBeenCalledWith({
            type: 'delta',
            added: [
              {
                entity: expect.objectContaining({
                  spec: {
                    target: matchTarget,
                    type: 'url',
                  },
                }),
                locationKey: `url:${matchTarget}`,
              },
            ],
            removed: [],
          });
          expect(connection.applyMutation).toHaveBeenCalledWith({
            type: 'delta',
            added: [
              {
                entity: expect.objectContaining({
                  spec: {
                    target: otherTarget,
                    type: 'url',
                  },
                }),
                locationKey: `url:${otherTarget}`,
              },
            ],
            removed: [],
          });
        });

        // Act

        await subscriber!.onEvents([
          {
            type: 'repository.moved',
            fromUrl: 'https://github.com/backstage/demo',
            toUrl: 'https://github.com/freben/demo-renamed',
          },
        ]);

        // Verify

        await waitFor(async () => {
          await expect(
            knex<DbLocationsRow>('locations')
              .select('id', 'type', 'target', 'location_entity_ref')
              .where('type', 'url')
              .orderBy('target', 'asc'),
          ).resolves.toEqual([
            {
              id: expect.any(String),
              type: 'url',
              target: otherTarget,
              location_entity_ref: expect.any(String),
            },
            {
              id: expect.any(String),
              type: 'url',
              target:
                'https://github.com/freben/demo-renamed/blob/master/folder/catalog-info.yaml',
              location_entity_ref: expect.any(String),
            },
          ]);

          expect(connection.applyMutation).toHaveBeenLastCalledWith({
            type: 'delta',
            added: [
              {
                entity: expect.objectContaining({
                  spec: {
                    target:
                      'https://github.com/freben/demo-renamed/blob/master/folder/catalog-info.yaml',
                    type: 'url',
                  },
                }),
                locationKey: `url:https://github.com/freben/demo-renamed/blob/master/folder/catalog-info.yaml`,
              },
            ],
            removed: [],
          });

          expect(mockScmEvents.markEventActionTaken).toHaveBeenCalledWith({
            count: 1,
            action: 'move',
          });
        });
      });
    });

    describe('queryLocations', () => {
      const l1 = {
        id: '00000000-0000-0000-0000-000000000001',
        type: 'url',
        target:
          'https://github.com/backstage/backstage/blob/master/packages/catalog-model/catalog-info.yaml',
        entityRef:
          'location:default/generated-0ecbc46527aae891650cc1ad4eb17e15391fa96a',
      };
      const l2 = {
        id: '00000000-0000-0000-0000-000000000002',
        type: 'url',
        target:
          'https://github.com/backstage/backstage/blob/master/plugins/catalog/catalog-info.yaml',
        entityRef:
          'location:default/generated-888dd2d9775aaf5b722ebdece23c21e2541e90ce',
      };
      const l3 = {
        id: '00000000-0000-0000-0000-000000000003',
        type: 'url',
        target:
          'https://github.com/backstage/backstage/blob/master/plugins/scaffolder/catalog-info.yaml',
        entityRef:
          'location:default/generated-d4255ab29a8321cb6eae30cee45969a272e1206e',
      };
      const l4 = {
        id: '00000000-0000-0000-0000-000000000004',
        type: 'file',
        target: '/tmp/catalog-info.yaml',
        entityRef:
          'location:default/generated-d14ac9f97f7d042d45b2130dcf3d087e000f07f2',
      };

      it('queries locations correctly', async () => {
        const { store, knex } = await createLocationStore();

        // Insert locations in a random order to test the sorting
        const locations = [l1, l2, l3, l4];
        locations.sort(() => Math.random() - 0.5);
        await knex<DbLocationsRow>('locations').delete();
        for (const location of locations) {
          await knex<DbLocationsRow>('locations').insert({
            id: location.id,
            type: location.type,
            target: location.target,
            location_entity_ref: location.entityRef,
          });
        }

        await expect(
          store.queryLocations({
            limit: 10,
          }),
        ).resolves.toEqual({
          items: [l1, l2, l3, l4],
          totalItems: 4,
        });

        await expect(
          store.queryLocations({
            limit: 10,
            query: { type: 'url' },
          }),
        ).resolves.toEqual({
          items: [l1, l2, l3],
          totalItems: 3,
        });

        await expect(
          store.queryLocations({
            limit: 10,
            query: {
              type: 'url',
              target:
                'https://github.com/backstage/backstage/blob/master/plugins/catalog/catalog-info.yaml',
            },
          }),
        ).resolves.toEqual({
          items: [l2],
          totalItems: 1,
        });

        await expect(
          store.queryLocations({
            limit: 10,
            query: { Type: 'urL' },
          }),
        ).resolves.toEqual({
          items: [l1, l2, l3],
          totalItems: 3,
        });

        await expect(
          store.queryLocations({
            limit: 2,
            query: { type: 'url' },
          }),
        ).resolves.toEqual({
          items: [l1, l2],
          totalItems: 3,
        });

        await expect(
          store.queryLocations({
            limit: 10,
            query: { type: 'file' },
          }),
        ).resolves.toEqual({
          items: [l4],
          totalItems: 1,
        });

        await expect(
          store.queryLocations({
            limit: 10,
            query: {
              $all: [
                { type: 'url' },
                {
                  target: {
                    $hasPrefix:
                      'https://github.com/backstage/backstage/blob/master/pa',
                  },
                },
              ],
            },
          }),
        ).resolves.toEqual({
          items: [l1],
          totalItems: 1,
        });

        await expect(
          store.queryLocations({
            limit: 10,
            query: {
              $all: [
                { type: 'file' },
                {
                  target: {
                    $hasPrefix:
                      'https://github.com/backstage/backstage/blob/master/pa',
                  },
                },
              ],
            },
          }),
        ).resolves.toEqual({
          items: [],
          totalItems: 0,
        });

        await expect(
          store.queryLocations({
            limit: 10,
            query: {
              $any: [
                { type: 'file' },
                {
                  target: {
                    $hasPrefix:
                      'https://github.com/backstage/backstage/blob/master/pa',
                  },
                },
              ],
            },
          }),
        ).resolves.toEqual({
          items: [l1, l4],
          totalItems: 2,
        });

        await expect(
          store.queryLocations({
            limit: 10,
            query: {
              $not: { type: 'FILE' },
            },
          }),
        ).resolves.toEqual({
          items: [l1, l2, l3],
          totalItems: 3,
        });

        // Multiple fields in a single query object should be ANDed together
        await expect(
          store.queryLocations({
            limit: 10,
            query: {
              type: 'url',
              target: {
                $hasPrefix:
                  'https://github.com/backstage/backstage/blob/master/plugins/catalog',
              },
            },
          }),
        ).resolves.toEqual({
          items: [l2],
          totalItems: 1,
        });

        await expect(
          store.queryLocations({
            limit: 1,
            query: {
              $not: { type: 'FILE' },
            },
          }),
        ).resolves.toEqual({
          items: [l1],
          totalItems: 3,
        });

        await expect(
          store.queryLocations({
            limit: 10,
            query: {
              $not: { id: '00000000-0000-0000-0000-000000000004' },
            },
          }),
        ).resolves.toEqual({
          items: [l1, l2, l3],
          totalItems: 3,
        });

        await expect(
          store.queryLocations({
            limit: 10,
            query: {
              id: { $exists: false },
            },
          }),
        ).resolves.toEqual({
          items: [],
          totalItems: 0,
        });

        await expect(
          store.queryLocations({
            limit: 10,
            query: {
              $not: { id: { $exists: false } },
            },
          }),
        ).resolves.toEqual({
          items: [l1, l2, l3, l4],
          totalItems: 4,
        });

        await expect(
          store.queryLocations({ limit: 10, query: { $all: [] } }),
        ).resolves.toEqual({
          items: [],
          totalItems: 0,
        });

        await expect(
          store.queryLocations({ limit: 10, query: { $any: [] } }),
        ).resolves.toEqual({
          items: [],
          totalItems: 0,
        });

        await expect(
          store.queryLocations({ limit: 10, query: { type: { $in: [] } } }),
        ).resolves.toEqual({
          items: [],
          totalItems: 0,
        });
      });
    });
  },
);
