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
  if (await knex.schema.hasColumn('refresh_state', 'processing_revision')) {
    return;
  }

  // This runs during startup. A constant default avoids a backfill on
  // PostgreSQL 11+ and SQLite. Don't let MySQL fall back to a table copy.
  if (knex.client.config.client.includes('mysql')) {
    await knex.raw(
      'ALTER TABLE refresh_state ADD COLUMN processing_revision BIGINT NOT NULL DEFAULT 0, ALGORITHM=INSTANT',
    );
    return;
  }

  await knex.transaction(async tx => {
    if (tx.client.config.client === 'pg') {
      await tx.raw("SET LOCAL lock_timeout = '5s'");
    }
    await tx.schema.alterTable('refresh_state', table => {
      table.bigInteger('processing_revision').notNullable().defaultTo(0);
    });
  });
};

/** @param {import('knex').Knex} knex */
exports.down = async function down(knex) {
  if (await knex.schema.hasColumn('refresh_state', 'processing_revision')) {
    await knex.raw('ALTER TABLE refresh_state DROP COLUMN processing_revision');
  }
};

exports.config = { transaction: false };
