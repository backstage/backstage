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
  if (knex.client.config.client === 'pg')
    await knex.raw("SET LOCAL lock_timeout = '5s'");
  // MySQL may have committed the column before a failed trigger replacement.
  if (!(await knex.schema.hasColumn('stitch_queue', 'pending'))) {
    await knex.schema.alterTable('stitch_queue', table => {
      table.boolean('pending').notNullable().defaultTo(true);
    });
  }
  // No old lease or backoff should delay outstanding work at cutover.
  await knex('stitch_queue').update({
    pending: true,
    failure_count: 0,
    next_stitch_at: knex.fn.now(),
  });
  await replaceTrigger(knex, true);
};

/** @param {import('knex').Knex} knex */
exports.down = async knex => {
  if (knex.client.config.client === 'pg')
    await knex.raw("SET LOCAL lock_timeout = '5s'");
  await replaceTrigger(knex, false);
  await knex.raw('ALTER TABLE stitch_queue DROP COLUMN pending');
};

/**
 * @param {import('knex').Knex} knex
 * @param {boolean} pending
 */
async function replaceTrigger(knex, pending) {
  const client = knex.client.config.client;
  if (client === 'pg') {
    const assignment = pending
      ? 'pending = TRUE'
      : 'stitch_ticket = EXCLUDED.stitch_ticket';
    const predicate = pending ? ' WHERE NOT stitch_queue.pending' : '';
    await knex.raw(`
      CREATE OR REPLACE FUNCTION catalog_enqueue_stitch_for_deleted_refresh_state()
      RETURNS trigger LANGUAGE plpgsql
      SET search_path FROM CURRENT
      AS $$
      BEGIN
        WITH withdrawn AS (
          UPDATE refresh_state AS child
          SET orphan = true, next_update_at = CURRENT_TIMESTAMP,
              processing_revision = child.processing_revision + 1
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
          ${assignment}, failure_count = 0,
          next_stitch_at = CASE WHEN stitch_queue.failure_count > 0
            THEN LEAST(stitch_queue.next_stitch_at, EXCLUDED.next_stitch_at)
            ELSE stitch_queue.next_stitch_at END${predicate};
        RETURN NULL;
      END $$`);
    return;
  }

  await knex.raw('DROP TRIGGER IF EXISTS refresh_state_stitch_enqueue');
  if (client.includes('mysql')) {
    const updates = pending
      ? 'pending = TRUE, failure_count = 0'
      : 'stitch_ticket = VALUES(stitch_ticket), failure_count = 0';
    await knex.raw(`
      CREATE TRIGGER refresh_state_stitch_enqueue
      AFTER DELETE ON refresh_state FOR EACH ROW
      INSERT INTO stitch_queue (entity_ref, stitch_ticket, failure_count, next_stitch_at)
      VALUES (OLD.entity_ref, UUID(), 0, CURRENT_TIMESTAMP)
      ON DUPLICATE KEY UPDATE ${updates}`);
    return;
  }

  const updates = pending
    ? 'pending = TRUE, failure_count = 0 WHERE NOT stitch_queue.pending'
    : 'stitch_ticket = excluded.stitch_ticket, failure_count = 0';
  await knex.raw(`
    CREATE TRIGGER refresh_state_stitch_enqueue
    AFTER DELETE ON refresh_state FOR EACH ROW
    BEGIN
      INSERT INTO stitch_queue (entity_ref, stitch_ticket, failure_count, next_stitch_at)
      VALUES (OLD.entity_ref, lower(hex(randomblob(16))), 0, CURRENT_TIMESTAMP)
      ON CONFLICT (entity_ref) DO UPDATE SET ${updates};
    END`);
}
