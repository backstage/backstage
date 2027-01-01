/*
 * Copyright 2024 The Backstage Authors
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
import { DefaultProcessingDatabase } from '../../database/DefaultProcessingDatabase';
import { applyDatabaseMigrations } from '../../database/migrations';
import { describePerformanceTest, performanceTraceEnabled } from './lib/env';
import { metricsServiceMock } from '@backstage/backend-test-utils/alpha';

// #region Helpers

jest.setTimeout(600_000);

const seededRevision = '42';

const databases = TestDatabases.create({
  ids: [/* 'MYSQL_8', */ 'POSTGRES_18', /* 'POSTGRES_14',*/ 'SQLITE_3'],
  disableDocker: false,
});

const traceLog: typeof console.log = performanceTraceEnabled
  ? console.log
  : () => {};

async function setupDatabase(knex: Knex): Promise<void> {
  await applyDatabaseMigrations(knex);

  traceLog(`Creating test dataset`);

  const now = knex.fn.now();
  const largeEntity = `"${'x'.repeat(3 * 1024)}"`;

  for (let i = 0; i < 100; ++i) {
    await knex.batchInsert(
      'refresh_state',
      new Array(100).fill(null).map((_, j) => ({
        entity_id: `id-${i}-${j}`,
        entity_ref: `entity-${i}-${j}`,
        source_type: 'provider',
        source_key: 'test',
        unprocessed_entity: largeEntity,
        processed_entity: largeEntity,
        errors: '{}',
        processing_revision: seededRevision,
        next_update_at: now,
        last_discovery_at: now,
      })),
    );
  }
}

// #endregion
// #region Tests

describePerformanceTest('getProcessableEntities', () => {
  let knex: Knex;

  describe.each(databases.eachSupportedId())('%p', databaseId => {
    beforeAll(async () => {
      knex = await databases.init(databaseId);
      await setupDatabase(knex);
    });

    afterAll(async () => {
      await knex.destroy();
    });

    it.each([2, 5, 10])(
      'claims entities as fast as possible, batch size %p',
      async processBatchSize => {
        const sut = new DefaultProcessingDatabase({
          database: knex,
          logger: mockServices.logger.mock(),
          events: mockServices.events.mock(),
          refreshInterval: () => 0,
          metrics: metricsServiceMock.mock(),
        });

        const start = Date.now();
        let total = 0;
        let result;
        do {
          result = await sut.transaction(tx =>
            sut.getProcessableEntities(tx, { processBatchSize }),
          );
          total += result.items.length;
        } while (total < 10000);

        const perSecond = Math.round(total / ((Date.now() - start) / 1000));
        traceLog(
          `${databaseId} claimed ${perSecond} entities per second at a batch size of ${processBatchSize}`,
        );

        // Check the final claim outside the timed loop.
        const item = result.items[0];
        const row = await knex('refresh_state')
          .where('entity_id', item.id)
          .first('processing_revision');
        expect(item.processingRevision).toBe(seededRevision);
        expect(String(row.processing_revision)).toBe(seededRevision);
      },
    );
  });
});

// #endregion
