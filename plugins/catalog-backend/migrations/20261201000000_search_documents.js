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

// @ts-check

/**
 * Adds the `search_documents` table on PostgreSQL: one row per published
 * entity, holding its search index as a single JSONB document plus a few
 * fixed columns, used by the experimental document query engine.
 *
 * The table is created empty. The stitcher writes a document for every entity
 * it publishes, and a background task fills in the rest, so this migration is
 * fast regardless of catalog size. Reads only use the table once
 * `catalog.experimental.documentQueries` is enabled and every published
 * entity has a current document.
 *
 * - `doc` maps every search key of the entity to the sorted array of its
 *   non-null values (an empty array when all of them are null), plus a
 *   `"?keys"` entry listing the keys, so that key existence is a containment
 *   check too. It has no planner statistics: PostgreSQL estimates JSONB
 *   containment from a small sample, which is unreliable in both directions
 *   for this data. The query engine decides selectivity itself.
 * - `kind`, `spec_type`, `namespace` and `name` hold the indexed value of
 *   those keys, or `\x01` when the entity has no usable value (missing, or too
 *   long to index). They are never null, so that negated comparisons stay
 *   two-valued. `\x01` is never an indexed value.
 * - `doc_version` is the format version of the row, so that a new format
 *   is filled in by the same background task.
 * - `hash` is the `final_entities` hash the row was built from.
 *
 * A trigger on `final_entities` deletes the document of an entity whenever its
 * hash changes to one that the document was not built from, or the entity is
 * no longer published. This holds for every writer of `final_entities`,
 * including an older version of the catalog during a rolling deployment or a
 * replica with the feature disabled, so a document never describes anything
 * but the published version of its entity. A stitch with the feature enabled
 * writes the new document in the same transaction; otherwise the entity has
 * no document until the background task writes one.
 *
 * Every stitch that publishes a new hash deletes the row of its entity
 * through the trigger and inserts a new one, so each leaves a dead tuple and
 * new entries in every index. Like the other tables that churn on stitch
 * (see `20260608000000_search_autovacuum_and_ndistinct.js`), autovacuum runs
 * after 1% of the rows change rather than 20%, for the table and its TOAST
 * table, which keeps the visibility map fresh for index-only scans of the
 * name indexes.
 *
 * The GIN index has no pending list (`fastupdate = off`), so every insert
 * adds its entries to the index directly. With a pending list, the planner
 * charges every GIN scan for reading all of it, so as it grows, filters with
 * several containments switch to sequential scans; and the writer that
 * reaches its size limit merges all of it. Measured on 778k entities, the
 * direct insert adds about 0.2 ms to a stitch, against about 8 ms for the
 * search rows of the same entity.
 *
 * Other databases keep using the search table only.
 */

/** @param {import('knex').Knex} knex */
exports.up = async function up(knex) {
  if (knex.client.config.client !== 'pg') {
    return;
  }

  // Bound the wait for writers on final_entities. Knex may run subsequent
  // migrations in this transaction, so restore the caller's setting below.
  const {
    rows: [settings],
  } = await knex.raw('SHOW lock_timeout');
  await knex.raw("SET LOCAL lock_timeout = '5s'");
  await knex.schema.createTable('search_documents', table => {
    table.comment(
      'The search index of each published entity as one document, for the document query engine',
    );
    table
      .string('entity_id')
      .primary()
      .notNullable()
      .references('entity_id')
      .inTable('final_entities')
      .onDelete('CASCADE')
      .comment('The entity this document belongs to');
    table
      .jsonb('doc')
      .notNullable()
      .comment('Search keys to arrays of values, plus a "?keys" list of keys');
    table
      .integer('doc_version')
      .notNullable()
      .comment('The format version this row was written with');
    table
      .string('hash')
      .notNullable()
      .comment('The final_entities hash of the entity this row was built from');
    for (const column of ['kind', 'spec_type', 'namespace', 'name']) {
      table
        .text(column)
        .notNullable()
        .defaultTo(knex.raw("E'\\x01'"))
        .comment(`The indexed value of ${column}, or \\x01 if it has none`);
    }
  });

  await knex.raw(
    'ALTER TABLE search_documents ALTER COLUMN doc SET STATISTICS 0',
  );
  await knex.raw(`
    ALTER TABLE search_documents SET (
      autovacuum_vacuum_scale_factor = 0.01,
      autovacuum_analyze_scale_factor = 0.01,
      toast.autovacuum_vacuum_scale_factor = 0.01
    )
  `);
  await knex.raw(
    'CREATE INDEX search_documents_doc_idx ON search_documents USING gin (doc jsonb_path_ops) WITH (fastupdate = off)',
  );
  await knex.raw(
    'CREATE INDEX search_documents_kind_type_name_idx ON search_documents (kind, spec_type, name, entity_id)',
  );
  await knex.raw(
    'CREATE INDEX search_documents_name_idx ON search_documents (name, entity_id)',
  );
  await knex.raw(
    'CREATE STATISTICS search_documents_kind_type_stats (dependencies, ndistinct, mcv) ON kind, spec_type FROM search_documents',
  );
  await knex.raw(`
    CREATE FUNCTION search_documents_invalidate() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path FROM CURRENT
    AS $$
    BEGIN
      DELETE FROM search_documents
      WHERE entity_id = NEW.entity_id
        AND (NEW.final_entity IS NULL OR hash IS DISTINCT FROM NEW.hash);
      RETURN NULL;
    END
    $$
  `);
  await knex.raw(`
    CREATE TRIGGER search_documents_invalidate
    AFTER UPDATE OF hash, final_entity ON final_entities
    FOR EACH ROW
    WHEN (OLD.hash IS DISTINCT FROM NEW.hash
          OR (NEW.final_entity IS NULL AND OLD.final_entity IS NOT NULL))
    EXECUTE FUNCTION search_documents_invalidate()
  `);
  await knex.raw("SELECT set_config('lock_timeout', ?, true)", [
    settings.lock_timeout,
  ]);
};

/** @param {import('knex').Knex} knex */
exports.down = async function down(knex) {
  if (knex.client.config.client !== 'pg') {
    return;
  }
  await knex.raw(
    'DROP TRIGGER IF EXISTS search_documents_invalidate ON final_entities',
  );
  await knex.raw('DROP FUNCTION IF EXISTS search_documents_invalidate()');
  await knex.schema.dropTable('search_documents');
};
