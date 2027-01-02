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

import { Knex } from 'knex';
import chunk from 'lodash/chunk';
import { processingSchedule } from '../../util';
import { markForStitching } from '../stitcher/markForStitching';

/** Delete candidates by ID, orphaning their children unless cascading. */
export async function deleteCandidates(
  tx: Knex.Transaction,
  ids: string[],
  cascade = false,
  entityRefs = new Set<string>(),
): Promise<number> {
  const deleted = new Map<string, string>();
  const candidates = () =>
    tx('refresh_state')
      .select('entity_id', 'entity_ref')
      .orderBy('entity_id')
      .forUpdate();

  for (const batch of chunk([...new Set(ids)].sort(), 1000)) {
    const roots = await candidates().whereIn('entity_id', batch);
    for (const root of roots) {
      deleted.set(root.entity_id, root.entity_ref);
    }
  }

  // Processing locks the parent before emitting children. A recursive CTE
  // would keep the snapshot taken before waiting for those locks, missing
  // children committed during the wait. Read each generation in a fresh
  // statement after locking the previous one, within the same transaction.
  let parents = [...deleted.keys()];
  while (parents.length) {
    const next: string[] = [];
    for (const batch of chunk(parents, 1000)) {
      const children = await candidates()
        // A withdrawn child retains its source key only for reclamation.
        .where({ source_type: 'entity', orphan: false })
        .whereIn('source_key', batch);
      for (const child of children) {
        if (deleted.has(child.entity_id)) {
          continue;
        }
        next.push(child.entity_id);
        if (cascade) {
          deleted.set(child.entity_id, child.entity_ref);
        } else {
          entityRefs.add(child.entity_ref);
        }
      }
    }
    if (!cascade) {
      for (const batch of chunk(next, 1000)) {
        await tx('refresh_state')
          .whereIn('entity_id', batch)
          .update({
            orphan: true,
            ...processingSchedule(tx),
          });
      }
      break;
    }
    parents = next;
  }

  // Collect the entire queue footprint before any delete fires the trigger.
  const batches = chunk([...deleted.keys()].reverse(), 1000);
  for (const batch of batches) {
    const peers = await tx('relations')
      .whereIn('originating_entity_id', batch)
      .modify(qb => {
        // Use a current read even under MySQL repeatable read.
        if (tx.client.config.client.includes('mysql')) {
          qb.forUpdate();
        }
      })
      .distinct('source_entity_ref', 'target_entity_ref');
    for (const peer of peers) {
      entityRefs.add(peer.source_entity_ref);
      if (!cascade) {
        entityRefs.add(peer.target_entity_ref);
      }
    }
  }
  for (const ref of deleted.values()) entityRefs.add(ref);
  await markForStitching({ knex: tx, entityRefs });

  // Delete in reverse discovery order so the PostgreSQL delete trigger
  // doesn't orphan children in later batches.
  for (const batch of batches) {
    await tx('refresh_state').whereIn('entity_id', batch).delete();
  }
  return deleted.size;
}
