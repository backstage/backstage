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
import { applyDatabaseMigrations } from '../../migrations';
import {
  getDeferredStitchableEntities,
  StitchLeaseExpiresAt,
} from './getDeferredStitchableEntities';
import { markDeferredStitchCompleted } from './markDeferredStitchCompleted';
import { markDeferredStitchFailed } from './markDeferredStitchFailed';
import { markForStitching } from './markForStitching';

jest.setTimeout(60_000);

const databases = TestDatabases.create();

describe.each(databases.eachSupportedId())(
  'markDeferredStitchFailed, %p',
  databaseId => {
    it('charges only the exact claim and wakes pending input without charging it', async () => {
      const knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
      const request = () => markForStitching({ knex, entityRefs: ['a'] });
      const claim = () =>
        getDeferredStitchableEntities({
          knex,
          batchSize: 1,
          stitchTimeout: { minutes: 1 },
        });
      await request();
      const [current] = await claim();
      const staleTicket = { knex, ...current, stitchTicket: 'previous' };
      const staleLease = {
        knex,
        ...current,
        stitchLeaseExpiresAt: '1971-01-01 00:00:00' as StitchLeaseExpiresAt,
      };
      for (const pending of [false, true]) {
        if (pending) {
          await request();
        }
        const before = await knex('stitch_queue').first();
        await markDeferredStitchFailed(staleTicket);
        await markDeferredStitchFailed(staleLease);
        expect(await knex('stitch_queue').first()).toEqual(before);
      }
      await markDeferredStitchFailed({ knex, ...current });
      const [retry] = await claim();
      expect(retry.entityRef).toBe('a');
      const beforeFailure = await knex('stitch_queue').first();
      expect(beforeFailure.failure_count).toBe(0);
      await markDeferredStitchFailed({ knex, ...retry });
      expect(await knex('stitch_queue').first()).toEqual({
        ...beforeFailure,
        failure_count: 1,
      });
    });

    it.each([
      ['completion', markDeferredStitchCompleted],
      ['failure', markDeferredStitchFailed],
    ] as const)(
      'does not postpone overdue pending work on %s',
      async (_, settle) => {
        const knex = await databases.init(databaseId);
        await applyDatabaseMigrations(knex);
        const deadline = '1971-01-01 00:00:00' as StitchLeaseExpiresAt;
        await knex('stitch_queue').insert({
          entity_ref: 'a',
          stitch_ticket: 'ticket',
          next_stitch_at: deadline,
          pending: true,
        });
        const before = await knex('stitch_queue').first();
        await settle({
          knex,
          entityRef: 'a',
          stitchTicket: 'ticket',
          stitchLeaseExpiresAt: deadline,
        });
        expect(await knex('stitch_queue').first()).toEqual(before);
      },
    );
  },
);
