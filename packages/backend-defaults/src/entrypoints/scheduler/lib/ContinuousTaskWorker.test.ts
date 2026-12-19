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
import { performance } from 'node:perf_hooks';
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
  timeoutAfterDuration: 'PT5S',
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

    it('rejects continuous leases shorter than five seconds', async () => {
      for (const timeoutAfterDuration of ['', 'PT0S', 'PT4.999S', 'invalid']) {
        await expect(
          worker().persistTask({ ...settings, timeoutAfterDuration }),
        ).rejects.toThrow();
      }
      await expect(worker().persistTask(settings)).resolves.toBeUndefined();
    });

    it('claims and renews atomically using database expiration, fencing stale owners', async () => {
      const first = worker();
      const second = worker();
      await first.persistTask(settings);
      const claims = await Promise.all([
        first.tryClaimTask('first', settings, JSON.stringify(settings)),
        second.tryClaimTask('second', settings, JSON.stringify(settings)),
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
      ).toBeGreaterThanOrEqual(5);

      await knex<DbTasksRow>(DB_TASKS_TABLE).update({
        current_run_expires_at: nowPlus(
          Duration.fromObject({ seconds: -1 }),
          knex,
        ),
      });
      await expect(first.tryRenewTask(ticket, settings)).resolves.toBe(false);
      // Expiration alone permits takeover, without waiting for the minute janitor.
      await expect(
        second.tryClaimTask('replacement', settings, JSON.stringify(settings)),
      ).resolves.toBe(true);
      await expect(first.tryRenewTask(ticket, settings)).resolves.toBe(false);
      await expect(first.tryReleaseTask(ticket, settings)).resolves.toBe(false);
      expect((await row())!.current_run_ticket).toBe('replacement');
    });

    it('keeps fractional lease expiration beyond the configured duration on every store', async () => {
      const owner = worker();
      const leaseSettings = { ...settings, timeoutAfterDuration: 'PT5.5S' };
      await owner.persistTask(leaseSettings);
      const client = knex.client.config.client;
      let nowSql = 'clock_timestamp()';
      if (client.includes('sqlite3')) {
        nowSql = "strftime('%Y-%m-%d %H:%M:%f', 'now')";
      } else if (client.includes('mysql')) {
        nowSql = 'now(6)';
      }
      const databaseNow = knex.raw(nowSql);
      // Exercise the phase where truncating a whole-second expiration is unsafe.
      await waitForExpect(
        async () => {
          const [clock] = await knex.select({ databaseNow });
          expect(dbTime(clock.databaseNow).millisecond).toBeGreaterThanOrEqual(
            750,
          );
        },
        3_000,
        20,
      );
      const startedAt = performance.now();
      await expect(
        owner.tryClaimTask(
          'replacement',
          leaseSettings,
          JSON.stringify(leaseSettings),
        ),
      ).resolves.toBe(true);
      const stored = await knex<DbTasksRow>(DB_TASKS_TABLE)
        .where('id', 'continuous')
        .select('current_run_expires_at', { databaseNow })
        .first();
      const elapsedMs = performance.now() - startedAt;
      const remainingMs = dbTime(stored!.current_run_expires_at!)
        .diff(dbTime(stored!.databaseNow))
        .as('milliseconds');
      expect(remainingMs).toBeGreaterThanOrEqual(5_500 - elapsedMs - 2);
      expect(remainingMs).toBeLessThanOrEqual(6_502);
      await owner.tryReleaseTask('replacement', leaseSettings);
    });

    it('yields unreadable settings without changing the new schedule or releasing a newer ticket', async () => {
      const owner = worker();
      for (const settingsJson of ['{', JSON.stringify({ version: 3 })]) {
        await owner.persistTask(settings);
        await owner.tryClaimTask(
          'replacement',
          settings,
          JSON.stringify(settings),
        );
        await knex<DbTasksRow>(DB_TASKS_TABLE)
          .where('id', 'continuous')
          .update({
            settings_json: settingsJson,
            next_run_start_at: nowPlus(Duration.fromObject({ hours: 2 }), knex),
            last_run_error_json: JSON.stringify({
              message: 'previous invocation',
            }),
            last_run_ended_at: knex.fn.now(),
          });
        const before = (await row())!;
        await expect(owner.tryRenewTask('replacement', settings)).resolves.toBe(
          false,
        );
        await expect(
          owner.tryReleaseTask('replacement', settings),
        ).resolves.toBe(true);
        expect(await row()).toEqual({
          ...before,
          current_run_ticket: null,
          current_run_started_at: null,
          current_run_expires_at: null,
        });
      }

      await knex<DbTasksRow>(DB_TASKS_TABLE)
        .where('id', 'continuous')
        .update({
          current_run_ticket: 'old',
          current_run_started_at: knex.fn.now(),
          current_run_expires_at: nowPlus(
            Duration.fromObject({ hours: 1 }),
            knex,
          ),
        });
      const before = (await row())!;
      const originalQuery = knex.client.query.bind(knex.client);
      let replaced = false;
      const query = jest
        .spyOn(knex.client, 'query')
        .mockImplementation(async (connection, statement: any) => {
          if (!replaced && /^update /i.test(statement.sql)) {
            replaced = true;
            await originalQuery(
              connection,
              knex<DbTasksRow>(DB_TASKS_TABLE)
                .where('id', 'continuous')
                .update({ current_run_ticket: 'replacement' })
                .toSQL(),
            );
          }
          return originalQuery(connection, statement);
        });
      try {
        await expect(owner.tryReleaseTask('old', settings)).resolves.toBe(
          false,
        );
        expect(replaced).toBe(true);
        expect(await row()).toEqual({
          ...before,
          current_run_ticket: 'replacement',
        });
      } finally {
        query.mockRestore();
      }
    });

    it('rejects a continuous claim if its settings change after readiness', async () => {
      const fn = jest
        .fn<Promise<void>, [AbortSignal]>()
        .mockResolvedValue(undefined);
      const owner = worker(fn);
      await owner.persistTask(settings);
      await owner.tryClaimTask(
        'replacement',
        settings,
        JSON.stringify(settings),
      );
      await knex<DbTasksRow>(DB_TASKS_TABLE).update({
        current_run_expires_at: nowPlus(
          Duration.fromObject({ seconds: -1 }),
          knex,
        ),
      });
      const claim = owner.tryClaimTask.bind(owner);
      const attempted = createDeferred<{
        claimed: boolean;
        before: DbTasksRow;
        after: DbTasksRow;
      }>();
      jest
        .spyOn(owner, 'tryClaimTask')
        .mockImplementationOnce(
          async (ticket, polledSettings, settingsJson) => {
            try {
              const observed = (await row())!;
              expect(settingsJson).toBe(observed.settings_json);
              await worker().persistTask({
                ...settings,
                cadence: 'manual',
                timeoutAfterDuration: 'PT30S',
              });
              const before = (await row())!;
              const claimed = await claim(ticket, polledSettings, settingsJson);
              attempted.resolve({ claimed, before, after: (await row())! });
              return claimed;
            } catch (error) {
              attempted.reject(error);
              throw error;
            } finally {
              stop.abort();
            }
          },
        );
      await owner.start(settings, { signal: stop.signal });
      const { claimed, before, after } = await attempted;
      expect(claimed).toBe(false);
      expect(after).toEqual(before);
      expect(after.current_run_ticket).toBe('replacement');
      expect(JSON.parse(after.settings_json).cadence).toBe('manual');
      expect(fn).not.toHaveBeenCalled();
    });

    it('preserves failed invocation history when shutdown releases ownership during the pause', async () => {
      const fn = jest
        .fn<Promise<void>, [AbortSignal]>()
        .mockRejectedValue(new Error('callback failed'));
      const owner = worker(fn);
      const release = owner.tryReleaseTask.bind(owner);
      const releasing = createDeferred<void>();
      const allowRelease = createDeferred<void>();
      jest
        .spyOn(owner, 'tryReleaseTask')
        .mockImplementationOnce(async (...args) => {
          releasing.resolve();
          await allowRelease;
          return release(...args);
        });
      try {
        await owner.start(settings, { signal: stop.signal });
        let completed: DbTasksRow | undefined;
        await waitForExpect(async () => {
          completed = await row();
          expect(completed!.last_run_error_json).toContain('callback failed');
        });
        stop.abort();
        await releasing;
        // Make an incorrect timestamp update observable on second-precision stores.
        await sleep(Duration.fromMillis(1_100));
        allowRelease.resolve();
        await waitForExpect(async () => {
          const released = (await row())!;
          expect(released.current_run_ticket).toBeNull();
          expect(released.current_run_started_at).toBeNull();
          expect(released.current_run_expires_at).toBeNull();
          expect(released.last_run_error_json).toBe(
            completed!.last_run_error_json,
          );
          expect(released.last_run_ended_at).toEqual(
            completed!.last_run_ended_at,
          );
        });
        expect(fn).toHaveBeenCalledTimes(1);
      } finally {
        stop.abort();
        allowRelease.resolve();
      }
    });

    it('retains the ticket across invocations and renews beyond the original lease expiry', async () => {
      // Keep the stored key order different from the parsed settings order.
      const delayedSettings = { initialDelayDuration: 'PT0S', ...settings };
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
      await owner.start(delayedSettings, { signal: stop.signal });
      await running;
      const standby = jest
        .fn<Promise<void>, [AbortSignal]>()
        .mockResolvedValue(undefined);
      await worker(standby).start(delayedSettings, { signal: stop.signal });
      const originalExpiration = (await row())!.current_run_expires_at!;
      await waitForExpect(async () => {
        expect(
          dbTime((await row())!.current_run_expires_at!).toMillis(),
        ).toBeGreaterThanOrEqual(dbTime(originalExpiration).toMillis() + 5_000);
      }, 12_000);
      expect(new Set(tickets).size).toBe(1);
      expect(standby).not.toHaveBeenCalled();
      expect(fn.mock.calls[2][0].aborted).toBe(false);
      stop.abort();
      await waitForExpect(() => expect(fn.mock.calls[2][0].aborted).toBe(true));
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
        await waitForExpect(() => expect(signal.aborted).toBe(true), 8_000);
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
        worker().tryClaimTask(
          'replacement',
          settings,
          JSON.stringify(settings),
        ),
      ).resolves.toBe(true);
      await waitForExpect(() => expect(signal.aborted).toBe(true), 8_000);
      await sleep(Duration.fromMillis(1_100));
      expect(fn).toHaveBeenCalledTimes(1);
      expect((await row())!.current_run_ticket).toBe('replacement');
    });

    it('takes over when a finishing manual run clears the next run time', async () => {
      const manual = {
        ...settings,
        cadence: 'manual',
        timeoutAfterDuration: 'PT30S',
      };
      const previous = worker();
      await previous.persistTask(manual);
      await TaskWorker.trigger(knex, 'continuous');
      expect(await previous.tryClaimTask('manual', manual)).toBe(true);
      const fn = jest
        .fn<Promise<void>, [AbortSignal]>()
        .mockResolvedValue(undefined);
      await worker(fn).start(settings, { signal: stop.signal });
      expect(await previous.tryReleaseTask('manual', manual)).toBe(true);
      await waitForExpect(() => expect(fn).toHaveBeenCalledTimes(1));

      // Switching back must not trigger the manual task.
      stop.abort();
      await waitForExpect(async () =>
        expect((await row())!.current_run_ticket).toBeNull(),
      );
      await previous.persistTask(manual);
      expect((await row())!.next_run_start_at).toBeNull();
    });

    it('steps aside when a runnable continuous schedule replaces its registration', async () => {
      const started = createDeferred<AbortSignal>();
      const fn = jest.fn(async (signal: AbortSignal) => {
        started.resolve(signal);
        await sleep(Duration.fromObject({ minutes: 1 }), signal);
      });
      const old = worker(fn);
      const claim = jest.spyOn(old, 'tryClaimTask');
      await old.start(settings, { signal: stop.signal });
      const signal = await started;
      const replacement = worker();
      const updated = { ...settings, timeoutAfterDuration: 'PT6S' };
      await replacement.persistTask(updated);

      await waitForExpect(() => {
        expect(signal.aborted).toBe(true);
        expect(logger.info).toHaveBeenCalledWith(
          'Task worker finished: continuous',
        );
      }, 8_000);
      expect(claim).toHaveBeenCalledTimes(1);
      expect(fn).toHaveBeenCalledTimes(1);
      await expect(
        replacement.tryClaimTask(
          'replacement',
          updated,
          JSON.stringify(updated),
        ),
      ).resolves.toBe(true);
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
      await owner.tryClaimTask(
        'disappeared',
        settings,
        JSON.stringify(settings),
      );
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
