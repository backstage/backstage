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
import { SessionData } from 'express-session';
import { Knex } from 'knex';
import { AuthDatabase } from '../database/AuthDatabase';
import { KnexSessionStore } from './KnexSessionStore';

jest.setTimeout(60_000);

const HOUR = 60 * 60 * 1000;

function makeSession(
  state: string,
  { maxAge }: { maxAge?: number } = { maxAge: HOUR },
) {
  return {
    cookie: {
      maxAge,
      expires: maxAge ? new Date(Date.now() + maxAge) : undefined,
    },
    state,
  } as unknown as SessionData;
}

function withCallback<T>(
  call: (callback: (err?: any, value?: T) => void) => Promise<unknown>,
) {
  return new Promise<{ err?: any; value?: T; returned: unknown }>(resolve => {
    let result: { err?: any; value?: T } | undefined;
    call((err, value) => {
      result = { err, value };
    }).then(returned => resolve({ ...result, returned }));
  });
}

// Writes a row the way connect-session-knex 5 did: the session as JSON, and
// the expiry time as an ISO 8601 string, in MySQL as a UTC date and time
function insertLegacyRow(
  knex: Knex,
  sid: string,
  session: object,
  expired: Date,
) {
  const iso = expired.toISOString();
  return knex('sessions').insert({
    sid,
    sess: JSON.stringify(session),
    expired:
      knex.client.dialect === 'mysql'
        ? iso.slice(0, 19).replace('T', ' ')
        : iso,
  });
}

describe('KnexSessionStore', () => {
  const databases = TestDatabases.create();
  const stores = new Array<KnexSessionStore>();

  async function createStore(
    databaseId: Parameters<typeof databases.init>[0],
    options?: { cleanupIntervalMs?: number },
  ) {
    const knex = await databases.init(databaseId);
    await AuthDatabase.runMigrations(knex);
    const store = new KnexSessionStore({
      knex,
      logger: mockServices.logger.mock(),
      cleanupIntervalMs: options?.cleanupIntervalMs ?? 0,
    });
    stores.push(store);
    return { knex, store };
  }

  afterEach(() => {
    jest.useRealTimers();
    stores.splice(0).forEach(store => store.close());
  });

  // Moves the clock of the store, which compares the expiry times with the
  // current time that it passes to the database
  function setNow(now: number) {
    jest.useFakeTimers({
      now,
      doNotFake: [
        'hrtime',
        'nextTick',
        'performance',
        'queueMicrotask',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'requestIdleCallback',
        'cancelIdleCallback',
        'setImmediate',
        'clearImmediate',
        'setInterval',
        'clearInterval',
        'setTimeout',
        'clearTimeout',
      ],
    });
  }

  it.each(databases.eachSupportedId())(
    'stores sessions, %p',
    async databaseId => {
      const { store } = await createStore(databaseId);
      const session = makeSession('abc');

      await expect(
        withCallback(cb => store.set('sid', session, cb)),
      ).resolves.toMatchObject({ err: null });
      await expect(
        withCallback(cb => store.get('sid', cb)),
      ).resolves.toMatchObject({ err: null, value: { state: 'abc' } });
      await expect(
        withCallback(cb => store.touch('sid', session, cb)),
      ).resolves.toMatchObject({ err: null });
      await expect(
        withCallback(cb => store.destroy('sid', cb)),
      ).resolves.toMatchObject({ err: null });
      await expect(
        withCallback(cb => store.get('sid', cb)),
      ).resolves.toMatchObject({ err: null, value: null });
    },
  );

  it.each(databases.eachSupportedId())(
    'replaces a stored session, %p',
    async databaseId => {
      const { store } = await createStore(databaseId);

      await withCallback(cb => store.set('sid', makeSession('first'), cb));
      await withCallback(cb => store.set('sid', makeSession('second'), cb));
      await withCallback(cb => store.set('other', makeSession('third'), cb));

      await expect(
        withCallback(cb => store.get('sid', cb)),
      ).resolves.toMatchObject({ value: { state: 'second' } });
      await expect(
        withCallback(cb => store.get('other', cb)),
      ).resolves.toMatchObject({ value: { state: 'third' } });
      await expect(
        withCallback<number>(cb => store.length(cb)),
      ).resolves.toMatchObject({ err: null, value: 2 });
    },
  );

  it.each(databases.eachSupportedId())(
    'lets sessions expire after their max age or else a day, %p',
    async databaseId => {
      const { store } = await createStore(databaseId);
      const start = Date.now();
      setNow(start);
      await withCallback(cb => store.set('hour', makeSession('hour'), cb));
      await withCallback(cb =>
        store.set('day', makeSession('day', { maxAge: undefined }), cb),
      );

      setNow(start + 2 * HOUR);
      await expect(
        withCallback(cb => store.get('hour', cb)),
      ).resolves.toMatchObject({ err: null, value: null });
      setNow(start + 23 * HOUR);
      await expect(
        withCallback(cb => store.get('day', cb)),
      ).resolves.toMatchObject({ err: null, value: { state: 'day' } });
      setNow(start + 25 * HOUR);
      await expect(
        withCallback(cb => store.get('day', cb)),
      ).resolves.toMatchObject({ err: null, value: null });
    },
  );

  it.each(databases.eachSupportedId())(
    'leaves out expired sessions, %p',
    async databaseId => {
      const { knex, store } = await createStore(databaseId);
      await insertLegacyRow(
        knex,
        'valid',
        { state: 'valid' },
        new Date(Date.now() + HOUR),
      );
      await insertLegacyRow(
        knex,
        'expired',
        { state: 'expired' },
        new Date(Date.now() - HOUR),
      );

      // A session that connect-session-knex stored is read back
      await expect(
        withCallback(cb => store.get('valid', cb)),
      ).resolves.toMatchObject({ value: { state: 'valid' } });
      await expect(
        withCallback(cb => store.get('expired', cb)),
      ).resolves.toMatchObject({ err: null, value: null });
      await expect(
        withCallback<SessionData[]>(cb => store.all(cb)),
      ).resolves.toMatchObject({ err: null, value: [{ state: 'valid' }] });
      // Like connect-session-knex, the length includes expired sessions
      await expect(
        withCallback<number>(cb => store.length(cb)),
      ).resolves.toMatchObject({ value: 2 });

      // Touching an expired session doesn't bring it back
      await withCallback(cb =>
        store.touch('expired', makeSession('expired'), cb),
      );
      await expect(
        withCallback(cb => store.get('expired', cb)),
      ).resolves.toMatchObject({ value: null });

      await store.removeExpired();
      await expect(knex('sessions').select('sid')).resolves.toEqual([
        { sid: 'valid' },
      ]);

      await expect(withCallback(cb => store.clear(cb))).resolves.toMatchObject({
        err: null,
      });
      await expect(
        withCallback<number>(cb => store.length(cb)),
      ).resolves.toMatchObject({ value: 0 });
    },
  );

  it.each(databases.eachSupportedId())(
    'moves the expiry time when a session is touched, %p',
    async databaseId => {
      const { store } = await createStore(databaseId);
      await withCallback(cb => store.set('sid', makeSession('abc'), cb));

      // A cookie that has expired since makes the session expire
      const expiredCookie = {
        cookie: { maxAge: HOUR, expires: new Date(Date.now() - HOUR) },
        state: 'abc',
      } as unknown as SessionData;
      await withCallback(cb => store.touch('sid', expiredCookie, cb));
      await expect(
        withCallback(cb => store.get('sid', cb)),
      ).resolves.toMatchObject({ value: null });

      // A session without an expiry time in its cookie is left as it is
      await withCallback(cb => store.set('other', makeSession('abc'), cb));
      await withCallback(cb =>
        store.touch(
          'other',
          { cookie: {}, state: 'abc' } as unknown as SessionData,
          cb,
        ),
      );
      await expect(
        withCallback(cb => store.get('other', cb)),
      ).resolves.toMatchObject({ value: { state: 'abc' } });
    },
  );

  it('removes expired sessions periodically until it is closed', async () => {
    const { knex, store } = await createStore('SQLITE_3', {
      cleanupIntervalMs: 20,
    });
    await insertLegacyRow(knex, 'old', {}, new Date(Date.now() - HOUR));

    for (let i = 0; i < 100; i++) {
      const [{ count }] = await knex('sessions').count('sid as count');
      if (Number(count) === 0) {
        break;
      }
      await new Promise(resolve => setTimeout(resolve, 20));
    }
    await expect(knex('sessions').count('sid as count')).resolves.toEqual([
      { count: 0 },
    ]);

    store.close();
    await insertLegacyRow(knex, 'older', {}, new Date(Date.now() - HOUR));
    await new Promise(resolve => setTimeout(resolve, 100));
    await expect(knex('sessions').count('sid as count')).resolves.toEqual([
      { count: 1 },
    ]);
  });

  it('reports database errors only through the callbacks', async () => {
    // Without migrations there is no sessions table, so every operation fails
    const knex = await databases.init('SQLITE_3');
    const logger = mockServices.logger.mock();
    const store = new KnexSessionStore({ knex, logger });
    stores.push(store);
    const session = makeSession('abc');

    for (const call of [
      (cb: any) => store.get('sid', cb),
      (cb: any) => store.set('sid', session, cb),
      (cb: any) => store.touch('sid', session, cb),
      (cb: any) => store.destroy('sid', cb),
      (cb: any) => store.length(cb),
      (cb: any) => store.clear(cb),
      (cb: any) => store.all(cb),
    ]) {
      const { err, returned } = await withCallback(call);
      expect(err).toEqual(new Error('Missing sessions table'));
      expect(returned).toBeUndefined();
    }

    expect(logger.error).toHaveBeenCalledWith(
      'Failed to initialize the session store',
      new Error('Missing sessions table'),
    );
  });

  it('calls a callback once and logs what it throws', async () => {
    const knex = await databases.init('SQLITE_3');
    await AuthDatabase.runMigrations(knex);
    const logger = mockServices.logger.mock();
    const store = new KnexSessionStore({ knex, logger, cleanupIntervalMs: 0 });
    stores.push(store);
    const failure = new Error('callback failed');
    const callback = jest.fn(() => {
      throw failure;
    });

    await expect(
      store.set('sid', makeSession('abc'), callback),
    ).resolves.toBeUndefined();
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith(null, undefined);
    await expect(store.get('sid', callback)).resolves.toMatchObject({
      state: 'abc',
    });
    expect(callback).toHaveBeenCalledTimes(2);
    expect(logger.error).toHaveBeenCalledTimes(2);
    expect(logger.error).toHaveBeenCalledWith(
      'Session store callback failed',
      failure,
    );

    // The same when the callback receives a database error
    await knex.schema.dropTable('sessions');
    await expect(store.get('sid', callback)).resolves.toBeUndefined();
    expect(callback).toHaveBeenCalledTimes(3);
    // Not expect.any(Error), since better-sqlite3 keeps the error class of the
    // first test file that loads it in each Jest worker
    expect(callback).toHaveBeenLastCalledWith(
      expect.objectContaining({
        message: expect.stringContaining('no such table: sessions'),
      }),
    );
    expect(logger.error).toHaveBeenCalledTimes(3);
  });
});
