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

import { Knex } from 'knex';
import splitToChunks from 'lodash/chunk';
import { randomUUID as uuid } from 'node:crypto';
import { DbRefreshStateRow, DbStitchQueueRow } from '../../tables';
import { retryOnDeadlock } from '../../util';

const UPDATE_CHUNK_SIZE = 100; // Smaller chunks reduce contention

/**
 * Marks a number of entities for stitching some time in the near
 * future.
 *
 * @remarks
 *
 * A new ticket resets the failure count but normally preserves the deadline
 * so requests coalesce while a worker is active. PostgreSQL also wakes a
 * failed stitch immediately, even if a retry has already started. Only the
 * current ticket can publish.
 */
export async function markForStitching(options: {
  knex: Knex | Knex.Transaction;
  entityRefs?: Iterable<string>;
  entityIds?: Iterable<string>;
}): Promise<void> {
  const entityRefs = sortSplit(options.entityRefs);
  const entityIds = sortSplit(options.entityIds);
  const knex = options.knex;

  // It's OK that this is shared across stitch_queue rows; it just needs to
  // be uniquely generated for every new stitch request.
  const ticket = uuid();

  async function enqueue(refs: string[]) {
    if (!refs.length) {
      return;
    }
    const insert = knex<DbStitchQueueRow>('stitch_queue')
      .insert(
        refs.map(ref => ({
          entity_ref: ref,
          stitch_ticket: ticket,
          failure_count: 0,
          next_stitch_at: knex.fn.now(),
        })),
      )
      .onConflict('entity_ref');

    if (knex.client.config.client === 'pg') {
      // Keep in sync with the refresh_state deletion trigger.
      await insert.merge({
        stitch_ticket: knex.raw('excluded.stitch_ticket'),
        failure_count: 0,
        next_stitch_at: knex.raw(`CASE WHEN stitch_queue.failure_count > 0
          THEN LEAST(stitch_queue.next_stitch_at, excluded.next_stitch_at)
          ELSE stitch_queue.next_stitch_at END`),
      });
    } else {
      await insert.merge(['stitch_ticket', 'failure_count']);
    }
  }

  for (const chunk of entityRefs) {
    await retryOnDeadlock(() => enqueue(chunk), knex);
  }

  for (const chunk of entityIds) {
    await retryOnDeadlock(async () => {
      const rows = await knex<DbRefreshStateRow>('refresh_state')
        .distinct('entity_ref')
        .whereIn('entity_id', chunk);
      await enqueue(rows.map(row => row.entity_ref));
    }, knex);
  }
}

function sortSplit(input: Iterable<string> | undefined): string[][] {
  if (!input) {
    return [];
  }
  const array = Array.isArray(input) ? input.slice() : [...input];
  array.sort();
  return splitToChunks(array, UPDATE_CHUNK_SIZE);
}
