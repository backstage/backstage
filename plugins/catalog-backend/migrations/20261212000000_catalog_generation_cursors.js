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
  if (!(await knex.schema.hasTable('catalog_generation_cursors'))) {
    await knex.schema.createTable('catalog_generation_cursors', table => {
      table.comment(
        'Positions of internal readers of catalog publication generations',
      );
      table
        .string('name')
        .primary()
        .notNullable()
        .comment('Fixed name of the internal reader');
      table
        .bigInteger('generation')
        .notNullable()
        .comment('The highest generation that the reader has handled');
      table
        .dateTime('updated_at')
        .notNullable()
        .defaultTo(knex.fn.now())
        .comment('When the position last moved');
      table
        .integer('failure_count')
        .notNullable()
        .defaultTo(0)
        .comment(
          'How many times in a row the reader failed to handle changes, used for backing off',
        );
    });
  }
};

/** @param {import('knex').Knex} knex */
exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('catalog_generation_cursors');
};
