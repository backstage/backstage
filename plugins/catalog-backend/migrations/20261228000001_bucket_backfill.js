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
  if (client === 'pg') {
    await knex.raw("SET LOCAL lock_timeout = '5s'");
    await knex.raw("SET LOCAL backstage.catalog_migration = 'buckets'");
  }
  if (client.includes('mysql')) {
    await knex.raw(`UPDATE refresh_state AS r JOIN catalog_bucket_conversion AS b
      ON r.entity_id = b.entity_id SET r.source_type = b.source_type,
      r.source_key = b.source_key, r.orphan = (b.source_type = 'unknown'),
      r.ancestor_chain = b.ancestor_chain`);
    // MODIFY replaces the whole column definition, including its collation.
    await knex.raw(`ALTER TABLE refresh_state
      MODIFY source_type VARCHAR(8) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin NOT NULL,
      MODIFY source_key TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin NOT NULL`);
  } else {
    await knex.raw(`UPDATE refresh_state AS r SET
      source_type = b.source_type, source_key = b.source_key,
      orphan = (b.source_type = 'unknown'), ancestor_chain = b.ancestor_chain
      FROM catalog_bucket_conversion AS b WHERE r.entity_id = b.entity_id`);
    if (client === 'pg') {
      await knex.raw(
        'ALTER TABLE refresh_state VALIDATE CONSTRAINT bucket_owner_present',
      );
      // The new columns are populated on every row and ownership is highly
      // skewed. Collect statistics before writers resume, not at autovacuum.
      await knex.raw('ANALYZE refresh_state');
    } else {
      // Native SQLite ALTER preserves incoming cascades and the delete trigger.
      await knex.raw(
        'ALTER TABLE refresh_state ALTER COLUMN source_type SET NOT NULL',
      );
      await knex.raw(
        'ALTER TABLE refresh_state ALTER COLUMN source_key SET NOT NULL',
      );
    }
  }
  await knex.schema.dropTable('catalog_bucket_conversion');
};

/** @param {import('knex').Knex} knex */
exports.down = async knex => {
  if (knex.client.config.client !== 'pg') {
    throw new Error('Restore a consistent backup to undo the bucket migration');
  }
  await knex.raw(`CREATE TABLE catalog_bucket_conversion AS
    SELECT entity_id, source_type::text, source_key, ancestor_chain FROM refresh_state`);
};
