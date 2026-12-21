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

const INDEX_NAME = 'locations_type_target_uniq';

/**
 * Makes each location type and target unique.
 *
 * Targets are text, which Postgres and MySQL can't put in a unique index in
 * full, so they get a hash column that the database maintains itself. Since
 * it's generated, instances that run older code during a rollout keep working
 * and are still held to the constraint. SQLite has no such limit, and no md5
 * function, so it indexes the target directly.
 *
 * Duplicates that were registered concurrently before this keep the row with
 * the lowest ID. Their entity refs were all derived from the type and target,
 * so the Location entity stays the same.
 *
 * @param {import('knex').Knex} knex
 */
exports.up = async function up(knex) {
  const rows = await knex('locations')
    .select('id', 'type', 'target')
    .orderBy('id', 'asc');
  const seen = new Set();
  const duplicateIds = [];
  for (const row of rows) {
    const key = JSON.stringify([row.type, row.target]);
    if (seen.has(key)) {
      duplicateIds.push(row.id);
    } else {
      seen.add(key);
    }
  }
  for (let i = 0; i < duplicateIds.length; i += 100) {
    await knex('locations')
      .whereIn('id', duplicateIds.slice(i, i + 100))
      .delete();
  }

  const client = knex.client.config.client;
  if (client.includes('pg')) {
    await knex.raw(
      'ALTER TABLE locations ADD COLUMN target_hash text GENERATED ALWAYS AS (md5(target)) STORED',
    );
    await knex.raw(
      `COMMENT ON COLUMN locations.target_hash IS 'The md5 hex digest of the target, for uniqueness'`,
    );
  } else if (client.includes('mysql')) {
    await knex.raw(
      `ALTER TABLE locations ADD COLUMN target_hash char(32) GENERATED ALWAYS AS (md5(target)) STORED COMMENT 'The md5 hex digest of the target, for uniqueness'`,
    );
  }

  await knex.schema.alterTable('locations', table => {
    table.unique(
      client.includes('sqlite') ? ['type', 'target'] : ['type', 'target_hash'],
      { indexName: INDEX_NAME },
    );
  });
};

/** @param {import('knex').Knex} knex */
exports.down = async function down(knex) {
  await knex.schema.alterTable('locations', table => {
    table.dropUnique([], INDEX_NAME);
  });
  if (await knex.schema.hasColumn('locations', 'target_hash')) {
    await knex.schema.alterTable('locations', table => {
      table.dropColumn('target_hash');
    });
  }
};
