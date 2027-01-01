/*
 * Copyright 2023 The Backstage Authors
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
import { deleteCandidates } from './deleteCandidates';

jest.setTimeout(60_000);

const databases = TestDatabases.create();

describe.each(databases.eachSupportedId())(
  'deleteCandidates, %p',
  databaseId => {
    let knex: Knex;

    async function insert(ref: string, sourceType: string, sourceKey: string) {
      await knex('refresh_state').insert({
        entity_id: `id-${ref}`,
        entity_ref: ref,
        source_type: sourceType,
        source_key: sourceKey,
        unprocessed_entity: '{}',
        errors: '[]',
        processing_revision: 7,
        next_update_at: '2037-01-01 00:00:00',
        last_discovery_at: '2021-04-01 13:37:00',
      });
    }

    beforeEach(async () => {
      knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
      await insert('root', 'provider', 'P');
      await insert('child', 'entity', 'id-root');
      await insert('leaf', 'entity', 'id-child');
      await insert('peer', 'provider', 'id-root');
      await insert('other', 'entity', 'root');
    });

    it('reschedules and stitches only direct children by default', async () => {
      await expect(
        knex.transaction(tx => deleteCandidates(tx, ['id-root', 'id-root'])),
      ).resolves.toBe(1);

      const child = await knex('refresh_state')
        .where({ entity_ref: 'child' })
        .first();
      expect(Boolean(child.orphan)).toBe(true);
      expect(Number(child.processing_revision)).toBe(8);
      expect(new Date(child.next_update_at).getTime()).toBeLessThan(
        Date.parse('2037-01-01'),
      );
      await expect(
        knex('refresh_state')
          .where({ orphan: false, processing_revision: 7 })
          .orderBy('entity_ref')
          .pluck('entity_ref'),
      ).resolves.toEqual(['leaf', 'other', 'peer']);
      await expect(
        knex('stitch_queue').orderBy('entity_ref').pluck('entity_ref'),
      ).resolves.toEqual(['child', 'root']);
    });

    it('deletes overlapping subtrees once and restitches surviving relation sources', async () => {
      await insert('twig', 'entity', 'id-leaf');
      await knex('relations').insert({
        originating_entity_id: 'id-twig',
        source_entity_ref: 'peer',
        target_entity_ref: 'other',
        type: 'fake',
      });
      await expect(
        knex.transaction(tx =>
          deleteCandidates(tx, ['id-root', 'id-child'], true),
        ),
      ).resolves.toBe(4);
      await expect(
        knex('refresh_state').orderBy('entity_ref').pluck('entity_ref'),
      ).resolves.toEqual(['other', 'peer']);
      await expect(
        knex('stitch_queue').orderBy('entity_ref').pluck('entity_ref'),
      ).resolves.toEqual(['child', 'leaf', 'peer', 'root', 'twig']);
    });

    it('does not follow a missing parent ID', async () => {
      await expect(
        knex.transaction(tx => deleteCandidates(tx, ['root'], true)),
      ).resolves.toBe(0);
      await expect(knex('stitch_queue')).resolves.toEqual([]);
    });
  },
);
