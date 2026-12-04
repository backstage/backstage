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

import { SourceTextModule } from 'node:vm';
import { TestDatabases } from './TestDatabases';
import { allDatabases, Engine } from './types';

jest.setTimeout(120_000);

const dbs = TestDatabases.create();

describe.each(dbs.eachSupportedId())('TestDatabases, %p', databaseId => {
  it('creates distinct databases', async () => {
    const [db1, db2] = await Promise.all([
      dbs.init(databaseId),
      dbs.init(databaseId),
    ]);
    await db1.schema.createTable('a', table => table.string('x').primary());
    await db2.schema.createTable('a', table => table.string('y').primary());
    await expect(db1.select({ a: db1.raw('1') })).resolves.toEqual([{ a: 1 }]);
  });
});

describe('embedded Postgres selection', () => {
  if (process.getuid?.() === 0) {
    return;
  }

  if (typeof SourceTextModule !== 'function') {
    it('requires VM modules for explicitly selected embedded databases', () => {
      expect(dbs.supports('SQLITE_3')).toBe(true);
      expect(dbs.supports('POSTGRES_EMBEDDED')).toBe(false);
      expect(() =>
        TestDatabases.create({ ids: ['POSTGRES_EMBEDDED'] }),
      ).toThrow('NODE_OPTIONS=--experimental-vm-modules');
      TestDatabases.setDefaults({ ids: ['POSTGRES_EMBEDDED_16'] });
      try {
        expect(() => TestDatabases.create()).toThrow(
          'Enable VM modules to use POSTGRES_EMBEDDED_16',
        );
      } finally {
        TestDatabases.setDefaults({});
      }
    });
    return;
  }

  TestDatabases.setDefaults({ ids: ['POSTGRES_EMBEDDED_16'] });
  const versioned = TestDatabases.create({ disableDocker: true });
  const explicit = TestDatabases.create({ ids: ['SQLITE_3'] });
  TestDatabases.setDefaults({});

  it('only replaces the implicit SQLite-only selection', () => {
    jest.spyOn(globalThis, 'afterAll').mockImplementation(() => {});
    jest.replaceProperty(process, 'env', { NODE_ENV: 'test' });
    try {
      expect(TestDatabases.create().eachSupportedId()).toEqual([
        ['POSTGRES_EMBEDDED'],
      ]);

      process.env.CI = '1';
      expect(TestDatabases.create().eachSupportedId()).toEqual(
        Object.keys(allDatabases).map(id => [id]),
      );

      delete process.env.CI;
      process.env.BACKSTAGE_TEST_DATABASE_POSTGRES14_CONNECTION_STRING =
        'postgres://localhost/test';
      expect(TestDatabases.create().eachSupportedId()).toEqual([
        ['POSTGRES_14'],
        ['SQLITE_3'],
      ]);
    } finally {
      jest.restoreAllMocks();
    }
  });

  it('honors configured IDs and version aliases', async () => {
    expect(versioned.eachSupportedId()).toEqual([['POSTGRES_EMBEDDED_16']]);
    expect(explicit.eachSupportedId()).toEqual([['SQLITE_3']]);
    const db = await versioned.init('POSTGRES_EMBEDDED_16');
    const result = await db.raw('SHOW server_version_num');
    expect(result.rows[0].server_version_num).toMatch(/^16\d{4}$/);
    expect(() =>
      TestDatabases.create({ ids: ['POSTGRES_EMBEDDED_99'] }),
    ).toThrow('embedded-postgres-99');
  });
});

describe('database selection as root', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('keeps the existing defaults and rejects explicit embedded IDs', () => {
    jest.replaceProperty(globalThis, 'process', {
      ...process,
      getuid: () => 0,
    });
    // Only check selection, without registering a suite cleanup hook.
    jest.spyOn(globalThis, 'afterAll').mockImplementation(() => {});

    const databases = TestDatabases.create({ disableDocker: false });
    expect(databases.eachSupportedId()).toEqual(
      Object.keys(allDatabases).map(id => [id]),
    );
    expect(() => TestDatabases.create({ ids: ['POSTGRES_EMBEDDED'] })).toThrow(
      'Run tests as a non-root user',
    );
    expect(() =>
      TestDatabases.create({ ids: ['POSTGRES_EMBEDDED_99'] }),
    ).toThrow('Run tests as a non-root user');
  });
});

describe('shutdown', () => {
  it('shuts down independent database engines concurrently', async () => {
    const databases = TestDatabases.create({ ids: [] });
    const internal = databases as unknown as {
      engineByTestDatabaseId: Map<string, Promise<Engine>>;
      shutdown(): Promise<void>;
    };
    const started: string[] = [];
    const resolvers: Array<() => void> = [];
    let blockShutdown = true;

    const createEngine = (name: string): Engine => ({
      createDatabaseInstance: jest.fn(),
      shutdown: async () => {
        started.push(name);
        if (blockShutdown) {
          await new Promise<void>(resolve => resolvers.push(resolve));
        }
      },
    });

    for (const name of ['first', 'second']) {
      internal.engineByTestDatabaseId.set(
        name,
        Promise.resolve(createEngine(name)),
      );
    }

    const shutdown = internal.shutdown();
    await Promise.resolve();

    try {
      expect(started).toEqual(['first', 'second']);
    } finally {
      blockShutdown = false;
      for (const resolve of resolvers) {
        resolve();
      }
      await shutdown;
    }
  });
});
