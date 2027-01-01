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

import { readdirSync } from 'node:fs';
import { TestDatabases } from '@backstage/backend-test-utils';

const directory = `${__dirname}/../../migrations`;
const fence = '20261228000000_bucket_fence.js';
const databases = TestDatabases.create();
jest.setTimeout(60_000);

function candidate(name: string) {
  return {
    entity_id: `id-${name}`,
    entity_ref: `k:ns/${name}`,
    unprocessed_entity: '{}',
    errors: '[]',
    next_update_at: new Date(),
    last_discovery_at: new Date(),
  };
}

describe.each(databases.eachSupportedId())('bucket migration %s', id => {
  async function legacyDatabase() {
    const db = await databases.init(id);
    for (const file of readdirSync(directory).sort()) {
      if (file >= fence) break;
      await db.migrate.up({ directory });
    }
    await db('refresh_state').insert(['a', 'b', 'c', 'd'].map(candidate));
    return db;
  }

  it('requires explicit ownership while retaining global ref uniqueness', async () => {
    const db = await databases.init(id);
    await db.migrate.latest({ directory });
    const root = {
      ...candidate('a'),
      source_type: 'provider',
      source_key: 'p',
    };
    await db('refresh_state').insert(root);
    const row = await db('refresh_state').first();
    expect(row).toMatchObject({
      bucket: '',
      ancestor_chain: '[]',
      created_at: null,
      ready_at: null,
    });
    expect(Boolean(row.orphan)).toBe(false);
    await expect(
      db('refresh_state').insert({
        ...candidate('b'),
        source_type: 'provider',
      }),
    ).rejects.toThrow();
    await expect(
      db('refresh_state').insert({ ...candidate('b'), source_key: 'p' }),
    ).rejects.toThrow();
    await expect(
      db('refresh_state').insert({
        ...root,
        entity_id: 'other',
        bucket: 'other',
      }),
    ).rejects.toThrow();
  });

  if (id.startsWith('POSTGRES')) {
    it('does not leave active children after a legacy direct parent delete', async () => {
      const db = await legacyDatabase();
      await db('refresh_state_references').insert({
        source_key: 'provider',
        target_entity_ref: 'k:ns/a',
      });
      await db('refresh_state_references').insert({
        source_entity_ref: 'k:ns/a',
        target_entity_ref: 'k:ns/b',
      });
      await db.migrate.latest({ directory });
      await db('refresh_state').where({ entity_id: 'id-a' }).delete();
      const child = await db('refresh_state')
        .where({ entity_id: 'id-b' })
        .first();
      expect(child.orphan).toBe(true);
      expect(Number(child.processing_revision)).toBe(1);
      expect(
        await db('stitch_queue').orderBy('entity_ref').pluck('entity_ref'),
      ).toEqual(['k:ns/a', 'k:ns/b']);
    });

    it('protects the snapshot between transactions until handoff', async () => {
      const db = await legacyDatabase();
      await db.migrate.up({ directory });
      await expect(db('refresh_state').del()).rejects.toThrow(/maintenance/);
      await expect(db('refresh_state_references_legacy').del()).rejects.toThrow(
        /maintenance/,
      );
      await db.migrate.up({ directory });
      await expect(db('refresh_state').del()).rejects.toThrow(/maintenance/);
      await db.migrate.latest({ directory });
      expect(await db('refresh_state').del()).toBe(4);
    });
  }

  if (id === 'SQLITE_3') {
    it('indexes ownership in child lookup order', async () => {
      const db = await databases.init(id);
      await db.migrate.latest({ directory });
      expect(await db.raw('PRAGMA index_list(refresh_state)')).toContainEqual(
        expect.objectContaining({
          name: 'refresh_state_bucket_uniq',
          unique: 1,
        }),
      );
      const columns = await db.raw(
        'PRAGMA index_info(refresh_state_bucket_uniq)',
      );
      expect(columns.map((c: { name: string }) => c.name)).toEqual([
        'source_type',
        'source_key',
        'bucket',
        'entity_ref',
      ]);
    });
  }

  it('converts exact ownership and rotates pending work across checkpoints', async () => {
    const db = await legacyDatabase();
    await db('refresh_state').update({
      unprocessed_hash: 'hash',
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
    await db.migrate.up({ directory });
    expect(await db.schema.hasTable('locations_migrating')).toBe(true);
    expect(await db.schema.hasTable('refresh_state_references_legacy')).toBe(
      true,
    );
    expect(await db.schema.hasColumn('refresh_state', 'unprocessed_hash')).toBe(
      false,
    );
    await db.migrate.up({ directory });
    await db.migrate.latest({ directory });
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
    expect(rows[2].input_hash).toBe('hash');
    expect(Number(rows[2].processing_revision)).toBe(3);
    expect(await db('refresh_keys')).toHaveLength(1);
    const ticket = await db('stitch_queue').first();
    expect(ticket.stitch_ticket).not.toBe('old');
    expect(
      await db('stitch_queue').where('next_stitch_at', '<=', db.fn.now()),
    ).toHaveLength(1);
    await db('refresh_state').where({ entity_id: 'id-c' }).del();
    expect(
      await db('stitch_queue').where({ entity_ref: 'k:ns/c' }),
    ).toHaveLength(1);
  });

  it('rejects unsupported edges, multiple owners and cycles before maintenance', async () => {
    const db = await legacyDatabase();
    const edges = 'refresh_state_references';
    await db(edges).insert({
      source_entity_ref: 'k:ns/a',
      target_entity_ref: 'k:ns/b',
    });
    for (const [source, error] of [
      [{ source_key: 'p', source_entity_ref: 'k:ns/b' }, /unsupported/i],
      [{ source_key: 'p', target_entity_ref: 'k:ns/b' }, /multiple owners/i],
      [{ source_entity_ref: 'k:ns/b' }, /cycle/i],
    ] as const) {
      await db(edges).insert({ target_entity_ref: 'k:ns/a', ...source });
      await expect(db.migrate.up({ directory })).rejects.toThrow(error);
      expect(await db.schema.hasTable('locations')).toBe(true);
      expect(
        await db.schema.hasColumn('refresh_state', 'unprocessed_hash'),
      ).toBe(true);
      await db(edges)
        .whereNot({ source_entity_ref: 'k:ns/a' })
        .orWhereNull('source_entity_ref')
        .del();
    }
  });
});
