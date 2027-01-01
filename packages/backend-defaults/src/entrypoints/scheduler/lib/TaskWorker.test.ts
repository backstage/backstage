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
import { ConflictError, NotFoundError } from '@backstage/errors';
import { DateTime, Duration } from 'luxon';
import waitForExpect from 'wait-for-expect';
import { migrateBackendTasks } from '../database/migrateBackendTasks';
import { DB_TASKS_TABLE, DbTasksRow } from '../database/tables';
import { TaskWorker } from './TaskWorker';
import { TaskStatePoller } from './TaskStatePoller';
import { createTestScopedSignal } from './__testUtils__/createTestScopedSignal';
import { TaskSettingsV2 } from './types';

jest.setTimeout(60_000);

const databases = TestDatabases.create();

describe.each(databases.eachSupportedId())('TaskWorker, %s', databaseId => {
  const logger = mockServices.logger.mock();
  const testScopedSignal = createTestScopedSignal();

  let knex: Awaited<ReturnType<typeof databases.init>>;
  let poller: TaskStatePoller;

  beforeEach(async () => {
    knex = await databases.init(databaseId);
    await migrateBackendTasks(knex);
    poller = new TaskStatePoller({
      knex,
      logger,
    });
    jest.resetAllMocks();
  });

  it('goes through the expected states', async () => {
    const fn = jest.fn(
      async () => new Promise<void>(resolve => setTimeout(resolve, 50)),
    );
    const settings: TaskSettingsV2 = {
      version: 2,
      cadence: '*/2 * * * * *',
      initialDelayDuration: Duration.fromObject({ seconds: 3 }).toISO()!, // over 1 second, to cover for 1-second granularity in some database timestamps
      timeoutAfterDuration: Duration.fromObject({ minutes: 1 }).toISO()!,
    };

    const worker = new TaskWorker('task1', fn, knex, logger, poller);
    await worker.persistTask(settings);

    let row = (await knex<DbTasksRow>(DB_TASKS_TABLE))[0];
    expect(row).toEqual(
      expect.objectContaining({
        id: 'task1',
        current_run_ticket: null,
        current_run_started_at: null,
        current_run_expires_at: null,
      }),
    );
    expect(JSON.parse(row.settings_json)).toEqual({
      version: 2,
      cadence: '*/2 * * * * *',
      initialDelayDuration: 'PT3S',
      timeoutAfterDuration: 'PT1M',
    });
    await expect(TaskWorker.taskStates(knex)).resolves.toEqual(
      new Map([
        [
          'task1',
          {
            status: 'idle',
            startsAt: expect.anything(),
          },
        ],
      ]),
    );

    row = (await knex<DbTasksRow>(DB_TASKS_TABLE))[0];
    expect(row).toEqual(
      expect.objectContaining({
        id: 'task1',
        current_run_ticket: null,
        current_run_started_at: null,
        current_run_expires_at: null,
      }),
    );

    await expect(worker.tryClaimTask('ticket', settings)).resolves.toBe(true);

    row = (await knex<DbTasksRow>(DB_TASKS_TABLE))[0];
    expect(row).toEqual(
      expect.objectContaining({
        id: 'task1',
        current_run_ticket: 'ticket',
        current_run_started_at: expect.anything(),
        current_run_expires_at: expect.anything(),
      }),
    );
    await expect(TaskWorker.taskStates(knex)).resolves.toEqual(
      new Map([
        [
          'task1',
          {
            status: 'running',
            startedAt: expect.anything(),
            timesOutAt: expect.anything(),
          },
        ],
      ]),
    );

    await expect(worker.tryReleaseTask('ticket', settings)).resolves.toBe(true);

    row = (await knex<DbTasksRow>(DB_TASKS_TABLE))[0];
    expect(row).toEqual(
      expect.objectContaining({
        id: 'task1',
        current_run_ticket: null,
        current_run_started_at: null,
        current_run_expires_at: null,
      }),
    );
    await expect(TaskWorker.taskStates(knex)).resolves.toEqual(
      new Map([
        [
          'task1',
          {
            status: 'idle',
            startsAt: expect.anything(),
            lastRunEndedAt: expect.anything(),
          },
        ],
      ]),
    );
  });

  it('logs error when the task throws', async () => {
    jest.spyOn(logger, 'error');
    const fn = jest.fn().mockRejectedValue(new Error('failed'));
    const settings: TaskSettingsV2 = {
      version: 2,
      initialDelayDuration: undefined,
      cadence: '* * * * * *',
      timeoutAfterDuration: Duration.fromMillis(60000).toISO()!,
    };
    const worker = new TaskWorker('task1', fn, knex, logger, poller);
    worker.start(settings, { signal: testScopedSignal() });

    await waitForExpect(async () => {
      expect(logger.error).toHaveBeenCalled();
      await expect(TaskWorker.taskStates(knex)).resolves.toEqual(
        new Map([
          [
            'task1',
            {
              status: 'idle',
              startsAt: expect.anything(),
              lastRunEndedAt: expect.anything(),
              lastRunError: expect.stringContaining('failed'),
            },
          ],
        ]),
      );
    });
  });

  it('reports aborted runs based on why the scheduler aborted them', async () => {
    jest.spyOn(logger, 'error');
    jest.spyOn(logger, 'warn');
    const settings: TaskSettingsV2 = {
      version: 2,
      initialDelayDuration: undefined,
      cadence: '* * * * * *',
      timeoutAfterDuration: Duration.fromMillis(100).toISO()!,
    };
    const waitForAbort = async (signal: AbortSignal) => {
      await new Promise(resolve =>
        signal.addEventListener('abort', resolve, { once: true }),
      );
      signal.throwIfAborted();
    };

    // A timeout is logged as a warning and recorded as the run's error
    const timeoutWorker = new TaskWorker(
      'timeout-task',
      waitForAbort,
      knex,
      logger,
      poller,
    );
    timeoutWorker.start(settings, { signal: testScopedSignal() });
    await waitForExpect(async () => {
      expect(logger.warn).toHaveBeenCalledWith(
        'Task "timeout-task" timed out after PT0.1S',
      );
      const states = await TaskWorker.taskStates(knex);
      const lastRunError = states.get('timeout-task')?.lastRunError;
      expect(lastRunError).toEqual(expect.stringContaining('timed out'));
      // What the task threw is kept as the cause
      expect(lastRunError).toEqual(expect.stringContaining('AbortError'));
    });

    // A shutdown is neither logged as an error nor recorded as one
    const shutdown = new AbortController();
    let started = false;
    const shutdownWorker = new TaskWorker(
      'shutdown-task',
      async signal => {
        started = true;
        await waitForAbort(signal);
      },
      knex,
      logger,
      poller,
      Duration.fromMillis(100),
    );
    shutdownWorker.start(
      { ...settings, timeoutAfterDuration: 'PT1M' },
      { signal: shutdown.signal },
    );
    await waitForExpect(() => expect(started).toBe(true));
    shutdown.abort();
    await waitForExpect(async () => {
      const states = await TaskWorker.taskStates(knex);
      expect(states.get('shutdown-task')).toEqual(
        expect.objectContaining({ status: 'idle' }),
      );
      expect(states.get('shutdown-task')?.lastRunError).toBeUndefined();
    });
    expect(logger.error).not.toHaveBeenCalled();
  });

  it('runs tasks more than once even when the task throws', async () => {
    const fn = jest.fn().mockRejectedValue(new Error('failed'));
    const settings: TaskSettingsV2 = {
      version: 2,
      initialDelayDuration: undefined,
      cadence: '* * * * * *',
      timeoutAfterDuration: Duration.fromMillis(60000).toISO()!,
    };
    const worker = new TaskWorker(
      'task1',
      fn,
      knex,
      logger,
      poller,
      Duration.fromMillis(100),
    );
    worker.start(settings, { signal: testScopedSignal() });

    await waitForExpect(() => {
      expect(fn).toHaveBeenCalledTimes(3);
    });
  });

  it('stops retrying when the abort signal is triggered', async () => {
    const controller = new AbortController();
    const fn = jest.fn().mockRejectedValue(new Error('always fails'));
    const settings: TaskSettingsV2 = {
      version: 2,
      initialDelayDuration: undefined,
      cadence: '* * * * * *',
      timeoutAfterDuration: Duration.fromMillis(60000).toISO()!,
    };
    const worker = new TaskWorker('task1', fn, knex, logger, poller);
    worker.start(settings, { signal: controller.signal });

    await waitForExpect(() => {
      expect(fn).toHaveBeenCalled();
    });

    const callsBeforeAbort = fn.mock.calls.length;
    controller.abort();

    await new Promise(r => setTimeout(r, 500));
    expect(fn.mock.calls.length).toBe(callsBeforeAbort);
  });

  it.each(['PT0.01S', 'PT0S'])(
    'does not use the %s task cadence for liveness checks',
    async cadence => {
      const controller = new AbortController();
      let finishTask!: () => void;
      const taskFinished = new Promise<void>(resolve => {
        finishTask = resolve;
      });
      const fn = jest.fn(() => taskFinished);
      const settings: TaskSettingsV2 = {
        version: 2,
        cadence,
        timeoutAfterDuration: 'PT10S',
      };
      const livenessQueries: string[] = [];
      const onQuery = (query: { sql: string }) => {
        if (
          query.sql.toLowerCase().startsWith('select') &&
          query.sql.includes('current_run_ticket') &&
          !query.sql.includes('next_run_start_at')
        ) {
          livenessQueries.push(query.sql);
        }
      };
      knex.on('query', onQuery);

      const worker = new TaskWorker(
        'task1',
        fn,
        knex,
        logger,
        poller,
        // Much longer than the test, so that a slow machine doesn't reach it
        Duration.fromObject({ minutes: 1 }),
      );

      try {
        worker.start(settings, { signal: controller.signal });
        await waitForExpect(() => expect(fn).toHaveBeenCalledTimes(1));
        await new Promise(resolve => setTimeout(resolve, 150));

        expect(livenessQueries).toHaveLength(0);
      } finally {
        controller.abort();
        finishTask();
        knex.off('query', onQuery);
      }
    },
  );

  it('does not clobber ticket lock when stolen', async () => {
    const fn = jest.fn(
      async () => new Promise<void>(resolve => setTimeout(resolve, 50)),
    );
    const settings: TaskSettingsV2 = {
      version: 2,
      initialDelayDuration: undefined,
      cadence: '* * * * * *',
      timeoutAfterDuration: Duration.fromMillis(60000).toISO()!,
    };

    const worker = new TaskWorker('task1', fn, knex, logger, poller);
    await worker.persistTask(settings);

    await expect(worker.tryClaimTask('ticket', settings)).resolves.toBe(true);

    let row = (await knex<DbTasksRow>(DB_TASKS_TABLE))[0];
    expect(row).toEqual(
      expect.objectContaining({
        id: 'task1',
        current_run_ticket: 'ticket',
        current_run_started_at: expect.anything(),
        current_run_expires_at: expect.anything(),
      }),
    );

    await knex<DbTasksRow>(DB_TASKS_TABLE)
      .where('id', '=', 'task1')
      .update({ current_run_ticket: 'stolen' });

    await expect(worker.tryReleaseTask('ticket', settings)).resolves.toBe(
      false,
    );

    row = (await knex<DbTasksRow>(DB_TASKS_TABLE))[0];
    expect(row).toEqual(
      expect.objectContaining({
        id: 'task1',
        current_run_ticket: 'stolen',
        current_run_started_at: expect.anything(),
        current_run_expires_at: expect.anything(),
      }),
    );
  });

  it('gracefully handles a disappeared task row', async () => {
    const fn = jest.fn(async () => {});
    const settings: TaskSettingsV2 = {
      version: 2,
      initialDelayDuration: undefined,
      cadence: '* * * * * *',
      timeoutAfterDuration: Duration.fromMillis(60000).toISO()!,
    };

    const worker2 = new TaskWorker('task2', fn, knex, logger, poller);
    await worker2.persistTask(settings);

    await knex<DbTasksRow>(DB_TASKS_TABLE).where('id', '=', 'task2').delete();
    await expect(worker2.tryClaimTask('ticket', settings)).resolves.toBe(false);

    const worker3 = new TaskWorker('task3', fn, knex, logger, poller);
    await worker3.persistTask(settings);

    await expect(worker3.tryClaimTask('ticket', settings)).resolves.toBe(true);
    await knex<DbTasksRow>(DB_TASKS_TABLE).where('id', '=', 'task3').delete();
    await expect(worker3.tryReleaseTask('ticket', settings)).resolves.toBe(
      false,
    );
  });

  it('respects initialDelayDuration per worker', async () => {
    const abortFirst = new AbortController();
    const settings: TaskSettingsV2 = {
      version: 2,
      initialDelayDuration: 'PT0.3S',
      cadence: 'PT0.1S',
      timeoutAfterDuration: 'PT10S',
    };

    // Start a single worker and make sure it waits and then goes to work
    const fn1 = jest.fn(async () => {});
    const worker1 = new TaskWorker(
      'task1',
      fn1,
      knex,
      logger,
      poller,
      Duration.fromMillis(10),
    );
    await worker1.start(settings, { signal: abortFirst.signal });

    expect(fn1).toHaveBeenCalledTimes(0);
    await new Promise(resolve => setTimeout(resolve, 250));
    expect(fn1).toHaveBeenCalledTimes(0);
    await waitForExpect(() => {
      expect(fn1).toHaveBeenCalled();
    });

    // Start a second worker and make sure it waits but the first worker still works along
    const fn2 = jest.fn();
    const promise2 = new Promise(resolve => fn2.mockImplementation(resolve));
    const worker2 = new TaskWorker(
      'task1',
      fn2,
      knex,
      logger,
      poller,
      Duration.fromMillis(10),
    );
    await worker2.start(settings, { signal: testScopedSignal() });

    // We eventually abort the first worker just to make sure that the second
    // one for sure will get a go at running the task
    setTimeout(() => abortFirst.abort(), 1000);

    const before = fn1.mock.calls.length;
    await promise2;
    expect(fn1.mock.calls.length).toBeGreaterThan(before);
  });

  it('next_run_start_at is always the min between schedule changes from cron frequency', async () => {
    const fn = jest.fn(
      async () => new Promise<void>(resolve => setTimeout(resolve, 50)),
    );
    const settings: TaskSettingsV2 = {
      version: 2,
      cadence: '*/15 * * * *',
      initialDelayDuration: 'PT2M',
      timeoutAfterDuration: 'PT1M',
    };

    const worker = new TaskWorker('task99', fn, knex, logger, poller);
    await worker.persistTask(settings);
    const row1 = (await knex<DbTasksRow>(DB_TASKS_TABLE))[0];

    const settings2 = {
      ...settings,
      cadence: '*/2 * * * *',
      initialDelayDuration: 'PT1M',
    };
    await worker.persistTask(settings2);
    const row2 = (await knex<DbTasksRow>(DB_TASKS_TABLE))[0];

    expect(row2.next_run_start_at).not.toStrictEqual(row1.next_run_start_at);

    const settings3 = { ...settings };
    await worker.persistTask(settings3);
    const row3 = (await knex<DbTasksRow>(DB_TASKS_TABLE))[0];

    // The new timestamp can basically be 0 or a minute depending on how the
    // initialDelayDuration falls right on a cron boundary. This kinda
    // contrived check removes a test flakiness based on wall clock time.
    expect(
      Math.abs(
        +new Date(row3.next_run_start_at!) - +new Date(row2.next_run_start_at!),
      ),
    ).toBeLessThanOrEqual(60_000);
  });

  it('next_run_start_at is always the min between schedule changes when using human duration frequency', async () => {
    const fn = jest.fn(
      async () => new Promise<void>(resolve => setTimeout(resolve, 50)),
    );

    const initialSettings: TaskSettingsV2 = {
      version: 2,
      cadence: 'PT120M',
      timeoutAfterDuration: 'PT1M',
    };

    const worker = new TaskWorker('task99', fn, knex, logger, poller);
    await worker.persistTask(initialSettings);
    // replicate task running, sets next_run_start_at based on cadence
    await worker.tryClaimTask('ticket', initialSettings);
    await worker.tryReleaseTask('ticket', initialSettings);

    // grab initial row for comparisons later
    const rowAfterClaimAndRelease = (await knex<DbTasksRow>(DB_TASKS_TABLE))[0];

    const settings: TaskSettingsV2 = {
      ...initialSettings,
      cadence: 'PT60M',
    };
    await worker.persistTask(settings);
    const row1 = (await knex<DbTasksRow>(DB_TASKS_TABLE))[0];

    const rowAfterClaimAndReleaseNextStartAt = DateTime.fromJSDate(
      new Date(rowAfterClaimAndRelease.next_run_start_at!),
    );
    const row1NextStartAt = DateTime.fromJSDate(
      new Date(row1.next_run_start_at!),
    );
    const now = DateTime.now();
    expect(
      rowAfterClaimAndReleaseNextStartAt.diff(row1NextStartAt).as('minutes'),
    ).toBeCloseTo(60, 1); // ensure that next start at is sooner than initial by one hour
    expect(row1NextStartAt.diff(now).as('minutes')).toBeCloseTo(60, 1); // ensure that next start at is later than now by one hour
    expect(
      rowAfterClaimAndReleaseNextStartAt.diff(now).as('minutes'),
    ).toBeCloseTo(120, 1);

    const settings2 = {
      ...settings,
    };
    await worker.persistTask(settings2);
    const row2 = (await knex<DbTasksRow>(DB_TASKS_TABLE))[0];

    expect(row2.next_run_start_at).toStrictEqual(row1.next_run_start_at);
  });

  it('next_run_start_at is always the min between schedule changes when using human duration frequency with initial start delay', async () => {
    const fn = jest.fn(
      async () => new Promise<void>(resolve => setTimeout(resolve, 50)),
    );

    const initialSettings: TaskSettingsV2 = {
      version: 2,
      cadence: 'PT120M',
      initialDelayDuration: 'PT2M',
      timeoutAfterDuration: 'PT1M',
    };

    const worker = new TaskWorker('task99', fn, knex, logger, poller);
    await worker.persistTask(initialSettings);
    // replicate task running, sets next_run_start_at based on cadence
    await worker.tryClaimTask('ticket', initialSettings);
    await worker.tryReleaseTask('ticket', initialSettings);

    // grab initial row for comparisons later
    const rowAfterClaimAndRelease = (await knex<DbTasksRow>(DB_TASKS_TABLE))[0];

    const settings: TaskSettingsV2 = {
      ...initialSettings,
      cadence: 'PT60M',
    };
    await worker.persistTask(settings);
    const row1 = (await knex<DbTasksRow>(DB_TASKS_TABLE))[0];

    const rowAfterClaimAndReleaseNextStartAt = DateTime.fromJSDate(
      new Date(rowAfterClaimAndRelease.next_run_start_at!),
    );
    const row1NextStartAt = DateTime.fromJSDate(
      new Date(row1.next_run_start_at!),
    );
    const now = DateTime.now();
    expect(
      rowAfterClaimAndReleaseNextStartAt.diff(row1NextStartAt).as('minutes'),
    ).toBeCloseTo(62, 1); // ensure that next start at is sooner than initial by one hour, plus the 2 minute delay (set my tryReleaseTask)
    expect(row1NextStartAt.diff(now).as('minutes')).toBeCloseTo(60, 1); // ensure that next start at is later than now by one hour (2 minute delay doesn't take effect here)
    expect(
      rowAfterClaimAndReleaseNextStartAt.diff(now).as('minutes'),
    ).toBeCloseTo(122, 1); // includes 2 minute start delay (which is persisted from tryReleaseTask)

    const settings2 = {
      ...settings,
    };
    await worker.persistTask(settings2);
    const row2 = (await knex<DbTasksRow>(DB_TASKS_TABLE))[0];

    expect(row2.next_run_start_at).toStrictEqual(row1.next_run_start_at);
  });

  it('next_run_start_at is not set for manually-triggered tasks', async () => {
    const fn = jest.fn(
      async () => new Promise<void>(resolve => setTimeout(resolve, 50)),
    );

    const initialSettings: TaskSettingsV2 = {
      version: 2,
      cadence: 'manual',
      timeoutAfterDuration: 'PT1M',
    };

    const worker = new TaskWorker('task99', fn, knex, logger, poller);
    await worker.persistTask(initialSettings);
    await worker.tryClaimTask('ticket', initialSettings);
    await worker.tryReleaseTask('ticket', initialSettings);

    const row = (await knex<DbTasksRow>(DB_TASKS_TABLE))[0];
    expect(row.next_run_start_at).toBeNull();
  });

  it('can cancel a running task', async () => {
    const fn = jest.fn(async () => {});
    const settings: TaskSettingsV2 = {
      version: 2,
      cadence: '* * * * * *',
      initialDelayDuration: undefined,
      timeoutAfterDuration: Duration.fromObject({ minutes: 1 }).toISO()!,
    };

    const worker = new TaskWorker('task1', fn, knex, logger, poller);
    await worker.persistTask(settings);
    await worker.tryClaimTask('ticket', settings);

    // Verify the task is running
    let row = (await knex<DbTasksRow>(DB_TASKS_TABLE))[0];
    expect(row.current_run_ticket).toBe('ticket');

    await TaskWorker.cancel(knex, 'task1');

    // Verify the task is now idle with a cancellation error recorded
    row = (await knex<DbTasksRow>(DB_TASKS_TABLE))[0];
    expect(row.current_run_ticket).toBeNull();
    expect(row.current_run_started_at).toBeNull();
    expect(row.current_run_expires_at).toBeNull();
    expect(row.last_run_ended_at).not.toBeNull();
    expect(row.last_run_error_json).toContain('Task was cancelled');
  });

  it('cannot cancel a non-existent task', async () => {
    await expect(TaskWorker.cancel(knex, 'nonexistent')).rejects.toThrow(
      NotFoundError,
    );
  });

  it('cannot cancel a task that is not running', async () => {
    const fn = jest.fn(async () => {});
    const settings: TaskSettingsV2 = {
      version: 2,
      cadence: '* * * * * *',
      initialDelayDuration: undefined,
      timeoutAfterDuration: Duration.fromObject({ minutes: 1 }).toISO()!,
    };

    const worker = new TaskWorker('task1', fn, knex, logger, poller);
    await worker.persistTask(settings);

    await expect(TaskWorker.cancel(knex, 'task1')).rejects.toThrow(
      ConflictError,
    );
  });

  it('next_run_start_at is populated when transitioning from manual trigger to cadence-based schedule', async () => {
    const fn = jest.fn(
      async () => new Promise<void>(resolve => setTimeout(resolve, 50)),
    );

    const manualSettings: TaskSettingsV2 = {
      version: 2,
      cadence: 'manual',
      timeoutAfterDuration: 'PT1M',
    };

    const worker = new TaskWorker('task99', fn, knex, logger, poller);
    await worker.persistTask(manualSettings);

    const rowBeforeTransition = (await knex<DbTasksRow>(DB_TASKS_TABLE))[0];
    expect(rowBeforeTransition.next_run_start_at).toBeNull();

    const cadenceSettings: TaskSettingsV2 = {
      version: 2,
      cadence: 'PT4H',
      timeoutAfterDuration: 'PT1M',
    };

    await worker.persistTask(cadenceSettings);

    const rowAfterTransition = (await knex<DbTasksRow>(DB_TASKS_TABLE))[0];
    expect(rowAfterTransition.next_run_start_at).not.toBeNull();

    const nextStartAt = DateTime.fromJSDate(
      new Date(rowAfterTransition.next_run_start_at!),
    );
    const now = DateTime.now();
    expect(nextStartAt.diff(now).as('hours')).toBeCloseTo(4, 0);
  });

  it('next_run_start_at is populated when transitioning from manual trigger to cron schedule', async () => {
    const fn = jest.fn(
      async () => new Promise<void>(resolve => setTimeout(resolve, 50)),
    );

    const manualSettings: TaskSettingsV2 = {
      version: 2,
      cadence: 'manual',
      timeoutAfterDuration: 'PT1M',
    };

    const worker = new TaskWorker('task99', fn, knex, logger, poller);
    await worker.persistTask(manualSettings);

    const rowBeforeTransition = (await knex<DbTasksRow>(DB_TASKS_TABLE))[0];
    expect(rowBeforeTransition.next_run_start_at).toBeNull();

    const cronSettings: TaskSettingsV2 = {
      version: 2,
      cadence: '*/15 * * * *',
      timeoutAfterDuration: 'PT1M',
    };

    await worker.persistTask(cronSettings);

    const rowAfterTransition = (await knex<DbTasksRow>(DB_TASKS_TABLE))[0];
    expect(rowAfterTransition.next_run_start_at).not.toBeNull();
  });
});
