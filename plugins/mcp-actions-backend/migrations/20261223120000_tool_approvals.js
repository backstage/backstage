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
 * @param {import('knex').Knex} knex
 */
exports.up = async function up(knex) {
  await knex.schema.createTable('tool_approvals', table => {
    table.comment('MCP tool calls that need approval by a user');
    table.string('id').primary().comment('Random ID of the approval');
    table
      .string('user_entity_ref')
      .notNullable()
      .comment('The user that the call runs as, and who must approve it');
    table
      .text('client_id')
      .notNullable()
      .comment('OAuth client ID of the MCP client that made the call');
    table.text('server_name').notNullable().comment('Name of the MCP server');
    table.text('tool_name').notNullable().comment('Name of the MCP tool');
    table.text('input').notNullable().comment('JSON encoded tool arguments');
    table
      .string('call_hash')
      .notNullable()
      .index()
      .comment('Hash of the user, client, action and arguments');
    table
      .string('status')
      .notNullable()
      .comment('One of pending, approved or declined');
    table
      .text('challenge')
      .comment('The most recent WebAuthn challenge issued for this approval');
    table
      .timestamp('expires_at')
      .notNullable()
      .comment('When the approval stops being valid');
  });

  await knex.schema.createTable('passkeys', table => {
    table.comment('The passkey that each user approves tool calls with');
    table
      .string('user_entity_ref')
      .primary()
      .comment('The user that owns the passkey');
    table.text('credential_id').notNullable().comment('WebAuthn credential ID');
    table
      .text('public_key')
      .notNullable()
      .comment('Base64url encoded public key');
    table
      .bigInteger('counter')
      .notNullable()
      .comment('Last seen signature counter');
  });
};

/**
 * @param {import('knex').Knex} knex
 */
exports.down = async function down(knex) {
  await knex.schema.dropTable('passkeys');
  await knex.schema.dropTable('tool_approvals');
};
