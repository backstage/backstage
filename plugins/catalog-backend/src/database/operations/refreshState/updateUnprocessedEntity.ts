/*
 * Copyright 2022 The Backstage Authors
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

import { Entity, stringifyEntityRef } from '@backstage/catalog-model';
import { Knex } from 'knex';
import lodash from 'lodash';
import { DbRefreshStateReferencesRow, DbRefreshStateRow } from '../../tables';
import { PreparedDeferredEntity } from '../../types';
import { processingSchedule, whereInArray } from '../../util';

/**
 * Updates an existing entity if its key matches or it has no key. Changes to
 * an existing key require a separate, locked ownership check.
 *
 * Updating the entity will also cause it to be scheduled for immediate processing.
 */
export async function updateUnprocessedEntity(options: {
  tx: Knex | Knex.Transaction;
  entity: Entity;
  entityRef?: string;
  hash: string;
  locationKey?: string;
}): Promise<boolean> {
  const { tx, entity, hash, locationKey } = options;

  const entityRef = options.entityRef ?? stringifyEntityRef(entity);
  const serializedEntity = JSON.stringify(entity);

  const refreshResult = await tx<DbRefreshStateRow>('refresh_state')
    .update({
      unprocessed_entity: serializedEntity,
      unprocessed_hash: hash,
      // Knex skips undefined fields, but a source may be clearing its key.
      location_key: locationKey ?? tx.raw('NULL'),
      last_discovery_at: tx.fn.now(),
      // We only get to this point if a processed entity actually had any changes, or
      // if an entity provider requested this mutation, meaning that we can safely
      // bump the deferred entities to the front of the queue for immediate processing.
      ...processingSchedule(tx),
    })
    .where('entity_ref', entityRef)
    .andWhere(inner => {
      inner.whereNull('location_key');
      if (locationKey) {
        // A case-only change to an opaque key still requires ownership.
        if (tx.client.config.client.includes('mysql')) {
          inner.orWhereRaw('CAST(location_key AS BINARY) = CAST(? AS BINARY)', [
            locationKey,
          ]);
        } else {
          inner.orWhere('location_key', locationKey);
        }
      }
    });

  return refreshResult === 1;
}

/** Changes keys in place only for entities exclusively owned by the source. */
export async function moveOwnedEntities(
  tx: Knex,
  source: { sourceKey: string } | { sourceEntityRef: string },
  moves: ReadonlyMap<string, PreparedDeferredEntity>,
): Promise<Set<PreparedDeferredEntity>> {
  const moved = new Set<PreparedDeferredEntity>();
  const revisionType = tx.client.config.client.includes('mysql')
    ? 'char'
    : 'text';
  for (const refs of lodash.chunk([...moves.keys()], 1_000)) {
    // Match pruning's lock order. A concurrent writer may replace the
    // reference while we wait, so read ownership in a fresh statement.
    const candidates = await tx<DbRefreshStateRow>('refresh_state')
      .select<
        (Pick<DbRefreshStateRow, 'entity_id' | 'entity_ref'> & {
          next_revision: string;
        })[]
      >(
        'entity_id',
        'entity_ref',
        // Compute under the row lock and return text to preserve BIGINT precision.
        tx.raw(
          `cast(processing_revision + 1 as ${revisionType}) as next_revision`,
        ),
      )
      .where(whereInArray('entity_ref', refs))
      .orderBy('entity_id')
      .forUpdate();
    if (!candidates.length) {
      continue;
    }
    const references = await tx<DbRefreshStateReferencesRow>(
      'refresh_state_references',
    )
      .select('target_entity_ref', 'source_key', 'source_entity_ref')
      .where(whereInArray('target_entity_ref', refs))
      .forUpdate();
    const owners = lodash.groupBy(references, 'target_entity_ref');
    const rows = [];
    for (const candidate of candidates) {
      const ref = candidate.entity_ref;
      const edges = owners[ref];
      const item = moves.get(ref);
      // Duplicate edges from one source are not distinct owners. An orphan
      // has no source that can authorize changing its key.
      if (
        !item ||
        !edges?.length ||
        !edges.every(edge =>
          'sourceKey' in source
            ? edge.source_key === source.sourceKey
            : edge.source_entity_ref === source.sourceEntityRef,
        )
      ) {
        continue;
      }
      rows.push({
        entity_id: candidate.entity_id,
        entity_ref: ref,
        processing_revision: candidate.next_revision,
        unprocessed_entity: JSON.stringify(item.deferred.entity),
        unprocessed_hash: item.hash,
        location_key: item.deferred.locationKey ?? null,
        errors: '',
        next_update_at: tx.fn.now(),
        last_discovery_at: tx.fn.now(),
      });
      moved.add(item);
    }
    // Both unique keys identify the same locked row, including on MySQL
    // which ignores the conflict target. Preserve its processing state.
    for (const chunk of lodash.chunk(rows, 50)) {
      await tx('refresh_state')
        .insert(chunk)
        .onConflict('entity_ref')
        .merge([
          'unprocessed_entity',
          'unprocessed_hash',
          'location_key',
          'processing_revision',
          'next_update_at',
          'last_discovery_at',
        ]);
    }
  }
  return moved;
}
