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
  if (!(await knex.schema.hasTable('entity_change_subscriptions'))) {
    await knex.schema.createTable('entity_change_subscriptions', table => {
      table.comment('Persistent subscriptions to entity changes');
      const owner = table
        .string('owner')
        .notNullable()
        .comment('The principal that created the subscription');
      const subscriptionId = table
        .string('subscription_id')
        .notNullable()
        .comment('ID of the subscription, unique for each owner');
      // Both must match exactly, also on MySQL where the default collation
      // ignores case, and where utf8mb4_bin ignores trailing spaces
      if (knex.client.config.client.includes('mysql')) {
        owner.collate('utf8mb4_0900_bin');
        subscriptionId.collate('utf8mb4_0900_bin');
      }
      table.primary(['owner', 'subscription_id']);
      table
        .string('instance_id')
        .notNullable()
        .unique()
        .comment(
          'Random ID of this instance of the subscription, which changes if it is deleted and created again',
        );
      table
        .dateTime('created_at')
        .notNullable()
        .defaultTo(knex.fn.now())
        .comment('When the subscription was created');
      table
        .dateTime('active_at')
        .notNullable()
        .defaultTo(knex.fn.now())
        .comment('When a client last used the subscription');
      table
        .string('state')
        .notNullable()
        .comment('Either idle, or waiting for a batch to be acknowledged');
      table
        .string('ack_id')
        .nullable()
        .comment('The ID that acknowledges the batch that was last sent');
      table
        .dateTime('ack_timeout_at')
        .nullable()
        .comment('When the batch that was last sent may be sent again');
      table
        .bigInteger('last_sent_generation')
        .notNullable()
        .comment('The position after the batch that was last sent');
      table
        .string('last_sent_entity_ref')
        .nullable()
        .comment(
          'The entity ref within last_sent_generation that the batch that was last sent ended at, or null if it covered the whole generation',
        );
      table
        .bigInteger('last_acknowledged_generation')
        .notNullable()
        .comment('The position after the last acknowledged batch');
      table
        .string('last_acknowledged_entity_ref')
        .nullable()
        .comment(
          'The entity ref within last_acknowledged_generation that the acknowledged position is at, or null if it covers the whole generation',
        );
      table
        .text('entity_refs')
        .nullable()
        .comment(
          'JSON array of entity refs to limit reads to, or null for all',
        );
    });
  }
};

/** @param {import('knex').Knex} knex */
exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('entity_change_subscriptions');
};
