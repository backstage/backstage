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

/** @param {import('knex').Knex} knex */
exports.up = async knex => {
  await replaceEnqueueFunction(knex, { wakeRetries: true });
};

/** @param {import('knex').Knex} knex */
exports.down = async knex => {
  await replaceEnqueueFunction(knex, { wakeRetries: false });
};

/**
 * @param {import('knex').Knex} knex
 * @param {{ wakeRetries: boolean }} options
 */
async function replaceEnqueueFunction(knex, { wakeRetries }) {
  if (knex.client.config.client !== 'pg') {
    return;
  }
  const updates = [
    'stitch_ticket = EXCLUDED.stitch_ticket',
    'failure_count = 0',
  ];
  if (wakeRetries) {
    updates.push(`next_stitch_at = CASE WHEN stitch_queue.failure_count > 0
              THEN LEAST(stitch_queue.next_stitch_at, EXCLUDED.next_stitch_at)
              ELSE stitch_queue.next_stitch_at END`);
  }
  await knex.raw(`
    CREATE OR REPLACE FUNCTION catalog_enqueue_stitch_for_deleted_refresh_state()
    RETURNS trigger LANGUAGE plpgsql
    SET search_path FROM CURRENT
    AS $$
    BEGIN
      INSERT INTO stitch_queue (entity_ref, stitch_ticket, failure_count, next_stitch_at)
      SELECT entity_ref, gen_random_uuid()::text, 0, CURRENT_TIMESTAMP
      FROM deleted_rows
      ORDER BY entity_ref
      ON CONFLICT (entity_ref) DO UPDATE
        SET ${updates.join(',\n            ')};
      RETURN NULL;
    END $$
  `);
}
