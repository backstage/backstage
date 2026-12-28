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

import { mockServices, TestDatabases } from '@backstage/backend-test-utils';
import { Knex } from 'knex';
import { applyDatabaseMigrations } from '../database/migrations';
import {
  backfillSearchDocuments,
  writeSearchDocument,
} from '../database/operations/stitcher/writeSearchDocument';
import { SearchDocuments } from './SearchDocuments';

jest.setTimeout(60_000);

const databases = TestDatabases.create({ ids: ['POSTGRES_14', 'POSTGRES_18'] });

describe.each(databases.eachSupportedId())(
  'SearchDocuments, %p',
  databaseId => {
    async function setup(count: number) {
      const knex = await databases.init(databaseId);
      await applyDatabaseMigrations(knex);
      await knex.raw(
        `
      insert into refresh_state (entity_id, entity_ref, unprocessed_entity,
        errors, next_update_at, last_discovery_at)
      select lpad(i::text, 8, '0'), 'component:default/test-' || i,
        '{}', '[]', now(), now() from generate_series(1, ?) i`,
        [count],
      );
      await knex.raw(`
      insert into final_entities (entity_id, entity_ref, final_entity, hash)
      select entity_id, entity_ref, '{}', 'h' from refresh_state`);
      const documents = new SearchDocuments({
        knex,
        enabled: true,
        logger: mockServices.logger.mock(),
      });
      return { knex, documents };
    }

    describe('concurrent publication', () => {
      const entityId = '00000001';
      const snapshot = { entityId, hash: 'h', searchRows: [] };

      async function publish(knex: Knex) {
        await knex.transaction(async tx => {
          await tx.raw(`set local lock_timeout = '250ms'`);
          await tx('final_entities')
            .where({ entity_id: entityId })
            .update({ hash: 'b' });
          const rows = [
            {
              entity_id: entityId,
              key: 'kind',
              value: 'api',
              original_value: 'API',
            },
          ];
          await tx('search').insert(rows);
          await writeSearchDocument(tx, entityId, 'b', rows);
        });
      }

      it('skips a stale snapshot when publication commits before backfill locks', async () => {
        const { knex } = await setup(1);
        await publish(knex);
        expect(await backfillSearchDocuments(knex, [snapshot])).toBe(0);
        expect(await knex('search_documents').first()).toMatchObject({
          hash: 'b',
          doc: { kind: ['api'] },
        });
      });

      it('blocks publication on the final entity until backfill commits', async () => {
        const { knex } = await setup(1);
        await knex.transaction(async tx => {
          // Releasing the backfill savepoint retains its locks until outer commit.
          expect(await backfillSearchDocuments(tx, [snapshot])).toBe(1);
          await expect(publish(knex)).rejects.toMatchObject({
            code: '55P03',
            message: expect.stringContaining('update "final_entities"'),
          });
        });
        await publish(knex);
        expect(await knex('search_documents').first()).toMatchObject({
          hash: 'b',
          doc: { kind: ['api'] },
        });
      });
    });

    it('serves requests during a readiness check and retries after failure', async () => {
      const { knex } = await setup(0);
      const logger = mockServices.logger.mock();
      const documents = new SearchDocuments({ knex, logger, enabled: true });
      const clock = jest.spyOn(Date, 'now');
      const queries = jest.spyOn(knex.client, 'query');
      try {
        queries.mockRejectedValueOnce(new Error('probe failed'));
        expect(documents.isActive()).toBe(false);
        expect(documents.isActive()).toBe(false);
        await documents.checkReadiness();
        expect(logger.warn).toHaveBeenCalledWith(
          expect.any(String),
          expect.objectContaining({ message: 'probe failed' }),
        );
        expect(documents.isActive()).toBe(false);
        expect(queries).toHaveBeenCalledTimes(1);
        clock.mockReturnValue(Date.now() + 60_000);
        expect(documents.isActive()).toBe(false);
        await documents.checkReadiness();
        expect(documents.isActive()).toBe(true);
        expect(queries).toHaveBeenCalledTimes(2);
      } finally {
        clock.mockRestore();
        queries.mockRestore();
      }
    });

    it('persists sparse repairs before cancellation during the next scan window', async () => {
      const { knex, documents } = await setup(5001);
      await documents.backfill();
      await knex('final_entities')
        .whereIn('entity_id', ['00000001', '00005001'])
        .update({ hash: 'changed' });

      const controller = new AbortController();
      knex.on('query-response', rows => {
        if (rows?.[0]?.entity_id === '00005001' && rows[0].pending) {
          controller.abort();
        }
      });
      await expect(documents.backfill(controller.signal)).resolves.toBe(1);
      expect(
        await knex('search_documents')
          .where({ hash: 'changed' })
          .pluck('entity_id'),
      ).toEqual(['00000001']);
    });

    it('stops between scan windows even when there is no full batch', async () => {
      const { knex, documents } = await setup(5001);
      await documents.backfill();
      const controller = new AbortController();
      const queries = jest.fn();
      knex.on('query', queries);
      knex.once('query-response', () => controller.abort());
      await expect(documents.backfill(controller.signal)).resolves.toBe(0);
      expect(queries).toHaveBeenCalledTimes(1);
    });

    it('does not write if cancelled while reading search rows', async () => {
      const { knex, documents } = await setup(1);
      const controller = new AbortController();
      knex.once('query-response', () => {
        knex.once('query-response', () => controller.abort());
      });
      await expect(documents.backfill(controller.signal)).resolves.toBe(0);
      expect(await knex('search_documents')).toHaveLength(0);
    });

    it('writes later batches but reports the failed pass to the scheduler', async () => {
      const { knex, documents } = await setup(501);
      await knex.raw(`alter table search_documents add constraint poison
      check (entity_id <> '00000001')`);
      const scheduler = mockServices.scheduler.mock();
      await documents.start(scheduler);
      const { fn } = scheduler.scheduleTask.mock.calls[0][0];
      const { signal } = new AbortController();
      await expect(fn(signal)).rejects.toThrow('poison');
      expect(await knex('search_documents').pluck('entity_id')).toContain(
        '00000501',
      );
      await knex.raw('alter table search_documents drop constraint poison');
      await fn(signal);
      expect(await knex('search_documents').pluck('entity_id')).toHaveLength(
        501,
      );
    });

    it('bounds write attempts when every batch fails', async () => {
      const { knex, documents } = await setup(5000);
      await knex.raw(
        'alter table search_documents add constraint outage check (false)',
      );
      const failures = jest.fn();
      knex.on('query-error', failures);
      await expect(documents.backfill()).rejects.toThrow('outage');
      expect(failures).toHaveBeenCalledTimes(3);
    });
  },
);
