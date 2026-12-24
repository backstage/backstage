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
import { AuthDatabase } from '../database/AuthDatabase';
import { KnexSessionStore } from './KnexSessionStore';

jest.setTimeout(60_000);

const session = {
  cookie: { maxAge: 60_000, expires: new Date(Date.now() + 60_000) },
  state: 'abc',
} as unknown as SessionData;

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

describe('KnexSessionStore', () => {
  const databases = TestDatabases.create();

  it.each(databases.eachSupportedId())(
    'stores sessions, %p',
    async databaseId => {
      const knex = await databases.init(databaseId);
      await AuthDatabase.runMigrations(knex);
      const store = new KnexSessionStore({
        knex,
        logger: mockServices.logger.mock(),
      });

      await expect(
        withCallback(cb => store.set('sid', session, cb)),
      ).resolves.toMatchObject({ err: undefined });
      await expect(
        withCallback(cb => store.get('sid', cb)),
      ).resolves.toMatchObject({ err: null, value: { state: 'abc' } });
      await expect(
        withCallback(cb => store.touch('sid', session, cb)),
      ).resolves.toMatchObject({ err: undefined });
      await expect(
        withCallback(cb => store.destroy('sid', cb)),
      ).resolves.toMatchObject({ err: undefined });
      await expect(
        withCallback(cb => store.get('sid', cb)),
      ).resolves.toMatchObject({ err: null, value: null });
    },
  );

  it('reports database errors only through the callbacks', async () => {
    // Without migrations there is no sessions table, so every operation fails
    const knex = await databases.init('SQLITE_3');
    const logger = mockServices.logger.mock();
    const store = new KnexSessionStore({ knex, logger });

    for (const call of [
      (cb: any) => store.get('sid', cb),
      (cb: any) => store.set('sid', session, cb),
      (cb: any) => store.touch('sid', session, cb),
      (cb: any) => store.destroy('sid', cb),
      (cb: any) => store.length(cb),
      (cb: any) => store.clear(cb),
      (cb: any) => store.all(cb),
    ]) {
      const { err } = await withCallback(call);
      expect(err).toEqual(new Error('Missing sessions table'));
    }

    expect(logger.error).toHaveBeenCalledWith(
      'Failed to initialize the session store',
      new Error('Missing sessions table'),
    );
  });
});
