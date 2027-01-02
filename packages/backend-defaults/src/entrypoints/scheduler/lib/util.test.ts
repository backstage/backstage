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

import knexFactory, { Knex } from 'knex';
import { Duration } from 'luxon';
import {
  abortTask,
  continuousTaskTiming,
  delegateAbortController,
  getTaskAbortCause,
  nowPlus,
  sleep,
  startTaskTimeout,
  validateId,
} from './util';

class KnexBuilder {
  public build(client: string): Knex {
    return knexFactory({ client, useNullAsDefault: true });
  }
}

describe('util', () => {
  it('derives continuous lease safety and bounded heartbeat intervals', () => {
    expect(continuousTaskTiming('PT5S')).toMatchObject({
      safetyMs: 4_500,
      heartbeatMs: 1_350,
    });
    expect(continuousTaskTiming('PT15S')).toMatchObject({
      safetyMs: 14_500,
      heartbeatMs: 4_350,
    });
    expect(continuousTaskTiming('PT60S')).toMatchObject({
      safetyMs: 59_500,
      heartbeatMs: 17_850,
    });
    expect(continuousTaskTiming('PT4H').heartbeatMs).toBe(3_600_000);
    expect(continuousTaskTiming('P30D').heartbeatMs).toBe(3_600_000);
    for (const duration of ['', 'PT0S', 'PT4.999S', 'invalid']) {
      expect(() => continuousTaskTiming(duration)).toThrow();
    }
  });

  it('supports task timeouts longer than a single timer can wait', async () => {
    jest.useFakeTimers();
    try {
      const controller = new AbortController();
      const stop = startTaskTimeout(
        controller,
        Duration.fromObject({ days: 30 }),
      );

      await jest.advanceTimersByTimeAsync(
        Duration.fromObject({ days: 29 }).as('milliseconds'),
      );
      expect(controller.signal.aborted).toBe(false);

      await jest.advanceTimersByTimeAsync(
        Duration.fromObject({ days: 2 }).as('milliseconds'),
      );
      expect(controller.signal.aborted).toBe(true);
      expect(getTaskAbortCause(controller.signal)).toBe('timeout');

      // Stopping it before it fires means the run is never aborted
      const other = new AbortController();
      const stopOther = startTaskTimeout(
        other,
        Duration.fromObject({ seconds: 1 }),
      );
      stopOther();
      await jest.advanceTimersByTimeAsync(2000);
      expect(other.signal.aborted).toBe(false);
      stop();
    } finally {
      jest.useRealTimers();
    }
  });

  it('keeps the first cause when a task run is aborted more than once', () => {
    const controller = new AbortController();
    expect(getTaskAbortCause(controller.signal)).toBeUndefined();

    abortTask(controller, 'timeout');
    abortTask(controller, 'shutdown');
    expect(controller.signal.aborted).toBe(true);
    expect(getTaskAbortCause(controller.signal)).toBe('timeout');

    // A run aborted by something other than the scheduler has no cause
    const other = new AbortController();
    other.abort();
    abortTask(other, 'shutdown');
    expect(getTaskAbortCause(other.signal)).toBeUndefined();
  });

  describe('validateId', () => {
    it.each(['a', 'a_b', 'ab123c_2', 'a!', 'A', 'a-b', 'a.b', '_a', 'a_'])(
      'accepts valid inputs, %p',
      async input => {
        expect(validateId(input)).toBeUndefined();
      },
    );

    it.each(['', null, Symbol('a')])(
      'rejects invalid inputs, %p',
      async input => {
        expect(() => validateId(input as any)).toThrow();
      },
    );
  });

  describe('sleep', () => {
    it('finishes the wait as expected with no signal', async () => {
      const ac = new AbortController();
      const start = Date.now();
      await sleep(Duration.fromObject({ seconds: 1 }), ac.signal);
      expect(Date.now() - start).toBeGreaterThan(800);
    }, 5_000);

    it('aborts properly on the signal', async () => {
      const ac = new AbortController();
      const promise = sleep(Duration.fromObject({ seconds: 10 }), ac.signal);
      ac.abort();
      await promise;
      expect(true).toBe(true);
    }, 1_000);

    it('handles durations longer than 2^31 ms by chunking setTimeout calls', async () => {
      jest.useFakeTimers();
      try {
        const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
        let resolved = false;
        const promise = sleep(Duration.fromMillis(thirtyDaysMs)).then(() => {
          resolved = true;
        });

        expect(jest.getTimerCount()).toBe(1);

        await jest.advanceTimersByTimeAsync(2 ** 30);
        expect(resolved).toBe(false);
        expect(jest.getTimerCount()).toBe(1);

        await jest.advanceTimersByTimeAsync(thirtyDaysMs - 2 ** 30);
        await promise;
        expect(resolved).toBe(true);
      } finally {
        jest.useRealTimers();
      }
    });
  });

  describe('delegateAbortController', () => {
    it('inherits parent abort state', () => {
      const parent = new AbortController();
      const child = delegateAbortController(parent.signal);
      expect(parent.signal.aborted).toBe(false);
      expect(child.signal.aborted).toBe(false);
      parent.abort();
      expect(parent.signal.aborted).toBe(true);
      expect(child.signal.aborted).toBe(true);
    });

    it('does not inherit from child to parent', () => {
      const parent = new AbortController();
      const child = delegateAbortController(parent.signal);
      expect(parent.signal.aborted).toBe(false);
      expect(child.signal.aborted).toBe(false);
      child.abort();
      expect(parent.signal.aborted).toBe(false);
      expect(child.signal.aborted).toBe(true);
    });
  });

  describe('nowPlus', () => {
    describe('without duration', () => {
      const databases = [
        { client: 'sqlite3', expected: 'CURRENT_TIMESTAMP' },
        { client: 'mysql2', expected: 'CURRENT_TIMESTAMP' },
        { client: 'pg', expected: 'CURRENT_TIMESTAMP' },
      ];

      it.each(databases)('for client $client', ({ client, expected }) => {
        const knex = new KnexBuilder().build(client);
        const result = nowPlus(undefined, knex);

        expect(result.toString()).toBe(expected);
      });
    });
    describe('With duration', () => {
      const databases = [
        { client: 'sqlite3', expected: "datetime('now', '20 seconds')" },
        { client: 'mysql2', expected: 'now() + interval 20 second' },
        { client: 'pg', expected: "now() + interval '20 seconds'" },
      ];
      it.each(databases)('for client $client', ({ client, expected }) => {
        const duration = Duration.fromObject({ seconds: 20 });
        const knex = new KnexBuilder().build(client);
        const result = nowPlus(duration, knex);

        expect(result.toString()).toBe(expected);
      });
    });
  });
});
