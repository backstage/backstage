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

import { NotFoundError } from '@backstage/errors';
import { Knex } from 'knex';
import { DbRefreshStateRow } from '../../tables';
import {
  MAX_ANCESTOR_DEPTH,
  processingSchedule,
  whereInArray,
  whereInArrayBatches,
} from '../../util';

/**
 * Schedule every candidate for the requested ref and each of their active
 * ancestors once. An ancestor may need to emit new input for its child, so
 * refreshing just the published candidate can leave the old input in place.
 *
 * Follow parent IDs, not refs, to avoid refreshing unrelated trees. Advancing
 * the processing revision prevents an in-flight result from superseding the
 * explicit refresh.
 */
export async function refreshEntities(options: {
  tx: Knex.Transaction;
  entityRef: string;
}): Promise<void> {
  const { tx, entityRef } = options;
  const candidateIds = await refreshTargets(tx, entityRef);
  for (const ids of whereInArrayBatches(tx, [...candidateIds].sort())) {
    const updated = await tx<DbRefreshStateRow>('refresh_state')
      .where(whereInArray('entity_id', ids))
      .update(processingSchedule(tx));
    if (updated !== ids.length) {
      throw new NotFoundError(`Failed to schedule ${entityRef} for refresh`);
    }
  }
}

async function refreshTargets(tx: Knex.Transaction, entityRef: string) {
  const candidates = () =>
    tx<DbRefreshStateRow>('refresh_state').select(
      'entity_id',
      'source_type',
      'source_key',
      'orphan',
    );
  let level = await candidates().where('entity_ref', entityRef.toLowerCase());
  if (!level.length) {
    throw new NotFoundError(`Entity ${entityRef.toLowerCase()} not found`);
  }

  // Only the requested ref fans out. An ancestor ref can belong to unrelated trees.
  const candidateIds = new Set<string>();
  for (let depth = 0; level.length; depth += 1) {
    const parents = new Set<string>();
    for (const row of level) {
      candidateIds.add(row.entity_id);
      if (!row.orphan && row.source_type === 'entity') {
        parents.add(row.source_key);
      }
    }
    const pending = [...parents].filter(id => !candidateIds.has(id));
    if (pending.length && depth >= MAX_ANCESTOR_DEPTH) {
      throw new Error(
        `Unable to retrieve ancestors for ${entityRef}, exceeded maximum depth of ${MAX_ANCESTOR_DEPTH}`,
      );
    }
    level = [];
    for (const ids of whereInArrayBatches(tx, pending)) {
      const rows = await candidates().where(whereInArray('entity_id', ids));
      if (rows.length !== ids.length) {
        const found = new Set(rows.map(row => row.entity_id));
        const missing = ids.find(id => !found.has(id));
        throw new NotFoundError(
          `Entity ${entityRef} has a broken parent reference chain at ${missing}`,
        );
      }
      for (const row of rows) level.push(row);
    }
  }
  return candidateIds;
}
