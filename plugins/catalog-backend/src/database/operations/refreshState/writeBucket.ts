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
  whereInArrayBatches,
} from '../../util';
import { deleteCandidates } from '../provider/deleteCandidates';
import { markForStitching } from '../stitcher/markForStitching';

type Source =
  | { type: 'provider'; key: string }
  | { type: 'entity'; key: string; ref: string; stitchRefs: Set<string> };
type Mutation = { items: PreparedDeferredEntity[] } & (
  | { type: 'full' }
  | { type: 'delta'; removed: string[] }
);

/**
 * Reconcile normalized inputs from one provider or emitting parent. Scope
 * changes to that source so other candidates for the same ref keep their own
 * input and ancestry. A full mutation withdraws missing refs; a delta only
 * withdraws explicit removals.
 *
 * Provider withdrawals prune the attached subtree. A parent that stops
 * emitting a child leaves it orphaned for the configured cleanup policy.
 * For parent emissions, the caller must hold the parent's row lock, report
 * returned cycle or depth violations, and enqueue `stitchRefs` together with
 * the parent's own changes.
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
    reason: 'cycle' | 'depth';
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
  const restitch =
    source.type === 'entity' ? source.stitchRefs : new Set<string>();
  const withdrawals: string[] = [];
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
      for (const id of ids) withdrawals.push(id);
    } else {
      for (const chunk of whereInArrayBatches(tx, ids)) {
        await tx('refresh_state')
          .where(whereInArray('entity_id', chunk))
          .update({ orphan: true });
      }
      for (const row of omitted) restitch.add(row.entity_ref);
    }
  };
  // A child promoted to a provider root has a different owner, so its new
  // row can be written before pruning the old subtree.
  if (mutation.type === 'full') {
    await remove();
  } else {
    for (const refs of whereInArrayBatches(tx, mutation.removed)) {
      await remove(refs);
    }
  }

  const ancestorChain = JSON.stringify(ancestors);
  // Bound the multi-row inserts and serialized entity payloads, not just the lookup.
  for (const chunk of lodash.chunk(accepted, 500)) {
    // The source lock protects absent rows. Other sources can independently
    // assert the same ref without changing this candidate or its ancestry.
    const rows = await tx('refresh_state')
      .where(owner)
      .where(
        whereInArray(
          'entity_ref',
          chunk.map(item => item.entityRef),
        ),
      )
      .orderBy('entity_id')
      .forUpdate()
      .select(
        'entity_id',
        'entity_ref',
        'unprocessed_entity_hash',
        'location_key',
        'orphan',
      );
    const current = new Map(rows.map(row => [row.entity_ref, row]));
    const inserts = [];
    const updates: InputUpdate[] = [];
    const reattachments: string[] = [];
    for (const item of chunk) {
      const row = current.get(item.entityRef);
      const key = item.locationKey ?? null;
      if (!row) {
        inserts.push({
          ...owner,
          ancestor_chain: ancestorChain,
          entity_ref: item.entityRef,
          entity_id: randomUUID(),
          created_at: tx.fn.now(),
          errors: '',
          unprocessed_entity_hash: item.hash,
          unprocessed_entity: JSON.stringify(item.entity),
          location_key: key,
          last_discovery_at: tx.fn.now(),
          next_update_at: tx.fn.now(),
        });
        restitch.add(item.entityRef);
        continue;
      }
      if (row.orphan || row.location_key !== key) {
        restitch.add(item.entityRef);
      }
      if (
        row.location_key === key &&
        row.unprocessed_entity_hash === item.hash
      ) {
        if (row.orphan) reattachments.push(row.entity_id);
        continue;
      }
      updates.push({
        ref: item.entityRef,
        id: row.entity_id,
        key,
        hash: item.hash,
        entity: JSON.stringify(item.entity),
      });
    }
    if (inserts.length) {
      if (tx.client.config.client === 'pg') {
        await tx('refresh_state').insert(inserts);
      } else {
        await tx.batchInsert('refresh_state', inserts, 50);
      }
    }
    // Attachment affects publication, not the input of an in-flight processor.
    if (reattachments.length) {
      await tx('refresh_state')
        .where(whereInArray('entity_id', reattachments))
        .update({ orphan: false, last_discovery_at: tx.fn.now() });
    }
    if (!updates.length) continue;
    const changes = {
      orphan: false,
      last_discovery_at: tx.fn.now(),
      ...processingSchedule(tx),
    };
    if (tx.client.config.client === 'pg') {
      await updateInputsPostgres(tx, changes, updates);
    } else {
      await upsertLockedInputs(tx, owner, changes, updates);
    }
  }
  if (withdrawals.length) {
    await deleteCandidates(tx, withdrawals, true, restitch);
  } else if (source.type === 'provider') {
    await markForStitching({ knex: tx, entityRefs: restitch });
  }
  return conflicts;
}

type Owner = {
  source_type: Source['type'];
  source_key: string;
  bucket: string;
};

type InputUpdate = {
  id: string;
  ref: string;
  key: string | null;
  hash: string;
  entity: string;
};
type InputChanges = ReturnType<typeof processingSchedule> & {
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
  owner: Owner,
  changes: InputChanges,
  updates: InputUpdate[],
) {
  for (const batch of lodash.chunk(updates, 50)) {
    // These are locked rows. Only replace input columns, never processing state.
    await tx('refresh_state')
      .insert(
        batch.map(update => ({
          ...owner,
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
