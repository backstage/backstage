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

import { randomBytes } from 'node:crypto';
import knexFactory, { Knex } from 'knex';
import { randomUUID as uuid } from 'node:crypto';
import yn from 'yn';
import { waitForReady } from '../util/waitForReady';
import { Engine, TEST_POOL_CONFIG, TestDatabaseProperties } from './types';
import { DROP_DATABASE_CONCURRENCY, dropDatabases } from './dropDatabases';

async function waitForMysqlReady(
  connection: Knex.MySqlConnectionConfig,
): Promise<void> {
  const knex = knexFactory({
    client: 'mysql2',
    connection: {
      ...connection,
      connectTimeout: 5_000,
    },
    pool: { min: 0, max: 1 },
  });
  try {
    await waitForReady(
      async () => {
        const result = await knex.select(knex.raw('version() AS version'));
        return Array.isArray(result) && Boolean(result[0]?.version);
      },
      'the database',
      60_000,
    );
  } finally {
    await knex.destroy();
  }
}

export async function startMysqlContainer(image: string): Promise<{
  connection: Knex.MySqlConnectionConfig;
  stopContainer: () => Promise<void>;
}> {
  const user = 'root';
  const password = uuid();

  // Lazy-load to avoid side-effect of importing testcontainers
  const { GenericContainer } =
    require('testcontainers') as typeof import('testcontainers');

  // Note: testcontainers supports .withReuse() to share a single container
  // across parallel Jest workers, which would reduce memory from ~640 MB per
  // worker to one shared instance. We intentionally don't enable it because
  // reused containers bypass ryuk cleanup and linger indefinitely until
  // manually stopped. See https://github.com/backstage/backstage/pull/34653
  // for the exploration and tradeoffs.
  const container = await new GenericContainer(image)
    .withExposedPorts(3306)
    .withEnvironment({ MYSQL_ROOT_PASSWORD: password })
    .withTmpFs({ '/var/lib/mysql': 'rw' })
    .withCommand([
      '--skip-log-bin',
      '--max-connections=1000',
      '--mysql-native-password=ON',
    ])
    .start();

  const host = container.getHost();
  const port = container.getMappedPort(3306);
  // Test databases run without TLS, so the client needs to be allowed to fetch
  // the server public key for caching_sha2_password authentication
  const connection = {
    host,
    port,
    user,
    password,
    allowPublicKeyRetrieval: true,
  };
  const stopContainer = async () => {
    await container.stop({ timeout: 10_000 });
  };

  await waitForMysqlReady(connection);

  return { connection, stopContainer };
}

export function parseMysqlConnectionString(
  connectionString: string,
): Knex.MySqlConnectionConfig {
  try {
    const {
      protocol,
      username,
      password,
      port,
      hostname,
      pathname,
      searchParams,
    } = new URL(connectionString);

    if (protocol !== 'mysql:') {
      throw new Error(`Unknown protocol ${protocol}`);
    } else if (!username || !password) {
      throw new Error(`Missing username/password`);
    } else if (!pathname.match(/^\/[^/]+$/)) {
      throw new Error(`Expected single path segment`);
    }

    // allowPublicKeyRetrieval is a mysql2 option that the knex types don't know about
    const result: Knex.MySqlConnectionConfig & {
      allowPublicKeyRetrieval?: boolean;
    } = {
      user: username,
      password,
      host: hostname,
      port: Number(port || 3306),
      database: decodeURIComponent(pathname.substring(1)),
      // See the comment in startMysqlContainer
      allowPublicKeyRetrieval: true,
    };

    const ssl = searchParams.get('ssl');
    if (ssl) {
      result.ssl = ssl;
    }

    const debug = searchParams.get('debug');
    if (debug) {
      result.debug = yn(debug);
    }

    return result;
  } catch (e) {
    throw new Error(`Error while parsing MySQL connection string, ${e}`, e);
  }
}

export class MysqlEngine implements Engine {
  static async create(
    properties: TestDatabaseProperties,
  ): Promise<MysqlEngine> {
    const { connectionStringEnvironmentVariableName, dockerImageName } =
      properties;

    if (connectionStringEnvironmentVariableName) {
      const connectionString =
        process.env[connectionStringEnvironmentVariableName];
      if (connectionString) {
        const connection = parseMysqlConnectionString(connectionString);
        return new MysqlEngine(
          properties,
          connection as Knex.MySqlConnectionConfig,
        );
      }
    }

    if (dockerImageName) {
      const { connection, stopContainer } = await startMysqlContainer(
        dockerImageName,
      );
      return new MysqlEngine(properties, connection, stopContainer);
    }

    throw new Error(`Test databasee for ${properties.name} not configured`);
  }

  readonly #properties: TestDatabaseProperties;
  readonly #connection: Knex.MySqlConnectionConfig;
  readonly #knexInstances: Knex[];
  readonly #databaseNames: string[];
  readonly #stopContainer?: () => Promise<void>;

  constructor(
    properties: TestDatabaseProperties,
    connection: Knex.MySqlConnectionConfig,
    stopContainer?: () => Promise<void>,
  ) {
    this.#properties = properties;
    this.#connection = connection;
    this.#knexInstances = [];
    this.#databaseNames = [];
    this.#stopContainer = stopContainer;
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
          connectTimeout: 10_000,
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
      adminConnection = this.#connectAdmin(DROP_DATABASE_CONCURRENCY);
      await dropDatabases(adminConnection, this.#databaseNames);
    } catch {
      // Best-effort — the container may already be stopped
    } finally {
      await adminConnection?.destroy().catch(() => {});
    }

    try {
      await this.#stopContainer?.();
    } catch {
      // Best-effort
    }
  }

  #connectAdmin(maxPoolSize = 1): Knex {
    const connection = {
      ...this.#connection,
      database: null as unknown as string,
      connectTimeout: 10_000,
    };
    return knexFactory({
      client: this.#properties.driver,
      connection,
      pool: {
        min: 0,
        max: maxPoolSize,
        acquireTimeoutMillis: 30_000,
        createTimeoutMillis: 30_000,
        createRetryIntervalMillis: 1_000,
        destroyTimeoutMillis: 5_000,
      },
    });
  }
}
