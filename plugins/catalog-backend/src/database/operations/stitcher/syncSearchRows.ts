/*
 * Copyright 2026 The Backstage Authors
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
import { setImmediate } from 'node:timers/promises';
import { DbSearchRow } from '../../tables';
import { BATCH_SIZE, NULL_SENTINEL } from './util';

// Large entities can have hundreds of thousands of search rows. The diff
// loops yield to the event loop this often, so that one huge entity does not
// stall other work in the process.
const YIELD_EVERY = 10_000;

// Entities with at least this many search rows count as large on Postgres
// and are synced with syncPostgresLargeEntity instead of
// syncPostgresSmallEntity. Nearly all entities have far fewer. Around this
// size both approaches cost about the same. Measured on PostgreSQL 18, the
// single statement switched to slow merge anti-joins from about 2,800 rows
// on, depending on the data, so this leaves a wide margin below that.
const PG_LARGE_ENTITY_ROWS = 1_000;

function filterSentinelValues(entries: DbSearchRow[]): DbSearchRow[] {
  return entries.filter(
    r => r.value !== NULL_SENTINEL && r.original_value !== NULL_SENTINEL,
  );
}

/**
 * Synchronizes the search table rows for a given entity, applying only the
 * minimal set of changes needed. Rows that already exist with the correct
 * values are left untouched, new rows are inserted, and stale rows are
 * deleted — minimizing write churn, dead tuples, and WAL traffic.
 *
 * Runs within the caller's publication transaction. The caller owns commit,
 * rollback, and whole-transaction retries; errors propagate unchanged.
 *
 * Uses database-specific strategies:
 * - Postgres: One writable CTE for small entities; for large ones, an
 *   in-memory diff followed by delete/upsert of only the changed rows
 * - MySQL: Session-scoped temporary table and delete/insert merge
 * - SQLite: Simple bulk replace (sufficient for dev/test)
 */
export async function syncSearchRows(
  knex: Knex.Transaction,
  entityId: string,
  searchEntries: DbSearchRow[],
): Promise<void> {
  // Dedup by (key, value) — the UNIQUE constraint on (entity_id, key, value)
  // rejects duplicates, and the same lowercased value with different original
  // casing is semantically a single entry. Keep the first occurrence, which
  // matches the first-wins semantics of buildEntitySearch so that both layers
  // consistently pick the same original_value for a given input order.
  const dedupMap = new Map<string, DbSearchRow>();
  for (const entry of searchEntries) {
    const k = `${entry.key}\0${
      entry.value === null ? NULL_SENTINEL : entry.value
    }`;
    if (!dedupMap.has(k)) {
      dedupMap.set(k, entry);
    }
  }
  const deduped = [...dedupMap.values()];

  const client = knex.client.config.client;

  if (client === 'pg') {
    await syncPostgres(knex, entityId, deduped);
  } else if (client.includes('mysql')) {
    await syncMysql(knex, entityId, deduped);
  } else {
    await syncBulkReplace(knex, entityId, deduped);
  }
}

// ---------------------------------------------------------------------------
// Postgres: small and large entities are synced differently
//
// - Small entities (nearly all of them) are synced in a single statement,
//   which is one round-trip. Benchmarked with 1 ms of database latency,
//   this is up to 60% faster than the large-entity approach.
// - Large entities are diffed in memory. With a hundred thousand rows or
//   more, the single statement can take many seconds, depending on the
//   plan Postgres picks; the diff takes well under one.
// ---------------------------------------------------------------------------
async function syncPostgres(
  knex: Knex.Transaction,
  entityId: string,
  searchEntries: DbSearchRow[],
): Promise<void> {
  if (searchEntries.length < PG_LARGE_ENTITY_ROWS) {
    await syncPostgresSmallEntity(knex, entityId, searchEntries);
  } else {
    await syncPostgresLargeEntity(knex, entityId, searchEntries);
  }
}

// ---------------------------------------------------------------------------
// Postgres, small entities: one writable CTE with unnest
//
// All CTE branches see the same pre-modification snapshot, so the DELETE
// and INSERT do not interfere with each other.
//
// Nullable columns use COALESCE(x, chr(1)) instead of IS NOT DISTINCT FROM
// so that Postgres can include all three columns in the Hash Cond of the
// anti-join, rather than pushing nullable comparisons into a Join Filter
// that degrades to O(n*m) when many rows share the same key. chr(1) (SOH
// control character) is used as the NULL sentinel — it cannot appear in
// real entity values since they are human-readable strings.
// ---------------------------------------------------------------------------
async function syncPostgresSmallEntity(
  knex: Knex.Transaction,
  entityId: string,
  searchEntries: DbSearchRow[],
): Promise<void> {
  const filtered = filterSentinelValues(searchEntries);
  const keys = filtered.map(r => r.key);
  const values = filtered.map(r => r.value);
  const originalValues = filtered.map(r => r.original_value);

  await knex.raw(
    `
    WITH desired AS (
      SELECT *
      FROM unnest(?::text[], ?::text[], ?::text[])
        AS d(key, value, original_value)
    ),
    deleted AS (
      DELETE FROM "search" s
      WHERE s.entity_id = ?
        AND NOT EXISTS (
          SELECT 1 FROM desired d
          WHERE d.key = s.key
            AND COALESCE(d.value, chr(1)) = COALESCE(s.value, chr(1))
            AND COALESCE(d.original_value, chr(1)) = COALESCE(s.original_value, chr(1))
        )
    )
    INSERT INTO "search" (entity_id, key, value, original_value)
    SELECT ?, d.key, d.value, d.original_value
    FROM desired d
    WHERE NOT EXISTS (
      SELECT 1 FROM "search" s
      WHERE s.entity_id = ?
        AND s.key = d.key
        AND COALESCE(s.value, chr(1)) = COALESCE(d.value, chr(1))
        AND COALESCE(s.original_value, chr(1)) = COALESCE(d.original_value, chr(1))
    )
    ON CONFLICT (entity_id, key, value)
    DO UPDATE SET original_value = EXCLUDED.original_value
    `,
    [
      keys,
      // Knex's types don't include nullable PostgreSQL array parameters,
      // even though they are supported by the pg driver.
      values as Knex.RawBinding,
      originalValues as Knex.RawBinding,
      entityId,
      entityId,
      entityId,
    ],
  );
}

// ---------------------------------------------------------------------------
// Postgres, large entities: diff in memory, then write only the changes
//
// The existing rows are read and compared with the desired rows in memory,
// and only the difference is written. Comparing the two sets in SQL makes
// the cost depend on the plan that Postgres picks: for entities with many
// rows it tends to choose merge anti-joins, which sort both sides in the
// database collation. With a non-C collation and some hundred thousand rows
// those sorts take many seconds even when nothing changed. Reading the rows
// is a plain index range scan on (entity_id, key, value).
//
// Rows are matched on the unique (key, value) pair. A changed
// original_value for a non-null value is written with ON CONFLICT DO UPDATE,
// in place. Rows with a null value are not covered by the unique
// constraint, so they are matched on the full (key, value, original_value)
// tuple and deleted and re-inserted when they change.
// ---------------------------------------------------------------------------
async function syncPostgresLargeEntity(
  knex: Knex.Transaction,
  entityId: string,
  searchEntries: DbSearchRow[],
): Promise<void> {
  const desired = filterSentinelValues(searchEntries);
  const existing = await knex<DbSearchRow>('search')
    .where({ entity_id: entityId })
    .select('key', 'value', 'original_value');

  // Each row is identified by its full (key, value, original_value) tuple.
  // Postgres text cannot contain NUL, so it is a safe separator, and the
  // prefix keeps null apart from every string.
  const encode = (v: string | null) => (v === null ? '' : `v${v}`);
  const tupleKey = (r: Pick<DbSearchRow, 'key' | 'value' | 'original_value'>) =>
    `${r.key}\0${encode(r.value)}\0${encode(r.original_value)}`;

  // Single pass over each side; whatever remains in `unmatched` afterwards
  // exists in the database but is no longer desired.
  const unmatched = new Map<string, (typeof existing)[number]>();
  for (let i = 0; i < existing.length; i++) {
    if (i > 0 && i % YIELD_EVERY === 0) {
      await setImmediate();
    }
    const r = existing[i];
    unmatched.set(tupleKey(r), r);
  }
  const toUpsert: DbSearchRow[] = [];
  const upsertedPairs = new Set<string>();
  for (let i = 0; i < desired.length; i++) {
    if (i > 0 && i % YIELD_EVERY === 0) {
      await setImmediate();
    }
    const r = desired[i];
    const k = tupleKey(r);
    if (unmatched.has(k)) {
      unmatched.delete(k);
    } else {
      toUpsert.push(r);
      if (r.value !== null) {
        upsertedPairs.add(`${r.key}\0${r.value}`);
      }
    }
  }

  // Rows to remove: no longer desired, and not about to be updated in place.
  const deleteKeys: string[] = [];
  const deleteValues: string[] = [];
  const deleteNullKeys: string[] = [];
  const deleteNullOriginalValues: (string | null)[] = [];
  let visited = 0;
  for (const r of unmatched.values()) {
    if (++visited % YIELD_EVERY === 0) {
      await setImmediate();
    }
    if (r.value === null) {
      deleteNullKeys.push(r.key);
      deleteNullOriginalValues.push(r.original_value);
    } else if (!upsertedPairs.has(`${r.key}\0${r.value}`)) {
      deleteKeys.push(r.key);
      deleteValues.push(r.value);
    }
  }

  if (deleteKeys.length) {
    await knex.raw(
      `
      DELETE FROM "search" s
      USING unnest(?::text[], ?::text[]) AS d(key, value)
      WHERE s.entity_id = ?
        AND s.key = d.key
        AND s.value = d.value
      `,
      [deleteKeys, deleteValues, entityId],
    );
  }
  if (deleteNullKeys.length) {
    await knex.raw(
      `
      DELETE FROM "search" s
      USING unnest(?::text[], ?::text[]) AS d(key, original_value)
      WHERE s.entity_id = ?
        AND s.key = d.key
        AND s.value IS NULL
        AND s.original_value IS NOT DISTINCT FROM d.original_value
      `,
      [
        deleteNullKeys,
        // Knex's types don't include nullable PostgreSQL array parameters,
        // even though they are supported by the pg driver.
        deleteNullOriginalValues as Knex.RawBinding,
        entityId,
      ],
    );
  }
  if (toUpsert.length) {
    await knex.raw(
      `
      INSERT INTO "search" (entity_id, key, value, original_value)
      SELECT ?, d.key, d.value, d.original_value
      FROM unnest(?::text[], ?::text[], ?::text[])
        AS d(key, value, original_value)
      ON CONFLICT (entity_id, key, value)
      DO UPDATE SET original_value = EXCLUDED.original_value
      `,
      [
        entityId,
        toUpsert.map(r => r.key),
        toUpsert.map(r => r.value) as Knex.RawBinding,
        toUpsert.map(r => r.original_value) as Knex.RawBinding,
      ],
    );
  }
}

// ---------------------------------------------------------------------------
// MySQL: temporary table merge
//
// MySQL does not support data-modifying CTEs, so we materialize the desired
// state into a session-scoped temporary table and then merge it into the
// real table with two queries. The temp table is created inside the
// transaction to guarantee it exists on the same pooled connection.
// CREATE/DROP TEMPORARY TABLE does not cause an implicit commit in MySQL
// (unlike regular DDL), so this is transaction-safe.
//
// InnoDB's next-key (gap) locking can cause deadlocks between concurrent
// transactions operating on different entity_ids when their gap locks
// overlap on shared index pages. Deadlocks propagate to the caller, which must
// retry the entire publication transaction rather than only these search writes.
// ---------------------------------------------------------------------------
async function syncMysql(
  knex: Knex.Transaction,
  entityId: string,
  searchEntries: DbSearchRow[],
): Promise<void> {
  // Create the temp table inside the transaction so it's guaranteed
  // to be on the same pooled connection as the merge queries.
  // CREATE TEMPORARY TABLE does not cause an implicit commit in
  // MySQL (unlike regular CREATE TABLE), so this is safe.
  await knex.raw(
    'CREATE TEMPORARY TABLE IF NOT EXISTS `_desired_search` (' +
      '`key` VARCHAR(255) NOT NULL, ' +
      '`value` VARCHAR(255) NULL, ' +
      '`original_value` VARCHAR(255) NULL' +
      ')',
  );
  // Clear stale data from any previous call on this connection.
  // Uses DELETE (DML) instead of TRUNCATE (DDL) to avoid an
  // implicit commit that would break transaction atomicity.
  await knex.raw('DELETE FROM `_desired_search`');

  if (searchEntries.length > 0) {
    await knex
      .batchInsert(
        '_desired_search',
        searchEntries.map(r => ({
          key: r.key,
          value: r.value,
          original_value: r.original_value,
        })),
        BATCH_SIZE,
      )
      .transacting(knex);
  }

  // Delete rows that are no longer in the desired set
  await knex.raw(
    'DELETE s FROM `search` s ' +
      'WHERE s.entity_id = ? ' +
      'AND NOT EXISTS (' +
      '  SELECT 1 FROM `_desired_search` d' +
      '  WHERE d.`key` = s.`key`' +
      '    AND d.`value` <=> s.`value`' +
      '    AND BINARY d.`original_value` <=> BINARY s.`original_value`' +
      ')',
    [entityId],
  );

  // Insert rows that are new in the desired set. The original_value
  // column preserves the original casing and must be compared with
  // BINARY to avoid MySQL's default case-insensitive collation
  // treating e.g. "Team-A" and "team-a" as equal.
  await knex.raw(
    'INSERT INTO `search` (entity_id, `key`, `value`, `original_value`) ' +
      'SELECT ?, d.`key`, d.`value`, d.`original_value` ' +
      'FROM `_desired_search` d ' +
      'WHERE NOT EXISTS (' +
      '  SELECT 1 FROM `search` s' +
      '  WHERE s.entity_id = ?' +
      '    AND s.`key` = d.`key`' +
      '    AND s.`value` <=> d.`value`' +
      '    AND BINARY s.`original_value` <=> BINARY d.`original_value`' +
      ')',
    [entityId, entityId],
  );
}

// ---------------------------------------------------------------------------
// SQLite (and fallback): bulk replace
// ---------------------------------------------------------------------------
async function syncBulkReplace(
  knex: Knex.Transaction,
  entityId: string,
  searchEntries: DbSearchRow[],
): Promise<void> {
  await knex<DbSearchRow>('search').where({ entity_id: entityId }).delete();
  await knex.batchInsert('search', searchEntries, BATCH_SIZE).transacting(knex);
}
