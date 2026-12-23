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
 * Removes all but the row with the lowest ID for each type and target.
 *
 * @param {import('knex').Knex} knex
 */
async function removeDuplicates(knex) {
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
  const isMysql = knex.client.config.client.includes('mysql');
  for (let i = 0; i < duplicateIds.length; i += 100) {
    const ids = duplicateIds.slice(i, i + 100);
    if (isMysql) {
      // Older instances can still change rows here, so only delete a row
      // that still has a lower ID duplicate at the time of the delete.
      await knex.raw(
        `DELETE d FROM locations d
         JOIN locations k
           ON k.type = d.type
          AND k.target_hash = d.target_hash
          AND k.target = d.target
          AND k.id < d.id
         WHERE d.id IN (${ids.map(() => '?').join(', ')})`,
        ids,
      );
    } else {
      await knex('locations').whereIn('id', ids).delete();
    }
  }
}

/**
 * Makes each location type and target unique.
 *
 * Targets are text, which Postgres and MySQL can't put in a unique index in
 * full, so they get a hash column that the database maintains itself. Since
 * it's generated, instances that run older code during a rollout keep working
 * and are still held to the constraint. SQLite has no such limit, and no md5
 * function, so it indexes the target directly. MySQL compares types
 * case-insensitively and ignoring trailing spaces by default, so the type
 * column is made exact there, like on the other databases. The hash is taken
 * over the target as UTF-8, whatever the column's character set.
 *
 * Duplicates that were registered concurrently before this keep the row with
 * the lowest ID. Their entity refs were all derived from the type and target,
 * so the Location entity stays the same. Postgres runs this in a transaction
 * that locks the locations table until the index exists. MySQL commits each
 * schema change, so it instead removes duplicates again and retries if older
 * instances register one in between, and skips the steps that already ran.
 *
 * @param {import('knex').Knex} knex
 */
exports.up = async function up(knex) {
  const client = knex.client.config.client;

  if (client.includes('pg')) {
    await knex.raw('LOCK TABLE locations IN ACCESS EXCLUSIVE MODE');
    await knex.raw(
      'ALTER TABLE locations ADD COLUMN target_hash text GENERATED ALWAYS AS (md5(target)) STORED',
    );
    await knex.raw(
      `COMMENT ON COLUMN locations.target_hash IS 'The md5 hex digest of the target, for uniqueness'`,
    );
  } else if (client.includes('mysql')) {
    await knex.raw(
      'ALTER TABLE locations MODIFY type varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin NOT NULL',
    );
    if (!(await knex.schema.hasColumn('locations', 'target_hash'))) {
      await knex.raw(
        `ALTER TABLE locations ADD COLUMN target_hash char(32) GENERATED ALWAYS AS (md5(CONVERT(target USING utf8mb4))) STORED COMMENT 'The md5 hex digest of the target, for uniqueness'`,
      );
    }
  }

  if (client.includes('mysql')) {
    const [indexes] = await knex.raw(
      'SHOW INDEX FROM locations WHERE Key_name = ?',
      [INDEX_NAME],
    );
    if (indexes.length > 0) {
      return;
    }
  }

  for (let attempt = 1; ; attempt++) {
    await removeDuplicates(knex);
    try {
      await knex.schema.alterTable('locations', table => {
        table.unique(
          client.includes('sqlite')
            ? ['type', 'target']
            : ['type', 'target_hash'],
          { indexName: INDEX_NAME },
        );
      });
      return;
    } catch (error) {
      if (attempt >= 3 || error?.code !== 'ER_DUP_ENTRY') {
        throw error;
      }
    }
  }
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
  if (knex.client.config.client.includes('mysql')) {
    await knex.raw('ALTER TABLE locations MODIFY type varchar(255) NOT NULL');
  }
};
