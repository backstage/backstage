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
  if (pg) await knex.raw("SET LOCAL lock_timeout = '5s'");

  // The MySQL source_key prefix is safe only while entity_ref is globally
  // unique. Use the full source identity before allowing multiple candidates.
  await knex.raw(`CREATE UNIQUE INDEX refresh_state_bucket_uniq
    ON refresh_state (source_type, ${
      mysql ? 'source_key(255)' : 'source_key'
    }, bucket, entity_ref)`);
  // Cleanup locks candidates in ID order. MySQL has no partial indexes.
  await knex.raw(
    mysql
      ? 'CREATE INDEX refresh_state_orphan_idx ON refresh_state (orphan, entity_id)'
      : 'CREATE INDEX refresh_state_orphan_idx ON refresh_state (entity_id) WHERE orphan = TRUE',
  );
  if (pg) {
    await knex.raw(`ALTER TABLE refresh_state ALTER COLUMN source_type SET NOT NULL,
      ALTER COLUMN source_key SET NOT NULL`);
    await knex.raw(
      'ALTER TABLE refresh_state DROP CONSTRAINT bucket_owner_present',
    );
    await knex.raw('LOCK TABLE stitch_queue IN EXCLUSIVE MODE');
    // Older unprocessed-entities modules delete directly by ID. They do not
    // withdraw the deleted candidate's assertions through the catalog writer.
    await knex.raw(`
      CREATE OR REPLACE FUNCTION catalog_enqueue_stitch_for_deleted_refresh_state()
      RETURNS trigger LANGUAGE plpgsql
      SET search_path FROM CURRENT
      AS $$
      BEGIN
        WITH withdrawn AS (
          UPDATE refresh_state AS child
          SET orphan = true
          FROM deleted_rows AS parent
          WHERE child.source_type = 'entity' AND child.source_key = parent.entity_id
            AND NOT child.orphan
          RETURNING child.entity_ref
        ), affected AS (
          SELECT entity_ref FROM deleted_rows UNION SELECT entity_ref FROM withdrawn
        )
        INSERT INTO stitch_queue (entity_ref, stitch_ticket, failure_count, next_stitch_at)
        SELECT entity_ref, gen_random_uuid()::text, 0, CURRENT_TIMESTAMP
        FROM affected ORDER BY entity_ref
        ON CONFLICT (entity_ref) DO UPDATE SET
          stitch_ticket = EXCLUDED.stitch_ticket, failure_count = 0,
          next_stitch_at = CASE WHEN stitch_queue.failure_count > 0
            THEN LEAST(stitch_queue.next_stitch_at, EXCLUDED.next_stitch_at)
            ELSE stitch_queue.next_stitch_at END;
        RETURN NULL;
      END $$`);
  }
  let ticket = 'lower(hex(randomblob(16)))';
  if (pg) ticket = 'gen_random_uuid()::text';
  if (mysql) ticket = 'UUID()';
  await knex.raw(`UPDATE stitch_queue SET stitch_ticket = ${ticket},
    next_stitch_at = CURRENT_TIMESTAMP`);
  // A retained orphan can keep its last good publication through repeated
  // processing failures. Reconcile its annotation even without a queued stitch.
  await knex.raw(`INSERT INTO stitch_queue (entity_ref, stitch_ticket, next_stitch_at)
    SELECT r.entity_ref, ${ticket}, CURRENT_TIMESTAMP
    FROM refresh_state r JOIN final_entities f ON f.entity_ref = r.entity_ref
    LEFT JOIN stitch_queue q ON q.entity_ref = r.entity_ref
    WHERE r.orphan = TRUE AND f.final_entity IS NOT NULL AND q.entity_ref IS NULL`);
  await knex.schema.dropTable('refresh_state_references_legacy');
  if (pg) {
    await knex.raw('DROP TRIGGER catalog_bucket_guard ON refresh_state');
    await knex.raw('DROP TRIGGER catalog_bucket_guard ON locations_migrating');
    await knex.raw('DROP FUNCTION catalog_bucket_guard()');
  }
  await knex.schema.renameTable('locations_migrating', 'locations');
};

/** @param {import('knex').Knex} knex */
exports.down = async knex => {
  if (knex.client.config.client !== 'pg') {
    throw new Error('Restore a consistent backup to undo the bucket migration');
  }
  await knex.raw('LOCK TABLE refresh_state IN ACCESS EXCLUSIVE MODE');
  if (await knex('refresh_state').first('entity_id')) {
    throw new Error(
      'Cannot reconstruct legacy ownership; restore a consistent backup',
    );
  }
  // Only an empty catalog can return to the pre-handoff schema losslessly.
  await knex.raw(`
    ALTER TABLE locations RENAME TO locations_migrating;
    CREATE TABLE refresh_state_references (
      id bigserial PRIMARY KEY, source_key text,
      source_entity_ref text REFERENCES refresh_state(entity_ref) ON DELETE CASCADE,
      target_entity_ref text NOT NULL REFERENCES refresh_state(entity_ref) ON DELETE CASCADE
    );
    CREATE INDEX refresh_state_references_source_key_idx ON refresh_state_references(source_key);
    CREATE INDEX refresh_state_references_source_entity_ref_idx ON refresh_state_references(source_entity_ref);
    CREATE INDEX refresh_state_references_target_entity_ref_idx ON refresh_state_references(target_entity_ref);
    ALTER TABLE refresh_state_references RENAME TO refresh_state_references_legacy;
    DROP INDEX refresh_state_orphan_idx;
    DROP INDEX refresh_state_bucket_uniq;
    ALTER TABLE refresh_state ALTER COLUMN source_type DROP NOT NULL,
      ALTER COLUMN source_key DROP NOT NULL,
      ADD CONSTRAINT bucket_owner_present CHECK (source_type IS NOT NULL AND source_key IS NOT NULL);
  `);
  await require('./20261226000000_wake_stitch_retries').up(knex);
  await require('./20261228000000_bucket_fence').installGuard(knex);
};
