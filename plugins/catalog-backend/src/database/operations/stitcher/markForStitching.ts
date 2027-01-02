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
import chunk from 'lodash/chunk';
import { randomUUID } from 'node:crypto';
import { DbRefreshStateRow, DbStitchQueueRow } from '../../tables';
import { retryOnDeadlock, whereInArray, whereInArrayBatches } from '../../util';
import { StitchLeaseExpiresAt } from './getDeferredStitchableEntities';
import { consumeStitchTicket } from './markDeferredStitchCompleted';

export class StitchPublicationSupersededError extends Error {}

type Claim = {
  entityRef: string;
  stitchTicket: string;
  stitchLeaseExpiresAt: StitchLeaseExpiresAt;
};

/**
 * Queues one stitch per distinct entity reference. Resolves candidate IDs
 * before ordering queue writes because multiple candidates can share a
 * reference. IDs no longer in refresh state contribute no request.
 */
export async function markForStitching(options: {
  knex: Knex | Knex.Transaction;
  entityRefs?: Iterable<string>;
  entityIds?: Iterable<string>;
}): Promise<void> {
  const { knex, entityRefs, entityIds } = options;
  const refs = new Set(entityRefs);
  for (const ids of whereInArrayBatches(knex, Array.from(entityIds ?? []))) {
    const rows = await knex<DbRefreshStateRow>('refresh_state')
      .distinct('entity_ref')
      .where(whereInArray('entity_id', ids));
    for (const row of rows) refs.add(row.entity_ref);
  }
  if (!refs.size) return;
  const apply = (tx: Knex.Transaction) =>
    applyStitchRequests({ tx, request: refs });
  if (knex.isTransaction) {
    await apply(knex as Knex.Transaction);
  } else {
    await retryOnDeadlock(() => knex.transaction(apply), knex);
  }
}

/**
 * Apply the entire queue footprint of a transaction in reference order. Call
 * after writing processing or publication data, before assigning generations.
 * A ref both consumed and requested stays queued for a follow-up stitch so
 * that publication does not discard a peer's invalidation.
 *
 * @throws StitchPublicationSupersededError if a claim cannot be consumed.
 * The caller must roll back all writes, including requests for other refs.
 */
export async function applyStitchRequests(options: {
  tx: Knex.Transaction;
  request: Iterable<string>;
  consume?: readonly Claim[];
}): Promise<void> {
  const { tx, consume = [] } = options;
  const request = new Set(options.request);
  const claims = new Map(consume.map(c => [c.entityRef, c]));
  const refs = [...new Set([...request, ...claims.keys()])];
  if (tx.client.config.client === 'pg') {
    if (request.size || claims.size > 1) {
      // ON CONFLICT locks even the rows excluded by WHERE. Lock our own
      // claims in the same pass as peers, without invalidating them. A
      // missing claim inserts a pending row, which fails consumption below.
      await tx.raw(
        `
        INSERT INTO stitch_queue (entity_ref, stitch_ticket, pending, failure_count, next_stitch_at)
        SELECT ref, ?, TRUE, 0, CURRENT_TIMESTAMP
        FROM unnest(?::text[]) AS refs(ref) ORDER BY ref
        ON CONFLICT (entity_ref) DO UPDATE SET
          pending = TRUE, failure_count = 0,
          next_stitch_at = CASE WHEN stitch_queue.failure_count > 0
            THEN LEAST(stitch_queue.next_stitch_at, EXCLUDED.next_stitch_at)
            ELSE stitch_queue.next_stitch_at END
        WHERE NOT stitch_queue.pending AND stitch_queue.entity_ref <> ALL(?::text[])
      `,
        [randomUUID(), refs, [...claims.keys()]],
      );
    }
    for (const claim of consume) {
      await settle(tx, claim, request.has(claim.entityRef));
    }
    return;
  }

  const ticket = randomUUID();
  const enqueue = async (requests: string[]) => {
    for (const batch of chunk(requests, 100)) {
      await tx<DbStitchQueueRow>('stitch_queue')
        .insert(
          batch.map(entity_ref => ({
            entity_ref,
            stitch_ticket: ticket,
            pending: true,
            failure_count: 0,
            next_stitch_at: tx.fn.now(),
          })),
        )
        .onConflict('entity_ref')
        .merge(['pending', 'failure_count']);
    }
  };
  const batch: string[] = [];
  for (const ref of refs.sort()) {
    const claim = claims.get(ref);
    if (claim) {
      await enqueue(batch);
      batch.length = 0;
      await settle(tx, claim, request.has(ref));
    } else {
      batch.push(ref);
    }
  }
  await enqueue(batch);
}

async function settle(tx: Knex.Transaction, claim: Claim, requested: boolean) {
  if (!(await consumeStitchTicket({ knex: tx, ...claim }))) {
    throw new StitchPublicationSupersededError();
  }
  // A peer in this same publication may have prepared its projection from
  // the previous winner. Its invalidation must survive consumption.
  if (requested) {
    await tx<DbStitchQueueRow>('stitch_queue').insert({
      entity_ref: claim.entityRef,
      stitch_ticket: randomUUID(),
      pending: true,
      next_stitch_at: tx.fn.now(),
      failure_count: 0,
    });
  }
}
