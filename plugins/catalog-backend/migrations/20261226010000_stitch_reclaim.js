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
  // Existing rows could already have a publisher in flight. Only newly
  // inserted requests are known to have no previous claimant.
  await knex.raw(
    'ALTER TABLE stitch_queue ADD COLUMN previously_claimed boolean NOT NULL DEFAULT true',
  );
  await knex.raw(
    'ALTER TABLE stitch_queue ALTER COLUMN previously_claimed SET DEFAULT false',
  );
  // Older workers also write the deadline when claiming. Use UPDATE OF
  // rather than comparing timestamps, since the lease may have zero duration.
  await knex.raw(`
    CREATE FUNCTION stitch_queue_mark_claimed() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      NEW.previously_claimed := true;
      RETURN NEW;
    END
    $$`);
  await knex.raw(`
    CREATE TRIGGER stitch_queue_mark_claimed
    BEFORE UPDATE OF next_stitch_at ON stitch_queue FOR EACH ROW
    WHEN (NOT OLD.previously_claimed)
    EXECUTE FUNCTION stitch_queue_mark_claimed();
  `);
};

/** @param {import('knex').Knex} knex */
exports.down = async function down(knex) {
  if (knex.client.config.client !== 'pg') return;
  await knex.raw("SET LOCAL lock_timeout = '5s'");
  await knex.raw('DROP TRIGGER stitch_queue_mark_claimed ON stitch_queue');
  await knex.raw('DROP FUNCTION stitch_queue_mark_claimed()');
  await knex.raw('ALTER TABLE stitch_queue DROP COLUMN previously_claimed');
};
