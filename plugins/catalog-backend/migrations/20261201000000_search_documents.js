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
 * Adds the search_documents table on PostgreSQL: one row per published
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
 * - `hash` is the final_entities hash the row was built from. A row whose
 *   hash differs from the entity's is stale, for example because an older
 *   version of the catalog published the entity during a rolling deployment,
 *   or while the feature was disabled, and the background task rewrites it.
 *
 * Other databases keep using the search table only.
 */

/** @param {import('knex').Knex} knex */
exports.up = async function up(knex) {
  if (knex.client.config.client !== 'pg') {
    return;
  }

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
  await knex.raw(
    'CREATE INDEX search_documents_doc_idx ON search_documents USING gin (doc jsonb_path_ops)',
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
};

/** @param {import('knex').Knex} knex */
exports.down = async function down(knex) {
  if (knex.client.config.client !== 'pg') {
    return;
  }
  await knex.schema.dropTable('search_documents');
};
