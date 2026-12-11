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

import { TestDatabases, mockServices } from '@backstage/backend-test-utils';
import { Entity } from '@backstage/catalog-model';
import { applyDatabaseMigrations } from '../database/migrations';
import { markForStitching } from '../database/operations/stitcher/markForStitching';
import {
  DbFinalEntitiesRow,
  DbRefreshStateReferencesRow,
  DbRefreshStateRow,
  DbRelationsRow,
  DbSearchRow,
} from '../database/tables';
import { DefaultStitcher } from './DefaultStitcher';
import { metricsServiceMock } from '@backstage/backend-test-utils/alpha';

jest.setTimeout(60_000);

const databases = TestDatabases.create();

describe.each(databases.eachSupportedId())('Stitcher, %p', databaseId => {
  const logger = mockServices.logger.mock();

  if (databaseId.startsWith('POSTGRES')) {
    it('promptly follows up a request made during a claimed stitch', async () => {
      const db = await databases.init(databaseId);
      await applyDatabaseMigrations(db);
      const entityRef = 'k:ns/not-yet-ingested';
      await markForStitching({ knex: db, entityRefs: [entityRef] });
      const initial = await db('stitch_queue').first();
      const stitcher = new DefaultStitcher({
        knex: db,
        logger,
        metrics: metricsServiceMock.mock(),
        strategy: {
          pollingInterval: { milliseconds: 50 },
          stitchTimeout: { minutes: 1 },
        },
      });
      const blocker = await db.transaction();
      let released = false;
      try {
        // Block the processed-entity read, but leave queue pickup and enqueue
        // available. This creates a real, deterministic in-flight request.
        await blocker.raw('lock table refresh_state in access exclusive mode');
        await stitcher.start();
        await waitForCondition(async () => {
          const row = await db('stitch_queue').first();
          return row.stitch_ticket !== initial.stitch_ticket;
        }, 5_000);
        const claimed = await db('stitch_queue').first();
        await markForStitching({ knex: db, entityRefs: [entityRef] });
        const requested = await db('stitch_queue').first();
        expect(requested.stitch_ticket).not.toBe(claimed.stitch_ticket);
        expect(requested.next_stitch_at).toEqual(claimed.next_stitch_at);
        await blocker.commit();
        released = true;
        await waitForCondition(
          async () => (await db('stitch_queue')).length === 0,
          5_000,
        );
        await expect(db('final_entities')).resolves.toEqual([]);
      } finally {
        if (!released) {
          await blocker.rollback();
        }
        await stitcher.stop();
      }
    });
  }

  it('runs the happy path', async () => {
    const db = await databases.init(databaseId);
    await applyDatabaseMigrations(db);

    const stitcher = new DefaultStitcher({
      knex: db,
      logger,
      strategy: {
        pollingInterval: { milliseconds: 50 },
        stitchTimeout: { seconds: 10 },
      },
      metrics: metricsServiceMock.mock(),
    });

    await db<DbRefreshStateRow>('refresh_state').insert([
      {
        entity_id: 'my-id',
        entity_ref: 'k:ns/n',
        unprocessed_entity: JSON.stringify({}),
        processed_entity: JSON.stringify({
          apiVersion: 'a',
          kind: 'k',
          metadata: {
            name: 'n',
            namespace: 'ns',
          },
          spec: {
            k: 'v',
          },
        }),
        errors: '[]',
        next_update_at: db.fn.now(),
        last_discovery_at: db.fn.now(),
      },
    ]);
    await db<DbRefreshStateReferencesRow>('refresh_state_references').insert([
      { source_key: 'a', target_entity_ref: 'k:ns/n' },
    ]);
    await db<DbRelationsRow>('relations').insert([
      {
        originating_entity_id: 'my-id',
        source_entity_ref: 'k:ns/n',
        type: 'looksAt',
        target_entity_ref: 'k:ns/other',
      },
      // handles and ignores duplicates
      {
        originating_entity_id: 'my-id',
        source_entity_ref: 'k:ns/n',
        type: 'looksAt',
        target_entity_ref: 'k:ns/other',
      },
    ]);

    await markForStitching({ knex: db, entityRefs: ['k:ns/n'] });
    await stitcher.start();

    // Wait for stitching to complete
    await waitForCondition(async () => {
      const entities = await db<DbFinalEntitiesRow>('final_entities');
      const searchRows = await db<DbSearchRow>('search');
      return (
        entities.length === 1 &&
        entities[0].final_entity !== null &&
        searchRows.length > 0
      );
    });

    await stitcher.stop();

    let entities = await db<DbFinalEntitiesRow>('final_entities');

    expect(entities.length).toBe(1);
    let entity: Entity = JSON.parse(entities[0].final_entity!);
    expect(entity).toEqual({
      relations: [
        {
          type: 'looksAt',
          targetRef: 'k:ns/other',
        },
      ],
      apiVersion: 'a',
      kind: 'k',
      metadata: {
        name: 'n',
        namespace: 'ns',
        etag: expect.any(String),
        uid: 'my-id',
      },
      spec: {
        k: 'v',
      },
    });

    expect(entity.metadata.etag).toEqual(entities[0].hash);
    const last_updated_at = entities[0].last_updated_at;
    expect(last_updated_at).not.toBeNull();
    const firstHash = entities[0].hash;

    const search = await db<DbSearchRow>('search');
    expect(search).toEqual(
      expect.arrayContaining([
        {
          entity_id: 'my-id',
          key: 'relations.looksat',
          original_value: 'k:ns/other',
          value: 'k:ns/other',
        },
        {
          entity_id: 'my-id',
          key: 'apiversion',
          original_value: 'a',
          value: 'a',
        },
        {
          entity_id: 'my-id',
          key: 'kind',
          original_value: 'k',
          value: 'k',
        },
        {
          entity_id: 'my-id',
          key: 'metadata.name',
          original_value: 'n',
          value: 'n',
        },
        {
          entity_id: 'my-id',
          key: 'metadata.namespace',
          original_value: 'ns',
          value: 'ns',
        },
        {
          entity_id: 'my-id',
          key: 'metadata.uid',
          original_value: 'my-id',
          value: 'my-id',
        },
        {
          entity_id: 'my-id',
          key: 'spec.k',
          original_value: 'v',
          value: 'v',
        },
      ]),
    );

    // Re-stitch without any changes
    await markForStitching({ knex: db, entityRefs: ['k:ns/n'] });
    await stitcher.start();

    await waitForCondition(async () => {
      const queue = await db('stitch_queue').select('*');
      return queue.length === 0;
    });

    await stitcher.stop();

    entities = await db<DbFinalEntitiesRow>('final_entities');
    expect(entities.length).toBe(1);
    entity = JSON.parse(entities[0].final_entity!);
    expect(entities[0].hash).toEqual(firstHash);
    expect(entity.metadata.etag).toEqual(firstHash);

    // Now add one more relation and re-stitch
    await db<DbRelationsRow>('relations').insert([
      {
        originating_entity_id: 'my-id',
        source_entity_ref: 'k:ns/n',
        type: 'looksAt',
        target_entity_ref: 'k:ns/third',
      },
    ]);

    await markForStitching({ knex: db, entityRefs: ['k:ns/n'] });
    await stitcher.start();

    await waitForCondition(async () => {
      const e = await db<DbFinalEntitiesRow>('final_entities');
      if (e.length !== 1 || e[0].hash === firstHash) {
        return false;
      }
      const s = await db<DbSearchRow>('search').where(
        'original_value',
        'k:ns/third',
      );
      return s.length > 0;
    });

    await stitcher.stop();

    entities = await db<DbFinalEntitiesRow>('final_entities');

    expect(entities.length).toBe(1);
    entity = JSON.parse(entities[0].final_entity!);
    expect(entity).toEqual({
      relations: expect.arrayContaining([
        {
          type: 'looksAt',
          targetRef: 'k:ns/other',
        },
        {
          type: 'looksAt',
          targetRef: 'k:ns/third',
        },
      ]),
      apiVersion: 'a',
      kind: 'k',
      metadata: {
        name: 'n',
        namespace: 'ns',
        etag: expect.any(String),
        uid: 'my-id',
      },
      spec: {
        k: 'v',
      },
    });

    expect(entities[0].hash).not.toEqual(firstHash);
    expect(entities[0].hash).toEqual(entity.metadata.etag);

    expect(await db<DbSearchRow>('search')).toEqual(
      expect.arrayContaining([
        {
          entity_id: 'my-id',
          key: 'relations.looksat',
          original_value: 'k:ns/other',
          value: 'k:ns/other',
        },
        {
          entity_id: 'my-id',
          key: 'relations.looksat',
          original_value: 'k:ns/third',
          value: 'k:ns/third',
        },
        {
          entity_id: 'my-id',
          key: 'apiversion',
          original_value: 'a',
          value: 'a',
        },
        {
          entity_id: 'my-id',
          key: 'kind',
          original_value: 'k',
          value: 'k',
        },
        {
          entity_id: 'my-id',
          key: 'metadata.name',
          original_value: 'n',
          value: 'n',
        },
        {
          entity_id: 'my-id',
          key: 'metadata.namespace',
          original_value: 'ns',
          value: 'ns',
        },
        {
          entity_id: 'my-id',
          key: 'metadata.uid',
          original_value: 'my-id',
          value: 'my-id',
        },
        {
          entity_id: 'my-id',
          key: 'spec.k',
          original_value: 'v',
          value: 'v',
        },
      ]),
    );
  });
});

describe('Stitcher metrics', () => {
  it('creates stitching histograms with explicit second-scale bucket boundaries', () => {
    const metrics = metricsServiceMock.mock();
    void new DefaultStitcher({
      knex: {} as any,
      logger: mockServices.logger.mock(),
      strategy: {
        pollingInterval: { milliseconds: 50 },
        stitchTimeout: { seconds: 10 },
      },
      metrics,
    });

    expect(metrics.createHistogram).toHaveBeenCalledWith(
      'catalog.stitching.duration',
      expect.objectContaining({
        advice: expect.objectContaining({
          explicitBucketBoundaries: [
            0, 0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 25, 50, 75, 100, 250,
            500, 750, 1000, 2500, 5000, 7500, 10000,
          ],
        }),
      }),
    );
    expect(metrics.createHistogram).toHaveBeenCalledWith(
      'catalog.stitching.queue.delay',
      expect.objectContaining({
        advice: expect.objectContaining({
          explicitBucketBoundaries: [
            0, 0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 25, 50, 75, 100, 250,
            500, 750, 1000, 2500, 5000, 7500, 10000,
          ],
        }),
      }),
    );
  });
});

async function waitForCondition(
  condition: () => Promise<boolean>,
  timeoutMs = 10_000,
  intervalMs = 50,
) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await condition()) {
      return;
    }
    await new Promise(resolve => setTimeout(resolve, intervalMs));
  }
  throw new Error('Timed out waiting for condition');
}
