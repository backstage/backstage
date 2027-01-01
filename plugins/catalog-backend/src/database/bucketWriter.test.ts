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

import { mockServices, TestDatabases } from '@backstage/backend-test-utils';
import { DefaultProviderDatabase } from './DefaultProviderDatabase';
import { applyDatabaseMigrations } from './migrations';
import { writeBucket } from './operations/refreshState/writeBucket';
import { prepareDeferredEntity } from './util';

jest.setTimeout(60_000);

const databases = TestDatabases.create();

it.each(databases.eachSupportedId())(
  'keeps case-distinct provider buckets separate on %p',
  async id => {
    const db = await databases.init(id);
    await applyDatabaseMigrations(db);
    const emit = (key: string, ...names: string[]) =>
      db.transaction(tx =>
        writeBucket(
          tx,
          { type: 'provider', key },
          {
            type: 'full',
            items: names.map(name =>
              prepareDeferredEntity(name, {
                entity: {
                  apiVersion: 'v1',
                  kind: 'Component',
                  metadata: { name },
                },
              }),
            ),
          },
        ),
      );
    await emit('Foo', 'a');
    await emit('foo', 'b');
    expect(
      await db('refresh_state').orderBy('entity_ref').pluck('source_key'),
    ).toEqual(['Foo', 'foo']);
    await emit('Foo');
    expect(await db('refresh_state').pluck('entity_ref')).toEqual(['b']);
  },
);

it.each(databases.eachSupportedId())(
  'updates descendant chains when moving an existing subtree on %p',
  async id => {
    const db = await databases.init(id);
    await applyDatabaseMigrations(db);
    const emit = async (parent: string | undefined, ...names: string[]) => {
      const source = parent
        ? {
            type: 'entity' as const,
            key: (
              await db('refresh_state').where({ entity_ref: parent }).first()
            ).entity_id,
            ref: parent,
          }
        : { type: 'provider' as const, key: 'p' };
      const items = names.map(name =>
        prepareDeferredEntity(name, {
          entity: { apiVersion: 'v1', kind: 'Component', metadata: { name } },
        }),
      );
      await db.transaction(tx =>
        writeBucket(tx, source, { type: 'full', items }),
      );
    };
    await emit(undefined, 'a', 'b');
    await emit('a', 'c');
    await emit('c', 'd');
    await emit('b', 'c');
    const d = await db('refresh_state').where({ entity_ref: 'd' }).first();
    expect(JSON.parse(d.ancestor_chain)).toEqual(['c', 'b']);
    await expect(emit('d', 'b')).rejects.toThrow('Invalid candidate ancestry');
  },
);

it.each(databases.eachSupportedId())(
  'reclaims unchanged orphan inputs and fences stale claims on %p',
  async id => {
    const knex = await databases.init(id);
    await applyDatabaseMigrations(knex);
    const db = new DefaultProviderDatabase({
      database: knex,
      logger: mockServices.logger.mock(),
    });
    const emit = async () => {
      const mutation = await db.prepareUnprocessedEntities({
        type: 'delta',
        sourceKey: 'p',
        added: [
          {
            entity: {
              kind: 'Location',
              apiVersion: 'v1',
              metadata: { name: 'a' },
            },
          },
        ],
        removed: [],
      });
      await db.transaction(tx => db.replaceUnprocessedEntities(tx, mutation));
    };
    await emit();
    const initial = await knex('refresh_state').first();
    expect(initial).toMatchObject({
      source_type: 'provider',
      source_key: 'p',
      bucket: '',
    });
    await knex('refresh_state').update({
      source_type: 'unknown',
      source_key: initial.entity_id,
      orphan: true,
    });
    await emit();
    await emit();
    const current = await knex('refresh_state').first();
    expect(current).toMatchObject({
      entity_id: initial.entity_id,
      source_type: 'provider',
      source_key: 'p',
    });
    expect(Boolean(current.orphan)).toBe(false);
    expect(Number(current.processing_revision)).toBe(
      Number(initial.processing_revision) + 1,
    );
    expect(await knex('stitch_queue').pluck('entity_ref')).toEqual([
      initial.entity_ref,
    ]);
  },
);
