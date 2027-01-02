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
import { writeBucket } from '../database/operations/refreshState/writeBucket';
import { prepareDeferredEntity } from '../database/util';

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

  it('upgrades existing candidates to require uniqueness only within an owner bucket', async () => {
    const db = await databases.init(id);
    for (const file of readdirSync(directory).sort()) {
      await db.migrate.up({ directory });
      if (file === '20261228000002_bucket_handoff.js') break;
    }
    const root = {
      ...candidate('a'),
      source_type: 'provider',
      source_key: 'p',
    };
    await db('refresh_state').insert(root);
    await db.migrate.latest({ directory });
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
    await db('refresh_state').insert({
      ...root,
      entity_id: 'other',
      bucket: 'other',
    });
    await db('refresh_state').insert({
      ...root,
      entity_id: 'child',
      source_type: 'entity',
    });
    const prefix = 'x'.repeat(255);
    for (const [i, suffix] of ['a', 'A', 'a '].entries()) {
      await db('refresh_state').insert({
        ...root,
        entity_id: `long-${i}`,
        source_key: prefix + suffix,
      });
    }
    await expect(
      db('refresh_state').insert({
        ...root,
        entity_id: 'duplicate',
        source_key: `${prefix}a`,
      }),
    ).rejects.toThrow(/unique|duplicate/i);
  });

  if (id.startsWith('POSTGRES')) {
    it('only restores global uniqueness when no candidates share a ref', async () => {
      const db = await databases.init(id);
      for (const file of readdirSync(directory).sort()) {
        await db.migrate.up({ directory });
        if (file === '20270102000000_multiple_candidates.js') break;
      }
      const root = {
        ...candidate('a'),
        source_type: 'provider',
        source_key: 'p',
      };
      const other = { ...root, entity_id: 'other', bucket: 'other' };
      await db('refresh_state').insert(root);
      await db('refresh_state').insert(other);
      await expect(db.migrate.down({ directory })).rejects.toThrow(
        /multiple candidates.*k:ns\/a/i,
      );
      await db('refresh_state').where({ entity_id: 'other' }).del();
      await db.migrate.down({ directory });
      await expect(db('refresh_state').insert(other)).rejects.toThrow(
        /unique/i,
      );
      await db.migrate.latest({ directory });
      await db('refresh_state').insert(other);
    });

    it('protects the snapshot between transactions until handoff', async () => {
      const db = await legacyDatabase();
      await db.migrate.up({ directory });
      expect(await db.schema.hasTable('locations_migrating')).toBe(true);
      await expect(db('refresh_state').del()).rejects.toThrow(/maintenance/);
      await expect(db('refresh_state_references_legacy').del()).rejects.toThrow(
        /maintenance/,
      );
      await db.migrate.up({ directory });
      await expect(db('refresh_state').del()).rejects.toThrow(/maintenance/);
      await db.migrate.latest({ directory });
      const stats = await db('pg_stats')
        .whereRaw('schemaname = current_schema()')
        .where({ tablename: 'refresh_state' })
        .whereIn('attname', ['source_type', 'source_key', 'bucket', 'orphan'])
        .pluck('attname');
      expect(stats.sort()).toEqual([
        'bucket',
        'orphan',
        'source_key',
        'source_type',
      ]);
      const index = await db('pg_indexes')
        .whereRaw('schemaname = current_schema()')
        .where({
          tablename: 'refresh_state',
          indexname: 'refresh_state_orphan_idx',
        })
        .first('indexdef');
      expect(index?.indexdef).toMatch(/\(entity_id\) WHERE \(orphan = true\)/i);
      expect(await db('refresh_state').del()).toBe(4);
    });
  }

  if (id === 'MYSQL_8') {
    it('compares ownership keys exactly from creation through handoff', async () => {
      const db = await legacyDatabase();
      const columns = () =>
        db('information_schema.columns')
          .whereRaw('table_schema = DATABASE()')
          .where('table_name', 'refresh_state')
          .whereIn('column_name', ['source_type', 'source_key', 'bucket'])
          .pluck('COLLATION_NAME');
      const expected = Array(3).fill('utf8mb4_0900_bin');
      await db.migrate.up({ directory });
      expect(await columns()).toEqual(expected);
      await db.migrate.latest({ directory });
      expect(await columns()).toEqual(expected);

      const owner = {
        source_type: 'provider',
        source_key: 'Café',
        bucket: 'Repo',
      };
      await db('refresh_state').insert({ ...candidate('repo'), ...owner });
      const matches = (key: typeof owner) =>
        db('refresh_state').where(key).pluck('entity_id');
      expect(await matches(owner)).toEqual(['id-repo']);
      expect(await matches({ ...owner, source_key: 'Cafe' })).toEqual([]);
      expect(await matches({ ...owner, bucket: 'repo' })).toEqual([]);
      expect(await matches({ ...owner, bucket: 'Repo ' })).toEqual([]);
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
      expect(await db.raw('PRAGMA index_list(refresh_state)')).toContainEqual(
        expect.objectContaining({
          name: 'refresh_state_entity_ref_idx',
          unique: 0,
        }),
      );
      expect(await db.raw('PRAGMA foreign_key_check')).toEqual([]);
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

  it('rejects chains deeper than the writer supports before maintenance', async () => {
    const db = await legacyDatabase();
    const chain = Array.from({ length: 34 }, (_, i) => candidate(`depth-${i}`));
    await db('refresh_state').insert(chain);
    await db('refresh_state_references').insert(
      chain.slice(1).map((row, i) => ({
        source_entity_ref: chain[i].entity_ref,
        target_entity_ref: row.entity_ref,
      })),
    );
    await expect(db.migrate.up({ directory })).rejects.toThrow(
      /depth of 32.*k:ns\/depth-33/i,
    );
    expect(await db.schema.hasTable('catalog_bucket_conversion')).toBe(false);
    await db('refresh_state_references')
      .where({ target_entity_ref: chain[33].entity_ref })
      .del();
    await db.migrate.latest({ directory });
    const deepest = await db('refresh_state')
      .where({ entity_id: chain[32].entity_id })
      .first();
    expect(JSON.parse(deepest.ancestor_chain)).toHaveLength(32);
  });

  it('identifies duplicate winners before maintenance and allows retry', async () => {
    const db = await legacyDatabase();
    await db('final_entities').insert(
      ['a', 'b'].map(name => ({
        entity_id: `id-${name}`,
        entity_ref: `k:ns/${name}`,
        winner_candidate_id: 'id-c',
        hash: 'h',
        final_entity: '{}',
      })),
    );
    await expect(db.migrate.up({ directory })).rejects.toThrow(
      /duplicate winner_candidate_id.*id-c.*k:ns\/a.*k:ns\/b/i,
    );
    expect(await db.schema.hasTable('catalog_bucket_conversion')).toBe(false);
    await db('final_entities').update({ winner_candidate_id: null });
    await db.migrate.up({ directory });
  });

  it('keeps one legacy owner and schedules only displaced parents to re-emit', async () => {
    const db = await legacyDatabase();
    await db('refresh_state').update({
      result_hash: 'accepted',
      next_update_at: '2099-01-01 00:00:00',
    });
    await db('refresh_state_references').insert([
      { source_key: 'other', target_entity_ref: 'k:ns/b' },
      { source_key: 'P', target_entity_ref: 'k:ns/a' },
      { source_key: 'p', target_entity_ref: 'k:ns/a' },
      { source_entity_ref: 'k:ns/b', target_entity_ref: 'k:ns/a' },
      { source_entity_ref: 'k:ns/b', target_entity_ref: 'k:ns/c' },
      { source_entity_ref: 'k:ns/a', target_entity_ref: 'k:ns/c' },
      { source_entity_ref: 'k:ns/a', target_entity_ref: 'k:ns/c' },
      { source_entity_ref: 'k:ns/c', target_entity_ref: 'k:ns/d' },
    ]);
    await db.migrate.latest({ directory });
    const rows = await db('refresh_state').orderBy('entity_id');
    expect(rows.map(r => [r.entity_id, r.source_type, r.source_key])).toEqual([
      ['id-a', 'provider', 'p'],
      ['id-b', 'provider', 'other'],
      ['id-c', 'entity', 'id-a'],
      ['id-d', 'entity', 'id-c'],
    ]);
    expect(JSON.parse(rows[3].ancestor_chain)).toEqual(['k:ns/c', 'k:ns/a']);
    expect(rows.map(r => Number(r.processing_revision))).toEqual([0, 1, 0, 0]);
    expect(rows.map(r => r.result_hash)).toEqual([
      'accepted',
      'child-was-displaced',
      'accepted',
      'accepted',
    ]);
    expect(
      await db('refresh_state')
        .where('next_update_at', '<=', db.fn.now())
        .pluck('entity_id'),
    ).toEqual(['id-b']);

    await db.transaction(tx =>
      writeBucket(
        tx,
        { type: 'entity', key: 'id-b', ref: 'k:ns/b', stitchRefs: new Set() },
        {
          type: 'full',
          items: ['a', 'c'].map(name =>
            prepareDeferredEntity(`k:ns/${name}`, {
              entity: {
                apiVersion: 'v1',
                kind: 'K',
                metadata: { namespace: 'ns', name },
              },
            }),
          ),
        },
      ),
    );
    expect(
      await db('refresh_state')
        .where({ source_key: 'id-b' })
        .orderBy('entity_ref')
        .pluck('entity_ref'),
    ).toEqual(['k:ns/a', 'k:ns/c']);
    expect(
      await db('refresh_state')
        .where({ entity_ref: 'k:ns/c' })
        .orderBy('source_key')
        .pluck('source_key'),
    ).toEqual(['id-a', 'id-b']);
  });

  it('rejects a cycle even when a discarded edge leads into it from a root', async () => {
    const db = await legacyDatabase();
    await db('refresh_state_references').insert([
      { source_entity_ref: 'k:ns/c', target_entity_ref: 'k:ns/a' },
      { source_entity_ref: 'k:ns/b', target_entity_ref: 'k:ns/a' },
      { source_entity_ref: 'k:ns/a', target_entity_ref: 'k:ns/b' },
    ]);
    await expect(db.migrate.up({ directory })).rejects.toThrow(
      /ownership cycle/,
    );
    expect(await db.schema.hasTable('catalog_bucket_conversion')).toBe(false);
  });

  it('rejects unsupported edges and cycles before maintenance', async () => {
    const db = await legacyDatabase();
    const edges = 'refresh_state_references';
    await db(edges).insert({
      source_entity_ref: 'k:ns/a',
      target_entity_ref: 'k:ns/b',
    });
    for (const [source, error] of [
      [
        { source_key: 'p', source_entity_ref: 'k:ns/b' },
        /conflicting sources.*k:ns\/b.*k:ns\/a/i,
      ],
      [{ source_key: '' }, /empty source key.*k:ns\/a/i],
      [{ source_entity_ref: 'k:ns/b' }, /ownership cycle:.*k:ns\/[ab]/i],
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
