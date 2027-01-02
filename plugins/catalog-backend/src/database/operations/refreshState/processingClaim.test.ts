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
import { Knex } from 'knex';
import { applyDatabaseMigrations } from '../../migrations';
import { ProcessingClaim, StaleProcessingError } from '../../types';
import {
  assertProcessingClaim,
  updateProcessingState,
} from './processingClaim';

jest.setTimeout(60_000);

const databases = TestDatabases.create();

describe.each(databases.eachSupportedId())(
  'processingClaim, %p',
  databaseId => {
    let knex: Knex;
    const claim = {
      id: 'candidate',
      locationKey: 'A',
      processingRevision: '2',
    };
    beforeEach(async () => {
      knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
      await knex('refresh_state').insert({
        source_type: 'provider',
        source_key: 'provider',
        entity_id: claim.id,
        entity_ref: 'location:default/unchanged',
        location_key: 'A',
        processing_revision: '2',
        unprocessed_entity: '{}',
        errors: '["unchanged"]',
        next_update_at: '2021-04-01 13:37:00',
        last_discovery_at: '2021-04-01 13:37:00',
      });
    });

    it('validates both revision and case-sensitive location key without writing', async () => {
      await expect(
        assertProcessingClaim({ knex, claim }),
      ).resolves.toBeUndefined();
      await expect(
        assertProcessingClaim({
          knex,
          claim: { ...claim, processingRevision: '1' },
        }),
      ).rejects.toThrow(StaleProcessingError);
      await expect(
        assertProcessingClaim({ knex, claim: { ...claim, locationKey: 'a' } }),
      ).rejects.toThrow(StaleProcessingError);
    });

    it('rejects stale writes and accepts a current claim without a location key', async () => {
      await knex('refresh_state').update({ location_key: null });
      const write = (candidate: ProcessingClaim) =>
        knex.transaction(tx =>
          updateProcessingState({
            tx,
            claim: candidate,
            changes: { errors: '[]' },
          }),
        );
      await expect(write(claim)).rejects.toThrow(StaleProcessingError);
      const current = {
        id: claim.id,
        processingRevision: claim.processingRevision,
      };
      await expect(
        write({ ...current, processingRevision: '1' }),
      ).rejects.toThrow(StaleProcessingError);
      expect(await knex('refresh_state').pluck('errors')).toEqual([
        '["unchanged"]',
      ]);
      await write(current);
      expect(await knex('refresh_state').pluck('errors')).toEqual(['[]']);
    });
  },
);
