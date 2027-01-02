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
  const client = knex.client.config.client;
  // The bucket handoff already dropped both legacy foreign keys to entity_ref.
  if (client.includes('mysql')) {
    // Keep the prefix for child lookups, but distinguish keys beyond it. The
    // full index fits InnoDB: (8 + 255 + 240 + 255) * 4 + 32 = 3064 bytes.
    await knex.raw(`ALTER TABLE refresh_state
      ADD COLUMN source_key_digest BINARY(32)
        GENERATED ALWAYS AS (UNHEX(SHA2(source_key, 256))) STORED,
      DROP INDEX refresh_state_bucket_uniq,
      ADD UNIQUE INDEX refresh_state_bucket_uniq
        (source_type, source_key(255), bucket, entity_ref, source_key_digest),
      ADD INDEX refresh_state_entity_ref_idx (entity_ref),
      DROP INDEX refresh_state_entity_ref_uniq`);
    return;
  }

  if (client === 'pg') await knex.raw("SET LOCAL lock_timeout = '5s'");
  await knex.raw(
    'CREATE INDEX refresh_state_entity_ref_idx ON refresh_state (entity_ref)',
  );
  await knex.raw(
    client === 'pg'
      ? 'ALTER TABLE refresh_state DROP CONSTRAINT refresh_state_entity_ref_uniq'
      : 'DROP INDEX refresh_state_entity_ref_uniq',
  );
};

/** @param {import('knex').Knex} knex */
exports.down = async knex => {
  if (knex.client.config.client !== 'pg') {
    throw new Error(
      'Restore a consistent backup to undo the candidate migration',
    );
  }
  await knex.raw("SET LOCAL lock_timeout = '5s'");
  await knex.raw('LOCK TABLE refresh_state IN ACCESS EXCLUSIVE MODE');
  const duplicate = await knex('refresh_state')
    .groupBy('entity_ref')
    .havingRaw('count(*) > 1')
    .first('entity_ref');
  if (duplicate) {
    throw new Error(
      `Cannot restore global uniqueness: multiple candidates for ${duplicate.entity_ref}`,
    );
  }
  await knex.raw(`ALTER TABLE refresh_state
    ADD CONSTRAINT refresh_state_entity_ref_uniq UNIQUE (entity_ref)`);
  await knex.raw('DROP INDEX refresh_state_entity_ref_idx');
};
