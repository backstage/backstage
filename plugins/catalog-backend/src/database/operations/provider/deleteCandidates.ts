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
import { whereInArray, whereInArrayBatches } from '../../util';
import { markForStitching } from '../stitcher/markForStitching';

/**
 * Delete candidates by ID and return the number removed. By default, orphan
 * their direct children. Provider withdrawals and orphan cleanup use cascade
 * mode to remove the entire attached subtree instead.
 *
 * Add affected refs to the caller's `entityRefs` and queue them together in
 * this transaction. This lets a single mutation lock the queue in a consistent
 * order, even when it deletes candidates across multiple batches.
 */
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

  for (const batch of whereInArrayBatches(tx, [...new Set(ids)].sort())) {
    const roots = await candidates().where(whereInArray('entity_id', batch));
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
    for (const batch of whereInArrayBatches(tx, parents)) {
      const children = await candidates()
        // A withdrawn child retains its source key only for reclamation.
        .where({ source_type: 'entity', orphan: false })
        .where(whereInArray('source_key', batch));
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
      for (const batch of whereInArrayBatches(tx, next)) {
        await tx('refresh_state')
          .where(whereInArray('entity_id', batch))
          .update({ orphan: true });
      }
      break;
    }
    parents = next;
  }

  // Capture relation peers before cascading deletes remove their assertions.
  // Queue all affected refs together so batches can't reorder queue locks.
  const batches = whereInArrayBatches(tx, [...deleted.keys()]);
  for (const batch of batches) {
    const peers = await tx('relations')
      .where(whereInArray('originating_entity_id', batch))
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

  for (const batch of batches) {
    await tx('refresh_state').where(whereInArray('entity_id', batch)).delete();
  }
  return deleted.size;
}
