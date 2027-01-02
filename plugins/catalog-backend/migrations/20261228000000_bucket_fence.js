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

// @ts-check

/** @param {import('knex').Knex} knex */
exports.up = async knex => {
  const client = knex.client.config.client;
  const pg = client === 'pg';
  const mysql = client.includes('mysql');
  if (client.includes('sqlite')) {
    // Rebuilding refresh_state in a transaction can cascade into dependent tables.
    const [{ version }] = await knex.raw('SELECT sqlite_version() AS version');
    const [major, minor] = version.split('.').map(Number);
    if (major < 3 || (major === 3 && minor < 53)) {
      throw new Error('Bucket migration requires SQLite 3.53 or later');
    }
  }
  if (pg) {
    await knex.raw("SET LOCAL lock_timeout = '5s'");
    // Keep reads available during validation, but don't let the graph change
    // between checking ownership and installing the maintenance triggers.
    await knex.raw(`LOCK TABLE refresh_state, refresh_state_references
      IN SHARE ROW EXCLUSIVE MODE`);
  }

  const invalid = await knex('refresh_state_references as e')
    .leftJoin('refresh_state as p', 'p.entity_ref', 'e.source_entity_ref')
    .leftJoin('refresh_state as c', 'c.entity_ref', 'e.target_entity_ref')
    .whereRaw(
      `(e.source_key IS NULL) = (e.source_entity_ref IS NULL)
      OR c.entity_id IS NULL OR (e.source_entity_ref IS NOT NULL AND p.entity_id IS NULL)
      OR e.source_key = '' OR e.source_entity_ref = '' OR e.target_entity_ref = ''`,
    )
    .first(
      'e.id',
      'e.source_entity_ref',
      'e.target_entity_ref',
      knex.raw(`CASE
      WHEN e.source_key IS NULL AND e.source_entity_ref IS NULL THEN 'missing source'
      WHEN e.source_key IS NOT NULL AND e.source_entity_ref IS NOT NULL THEN 'conflicting sources'
      WHEN e.source_key = '' THEN 'empty source key'
      WHEN e.source_entity_ref = '' THEN 'empty source ref'
      WHEN e.target_entity_ref = '' THEN 'empty target ref'
      WHEN c.entity_id IS NULL THEN 'missing target entity'
      ELSE 'missing source entity' END AS reason`),
    );
  if (invalid) {
    throw new Error(
      `Unsupported catalog reference ${invalid.id}: ${invalid.reason} ` +
        `(source_entity_ref=${invalid.source_entity_ref}, target_entity_ref=${invalid.target_entity_ref})`,
    );
  }

  // A provider key is opaque, even on case-insensitive MySQL installations.
  const key = mysql ? 'CAST(e.source_key AS BINARY)' : 'e.source_key';
  let edges = `SELECT DISTINCT e.target_entity_ref, e.source_entity_ref, ${key} AS provider_key
    FROM refresh_state_references e`;
  const ambiguous = await knex
    .from(knex.raw(`(${edges}) AS edges`))
    .groupBy('target_entity_ref')
    .havingRaw('COUNT(*) > 1')
    .first('target_entity_ref');
  // Providers may never replay a delta. Prefer them, then the highest edge
  // ID as a deterministic proxy for the last assertion, not proof of ownership.
  // Group duplicate assertions before ranking so they don't displace themselves.
  const ranked = `SELECT e.target_entity_ref, e.source_entity_ref, ${key} AS provider_key,
      ROW_NUMBER() OVER (PARTITION BY e.target_entity_ref
        ORDER BY (e.source_entity_ref IS NULL) DESC, MAX(e.id) DESC) AS priority
    FROM refresh_state_references e
    GROUP BY e.target_entity_ref, e.source_entity_ref, ${key}`;
  if (ambiguous) {
    edges = `SELECT * FROM (${ranked}) AS ranked WHERE priority = 1`;
  }

  // With one owner per target, a cycle cannot be reached from a root. Walk
  // downwards once and check coverage rather than walking up from every row.
  // Persist the result because the next migration can use a new connection.
  let root = `'[]'`;
  let prepend;
  if (pg) {
    root = 'ARRAY[]::text[]';
    prepend = 'array_prepend(parent.entity_ref::text, parent.chain)';
  } else if (mysql) {
    root = 'JSON_ARRAY()';
    prepend = `JSON_ARRAY_INSERT(parent.chain, '$[0]', parent.entity_ref)`;
  } else {
    prepend = `'[' || json_quote(parent.entity_ref) ||
      CASE WHEN parent.chain = '[]' THEN ']' ELSE ',' || substr(parent.chain, 2) END`;
  }
  await knex.raw(`CREATE TABLE catalog_bucket_conversion AS
    WITH RECURSIVE edges AS (${edges}),
    tree(entity_id, entity_ref, source_type, source_key, chain, depth) AS (
      SELECT r.entity_id, r.entity_ref,
        CASE WHEN e.provider_key IS NULL THEN 'unknown' ELSE 'provider' END,
        COALESCE(e.provider_key, r.entity_id), ${root}, 0
      FROM refresh_state r LEFT JOIN edges e ON e.target_entity_ref = r.entity_ref
      WHERE e.source_entity_ref IS NULL
      UNION ALL
      SELECT child.entity_id, child.entity_ref, 'entity', parent.entity_id, ${prepend}, parent.depth + 1
      FROM tree parent JOIN edges e ON e.source_entity_ref = parent.entity_ref
      JOIN refresh_state child ON child.entity_ref = e.target_entity_ref
      WHERE parent.depth < 32
    )
    SELECT entity_id, source_type, source_key,
      ${pg ? 'array_to_json(chain)::text' : 'chain'} AS ancestor_chain
    FROM tree`);
  // Each candidate has at most one parent, so the walk visits a row at
  // most once. Avoid a LIMIT 1 anti-join against the unindexed staging table.
  const [counts] = await knex.select({
    expected: knex('refresh_state').count('*'),
    visited: knex('catalog_bucket_conversion').count('*'),
  });
  if (Number(counts.visited) !== Number(counts.expected)) {
    // An unvisited child of a visited parent is just beyond the depth limit.
    // Otherwise every unvisited component contains a cycle.
    const missing = knex('refresh_state as r').whereNotIn(
      'r.entity_id',
      knex('catalog_bucket_conversion').select('entity_id'),
    );
    const deep = await missing
      .clone()
      .join(knex.raw(`(${edges}) AS e`), 'e.target_entity_ref', 'r.entity_ref')
      .join('refresh_state as p', 'p.entity_ref', 'e.source_entity_ref')
      .join('catalog_bucket_conversion as b', 'b.entity_id', 'p.entity_id')
      .first('r.entity_ref');
    const sample = deep ?? (await missing.first('r.entity_ref'));
    if (mysql) await knex.schema.dropTable('catalog_bucket_conversion');
    const reason = deep
      ? 'ancestry exceeding the maximum depth of 32'
      : 'ownership cycle';
    throw new Error(
      `Cannot migrate catalog ${reason}: affected entity ${sample.entity_ref}`,
    );
  }
  if (mysql) {
    const oversized = await knex('catalog_bucket_conversion')
      .whereRaw(
        'OCTET_LENGTH(CAST(ancestor_chain AS CHAR CHARACTER SET utf8mb4)) > 65535',
      )
      .first('entity_id');
    if (oversized) {
      const row = await knex('refresh_state')
        .where({ entity_id: oversized.entity_id })
        .first('entity_ref');
      await knex.schema.dropTable('catalog_bucket_conversion');
      throw new Error(
        `Unsupported catalog ancestry exceeding MySQL TEXT capacity: ${row.entity_ref}`,
      );
    }
  }
  if (pg) {
    // Leave room for tuple headers and the discriminator in an 8 KiB B-tree.
    const oversized = await knex('catalog_bucket_conversion as b')
      .join('refresh_state as r', 'r.entity_id', 'b.entity_id')
      .whereRaw(
        'octet_length(b.source_key) + octet_length(r.entity_ref) > 2600',
      )
      .first('r.entity_ref');
    if (oversized) {
      throw new Error(
        `Unsupported catalog bucket index key size: ${oversized.entity_ref}`,
      );
    }
  }

  const indexSql = `CREATE UNIQUE INDEX final_entities_winner_candidate_id_uniq
    ON final_entities (winner_candidate_id) ${
      mysql ? '' : 'WHERE winner_candidate_id IS NOT NULL'
    }`;
  try {
    // A PostgreSQL savepoint keeps the transaction usable for diagnostics.
    if (pg) await knex.transaction(trx => trx.raw(indexSql));
    else await knex.raw(indexSql);
  } catch (error) {
    if (mysql) await knex.schema.dropTable('catalog_bucket_conversion');
    if (
      !['23505', 'ER_DUP_ENTRY', 'SQLITE_CONSTRAINT_UNIQUE'].includes(
        error.code,
      )
    ) {
      throw error;
    }
    const duplicate = await knex('final_entities')
      .whereNotNull('winner_candidate_id')
      .groupBy('winner_candidate_id')
      .havingRaw('COUNT(*) > 1')
      .first(
        'winner_candidate_id',
        knex.raw('MIN(entity_ref) AS first_ref, MAX(entity_ref) AS last_ref'),
      );
    if (!duplicate) throw error;
    throw new Error(
      `Cannot migrate final_entities: duplicate winner_candidate_id ${duplicate.winner_candidate_id} ` +
        `for ${duplicate.first_ref} and ${duplicate.last_ref}`,
    );
  }
  if (ambiguous) {
    const displaced = knex
      .from(knex.raw(`(${ranked}) AS ranked`))
      .where('priority', '>', 1);
    const [summary] = await displaced
      .clone()
      .select(
        knex.raw(
          'COUNT(DISTINCT target_entity_ref) AS targets, COUNT(provider_key) AS providers',
        ),
      );
    // A deadline alone would let an unchanged result skip child reconciliation.
    const parents = await knex('refresh_state')
      .whereIn('entity_ref', displaced.select('source_entity_ref'))
      .update({
        result_hash: 'child-was-displaced',
        next_update_at: knex.fn.now(),
        processing_revision: knex.raw('processing_revision + 1'),
      });
    knex.client.logger.warn(
      `Catalog migration selected one owner for ${summary.targets} shared entities. ` +
        `Scheduled ${parents} parents for reprocessing; ${summary.providers} additional provider assertions require replay.`,
    );
  }
  await knex.schema.renameTable(
    'refresh_state_references',
    'refresh_state_references_legacy',
  );
  await knex.schema.renameTable('locations', 'locations_migrating');
  await knex.raw(
    'ALTER TABLE refresh_state RENAME COLUMN unprocessed_hash TO unprocessed_entity_hash',
  );
  await knex.schema.alterTable('refresh_state', table => {
    // Ownership identifiers are opaque, including case, accents and trailing
    // spaces. Never inherit a case-insensitive MySQL database default.
    const exact = mysql
      ? ' CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin'
      : '';
    table
      .specificType('source_type', `VARCHAR(8)${exact}`)
      .checkIn(['provider', 'entity', 'unknown']);
    table.specificType('source_key', `TEXT${exact}`);
    // Keep the MySQL ownership index below InnoDB's 3072-byte limit:
    // (8 + 255 source prefix + 240 bucket + 255 ref) * 4 bytes in utf8mb4.
    table
      .specificType('bucket', `VARCHAR(240)${exact}`)
      .notNullable()
      .defaultTo('');
    table.boolean('orphan').notNullable().defaultTo(false);
    if (mysql) {
      // Knex omits defaults for MySQL TEXT columns.
      table.specificType('ancestor_chain', "TEXT NOT NULL DEFAULT ('[]')");
    } else {
      table.text('ancestor_chain').notNullable().defaultTo('[]');
    }
    table.dateTime('created_at').nullable();
    table.dateTime('ready_at').nullable();
  });

  if (pg) {
    await knex.raw(`ALTER TABLE refresh_state ADD CONSTRAINT bucket_owner_present
      CHECK (source_type IS NOT NULL AND source_key IS NOT NULL) NOT VALID`);
    await installGuard(knex);
  }
};

/** @param {import('knex').Knex} knex */
async function installGuard(knex) {
  await knex.raw(`
      CREATE FUNCTION catalog_bucket_guard() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        IF current_setting('backstage.catalog_migration', true) IS DISTINCT FROM 'buckets' THEN
          RAISE EXCEPTION 'Catalog bucket maintenance in progress';
        END IF;
        RETURN NULL;
      END $$`);
  for (const table of [
    'refresh_state',
    'refresh_state_references_legacy',
    'locations_migrating',
  ]) {
    await knex.raw(
      `CREATE TRIGGER catalog_bucket_guard BEFORE INSERT OR UPDATE OR DELETE OR TRUNCATE
        ON ?? FOR EACH STATEMENT EXECUTE FUNCTION catalog_bucket_guard()`,
      [table],
    );
  }
}

exports.installGuard = installGuard;

/** @param {import('knex').Knex} knex */
exports.down = async knex => {
  if (knex.client.config.client !== 'pg') {
    throw new Error('Restore a consistent backup to undo the bucket migration');
  }
  await knex.raw(`
    DROP TRIGGER catalog_bucket_guard ON refresh_state;
    DROP TRIGGER catalog_bucket_guard ON refresh_state_references_legacy;
    DROP TRIGGER catalog_bucket_guard ON locations_migrating;
    DROP FUNCTION catalog_bucket_guard();
    DROP TABLE catalog_bucket_conversion;
    ALTER TABLE refresh_state DROP COLUMN source_type, DROP COLUMN source_key,
      DROP COLUMN bucket, DROP COLUMN orphan, DROP COLUMN ancestor_chain,
      DROP COLUMN created_at, DROP COLUMN ready_at;
    ALTER TABLE refresh_state RENAME COLUMN unprocessed_entity_hash TO unprocessed_hash;
    ALTER TABLE refresh_state_references_legacy RENAME TO refresh_state_references;
    ALTER TABLE locations_migrating RENAME TO locations;
    DROP INDEX final_entities_winner_candidate_id_uniq;
  `);
};
