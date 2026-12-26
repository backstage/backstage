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
import { DbRefreshStateRow } from '../../tables';
import { retryOnDeadlock } from '../../util';
import { markForStitching } from '../stitcher/markForStitching';

/**
 * Finds and deletes all orphaned entities, i.e. entities that do not have any
 * incoming references to them, and also eagerly deletes all of their children
 * that would otherwise become orphaned.
 */
export async function deleteOrphanedEntities(options: {
  knex: Knex.Transaction | Knex;
}): Promise<number> {
  const { knex } = options;

  const runIteration = async (tx: Knex.Transaction | Knex) => {
    // Keep the anti-join narrow, looking up IDs only for potential orphans.
    const findOrphanRefs = (orphanRefs: Knex.QueryBuilder) =>
      orphanRefs
        .from('refresh_state')
        .select('refresh_state.entity_ref')
        .leftOuterJoin(
          'refresh_state_references',
          'refresh_state_references.target_entity_ref',
          'refresh_state.entity_ref',
        )
        .whereNull('refresh_state_references.target_entity_ref');

    const candidateQuery = tx.client.config.client.includes('pg')
      ? tx.withMaterialized('orphan_refs', ['entity_ref'], findOrphanRefs)
      : tx.with('orphan_refs', ['entity_ref'], findOrphanRefs);

    // PostgreSQL can overestimate the number of orphans by orders of
    // magnitude and hash join the entire wide refresh_state table. Probe
    // the unique ref index once per orphan instead.
    const candidates = await candidateQuery.from('orphan_refs').select({
      id: tx('refresh_state')
        .select('entity_id')
        .where('entity_ref', tx.ref('orphan_refs.entity_ref')),
    });
    const orphanIds: string[] = candidates.map(row => row.id);

    if (!orphanIds.length) {
      return { deleted: 0, done: true };
    }

    // Serialize with concurrent reference inserts, which take a key-share lock
    // on the target row while checking their foreign key. Rechecking in the
    // following statement then observes references that committed while this
    // lock was being acquired.
    const locked = await tx<DbRefreshStateRow>('refresh_state')
      .select('entity_id', 'entity_ref')
      .whereIn('entity_id', orphanIds)
      // Match the candidate lock order used by provider pruning.
      .orderBy('entity_id')
      .forUpdate();

    const lockedIds = locked.map(row => row.entity_id);

    // Processing locks the originator before replacing its relations. Read
    // them after taking that lock, before the delete cascades to relations.
    const relationQuery = tx('relations')
      .whereIn('originating_entity_id', lockedIds)
      .distinct('originating_entity_id', 'source_entity_ref');

    // MySQL's repeatable read would otherwise reuse the pre-lock snapshot.
    if (tx.client.config.client.includes('mysql')) {
      relationQuery.forUpdate();
    }
    const relations = await relationQuery;

    // Recheck the orphan status in the deletion statement. An entity may have
    // gained a reference since the candidate query completed.
    const deleted = await tx
      .table<DbRefreshStateRow>('refresh_state')
      .delete()
      .whereIn('entity_id', lockedIds)
      .whereNotExists(references =>
        references
          .select(tx.raw('1'))
          .from('refresh_state_references')
          .whereRaw('?? = ??', [
            'refresh_state_references.target_entity_ref',
            'refresh_state.entity_ref',
          ]),
      );

    if (deleted === 0) {
      return { deleted, done: true };
    }

    const sparedIds = new Set(
      deleted === locked.length
        ? []
        : await tx<DbRefreshStateRow>('refresh_state')
            .whereIn('entity_id', lockedIds)
            .pluck('entity_id'),
    );
    const sources = new Set<string>();
    for (const relation of relations) {
      if (!sparedIds.has(relation.originating_entity_id)) {
        sources.add(relation.source_entity_ref);
      }
    }
    // The deletion trigger already queued the deleted entities themselves.
    for (const row of locked) {
      if (!sparedIds.has(row.entity_id)) {
        sources.delete(row.entity_ref);
      }
    }
    await markForStitching({ knex: tx, entityRefs: sources });

    return { deleted, done: false };
  };

  let total = 0;

  // Limit iterations for sanity
  for (let i = 0; i < 100; ++i) {
    const result = knex.isTransaction
      ? await runIteration(knex)
      : await retryOnDeadlock(() => knex.transaction(runIteration), knex);

    total += result.deleted;
    if (result.done) {
      break;
    }
  }

  return total;
}
