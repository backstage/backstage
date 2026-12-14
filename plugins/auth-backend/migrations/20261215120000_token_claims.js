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

/**
 * Store the additional token claims of the user for OAuth authorization
 * sessions and offline sessions, so that they can be included in the tokens
 * issued for them.
 *
 * @param {import('knex').Knex} knex
 */
exports.up = async function up(knex) {
  await knex.schema.alterTable('oauth_authorization_sessions', table => {
    table
      .text('token_claims', 'longtext')
      .nullable()
      .comment('Additional token claims of the user, JSON serialized');
  });
  await knex.schema.alterTable('offline_sessions', table => {
    table
      .text('token_claims', 'longtext')
      .nullable()
      .comment('Additional token claims of the user, JSON serialized');
  });
};

/**
 * @param {import('knex').Knex} knex
 */
exports.down = async function down(knex) {
  await knex.schema.alterTable('offline_sessions', table => {
    table.dropColumn('token_claims');
  });
  await knex.schema.alterTable('oauth_authorization_sessions', table => {
    table.dropColumn('token_claims');
  });
};
