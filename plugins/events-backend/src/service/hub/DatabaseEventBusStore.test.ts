/*
 * Copyright 2024 The Backstage Authors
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
  TestDatabases,
  mockCredentials,
  mockServices,
} from '@backstage/backend-test-utils';
import {
  Context,
  ContextManager,
  ROOT_CONTEXT,
  Span,
  TraceFlags,
  context as otelContext,
  trace,
} from '@opentelemetry/api';
import { AsyncLocalStorage } from 'node:async_hooks';
import { DatabaseEventBusStore } from './DatabaseEventBusStore';

jest.setTimeout(60_000);

const logger = mockServices.logger.mock();

const databases = TestDatabases.create({
  ids: ['POSTGRES_14', 'POSTGRES_18'],
});

// Minimal AsyncLocalStorage-backed context manager, so that the test can observe
// which trace context the listener connection captures.
class TestContextManager implements ContextManager {
  readonly #storage = new AsyncLocalStorage<Context>();

  active(): Context {
    return this.#storage.getStore() ?? ROOT_CONTEXT;
  }

  with<A extends unknown[], F extends (...args: A) => ReturnType<F>>(
    ctx: Context,
    fn: F,
    thisArg?: ThisParameterType<F>,
    ...args: A
  ): ReturnType<F> {
    return this.#storage.run(ctx, () => fn.apply(thisArg, args));
  }

  bind<T>(ctx: Context, target: T): T {
    if (typeof target !== 'function') {
      return target;
    }
    const run = (thisArg: unknown, args: unknown[]) =>
      this.with(ctx, () => target.apply(thisArg, args));
    return function bound(this: unknown, ...args: unknown[]) {
      return run(this, args);
    } as T;
  }

  enable(): this {
    return this;
  }

  disable(): this {
    this.#storage.disable();
    return this;
  }
}

const nonPostgresDatabases = TestDatabases.create({
  ids: ['SQLITE_3', 'MYSQL_8'],
});

describe.each(nonPostgresDatabases.eachSupportedId())(
  'DatabaseEventBusStore, %p',
  databaseId => {
    it('rejects a database engine that does not support the event bus SQL', async () => {
      const db = await nonPostgresDatabases.init(databaseId);
      const scheduler = mockServices.scheduler.mock();

      await expect(
        DatabaseEventBusStore.create({
          database: mockServices.database.mock({ getClient: async () => db }),
          logger,
          scheduler,
          lifecycle: mockServices.lifecycle.mock(),
        }),
      ).rejects.toThrow('DatabaseEventBusStore only supports PostgreSQL');
      expect(scheduler.scheduleTask).not.toHaveBeenCalled();
    });
  },
);

describe.each(databases.eachSupportedId())(
  'DatabaseEventBusStore, %p',
  databaseId => {
    it('does not attach the listener connection to the trace of the caller', async () => {
      const db = await databases.init(databaseId);
      const lifecycle = mockServices.lifecycle.mock();
      const store = await DatabaseEventBusStore.create({
        database: mockServices.database.mock({ getClient: async () => db }),
        logger,
        scheduler: mockServices.scheduler.mock(),
        lifecycle,
      });
      await store.upsertSubscription(
        'tester',
        ['test'],
        mockCredentials.service(),
      );

      const requestSpan = trace.wrapSpanContext({
        traceId: '0af7651916cd43dd8448eb211c80319c',
        spanId: 'b7ad6b7169203331',
        traceFlags: TraceFlags.SAMPLED,
      });
      const spansAtKeepaliveSetup: Array<Span | undefined> = [];
      const realSetInterval = global.setInterval;
      const setIntervalSpy = jest
        .spyOn(global, 'setInterval')
        .mockImplementation(((
          callback: (...args: unknown[]) => void,
          ms?: number,
          ...args: unknown[]
        ) => {
          if (ms === 60_000) {
            spansAtKeepaliveSetup.push(trace.getSpan(otelContext.active()));
          }
          return realSetInterval(callback, ms, ...args);
        }) as typeof setInterval);
      otelContext.setGlobalContextManager(new TestContextManager());

      try {
        await otelContext.with(trace.setSpan(ROOT_CONTEXT, requestSpan), () =>
          store.setupListener('tester', {
            signal: new AbortController().signal,
          }),
        );

        expect(spansAtKeepaliveSetup).toEqual([undefined]);
      } finally {
        otelContext.disable();
        setIntervalSpy.mockRestore();
        for (const [hook] of lifecycle.addShutdownHook.mock.calls) {
          await hook();
        }
      }
    });

    it('should clean up old events', async () => {
      const db = await databases.init(databaseId);
      const store = await DatabaseEventBusStore.forTest({ logger, db });

      await store.upsertSubscription(
        'tester-1',
        ['test'],
        mockCredentials.service(),
      );
      await store.upsertSubscription(
        'tester-2',
        ['test'],
        mockCredentials.service(),
      );

      for (let i = 0; i < 10; ++i) {
        await store.publish({
          event: { topic: 'test', eventPayload: { n: i } },
          credentials: mockCredentials.service(),
        });
      }

      const { events: events1 } = await store.readSubscription('tester-1');
      expect(events1.length).toBe(10);

      await store.clean();

      await expect(store.readSubscription('tester-2')).rejects.toThrow(
        "Subscription with ID 'tester-2' not found",
      );

      await store.upsertSubscription(
        'tester-3',
        ['test'],
        mockCredentials.service(),
      );

      // Reset read pointer to read form the beginning
      await db('event_bus_subscriptions').select({ id: 'tester-3' }).update({
        read_until: 0,
      });

      const { events: events3 } = await store.readSubscription('tester-3');
      expect(events3.length).toBe(5);
    });

    it('should always clean up events outside the max age window', async () => {
      const db = await databases.init(databaseId);
      const store = await DatabaseEventBusStore.forTest({
        logger,
        db,
        maxAge: 0,
      });

      await store.upsertSubscription(
        'tester-1',
        ['test'],
        mockCredentials.service(),
      );
      await store.upsertSubscription(
        'tester-2',
        ['test'],
        mockCredentials.service(),
      );

      for (let i = 0; i < 10; ++i) {
        await store.publish({
          event: { topic: 'test', eventPayload: { n: i } },
          credentials: mockCredentials.service(),
        });
      }

      const { events: events1 } = await store.readSubscription('tester-1');
      expect(events1.length).toBe(10);

      await db('event_bus_events').update({
        created_at: new Date(Date.now() - 1000),
      });
      await store.clean();

      await expect(store.readSubscription('tester-2')).rejects.toThrow(
        "Subscription with ID 'tester-2' not found",
      );

      await store.upsertSubscription(
        'tester-3',
        ['test'],
        mockCredentials.service(),
      );

      // Reset read pointer to read form the beginning
      await db('event_bus_subscriptions').select({ id: 'tester-3' }).update({
        read_until: 0,
      });

      const { events: events3 } = await store.readSubscription('tester-3');
      expect(events3.length).toBe(0);
    });

    it('should not clean up events within the min age window', async () => {
      const db = await databases.init(databaseId);
      const store = await DatabaseEventBusStore.forTest({
        logger,
        db,
        minAge: 1000,
      });

      await store.upsertSubscription(
        'tester-1',
        ['test'],
        mockCredentials.service(),
      );

      for (let i = 0; i < 10; ++i) {
        await store.publish({
          event: { topic: 'test', eventPayload: { n: i } },
          credentials: mockCredentials.service(),
        });
      }

      await store.clean();

      const { events: events1 } = await store.readSubscription('tester-1');
      expect(events1.length).toBe(10);
    });

    it('should clean up a large number of events', async () => {
      const db = await databases.init(databaseId);
      const store = await DatabaseEventBusStore.forTest({
        logger,
        db,
      });

      const COUNT = '100000';

      await db.raw(`
        INSERT INTO event_bus_events (id, created_by, topic, data_json)
        SELECT id, 'abc', 'test', '{}'
        FROM generate_series(1, ${COUNT}) AS id
      `);

      await expect(db('event_bus_events').count()).resolves.toEqual([
        { count: COUNT },
      ]);

      // Not timed, since this mostly depends on how fast the disk commits the
      // batches. The cleanup stops by itself if it takes too long, which would
      // leave more events than expected.
      await store.clean();

      await expect(db('event_bus_events').count()).resolves.toEqual([
        { count: '5' },
      ]);
    });

    it('deletes a backlog in bounded transactions', async () => {
      const db = await databases.init(databaseId);
      const store = await DatabaseEventBusStore.forTest({ logger, db });

      await db.raw(`
        INSERT INTO event_bus_events (id, created_by, topic, data_json)
        SELECT id, 'abc', 'test', '{}'
        FROM generate_series(1, 2505) AS id
      `);

      const deletedPerStatement: number[] = [];
      const onResponse = (response: unknown, query: { sql: string }) => {
        if (!/delete from "?event_bus_events"?/i.test(query.sql)) {
          return;
        }
        if (typeof response === 'number') {
          deletedPerStatement.push(response);
        } else if (
          response &&
          typeof response === 'object' &&
          'rowCount' in response &&
          typeof response.rowCount === 'number'
        ) {
          deletedPerStatement.push(response.rowCount);
        }
      };

      db.on('query-response', onResponse);
      try {
        await store.clean();
      } finally {
        db.off('query-response', onResponse);
      }

      expect(deletedPerStatement.length).toBeGreaterThanOrEqual(3);
      expect(Math.max(...deletedPerStatement)).toBeLessThanOrEqual(1000);
      await expect(db('event_bus_events').count()).resolves.toEqual([
        { count: '5' },
      ]);
    });

    it('skips locked events and leaves the statement timeout unchanged', async () => {
      const db = await databases.init(databaseId);
      const store = await DatabaseEventBusStore.forTest({ logger, db });
      await db.raw(`
        INSERT INTO event_bus_events (id, created_by, topic, data_json, created_at)
        SELECT id, 'abc', 'test', '{}', now() - interval '1 day'
        FROM generate_series(1, 2505) AS id
      `);

      const locked = await db.transaction();
      await locked('event_bus_events').where({ id: 1 }).forUpdate().first();
      try {
        await store.clean();
        await expect(db('event_bus_events').pluck('id')).resolves.toEqual([
          '1',
        ]);
        await expect(db.raw('SHOW statement_timeout')).resolves.toMatchObject({
          rows: [{ statement_timeout: '0' }],
        });
      } finally {
        await locked.rollback();
      }

      await store.clean();
      await expect(db('event_bus_events').count()).resolves.toEqual([
        { count: '0' },
      ]);
    });

    it.each(['abort', 'budget'] as const)(
      'stops between batches on %s and resumes on the next run',
      async reason => {
        const db = await databases.init(databaseId);
        const store = await DatabaseEventBusStore.forTest({ logger, db });
        await db.raw(`
          INSERT INTO event_bus_events (id, created_by, topic, data_json, created_at)
          SELECT id, 'abc', 'test', '{}', now() - interval '1 day'
          FROM generate_series(1, 2505) AS id
        `);

        const controller = new AbortController();
        const now = Date.now();
        const clock = jest.spyOn(Date, 'now').mockReturnValue(now);
        let deleteStatements = 0;
        const onResponse = (_response: unknown, query: { sql: string }) => {
          if (/delete from event_bus_events/i.test(query.sql)) {
            deleteStatements++;
            if (reason === 'abort') {
              controller.abort();
            } else {
              clock.mockReturnValue(now + 50_001);
            }
          }
        };
        db.on('query-response', onResponse);
        try {
          await store.clean(controller.signal);
        } finally {
          db.off('query-response', onResponse);
          clock.mockRestore();
        }

        expect(deleteStatements).toBe(1);
        await expect(db('event_bus_events').count()).resolves.toEqual([
          { count: '1505' },
        ]);
        await store.clean();
        await expect(db('event_bus_events').count()).resolves.toEqual([
          { count: '0' },
        ]);
      },
    );

    it('limits each statement timeout to the remaining cleanup budget', async () => {
      const db = await databases.init(databaseId);
      const store = await DatabaseEventBusStore.forTest({ logger, db });
      await db.raw(`
        INSERT INTO event_bus_events (id, created_by, topic, data_json, created_at)
        SELECT id, 'abc', 'test', '{}', now() - interval '1 day'
        FROM generate_series(1, 2000) AS id
      `);

      const now = Date.now();
      const clock = jest.spyOn(Date, 'now').mockReturnValue(now);
      const timeouts: number[] = [];
      let deleteStatements = 0;
      const onQuery = (query: { sql: string }) => {
        const match = query.sql.match(
          /SET LOCAL statement_timeout = '(\d+)ms'/i,
        );
        if (match) {
          timeouts.push(Number(match[1]));
        }
      };
      const onResponse = (_response: unknown, query: { sql: string }) => {
        if (/delete from event_bus_events/i.test(query.sql)) {
          deleteStatements++;
          clock.mockReturnValue(
            now + (deleteStatements === 1 ? 49_000 : 50_001),
          );
        }
      };
      db.on('query', onQuery);
      db.on('query-response', onResponse);
      try {
        await store.clean();
      } finally {
        db.off('query', onQuery);
        db.off('query-response', onResponse);
        clock.mockRestore();
      }

      expect(deleteStatements).toBe(2);
      expect(timeouts.slice(0, 2)).toEqual([20_000, 1_000]);
    });

    it('cleans a bounded subscription batch during an event backlog', async () => {
      const db = await databases.init(databaseId);
      const store = await DatabaseEventBusStore.forTest({ logger, db });
      await db.raw(`
        INSERT INTO event_bus_events (id, created_by, topic, data_json, created_at)
        SELECT id, 'abc', 'test', '{}', now() - interval '1 day'
        FROM generate_series(1, 2505) AS id
      `);
      await db.raw(`
        INSERT INTO event_bus_subscriptions (id, created_by, read_until, topics)
        SELECT 'stale-' || id, 'abc', 0, ARRAY['test']
        FROM generate_series(1, 1505) AS id
      `);

      const now = Date.now();
      const clock = jest.spyOn(Date, 'now').mockReturnValue(now);
      let deleteStatements = 0;
      const onResponse = (_response: unknown, query: { sql: string }) => {
        if (/delete from event_bus_events/i.test(query.sql)) {
          deleteStatements++;
          clock.mockReturnValue(
            now + (deleteStatements === 1 ? 30_001 : 50_001),
          );
        }
      };
      db.on('query-response', onResponse);
      try {
        await store.clean();
      } finally {
        db.off('query-response', onResponse);
        clock.mockRestore();
      }

      await expect(db('event_bus_subscriptions').count()).resolves.toEqual([
        { count: '505' },
      ]);
    });

    it('skips subscription batches during an event backlog once none are stale', async () => {
      const db = await databases.init(databaseId);
      const store = await DatabaseEventBusStore.forTest({ logger, db });
      await db.raw(`
        INSERT INTO event_bus_events (id, created_by, topic, data_json)
        SELECT id, 'abc', 'test', '{}'
        FROM generate_series(1, 2505) AS id
      `);
      // Not stale until the events before them are deleted
      await db('event_bus_subscriptions').insert([
        { id: 'behind', created_by: 'abc', read_until: 2000, topics: ['test'] },
        {
          id: 'current',
          created_by: 'abc',
          read_until: 2505,
          topics: ['test'],
        },
      ]);

      let subscriptionDeletes = 0;
      const onQuery = (query: { sql: string }) => {
        if (/delete from event_bus_subscriptions/i.test(query.sql)) {
          subscriptionDeletes++;
        }
      };
      db.on('query', onQuery);
      try {
        await store.clean();
      } finally {
        db.off('query', onQuery);
      }

      await expect(db('event_bus_events').count()).resolves.toEqual([
        { count: '5' },
      ]);
      await expect(db('event_bus_subscriptions').pluck('id')).resolves.toEqual([
        'current',
      ]);
      // One batch before the event cleanup and one after it, instead of one
      // for each of the 3 event batches
      expect(subscriptionDeletes).toBe(2);
    });

    it('keeps subscriptions that are still being read when the event log is empty', async () => {
      const db = await databases.init(databaseId);
      const store = await DatabaseEventBusStore.forTest({ logger, db });
      const credentials = mockCredentials.service();

      await store.upsertSubscription('active', ['test'], credentials);
      await store.upsertSubscription('stale', ['test'], credentials);
      await db('event_bus_subscriptions').update({
        updated_at: new Date(Date.now() - 60_000),
      });

      await expect(store.readSubscription('active')).resolves.toEqual({
        events: [],
      });
      await store.clean();

      await expect(db('event_bus_subscriptions').pluck('id')).resolves.toEqual([
        'active',
      ]);
    });

    it('keeps up-to-date subscriptions once events are published to an emptied event log', async () => {
      const db = await databases.init(databaseId);
      const store = await DatabaseEventBusStore.forTest({ logger, db });
      const credentials = mockCredentials.service();

      await store.upsertSubscription('existing', ['test'], credentials);
      await store.upsertSubscription('other', ['other'], credentials);
      for (let i = 0; i < 5; ++i) {
        await store.publish({
          event: { topic: 'test', eventPayload: { n: i } },
          credentials,
        });
      }
      const { events } = await store.readSubscription('existing');
      expect(events.length).toBe(5);

      await db('event_bus_events').update({
        created_at: new Date(Date.now() - 60_000),
      });
      await store.clean();
      await expect(db('event_bus_events').pluck('id')).resolves.toEqual([]);

      await store.readSubscription('existing');
      await store.upsertSubscription('new', ['test'], credentials);

      await store.publish({
        event: { topic: 'other', eventPayload: {} },
        credentials,
      });
      await store.clean();
      await store.publish({
        event: { topic: 'test', eventPayload: { n: 5 } },
        credentials,
      });

      for (const id of ['existing', 'new']) {
        await expect(store.readSubscription(id)).resolves.toEqual({
          events: [{ topic: 'test', eventPayload: { n: 5 } }],
        });
      }
    });

    it('schedules cleanup globally and honors an aborted signal', async () => {
      const db = await databases.init(databaseId);
      const scheduler = mockServices.scheduler.mock();
      await DatabaseEventBusStore.create({
        database: mockServices.database.mock({ getClient: async () => db }),
        logger,
        scheduler,
        lifecycle: mockServices.lifecycle.mock(),
      });

      const [task] = scheduler.scheduleTask.mock.calls[0];
      expect(task).toMatchObject({
        scope: 'global',
        frequency: { minutes: 1 },
        timeout: { minutes: 1 },
      });
      const controller = new AbortController();
      controller.abort();
      const onQuery = jest.fn();
      db.on('query', onQuery);
      try {
        if (typeof task.fn !== 'function') {
          throw new Error('Expected a task function');
        }
        await task.fn(controller.signal);
        expect(onQuery).not.toHaveBeenCalled();
      } finally {
        db.off('query', onQuery);
      }
    });

    it('reads multiple topics in event order without duplicates', async () => {
      const db = await databases.init(databaseId);
      const store = await DatabaseEventBusStore.forTest({ logger, db });

      await db('event_bus_events').insert(
        Array.from({ length: 15 }, (_, index) => ({
          id: index + 1,
          created_by: 'abc',
          topic: ['first', 'second', 'ignored'][index % 3],
          data_json: JSON.stringify({ payload: { id: index + 1 } }),
          notified_subscribers: index === 7 ? ['tester'] : [],
        })),
      );
      await db('event_bus_subscriptions').insert({
        id: 'tester',
        created_by: 'abc',
        read_until: 0,
        topics: ['first', 'second', 'first'],
      });

      const { events } = await store.readSubscription('tester');
      expect(
        events.map(event => (event.eventPayload as { id: number }).id),
      ).toEqual([1, 2, 4, 5, 7, 10, 11, 13, 14]);
      await expect(store.readSubscription('tester')).resolves.toEqual({
        events: [],
      });
    });

    it('should perform well when looking up events by topic', async () => {
      const db = await databases.init(databaseId);
      const store = await DatabaseEventBusStore.forTest({
        logger,
        db,
      });

      const COUNT = '100000';

      // Insert 100,000 events, a lot more than we'd expect to ever have
      // in a real-world scenario given our count window size is 10,000.
      await db.raw(`
        INSERT INTO event_bus_events (id, created_by, topic, data_json, notified_subscribers)
        SELECT id, 'abc', CONCAT('test-', MOD(id, 10)), CONCAT('{"payload":{"id":"', id, '"}}'), '{"${String(
          Math.random(),
        ).slice(2, 6)}"}'
        FROM generate_series(1, ${COUNT}) AS id
      `);
      await db('event_bus_subscriptions').insert({
        id: 'tester',
        created_by: 'abc',
        read_until: 0,
        topics: ['test-5'],
      });

      // Take the fastest of a few reads, since a single timing on a shared CI
      // database is too noisy. Each read starts over from the beginning.
      let duration = Infinity;
      let events: Awaited<ReturnType<typeof store.readSubscription>>['events'] =
        [];
      for (let i = 0; i < 5; i++) {
        await db('event_bus_subscriptions')
          .where({ id: 'tester' })
          .update({ read_until: 0 });
        const start = Date.now();
        ({ events } = await store.readSubscription('tester'));
        duration = Math.min(duration, Date.now() - start);
      }

      expect(events).toEqual([
        { topic: 'test-5', eventPayload: { id: '5' } },
        { topic: 'test-5', eventPayload: { id: '15' } },
        { topic: 'test-5', eventPayload: { id: '25' } },
        { topic: 'test-5', eventPayload: { id: '35' } },
        { topic: 'test-5', eventPayload: { id: '45' } },
        { topic: 'test-5', eventPayload: { id: '55' } },
        { topic: 'test-5', eventPayload: { id: '65' } },
        { topic: 'test-5', eventPayload: { id: '75' } },
        { topic: 'test-5', eventPayload: { id: '85' } },
        { topic: 'test-5', eventPayload: { id: '95' } },
      ]);

      expect(duration).toBeLessThan(20);

      await db('event_bus_subscriptions')
        .where({ id: 'tester' })
        .update({ read_until: 99000 });

      let readQuery: { sql: string; bindings: (string | number)[] } | undefined;
      const onQuery = (query: {
        sql: string;
        bindings: (string | number)[];
      }) => {
        if (query.sql.includes('WITH subscription AS')) {
          readQuery = query;
        }
      };
      db.on('query', onQuery);
      let tailEvents;
      try {
        ({ events: tailEvents } = await store.readSubscription('tester'));
      } finally {
        db.off('query', onQuery);
      }

      expect(
        tailEvents.map(event => (event.eventPayload as { id: string }).id),
      ).toEqual(Array.from({ length: 10 }, (_, i) => String(99005 + i * 10)));

      expect(readQuery).toBeDefined();
      const { rows } = await db.raw(
        `EXPLAIN (FORMAT JSON) ${readQuery!.sql.replace(/\$\d+/g, '?')}`,
        readQuery!.bindings,
      );
      expect(JSON.stringify(rows[0]['QUERY PLAN'])).toContain(
        'event_bus_events_topic_id_idx',
      );
    });
  },
);
