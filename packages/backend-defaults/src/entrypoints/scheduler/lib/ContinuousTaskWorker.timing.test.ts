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

import { mockServices } from '@backstage/backend-test-utils';
import { createDeferred } from '@backstage/types';
import knexFactory from 'knex';
import { Duration } from 'luxon';
import { performance } from 'node:perf_hooks';
import { TaskWorker } from './TaskWorker';
import { TaskStatePoller } from './TaskStatePoller';
import { sleep } from './util';

function setup(timeoutAfterDuration: string) {
  const knex = knexFactory({ client: 'pg' });
  const logger = mockServices.logger.mock();
  const poller = new TaskStatePoller({ knex, logger });
  const stop = new AbortController();
  const started = createDeferred<AbortSignal>();
  const released = createDeferred<void>();
  const fn = jest.fn(async (signal: AbortSignal) => {
    started.resolve(signal);
    await new Promise<void>(resolve =>
      signal.addEventListener('abort', () => resolve(), { once: true }),
    );
    stop.abort(); // Isolate this ownership generation from later acquisitions.
  });
  const settings = {
    version: 2 as const,
    cadence: 'continuous',
    timeoutAfterDuration,
  };
  const owner = new TaskWorker('continuous', fn, knex, logger, poller);
  jest.spyOn(owner, 'persistTask').mockResolvedValue(undefined);
  jest.spyOn(owner, 'tryClaimTask').mockResolvedValue(true);
  jest.spyOn(poller, 'waitForTask').mockResolvedValue({
    result: 'ready',
    settings,
    settingsJson: JSON.stringify(settings),
  });
  jest.spyOn(owner, 'tryReleaseTask').mockImplementation(async () => {
    released.resolve();
    return true;
  });
  return { knex, owner, settings, stop, started, released, fn };
}

describe('continuous task heartbeat timing', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: 0 });
    jest.spyOn(performance, 'now').mockImplementation(() => Date.now());
  });
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('anchors renewals to request starts and keeps a callback alive beyond its lease duration', async () => {
    const task = setup('PT15S');
    const starts: number[] = [];
    jest.spyOn(task.owner, 'tryRenewTask').mockImplementation(async () => {
      starts.push(Date.now());
      await sleep(Duration.fromMillis(1_000));
      return true;
    });
    try {
      await task.owner.start(task.settings, { signal: task.stop.signal });
      const signal = await task.started;
      await jest.advanceTimersByTimeAsync(13_050);
      expect(starts).toEqual([4_350, 8_700, 13_050]);
      expect(signal.aborted).toBe(false);
      await jest.advanceTimersByTimeAsync(10_000);
      expect(signal.aborted).toBe(false);
      expect(task.fn).toHaveBeenCalledTimes(1);
    } finally {
      task.stop.abort();
      await task.released;
      await jest.advanceTimersByTimeAsync(0);
      await task.knex.destroy();
    }
  });

  it('backs off consecutive failures up to a minute while renewing and resets after success', async () => {
    const task = setup('PT15S');
    const renew = jest
      .spyOn(task.owner, 'tryRenewTask')
      .mockResolvedValue(true);
    // Only the invocation history update reaches Knex.
    jest
      .spyOn(task.knex.client, 'runner')
      .mockReturnValue({ run: async () => 1 });
    const starts: number[] = [];
    task.fn.mockImplementation(async () => {
      starts.push(Date.now() / 1000);
      if (starts.length !== 9) {
        throw new Error('Unavailable');
      }
    });
    try {
      await task.owner.start(task.settings, { signal: task.stop.signal });
      await jest.advanceTimersByTimeAsync(185_000);
      expect(starts).toEqual([0, 1, 3, 7, 15, 31, 63, 123, 183, 184, 185]);
      expect(renew).toHaveBeenCalledTimes(42);
      expect(task.owner.tryClaimTask).toHaveBeenCalledTimes(1);
    } finally {
      task.stop.abort();
      await task.released;
      await task.knex.destroy();
    }
  });

  it('caps heartbeats at an hour and enforces a long lease deadline despite a stalled renewal', async () => {
    const task = setup('P30D');
    const pending = createDeferred<boolean>();
    const renew = jest
      .spyOn(task.owner, 'tryRenewTask')
      .mockImplementation(() => pending);
    try {
      await task.owner.start(task.settings, { signal: task.stop.signal });
      const signal = await task.started;
      await jest.advanceTimersByTimeAsync(3_599_999);
      expect(renew).not.toHaveBeenCalled();
      await jest.advanceTimersByTimeAsync(1);
      expect(renew).toHaveBeenCalledTimes(1);
      expect(signal.aborted).toBe(false);
      const deadline =
        Duration.fromObject({ days: 30 }).as('milliseconds') - 500;
      await jest.advanceTimersByTimeAsync(deadline - 3_600_000 - 1);
      expect(signal.aborted).toBe(false);
      await jest.advanceTimersByTimeAsync(1);
      expect(signal.aborted).toBe(true);
      await task.released;
      pending.resolve(true);
      await jest.advanceTimersByTimeAsync(0);
      expect(renew).toHaveBeenCalledTimes(1);
      expect(task.fn).toHaveBeenCalledTimes(1);
    } finally {
      task.stop.abort();
      pending.resolve(true);
      await task.released;
      await task.knex.destroy();
    }
  });
});
