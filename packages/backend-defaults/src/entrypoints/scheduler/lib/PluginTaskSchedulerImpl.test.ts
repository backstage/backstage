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

import {
  TestDatabaseId,
  TestDatabases,
  mockServices,
} from '@backstage/backend-test-utils';
import { ConflictError, NotFoundError } from '@backstage/errors';
import { Duration } from 'luxon';
import { migrateBackendTasks } from '../database/migrateBackendTasks';
import {
  PluginTaskSchedulerImpl,
  parseDuration,
} from './PluginTaskSchedulerImpl';
import { createDeferred } from '@backstage/types';
import { metricsServiceMock } from '@backstage/backend-test-utils/alpha';
import { abortTask, TaskAbortCause } from './util';

jest.setTimeout(60_000);

const databases = TestDatabases.create({
  ids: ['POSTGRES_18', 'POSTGRES_14', 'SQLITE_3'],
});

const addShutdownHook = jest.fn();

async function init(id: TestDatabaseId) {
  const knex = await databases.init(id);
  await migrateBackendTasks(knex);
  const manager = new PluginTaskSchedulerImpl(
    'myplugin',
    async () => knex,
    mockServices.logger.mock(),
    metricsServiceMock.mock(),
    {
      addShutdownHook,
      addBeforeShutdownHook: jest.fn(),
      addStartupHook: jest.fn(),
    },
  );
  return { knex, manager };
}

function setup(databaseId: TestDatabaseId) {
  beforeAll(async () => {
    // Make sure the database is running before mocking timers, in case of testcontainers
    await databases.init(databaseId);
    jest.useFakeTimers();
  }, 60_000);

  afterAll(() => {
    jest.useRealTimers();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });
}

describe.each(databases.eachSupportedId())(
  'PluginTaskManagerImpl, %p',
  databaseId => {
    setup(databaseId);

    it('runs continuous tasks with a lease timeout and aborts them on root shutdown', async () => {
      const { manager } = await init(databaseId);
      const started = createDeferred<AbortSignal>();
      const finished = createDeferred<void>();
      await manager
        .createScheduledTaskRunner({
          frequency: { trigger: 'continuous' },
          timeout: { seconds: 15 },
        })
        .run({
          id: 'continuous',
          fn: async signal => {
            started.resolve(signal);
            await new Promise<void>(resolve =>
              signal.addEventListener('abort', () => resolve(), { once: true }),
            );
            finished.resolve();
          },
        });
      const signal = await started;
      expect(signal.aborted).toBe(false);
      addShutdownHook.mock.calls[0][0]();
      await finished;
      expect(signal.aborted).toBe(true);
      await expect(manager.getScheduledTasks()).resolves.toEqual([
        expect.objectContaining({
          scope: 'global',
          settings: expect.objectContaining({ cadence: 'continuous' }),
        }),
      ]);
    });

    it('requires a timeout for scheduled tasks and global scope for continuous tasks', async () => {
      const { manager } = await init(databaseId);
      await expect(
        manager.scheduleTask({
          id: 'scheduled',
          frequency: { seconds: 1 },
          fn: jest.fn(),
        } as any),
      ).rejects.toThrow('Task timeout is required');
      await expect(
        manager.scheduleTask({
          id: 'continuous',
          frequency: { trigger: 'continuous' },
          timeout: { seconds: 15 },
          scope: 'local',
          fn: jest.fn(),
        } as any),
      ).rejects.toThrow('Continuous tasks require global scope');
    });

    // This is just to test the wrapper code; most of the actual tests are in
    // TaskWorker.test.ts
    describe('scheduleTask with global scope', () => {
      it('can run the v1 happy path', async () => {
        const { manager } = await init(databaseId);

        const fn = jest.fn();
        const promise = new Promise(resolve => fn.mockImplementation(resolve));
        await manager.scheduleTask({
          id: 'task1',
          timeout: Duration.fromMillis(5000),
          frequency: Duration.fromMillis(5000),
          fn,
          scope: 'global',
        });

        await promise;
        expect(fn).toHaveBeenCalledWith(expect.any(AbortSignal));
      });

      it('can run the v2 happy path', async () => {
        const { manager } = await init(databaseId);

        const fn = jest.fn();
        const promise = new Promise(resolve => fn.mockImplementation(resolve));
        await manager.scheduleTask({
          id: 'task2',
          timeout: Duration.fromMillis(5000),
          frequency: { cron: '* * * * * *' },
          fn,
          scope: 'global',
        });

        await promise;
        expect(fn).toHaveBeenCalledWith(expect.any(AbortSignal));
      });

      it('aborts the task if shutdown hook is invoked', async () => {
        const { manager } = await init(databaseId);

        const fn = jest.fn();
        const promise = new Promise<AbortSignal>(resolve =>
          fn.mockImplementation(resolve),
        );
        await manager.scheduleTask({
          id: 'task3',
          timeout: Duration.fromMillis(5000),
          frequency: { cron: '* * * * * *' },
          fn,
          scope: 'global',
        });

        const shutdownHook = addShutdownHook.mock.calls[0][0];
        const abortSignal = await promise;
        expect(abortSignal.aborted).toBe(false);

        // Should be aborted after the shutdown hook is invoked
        await shutdownHook();
        expect(abortSignal.aborted).toBe(true);
      });
    });

    describe('triggerTask with global scope', () => {
      it('can manually trigger a task', async () => {
        const { manager } = await init(databaseId);

        const fn = jest.fn();
        const promise = new Promise(resolve => fn.mockImplementation(resolve));
        await manager.scheduleTask({
          id: 'task1',
          timeout: Duration.fromMillis(5000),
          frequency: Duration.fromObject({ years: 1 }),
          initialDelay: Duration.fromObject({ seconds: 60 }),
          fn,
          scope: 'global',
        });

        await manager.triggerTask('task1');
        await jest.advanceTimersByTimeAsync(65_000);

        await promise;
        expect(fn).toHaveBeenCalledWith(expect.any(AbortSignal));
      });

      it('cant trigger a non-existent task', async () => {
        const { manager } = await init(databaseId);

        const fn = jest.fn();
        await manager.scheduleTask({
          id: 'task1',
          timeout: Duration.fromMillis(5000),
          frequency: Duration.fromObject({ years: 1 }),
          fn,
          scope: 'global',
        });

        await expect(() => manager.triggerTask('task2')).rejects.toThrow(
          NotFoundError,
        );
      });

      it('cant trigger a running task', async () => {
        const { manager } = await init(databaseId);

        const promise = createDeferred();

        await manager.scheduleTask({
          id: 'task1',
          timeout: Duration.fromMillis(5000),
          frequency: Duration.fromObject({ years: 1 }),
          fn: async () => {
            promise.resolve();
            await new Promise(r => setTimeout(r, 20000));
          },
          scope: 'global',
        });

        await promise;
        await expect(() => manager.triggerTask('task1')).rejects.toThrow(
          ConflictError,
        );
      });
    });

    // This is just to test the wrapper code; most of the actual tests are in
    // TaskWorker.test.ts
    describe('createScheduledTaskRunner', () => {
      it('can run the happy path', async () => {
        const { manager } = await init(databaseId);

        const fn = jest.fn();
        const promise = new Promise(resolve => fn.mockImplementation(resolve));
        await manager
          .createScheduledTaskRunner({
            timeout: Duration.fromMillis(5000),
            frequency: Duration.fromMillis(5000),
            scope: 'global',
          })
          .run({
            id: 'task1',
            fn,
          });

        await promise;
        expect(fn).toHaveBeenCalledWith(expect.any(AbortSignal));
      });
    });

    describe('can fetch task ids', () => {
      it('can fetch both global and local task ids', async () => {
        const { manager } = await init(databaseId);
        const fn = jest.fn();

        await manager.scheduleTask({
          id: 'task1',
          timeout: Duration.fromMillis(5000),
          frequency: Duration.fromMillis(5000),
          fn,
          scope: 'global',
        });

        await manager.scheduleTask({
          id: 'task2',
          timeout: Duration.fromMillis(5000),
          frequency: Duration.fromMillis(5000),
          fn,
          scope: 'local',
        });

        await expect(manager.getScheduledTasks()).resolves.toEqual([
          {
            id: 'task1',
            scope: 'global',
            settings: expect.objectContaining({ cadence: 'PT5S' }),
          },
          {
            id: 'task2',
            scope: 'local',
            settings: expect.objectContaining({ cadence: 'PT5S' }),
          },
        ]);
      });
    });

    describe('cancelTask with global scope', () => {
      it('can cancel a running task', async () => {
        const { manager } = await init(databaseId);

        const promise = createDeferred();

        await manager.scheduleTask({
          id: 'task1',
          timeout: Duration.fromMillis(5000),
          frequency: Duration.fromObject({ years: 1 }),
          fn: async () => {
            promise.resolve();
            await new Promise(r => setTimeout(r, 20000));
          },
          scope: 'global',
        });

        await promise;
        await expect(manager.cancelTask('task1')).resolves.toBeUndefined();
      });

      it('cannot cancel a non-existent task', async () => {
        const { manager } = await init(databaseId);

        await expect(manager.cancelTask('nonexistent')).rejects.toThrow(
          NotFoundError,
        );
      });

      it('cannot cancel a task that is not running', async () => {
        const { manager } = await init(databaseId);

        await manager.scheduleTask({
          id: 'task1',
          timeout: Duration.fromMillis(5000),
          frequency: Duration.fromObject({ years: 1 }),
          initialDelay: Duration.fromObject({ years: 1 }),
          fn: jest.fn(),
          scope: 'global',
        });

        await expect(manager.cancelTask('task1')).rejects.toThrow(
          ConflictError,
        );
      });
    });
  },
);

describe('PluginTaskManagerImpl, local scope', () => {
  setup('SQLITE_3');

  // This is just to test the wrapper code; most of the actual tests are in
  // TaskWorker.test.ts
  describe('scheduleTask with local scope', () => {
    it('can run the v1 happy path', async () => {
      const { manager } = await init('SQLITE_3');

      const fn = jest.fn();
      const promise = new Promise(resolve => fn.mockImplementation(resolve));
      await manager.scheduleTask({
        id: 'task1',
        timeout: { milliseconds: 5000 },
        frequency: { milliseconds: 5000 },
        fn,
        scope: 'local',
      });

      await promise;
      expect(fn).toHaveBeenCalledWith(expect.any(AbortSignal));
    }, 60_000);

    it('can run the v2 happy path', async () => {
      const { manager } = await init('SQLITE_3');

      const fn = jest.fn();
      const promise = new Promise(resolve => fn.mockImplementation(resolve));
      await manager.scheduleTask({
        id: 'task2',
        timeout: Duration.fromMillis(5000),
        frequency: { cron: '* * * * * *' },
        fn,
        scope: 'local',
      });

      await promise;
      expect(fn).toHaveBeenCalledWith(expect.any(AbortSignal));
    }, 60_000);

    it('aborts the task if shutdown hook is invoked', async () => {
      const { manager } = await init('SQLITE_3');

      const fn = jest.fn();
      const promise = new Promise<AbortSignal>(resolve =>
        fn.mockImplementation(resolve),
      );
      await manager.scheduleTask({
        id: 'task3',
        timeout: Duration.fromMillis(5000),
        frequency: { cron: '* * * * * *' },
        fn,
        scope: 'local',
      });

      const shutdownHook = addShutdownHook.mock.calls[0][0];
      const abortSignal = await promise;
      expect(abortSignal.aborted).toBe(false);

      // Should be aborted after the shutdown hook is invoked
      await shutdownHook();
      expect(abortSignal.aborted).toBe(true);
    }, 60_000);
  });

  describe('triggerTask with local scope', () => {
    it('can manually trigger a task', async () => {
      const { manager } = await init('SQLITE_3');

      const fn = jest.fn();
      const promise = new Promise(resolve => fn.mockImplementation(resolve));
      await manager.scheduleTask({
        id: 'task1',
        timeout: Duration.fromMillis(5000),
        frequency: Duration.fromObject({ years: 1 }),
        initialDelay: Duration.fromObject({ years: 1 }),
        fn,
        scope: 'local',
      });

      await manager.triggerTask('task1');
      jest.advanceTimersByTime(5000);

      await promise;
      expect(fn).toHaveBeenCalledWith(expect.any(AbortSignal));
    }, 60_000);

    it('cant trigger a non-existent task', async () => {
      const { manager } = await init('SQLITE_3');

      const fn = jest.fn();
      await manager.scheduleTask({
        id: 'task1',
        timeout: Duration.fromMillis(5000),
        frequency: Duration.fromObject({ years: 1 }),
        fn,
        scope: 'local',
      });

      await expect(() => manager.triggerTask('task2')).rejects.toThrow(
        NotFoundError,
      );
    }, 60_000);

    it('cant trigger a running task', async () => {
      const { manager } = await init('SQLITE_3');

      const promise = createDeferred();

      await manager.scheduleTask({
        id: 'task1',
        timeout: Duration.fromMillis(5000),
        frequency: Duration.fromObject({ years: 1 }),
        fn: async () => {
          promise.resolve();
          await new Promise(r => setTimeout(r, 20000));
        },
        scope: 'local',
      });

      await promise;
      await expect(() => manager.triggerTask('task1')).rejects.toThrow(
        ConflictError,
      );
    }, 60_000);
  });

  describe('cancelTask with local scope', () => {
    it('can cancel a running task', async () => {
      const { manager } = await init('SQLITE_3');

      const promise = createDeferred();

      await manager.scheduleTask({
        id: 'task1',
        timeout: Duration.fromMillis(5000),
        frequency: Duration.fromObject({ years: 1 }),
        fn: async () => {
          promise.resolve();
          await new Promise(r => setTimeout(r, 20000));
        },
        scope: 'local',
      });

      await promise;
      await expect(manager.cancelTask('task1')).resolves.toBeUndefined();
    }, 60_000);

    it('cannot cancel a task that is not running', async () => {
      const { manager } = await init('SQLITE_3');

      const fn = jest.fn();
      await manager.scheduleTask({
        id: 'task1',
        timeout: Duration.fromMillis(5000),
        frequency: Duration.fromObject({ years: 1 }),
        initialDelay: Duration.fromObject({ years: 1 }),
        fn,
        scope: 'local',
      });

      await expect(manager.cancelTask('task1')).rejects.toThrow(ConflictError);
    }, 60_000);
  });
});

describe('parseDuration', () => {
  it('should parse durations', () => {
    expect(parseDuration({ milliseconds: 5000 })).toEqual('PT5S');
    expect(parseDuration(Duration.fromMillis(5000))).toEqual('PT5S');
    expect(parseDuration({ cron: '1 * * * *' })).toEqual('1 * * * *');
    expect(parseDuration({ trigger: 'manual' })).toEqual('manual');
    expect(parseDuration({ trigger: 'continuous' })).toEqual('continuous');
    expect(() => parseDuration({ cron: 'continuous' })).toThrow(/Invalid cron/);
  });
});

describe('PluginTaskSchedulerImpl metrics', () => {
  it('labels run results based on why the scheduler aborted the run', async () => {
    const metrics = metricsServiceMock.mock();
    const manager = new PluginTaskSchedulerImpl(
      'myplugin',
      async () => {
        throw new Error('not used');
      },
      mockServices.logger.mock(),
      metrics,
      {
        addShutdownHook: jest.fn(),
        addBeforeShutdownHook: jest.fn(),
        addStartupHook: jest.fn(),
      },
    );
    const counter = jest.mocked(metrics.createCounter).mock.results[0].value;
    const duration = jest.mocked(metrics.createHistogram).mock.results[0].value;
    const lastCompleted = jest.mocked(metrics.createGauge).mock.results[1]
      .value;

    const run = async (
      cause: TaskAbortCause | undefined,
      outcome: 'throws' | 'returns',
    ) => {
      counter.add.mockClear();
      duration.record.mockClear();
      lastCompleted.record.mockClear();
      const controller = new AbortController();
      if (cause) {
        abortTask(controller, cause);
      }
      const fn = (manager as any).instrumentedFunction(
        {
          id: 'task',
          fn: async () => {
            if (outcome === 'throws') {
              throw new Error('boom');
            }
          },
        },
        'global',
      );
      await fn(controller.signal).catch(() => {});
      const result = counter.add.mock.calls[1][1].result;
      expect(duration.record).toHaveBeenCalledWith(
        expect.any(Number),
        expect.objectContaining({ result }),
      );
      expect(lastCompleted.record).toHaveBeenCalledWith(
        expect.any(Number),
        expect.objectContaining({ result }),
      );
      return result;
    };

    await expect(run(undefined, 'returns')).resolves.toBe('completed');
    await expect(run(undefined, 'throws')).resolves.toBe('failed');
    await expect(run('timeout', 'returns')).resolves.toBe('failed');
    await expect(run('timeout', 'throws')).resolves.toBe('failed');
    await expect(run('shutdown', 'returns')).resolves.toBe('completed');
    await expect(run('shutdown', 'throws')).resolves.toBe('aborted');
    await expect(run('cancelled', 'returns')).resolves.toBe('aborted');
    await expect(run('cancelled', 'throws')).resolves.toBe('aborted');
    await expect(run('ticket-lost', 'returns')).resolves.toBe('aborted');
    await expect(run('ticket-lost', 'throws')).resolves.toBe('aborted');
  });
});
