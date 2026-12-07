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

import { fork, spawn } from 'node:child_process';
import { EventEmitter, once } from 'node:events';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import getPort from 'get-port';
import { createMockDirectory } from '../filesystem';
import knexFactory, { Knex } from 'knex';
import { isDockerDisabledForTests } from '../util/isDockerDisabledForTests';
import { waitForReady } from '../util/waitForReady';
import { startPostgresContainer, PostgresEngine } from './postgres';
import { Engine, TestDatabaseId, allDatabases } from './types';
import { findUnprivilegedUser } from './unprivilegedUser';

jest.mock('node:child_process', () => {
  const actual = jest.requireActual('node:child_process');
  return { ...actual, spawn: jest.fn(actual.spawn) };
});
jest.mock('./unprivilegedUser', () => ({
  findUnprivilegedUser: jest.fn(),
}));

const itIfDocker = isDockerDisabledForTests() ? it.skip : it;
const ourDatabaseIds = Object.entries(allDatabases)
  .filter(([, properties]) => properties.driver === 'pg')
  .map(([id]) => id as TestDatabaseId);

jest.setTimeout(120_000);

const describeNonRoot = process.getuid?.() === 0 ? describe.skip : describe;
describeNonRoot('embedded Postgres helper', () => {
  const temp = createMockDirectory();
  const helper = require.resolve(
    '@backstage/backend-test-utils/embedded-postgres-helper',
  );

  it.each(['initializing', 'before spawn', 'starting', 'ready', 'exited'])(
    'cleans up on IPC disconnect while %s',
    async phase => {
      temp.setContent({
        'before spawn.mjs': `
          import { once } from 'node:events';
          import { spawn } from 'node:child_process';
          import { writeFileSync } from 'node:fs';
          export default class {
            async initialise() {}
            async start() {
              const disconnected = once(process, 'disconnect');
              process.send({ 'before spawn': true });
              await disconnected;
              // Resume after the helper observes disconnect, before async rm completes.
              await Promise.resolve();
              this.process = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 5000)'], { stdio: 'ignore' });
              writeFileSync(${JSON.stringify(
                temp.resolve('spawned'),
              )}, String(this.process.pid));
              await new Promise(() => {});
            }
          }
        `,
        'starting.mjs': `
          import { writeFile } from 'node:fs/promises';
          import EmbeddedPostgres from ${JSON.stringify(
            pathToFileURL(require.resolve('embedded-postgres')).href,
          )};
          export default class extends EmbeddedPostgres {
            async start() {
              await super.start();
              process.send({ starting: true });
              // Bound the regression case so it cannot leave a server running.
              await new Promise(resolve => setTimeout(resolve, 10_000));
              await super.stop();
              throw new Error('Helper did not stop Postgres on disconnect');
            }
            async stop() {
              await super.stop();
              await writeFile(${JSON.stringify(temp.resolve('stopped'))}, '');
            }
          }
        `,
        'initializing.mjs': `
        import { once } from 'node:events';
        export default class {
          async initialise() {
            const disconnected = once(process, 'disconnect');
            process.send({ initializing: true });
            await disconnected;
          }
          async start() { throw new Error('Worker already disconnected'); }
        }
      `,
      });
      const port = await getPort({ host: '127.0.0.1' });
      const child = fork(helper, [], {
        execArgv: [],
        env: {
          ...process.env,
          TMPDIR: temp.path,
          TEMP: temp.path,
          TMP: temp.path,
        },
      });
      const exited = once(child, 'exit');
      try {
        const message = once(child, 'message');
        child.send({
          packagePath:
            phase === 'ready' || phase === 'exited'
              ? require.resolve('embedded-postgres')
              : temp.resolve(`${phase}.mjs`),
          connection: {
            host: '127.0.0.1',
            port,
            user: 'postgres',
            password: 'test',
          },
          postgresConnectionFlags: [],
        });
        const [result] = await Promise.race([message, exited]);
        expect(result).toEqual({
          [phase === 'exited' ? 'ready' : phase]: true,
        });
        const dir = (await readdir(temp.path)).find(entry =>
          entry.startsWith('backstage-test-pg-'),
        );
        expect(dir).toBeDefined();
        if (phase === 'exited') {
          const pidFile = await readFile(
            join(temp.path, dir!, 'postmaster.pid'),
            'utf8',
          );
          const pid = Number(pidFile.split('\n')[0]);
          process.kill(pid, 'SIGKILL');
          await waitForReady(async () => {
            try {
              process.kill(pid, 0);
              return false;
            } catch (error) {
              return (error as NodeJS.ErrnoException).code === 'ESRCH';
            }
          }, 'Postgres process exit');
        }
      } finally {
        if (child.connected) child.disconnect();
        await exited;
      }
      expect(child.exitCode).toBe(0);
      expect((await readdir(temp.path)).sort()).toEqual([
        'before spawn.mjs',
        'initializing.mjs',
        'starting.mjs',
        ...(phase === 'starting' ? ['stopped'] : []),
      ]);
    },
  );
});

describe('embedded Postgres as root', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('starts the helper as an unprivileged user, and refuses without one', async () => {
    jest.replaceProperty(globalThis, 'process', {
      ...process,
      getuid: () => 0,
    });
    // A helper that fails right away, so that no server is started
    jest.mocked(spawn).mockImplementationOnce(() => {
      const child = Object.assign(new EventEmitter(), {
        connected: true,
        send() {
          setImmediate(() => child.emit('message', { error: 'stopped' }));
        },
        disconnect() {
          child.connected = false;
          setImmediate(() => child.emit('exit', 0, null));
        },
      });
      return child as any;
    });
    const properties = {
      name: 'Postgres 18.x',
      driver: 'pg',
      embeddedPackagePath: '/embedded-postgres/index.js',
    };

    jest
      .mocked(findUnprivilegedUser)
      .mockResolvedValue({ name: 'nobody', uid: 65534, gid: 65534 });
    await expect(PostgresEngine.create(properties)).rejects.toThrow(
      "Since the tests run as root, the server runs as the 'nobody' user",
    );
    expect(spawn).toHaveBeenCalledTimes(1);
    expect(jest.mocked(spawn).mock.calls[0][2]).toMatchObject({
      uid: 65534,
      gid: 65534,
    });

    jest.mocked(spawn).mockClear();
    jest.mocked(findUnprivilegedUser).mockResolvedValue(undefined);
    await expect(PostgresEngine.create(properties)).rejects.toThrow(
      "Postgres cannot run as root, and no 'postgres' or 'nobody' user exists",
    );
    expect(spawn).not.toHaveBeenCalled();
  });
});

describe('startPostgresContainer', () => {
  itIfDocker(
    'successfully launches the container and can stop it without problems',
    async () => {
      const { connection, stopContainer } = await startPostgresContainer(
        'postgres:13',
      );
      const db = knexFactory({ client: 'pg', connection });
      try {
        const result = await db.select(db.raw('version()'));
        // eslint-disable-next-line jest/no-standalone-expect
        expect(result[0]?.version).toContain('PostgreSQL');
      } finally {
        await db.destroy();
        await stopContainer();
      }
    },
  );
});

describe('PostgresEngine', () => {
  const OLD_ENV = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...OLD_ENV };
  });

  afterAll(() => {
    process.env = OLD_ENV;
  });

  itIfDocker.each(ourDatabaseIds)(
    'uses given connection string, %p',
    async testDatabaseId => {
      const properties = allDatabases[testDatabaseId];
      const { connection } = await startPostgresContainer(
        properties.dockerImageName!,
      );

      const outerKnex = knexFactory({ client: properties.driver, connection });
      const databases = await outerKnex
        .from('pg_database')
        .then(rows => rows.length); // account for postgres, template0 etc

      let knex: Knex | undefined;
      let engine: Engine | undefined;
      try {
        process.env[
          properties.connectionStringEnvironmentVariableName!
        ] = `postgres://${connection.user}:${connection.password}@${connection.host}:${connection.port}`;
        engine = await PostgresEngine.create(properties);
        knex = await engine.createDatabaseInstance();

        // eslint-disable-next-line jest/no-standalone-expect
        await expect(outerKnex.from('pg_database')).resolves.toHaveLength(
          databases + 1,
        );
      } finally {
        await outerKnex.destroy();
        await knex?.destroy();
        await engine?.shutdown();
      }
    },
  );

  itIfDocker.each(ourDatabaseIds)(
    'creates docker containers, %p',
    async testDatabaseId => {
      const properties = allDatabases[testDatabaseId];
      delete process.env[properties.connectionStringEnvironmentVariableName!];
      const engine = await PostgresEngine.create(properties);

      try {
        const knex = await engine.createDatabaseInstance();
        // eslint-disable-next-line jest/no-standalone-expect
        await expect(knex.select(knex.raw('version()'))).resolves.toEqual([
          { version: expect.stringContaining('PostgreSQL') },
        ]);
      } finally {
        await engine.shutdown();
      }
    },
  );
});
