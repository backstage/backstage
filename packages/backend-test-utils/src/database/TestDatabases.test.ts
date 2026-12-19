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

import { once } from 'node:events';
import { createServer, AddressInfo } from 'node:net';
import getPort from 'get-port';
import { createMockDirectory } from '../filesystem';
import { TestDatabases } from './TestDatabases';
import { PostgresEngine } from './postgres';
import { allDatabases, Engine } from './types';

jest.mock('get-port', () =>
  jest.fn(jest.requireActual<typeof getPort>('get-port')),
);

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

describe('PostgreSQL selection', () => {
  const fixture = createMockDirectory();
  it('reports an incomplete embedded installation even when Docker is available', async () => {
    jest.mocked(getPort).mockClear();
    fixture.setContent({
      'node_modules/embedded-postgres/package.json': JSON.stringify({
        name: 'embedded-postgres',
        version: '18.0.0',
        main: 'index.mjs',
      }),
      'node_modules/embedded-postgres/index.mjs':
        "import '@embedded-postgres/missing-native-package';",
    });
    const { testPath } = expect.getState();
    jest.spyOn(globalThis, 'afterAll').mockImplementation(() => {});
    jest.replaceProperty(process, 'env', { NODE_ENV: 'test' });
    expect.setState({ testPath: fixture.resolve('example.test.js') });
    try {
      const databases = TestDatabases.create({ disableDocker: false });
      await expect(databases.init('POSTGRES_18')).rejects.toMatchObject({
        message: expect.stringContaining(
          `Failed to start embedded Postgres 18.x on ${process.platform}/${process.arch}`,
        ),
        cause: expect.objectContaining({
          message: expect.stringContaining(
            '@embedded-postgres/missing-native-package',
          ),
        }),
      });
      expect(getPort).toHaveBeenCalledTimes(1);
    } finally {
      expect.setState({ testPath });
    }
  });

  it('warns when an installed embedded-postgres has another major version', () => {
    // Both packages point at the wrong major, under a directory that no other
    // test loads, since package manifests are cached by require. The fixture
    // must stay outside the checkout, where the real embedded-postgres would
    // otherwise be found. The entry files must exist, because the call without
    // requested IDs also tries POSTGRES_17, which matches and gets resolved.
    const wrongMajor = JSON.stringify({
      name: 'embedded-postgres',
      version: '17.0.0',
      main: 'index.mjs',
    });
    fixture.setContent({
      'mismatch/node_modules/embedded-postgres/package.json': wrongMajor,
      'mismatch/node_modules/embedded-postgres/index.mjs': '',
      'mismatch/node_modules/embedded-postgres-18/package.json': wrongMajor,
      'mismatch/node_modules/embedded-postgres-18/index.mjs': '',
    });
    const { testPath } = expect.getState();
    jest.spyOn(globalThis, 'afterAll').mockImplementation(() => {});
    jest.replaceProperty(process, 'env', { NODE_ENV: 'test' });
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    expect.setState({ testPath: fixture.resolve('mismatch/example.test.js') });
    try {
      const skipped = TestDatabases.create({
        ids: ['POSTGRES_18'],
        disableDocker: true,
      });
      expect(skipped.eachSupportedId()).toEqual([]);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining(
          'Skipping POSTGRES_18, because the installed embedded-postgres (17.0.0) does not match PostgreSQL 18',
        ),
      );

      // Without explicitly requested IDs, every known ID is tried, so
      // mismatches are expected and not reported
      warn.mockClear();
      TestDatabases.create({ disableDocker: true });
      expect(warn).not.toHaveBeenCalled();

      // With Docker available, the ID is kept and nothing is reported
      const docker = TestDatabases.create({
        ids: ['POSTGRES_18'],
        disableDocker: false,
      });
      expect(docker.eachSupportedId()).toEqual([['POSTGRES_18']]);
      expect(warn).not.toHaveBeenCalled();
    } finally {
      expect.setState({ testPath });
      warn.mockRestore();
    }
  });

  if (!process.env.BACKSTAGE_TEST_DATABASE_POSTGRES18_CONNECTION_STRING) {
    const collision = TestDatabases.create({
      ids: ['POSTGRES_18'],
      disableDocker: true,
    });
    it('retries once on a busy port and connects to the new server', async () => {
      const listener = createServer();
      listener.listen(0, '127.0.0.1');
      await once(listener, 'listening');
      try {
        const busyPort = (listener.address() as AddressInfo).port;
        jest
          .mocked(getPort)
          .mockClear()
          .mockResolvedValueOnce(busyPort)
          .mockResolvedValueOnce(busyPort);
        await expect(collision.init('POSTGRES_18')).rejects.toThrow(
          'after retrying a port collision',
        );
        expect(getPort).toHaveBeenCalledTimes(2);

        jest.mocked(getPort).mockClear().mockResolvedValueOnce(busyPort);
        const db = await collision.init('POSTGRES_18');
        const result = await db.raw('SELECT inet_server_port() AS port');
        expect(result.rows[0].port).not.toBe(busyPort);
        expect(getPort).toHaveBeenCalledTimes(2);
      } finally {
        listener.close();
      }
    });
  }
  const ids = ['POSTGRES_18', 'POSTGRES_16'] as const;
  const embedded = TestDatabases.create({
    ids: [...ids],
    disableDocker: true,
  });
  for (const id of ids) {
    // A caller-supplied server controls its own connection limit.
    if (
      process.env[allDatabases[id].connectionStringEnvironmentVariableName!]
    ) {
      continue;
    }
    it(`starts embedded ${id} with the test connection limit`, async () => {
      const db = await embedded.init(id);
      const result = await db.raw('SHOW server_version_num');
      expect(
        Math.floor(Number(result.rows[0].server_version_num) / 10000),
      ).toBe(Number(id.slice('POSTGRES_'.length)));
      const connections = await db.raw('SHOW max_connections');
      expect(connections.rows[0].max_connections).toBe('1000');
    });
  }

  afterEach(() => {
    TestDatabases.setDefaults({});
    jest.restoreAllMocks();
  });

  it('selects the connection string, matching embedded major, or Docker for each ID', async () => {
    jest.spyOn(globalThis, 'afterAll').mockImplementation(() => {});
    jest.replaceProperty(process, 'env', { NODE_ENV: 'test' });
    const create = jest
      .spyOn(PostgresEngine, 'create')
      .mockRejectedValue(new Error('selected'));
    const local = TestDatabases.create({ disableDocker: true });
    expect(local.eachSupportedId()).toEqual([
      ['POSTGRES_18'],
      ['POSTGRES_16'],
      ['SQLITE_3'],
    ]);
    process.env.BACKSTAGE_TEST_DATABASE_POSTGRES18_CONNECTION_STRING =
      'postgres://localhost/test';
    process.env.CI = '1';
    const ci = TestDatabases.create();
    expect(ci.eachSupportedId()).toEqual(
      Object.keys(allDatabases).map(id => [id]),
    );
    await expect(ci.init('POSTGRES_18')).rejects.toThrow('selected');
    expect(create.mock.lastCall?.[0]).toBe(allDatabases.POSTGRES_18);
    await expect(ci.init('POSTGRES_16')).rejects.toThrow('selected');
    expect(create.mock.lastCall?.[0].embeddedPackagePath).toBe(
      require.resolve('embedded-postgres-16'),
    );
    await expect(ci.init('POSTGRES_14')).rejects.toThrow('selected');
    expect(create.mock.lastCall?.[0]).toBe(allDatabases.POSTGRES_14);

    delete process.env.BACKSTAGE_TEST_DATABASE_POSTGRES18_CONNECTION_STRING;
    jest.replaceProperty(globalThis, 'process', {
      ...process,
      getuid: () => 0,
    });
    TestDatabases.setDefaults({ ids: ['POSTGRES_18'] });
    // Running as root, the embedded package is still selected, and is
    // started as an unprivileged user
    const root = TestDatabases.create({ disableDocker: true });
    expect(root.eachSupportedId()).toEqual([['POSTGRES_18']]);
    await expect(root.init('POSTGRES_18')).rejects.toThrow('selected');
    expect(create.mock.lastCall?.[0].embeddedPackagePath).toBe(
      require.resolve('embedded-postgres'),
    );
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

describe('POSTGRES pseudo-ID', () => {
  afterEach(() => {
    TestDatabases.setDefaults({});
    jest.restoreAllMocks();
  });

  it('expands to the newest and oldest supported PostgreSQL versions', () => {
    jest.spyOn(globalThis, 'afterAll').mockImplementation(() => {});
    jest.replaceProperty(process, 'env', { NODE_ENV: 'test' });

    // Expanded in place, keeping the order and dropping duplicates
    expect(
      TestDatabases.create({
        ids: ['POSTGRES', 'MYSQL_8', 'POSTGRES_14'],
        disableDocker: false,
      }).eachSupportedId(),
    ).toEqual([['POSTGRES_18'], ['POSTGRES_14'], ['MYSQL_8']]);

    // Also accepted as a default
    TestDatabases.setDefaults({ ids: ['POSTGRES'] });
    expect(
      TestDatabases.create({ disableDocker: false }).eachSupportedId(),
    ).toEqual([['POSTGRES_18'], ['POSTGRES_14']]);
  });
});
