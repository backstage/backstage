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

import { TestDatabases } from '@backstage/backend-test-utils';
import { Knex } from 'knex';
import { applyDatabaseMigrations } from '../../migrations';
import { FilterPredicate } from '@backstage/filter-predicates';
import { getMaxGeneration, readEntityChanges } from './readEntityChanges';
import { parseEntityChangeRefs } from './entityRefs';

jest.setTimeout(60_000);
const databases = TestDatabases.create();

type Row = {
  ref: string;
  generation: number | null;
  deleted?: boolean;
  owner?: string;
};

// PostgreSQL's commit-time trigger allocates its own generation for every
// inserted body, so set the wanted one afterwards. Writing only the generation
// doesn't fire the trigger.
async function setGeneration(
  knex: Knex,
  entityId: string,
  generation: number | null,
) {
  await knex('final_entities')
    .where('entity_id', entityId)
    .update({ generation });
}

async function seed(knex: Knex, rows: Row[]) {
  for (const row of rows) {
    const id = `id-${row.ref}`;
    const body = JSON.stringify({ metadata: { name: row.ref } });
    // Final rows need a candidate until tombstones drop that foreign key
    await knex('refresh_state').insert({
      entity_id: id,
      entity_ref: row.ref,
      unprocessed_entity: '{}',
      errors: '[]',
      next_update_at: knex.fn.now(),
      last_discovery_at: knex.fn.now(),
    });
    await knex('final_entities').insert({
      entity_id: id,
      entity_ref: row.ref,
      hash: row.deleted ? '' : 'h',
      final_entity: row.deleted ? null : body,
      generation: row.generation,
    });
    await setGeneration(knex, id, row.generation);
    if (row.owner && !row.deleted) {
      await knex('search').insert({
        entity_id: id,
        key: 'spec.owner',
        value: row.owner,
        original_value: row.owner,
      });
    }
  }
}

async function readAll(
  knex: Knex,
  options: Omit<Parameters<typeof readEntityChanges>[1], 'afterGeneration'>,
) {
  const pages: string[][] = [];
  let position = '0';
  for (;;) {
    const page = await readEntityChanges(knex, {
      ...options,
      afterGeneration: position,
    });
    if (page.nextGeneration === position) {
      return pages;
    }
    pages.push(page.rows.map(r => r.entityRef));
    position = page.nextGeneration;
  }
}

describe.each(databases.eachSupportedId())('readEntityChanges, %p', id => {
  it('reads in generation order without splitting a generation', async () => {
    const knex = await databases.init(id);
    await applyDatabaseMigrations(knex);

    expect(await getMaxGeneration(knex)).toBe('0');
    expect(
      await readEntityChanges(knex, { afterGeneration: '0', limit: 2 }),
    ).toEqual({ rows: [], nextGeneration: '0', caughtUp: true });

    await seed(knex, [
      { ref: 'component:default/legacy', generation: null },
      { ref: 'component:default/a', generation: 1 },
      { ref: 'component:default/b', generation: 2 },
      { ref: 'component:default/c', generation: 2 },
      { ref: 'component:default/d', generation: 2 },
      { ref: 'component:default/e', generation: 3, deleted: true },
    ]);
    expect(await getMaxGeneration(knex)).toBe('3');

    // The limit lands inside generation 2, so the page takes all of it
    const first = await readEntityChanges(knex, {
      afterGeneration: '0',
      limit: 2,
    });
    expect(first.rows.map(r => r.entityRef).sort()).toEqual([
      'component:default/a',
      'component:default/b',
      'component:default/c',
      'component:default/d',
    ]);
    expect(first.nextGeneration).toBe('2');

    const second = await readEntityChanges(knex, {
      afterGeneration: '2',
      limit: 2,
    });
    expect(second).toEqual({
      rows: [{ entityRef: 'component:default/e', deleted: true }],
      nextGeneration: '3',
      caughtUp: true,
    });

    // Legacy rows without a generation never show up
    expect((await readAll(knex, { limit: 1 })).flat()).not.toContain(
      'component:default/legacy',
    );
  });

  it('bounds each filtered read to a window, and reads given refs by ref', async () => {
    const knex = await databases.init(id);
    await applyDatabaseMigrations(knex);
    await seed(knex, [
      { ref: 'component:default/c1', generation: 1 },
      { ref: 'component:default/c2', generation: 2 },
      { ref: 'component:default/c3', generation: 3 },
      { ref: 'component:default/c4', generation: 4 },
      { ref: 'component:default/c5', generation: 5 },
      { ref: 'group:default/g1', generation: 6, owner: 'me' },
      { ref: 'group:default/g2', generation: 6, owner: 'me' },
      { ref: 'group:default/g3', generation: 7, owner: 'me' },
    ]);

    // A window with no matches moves the position on without being caught up
    const skipped = await readEntityChanges(knex, {
      afterGeneration: '0',
      limit: 1,
      filter: { 'spec.owner': 'me' },
      windowSize: 3,
    });
    expect(skipped).toEqual({ rows: [], nextGeneration: '3', caughtUp: false });

    // Windows of three rows: a window with no matches moves the position on,
    // then the matching groups show up
    const pages = await readAll(knex, {
      limit: 1,
      filter: { 'spec.owner': 'me' },
      windowSize: 3,
    });
    expect(pages.map(p => p.sort())).toEqual([
      [],
      ['group:default/g1', 'group:default/g2'],
      ['group:default/g3'],
    ]);

    // Given refs are paged in memory, without splitting a generation
    const entityRefs = parseEntityChangeRefs([
      'group:default/g3',
      'group:default/g2',
      'group:default/g1',
      'component:default/c1',
    ]);
    const first = await readEntityChanges(knex, {
      afterGeneration: '0',
      limit: 2,
      entityRefs,
      windowSize: 1,
    });
    expect(first.rows.map(r => r.entityRef).sort()).toEqual([
      'component:default/c1',
      'group:default/g1',
      'group:default/g2',
    ]);
    expect(first.nextGeneration).toBe('6');
    expect(first.caughtUp).toBe(false);
    expect(
      await readEntityChanges(knex, {
        afterGeneration: '6',
        limit: 2,
        entityRefs,
      }),
    ).toEqual({
      rows: [{ entityRef: 'group:default/g3', deleted: false }],
      nextGeneration: '7',
      caughtUp: true,
    });
  });

  it('limits reads to exact entity refs, including tombstones', async () => {
    const knex = await databases.init(id);
    await applyDatabaseMigrations(knex);
    await seed(knex, [
      { ref: 'user:default/alice', generation: 1 },
      { ref: 'group:default/team', generation: 2 },
      { ref: 'group:other/team', generation: 3, deleted: true },
      { ref: 'component:default/foo', generation: 4 },
      { ref: 'component:default/foo_bar', generation: 5 },
    ]);

    const read = async (entityRefs: string[]) =>
      (
        await readEntityChanges(knex, {
          afterGeneration: '0',
          limit: 100,
          entityRefs: parseEntityChangeRefs(entityRefs),
        })
      ).rows.sort((a, b) => a.entityRef.localeCompare(b.entityRef));

    // Refs are matched exactly and case insensitively, with the default
    // namespace filled in
    expect(await read(['Component:default/Foo', 'user:alice'])).toEqual([
      { entityRef: 'component:default/foo', deleted: false },
      { entityRef: 'user:default/alice', deleted: false },
    ]);
    expect(await read(['group:other/team', 'group:missing/team'])).toEqual([
      { entityRef: 'group:other/team', deleted: true },
    ]);
  });

  it('applies filters correctly to tombstones, long lists and windows', async () => {
    const knex = await databases.init(id);
    await applyDatabaseMigrations(knex);
    await seed(knex, [
      { ref: 'component:default/c8', generation: 8, owner: 'them' },
      { ref: 'component:default/c9', generation: 9, owner: 'them' },
      { ref: 'component:default/gone', generation: 10, deleted: true },
      { ref: 'component:default/mine', generation: 11, owner: 'me' },
    ]);
    const read = (filter: FilterPredicate, windowSize?: number) =>
      readEntityChanges(knex, {
        afterGeneration: '0',
        // The window is never smaller than the limit
        limit: windowSize ?? 10,
        filter,
        windowSize,
      });

    // A negated condition doesn't match tombstones, which have no search rows
    expect((await read({ $not: { 'spec.owner': 'them' } })).rows).toEqual([
      { entityRef: 'component:default/mine', deleted: false },
    ]);

    // Long lists can be matched through a join, which must apply to the
    // whole query
    const owners = Array.from({ length: 20 }, (_, i) => `owner-${i}`);
    expect(
      (await read({ 'spec.owner': { $in: [...owners, 'me'] } })).rows,
    ).toEqual([{ entityRef: 'component:default/mine', deleted: false }]);

    // Windows end at the right generation across a change in digit count
    await expect(read({ 'spec.owner': 'me' }, 2)).resolves.toEqual({
      rows: [],
      nextGeneration: '9',
      caughtUp: false,
    });
  });

  it('advances past rows that are filtered out', async () => {
    const knex = await databases.init(id);
    await applyDatabaseMigrations(knex);
    await seed(knex, [
      { ref: 'component:default/mine', generation: 1, owner: 'me' },
      { ref: 'component:default/theirs-1', generation: 2, owner: 'them' },
      { ref: 'component:default/theirs-2', generation: 3, owner: 'them' },
      { ref: 'component:default/gone', generation: 4, deleted: true },
    ]);

    const filter = { 'spec.owner': 'me' };

    // A short page skips straight to the highest generation. Tombstones
    // can't pass a filter, since they have no search rows.
    const page = await readEntityChanges(knex, {
      afterGeneration: '0',
      limit: 10,
      filter,
    });
    expect(page.nextGeneration).toBe('4');
    expect(page.rows).toEqual([
      { entityRef: 'component:default/mine', deleted: false },
    ]);

    // Scanning only rows that are all filtered out still moves forward
    const filteredOut = await readEntityChanges(knex, {
      afterGeneration: '1',
      limit: 10,
      entityRefs: ['component:default/theirs-1'],
      filter,
    });
    expect(filteredOut).toEqual({
      rows: [],
      nextGeneration: '4',
      caughtUp: true,
    });
  });
});
