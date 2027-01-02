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

import { Knex } from 'knex';
import { DbRefreshStateRow } from '../../tables';
import { ProcessingClaim, StaleProcessingError } from '../../types';

function currentClaim(options: { knex: Knex; claim: ProcessingClaim }) {
  const {
    knex,
    claim: { id, locationKey, processingRevision },
  } = options;
  const query = knex<DbRefreshStateRow>('refresh_state').where({
    entity_id: id,
    processing_revision: processingRevision,
  });
  if (typeof locationKey !== 'string') {
    query.whereNull('location_key');
  } else if (knex.client.config.client.includes('mysql')) {
    // MySQL's default collation would accept a stale claim after a case-only move.
    query.whereRaw('CAST(location_key AS BINARY) = CAST(? AS BINARY)', [
      locationKey,
    ]);
  } else {
    query.where('location_key', locationKey);
  }
  return query;
}

/**
 * Check that the candidate still has the claimed revision and location key.
 * Use this before reporting unchanged processing errors, when there is no
 * guarded write to detect a stale result. This check does not reserve the
 * candidate for a later write.
 */
export async function assertProcessingClaim(options: {
  knex: Knex;
  claim: ProcessingClaim;
}): Promise<void> {
  const row = await currentClaim(options).first('entity_id');
  if (!row) {
    throw new StaleProcessingError(
      `Stale processing result for ${options.claim.id}`,
    );
  }
}

/**
 * Write processing results, errors or cache data only if the candidate still
 * matches the claim. Checking in the update itself closes the race with an
 * input change or deletion. A stale claim throws `StaleProcessingError` so
 * the caller can roll back the entire processing transaction.
 */
export async function updateProcessingState(options: {
  tx: Knex.Transaction;
  claim: ProcessingClaim;
  changes: Knex.DbRecord<DbRefreshStateRow>;
}): Promise<void> {
  const { tx, claim, changes } = options;
  const updated = await currentClaim({ knex: tx, claim }).update(changes);
  if (updated === 0) {
    throw new StaleProcessingError(
      `Conflicting write of processing result for ${options.claim.id} with location key '${claim.locationKey}'`,
    );
  }
}
