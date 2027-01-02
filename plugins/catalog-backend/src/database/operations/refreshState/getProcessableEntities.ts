/*
 * Copyright 2027 The Backstage Authors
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

import { Entity } from '@backstage/catalog-model';
import { Knex } from 'knex';
import { timestampToDateTime } from '../../conversion';
import { DbRefreshStateRow } from '../../tables';
import { GetProcessableEntitiesResult, RefreshStateItem } from '../../types';
import { whereInArray } from '../../util';

/**
 * Claim a batch of due candidates, oldest first, and advance their schedules
 * in the same transaction. The returned items include the original due time
 * and the input revision to check when storing processing results.
 *
 * The next due time lets another worker pick up work after a crash. It is
 * not a write deadline: a slow worker can still finish if the input revision
 * and location key have not changed.
 */
export async function getProcessableEntities(options: {
  knex: Knex | Knex.Transaction;
  processBatchSize: number;
  intervalSeconds: number;
}): Promise<GetProcessableEntitiesResult> {
  const { knex, processBatchSize, intervalSeconds } = options;
  const useLocking = ['mysql', 'mysql2', 'pg'].includes(
    knex.client.config.client,
  );

  const sqlite = knex.client.config.client.includes('sqlite3');
  const mysql = knex.client.config.client.includes('mysql');
  const nextUpdateAt = (tx: Knex) => {
    if (sqlite) {
      return tx.raw(`datetime('now', ?)`, [`${intervalSeconds} seconds`]);
    } else if (mysql) {
      return tx.raw(`now() + interval ${intervalSeconds} second`);
    }
    return tx.raw(`now() + interval '${intervalSeconds} seconds'`);
  };

  // Periodic claims must not invalidate slower runs over the same input.
  // Read the revision as text to preserve BIGINT precision across drivers.
  const run = async (tx: Knex | Knex.Transaction) => {
    const items: (DbRefreshStateRow & { claimed_revision: string })[] =
      await tx('refresh_state')
        .select([
          'entity_id',
          'entity_ref',
          'unprocessed_entity',
          'result_hash',
          'cache',
          'errors',
          'location_key',
          'next_update_at',
          tx.raw(
            `cast(processing_revision as ${
              mysql ? 'char' : 'text'
            }) as claimed_revision`,
          ),
        ])
        .where('next_update_at', '<=', tx.fn.now())
        .limit(processBatchSize)
        .orderBy('next_update_at', 'asc')
        .modify(qb => {
          if (useLocking) {
            qb.forUpdate().skipLocked();
          }
        });

    if (items.length > 0) {
      await tx('refresh_state')
        .where(
          whereInArray(
            'entity_id',
            items.map(i => i.entity_id),
          ),
        )
        .update({ next_update_at: nextUpdateAt(tx) });
    }

    return items;
  };

  const items = knex.isTransaction
    ? await run(knex)
    : await knex.transaction(run);

  return {
    items: items.map(
      i =>
        ({
          id: i.entity_id,
          processingRevision: i.claimed_revision,
          entityRef: i.entity_ref,
          unprocessedEntity: JSON.parse(i.unprocessed_entity) as Entity,
          resultHash: i.result_hash || '',
          nextUpdateAt: timestampToDateTime(i.next_update_at),
          state: i.cache ? JSON.parse(i.cache) : undefined,
          errors: i.errors,
          locationKey: i.location_key,
        } satisfies RefreshStateItem),
    ),
  };
}
