/*
 * Copyright 2025 The Backstage Authors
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
import { randomUUID as uuid } from 'node:crypto';
import { applyDatabaseMigrations } from '../../migrations';
import { DbRefreshKeysRow, DbRefreshStateRow } from '../../tables';
import { generateTargetKey } from '../../util';
import { refreshByRefreshKeys } from './refreshByRefreshKeys';

jest.setTimeout(60_000);

const databases = TestDatabases.create();

describe.each(databases.eachSupportedId())(
  'refreshByRefreshKeys, %p',
  databaseId => {
    async function createDatabase() {
      const knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
      return knex;
    }

    it('reschedules each matching entity once even for multiple keys', async () => {
      const knex = await createDatabase();

      const eid1 = uuid();
      await knex<DbRefreshStateRow>('refresh_state').insert({
        entity_id: eid1,
        source_type: 'provider',
        source_key: 'keys',
        entity_ref: 'k:ns/n1',
        unprocessed_entity: '{}',
        processed_entity: '{}',
        errors: '[]',
        next_update_at: '2021-04-01 13:37:00',
        last_discovery_at: '2021-04-01 13:37:00',
      });

      const eid2 = uuid();
      await knex<DbRefreshStateRow>('refresh_state').insert({
        entity_id: eid2,
        source_type: 'provider',
        source_key: 'keys',
        entity_ref: 'k:ns/n2',
        unprocessed_entity: '{}',
        processed_entity: '{}',
        errors: '[]',
        next_update_at: '2021-04-01 13:37:00',
        last_discovery_at: '2021-04-01 13:37:00',
      });

      await knex<DbRefreshKeysRow>('refresh_keys').insert([
        { entity_id: eid1, key: generateTargetKey('k1') },
        { entity_id: eid1, key: generateTargetKey('k3') },
        { entity_id: eid2, key: generateTargetKey('k2') },
      ]);

      const [before1, before2] = await knex
        .from('refresh_state')
        .select('next_update_at')
        .orderBy('entity_ref');

      await refreshByRefreshKeys({ tx: knex, keys: ['k1', 'k3'] });

      const [after1, after2] = await knex
        .from('refresh_state')
        .select('next_update_at', 'processing_revision')
        .orderBy('entity_ref');
      expect(Number(after1.processing_revision)).toBe(1);
      expect(Number(after2.processing_revision)).toBe(0);

      function normalizeTimestamp(t: string | Date): number {
        return typeof t === 'string' ? new Date(t).getTime() : t.getTime();
      }

      expect(normalizeTimestamp(before1.next_update_at)).toEqual(
        normalizeTimestamp(before2.next_update_at),
      );
      expect(normalizeTimestamp(before1.next_update_at)).not.toEqual(
        normalizeTimestamp(after1.next_update_at),
      );
      expect(normalizeTimestamp(before2.next_update_at)).toEqual(
        normalizeTimestamp(after2.next_update_at),
      );
    });
  },
);
