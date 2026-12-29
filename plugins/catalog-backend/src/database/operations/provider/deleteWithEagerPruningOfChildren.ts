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
import lodash from 'lodash';
import { DbRefreshStateReferencesRow, DbRefreshStateRow } from '../../tables';
import { retryOnDeadlock } from '../../util';
import { markForStitching } from '../stitcher/markForStitching';

/**
 * Given a number of entity refs originally created by a given entity provider
 * (source key), remove those entities from the refresh state, and at the same
 * time recursively remove every child that is a direct or indirect result of
 * processing those entities, if they would have otherwise become orphaned by
 * the removal of their parents.
 */
export async function deleteWithEagerPruningOfChildren(options: {
  knex: Knex | Knex.Transaction;
  entityRefs: string[];
  sourceKey: string;
}): Promise<number> {
  const { knex, entityRefs, sourceKey } = options;

  if (!knex.isTransaction) {
    return retryOnDeadlock(
      () =>
        knex.transaction(tx =>
          deleteWithEagerPruningOfChildren({ ...options, knex: tx }),
        ),
      knex,
    );
  }

  // Split up the operation by (large) chunks, so that we do not hit database
  // limits for the number of permitted bindings on a precompiled statement
  let removedCount = 0;
  for (const refs of lodash.chunk(entityRefs, 1000)) {
    const { orphanEntityRefs } =
      await findDescendantsThatWouldHaveBeenOrphanedByDeletion({
        knex,
        refs,
        sourceKey,
      });

    // A source can acquire a candidate while we wait for its row lock.
    // Recheck the whole subtree before deleting even the first batch.
    const locked = new Map<string, string>();
    for (const chunk of lodash.chunk(orphanEntityRefs, 1000)) {
      const rows = await knex<DbRefreshStateRow>('refresh_state')
        .select('entity_id', 'entity_ref')
        .whereIn('entity_ref', chunk)
        .orderBy('entity_id')
        .forUpdate();
      for (const row of rows) {
        locked.set(row.entity_ref, row.entity_id);
      }
    }
    const confirmed = await confirmOwnership(
      knex,
      locked,
      new Set(refs.map(ref => ref.toLowerCase())),
      sourceKey,
    );
    for (const refsToDelete of lodash.chunk(confirmed, 1000)) {
      const ids = refsToDelete.map(ref => locked.get(ref)!);
      const sources = await knex('relations')
        .whereIn('originating_entity_id', ids)
        .whereNotIn('source_entity_ref', refsToDelete)
        .modify(qb => {
          // MySQL's repeatable read would otherwise reuse the pre-lock snapshot.
          if (knex.client.config.client.includes('mysql')) {
            qb.forUpdate();
          }
        })
        .distinct()
        .pluck('source_entity_ref');
      await knex('refresh_state').whereIn('entity_id', ids).delete();
      await markForStitching({ knex, entityRefs: sources });
      // Leave pending stitches intact. The stitcher safely settles missing
      // entities, while a concurrent reintroduction may still need this work.
    }

    // Delete the references that originate only from this entity provider. Note
    // that there may be more than one entity provider making a "claim" for a
    // given root entity, if they emit with the same location key.
    await knex<DbRefreshStateReferencesRow>('refresh_state_references')
      .where('source_key', '=', sourceKey)
      .modify(qb => {
        if (knex.client.config.client.includes('mysql')) {
          qb.whereRaw('CAST(source_key AS BINARY) = CAST(? AS BINARY)', [
            sourceKey,
          ]);
        }
      })
      .whereIn('target_entity_ref', refs)
      .delete();

    removedCount += confirmed.length;
  }

  return removedCount;
}

async function confirmOwnership(
  knex: Knex,
  locked: Map<string, string>,
  roots: Set<string>,
  sourceKey: string,
): Promise<string[]> {
  const removed = new Set<string>();
  const retained = new Set<string>();
  const children = new Map<string, string[]>();
  const seen = new Set(locked.keys());
  const batches = lodash.chunk([...seen], 1000);
  for (const refs of batches) {
    // A locking read sees current references even under MySQL repeatable read.
    const edges = await knex<DbRefreshStateReferencesRow>(
      'refresh_state_references',
    )
      .select('source_key', 'source_entity_ref', 'target_entity_ref')
      .whereIn('target_entity_ref', refs)
      .forUpdate();
    const parents: string[] = [];
    for (const edge of edges) {
      const target = edge.target_entity_ref;
      const parent = edge.source_entity_ref;
      if (parent) {
        const list = children.get(parent) ?? [];
        list.push(target);
        children.set(parent, list);
        // A parent outside the candidate set may itself be orphaned. Trace
        // it back to a provider, but never add it to the deletion set.
        if (!seen.has(parent)) {
          seen.add(parent);
          parents.push(parent);
        }
      } else if (
        edge.source_key === sourceKey &&
        roots.has(target.toLowerCase())
      ) {
        removed.add(target);
      } else {
        retained.add(target);
      }
    }
    // Discover the whole upstream chain without a round trip per level.
    // This is only a hint: the locking reads above still check every edge
    // and follow parents that appeared after discovery.
    for (const seeds of lodash.chunk(parents, 1000)) {
      const ancestors = await knex
        .withRecursive('upstream', ['entity_ref'], initial =>
          initial
            .select('source_entity_ref')
            .from('refresh_state_references')
            .whereIn('target_entity_ref', seeds)
            .whereNotNull('source_entity_ref')
            .union(recursive =>
              recursive
                .select('r.source_entity_ref')
                .from('upstream')
                .join(
                  'refresh_state_references as r',
                  'r.target_entity_ref',
                  'upstream.entity_ref',
                )
                .whereNotNull('r.source_entity_ref'),
            ),
        )
        .select('entity_ref')
        .from('upstream');
      for (const { entity_ref: ref } of ancestors) {
        if (!seen.has(ref)) {
          seen.add(ref);
          parents.push(ref);
        }
      }
    }
    for (const batch of lodash.chunk(parents, 1000)) {
      // Lock the FK target before reading its incoming edges. Locking just
      // the edges cannot prevent a provider from claiming an orphan.
      await knex('refresh_state')
        .select('entity_id')
        .whereIn('entity_ref', batch)
        .orderBy('entity_id')
        .forUpdate();
      batches.push(batch);
    }
  }

  // Set iteration visits newly added children once, even in cycles. A detached
  // candidate must still be reachable from a removed root to be pruned.
  for (const reachable of [removed, retained]) {
    for (const ref of reachable) {
      for (const child of children.get(ref) ?? []) {
        reachable.add(child);
      }
    }
  }
  return [...locked.keys()].filter(
    ref => removed.has(ref) && !retained.has(ref),
  );
}

async function findDescendantsThatWouldHaveBeenOrphanedByDeletion(options: {
  knex: Knex | Knex.Transaction;
  refs: string[];
  sourceKey: string;
}): Promise<{ orphanEntityRefs: string[] }> {
  const { knex, refs, sourceKey } = options;

  const orphans: string[] =
    // First find all nodes that can be reached downwards from the roots
    // (deletion targets), including the roots themselves, by traversing
    // down the refresh_state_references table. Note that this query
    // starts with a condition that source_key = our source key, and
    // target_entity_ref is one of the deletion targets. This has two
    // effects: it won't match attempts at deleting something that didn't
    // originate from us in the first place, and also won't match non-root
    // entities (source_key would be null for those).
    //
    //   KeyA - R1 - R2        Legend:
    //                 \       -----------------------------------------
    //                  R3     Key*    Source key
    //                 /       R*      Entity ref
    //   KeyA - R4 - R5        lines   Individual references; sources to
    //              /                  the left and targets to the right
    //   KeyB --- R6
    //
    // The scenario is that KeyA wants to delete R1.
    //
    // The query starts with the KeyA-R1 reference, and then traverses
    // down to also find R2 and R3. It uses union instead of union all,
    // because it wants to find the set of unique descendants even if
    // the tree has unexpected loops etc.
    await knex
      .withRecursive('descendants', ['entity_ref'], initial =>
        initial
          .select('target_entity_ref')
          .from('refresh_state_references')
          .where('source_key', '=', sourceKey)
          .whereIn('target_entity_ref', refs)
          .union(recursive =>
            recursive
              .select('refresh_state_references.target_entity_ref')
              .from('descendants')
              .join(
                'refresh_state_references',
                'descendants.entity_ref',
                'refresh_state_references.source_entity_ref',
              ),
          ),
      )
      // Then for each descendant, traverse all the way back upwards through
      // the refresh_state_references table to get an exhaustive list of all
      // references that are part of keeping that particular descendant
      // alive.
      //
      // Continuing the scenario from above, starting from R3, it goes
      // upwards to find every pair along every relation line.
      //
      //   Top branch:     R2-R3, R1-R2, KeyA-R1
      //   Middle branch:  R5-R3, R4-R5, KeyA-R4
      //   Bottom branch:  R6-R5, KeyB-R6
      //
      // Note that this all applied to the subject R3. The exact same thing
      // will be done starting from each other descendant (R2 and R1). They
      // only have one and two references to find, respectively.
      //
      // This query also uses union instead of union all, to get the set of
      // distinct relations even if the tree has unexpected loops etc.
      .withRecursive(
        'ancestors',
        ['source_key', 'source_entity_ref', 'target_entity_ref', 'subject'],
        initial =>
          initial
            .select(
              'refresh_state_references.source_key',
              'refresh_state_references.source_entity_ref',
              'refresh_state_references.target_entity_ref',
              'descendants.entity_ref',
            )
            .from('descendants')
            .join(
              'refresh_state_references',
              'refresh_state_references.target_entity_ref',
              'descendants.entity_ref',
            )
            .union(recursive =>
              recursive
                .select(
                  'refresh_state_references.source_key',
                  'refresh_state_references.source_entity_ref',
                  'refresh_state_references.target_entity_ref',
                  'ancestors.subject',
                )
                .from('ancestors')
                .join(
                  'refresh_state_references',
                  'refresh_state_references.target_entity_ref',
                  'ancestors.source_entity_ref',
                ),
            ),
      )
      // Finally, from that list of ancestor relations per descendant, pick
      // out the ones that are roots (have a source_key). Specifically, find
      // ones that seem to be be either (1) from another source, or (2)
      // aren't part of the deletion targets. Those are markers that tell us
      // that the corresponding descendant should be kept alive and NOT
      // subject to eager deletion, because there's "something else" (not
      // targeted for deletion) that has references down through the tree to
      // it.
      //
      // Continuing the scenario from above, for R3 we have
      //
      //   KeyA-R1, KeyA-R4, KeyB-R6
      //
      // This tells us that R3 should be kept alive for two reasons: it's
      // referenced by a node that isn't being deleted (R4), and also by
      // another source (KeyB). What about R1 and R2? They both have
      //
      //   KeyA-R1
      //
      // So those should be deleted, since they are definitely only being
      // kept alive by something that's about to be deleted.
      //
      // Final shape of the tree:
      //
      //                  R3
      //                 /
      //   KeyA - R4 - R5
      //              /
      //   KeyB --- R6
      .with('retained', ['entity_ref'], notPartOfDeletion =>
        notPartOfDeletion
          .select('subject')
          .from('ancestors')
          .whereNotNull('ancestors.source_key')
          .where(foreignKeyOrRef =>
            foreignKeyOrRef
              .where('ancestors.source_key', '!=', sourceKey)
              .orWhereNotIn('ancestors.target_entity_ref', refs),
          ),
      )
      // Return all descendants minus the retained ones
      .select('descendants.entity_ref AS entity_ref')
      .from('descendants')
      .leftOuterJoin(
        'retained',
        'retained.entity_ref',
        'descendants.entity_ref',
      )
      .whereNull('retained.entity_ref')
      .then(rows => rows.map(row => row.entity_ref));

  return { orphanEntityRefs: orphans };
}
