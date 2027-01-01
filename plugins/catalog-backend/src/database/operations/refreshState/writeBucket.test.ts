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

import { TestDatabases } from '@backstage/backend-test-utils';
import { createDeferred } from '@backstage/types';
import { Knex } from 'knex';
import { applyDatabaseMigrations } from '../../migrations';
import { PreparedDeferredEntity } from '../../types';
import { prepareDeferredEntity } from '../../util';
import { writeBucket } from './writeBucket';

jest.setTimeout(60_000);

const databases = TestDatabases.create();

function item(name: string, locationKey?: string, title?: string) {
  return prepareDeferredEntity(name, {
    entity: { apiVersion: 'v1', kind: 'Component', metadata: { name, title } },
    locationKey,
  });
}

describe.each(databases.eachSupportedId())('writeBucket, %p', databaseId => {
  let knex: Knex;

  beforeEach(async () => {
    knex = await databases.init(databaseId);
    await applyDatabaseMigrations(knex);
  });

  function row(ref: string) {
    return knex('refresh_state').where({ entity_ref: ref }).first();
  }

  function provider(
    key: string,
    items: PreparedDeferredEntity[],
    removed?: string[],
  ) {
    return knex.transaction(tx =>
      writeBucket(
        tx,
        { type: 'provider', key },
        removed ? { type: 'delta', items, removed } : { type: 'full', items },
      ),
    );
  }

  async function children(ref: string, ...names: string[]) {
    const parent = await row(ref);
    return knex.transaction(tx =>
      writeBucket(
        tx,
        { type: 'entity', key: parent.entity_id, ref },
        {
          type: 'full',
          items: names.map(name => item(name)),
        },
      ),
    );
  }

  if (databaseId.startsWith('POSTGRES')) {
    it('reconciles a concurrent first assertion without losing unrelated inserts', async () => {
      const first = await knex.transaction();
      try {
        await writeBucket(
          first,
          { type: 'provider', key: 'first' },
          { type: 'full', items: [item('shared', 'A')] },
        );
        const conflicting = item('shared', 'B');
        // The second writer cannot see the uncommitted row in its locking read.
        const inserting = createDeferred();
        const second = knex.transaction(async tx => {
          tx.on('query', ({ sql }: { sql: string }) => {
            if (sql.startsWith('insert into "refresh_state"')) {
              inserting.resolve();
            }
          });
          return writeBucket(
            tx,
            { type: 'provider', key: 'second' },
            { type: 'delta', removed: [], items: [conflicting, item('other')] },
          );
        });
        await Promise.race([inserting, second]);
        await first.commit();
        await expect(second).resolves.toEqual([
          { item: conflicting, existingKey: 'A' },
        ]);
        expect((await row('other')).source_key).toBe('second');
        expect((await row('shared')).source_key).toBe('first');
      } finally {
        if (!first.isCompleted()) await first.rollback();
      }
    });
  }

  it('leaves a withdrawn subtree alone when the former parent is removed', async () => {
    await provider('p', [item('parent')]);
    await children('parent', 'child');
    await children('child', 'leaf');
    await children('parent');
    const child = await row('child');
    const leaf = await row('leaf');
    await provider('p', []);
    expect(await row('parent')).toBeUndefined();
    expect(await row('child')).toEqual(child);
    expect(await row('leaf')).toEqual(leaf);
  });

  it('keeps case-distinct provider buckets separate', async () => {
    await provider('Foo', [item('a')]);
    await provider('foo', [item('b')]);
    expect(
      await knex('refresh_state').orderBy('entity_ref').pluck('source_key'),
    ).toEqual(['Foo', 'foo']);
    await provider('Foo', []);
    expect(await knex('refresh_state').pluck('entity_ref')).toEqual(['b']);
  });

  it('updates changed inputs and keys in place without replacing processing results', async () => {
    const original = item('a', 'key');
    await provider('p', [original, item('b', 'old'), item('c')]);
    await knex('refresh_state').update({
      errors: '[{"message":"previous"}]',
      processing_revision: 7,
      next_update_at: '2037-01-01 00:00:00',
    });
    const a = await row('a');
    const b = await row('b');
    const c = await row('c');
    expect(a.unprocessed_entity_hash).toBe(original.hash);
    expect(a.created_at).not.toBeNull();
    expect(a.ready_at).toBeNull();

    const changed = item('a', 'key', 'changed');
    const unkeyed = item('b');
    await provider('p', [changed, unkeyed, item('c')], ['a']);

    for (const { before, input } of [
      { before: a, input: changed },
      { before: b, input: unkeyed },
    ]) {
      const current = await row(input.entityRef);
      expect(current).toMatchObject({
        entity_id: before.entity_id,
        created_at: before.created_at,
        errors: before.errors,
        unprocessed_entity_hash: input.hash,
        location_key: input.locationKey ?? null,
      });
      expect(JSON.parse(current.unprocessed_entity)).toEqual(input.entity);
      expect(Number(current.processing_revision)).toBe(8);
      expect(new Date(current.next_update_at).getTime()).toBeLessThan(
        Date.parse('2037-01-01'),
      );
    }
    expect(await row('c')).toEqual(c);
    expect(await knex('stitch_queue')).toEqual([]);
  });

  it('reports keyed conflicts without blocking a compatible takeover in the same delta', async () => {
    await provider('first', [item('a', 'A'), item('b', 'B')]);
    const a = await row('a');
    const b = await row('b');
    const conflicting = item('a', 'other');
    await expect(
      provider('second', [conflicting, item('b', 'B')], ['a']),
    ).resolves.toEqual([{ item: conflicting, existingKey: 'A' }]);
    expect(await row('a')).toEqual(a);
    expect(await row('b')).toMatchObject({
      entity_id: b.entity_id,
      source_key: 'second',
    });
    expect(await knex('stitch_queue').pluck('entity_ref')).toEqual(['b']);
  });

  it('reclaims unchanged orphan inputs and fences stale claims only once', async () => {
    const emit = () => provider('p', [item('a')], []);
    await emit();
    const initial = await row('a');
    await knex('refresh_state').update({
      source_type: 'unknown',
      source_key: initial.entity_id,
      orphan: true,
    });
    await emit();
    const current = await row('a');
    expect(current).toMatchObject({
      entity_id: initial.entity_id,
      source_type: 'provider',
      source_key: 'p',
      bucket: '',
    });
    expect(Boolean(current.orphan)).toBe(false);
    expect(Number(current.processing_revision)).toBe(
      Number(initial.processing_revision) + 1,
    );
    const queue = await knex('stitch_queue');
    expect(queue).toMatchObject([{ entity_ref: 'a' }]);
    await emit();
    expect(await row('a')).toEqual(current);
    expect(await knex('stitch_queue')).toEqual(queue);
  });

  it('orphans an omitted child only once and restitches it on reassertion', async () => {
    await provider('p', [item('parent')]);
    await children('parent', 'child');
    const initial = await row('child');
    await children('parent');
    const orphan = await row('child');
    expect(Boolean(orphan.orphan)).toBe(true);
    expect(Number(orphan.processing_revision)).toBe(
      Number(initial.processing_revision) + 1,
    );
    const queue = await knex('stitch_queue');
    expect(queue).toMatchObject([{ entity_ref: 'child' }]);
    await children('parent');
    expect(await row('child')).toEqual(orphan);
    expect(await knex('stitch_queue')).toEqual(queue);

    await children('parent', 'child');
    const reclaimed = await row('child');
    expect(reclaimed.entity_id).toBe(initial.entity_id);
    expect(Boolean(reclaimed.orphan)).toBe(false);
    expect(Number(reclaimed.processing_revision)).toBe(
      Number(orphan.processing_revision) + 1,
    );
    expect((await knex('stitch_queue').first()).stitch_ticket).not.toBe(
      queue[0].stitch_ticket,
    );
  });

  it('repairs a withdrawn subtree only when its moved parent reclaims it', async () => {
    await provider('p', [item('a'), item('b')]);
    await children('a', 'child');
    await children('child', 'leaf');
    await children('a');
    const leaf = await row('leaf');
    await children('b', 'a');
    expect(await row('leaf')).toEqual(leaf);
    await children('a', 'child');
    expect(JSON.parse((await row('leaf')).ancestor_chain)).toEqual([
      'child',
      'a',
      'b',
    ]);
  });

  it('reschedules descendants when moving a subtree and rejects cycles', async () => {
    await provider('p', [item('a'), item('b')]);
    await children('a', 'c');
    await children('c', 'd');
    const before = await row('d');
    await children('b', 'c');
    const d = await row('d');
    expect(JSON.parse(d.ancestor_chain)).toEqual(['c', 'b']);
    expect(Number(d.processing_revision)).toBe(
      Number(before.processing_revision) + 1,
    );
    await expect(children('d', 'b')).rejects.toThrow(
      'Invalid candidate ancestry for b',
    );
  });

  it('allows 32 ancestors but rolls back a move that would push a descendant past the limit', async () => {
    await provider('p', [item('parent'), item('root')]);
    await children('root', 'leaf');
    const ancestors = Array.from({ length: 31 }, (_, i) => `ancestor-${i}`);
    await knex('refresh_state')
      .where({ entity_ref: 'parent' })
      .update({
        ancestor_chain: JSON.stringify(ancestors),
      });
    await children('parent', 'child');
    const child = await row('child');
    expect(JSON.parse(child.ancestor_chain)).toEqual(['parent', ...ancestors]);
    await expect(children('child', 'too-deep')).rejects.toThrow(
      'Invalid candidate ancestry for too-deep',
    );

    const root = await row('root');
    await expect(children('parent', 'root')).rejects.toThrow(
      'Invalid candidate ancestry for leaf',
    );
    expect(await row('root')).toEqual(root);
    expect(await row('child')).toEqual(child);
    expect(await knex('stitch_queue')).toEqual([]);
  });
});
