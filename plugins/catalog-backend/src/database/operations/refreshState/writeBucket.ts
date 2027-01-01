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
import lodash from 'lodash';
import { randomUUID } from 'node:crypto';
import { PreparedDeferredEntity } from '../../types';
import { processingSchedule, whereInArray } from '../../util';
import { deleteCandidates } from '../provider/deleteCandidates';
import { markForStitching } from '../stitcher/markForStitching';

type Source =
  | { type: 'provider'; key: string }
  | { type: 'entity'; key: string; ref: string };
type Mutation = { items: PreparedDeferredEntity[] } & (
  | { type: 'full' }
  | { type: 'delta'; removed: string[] }
);

// Until refs can have multiple candidates, taking over an existing candidate
// changes the ancestry of its whole subtree. Lock each generation before
// discovering the next, in the same order as processing and deletion.
async function moveDescendants(
  tx: Knex.Transaction,
  roots: Map<string, string[]>,
) {
  let parents = roots;
  while (parents.size) {
    const next = new Map<string, string[]>();
    for (const ids of lodash.chunk([...parents.keys()], 500)) {
      const children = await tx('refresh_state')
        .where({ source_type: 'entity' })
        .whereIn('source_key', ids)
        .orderBy('entity_id')
        .forUpdate()
        .select('entity_id', 'source_key', 'entity_ref');
      for (const child of children) {
        const chain = parents.get(child.source_key)!;
        if (chain.length > 32 || chain.includes(child.entity_ref)) {
          throw new Error(`Invalid candidate ancestry for ${child.entity_ref}`);
        }
        await tx('refresh_state')
          .where({ entity_id: child.entity_id })
          .update({
            ancestor_chain: JSON.stringify(chain),
            ...processingSchedule(tx),
          });
        next.set(child.entity_id, [child.entity_ref, ...chain]);
      }
    }
    parents = next;
  }
}

/** Reconcile one normalized source assertion under the caller's transaction. */
export async function writeBucket(
  tx: Knex.Transaction,
  source: Source,
  mutation: Mutation,
) {
  const owner = {
    source_type: source.type,
    source_key: source.key,
    bucket: '',
  };
  const conflicts: { item: PreparedDeferredEntity; existingKey: string }[] = [];
  const ancestors: string[] = [];
  if (source.type === 'entity' && mutation.items.length) {
    // The guarded processing update already locked this parent.
    const parent = await tx('refresh_state')
      .where({ entity_id: source.key })
      .first('ancestor_chain');
    ancestors.push(source.ref, ...JSON.parse(parent.ancestor_chain));
  }
  const items = new Set(mutation.items.map(item => item.entityRef));
  for (const ref of items) {
    if (ancestors.length > 32 || ancestors.includes(ref)) {
      throw new Error(`Invalid candidate ancestry for ${ref}`);
    }
  }
  const restitch = new Set<string>();
  const remove = async (refs?: string[]) => {
    const existing: { entity_id: string; entity_ref: string }[] = await tx(
      'refresh_state',
    )
      .where(owner)
      .where({ orphan: false })
      .modify(q => {
        if (refs) q.where(whereInArray('entity_ref', refs));
      })
      .select('entity_id', 'entity_ref')
      .orderBy('entity_id')
      .forUpdate();
    const omitted = existing.filter(row => !items.has(row.entity_ref));
    if (!omitted.length) return;
    const ids = omitted.map(row => row.entity_id);
    if (source.type === 'provider') {
      await deleteCandidates(tx, ids, true);
    } else {
      for (const chunk of lodash.chunk(ids, 500)) {
        await tx('refresh_state')
          .where(whereInArray('entity_id', chunk))
          .update({ orphan: true, ...processingSchedule(tx) });
      }
      for (const row of omitted) restitch.add(row.entity_ref);
    }
  };
  // Prune first: a child of a removed root may itself be reasserted as a root.
  if (mutation.type === 'full') {
    await remove();
  } else {
    for (const refs of lodash.chunk(mutation.removed, 500)) {
      await remove(refs);
    }
  }

  const moved = new Map<string, string[]>();
  const ancestorChain = JSON.stringify(ancestors);
  for (const chunk of lodash.chunk(mutation.items, 500)) {
    const rows = await tx('refresh_state')
      .select(
        'entity_id',
        'entity_ref',
        'source_type',
        'source_key',
        'bucket',
        'input_hash',
        'location_key',
        'orphan',
      )
      .where(
        whereInArray(
          'entity_ref',
          chunk.map(item => item.entityRef),
        ),
      )
      .orderBy('entity_id')
      .forUpdate();
    const current = new Map(rows.map(row => [row.entity_ref, row]));
    const inserts = [];
    const updates = [];
    for (const item of chunk) {
      const row = current.get(item.entityRef);
      const key = item.locationKey ?? null;
      if (!row) {
        inserts.push({
          ...owner,
          ancestor_chain: ancestorChain,
          entity_ref: item.entityRef,
          entity_id: randomUUID(),
          errors: '',
          input_hash: item.hash,
          unprocessed_entity: JSON.stringify(item.entity),
          location_key: key,
          last_discovery_at: tx.fn.now(),
          next_update_at: tx.fn.now(),
        });
        continue;
      }
      const sameOwner =
        row.source_type === source.type &&
        row.source_key === source.key &&
        row.bucket === '';
      if (!sameOwner && row.location_key && row.location_key !== key) {
        conflicts.push({ item, existingKey: row.location_key });
        continue;
      }
      if (
        sameOwner &&
        !row.orphan &&
        row.input_hash === item.hash &&
        row.location_key === key
      )
        continue;
      if (row.orphan || !sameOwner) restitch.add(item.entityRef);
      if (!sameOwner) moved.set(row.entity_id, [item.entityRef, ...ancestors]);
      updates.push({
        ref: item.entityRef,
        id: row.entity_id,
        key,
        hash: item.hash,
        entity: JSON.stringify(item.entity),
      });
    }
    if (inserts.length) await tx.batchInsert('refresh_state', inserts, 50);
    if (!updates.length) continue;
    const changes = {
      ...owner,
      ancestor_chain: ancestorChain,
      orphan: false,
      last_discovery_at: tx.fn.now(),
      ...processingSchedule(tx),
    };
    if (tx.client.config.client === 'pg') {
      await tx('refresh_state')
        .update({
          ...changes,
          unprocessed_entity: tx.ref('input.entity'),
          input_hash: tx.ref('input.hash'),
          location_key: tx.ref('input.location_key'),
        })
        .updateFrom(
          tx.raw(
            'unnest(?::text[], ?::text[], ?::text[], ?::text[]) as input(id, entity, hash, location_key)',
            [
              updates.map(u => u.id),
              updates.map(u => u.entity),
              updates.map(u => u.hash),
              updates.map(u => u.key),
            ],
          ),
        )
        .where('refresh_state.entity_id', tx.ref('input.id'));
    } else {
      for (const batch of lodash.chunk(updates, 50)) {
        // These are locked rows. Only replace input columns, never processing state.
        await tx('refresh_state')
          .insert(
            batch.map(update => ({
              ...owner,
              entity_id: update.id,
              entity_ref: update.ref,
              unprocessed_entity: update.entity,
              input_hash: update.hash,
              location_key: update.key,
              errors: '',
              last_discovery_at: tx.fn.now(),
              next_update_at: tx.fn.now(),
            })),
          )
          .onConflict('entity_id')
          .merge({
            ...changes,
            ...Object.fromEntries(
              ['unprocessed_entity', 'input_hash', 'location_key'].map(
                column => [
                  column,
                  tx.client.config.client.includes('mysql')
                    ? tx.raw('VALUES(??)', [column])
                    : tx.ref(`excluded.${column}`),
                ],
              ),
            ),
          });
      }
    }
  }
  await moveDescendants(tx, moved);
  await markForStitching({ knex: tx, entityRefs: restitch });
  return conflicts;
}
