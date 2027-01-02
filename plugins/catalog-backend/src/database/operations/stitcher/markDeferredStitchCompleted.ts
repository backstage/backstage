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
import { DbStitchQueueRow } from '../../tables';
import { StitchLeaseExpiresAt } from './getDeferredStitchableEntities';

type StitchClaim = {
  knex: Knex | Knex.Transaction;
  entityRef: string;
  stitchTicket: string;
  stitchLeaseExpiresAt: StitchLeaseExpiresAt;
};

export async function consumeStitchTicket(
  option: StitchClaim,
): Promise<number> {
  const { knex, entityRef, stitchTicket, stitchLeaseExpiresAt } = option;
  return knex<DbStitchQueueRow>('stitch_queue')
    .where('entity_ref', '=', entityRef)
    .andWhere('stitch_ticket', '=', stitchTicket)
    .andWhere('next_stitch_at', '=', stitchLeaseExpiresAt)
    .andWhere('pending', false)
    .delete();
}

export async function wakePendingStitch(option: StitchClaim): Promise<void> {
  const { knex, entityRef, stitchTicket, stitchLeaseExpiresAt } = option;
  // A successor may have the same deadline. Only wake our own follow-up,
  // and leave overdue work in its original position in the queue.
  await knex<DbStitchQueueRow>('stitch_queue')
    .where('entity_ref', entityRef)
    .where('stitch_ticket', stitchTicket)
    .where('next_stitch_at', stitchLeaseExpiresAt)
    .where('pending', true)
    .where('next_stitch_at', '>', knex.fn.now())
    .update({ next_stitch_at: knex.fn.now() });
}

/**
 * Consume an unchanged claim or wake input received during that claim.
 * Pass the opaque lease from getDeferredStitchableEntities unchanged.
 */
export async function markDeferredStitchCompleted(
  option: StitchClaim,
): Promise<void> {
  if (!(await consumeStitchTicket(option))) {
    await wakePendingStitch(option);
  }
}
