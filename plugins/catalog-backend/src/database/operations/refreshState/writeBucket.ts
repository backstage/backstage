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
import {
  MAX_ANCESTOR_DEPTH,
  processingSchedule,
  whereInArray,
} from '../../util';
import { deleteCandidates } from '../provider/deleteCandidates';
import { markForStitching } from '../stitcher/markForStitching';

type Source =
  | { type: 'provider'; key: string }
  | { type: 'entity'; key: string; ref: string };
type Mutation = { items: PreparedDeferredEntity[] } & (
  | { type: 'full' }
  | { type: 'delta'; removed: string[] }
);

// Only needed while a ref can change owners in place. Attaching a child
// requires locking its parent first. Keep those locks until commit and read
// each next generation in a fresh statement: a child may have moved away or
// emitted more children while we waited. Follow current edges, not old chains.
async function moveDescendants(
  tx: Knex.Transaction,
  roots: Map<string, string[]>,
) {
  let parents = roots;
  while (parents.size) {
    const next = new Map<string, string[]>();
    for (const ids of lodash.chunk([...parents.keys()], 500)) {
      const children = await tx('refresh_state')
        .where({ source_type: 'entity', orphan: false })
        .whereIn('source_key', ids)
        .orderBy('entity_id')
        .forUpdate()
        .select('entity_id', 'source_key', 'entity_ref');
      for (const child of children) {
        const chain = parents.get(child.source_key)!;
        // Unlike a new emission, this edge already exists. Until candidates
        // have immutable parents, stopping mid-move would leave stale chains.
        if (
          chain.length > MAX_ANCESTOR_DEPTH ||
          chain.includes(child.entity_ref)
        ) {
          throw new Error(`Invalid candidate ancestry for ${child.entity_ref}`);
        }
        await tx('refresh_state')
          .where({ entity_id: child.entity_id })
          .update({
            ancestor_chain: JSON.stringify(chain),
            // An unchanged emission rejected under the old ancestry may now fit.
            result_hash: null,
            ...processingSchedule(tx),
          });
        next.set(child.entity_id, [child.entity_ref, ...chain]);
      }
    }
    parents = next;
  }
}

/**
 * Reconcile normalized inputs from one provider or emitting parent. A full
 * mutation withdraws missing refs; a delta only withdraws explicit removals.
 * Provider withdrawals prune the subtree, while child withdrawals mark the
 * child orphaned for the configured cleanup policy. The caller must hold the
 * emitting parent's processing claim and report any rejected assertions.
 */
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
  if (source.type === 'provider' && tx.client.config.client === 'pg') {
    // Row locks can't protect an empty bucket. Take the provider lock in a
    // separate statement so reconciliation sees the preceding commit.
    await tx.raw(
      "SELECT pg_advisory_xact_lock(hashtext('backstage.catalog.provider'), hashtext(?))",
      [source.key],
    );
  }
  const conflicts: {
    item: PreparedDeferredEntity;
    existingKey?: string;
    reason?: 'cycle' | 'depth';
  }[] = [];
  const ancestors: string[] = [];
  if (source.type === 'entity' && mutation.items.length) {
    // The guarded processing update already locked this parent.
    const parent = await tx('refresh_state')
      .where({ entity_id: source.key })
      .first('ancestor_chain');
    ancestors.push(source.ref, ...JSON.parse(parent.ancestor_chain));
  }
  // Rejection is not a withdrawal. Reconcile omissions against the complete
  // input, but only write the children that pass the ancestry check.
  const items = new Set(mutation.items.map(item => item.entityRef));
  const accepted =
    source.type === 'provider'
      ? mutation.items
      : mutation.items.filter(item => {
          if (ancestors.length > MAX_ANCESTOR_DEPTH) {
            conflicts.push({ item, reason: 'depth' });
            return false;
          }
          if (ancestors.includes(item.entityRef)) {
            conflicts.push({ item, reason: 'cycle' });
            return false;
          }
          return true;
        });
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
  for (const chunk of lodash.chunk(accepted, 500)) {
    const current = await insertMissingAndLockExisting(
      tx,
      owner,
      ancestorChain,
      chunk,
    );
    const updates: InputUpdate[] = [];
    for (const item of chunk) {
      const row = current.get(item.entityRef);
      if (!row) continue;
      const key = item.locationKey ?? null;
      const sameOwner =
        row.source_type === source.type &&
        row.source_key === source.key &&
        row.bucket === '';
      if (!sameOwner && row.location_key && row.location_key !== key) {
        conflicts.push({ item, existingKey: row.location_key });
        continue;
      }
      // Retention breaks ties without strengthening a loose claim. Only a
      // non-empty key can supersede a retained candidate without a key.
      if (row.orphan && !sameOwner && (row.location_key || !key)) {
        conflicts.push({ item });
        continue;
      }
      if (
        (sameOwner || mutation.type === 'delta') &&
        !row.orphan &&
        row.unprocessed_entity_hash === item.hash &&
        row.location_key === key
      )
        continue;
      if (row.orphan || !sameOwner) {
        restitch.add(item.entityRef);
        // A provider-to-provider transfer leaves the entire chain unchanged.
        // A withdrawn child, however, may have missed its parent's moves.
        if (source.type === 'entity' || row.source_type === 'entity') {
          moved.set(row.entity_id, [item.entityRef, ...ancestors]);
        }
      }
      updates.push({
        ref: item.entityRef,
        id: row.entity_id,
        key,
        hash: item.hash,
        entity: JSON.stringify(item.entity),
      });
    }
    if (!updates.length) continue;
    const changes = {
      ...owner,
      // Recheck prior emissions after a move, even if processing produces
      // the same output. MySQL evaluates this before assigning the new chain.
      result_hash: tx.raw(
        'CASE WHEN ancestor_chain = ? THEN result_hash ELSE NULL END',
        [ancestorChain],
      ),
      ancestor_chain: ancestorChain,
      orphan: false,
      last_discovery_at: tx.fn.now(),
      ...processingSchedule(tx),
    };
    if (tx.client.config.client === 'pg') {
      await updateInputsPostgres(tx, changes, updates);
    } else {
      await upsertLockedInputs(tx, changes, updates);
    }
  }
  await moveDescendants(tx, moved);
  await markForStitching({ knex: tx, entityRefs: restitch });
  return conflicts;
}

type Owner = {
  source_type: Source['type'];
  source_key: string;
  bucket: string;
};

/** Insert new assertions and return only those that still need reconciliation. */
async function insertMissingAndLockExisting(
  tx: Knex.Transaction,
  owner: Owner,
  ancestorChain: string,
  chunk: PreparedDeferredEntity[],
) {
  const lockInputs = (refs: string[]) =>
    tx('refresh_state')
      .select(
        'entity_id',
        'entity_ref',
        'source_type',
        'source_key',
        'bucket',
        'unprocessed_entity_hash',
        'location_key',
        'orphan',
      )
      .where(whereInArray('entity_ref', refs))
      .orderBy('entity_id')
      .forUpdate();
  const rows = await lockInputs(chunk.map(item => item.entityRef));
  const current = new Map(rows.map(row => [row.entity_ref, row]));
  const inserts = chunk
    .filter(item => !current.has(item.entityRef))
    .map(item => ({
      ...owner,
      ancestor_chain: ancestorChain,
      entity_ref: item.entityRef,
      entity_id: randomUUID(),
      created_at: tx.fn.now(),
      errors: '',
      unprocessed_entity_hash: item.hash,
      unprocessed_entity: JSON.stringify(item.entity),
      location_key: item.locationKey ?? null,
      last_discovery_at: tx.fn.now(),
      next_update_at: tx.fn.now(),
    }));
  if (!inserts.length) return current;
  if (tx.client.config.client !== 'pg') {
    await tx.batchInsert('refresh_state', inserts, 50);
    return current;
  }
  // FOR UPDATE cannot lock absent rows. Reconcile concurrent arrivals
  // under the same location-key rules as rows found on the first read.
  const added = await tx('refresh_state')
    .insert(inserts)
    .onConflict('entity_ref')
    .ignore()
    .returning('entity_ref');
  if (added.length !== inserts.length) {
    const inserted = new Set(added.map(row => row.entity_ref));
    const raced = inserts
      .map(row => row.entity_ref)
      .filter(ref => !inserted.has(ref));
    const locked = await lockInputs(raced);
    if (locked.length !== raced.length) {
      throw new Error(
        'Concurrent candidate removed during bucket reconciliation',
      );
    }
    for (const row of locked) current.set(row.entity_ref, row);
  }
  return current;
}

type InputUpdate = {
  id: string;
  ref: string;
  key: string | null;
  hash: string;
  entity: string;
};
type InputChanges = Owner &
  ReturnType<typeof processingSchedule> & {
    ancestor_chain: string;
    orphan: boolean;
    last_discovery_at: Knex.Raw;
  };

async function updateInputsPostgres(
  tx: Knex.Transaction,
  changes: InputChanges,
  updates: InputUpdate[],
) {
  await tx('refresh_state')
    .update({
      ...changes,
      unprocessed_entity: tx.ref('input.entity'),
      unprocessed_entity_hash: tx.ref('input.hash'),
      location_key: tx.ref('input.location_key'),
    })
    .updateFrom(
      tx.raw(
        'unnest(?::text[], ?::text[], ?::text[], ?::text[]) as input(id, entity, hash, location_key)',
        [
          updates.map(u => u.id),
          updates.map(u => u.entity),
          updates.map(u => u.hash),
          // PostgreSQL accepts null array elements, unlike Knex's string[] type.
          updates.map(u => u.key) as Knex.RawBinding,
        ],
      ),
    )
    .where('refresh_state.entity_id', tx.ref('input.id'));
}

async function upsertLockedInputs(
  tx: Knex.Transaction,
  changes: InputChanges,
  updates: InputUpdate[],
) {
  for (const batch of lodash.chunk(updates, 50)) {
    // These are locked rows. Only replace input columns, never processing state.
    await tx('refresh_state')
      .insert(
        batch.map(update => ({
          source_type: changes.source_type,
          source_key: changes.source_key,
          bucket: changes.bucket,
          entity_id: update.id,
          entity_ref: update.ref,
          unprocessed_entity: update.entity,
          unprocessed_entity_hash: update.hash,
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
          ['unprocessed_entity', 'unprocessed_entity_hash', 'location_key'].map(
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
