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

import {
  mockCredentials,
  mockServices,
  TestDatabases,
} from '@backstage/backend-test-utils';
import { Entity, stringifyEntityRef } from '@backstage/catalog-model';
import { createHash } from 'node:crypto';
import { Knex } from 'knex';
import { randomUUID as uuid } from 'node:crypto';
import { DefaultCatalogDatabase } from '../database/DefaultCatalogDatabase';
import { DefaultProcessingDatabase } from '../database/DefaultProcessingDatabase';
import { applyDatabaseMigrations } from '../database/migrations';
import { DbRefreshStateRow } from '../database/tables';
import { ProcessingDatabase } from '../database/types';
import { DefaultCatalogProcessingEngine } from '../processing/DefaultCatalogProcessingEngine';
import { EntityProcessingRequest } from '../processing/types';
import { DefaultRefreshService } from './DefaultRefreshService';
import { retryOnDeadlock } from '../database/util';
import { ConfigReader } from '@backstage/config';
import { LoggerService } from '@backstage/backend-plugin-api';
import { metricsServiceMock } from '@backstage/backend-test-utils/alpha';

jest.setTimeout(60_000);

const databases = TestDatabases.create();

describe.each(databases.eachSupportedId())(
  'DefaultRefreshService, %p',
  databaseId => {
    const defaultLogger = mockServices.logger.mock();

    async function createDatabase(logger: LoggerService = defaultLogger) {
      const knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
      return {
        knex,
        processingDb: new DefaultProcessingDatabase({
          database: knex,
          logger,
          refreshInterval: () => 100,
          metrics: metricsServiceMock.mock(),
        }),
        catalogDb: new DefaultCatalogDatabase({
          database: knex,
          logger,
        }),
      };
    }

    const createPopulatedEngine = async (options: {
      db: ProcessingDatabase;
      knex: Knex;
      entities: Entity[];
      references: { [source: string]: string[] };
      entityProcessor?: (entity: Entity) => void;
    }) => {
      const { db, knex, entities, references, entityProcessor } = options;

      const entityMap = new Map(
        entities.map(entity => [stringifyEntityRef(entity), entity]),
      );

      const parents = new Map<string, { id: string; chain: string[] }>();
      for (const [ref, entity] of entityMap) {
        const id = uuid();
        const parent = parents.get(ref);
        const chain = parent?.chain ?? [];
        await knex<DbRefreshStateRow>('refresh_state').insert({
          entity_id: id,
          entity_ref: ref,
          source_type: parent ? 'entity' : 'provider',
          source_key: parent?.id ?? 'ConfigLocationProvider',
          ancestor_chain: JSON.stringify(chain),
          unprocessed_entity: JSON.stringify(entity),
          errors: '[]',
          next_update_at: '2031-01-01 23:00:00',
          last_discovery_at: '2021-04-01 13:37:00',
        });
        for (const child of references[ref] ?? []) {
          parents.set(child, { id, chain: [ref, ...chain] });
        }
      }

      const engine = new DefaultCatalogProcessingEngine({
        config: new ConfigReader({}),
        logger: defaultLogger,
        processingDatabase: db,
        knex: knex,
        scheduler: mockServices.scheduler(),
        orchestrator: {
          async process(request: EntityProcessingRequest) {
            const entityRef = stringifyEntityRef(request.entity);
            const entity = entityMap.get(entityRef);
            if (!entity) {
              throw new Error(`Unexpected entity: ${entityRef}`);
            }
            const deferredEntities =
              references[entityRef]?.map(ref => {
                const e = entityMap.get(ref);
                if (!e) {
                  throw new Error(`Target entity not found: ${ref}`);
                }
                return { entity: e, locationKey: ref };
              }) || [];

            entityProcessor?.(entity);

            return {
              ok: true,
              completedEntity: {
                ...entity,
                metadata: {
                  ...entity.metadata,
                  annotations: {
                    ...entity.metadata.annotations,
                    'refresh-completed': 'true',
                  },
                },
              },
              relations: [],
              errors: [],
              deferredEntities,
              state: {},
              refreshKeys: [],
            };
          },
        },
        createHash: () => createHash('sha1'),
        pollingIntervalMs: 50,
        events: mockServices.events.mock(),
        metrics: metricsServiceMock.mock(),
      });

      return engine;
    };

    const waitForRefresh = async (knex: Knex, entityRef: string) => {
      for (;;) {
        const results = await knex<DbRefreshStateRow>('refresh_state')
          .where('entity_ref', entityRef)
          .select();
        expect(results).toHaveLength(1);
        const [result] = results;

        const entity = result.processed_entity
          ? (JSON.parse(result.processed_entity) as Entity)
          : undefined;
        if (entity?.metadata?.annotations?.['refresh-completed']) {
          // Reset the annotation so that we can run another verification.
          // This update can race with the processing engine writing to the
          // same row, causing a deadlock on MySQL.
          delete entity.metadata.annotations['refresh-completed'];
          await retryOnDeadlock(
            () =>
              knex<DbRefreshStateRow>('refresh_state')
                .update({
                  processed_entity: JSON.stringify(entity),
                })
                .where('entity_id', result.entity_id),
            knex,
          );
          return true;
        }
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    };

    it('refreshes all candidates and only their exact active ancestors once', async () => {
      const { knex, catalogDb } = await createDatabase();
      const service = new DefaultRefreshService({ database: catalogDb });
      const ref = 'component:default/shared';
      const location = 'location:default/shared';
      const rows = [
        ['a', location, 'provider', 'one'],
        ['b', location, 'provider', 'two'],
        ['c', location, 'provider', 'three'],
        ['d', 'component:default/parent', 'entity', 'a'],
        ['e', ref, 'entity', 'd'],
        ['f', ref, 'entity', 'b'],
        ['g', ref, 'entity', 'c'],
        ['h', ref, 'provider', 'c'],
      ];
      await knex('refresh_state').insert(
        rows.map(([id, entityRef, type, key]) => ({
          entity_id: id,
          entity_ref: entityRef,
          source_type: type,
          source_key: key,
          orphan: id === 'g',
          unprocessed_entity: '{}',
          errors: '[]',
          next_update_at: '2031-01-01 23:00:00',
          last_discovery_at: '2021-04-01 13:37:00',
        })),
      );

      await service.refresh({
        entityRef: ref.toUpperCase(),
        credentials: mockCredentials.none(),
      });
      const revisions = await knex('refresh_state')
        .orderBy('entity_id')
        .pluck('processing_revision');
      expect(revisions.map(Number)).toEqual([1, 1, 0, 1, 1, 1, 1, 1]);
    });

    it('should refresh the parent location', async () => {
      const { knex, processingDb, catalogDb } = await createDatabase();
      const refreshService = new DefaultRefreshService({ database: catalogDb });
      const engine = await createPopulatedEngine({
        db: processingDb,
        knex,
        entities: [
          {
            kind: 'Location',
            apiVersion: '1.0.0',
            metadata: {
              name: 'myloc',
            },
          },
          {
            kind: 'Component',
            apiVersion: '1.0.0',
            metadata: {
              name: 'mycomp',
            },
          },
        ],
        references: {
          'location:default/myloc': ['component:default/mycomp'],
        },
      });

      await engine.start();

      await refreshService.refresh({
        entityRef: 'component:default/mycomp',
        credentials: mockCredentials.none(),
      });

      await expect(
        waitForRefresh(knex, 'location:default/myloc'),
      ).resolves.toBe(true);

      await engine.stop();
    });

    it('should refresh the location further up the tree', async () => {
      const { knex, processingDb, catalogDb } = await createDatabase();
      const refreshService = new DefaultRefreshService({ database: catalogDb });
      const engine = await createPopulatedEngine({
        db: processingDb,
        knex,
        entities: [
          {
            kind: 'Location',
            apiVersion: '1.0.0',
            metadata: {
              name: 'myloc',
            },
          },
          {
            kind: 'Component',
            apiVersion: '1.0.0',
            metadata: {
              name: 'mycomp',
            },
          },
          {
            kind: 'Api',
            apiVersion: '1.0.0',
            metadata: {
              name: 'myapi',
            },
          },
        ],
        references: {
          'location:default/myloc': ['component:default/mycomp'],
          'component:default/mycomp': ['api:default/myapi'],
        },
      });

      await engine.start();

      await refreshService.refresh({
        entityRef: 'api:default/myapi',
        credentials: mockCredentials.none(),
      });

      await expect(waitForRefresh(knex, 'api:default/myapi')).resolves.toBe(
        true,
      );

      await engine.stop();
    });

    it('should refresh even when parent has no changes', async () => {
      let secondRound = false;
      const { knex, processingDb, catalogDb } = await createDatabase();
      const refreshService = new DefaultRefreshService({ database: catalogDb });
      const engine = await createPopulatedEngine({
        db: processingDb,
        knex,
        entities: [
          {
            kind: 'Location',
            apiVersion: '1.0.0',
            metadata: {
              name: 'myloc',
            },
          },
          {
            kind: 'Component',
            apiVersion: '1.0.0',
            metadata: {
              name: 'mycomp',
            },
          },
        ],
        references: {
          'location:default/myloc': ['component:default/mycomp'],
        },
        entityProcessor: entity => {
          if (entity.metadata.name === 'mycomp' && secondRound) {
            entity.apiVersion = '2.0.0';
          }
        },
      });

      await engine.start();

      await refreshService.refresh({
        entityRef: 'component:default/mycomp',
        credentials: mockCredentials.none(),
      });

      await expect(
        waitForRefresh(knex, 'component:default/mycomp'),
      ).resolves.toBe(true);

      secondRound = true;

      await refreshService.refresh({
        entityRef: 'component:default/mycomp',
        credentials: mockCredentials.none(),
      });

      await expect(
        waitForRefresh(knex, 'component:default/mycomp'),
      ).resolves.toBe(true);

      await engine.stop();
    });
  },
);
