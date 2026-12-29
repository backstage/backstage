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

exports.up = async function up(knex) {
  await knex.schema.alterTable('tasks', table => {
    table.integer('attempt').notNullable().defaultTo(1);
  });
  await knex.schema.createTable('task_suspensions', table => {
    table.uuid('id').primary();
    table
      .uuid('task_id')
      .notNullable()
      .references('id')
      .inTable('tasks')
      .onDelete('CASCADE');
    table.integer('attempt').notNullable();
    table.string('key').notNullable();
    table.string('step_id').notNullable();
    table.string('replaces');
    table.text('reason');
    table.text('resume_on', 'longtext').notNullable();
    table.text('policy_context');
    table.timestamp('created_at').notNullable().defaultTo(knex.fn.now());
    table.bigInteger('expires_at').notNullable();
    table.timestamp('consumed_at');
    table.string('outcome');
    table.string('trigger_id');
    table.text('payload', 'longtext');
    table.text('resumed_by');
    table.unique(['task_id', 'key', 'attempt']);
    table.index(['consumed_at', 'expires_at']);
  });
  await knex.schema.createTable('task_suspension_principals', table => {
    table
      .uuid('suspension_id')
      .notNullable()
      .references('id')
      .inTable('task_suspensions')
      .onDelete('CASCADE');
    table.string('trigger_id').notNullable();
    table.string('entity_ref').notNullable();
    table.index(['entity_ref']);
    table.primary(['suspension_id', 'trigger_id', 'entity_ref']);
  });
};

exports.down = async function down(knex) {
  if (await knex('tasks').where('status', 'waiting').first()) {
    throw new Error(
      'Resume or cancel waiting tasks before removing suspension storage',
    );
  }
  await knex.schema.dropTable('task_suspension_principals');
  await knex.schema.dropTable('task_suspensions');
  await knex.schema.alterTable('tasks', table => table.dropColumn('attempt'));
};
