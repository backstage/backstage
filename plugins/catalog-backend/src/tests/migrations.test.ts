/*
 * Copyright 2022 The Backstage Authors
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

import { Knex } from 'knex';
import { TestDatabases } from '@backstage/backend-test-utils';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { applyDatabaseMigrations } from '../database/migrations';

const migrationsDir = `${__dirname}/../../migrations`;
const migrationsFiles = fs.readdirSync(migrationsDir).sort();

async function migrateUpOnce(knex: Knex): Promise<void> {
  await knex.migrate.up({ directory: migrationsDir });
}

async function migrateDownOnce(knex: Knex): Promise<void> {
  await knex.migrate.down({ directory: migrationsDir });
}

async function migrateUntilBefore(knex: Knex, target: string): Promise<void> {
  const index = migrationsFiles.indexOf(target);
  if (index === -1) {
    throw new Error(`Migration ${target} not found`);
  }
  for (let i = 0; i < index; i++) {
    await migrateUpOnce(knex);
  }
}

jest.setTimeout(60_000);

const databases = TestDatabases.create();

it('runs the search entity ID statistics migration without a transaction wrapper', () => {
  const migration = jest.requireActual<{
    config?: { transaction?: boolean };
  }>('../../migrations/20260904000000_fix_search_entity_id_ndistinct');

  expect(migration.config).toEqual({ transaction: false });
});

it('runs the tombstone migration without a transaction wrapper', () => {
  // SQLite can only rebuild final_entities safely outside a transaction.
  const migration = jest.requireActual<{
    config?: { transaction?: boolean };
  }>('../../migrations/20261020000000_final_entity_tombstones');

  expect(migration.config).toEqual({ transaction: false });
});

it('runs the refresh state maintenance migration without a transaction wrapper', () => {
  const migration = jest.requireActual<{
    config?: { transaction?: boolean };
  }>('../../migrations/20260912000000_refresh_state_maintenance');

  expect(migration.config).toEqual({ transaction: false });
});

describe.each(databases.eachSupportedId())('migrations, %p', databaseId => {
  if (databaseId.startsWith('POSTGRES')) {
    it('installs and removes the commit-time generation trigger', async () => {
      const knex = await databases.init(databaseId);
      await migrateUntilBefore(
        knex,
        '20261013000000_final_entity_generations.js',
      );
      const readTrigger = async () => {
        const { rows } = await knex.raw(`
          SELECT t.tgdeferrable, t.tginitdeferred, p.proconfig
          FROM pg_trigger t JOIN pg_proc p ON p.oid = t.tgfoid
          WHERE t.tgrelid = 'final_entities'::regclass
            AND t.tgname = 'final_entities_assign_generation_at_commit'
        `);
        return rows;
      };
      const functions = async () =>
        (
          await knex.raw(
            "SELECT count(*)::int AS n FROM pg_proc WHERE proname = 'final_entities_assign_generation_at_commit'",
          )
        ).rows[0].n;
      await migrateUpOnce(knex);
      const [trigger] = await readTrigger();
      expect(trigger).toMatchObject({
        tgdeferrable: true,
        tginitdeferred: true,
      });
      expect(trigger.proconfig).toEqual([
        expect.stringMatching(/^search_path=/),
      ]);
      await migrateDownOnce(knex);
      expect(await readTrigger()).toEqual([]);
      expect(await functions()).toBe(0);
    });

    it('preserves a prebuilt generation index and repairs an interrupted build', async () => {
      const knex = await databases.init(databaseId);
      await knex.migrate.latest({ directory: migrationsDir });
      const migration = jest.requireActual<{ up: (db: Knex) => Promise<void> }>(
        '../../migrations/20261013000000_final_entity_generations',
      );
      const readIndex = async () => {
        const { rows } = await knex.raw(`
          SELECT c.oid, i.indisvalid, i.indnkeyatts, i.indnatts,
                 pg_get_expr(i.indpred, i.indrelid) AS predicate
          FROM pg_class c JOIN pg_index i ON i.indexrelid = c.oid
          JOIN pg_namespace n ON n.oid = c.relnamespace
          WHERE c.relname = 'final_entities_generation_idx'
            AND n.nspname = current_schema()
        `);
        return rows[0];
      };
      const index = await readIndex();
      expect(index).toMatchObject({
        indisvalid: true,
        indnkeyatts: 1,
        indnatts: 2,
        predicate: '(generation IS NOT NULL)',
      });
      await migration.up(knex);
      expect(await readIndex()).toEqual(index);
      await knex.raw('DROP INDEX CONCURRENTLY final_entities_generation_idx');
      await knex('refresh_state').insert(
        ['one', 'two'].map(id => ({
          source_type: 'provider',
          source_key: 'generation',
          entity_id: id,
          entity_ref: `k:ns/${id}`,
          unprocessed_entity: '{}',
          errors: '[]',
          next_update_at: knex.fn.now(),
          last_discovery_at: knex.fn.now(),
        })),
      );
      await knex('final_entities').insert(
        ['one', 'two'].map(id => ({
          entity_id: id,
          entity_ref: `k:ns/${id}`,
          hash: 'h',
          final_entity: '{}',
        })),
      );
      // Writing only the generation does not fire the allocation trigger,
      // so both rows keep the same value.
      await knex('final_entities').update({ generation: 5 });
      // Failed concurrent uniqueness validation leaves a real invalid index.
      await expect(
        knex.raw(
          'CREATE UNIQUE INDEX CONCURRENTLY final_entities_generation_idx ON final_entities (generation)',
        ),
      ).rejects.toMatchObject({ code: '23505' });
      expect((await readIndex()).indisvalid).toBe(false);
      await migration.up(knex);
      expect(await readIndex()).toMatchObject({
        indisvalid: true,
        indnkeyatts: 1,
        indnatts: 2,
        predicate: '(generation IS NOT NULL)',
      });
    });
  }

  it('adds publication generations without backfilling or resetting existing data', async () => {
    const knex = await databases.init(databaseId);
    await migrateUntilBefore(
      knex,
      '20261013000000_final_entity_generations.js',
    );

    const migration = jest.requireActual<{
      up: (db: Knex) => Promise<void>;
    }>('../../migrations/20261013000000_final_entity_generations');
    await knex('refresh_state').insert({
      entity_id: 'legacy',
      entity_ref: 'k:ns/legacy',
      unprocessed_entity: '{}',
      errors: '[]',
      next_update_at: knex.fn.now(),
      last_discovery_at: knex.fn.now(),
    });
    await knex('final_entities').insert({
      entity_id: 'legacy',
      entity_ref: 'k:ns/legacy',
      hash: 'h',
      final_entity: '{}',
    });
    await knex('search').insert({
      entity_id: 'legacy',
      key: 'kind',
      value: 'k',
    });
    const original = await knex('final_entities');
    const search = await knex('search');
    await migrateUpOnce(knex);
    expect(await knex.schema.hasColumn('final_entities', 'generation')).toBe(
      true,
    );
    expect(await knex('final_entities')).toEqual(
      original.map(row => ({ ...row, generation: null })),
    );
    expect(await knex('search')).toEqual(search);
    await knex('catalog_generation_counter')
      .where('id', 1)
      .update({ generation: '123' });
    await migration.up(knex);
    expect(
      String((await knex('catalog_generation_counter').first()).generation),
    ).toBe('123');
    await migrateDownOnce(knex);
    expect(await knex.schema.hasColumn('final_entities', 'generation')).toBe(
      false,
    );
    expect(await knex.schema.hasTable('catalog_generation_counter')).toBe(
      false,
    );
    expect(await knex('final_entities')).toEqual(original);
    expect(await knex('search')).toEqual(search);
    await migrateUpOnce(knex);
    expect(
      String((await knex('catalog_generation_counter').first()).generation),
    ).toBe('0');
  });

  it('20261228 bucket migrations preserve candidates, ownership and dependent data', async () => {
    const db = await databases.init(databaseId);
    await migrateUntilBefore(db, '20261228000000_bucket_fence.js');
    await db('refresh_state').insert(
      ['a', 'b', 'c', 'd'].map(name => ({
        entity_id: `id-${name}`,
        entity_ref: `k:ns/${name}`,
        unprocessed_entity: '{}',
        errors: '[]',
        next_update_at: new Date(),
        last_discovery_at: new Date(),
      })),
    );
    await db('final_entities').insert({
      entity_id: 'id-c',
      entity_ref: 'k:ns/c',
      hash: 'final',
      final_entity: '{}',
    });
    await db('search').insert({ entity_id: 'id-c', key: 'kind', value: 'k' });
    await db('refresh_state').update({
      unprocessed_hash: 'hash',
      processed_entity: '{}',
      result_hash: 'result',
      processing_revision: 3,
    });
    await db('refresh_keys').insert({ entity_id: 'id-c', key: 'keep' });
    await db('stitch_queue').insert({
      entity_ref: 'k:ns/b',
      stitch_ticket: 'old',
      next_stitch_at: new Date('2090-01-01'),
    });
    const edge = { source_entity_ref: 'k:ns/a', target_entity_ref: 'k:ns/b' };
    await db('refresh_state_references').insert({
      source_key: 'Provider:1',
      target_entity_ref: 'k:ns/a',
    });
    await db('refresh_state_references').insert([
      edge,
      edge,
      { source_entity_ref: 'k:ns/b', target_entity_ref: 'k:ns/c' },
    ]);
    await applyDatabaseMigrations(db);
    expect(await db.schema.hasColumn('refresh_state', 'unprocessed_hash')).toBe(
      false,
    );
    expect(await db.schema.hasTable('catalog_bucket_conversion')).toBe(false);
    expect(await db('final_entities').first()).toMatchObject({
      entity_id: 'id-c',
      hash: 'final',
      final_entity: '{}',
    });
    expect(await db('search').pluck('value')).toEqual(['k']);
    expect(await db.schema.hasTable('locations')).toBe(true);
    expect(await db.schema.hasTable('refresh_state_references')).toBe(false);
    expect(await db.schema.hasTable('refresh_state_references_legacy')).toBe(
      false,
    );
    const rows = await db('refresh_state').orderBy('entity_ref');
    expect(
      rows.map(r => [
        r.source_type,
        r.source_key,
        Boolean(r.orphan),
        JSON.parse(r.ancestor_chain),
      ]),
    ).toEqual([
      ['provider', 'Provider:1', false, []],
      ['entity', 'id-a', false, ['k:ns/a']],
      ['entity', 'id-b', false, ['k:ns/b', 'k:ns/a']],
      ['unknown', 'id-d', true, []],
    ]);
    expect(rows[2]).toMatchObject({
      entity_id: 'id-c',
      unprocessed_entity_hash: 'hash',
      result_hash: 'result',
      processed_entity: '{}',
      created_at: null,
      ready_at: null,
    });
    expect(Number(rows[2].processing_revision)).toBe(3);
    await db('refresh_state').insert({
      entity_id: 'second-c',
      entity_ref: 'k:ns/c',
      source_type: 'provider',
      source_key: 'Provider:2',
      unprocessed_entity: '{}',
      errors: '[]',
      next_update_at: new Date(),
      last_discovery_at: new Date(),
    });
    expect(await db('refresh_keys')).toHaveLength(1);
    const ticket = await db('stitch_queue').first();
    expect(ticket.stitch_ticket).not.toBe('old');
    expect(
      await db('stitch_queue').where('next_stitch_at', '<=', db.fn.now()),
    ).toHaveLength(1);
    await db('refresh_state').where({ entity_id: 'id-c' }).del();
    expect(
      await db('refresh_state')
        .where({ entity_ref: 'k:ns/c' })
        .pluck('entity_id'),
    ).toEqual(['second-c']);
    expect(
      await db('stitch_queue').where({ entity_ref: 'k:ns/c' }),
    ).toHaveLength(1);
  });

  it('latest version correctly cascades deletions', async () => {
    const knex = await databases.init(databaseId);
    await knex.migrate.latest({ directory: migrationsDir });

    await knex
      .insert({
        source_type: 'provider',
        source_key: 'fixture',
        entity_id: 'i1',
        entity_ref: 'k:ns/n1',
        unprocessed_entity: '{}',
        errors: '[]',
        next_update_at: new Date(),
        last_discovery_at: new Date(),
      })
      .into('refresh_state');
    await knex
      .insert({
        source_type: 'entity',
        source_key: 'i1',
        entity_id: 'i2',
        entity_ref: 'k:ns/n2',
        unprocessed_entity: '{}',
        errors: '[]',
        next_update_at: new Date(),
        last_discovery_at: new Date(),
      })
      .into('refresh_state');
    await knex
      .insert({
        entity_id: 'i1',
        hash: 'h',
        final_entity: '{}',
        entity_ref: 'k:ns/n1',
      })
      .into('final_entities');
    await knex
      .insert({ entity_id: 'i1', key: 'k1', value: 'v1' })
      .into('search');
    await knex
      .insert({
        originating_entity_id: 'i1',
        source_entity_ref: 'k:ns/n1',
        target_entity_ref: 'k:ns/n2',
        type: 't',
      })
      .into('relations');

    const before = await knex('refresh_state')
      .where({ entity_id: 'i2' })
      .first();
    await knex.delete().from('refresh_state').where({ entity_id: 'i1' });

    // Only the PostgreSQL trigger withdraws children on legacy direct deletes.
    const withdrawsChildren = databaseId.startsWith('POSTGRES');
    const remaining = await knex('refresh_state');
    expect(remaining).toMatchObject([{ entity_id: 'i2', source_key: 'i1' }]);
    const [child] = remaining;
    expect(Boolean(child.orphan)).toBe(withdrawsChildren);
    expect(child.processing_revision).toEqual(before.processing_revision);
    expect(child.next_update_at).toEqual(before.next_update_at);
    await expect(knex('relations')).resolves.toEqual([]);
    // The final row and its search rows stay until the stitcher turns them
    // into a tombstone, which the trigger asks it to do.
    await expect(knex('final_entities').pluck('entity_id')).resolves.toEqual([
      'i1',
    ]);
    await expect(knex('search').pluck('entity_id')).resolves.toEqual(['i1']);
    const queued = [{ entity_ref: 'k:ns/n1', failure_count: 0 }];
    if (withdrawsChildren) {
      queued.push({ entity_ref: 'k:ns/n2', failure_count: 0 });
    }
    await expect(
      knex('stitch_queue')
        .select('entity_ref', 'failure_count')
        .orderBy('entity_ref'),
    ).resolves.toEqual(queued);
  });

  it('20221109192547_search_add_original_value_column.js', async () => {
    const knex = await databases.init(databaseId);

    await migrateUntilBefore(
      knex,
      '20221109192547_search_add_original_value_column.js',
    );

    await knex
      .insert({
        entity_id: 'i',
        entity_ref: 'k:ns/n',
        unprocessed_entity: '{}',
        errors: '[]',
        next_update_at: new Date(),
        last_discovery_at: new Date(),
      })
      .into('refresh_state');
    await knex
      .insert({ entity_id: 'i', key: 'k1', value: 'v1' })
      .into('search');
    await knex
      .insert({ entity_id: 'i', key: 'k2', value: null })
      .into('search');

    await expect(knex('search')).resolves.toEqual(
      expect.arrayContaining([
        { entity_id: 'i', key: 'k1', value: 'v1' },
        { entity_id: 'i', key: 'k2', value: null },
      ]),
    );

    await migrateUpOnce(knex);

    await expect(knex('search')).resolves.toEqual(
      expect.arrayContaining([
        { entity_id: 'i', key: 'k1', value: 'v1', original_value: 'v1' },
        { entity_id: 'i', key: 'k2', value: null, original_value: null },
      ]),
    );

    await migrateDownOnce(knex);

    await expect(knex('search')).resolves.toEqual(
      expect.arrayContaining([
        { entity_id: 'i', key: 'k1', value: 'v1' },
        { entity_id: 'i', key: 'k2', value: null },
      ]),
    );
  });

  it('20221201085245_add_last_updated_at_in_final_entities.js', async () => {
    const knex = await databases.init(databaseId);

    await migrateUntilBefore(
      knex,
      '20221201085245_add_last_updated_at_in_final_entities.js',
    );

    await knex
      .insert([
        {
          entity_id: 'my-id',
          entity_ref: 'k:ns/n',
          unprocessed_entity: JSON.stringify({}),
          processed_entity: JSON.stringify({
            apiVersion: 'a',
            kind: 'k',
            metadata: {
              name: 'n',
              namespace: 'ns',
            },
            spec: {
              k: 'v',
            },
          }),
          errors: '[]',
          next_update_at: knex.fn.now(),
          last_discovery_at: knex.fn.now(),
        },
      ])
      .into('refresh_state');

    await knex
      .insert({
        entity_id: 'my-id',
        hash: 'd1c0c56d5fea4238e4c091d9dde4cb42d05a6b7e',
        stitch_ticket: '52367ed7-120b-405f-b7e0-cdd90f956312',
        final_entity:
          '{"apiVersion":"a","kind":"k","metadata":{"name":"n","namespace":"ns","uid":"my-id","etag":"d1c0c56d5fea4238e4c091d9dde4cb42d05a6b7e"},"spec":{"k":"v"},"relations":[{"type":"looksAt","targetRef":"k:ns/other"}]}',
      })
      .into('final_entities');

    await migrateUpOnce(knex);

    await expect(knex('final_entities')).resolves.toEqual(
      expect.arrayContaining([
        {
          entity_id: 'my-id',
          hash: 'd1c0c56d5fea4238e4c091d9dde4cb42d05a6b7e',
          stitch_ticket: '52367ed7-120b-405f-b7e0-cdd90f956312',
          final_entity:
            '{"apiVersion":"a","kind":"k","metadata":{"name":"n","namespace":"ns","uid":"my-id","etag":"d1c0c56d5fea4238e4c091d9dde4cb42d05a6b7e"},"spec":{"k":"v"},"relations":[{"type":"looksAt","targetRef":"k:ns/other"}]}',
          last_updated_at: null,
        },
      ]),
    );

    await migrateDownOnce(knex);

    await expect(knex('final_entities')).resolves.toEqual(
      expect.arrayContaining([
        {
          entity_id: 'my-id',
          hash: 'd1c0c56d5fea4238e4c091d9dde4cb42d05a6b7e',
          stitch_ticket: '52367ed7-120b-405f-b7e0-cdd90f956312',
          final_entity:
            '{"apiVersion":"a","kind":"k","metadata":{"name":"n","namespace":"ns","uid":"my-id","etag":"d1c0c56d5fea4238e4c091d9dde4cb42d05a6b7e"},"spec":{"k":"v"},"relations":[{"type":"looksAt","targetRef":"k:ns/other"}]}',
        },
      ]),
    );
  });

  it('20230525141717_stitch_queue.js', async () => {
    const knex = await databases.init(databaseId);

    await migrateUntilBefore(knex, '20230525141717_stitch_queue.js');

    await knex
      .insert([
        {
          entity_id: 'my-id',
          entity_ref: 'k:ns/n',
          unprocessed_entity: '{}',
          processed_entity: '{}',
          errors: '[]',
          next_update_at: knex.fn.now(),
          last_discovery_at: knex.fn.now(),
        },
      ])
      .into('refresh_state');
    await knex
      .insert({
        entity_id: 'my-id',
        hash: 'd1c0c56d5fea4238e4c091d9dde4cb42d05a6b7e',
        stitch_ticket: '',
        final_entity: '{}',
      })
      .into('final_entities');

    await migrateUpOnce(knex);

    await expect(knex('refresh_state')).resolves.toEqual([
      {
        entity_id: 'my-id',
        entity_ref: 'k:ns/n',
        location_key: null,
        unprocessed_entity: '{}',
        processed_entity: '{}',
        errors: '[]',
        cache: null,
        unprocessed_hash: null,
        result_hash: null,
        next_update_at: expect.anything(),
        next_stitch_at: null,
        next_stitch_ticket: null,
        last_discovery_at: expect.anything(),
      },
    ]);

    await migrateDownOnce(knex);

    await expect(knex('refresh_state')).resolves.toEqual([
      {
        entity_id: 'my-id',
        entity_ref: 'k:ns/n',
        location_key: null,
        unprocessed_entity: '{}',
        processed_entity: '{}',
        errors: '[]',
        cache: null,
        unprocessed_hash: null,
        result_hash: null,
        next_update_at: expect.anything(),
        last_discovery_at: expect.anything(),
      },
    ]);
  });

  it('20241003170511_alter_target_in_locations.js', async () => {
    const knex = await databases.init(databaseId);

    await migrateUntilBefore(
      knex,
      '20241003170511_alter_target_in_locations.js',
    );

    // Insert a simple URL before the migration
    await knex
      .insert({
        id: '1f99f7f6-1d87-4e8c-994a-8a2ba1d542f6',
        type: 'url',
        target: 'https://example.com',
      })
      .into('locations');

    await migrateUpOnce(knex);

    // Verify that the target column is now 'text'
    const columnInfo = await knex('locations').columnInfo();
    expect(columnInfo.target.type).toBe('text');

    // Insert a long URL (exceeding 255 characters)
    await knex
      .insert({
        id: '1f99f6f7-1d87-4e8c-994a-2a8ba1d542f6',
        type: 'url',
        target:
          'https://example.com/foo-bar-test-group/very-long-group-name-that-exceeds-255-characters-just-to-test-the-limits-of-url-length-in-the-catalog-info-yaml-file-and-see-how-the-backstage-system-handles-it-making/test-this-alright-1/-/blob/main/catalog-info.yaml',
      })
      .into('locations');

    // Verify that both the simple and long URLs exist after the migration
    await expect(knex('locations').where({ type: 'url' })).resolves.toEqual(
      expect.arrayContaining([
        {
          id: '1f99f7f6-1d87-4e8c-994a-8a2ba1d542f6',
          target: 'https://example.com',
          type: 'url',
        },
        {
          id: '1f99f6f7-1d87-4e8c-994a-2a8ba1d542f6',
          target:
            'https://example.com/foo-bar-test-group/very-long-group-name-that-exceeds-255-characters-just-to-test-the-limits-of-url-length-in-the-catalog-info-yaml-file-and-see-how-the-backstage-system-handles-it-making/test-this-alright-1/-/blob/main/catalog-info.yaml',
          type: 'url',
        },
      ]),
    );

    await expect(migrateDownOnce(knex)).rejects.toThrow(
      `Migration aborted: Found 1 entries with 'target' exceeding 255 characters. Manual intervention required.`,
    );

    // Now remove the long URL
    await knex('locations')
      .where({
        id: '1f99f6f7-1d87-4e8c-994a-2a8ba1d542f6',
      })
      .del();

    // Retry the migration down after removing the long URL
    await migrateDownOnce(knex);

    // Verify that the column type has reverted to varchar
    const revertedColumnInfo = await knex('locations').columnInfo();
    expect(revertedColumnInfo.target.type).toMatch(
      /^(varchar|character varying)$/,
    );

    // Verify that the short URL still exists in the table
    await expect(knex('locations').where({ type: 'url' })).resolves.toEqual(
      expect.arrayContaining([
        {
          id: '1f99f7f6-1d87-4e8c-994a-8a2ba1d542f6',
          target: 'https://example.com',
          type: 'url',
        },
      ]),
    );
  });

  it('20241024104700_add_entity_ref_to_final_entities.js', async () => {
    const knex = await databases.init(databaseId);

    await migrateUntilBefore(
      knex,
      '20241024104700_add_entity_ref_to_final_entities.js',
    );

    await knex
      .insert({
        entity_id: 'id1',
        entity_ref: 'k:ns/n',
        unprocessed_entity: '{}',
        processed_entity: '{}',
        errors: '[]',
        next_update_at: knex.fn.now(),
        last_discovery_at: knex.fn.now(),
      })
      .into('refresh_state');
    await knex
      .insert({
        entity_id: 'id2',
        entity_ref: 'k:ns/n2',
        unprocessed_entity: '{}',
        processed_entity: '{}',
        errors: '[]',
        next_update_at: knex.fn.now(),
        last_discovery_at: knex.fn.now(),
      })
      .into('refresh_state');

    // Insert a simple entity before the migration
    await knex
      .insert({
        entity_id: 'id1',
        hash: '3f5a4d6ba8507be297bb7cd87c4b55b63e3f4c14',
        stitch_ticket: '52367ed7-120b-405f-b7e0-cdd90f956312',
        final_entity: '{}',
      })
      .into('final_entities');

    // verify that the entity_ref column is not present
    const preColumnInfo = await knex('final_entities').columnInfo();
    expect(preColumnInfo.entity_ref).toBeUndefined();

    await migrateUpOnce(knex);

    // verify that the entity_ref column has been added
    const afterColumnInfo = await knex('final_entities').columnInfo();
    expect(afterColumnInfo.entity_ref).not.toBeUndefined();

    // verify that the contents of the entity_ref column are correct
    await expect(knex('final_entities')).resolves.toEqual(
      expect.arrayContaining([
        {
          entity_id: 'id1',
          hash: '3f5a4d6ba8507be297bb7cd87c4b55b63e3f4c14',
          stitch_ticket: '52367ed7-120b-405f-b7e0-cdd90f956312',
          final_entity: '{}',
          entity_ref: 'k:ns/n',
          last_updated_at: null,
        },
      ]),
    );

    // Verify that duplicates of entity_ref are not allowed. We lie about the
    // ref to make it easier to trigger the problem. Also using a weak
    // expectation due to sqlite flakiness; it rejects, but not necessarily
    // with a valid error.
    await expect(
      knex
        .insert({
          entity_id: 'id2',
          entity_ref: 'k:ns/n',
          hash: 'other',
          stitch_ticket: 'other',
          final_entity: '{}',
        })
        .into('final_entities'),
    ).rejects.toEqual(expect.anything());

    await migrateDownOnce(knex);

    // verify that the entity_ref column has been removed
    const revertedColumnInfo = await knex('final_entities').columnInfo();
    expect(revertedColumnInfo.entity_ref).toBeUndefined();

    // verify that the contents are correct
    await expect(knex('final_entities')).resolves.toEqual(
      expect.arrayContaining([
        {
          entity_id: 'id1',
          hash: '3f5a4d6ba8507be297bb7cd87c4b55b63e3f4c14',
          stitch_ticket: '52367ed7-120b-405f-b7e0-cdd90f956312',
          final_entity: '{}',
          last_updated_at: null,
        },
      ]),
    );
  });

  it('20241111000000_drop_redundant_indices.js', async () => {
    const knex = await databases.init(databaseId);

    await migrateUntilBefore(knex, '20241111000000_drop_redundant_indices.js');

    await migrateUpOnce(knex);

    await migrateDownOnce(knex);

    expect(true).toBe(true);
  });

  it('20250401200503_update_refresh_state_columns.js', async () => {
    const knex = await databases.init(databaseId);

    // Run migrations up to just before the target migration
    await migrateUntilBefore(
      knex,
      '20250401200503_update_refresh_state_columns.js',
    );

    // Insert a row with data into the refresh_state table
    await knex('refresh_state').insert({
      entity_id: 'test-id',
      entity_ref: 'k:ns/test',
      unprocessed_entity: JSON.stringify({ key: 'value' }),
      cache: JSON.stringify({ cacheKey: 'cacheValue' }),
      errors: '[]',
      next_update_at: knex.fn.now(),
      last_discovery_at: knex.fn.now(),
    });

    // Verify the data before the migration
    const preMigrationData = await knex('refresh_state')
      .where({ entity_id: 'test-id' })
      .first();
    expect(preMigrationData).toEqual(
      expect.objectContaining({
        entity_id: 'test-id',
        entity_ref: 'k:ns/test',
        unprocessed_entity: JSON.stringify({ key: 'value' }),
        cache: JSON.stringify({ cacheKey: 'cacheValue' }),
      }),
    );

    // Run the migration
    await migrateUpOnce(knex);

    // Verify the schema after the migration
    const columnInfo = await knex('refresh_state').columnInfo();
    const expectedType = knex.client.config.client.includes('mysql')
      ? 'longtext'
      : 'text';
    expect(columnInfo.unprocessed_entity.type).toBe(expectedType);
    expect(columnInfo.cache.type).toBe(expectedType);

    // Verify the data after the migration
    const postMigrationData = await knex('refresh_state')
      .where({ entity_id: 'test-id' })
      .first();
    expect(postMigrationData).toEqual(
      expect.objectContaining({
        entity_id: 'test-id',
        entity_ref: 'k:ns/test',
        unprocessed_entity: JSON.stringify({ key: 'value' }),
        cache: JSON.stringify({ cacheKey: 'cacheValue' }),
      }),
    );

    // Roll back the migration
    await migrateDownOnce(knex);

    // Verify the schema after rolling back
    const revertedColumnInfo = await knex('refresh_state').columnInfo();
    expect(revertedColumnInfo.unprocessed_entity.type).toBe('text');
    expect(revertedColumnInfo.cache.type).toBe('text');

    // Verify the data after rolling back
    const postRollbackData = await knex('refresh_state')
      .where({ entity_id: 'test-id' })
      .first();
    expect(postRollbackData).toEqual(
      expect.objectContaining({
        entity_id: 'test-id',
        entity_ref: 'k:ns/test',
        unprocessed_entity: JSON.stringify({ key: 'value' }),
        cache: JSON.stringify({ cacheKey: 'cacheValue' }),
      }),
    );
  });

  it('20250514000000_refresh_state_references_big_increments.js', async () => {
    const knex = await databases.init(databaseId);

    const read = async () => {
      return await knex('refresh_state_references')
        .orderBy('id')
        .then(rs => rs.map(r => ({ ...r, id: String(r.id) })));
    };

    // Run migrations up to just before the target migration
    await migrateUntilBefore(
      knex,
      '20250514000000_refresh_state_references_big_increments.js',
    );

    await knex('refresh_state').insert({
      entity_id: 'a',
      entity_ref: 'k:ns/a',
      unprocessed_entity: '{}',
      cache: '{}',
      errors: '[]',
      next_update_at: knex.fn.now(),
      last_discovery_at: knex.fn.now(),
    });
    await knex('refresh_state_references').insert({
      source_key: 'before',
      target_entity_ref: 'k:ns/a',
    });

    await migrateUpOnce(knex);

    // can still insert with auto generated id in sequence
    await knex('refresh_state_references').insert({
      source_key: 'after1',
      target_entity_ref: 'k:ns/a',
    });
    await expect(read()).resolves.toEqual([
      {
        id: '1',
        source_key: 'before',
        source_entity_ref: null,
        target_entity_ref: 'k:ns/a',
      },
      {
        id: '2',
        source_key: 'after1',
        source_entity_ref: null,
        target_entity_ref: 'k:ns/a',
      },
    ]);

    await migrateDownOnce(knex);

    // can still insert with auto generated id in sequence
    await knex('refresh_state_references').insert({
      source_key: 'after2',
      target_entity_ref: 'k:ns/a',
    });
    await expect(read()).resolves.toEqual([
      {
        id: '1',
        source_key: 'before',
        source_entity_ref: null,
        target_entity_ref: 'k:ns/a',
      },
      {
        id: '2',
        source_key: 'after1',
        source_entity_ref: null,
        target_entity_ref: 'k:ns/a',
      },
      {
        id: '3',
        source_key: 'after2',
        source_entity_ref: null,
        target_entity_ref: 'k:ns/a',
      },
    ]);
  });

  it('20260214000000_search_fk_final_entities.js', async () => {
    const knex = await databases.init(databaseId);

    // Run migrations up to just before the target migration
    await migrateUntilBefore(
      knex,
      '20260214000000_search_fk_final_entities.js',
    );

    // Insert rows into refresh_state
    await knex('refresh_state').insert([
      {
        entity_id: 'id1',
        entity_ref: 'component:default/service-a',
        unprocessed_entity: '{}',
        processed_entity: '{}',
        errors: '[]',
        next_update_at: knex.fn.now(),
        last_discovery_at: knex.fn.now(),
      },
      {
        entity_id: 'id2',
        entity_ref: 'component:default/service-b',
        unprocessed_entity: '{}',
        processed_entity: '{}',
        errors: '[]',
        next_update_at: knex.fn.now(),
        last_discovery_at: knex.fn.now(),
      },
      {
        entity_id: 'id3',
        entity_ref: 'api:default/my-api',
        unprocessed_entity: '{}',
        processed_entity: '{}',
        errors: '[]',
        next_update_at: knex.fn.now(),
        last_discovery_at: knex.fn.now(),
      },
    ]);

    // Insert rows into final_entities (only id1 and id2, not id3 - to test orphan deletion)
    await knex('final_entities').insert([
      {
        entity_id: 'id1',
        entity_ref: 'component:default/service-a',
        hash: 'hash1',
        stitch_ticket: 'ticket1',
        final_entity: '{}',
      },
      {
        entity_id: 'id2',
        entity_ref: 'component:default/service-b',
        hash: 'hash2',
        stitch_ticket: 'ticket2',
        final_entity: '{}',
      },
    ]);

    // Insert rows into search table (with entity_id FK to refresh_state before migration)
    await knex('search').insert([
      {
        entity_id: 'id1',
        key: 'kind',
        value: 'component',
        original_value: 'Component',
      },
      {
        entity_id: 'id1',
        key: 'metadata.name',
        value: 'service-a',
        original_value: 'service-a',
      },
      {
        entity_id: 'id2',
        key: 'kind',
        value: 'component',
        original_value: 'Component',
      },
      {
        entity_id: 'id2',
        key: 'metadata.name',
        value: 'service-b',
        original_value: 'service-b',
      },
      // id3 has no final_entities row, so this should be deleted during migration
      { entity_id: 'id3', key: 'kind', value: 'api', original_value: 'API' },
      {
        entity_id: 'id3',
        key: 'metadata.name',
        value: 'my-api',
        original_value: 'my-api',
      },
      // NULL entity_id row should survive the migration
      {
        entity_id: null,
        key: 'global',
        value: 'setting',
        original_value: 'setting',
      },
    ]);

    // Verify initial state
    const preMigrationCount = await knex('search').count('* as count');
    expect(Number(preMigrationCount[0].count)).toBe(7);

    // Run the migration
    await migrateUpOnce(knex);

    // Verify orphaned rows (id3) were deleted, but NULL entity_id row survived
    const postMigrationRows = await knex('search');
    expect(postMigrationRows).toHaveLength(5);
    expect(postMigrationRows).toEqual(
      expect.arrayContaining([
        {
          entity_id: null,
          key: 'global',
          value: 'setting',
          original_value: 'setting',
        },
        {
          entity_id: 'id1',
          key: 'kind',
          value: 'component',
          original_value: 'Component',
        },
        {
          entity_id: 'id1',
          key: 'metadata.name',
          value: 'service-a',
          original_value: 'service-a',
        },
        {
          entity_id: 'id2',
          key: 'kind',
          value: 'component',
          original_value: 'Component',
        },
        {
          entity_id: 'id2',
          key: 'metadata.name',
          value: 'service-b',
          original_value: 'service-b',
        },
      ]),
    );

    // Verify FK is enforced: inserting with a nonexistent entity_id should be rejected
    await expect(
      knex('search').insert({
        entity_id: 'nonexistent',
        key: 'kind',
        value: 'test',
        original_value: 'test',
      }),
    ).rejects.toEqual(expect.anything());

    // Verify FK cascade works: deleting from final_entities should cascade to search
    await knex('final_entities').where({ entity_id: 'id1' }).delete();
    const searchAfterDelete = await knex('search');
    expect(searchAfterDelete).toHaveLength(3);
    expect(searchAfterDelete).toEqual(
      expect.arrayContaining([
        {
          entity_id: null,
          key: 'global',
          value: 'setting',
          original_value: 'setting',
        },
        {
          entity_id: 'id2',
          key: 'kind',
          value: 'component',
          original_value: 'Component',
        },
        {
          entity_id: 'id2',
          key: 'metadata.name',
          value: 'service-b',
          original_value: 'service-b',
        },
      ]),
    );

    // Restore id1 for down migration test
    await knex('final_entities').insert({
      entity_id: 'id1',
      entity_ref: 'component:default/service-a',
      hash: 'hash1',
      stitch_ticket: 'ticket1',
      final_entity: '{}',
    });
    await knex('search').insert([
      {
        entity_id: 'id1',
        key: 'kind',
        value: 'component',
        original_value: 'Component',
      },
    ]);

    // Delete id1 from refresh_state so it becomes an orphan for the down
    // migration (exists in final_entities but not in refresh_state)
    await knex('refresh_state').where({ entity_id: 'id1' }).delete();

    // Run the down migration
    await migrateDownOnce(knex);

    // Verify id1 search rows were cleaned up (orphan for refresh_state FK),
    // while id2 and the NULL entity_id row survived
    const revertedSearchRows = await knex('search');
    expect(revertedSearchRows).toHaveLength(3);
    expect(revertedSearchRows).toEqual(
      expect.arrayContaining([
        {
          entity_id: null,
          key: 'global',
          value: 'setting',
          original_value: 'setting',
        },
        {
          entity_id: 'id2',
          key: 'kind',
          value: 'component',
          original_value: 'Component',
        },
        {
          entity_id: 'id2',
          key: 'metadata.name',
          value: 'service-b',
          original_value: 'service-b',
        },
      ]),
    );

    // Verify FK is back to refresh_state: deleting from refresh_state should cascade
    await knex('refresh_state').where({ entity_id: 'id2' }).delete();
    const afterRefreshStateDelete = await knex('search');
    expect(afterRefreshStateDelete).toEqual([
      {
        entity_id: null,
        key: 'global',
        value: 'setting',
        original_value: 'setting',
      },
    ]);
  });

  it('20260215000000_move_stitch_queue.js', async () => {
    const knex = await databases.init(databaseId);

    // Run migrations up to just before the target migration
    await migrateUntilBefore(knex, '20260215000000_move_stitch_queue.js');

    // Insert rows into refresh_state with stitch queue data
    // Before migration, refresh_state has next_stitch_at and next_stitch_ticket columns
    const stitchTime1 = new Date('2026-01-15T12:00:00.000Z');
    const stitchTime3 = new Date('2026-01-16T12:00:00.000Z');

    await knex('refresh_state').insert([
      {
        entity_id: 'id1',
        entity_ref: 'component:default/with-stitch',
        unprocessed_entity: '{}',
        processed_entity: '{}',
        errors: '[]',
        next_update_at: knex.fn.now(),
        last_discovery_at: knex.fn.now(),
        next_stitch_at: stitchTime1,
        next_stitch_ticket: 'ticket-1',
      },
      {
        entity_id: 'id2',
        entity_ref: 'component:default/no-stitch',
        unprocessed_entity: '{}',
        processed_entity: '{}',
        errors: '[]',
        next_update_at: knex.fn.now(),
        last_discovery_at: knex.fn.now(),
        next_stitch_at: null,
        next_stitch_ticket: null,
      },
      {
        entity_id: 'id3',
        entity_ref: 'component:default/orphan-stitch',
        unprocessed_entity: '{}',
        processed_entity: '{}',
        errors: '[]',
        next_update_at: knex.fn.now(),
        last_discovery_at: knex.fn.now(),
        next_stitch_at: stitchTime3,
        next_stitch_ticket: 'ticket-3',
      },
    ]);

    // Insert final_entities rows (with stitch_ticket column that will be dropped)
    await knex('final_entities').insert([
      {
        entity_id: 'id1',
        entity_ref: 'component:default/with-stitch',
        hash: 'h1',
        stitch_ticket: 'old-ticket-1',
      },
      {
        entity_id: 'id2',
        entity_ref: 'component:default/no-stitch',
        hash: 'h2',
        stitch_ticket: 'old-ticket-2',
      },
    ]);

    // Verify initial state - stitch_queue table should NOT exist yet
    const preTableExists = await knex.schema.hasTable('stitch_queue');
    expect(preTableExists).toBe(false);

    // Run the migration
    await migrateUpOnce(knex);

    // Verify stitch_queue table was created
    const postTableExists = await knex.schema.hasTable('stitch_queue');
    expect(postTableExists).toBe(true);

    // Verify next_stitch_at and next_stitch_ticket columns were removed from refresh_state
    const refreshStateColumnInfo = await knex('refresh_state').columnInfo();
    expect(refreshStateColumnInfo.next_stitch_at).toBeUndefined();
    expect(refreshStateColumnInfo.next_stitch_ticket).toBeUndefined();

    // Verify stitch_ticket column was removed from final_entities
    const finalEntitiesColumnInfo = await knex('final_entities').columnInfo();
    expect(finalEntitiesColumnInfo.stitch_ticket).toBeUndefined();

    // Verify data was migrated correctly to stitch_queue
    const stitchQueueAfterUp = await knex('stitch_queue')
      .orderBy('entity_ref')
      .select('entity_ref', 'stitch_ticket', 'next_stitch_at');

    // Only entities with pending stitches should be in stitch_queue (id1 and id3)
    expect(stitchQueueAfterUp).toEqual([
      {
        entity_ref: 'component:default/orphan-stitch',
        stitch_ticket: 'ticket-3',
        next_stitch_at: expect.anything(),
      },
      {
        entity_ref: 'component:default/with-stitch',
        stitch_ticket: 'ticket-1',
        next_stitch_at: expect.anything(),
      },
    ]);

    // Run the down migration
    await migrateDownOnce(knex);

    // Verify stitch_queue table was dropped
    const revertedTableExists = await knex.schema.hasTable('stitch_queue');
    expect(revertedTableExists).toBe(false);

    // Verify stitch_ticket column was restored to final_entities
    const revertedFinalEntitiesColumnInfo = await knex(
      'final_entities',
    ).columnInfo();
    expect(revertedFinalEntitiesColumnInfo.stitch_ticket).not.toBeUndefined();

    // Verify next_stitch_at and next_stitch_ticket columns were restored to refresh_state
    const revertedRefreshColumnInfo = await knex('refresh_state').columnInfo();
    expect(revertedRefreshColumnInfo.next_stitch_at).not.toBeUndefined();
    expect(revertedRefreshColumnInfo.next_stitch_ticket).not.toBeUndefined();

    // Verify data was migrated back to refresh_state
    const refreshStateAfterDown = await knex('refresh_state')
      .orderBy('entity_id')
      .select(
        'entity_id',
        'entity_ref',
        'next_stitch_at',
        'next_stitch_ticket',
      );

    // id1 should have stitch data restored
    const id1RefreshRow = refreshStateAfterDown.find(
      r => r.entity_id === 'id1',
    );
    expect(id1RefreshRow?.next_stitch_at).not.toBeNull();
    expect(id1RefreshRow?.next_stitch_ticket).toBe('ticket-1');

    // id2 should have no stitch data
    const id2RefreshRow = refreshStateAfterDown.find(
      r => r.entity_id === 'id2',
    );
    expect(id2RefreshRow?.next_stitch_at).toBeNull();
  });

  it('20260510000000_search_indices_and_dedup.js', async () => {
    const knex = await databases.init(databaseId);

    await migrateUntilBefore(
      knex,
      '20260510000000_search_indices_and_dedup.js',
    );

    // Set up FK dependencies: search → final_entities → refresh_state
    await knex('refresh_state').insert({
      entity_id: 'e1',
      entity_ref: 'k:ns/n1',
      unprocessed_entity: '{}',
      errors: '[]',
      next_update_at: knex.fn.now(),
      last_discovery_at: knex.fn.now(),
    });
    await knex('final_entities').insert({
      entity_id: 'e1',
      entity_ref: 'k:ns/n1',
      hash: 'h1',
      final_entity: '{}',
    });

    // Insert search rows with duplicates on (entity_id, key, value).
    // Both copies of k1 share the same original_value so the surviving row
    // is unambiguous across all database dedup strategies.
    // The two null-value rows verify that null dedup does not conflate null
    // with non-null or remove more rows than it should.
    await knex('search').insert([
      { entity_id: 'e1', key: 'k1', value: 'v1', original_value: 'v1' }, // first copy
      { entity_id: 'e1', key: 'k1', value: 'v1', original_value: 'v1' }, // duplicate — removed
      { entity_id: 'e1', key: 'k2', value: null, original_value: null }, // null first — kept
      { entity_id: 'e1', key: 'k2', value: null, original_value: null }, // null duplicate — removed
      { entity_id: 'e1', key: 'k3', value: 'v3', original_value: 'v3' }, // unique — kept
    ]);

    // Preconditions NOT met: dedup runs. On PostgreSQL, occupy the connection
    // that creates the temporary table before allowing the migration to
    // continue. This verifies that all temporary-table work is pinned to one
    // connection rather than relying on the pool returning the same one.
    const originalReleaseConnection = knex.client.releaseConnection.bind(
      knex.client,
    );
    let heldConnection: unknown;
    if (knex.client.config.client.includes('pg')) {
      knex.client.pool.max = 2;
      let tempTableCreated = false;
      knex.on('query-response', (_response, queryData: { sql: string }) => {
        if (
          queryData.sql.includes('CREATE TEMP TABLE _search_dedup_groups AS')
        ) {
          tempTableCreated = true;
        }
      });
      knex.client.releaseConnection = async (connection: unknown) => {
        if (tempTableCreated) {
          tempTableCreated = false;
          heldConnection = connection;
          return;
        }
        await originalReleaseConnection(connection);
      };
    }

    try {
      await migrateUpOnce(knex);
    } finally {
      knex.client.releaseConnection = originalReleaseConnection;
      if (heldConnection) {
        await originalReleaseConnection(heldConnection);
      }
    }

    // 5 rows collapsed to 3 unique (entity_id, key, value) combinations
    const rows = await knex('search').orderBy('key');
    expect(rows).toHaveLength(3);
    expect(rows.map(r => r.key)).toEqual(['k1', 'k2', 'k3']);
    expect(rows[0]).toEqual(
      expect.objectContaining({
        key: 'k1',
        value: 'v1',
        original_value: 'v1',
      }),
    );
    // null-value row survives correctly
    expect(rows[1]).toEqual(
      expect.objectContaining({
        key: 'k2',
        value: null,
        original_value: null,
      }),
    );

    // Unique constraint is now in place
    await expect(
      knex('search').insert({
        entity_id: 'e1',
        key: 'k1',
        value: 'v1',
        original_value: 'extra',
      }),
    ).rejects.toEqual(expect.anything());

    await migrateDownOnce(knex);

    // After rollback the unique constraint is gone — duplicates are allowed again
    await expect(
      knex('search').insert({
        entity_id: 'e1',
        key: 'k1',
        value: 'v1',
        original_value: 'extra',
      }),
    ).resolves.not.toThrow();
  });

  it('20260510000000_search_indices_and_dedup.js preconditions met (PG fast path)', async () => {
    const knex = await databases.init(databaseId);

    // The fast path (skip dedup when unique index pre-exists) is a
    // PostgreSQL-only code path that checks pg_index.
    if (!knex.client.config.client.includes('pg')) {
      return;
    }

    await migrateUntilBefore(
      knex,
      '20260510000000_search_indices_and_dedup.js',
    );

    await knex('refresh_state').insert({
      entity_id: 'e1',
      entity_ref: 'k:ns/n1',
      unprocessed_entity: '{}',
      errors: '[]',
      next_update_at: knex.fn.now(),
      last_discovery_at: knex.fn.now(),
    });
    await knex('final_entities').insert({
      entity_id: 'e1',
      entity_ref: 'k:ns/n1',
      hash: 'h1',
      final_entity: '{}',
    });

    // Insert clean rows (no duplicates) so the unique index can be created
    await knex('search').insert([
      { entity_id: 'e1', key: 'k1', value: 'v1', original_value: 'V1' },
      { entity_id: 'e1', key: 'k2', value: null, original_value: null },
    ]);

    // Simulate a user who manually deduped and created the unique index
    // before deploying this version
    await knex.raw(
      `CREATE UNIQUE INDEX search_entity_key_value_idx ON search (entity_id, key, value)`,
    );

    // Migration detects the existing unique index and skips the dedup step
    await migrateUpOnce(knex);

    // Row count unchanged — no rows were removed by dedup
    const rows = await knex('search').orderBy('key');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual(
      expect.objectContaining({
        key: 'k1',
        value: 'v1',
        original_value: 'V1',
      }),
    );
    expect(rows[1]).toEqual(
      expect.objectContaining({
        key: 'k2',
        value: null,
        original_value: null,
      }),
    );

    await migrateDownOnce(knex);
  });

  it('20260403000000_add_location_entity_ref.js', async () => {
    const knex = await databases.init(databaseId);

    await migrateUntilBefore(knex, '20260403000000_add_location_entity_ref.js');

    // The bootstrap location row was added by an earlier migration; after this
    // migration it will have an empty-string placeholder for location_entity_ref.
    const [bootstrapRow] = await knex('locations').where('type', 'bootstrap');
    expect(bootstrapRow).toBeDefined();

    // Insert a couple of non-bootstrap location rows to verify the backfill.
    await knex('locations').insert([
      {
        id: 'aaaaaaaa-0000-0000-0000-000000000001',
        type: 'url',
        target: 'https://example.com/a/catalog-info.yaml',
      },
      {
        id: 'aaaaaaaa-0000-0000-0000-000000000002',
        type: 'url',
        target: 'https://example.com/b/catalog-info.yaml',
      },
    ]);

    // Verify the column does not yet exist
    const columnsBefore = await knex('locations').columnInfo();
    expect(columnsBefore.location_entity_ref).toBeUndefined();

    await migrateUpOnce(knex);

    // Column should now exist
    const columnsAfter = await knex('locations').columnInfo();
    expect(columnsAfter.location_entity_ref).toBeDefined();

    const rowsAfter = await knex('locations').orderBy('id').select();

    // Helper matching the migration's own logic
    function expectedRef(type: string, target: string): string {
      return `location:default/generated-${createHash('sha1')
        .update(`${type}:${target}`)
        .digest('hex')}`.toLowerCase();
    }

    // Non-bootstrap rows get their entity ref backfilled
    const rowA = rowsAfter.find(
      r => r.id === 'aaaaaaaa-0000-0000-0000-000000000001',
    );
    expect(rowA?.location_entity_ref).toBe(
      expectedRef('url', 'https://example.com/a/catalog-info.yaml'),
    );

    const rowB = rowsAfter.find(
      r => r.id === 'aaaaaaaa-0000-0000-0000-000000000002',
    );
    expect(rowB?.location_entity_ref).toBe(
      expectedRef('url', 'https://example.com/b/catalog-info.yaml'),
    );

    // The two targets produce distinct entity refs
    expect(rowA?.location_entity_ref).not.toBe(rowB?.location_entity_ref);

    // The bootstrap row gets an empty string placeholder (it will be removed
    // in a future migration, so a real entity ref is not needed for it)
    const bootstrapRowAfter = rowsAfter.find(r => r.type === 'bootstrap');
    expect(bootstrapRowAfter?.location_entity_ref).toBe('');

    // Rolling back removes the column
    await migrateDownOnce(knex);

    const columnsReverted = await knex('locations').columnInfo();
    expect(columnsReverted.location_entity_ref).toBeUndefined();
  });

  it('20260516000000_relations_target_index.js', async () => {
    const knex = await databases.init(databaseId);

    await migrateUntilBefore(knex, '20260516000000_relations_target_index.js');

    // Set up FK dependency chain: relations → refresh_state
    await knex('refresh_state').insert({
      entity_id: 'e1',
      entity_ref: 'k:ns/n1',
      unprocessed_entity: '{}',
      errors: '[]',
      next_update_at: knex.fn.now(),
      last_discovery_at: knex.fn.now(),
    });

    await knex('relations').insert([
      {
        originating_entity_id: 'e1',
        source_entity_ref: 'k:ns/n1',
        type: 'ownedBy',
        target_entity_ref: 'group:default/team-a',
      },
      {
        originating_entity_id: 'e1',
        source_entity_ref: 'k:ns/n1',
        type: 'dependsOn',
        target_entity_ref: 'component:default/other',
      },
    ]);

    // Verify index does not exist before migration
    const client = knex.client.config.client;
    async function indexExists(name: string): Promise<boolean> {
      if (typeof client === 'string' && client.includes('pg')) {
        const r = await knex.raw(
          `SELECT 1 FROM pg_class c
           JOIN pg_namespace n ON n.oid = c.relnamespace
           WHERE c.relname = ? AND c.relkind = 'i'
             AND n.nspname = current_schema()`,
          [name],
        );
        return r.rows.length > 0;
      } else if (typeof client === 'string' && client.includes('mysql')) {
        const [rows] = await knex.raw(
          'SHOW INDEX FROM `relations` WHERE Key_name = ?',
          [name],
        );
        return rows.length > 0;
      }
      // SQLite
      const r = await knex.raw(
        `SELECT 1 FROM sqlite_master WHERE type = 'index' AND name = ?`,
        [name],
      );
      return r.length > 0;
    }

    expect(await indexExists('relations_target_entity_ref_idx')).toBe(false);

    await migrateUpOnce(knex);

    // Verify the index was created
    expect(await indexExists('relations_target_entity_ref_idx')).toBe(true);

    // Verify rollback drops the index
    await migrateDownOnce(knex);
    expect(await indexExists('relations_target_entity_ref_idx')).toBe(false);
  });

  it('20260519000000_search_extended_statistics.js', async () => {
    const knex = await databases.init(databaseId);
    const client = knex.client.config.client;
    const isPg = typeof client === 'string' && client.includes('pg');

    await migrateUntilBefore(
      knex,
      '20260519000000_search_extended_statistics.js',
    );

    await knex('refresh_state').insert({
      entity_id: 'e1',
      entity_ref: 'k:ns/n1',
      unprocessed_entity: '{}',
      errors: '[]',
      next_update_at: knex.fn.now(),
      last_discovery_at: knex.fn.now(),
    });
    await knex('final_entities').insert({
      entity_id: 'e1',
      entity_ref: 'k:ns/n1',
      hash: 'h1',
      final_entity: '{}',
    });
    await knex('search').insert([
      {
        entity_id: 'e1',
        key: 'kind',
        value: 'component',
        original_value: 'Component',
      },
      {
        entity_id: 'e1',
        key: 'metadata.name',
        value: 'my-svc',
        original_value: 'my-svc',
      },
    ]);

    // statsExist returns false on non-PG engines (no extended stats support)
    async function statsExist(): Promise<boolean> {
      if (!isPg) return false;
      const r = await knex.raw(
        `SELECT 1 FROM pg_statistic_ext WHERE stxname = 'search_key_value_stats'`,
      );
      return r.rows.length > 0;
    }

    expect(await statsExist()).toBe(false);

    await migrateUpOnce(knex);
    expect(await statsExist()).toBe(isPg);

    await migrateDownOnce(knex);
    expect(await statsExist()).toBe(false);
  });

  it('20260608000000_search_autovacuum_and_ndistinct.js', async () => {
    const knex = await databases.init(databaseId);
    const client = knex.client.config.client;
    const isPg = typeof client === 'string' && client.includes('pg');

    await migrateUntilBefore(
      knex,
      '20260608000000_search_autovacuum_and_ndistinct.js',
    );

    const tunedTables = [
      'search',
      'final_entities',
      'relations',
      'refresh_state_references',
    ];

    async function hasAutovacuumOptions(table: string): Promise<boolean> {
      if (!isPg) return false;
      const r = await knex.raw(
        `SELECT reloptions FROM pg_class WHERE oid = ?::regclass`,
        [table],
      );
      const opts: string[] | null = r.rows[0]?.reloptions;
      return (
        !!opts &&
        opts.includes('autovacuum_vacuum_scale_factor=0.01') &&
        opts.includes('autovacuum_analyze_scale_factor=0.01')
      );
    }

    async function hasNdistinctOverride(): Promise<boolean> {
      if (!isPg) return false;
      const r = await knex.raw(
        `SELECT attoptions FROM pg_attribute
         WHERE attrelid = 'search'::regclass AND attname = 'entity_id'`,
      );
      const opts: string[] | null = r.rows[0]?.attoptions;
      return !!opts && opts.includes('n_distinct=-1');
    }

    for (const table of tunedTables) {
      expect(await hasAutovacuumOptions(table)).toBe(false);
    }
    expect(await hasNdistinctOverride()).toBe(false);

    await migrateUpOnce(knex);

    for (const table of tunedTables) {
      expect(await hasAutovacuumOptions(table)).toBe(isPg);
    }
    expect(await hasNdistinctOverride()).toBe(isPg);

    await migrateDownOnce(knex);

    for (const table of tunedTables) {
      expect(await hasAutovacuumOptions(table)).toBe(false);
    }
    expect(await hasNdistinctOverride()).toBe(false);
  });

  it('20260904000000_fix_search_entity_id_ndistinct.js', async () => {
    const knex = await databases.init(databaseId);
    const client = knex.client.config.client;
    const isPg = typeof client === 'string' && client.includes('pg');

    await migrateUntilBefore(
      knex,
      '20260904000000_fix_search_entity_id_ndistinct.js',
    );

    await knex('refresh_state').insert([
      {
        entity_id: 'e1',
        entity_ref: 'k:ns/n1',
        unprocessed_entity: '{}',
        errors: '[]',
        next_update_at: knex.fn.now(),
        last_discovery_at: knex.fn.now(),
      },
      {
        entity_id: 'e2',
        entity_ref: 'k:ns/n2',
        unprocessed_entity: '{}',
        errors: '[]',
        next_update_at: knex.fn.now(),
        last_discovery_at: knex.fn.now(),
      },
    ]);
    await knex('final_entities').insert([
      {
        entity_id: 'e1',
        entity_ref: 'k:ns/n1',
        hash: 'h1',
        final_entity: '{}',
      },
      {
        entity_id: 'e2',
        entity_ref: 'k:ns/n2',
        hash: 'h2',
        final_entity: '{}',
      },
    ]);
    await knex('search').insert([
      { entity_id: 'e1', key: 'kind', value: 'component' },
      { entity_id: 'e1', key: 'metadata.name', value: 'one' },
      { entity_id: 'e2', key: 'kind', value: 'component' },
      { entity_id: 'e2', key: 'metadata.name', value: 'two' },
      { entity_id: 'e2', key: 'metadata.namespace', value: 'default' },
      { entity_id: null, key: 'global', value: 'setting' },
    ]);

    async function readNdistinct(): Promise<{
      option?: number;
      statistic?: number;
    }> {
      if (!isPg) return {};

      const result = await knex.raw(
        `SELECT a.attoptions, s.n_distinct
         FROM pg_attribute AS a
         LEFT JOIN pg_stats AS s
           ON s.schemaname = current_schema()
          AND s.tablename = 'search'
          AND s.attname = a.attname
         WHERE a.attrelid = 'search'::regclass
           AND a.attname = 'entity_id'`,
      );
      const option = result.rows[0]?.attoptions?.find((item: string) =>
        item.startsWith('n_distinct='),
      );
      return {
        option: option ? Number(option.split('=')[1]) : undefined,
        statistic: result.rows[0]?.n_distinct,
      };
    }

    expect((await readNdistinct()).option).toBe(isPg ? -1 : undefined);

    await migrateUpOnce(knex);
    const populated = await readNdistinct();
    expect({
      option: populated.option?.toFixed(6),
      statistic: populated.statistic?.toFixed(6),
    }).toEqual(
      isPg
        ? { option: '-0.333333', statistic: '-0.333333' }
        : { option: undefined, statistic: undefined },
    );

    await migrateDownOnce(knex);
    expect((await readNdistinct()).option).toBe(isPg ? -1 : undefined);

    await knex('search').delete();
    await knex('search').insert([
      { entity_id: null, key: 'global', value: 'one' },
      { entity_id: null, key: 'global', value: 'two' },
    ]);
    await migrateUpOnce(knex);
    expect((await readNdistinct()).option).toBeUndefined();

    await migrateDownOnce(knex);
    expect((await readNdistinct()).option).toBe(isPg ? -1 : undefined);
  });

  it('20260912000000_refresh_state_maintenance.js', async () => {
    const knex = await databases.init(databaseId);
    const client = knex.client.config.client;
    const isPg = typeof client === 'string' && client.includes('pg');

    await migrateUntilBefore(
      knex,
      '20260912000000_refresh_state_maintenance.js',
    );

    await knex('refresh_state').insert({
      entity_id: 'e1',
      entity_ref: 'k:ns/n1',
      unprocessed_entity: '{}',
      errors: '[]',
      next_update_at: knex.fn.now(),
      last_discovery_at: knex.fn.now(),
    });

    async function hasAutovacuumOptions(): Promise<boolean> {
      if (!isPg) return false;
      const result = await knex.raw(
        `SELECT reloptions FROM pg_class WHERE oid = 'refresh_state'::regclass`,
      );
      const options: string[] | null = result.rows[0]?.reloptions;
      return (
        !!options &&
        options.includes('autovacuum_vacuum_scale_factor=0.01') &&
        options.includes('autovacuum_analyze_scale_factor=0.01')
      );
    }

    async function estimatedRows(): Promise<number | undefined> {
      if (!isPg) return undefined;
      const result = await knex.raw(
        `SELECT reltuples::bigint AS rows
         FROM pg_class
         WHERE oid = 'refresh_state'::regclass`,
      );
      return Number(result.rows[0]?.rows);
    }

    expect(await hasAutovacuumOptions()).toBe(false);
    expect(await estimatedRows()).not.toBe(1);

    await migrateUpOnce(knex);
    expect(await hasAutovacuumOptions()).toBe(isPg);
    expect(await estimatedRows()).toBe(isPg ? 1 : undefined);

    await migrateDownOnce(knex);
    expect(await hasAutovacuumOptions()).toBe(false);
  });

  it('20261020000000_final_entity_tombstones.js', async () => {
    const knex = await databases.init(databaseId);
    await migrateUntilBefore(knex, '20261020000000_final_entity_tombstones.js');
    const insertCandidate = (id: string, ref: string) =>
      knex('refresh_state').insert({
        entity_id: id,
        entity_ref: ref,
        unprocessed_entity: '{}',
        processed_entity: '{"processed":true}',
        errors: '[]',
        next_update_at: knex.fn.now(),
        last_discovery_at: knex.fn.now(),
      });

    // A small but complete catalog. On SQLite the migration rebuilds
    // final_entities, which must not disturb anything referencing it.
    await insertCandidate('a', 'k:ns/a');
    await insertCandidate('b', 'k:ns/b');
    await knex('final_entities').insert([
      {
        entity_id: 'a',
        entity_ref: 'k:ns/a',
        hash: 'ha',
        final_entity: '{"a":1}',
        generation: 7,
        last_updated_at: knex.fn.now(),
      },
      {
        entity_id: 'b',
        entity_ref: 'k:ns/b',
        hash: 'hb',
        final_entity: '{"b":1}',
      },
    ]);
    await knex('search').insert([
      { entity_id: 'a', key: 'kind', value: 'k', original_value: 'K' },
      { entity_id: 'a', key: 'metadata.name', value: 'a', original_value: 'a' },
      { entity_id: 'b', key: 'kind', value: 'k', original_value: 'K' },
    ]);
    await knex('refresh_state_references').insert([
      { source_key: 'provider', target_entity_ref: 'k:ns/a' },
      { source_entity_ref: 'k:ns/a', target_entity_ref: 'k:ns/b' },
    ]);
    await knex('relations').insert({
      originating_entity_id: 'a',
      source_entity_ref: 'k:ns/a',
      target_entity_ref: 'k:ns/b',
      type: 'dependsOn',
    });
    await knex('refresh_keys').insert({ entity_id: 'a', key: 'url:a' });
    await knex('stitch_queue').insert({
      entity_ref: 'k:ns/b',
      stitch_ticket: 'queued-ticket',
      failure_count: 1,
      next_stitch_at: '2099-01-01 00:00:00',
    });

    const tables = [
      'refresh_state',
      'final_entities',
      'search',
      'refresh_state_references',
      'relations',
      'refresh_keys',
      'stitch_queue',
      'catalog_generation_counter',
    ];
    const snapshot = async () => {
      const result: Record<string, unknown[]> = {};
      for (const table of tables) {
        const rows = await knex(table);
        result[table] = rows
          .map(row => ({ ...row }))
          .sort((x, y) => JSON.stringify(x).localeCompare(JSON.stringify(y)));
      }
      return result;
    };
    const finalEntitiesIndexes = async () => {
      if (databaseId.startsWith('POSTGRES')) {
        const { rows } = await knex.raw(
          `SELECT indexdef FROM pg_indexes
           WHERE schemaname = current_schema() AND tablename = 'final_entities'`,
        );
        return rows.map((row: { indexdef: string }) => row.indexdef).sort();
      }
      if (databaseId.startsWith('MYSQL')) {
        const [rows] = await knex.raw(
          `SELECT INDEX_NAME AS name, COLUMN_NAME AS col, NON_UNIQUE AS nu
           FROM information_schema.STATISTICS
           WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'final_entities'
           ORDER BY INDEX_NAME, SEQ_IN_INDEX`,
        );
        return rows.map(
          (row: { name: string; col: string; nu: number }) =>
            `${row.name}:${row.col}:${row.nu}`,
        );
      }
      const rows = await knex.raw("PRAGMA index_list('final_entities')");
      const result = [];
      for (const row of rows) {
        const columns = await knex.raw(`PRAGMA index_info('${row.name}')`);
        result.push(
          `${row.unique}:${row.partial}:${columns
            .map((c: { name: string }) => c.name)
            .join(',')}`,
        );
      }
      return result.sort();
    };

    const original = await snapshot();
    const originalIndexes = await finalEntitiesIndexes();

    // Up: everything intact, only the new column added.
    await migrateUpOnce(knex);
    expect(await snapshot()).toEqual({
      ...original,
      final_entities: original.final_entities.map(row => ({
        ...(row as object),
        deleted_at: null,
        winner_candidate_id: null,
      })),
    });
    expect(await finalEntitiesIndexes()).toEqual(originalIndexes);

    // Down: back to exactly where we started.
    await migrateDownOnce(knex);
    expect(await snapshot()).toEqual(original);
    expect(await finalEntitiesIndexes()).toEqual(originalIndexes);

    await migrateUpOnce(knex);
    expect(await finalEntitiesIndexes()).toEqual(originalIndexes);

    // Search still cascades from final_entities after any table rebuild.
    await knex('final_entities').where('entity_id', 'b').delete();
    expect(await knex('search').pluck('entity_id')).toEqual(['a', 'a']);
    await knex('search').where('entity_id', 'a').delete();
    await knex('final_entities').delete();
    await knex('refresh_state').delete();
    await knex('stitch_queue').delete();

    // A queued request keeps its lease when the trigger replaces its ticket.
    await insertCandidate('gone', 'k:ns/gone');
    await knex('stitch_queue').insert({
      entity_ref: 'k:ns/gone',
      stitch_ticket: 'old-ticket',
      failure_count: 2,
      next_stitch_at: '2099-01-01 00:00:00',
    });
    const [before] = await knex('stitch_queue');
    await knex('refresh_state').where('entity_id', 'gone').delete();
    const [after] = await knex('stitch_queue');
    const { stitch_ticket: ticketAfter, ...restAfter } = after;
    const { stitch_ticket: _ticketBefore, ...restBefore } = before;
    expect(restAfter).toEqual({ ...restBefore, failure_count: 0 });
    expect(ticketAfter).not.toBe('old-ticket');
    await knex('stitch_queue').delete();

    // Going down removes final rows whose ID matches no candidate, and asks
    // for the ones whose ref still has a candidate to be stitched again.
    await insertCandidate('kept', 'k:ns/kept');
    await knex('final_entities').insert([
      {
        entity_id: 'kept',
        entity_ref: 'k:ns/kept',
        hash: 'h',
        final_entity: '{}',
      },
      {
        entity_id: 'old-slot',
        entity_ref: 'k:ns/recreated',
        hash: 'h',
        final_entity: '{}',
      },
      {
        entity_id: 'tombstone',
        entity_ref: 'k:ns/tombstone',
        hash: '',
        final_entity: null,
        deleted_at: knex.fn.now(),
      },
    ]);
    await insertCandidate('new-candidate', 'k:ns/recreated');

    await migrateDownOnce(knex);
    expect(await knex.schema.hasColumn('final_entities', 'deleted_at')).toBe(
      false,
    );
    expect(
      await knex.schema.hasColumn('final_entities', 'winner_candidate_id'),
    ).toBe(false);
    expect(await knex('final_entities').pluck('entity_id')).toEqual(['kept']);
    expect(await knex('stitch_queue').pluck('entity_ref')).toEqual([
      'k:ns/recreated',
    ]);
    // The cascade is back.
    await knex('refresh_state').where('entity_id', 'kept').delete();
    expect(await knex('final_entities')).toEqual([]);

    await migrateUpOnce(knex);
    expect(await knex.schema.hasColumn('final_entities', 'deleted_at')).toBe(
      true,
    );
    expect(
      await knex.schema.hasColumn('final_entities', 'winner_candidate_id'),
    ).toBe(true);

    // A retry after a partial run, with the foreign key already gone, keeps
    // tracking deletions.
    await jest
      .requireActual<{ up(knex: Knex): Promise<void> }>(
        '../../migrations/20261020000000_final_entity_tombstones',
      )
      .up(knex);
    await insertCandidate('retried', 'k:ns/retried');
    await knex('refresh_state').where('entity_id', 'retried').delete();
    expect(await knex('stitch_queue').pluck('entity_ref')).toContain(
      'k:ns/retried',
    );
  });

  it('adds processing revisions without resetting existing values on restart', async () => {
    const knex = await databases.init(databaseId);
    await migrateUntilBefore(knex, '20261227000000_processing_revision.js');
    const row = {
      entity_id: 'existing',
      entity_ref: 'component:default/existing',
      unprocessed_entity: '{}',
      errors: '[]',
      next_update_at: knex.fn.now(),
      last_discovery_at: knex.fn.now(),
    };
    await knex('refresh_state').insert(row);
    await migrateUpOnce(knex);
    const existing = () =>
      knex('refresh_state').where({ entity_id: row.entity_id });
    expect(String((await existing().first()).processing_revision)).toBe('0');
    await existing().update({ processing_revision: 42 });
    const migration = jest.requireActual<{
      up(db: Knex): Promise<void>;
    }>('../../migrations/20261227000000_processing_revision');
    await migration.up(knex);
    expect(String((await existing().first()).processing_revision)).toBe('42');
    await migrateDownOnce(knex);
    expect(
      await knex.schema.hasColumn('refresh_state', 'processing_revision'),
    ).toBe(false);
    expect(await existing().first('entity_ref')).toEqual({
      entity_ref: row.entity_ref,
    });
  });

  it('20261221000000_locations_unique_target.js', async () => {
    const knex = await databases.init(databaseId);
    await migrateUntilBefore(knex, '20261221000000_locations_unique_target.js');

    const isMysql = databaseId.startsWith('MYSQL');
    if (isMysql) {
      // The hash must not depend on the column's character set
      await knex.raw(
        'ALTER TABLE locations MODIFY target text CHARACTER SET latin1 NOT NULL',
      );
    }

    const target = 'https://example.com/a/catalog-info.yaml';
    const accented = 'https://example.com/café/catalog-info.yaml';
    const location = (id: string, t: string, type = 'url') => ({
      id,
      type,
      target: t,
      location_entity_ref: 'location:default/generated-a',
    });
    await knex('locations').insert([
      location('aaaaaaaa-0000-0000-0000-000000000002', target),
      location('aaaaaaaa-0000-0000-0000-000000000001', target),
      location('aaaaaaaa-0000-0000-0000-000000000003', target.toUpperCase()),
      location('aaaaaaaa-0000-0000-0000-000000000005', target, 'URL'),
      location('aaaaaaaa-0000-0000-0000-000000000006', accented),
      location('aaaaaaaa-0000-0000-0000-000000000007', target, 'url '),
    ]);

    await migrateUpOnce(knex);
    if (isMysql) {
      // A restart after a partial run on MySQL skips the steps that ran
      await jest
        .requireActual<{ up(knex: Knex): Promise<void> }>(
          '../../migrations/20261221000000_locations_unique_target',
        )
        .up(knex);
    }

    // Duplicates keep the lowest ID, and types and targets are compared
    // exactly
    expect(
      await knex('locations')
        .whereNot('type', 'bootstrap')
        .orderBy('id')
        .select('id', 'type', 'target'),
    ).toEqual([
      { id: 'aaaaaaaa-0000-0000-0000-000000000001', type: 'url', target },
      {
        id: 'aaaaaaaa-0000-0000-0000-000000000003',
        type: 'url',
        target: target.toUpperCase(),
      },
      { id: 'aaaaaaaa-0000-0000-0000-000000000005', type: 'URL', target },
      {
        id: 'aaaaaaaa-0000-0000-0000-000000000006',
        type: 'url',
        target: accented,
      },
      { id: 'aaaaaaaa-0000-0000-0000-000000000007', type: 'url ', target },
    ]);

    // The hash is over UTF-8, and lookups hash their input the same way
    const md5 = (t: string) => createHash('md5').update(t).digest('hex');
    const lookupHash = isMysql ? 'md5(CONVERT(? USING utf8mb4))' : 'md5(?)';
    const hashes = databaseId.startsWith('SQLITE')
      ? []
      : await knex('locations')
          .whereIn('id', [
            'aaaaaaaa-0000-0000-0000-000000000001',
            'aaaaaaaa-0000-0000-0000-000000000006',
          ])
          .orderBy('id')
          .pluck('target_hash');
    const found = databaseId.startsWith('SQLITE')
      ? []
      : await knex('locations')
          .whereRaw(`target_hash = ${lookupHash}`, [accented])
          .pluck('id');
    expect({ hashes, found }).toEqual(
      databaseId.startsWith('SQLITE')
        ? { hashes: [], found: [] }
        : {
            hashes: [md5(target), md5(accented)],
            found: ['aaaaaaaa-0000-0000-0000-000000000006'],
          },
    );

    // Older code that doesn't know about the hash is still held to it
    await expect(
      knex('locations').insert(
        location('aaaaaaaa-0000-0000-0000-000000000004', target),
      ),
    ).rejects.toThrow();
    await knex('locations')
      .where('id', 'aaaaaaaa-0000-0000-0000-000000000003')
      .update({ target: 'https://example.com/b/catalog-info.yaml' });

    await migrateDownOnce(knex);
    expect(await knex.schema.hasColumn('locations', 'target_hash')).toBe(false);
    await knex('locations').insert(
      location('aaaaaaaa-0000-0000-0000-000000000004', target),
    );
  });

  const pendingCases = ['clean upgrade'];
  if (databaseId.startsWith('MYSQL')) {
    pendingCases.push('interrupted upgrade');
  }
  it.each(pendingCases)('20270103000000_stitch_pending.js: %s', async mode => {
    const knex = await databases.init(databaseId);
    await migrateUntilBefore(knex, '20270103000000_stitch_pending.js');
    const ref = 'k:ns/a';
    const queue = () => knex('stitch_queue').where({ entity_ref: ref });
    const future = '2099-01-01 00:00:00';
    const removeCandidate = async () => {
      await knex('refresh_state').insert({
        entity_id: 'a',
        entity_ref: ref,
        source_type: 'provider',
        source_key: 'p',
        unprocessed_entity: '{}',
        errors: '[]',
        next_update_at: knex.fn.now(),
        last_discovery_at: knex.fn.now(),
      });
      await knex('refresh_state').where({ entity_id: 'a' }).del();
    };
    await knex('stitch_queue').insert(
      [0, 3].map(failure_count => ({
        entity_ref: failure_count ? ref : 'k:ns/b',
        stitch_ticket: 'old',
        failure_count,
        next_stitch_at: future,
      })),
    );
    if (mode === 'interrupted upgrade') {
      // MySQL commits both DDL statements even if CREATE TRIGGER then fails.
      await knex.schema.alterTable('stitch_queue', table => {
        table.boolean('pending').notNullable().defaultTo(true);
      });
      await knex.raw('DROP TRIGGER refresh_state_stitch_enqueue');
      await queue().update({ pending: false });
    }
    await migrateUpOnce(knex);
    expect(
      await knex('stitch_queue')
        .where({ pending: true, failure_count: 0 })
        .where('next_stitch_at', '<=', knex.fn.now()),
    ).toHaveLength(2);
    await queue().del();
    await removeCandidate();
    const inserted = await queue().where({ pending: true }).first();
    expect(inserted).toBeDefined();

    await queue().update({ pending: false, next_stitch_at: future });
    const claim = await queue().first();
    await removeCandidate();
    const pending = { ...claim, pending: inserted.pending };
    expect(await queue().first()).toEqual(pending);
    await removeCandidate();
    expect(await queue().first()).toEqual(pending);

    await queue().update({ pending: false, failure_count: 2 });
    await removeCandidate();
    expect(await queue().first()).toMatchObject({
      pending: inserted.pending,
      failure_count: 0,
      stitch_ticket: claim.stitch_ticket,
    });
    expect(
      Boolean(
        await queue().where('next_stitch_at', '<=', knex.fn.now()).first(),
      ),
    ).toBe(databaseId.startsWith('POSTGRES'));

    await migrateDownOnce(knex);
    expect(await knex.schema.hasColumn('stitch_queue', 'pending')).toBe(false);
    await removeCandidate();
    expect((await queue().first()).stitch_ticket).not.toBe(claim.stitch_ticket);
  });

  it('20261007000000_stitch_failure_count.js', async () => {
    const knex = await databases.init(databaseId);
    await migrateUntilBefore(knex, '20261007000000_stitch_failure_count.js');

    await knex('stitch_queue').insert({
      entity_ref: 'component:default/existing',
      stitch_ticket: 'existing-ticket',
      next_stitch_at: '2099-01-01 00:00:00',
    });
    const existing = await knex('stitch_queue').first();

    await migrateUpOnce(knex);
    expect(await knex('stitch_queue').first()).toEqual({
      ...existing,
      failure_count: 0,
    });

    // Older workers omit the new column when enqueueing during a rollout.
    await knex('stitch_queue').insert({
      entity_ref: 'component:default/new',
      stitch_ticket: 'new-ticket',
      next_stitch_at: '2099-01-02 00:00:00',
    });
    const inserted = await knex('stitch_queue')
      .where('entity_ref', 'component:default/new')
      .first();
    expect(inserted.failure_count).toBe(0);

    await knex('stitch_queue')
      .where('entity_ref', existing.entity_ref)
      .update({ failure_count: 3 });
    await migrateDownOnce(knex);
    expect(await knex.schema.hasColumn('stitch_queue', 'failure_count')).toBe(
      false,
    );
    const { failure_count: _failureCount, ...newRequest } = inserted;
    expect(await knex('stitch_queue').orderBy('entity_ref')).toEqual([
      existing,
      newRequest,
    ]);

    await migrateUpOnce(knex);
    expect(await knex('stitch_queue').orderBy('entity_ref')).toEqual([
      { ...existing, failure_count: 0 },
      { ...newRequest, failure_count: 0 },
    ]);
  });
});
