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

/** @param {import('knex').Knex} knex */
exports.up = async function up(knex) {
  if (knex.client.config.client !== 'pg') return;
  await knex.raw("SET LOCAL lock_timeout = '5s'");
  // Existing rows may be actively leased, even with a positive failure count.
  await knex.raw(
    `ALTER TABLE stitch_queue ADD COLUMN retry_pending boolean NOT NULL DEFAULT false`,
  );
  // Both application enqueues and the deletion trigger reset failure_count.
  // Claims retain it and replace the deadline. Observe both here so that
  // older workers also clear the flag when claiming during a rolling upgrade.
  await knex.raw(`
    CREATE FUNCTION stitch_queue_track_retry() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF OLD.retry_pending AND NEW.failure_count = 0 THEN
        NEW.next_stitch_at := LEAST(OLD.next_stitch_at, CURRENT_TIMESTAMP);
      END IF;
      NEW.retry_pending := NEW.failure_count > OLD.failure_count;
      RETURN NEW;
    END
    $$`);
  await knex.raw(`
    CREATE TRIGGER stitch_queue_track_retry
    BEFORE UPDATE ON stitch_queue FOR EACH ROW
    WHEN (OLD.retry_pending OR NEW.failure_count > OLD.failure_count)
    EXECUTE FUNCTION stitch_queue_track_retry()`);
};

/** @param {import('knex').Knex} knex */
exports.down = async function down(knex) {
  if (knex.client.config.client !== 'pg') return;
  await knex.raw("SET LOCAL lock_timeout = '5s'");
  await knex.raw('DROP TRIGGER stitch_queue_track_retry ON stitch_queue');
  await knex.raw('DROP FUNCTION stitch_queue_track_retry()');
  await knex.raw('ALTER TABLE stitch_queue DROP COLUMN retry_pending');
};
