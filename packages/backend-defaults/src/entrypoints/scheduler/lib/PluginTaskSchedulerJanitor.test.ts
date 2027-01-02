/*
 * Copyright 2021 The Backstage Authors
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

import { TestDatabases, mockServices } from '@backstage/backend-test-utils';
import { Knex } from 'knex';
import { Duration } from 'luxon';
import waitForExpect from 'wait-for-expect';
import { migrateBackendTasks } from '../database/migrateBackendTasks';
import { DB_TASKS_TABLE, DbTasksRow } from '../database/tables';
import { PluginTaskSchedulerJanitor } from './PluginTaskSchedulerJanitor';
import { nowPlus } from './util';
import { createTestScopedSignal } from './__testUtils__/createTestScopedSignal';

const insertTask = async (knex: Knex, task: DbTasksRow) => {
  return knex<DbTasksRow>(DB_TASKS_TABLE)
    .insert(task)
    .onConflict('id')
    .merge(['settings_json']);
};

const getTask = async (knex: Knex): Promise<DbTasksRow> => {
  return (await knex<DbTasksRow>(DB_TASKS_TABLE))[0];
};

jest.setTimeout(60_000);

const databases = TestDatabases.create({
  ids: [
    /* 'MYSQL_8' not supported yet */
    'POSTGRES_18',
    'POSTGRES_14',
    'SQLITE_3',
    'MYSQL_8',
  ],
});

describe.each(databases.eachSupportedId())(
  'PluginTaskSchedulerJanitor, %p',
  databaseId => {
    const logger = mockServices.logger.mock();
    const testScopedSignal = createTestScopedSignal();

    beforeEach(() => {
      jest.resetAllMocks();
    });

    it('does not clear ownership renewed or replaced after the expiration read', async () => {
      const knex = await databases.init(databaseId);
      await migrateBackendTasks(knex);
      await insertTask(knex, {
        id: 'task1',
        settings_json: '',
        current_run_ticket: 'expired',
        current_run_expires_at: new Date(Date.now() - 60_000),
      });
      const controller = new AbortController();
      const originalQuery = knex.client.query.bind(knex.client);
      let replaced = false;
      // Interleave on the same connection so this also exercises SQLite's
      // single-connection pool without depending on timing between queries.
      const query = jest
        .spyOn(knex.client, 'query')
        .mockImplementation(async (connection, statement: any) => {
          if (!replaced && /^update /i.test(statement.sql)) {
            replaced = true;
            const replacement = knex<DbTasksRow>(DB_TASKS_TABLE)
              .where('id', 'task1')
              .update({
                current_run_ticket: 'replacement',
                current_run_expires_at: nowPlus(
                  Duration.fromObject({ minutes: 1 }),
                  knex,
                ),
              })
              .toSQL();
            await originalQuery(connection, replacement);
            controller.abort();
          }
          return originalQuery(connection, statement);
        });
      try {
        await new PluginTaskSchedulerJanitor({
          knex,
          logger,
          waitBetweenRuns: Duration.fromObject({ seconds: 1 }),
        }).start(controller.signal);
        expect(replaced).toBe(true);
        expect((await getTask(knex)).current_run_ticket).toBe('replacement');
      } finally {
        query.mockRestore();
        controller.abort();
      }
    });

    it('Should update date if current_run_expires_at expires', async () => {
      const knex = await databases.init(databaseId);
      await migrateBackendTasks(knex);

      const dateYesterday = new Date(
        new Date().setDate(new Date().getDate() - 1),
      );

      await insertTask(knex, {
        id: 'task1',
        settings_json: '',
        next_run_start_at: new Date('2023-03-01 00:00:00'),
        current_run_ticket: 'ticket',
        current_run_started_at: dateYesterday,
        current_run_expires_at: dateYesterday,
      });

      const worker = new PluginTaskSchedulerJanitor({
        waitBetweenRuns: Duration.fromObject({ milliseconds: 20 }),
        knex,
        logger,
      });

      worker.start(testScopedSignal());

      await waitForExpect(async () => {
        await expect(getTask(knex)).resolves.toEqual(
          expect.objectContaining({
            id: 'task1',
            current_run_ticket: null,
            current_run_started_at: null,
            current_run_expires_at: null,
            last_run_ended_at: expect.anything(),
            last_run_error_json: expect.stringContaining('Task timed out'),
          }),
        );
      });
    });
  },
);
