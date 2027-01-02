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
import { markForStitching } from '../stitcher/markForStitching';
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

  async function emit(tx: Knex.Transaction, ref: string, ...names: string[]) {
    const parent = await tx('refresh_state')
      .where({ entity_ref: ref })
      .forUpdate()
      .first();
    const stitchRefs = new Set<string>();
    const conflicts = await writeBucket(
      tx,
      { type: 'entity', key: parent.entity_id, ref, stitchRefs },
      { type: 'full', items: names.map(name => item(name)) },
    );
    await markForStitching({ knex: tx, entityRefs: stitchRefs });
    return conflicts;
  }

  function children(ref: string, ...names: string[]) {
    return knex.transaction(tx => emit(tx, ref, ...names));
  }

  if (databaseId.startsWith('POSTGRES')) {
    it('serializes full and delta writes even when the provider has no visible rows', async () => {
      const source = { type: 'provider', key: 'p' } as const;
      await knex.transaction(async first => {
        await writeBucket(first, source, { type: 'full', items: [item('a')] });
        // Disjoint refs cannot rely on row locks to protect the snapshot.
        for (const mutation of [
          { type: 'full' as const, items: [item('b')] },
          { type: 'delta' as const, items: [item('b')], removed: ['a'] },
        ]) {
          await expect(
            knex.transaction(async second => {
              await second.raw("SET LOCAL lock_timeout = '200ms'");
              await writeBucket(second, source, mutation);
            }),
          ).rejects.toMatchObject({ code: '55P03' });
        }
        await provider('other', [item('independent')]);
      });
      await provider('p', [item('b')]);
      expect(
        await knex('refresh_state').orderBy('entity_ref').pluck('entity_ref'),
      ).toEqual(['b', 'independent']);
    });

    it('keeps concurrent first assertions from different providers', async () => {
      const first = await knex.transaction();
      try {
        await writeBucket(
          first,
          { type: 'provider', key: 'first' },
          { type: 'full', items: [item('shared', 'A')] },
        );
        const secondItem = item('shared', 'B');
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
            { type: 'delta', removed: [], items: [secondItem, item('other')] },
          );
        });
        await Promise.race([inserting, second]);
        await first.commit();
        await expect(second).resolves.toEqual([]);
        expect((await row('other')).source_key).toBe('second');
        expect(
          await knex('refresh_state')
            .where({ entity_ref: 'shared' })
            .orderBy('source_key')
            .pluck('source_key'),
        ).toEqual(['first', 'second']);
      } finally {
        if (!first.isCompleted()) await first.rollback();
      }
    });
  }

  it('writes replacements before locking the queue, including a promoted child', async () => {
    await provider('p', [item('root')]);
    await children('root', 'child');
    await knex('stitch_queue').delete();
    const queries: string[] = [];
    await knex.transaction(async tx => {
      tx.on('query', ({ sql }: { sql: string }) =>
        queries.push(sql.toLowerCase()),
      );
      await writeBucket(
        tx,
        { type: 'provider', key: 'p' },
        {
          type: 'delta',
          items: [item('child'), item('new')],
          removed: ['root'],
        },
      );
    });
    const queue = queries.findIndex(sql => sql.includes('stitch_queue'));
    expect(queries.filter(sql => sql.includes('stitch_queue'))).toHaveLength(1);
    expect(
      queries
        .slice(0, queue)
        .some(
          sql => sql.includes('insert into') && sql.includes('refresh_state'),
        ),
    ).toBe(true);
    expect(
      queries
        .slice(queue)
        .some(
          sql => sql.includes('delete from') && sql.includes('refresh_state'),
        ),
    ).toBe(true);
    expect((await row('child')).source_type).toBe('provider');
    expect(
      await knex('stitch_queue').orderBy('entity_ref').pluck('entity_ref'),
    ).toEqual(['child', 'new', 'root']);
  });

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

    await knex('stitch_queue').delete();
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
    expect(await knex('stitch_queue').pluck('entity_ref')).toEqual(['b']);
  });

  it('queues new candidates but not identical deltas, and withdraws only its own refs', async () => {
    const items = [item('a', 'A'), item('b')];
    await provider('first', items);
    const original = await knex('refresh_state').orderBy('entity_ref');
    await knex('stitch_queue').delete();
    await expect(provider('second', items, [])).resolves.toEqual([]);
    const queue = await knex('stitch_queue').orderBy('entity_ref');
    expect(queue).toMatchObject([{ entity_ref: 'a' }, { entity_ref: 'b' }]);
    await provider('second', items, []);
    expect(await knex('stitch_queue').orderBy('entity_ref')).toEqual(queue);
    await knex('stitch_queue').delete();
    await provider('second', [], ['a']);
    expect(await knex('stitch_queue').pluck('entity_ref')).toEqual(['a']);
    expect(
      await knex('refresh_state')
        .where({ source_key: 'second' })
        .pluck('entity_ref'),
    ).toEqual(['b']);
    await provider('second', []);
    expect(await knex('refresh_state').orderBy('entity_ref')).toEqual(original);
  });

  it('isolates identical source keys across source types and buckets', async () => {
    await provider('p', [item('parent')]);
    await children('parent', 'child');
    const child = await row('child');
    const key = child.source_key;
    await provider(key, [item('child')]);
    await knex('refresh_state')
      .where({ source_type: 'provider', source_key: key })
      .update({ bucket: 'other' });
    await provider(key, [item('child', 'new')]);
    const candidates = () =>
      knex('refresh_state')
        .where({ entity_ref: 'child' })
        .orderBy(['source_type', 'bucket']);
    expect(await candidates()).toMatchObject([
      child,
      { source_type: 'provider', bucket: '', location_key: 'new' },
      { source_type: 'provider', bucket: 'other', location_key: null },
    ]);
    await provider(key, []);
    expect(await candidates()).toMatchObject([child, { bucket: 'other' }]);
  });

  it('restitches attachment changes without interrupting unchanged processing', async () => {
    await provider('p', [item('parent')]);
    await children('parent', 'child');
    await knex('refresh_state').where({ entity_ref: 'child' }).update({
      next_update_at: '2037-01-01 00:00:00',
      processing_revision: 7,
    });
    const initial = await row('child');
    await knex('stitch_queue').delete();
    await children('parent');
    const orphan = await row('child');
    expect(Boolean(orphan.orphan)).toBe(true);
    expect(orphan.processing_revision).toEqual(initial.processing_revision);
    expect(orphan.next_update_at).toEqual(initial.next_update_at);
    const queue = await knex('stitch_queue');
    expect(queue).toMatchObject([{ entity_ref: 'child' }]);
    await children('parent');
    expect(await row('child')).toEqual(orphan);
    expect(await knex('stitch_queue')).toEqual(queue);

    await knex('stitch_queue').update({ pending: false });
    await children('parent', 'child');
    const reclaimed = await row('child');
    expect(reclaimed.entity_id).toBe(initial.entity_id);
    expect(Boolean(reclaimed.orphan)).toBe(false);
    expect(reclaimed.processing_revision).toEqual(initial.processing_revision);
    expect(reclaimed.next_update_at).toEqual(initial.next_update_at);
    const request = await knex('stitch_queue').first();
    expect(Boolean(request.pending)).toBe(true);
    expect(request.stitch_ticket).toBe(queue[0].stitch_ticket);

    await children('parent');
    const parent = await row('parent');
    await knex.transaction(tx =>
      writeBucket(
        tx,
        {
          type: 'entity',
          key: parent.entity_id,
          ref: 'parent',
          stitchRefs: new Set(),
        },
        { type: 'full', items: [item('child', 'changed')] },
      ),
    );
    const changed = await row('child');
    expect(Boolean(changed.orphan)).toBe(false);
    expect(Number(changed.processing_revision)).toBe(8);
    expect(changed.next_update_at).not.toEqual(initial.next_update_at);
  });

  it('keeps ancestry and descendants local to each parent, even after withdrawal', async () => {
    await provider('p', [item('a'), item('b')]);
    await children('a', 'c');
    await children('c', 'd');
    await children('a');
    const retained = await row('c');
    const leaf = await row('d');
    await expect(children('b', 'c')).resolves.toEqual([]);
    await expect(provider('q', [item('c', 'strong')])).resolves.toEqual([]);
    const candidates = await knex('refresh_state').where({ entity_ref: 'c' });
    expect(candidates).toHaveLength(3);
    expect(candidates).toContainEqual(retained);
    expect(candidates).toContainEqual(
      expect.objectContaining({
        source_key: (await row('b')).entity_id,
        ancestor_chain: JSON.stringify(['b']),
      }),
    );
    await children('a', 'c');
    expect(await row('d')).toEqual(leaf);
    await expect(children('d', 'a', 'valid')).resolves.toEqual([
      { item: item('a'), reason: 'cycle' },
    ]);
    expect((await row('valid')).source_key).toBe(leaf.entity_id);
  });

  it('allows 32 ancestors and rejects deeper emissions', async () => {
    await provider('p', [item('parent')]);
    const ancestors = Array.from({ length: 31 }, (_, i) => `ancestor-${i}`);
    await knex('refresh_state')
      .where({ entity_ref: 'parent' })
      .update({
        ancestor_chain: JSON.stringify(ancestors),
      });
    await children('parent', 'child');
    const child = await row('child');
    expect(JSON.parse(child.ancestor_chain)).toEqual(['parent', ...ancestors]);
    await expect(children('child', 'too-deep')).resolves.toMatchObject([
      { item: { entityRef: 'too-deep' }, reason: 'depth' },
    ]);
    expect(await row('too-deep')).toBeUndefined();
  });
});
