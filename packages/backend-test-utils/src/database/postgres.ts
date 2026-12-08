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
  embeddedPostgresProcess,
  EmbeddedPostgresResponse,
} from '@internal/embedded-postgres';
import { ForwardedError } from '@backstage/errors';
import { randomBytes, randomUUID as uuid } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import getPort from 'get-port';
import knexFactory, { Knex } from 'knex';
import { parse as parsePgConnectionString } from 'pg-connection-string';
import { waitForReady } from '../util/waitForReady';
import { Engine, TEST_POOL_CONFIG, TestDatabaseProperties } from './types';
import { dropDatabases } from './dropDatabases';
import { findUnprivilegedUser } from './unprivilegedUser';

const postgresConnectionFlags = ['-c', 'max_connections=1000'];

async function waitForPostgresReady(
  connection: Knex.PgConnectionConfig,
): Promise<void> {
  const knex = knexFactory({
    client: 'pg',
    connection: { ...connection },
    pool: { min: 0, max: 1 },
  });
  try {
    await waitForReady(
      async () => {
        const result = await knex.select(knex.raw('version()'));
        return Array.isArray(result) && Boolean(result[0]?.version);
      },
      'the database',
      60_000,
    );
  } finally {
    await knex.destroy();
  }
}

export async function startPostgresContainer(image: string): Promise<{
  connection: Knex.PgConnectionConfig;
  stopContainer: () => Promise<void>;
}> {
  const user = 'postgres';
  const password = uuid();

  // Lazy-load to avoid side-effect of importing testcontainers
  const { GenericContainer } =
    require('testcontainers') as typeof import('testcontainers');

  // See note in mysql.ts about why we don't enable .withReuse() here.
  const container = await new GenericContainer(image)
    .withExposedPorts(5432)
    .withEnvironment({
      // Since postgres 18, the default directory changed - so we pin it here
      PGDATA: '/var/lib/postgresql/data',
      POSTGRES_PASSWORD: password,
    })
    .withTmpFs({ '/var/lib/postgresql/data': 'rw' })
    .withCommand(postgresConnectionFlags)
    .start();

  const host = container.getHost();
  const port = container.getMappedPort(5432);
  const connection = { host, port, user, password };
  const stopContainer = async () => {
    await container.stop({ timeout: 10_000 });
  };

  await waitForPostgresReady(connection);

  return { connection, stopContainer };
}

async function startEmbeddedPostgres(packagePath: string, name: string) {
  const host = '127.0.0.1';
  // Postgres refuses to run as root, so in that case the helper, and with it
  // the server, runs as an existing unprivileged user instead
  const runAs =
    process.getuid?.() === 0 ? await findUnprivilegedUser() : undefined;
  if (process.getuid?.() === 0 && !runAs) {
    throw new Error(
      `Failed to start embedded ${name}: Postgres cannot run as root, and no ` +
        `'postgres' or 'nobody' user exists to run it as instead. Run the tests ` +
        `as a non-root user, or configure a connection string for this database.`,
    );
  }
  const runAsDetails = runAs
    ? `. Since the tests run as root, the server runs as the '${runAs.name}' ` +
      `user, which must be able to read Node.js, this package and ` +
      `${packagePath}. Checkouts or Node.js installations below /root are ` +
      `usually not readable by other users.`
    : '';

  let firstCollision: string | undefined;
  for (;;) {
    const port = await getPort({ host });
    const connection = { host, port, user: 'postgres', password: uuid() };
    const child = spawn(
      process.execPath,
      [
        '--eval',
        `(${embeddedPostgresProcess.toString()})(${JSON.stringify(
          packagePath,
        )}, ${JSON.stringify(require.resolve('@seydx/win-job'))})`,
      ],
      {
        detached: true,
        windowsHide: true,
        stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
        ...(runAs && { uid: runAs.uid, gid: runAs.gid }),
      },
    );
    const exited = once(child, 'exit').then(([code, signal]) => {
      if (code !== 0) {
        throw new Error(
          `Embedded Postgres helper exited with ${signal ?? code}`,
        );
      }
    });
    const stop = async () => {
      if (child.connected) {
        child.disconnect();
      }
      await exited;
    };
    try {
      const ready = new Promise<EmbeddedPostgresResponse>(resolve => {
        const onMessage = (message: EmbeddedPostgresResponse) => {
          if (message.ready || message.error) {
            child.removeListener('message', onMessage);
            resolve(message);
          }
        };
        child.on('message', onMessage);
        child.once('exit', () => child.removeListener('message', onMessage));
      });
      child.send({
        user: connection.user,
        password: connection.password,
        port,
        flags: { postgres: ['-h', host, '-F', ...postgresConnectionFlags] },
      });
      const result = await Promise.race([
        ready,
        exited.then(() => {
          throw new Error(
            'Embedded Postgres helper exited before reporting readiness',
          );
        }),
      ]);
      if (result.error) {
        if (result.collision && !firstCollision) {
          await stop();
          firstCollision = result.error;
          continue;
        }
        const cause = new Error(result.error);
        cause.stack = result.stack ?? cause.stack;
        throw cause;
      }
      return { connection, stop };
    } catch (error) {
      await stop().catch(() => {});
      const retryDetails = firstCollision
        ? ` after retrying a port collision (${firstCollision})`
        : '';
      throw new ForwardedError(
        `Failed to start embedded ${name} on ${process.platform}/${process.arch}${retryDetails}${runAsDetails}`,
        error,
      );
    }
  }
}

export class PostgresEngine implements Engine {
  static async create(
    properties: TestDatabaseProperties,
  ): Promise<PostgresEngine> {
    const { connectionStringEnvironmentVariableName, dockerImageName } =
      properties;

    if (connectionStringEnvironmentVariableName) {
      const connectionString =
        process.env[connectionStringEnvironmentVariableName];
      if (connectionString) {
        const connection = parsePgConnectionString(connectionString);
        return new PostgresEngine(
          properties,
          connection as Knex.PgConnectionConfig,
        );
      }
    }

    if (properties.embeddedPackagePath) {
      const { connection, stop } = await startEmbeddedPostgres(
        properties.embeddedPackagePath,
        properties.name,
      );
      return new PostgresEngine(properties, connection, stop);
    }

    if (dockerImageName) {
      const { connection, stopContainer } = await startPostgresContainer(
        dockerImageName,
      );
      return new PostgresEngine(properties, connection, stopContainer);
    }

    throw new Error(`Test database for ${properties.name} not configured`);
  }

  readonly #properties: TestDatabaseProperties;
  readonly #connection: Knex.PgConnectionConfig;
  readonly #knexInstances: Knex[];
  readonly #databaseNames: string[];
  readonly #stopServer?: () => Promise<void>;

  constructor(
    properties: TestDatabaseProperties,
    connection: Knex.PgConnectionConfig,
    stopServer?: () => Promise<void>,
  ) {
    this.#properties = properties;
    this.#connection = connection;
    this.#knexInstances = [];
    this.#databaseNames = [];
    this.#stopServer = stopServer;
  }

  async createDatabaseInstance(): Promise<Knex> {
    const adminConnection = this.#connectAdmin();
    try {
      const databaseName = `db${randomBytes(16).toString('hex')}`;

      await adminConnection.raw('CREATE DATABASE ??', [databaseName]);
      this.#databaseNames.push(databaseName);

      const knexInstance = knexFactory({
        client: this.#properties.driver,
        connection: {
          ...this.#connection,
          database: databaseName,
        },
        ...TEST_POOL_CONFIG,
      });
      this.#knexInstances.push(knexInstance);

      return knexInstance;
    } finally {
      await adminConnection.destroy();
    }
  }

  async shutdown(): Promise<void> {
    for (const instance of this.#knexInstances) {
      try {
        await instance.destroy();
      } catch {
        // Best-effort — the connection may already be dead
      }
    }

    let adminConnection: Knex | undefined;
    try {
      adminConnection = this.#connectAdmin();
      await dropDatabases(adminConnection, this.#databaseNames);
    } catch {
      // Best-effort — the container may already be stopped
    } finally {
      await adminConnection?.destroy().catch(() => {});
    }

    try {
      await this.#stopServer?.();
    } catch {
      // Best-effort
    }
  }

  #connectAdmin(): Knex {
    return knexFactory({
      client: this.#properties.driver,
      connection: {
        ...this.#connection,
        database: 'postgres',
      },
      pool: {
        acquireTimeoutMillis: 10000,
      },
    });
  }
}
