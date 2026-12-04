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

import { TestDatabases, mockServices } from '@backstage/backend-test-utils';
import { createDeferred } from '@backstage/types';
import { Knex } from 'knex';
import { Duration } from 'luxon';
import waitForExpect from 'wait-for-expect';
import { migrateBackendTasks } from '../database/migrateBackendTasks';
import { DB_TASKS_TABLE, DbTasksRow } from '../database/tables';
import { TaskStatePoller } from './TaskStatePoller';
import { TaskWorker } from './TaskWorker';
import { TaskSettingsV2 } from './types';
import { dbTime, nowPlus, sleep } from './util';

jest.setTimeout(60_000);

const databases = TestDatabases.create({
  ids: ['POSTGRES_18', 'SQLITE_3', 'MYSQL_8'],
});
const settings: TaskSettingsV2 = {
  version: 2,
  cadence: 'continuous',
  timeoutAfterDuration: '',
};

describe.each(databases.eachSupportedId())(
  'continuous tasks, %s',
  databaseId => {
    let knex: Knex;
    const logger = mockServices.logger.mock();
    let stop: AbortController;

    beforeEach(async () => {
      knex = await databases.init(databaseId);
      await migrateBackendTasks(knex);
      stop = new AbortController();
      jest.clearAllMocks();
    });

    afterEach(async () => {
      stop.abort();
      for (let attempt = 0; attempt < 100; ++attempt) {
        const rows = await knex<DbTasksRow>(DB_TASKS_TABLE);
        if (
          rows.every(
            dbRow =>
              !dbRow.current_run_ticket ||
              dbRow.current_run_ticket === 'replacement',
          )
        ) {
          return;
        }
        await sleep(Duration.fromMillis(20));
      }
      throw new Error(
        'Continuous worker did not release its ticket after shutdown',
      );
    });

    function worker(
      fn = jest.fn<Promise<void>, [AbortSignal]>().mockResolvedValue(undefined),
    ) {
      return new TaskWorker(
        'continuous',
        fn,
        knex,
        logger,
        new TaskStatePoller({ knex, logger }),
        Duration.fromMillis(100),
      );
    }

    async function row() {
      return knex<DbTasksRow>(DB_TASKS_TABLE).where('id', 'continuous').first();
    }

    it('claims and renews atomically using database expiration, fencing stale owners', async () => {
      const first = worker();
      const second = worker();
      await first.persistTask(settings);
      const claims = await Promise.all([
        first.tryClaimTask('first', settings),
        second.tryClaimTask('second', settings),
      ]);
      expect(claims.filter(Boolean)).toHaveLength(1);
      const ticket = (await row())!.current_run_ticket!;
      await expect(second.tryRenewTask('stale', settings)).resolves.toBe(false);
      await expect(second.tryReleaseTask('stale', settings)).resolves.toBe(
        false,
      );
      await expect(first.tryRenewTask(ticket, settings)).resolves.toBe(true);
      const lease = (await row())!;
      expect(
        dbTime(lease.current_run_expires_at!)
          .diff(dbTime(lease.current_run_started_at!))
          .as('seconds'),
      ).toBeGreaterThanOrEqual(14);

      await knex<DbTasksRow>(DB_TASKS_TABLE).update({
        current_run_expires_at: nowPlus(
          Duration.fromObject({ seconds: -1 }),
          knex,
        ),
      });
      await expect(first.tryRenewTask(ticket, settings)).resolves.toBe(false);
      // Expiration alone permits takeover, without waiting for the minute janitor.
      await expect(second.tryClaimTask('replacement', settings)).resolves.toBe(
        true,
      );
      await expect(first.tryRenewTask(ticket, settings)).resolves.toBe(false);
      await expect(first.tryReleaseTask(ticket, settings)).resolves.toBe(false);
      expect((await row())!.current_run_ticket).toBe('replacement');
    });

    it('retains the ticket across invocations and renews beyond the original lease expiry', async () => {
      const tickets: string[] = [];
      const running = createDeferred<void>();
      const fn = jest.fn(async (signal: AbortSignal) => {
        tickets.push((await row())!.current_run_ticket!);
        if (tickets.length === 3) {
          running.resolve();
          await sleep(Duration.fromObject({ minutes: 1 }), signal);
        }
      });
      const owner = worker(fn);
      await owner.start(settings, { signal: stop.signal });
      await running;
      const standby = jest
        .fn<Promise<void>, [AbortSignal]>()
        .mockResolvedValue(undefined);
      await worker(standby).start(settings, { signal: stop.signal });
      const originalExpiration = (await row())!.current_run_expires_at!;
      await waitForExpect(async () => {
        expect(
          dbTime((await row())!.current_run_expires_at!).toMillis(),
        ).toBeGreaterThanOrEqual(
          dbTime(originalExpiration).toMillis() + 15_000,
        );
      }, 20_000);
      expect(new Set(tickets).size).toBe(1);
      expect(standby).not.toHaveBeenCalled();
      expect(fn.mock.calls[2][0].aborted).toBe(false);
      stop.abort();
      await waitForExpect(() => expect(fn.mock.calls[2][0].aborted).toBe(true));
    });

    it('aborts one timed-out invocation and waits for completion before retrying', async () => {
      const finish = createDeferred<void>();
      const started = createDeferred<AbortSignal>();
      const fn = jest.fn(async (signal: AbortSignal) => {
        if (fn.mock.calls.length === 1) {
          started.resolve(signal);
          await finish;
        }
      });
      await worker(fn).start(
        { ...settings, timeoutAfterDuration: 'PT0.1S' },
        { signal: stop.signal },
      );
      const signal = await started;
      const ticket = (await row())!.current_run_ticket;
      try {
        await sleep(Duration.fromMillis(1_200));
        expect(signal.aborted).toBe(true);
        expect(fn).toHaveBeenCalledTimes(1);
        expect((await row())!.current_run_ticket).toBe(ticket);
      } finally {
        finish.resolve();
      }
      await waitForExpect(() =>
        expect(fn.mock.calls.length).toBeGreaterThanOrEqual(2),
      );
      expect((await row())!.current_run_ticket).toBe(ticket);
      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining('timed out'),
      );
    });

    it('recovers a transient heartbeat error within the confirmed lease', async () => {
      const started = createDeferred<AbortSignal>();
      const fn = jest.fn(async (signal: AbortSignal) => {
        started.resolve(signal);
        await sleep(Duration.fromObject({ minutes: 1 }), signal);
      });
      const owner = worker(fn);
      const renew = jest
        .spyOn(owner, 'tryRenewTask')
        .mockRejectedValueOnce(new Error('database unavailable'));
      await owner.start(settings, { signal: stop.signal });
      const signal = await started;
      await waitForExpect(() => expect(renew).toHaveBeenCalledTimes(2), 10_000);
      expect(signal.aborted).toBe(false);
      expect(fn).toHaveBeenCalledTimes(1);
      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining('database unavailable'),
      );
    });

    it('aborts at its local deadline even when a heartbeat request stalls', async () => {
      const started = createDeferred<AbortSignal>();
      const pending = createDeferred<boolean>();
      const finish = createDeferred<void>();
      const fn = jest.fn(async (signal: AbortSignal) => {
        started.resolve(signal);
        await sleep(Duration.fromObject({ minutes: 1 }), signal);
        await finish;
      });
      const owner = worker(fn);
      const renew = jest
        .spyOn(owner, 'tryRenewTask')
        .mockImplementation(() => pending);
      await owner.start(settings, { signal: stop.signal });
      const signal = await started;
      try {
        await waitForExpect(() => expect(signal.aborted).toBe(true), 18_000);
        stop.abort();
        expect(renew).toHaveBeenCalledTimes(1);
        // A late successful response cannot revive this worker.
        pending.resolve(true);
        await sleep(Duration.fromMillis(1_100));
        expect(fn).toHaveBeenCalledTimes(1);
      } finally {
        stop.abort();
        pending.resolve(true);
        finish.resolve();
      }
    });

    it('aborts on definite ownership loss without releasing a newer ticket', async () => {
      const started = createDeferred<AbortSignal>();
      const fn = jest.fn(async (signal: AbortSignal) => {
        started.resolve(signal);
        await sleep(Duration.fromObject({ minutes: 1 }), signal);
      });
      const owner = worker(fn);
      await owner.start(settings, { signal: stop.signal });
      const signal = await started;
      await TaskWorker.cancel(knex, 'continuous');
      await expect(
        worker().tryClaimTask('replacement', settings),
      ).resolves.toBe(true);
      await waitForExpect(() => expect(signal.aborted).toBe(true), 8_000);
      await sleep(Duration.fromMillis(1_100));
      expect(fn).toHaveBeenCalledTimes(1);
      expect((await row())!.current_run_ticket).toBe('replacement');
    });

    it('observes a changed schedule before renewing continuous ownership', async () => {
      const started = createDeferred<AbortSignal>();
      const fn = jest.fn(async (signal: AbortSignal) => {
        started.resolve(signal);
        await sleep(Duration.fromObject({ minutes: 1 }), signal);
      });
      await worker(fn).start(settings, { signal: stop.signal });
      const signal = await started;
      await worker().persistTask({
        ...settings,
        cadence: 'manual',
        timeoutAfterDuration: 'PT30S',
      });
      await waitForExpect(() => expect(signal.aborted).toBe(true), 8_000);
      await waitForExpect(async () => {
        expect((await row())!.current_run_ticket).toBeNull();
        expect((await row())!.next_run_start_at).toBeNull();
      });
      await sleep(Duration.fromMillis(1_100));
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('takes over an expired ticket through the readiness poller and backs off callback failures', async () => {
      const owner = worker();
      await owner.persistTask(settings);
      await owner.tryClaimTask('disappeared', settings);
      await knex<DbTasksRow>(DB_TASKS_TABLE).update({
        current_run_expires_at: nowPlus(
          Duration.fromObject({ seconds: -1 }),
          knex,
        ),
      });
      const fn = jest
        .fn<Promise<void>, [AbortSignal]>()
        .mockRejectedValue(new Error('callback failed'));
      await worker(fn).start(settings, { signal: stop.signal });
      await waitForExpect(() => expect(fn).toHaveBeenCalledTimes(1));
      const ticket = (await row())!.current_run_ticket;
      expect(ticket).not.toBe('disappeared');
      await sleep(Duration.fromMillis(300));
      expect(fn).toHaveBeenCalledTimes(1);
      await waitForExpect(() => expect(fn).toHaveBeenCalledTimes(2));
      expect((await row())!.current_run_ticket).toBe(ticket);
      expect(logger.error).toHaveBeenCalledWith(
        expect.stringContaining('failed'),
        expect.objectContaining({ message: 'callback failed' }),
      );
    });
  },
);
