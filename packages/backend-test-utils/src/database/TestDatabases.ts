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

import { createRequire, findPackageJSON } from 'node:module';
import { Knex } from 'knex';
import { isDockerDisabledForTests } from '../util/isDockerDisabledForTests';
import { MysqlEngine } from './mysql';
import { PostgresEngine } from './postgres';
import { SqliteEngine } from './sqlite';
import {
  Engine,
  TestDatabaseId,
  TestDatabaseProperties,
  allDatabases,
  supportedPostgresIds,
} from './types';

/**
 * Expands the `POSTGRES` pseudo-ID to the concrete IDs it stands for, keeping
 * the order and dropping duplicates.
 */
function expandIds(ids: Array<TestDatabaseId | 'POSTGRES'>): TestDatabaseId[] {
  const expanded = ids.flatMap(id =>
    id === 'POSTGRES' ? supportedPostgresIds : [id],
  );
  return [...new Set(expanded)];
}

/**
 * Finds an installed embedded-postgres package for the given major version.
 * Also returns the versions of any installed packages that were skipped
 * because their major version did not match, so that a dropped ID can be
 * explained.
 */
function resolveEmbeddedPostgres(
  major: string,
  testPath: string,
): { path?: string; mismatchedVersions: string[] } {
  const testRequire = createRequire(testPath);
  const mismatchedVersions = new Set<string>();
  for (const name of [`embedded-postgres-${major}`, 'embedded-postgres']) {
    let manifest: string | undefined;
    try {
      manifest = findPackageJSON(name, testPath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ERR_MODULE_NOT_FOUND') {
        continue;
      }
      throw error;
    }
    if (manifest) {
      const pkg = testRequire(manifest);
      if (pkg.name !== 'embedded-postgres') {
        continue;
      }
      if (pkg.version.startsWith(`${major}.`)) {
        return {
          path: testRequire.resolve(name),
          mismatchedVersions: [...mismatchedVersions],
        };
      }
      mismatchedVersions.add(pkg.version);
    }
  }
  return { mismatchedVersions: [...mismatchedVersions] };
}

/**
 * Encapsulates the creation of ephemeral test database instances for use
 * inside unit or integration tests.
 *
 * @public
 */
export class TestDatabases {
  private readonly engineFactoryByDriver: Record<
    string,
    (properties: TestDatabaseProperties) => Promise<Engine>
  > = {
    pg: PostgresEngine.create,
    mysql: MysqlEngine.create,
    mysql2: MysqlEngine.create,
    'better-sqlite3': SqliteEngine.create,
    sqlite3: SqliteEngine.create,
  };
  private readonly engineByTestDatabaseId: Map<string, Promise<Engine>>;
  private readonly databases: Map<TestDatabaseId, TestDatabaseProperties>;
  private static defaultIds?: Array<TestDatabaseId | 'POSTGRES'>;

  /**
   * Creates an empty `TestDatabases` instance, and sets up Jest to clean up
   * all of its acquired resources after all tests finish, with a timeout of
   * 60 seconds for cleanup.
   *
   * You typically want to create just a single instance like this at the top
   * of your test file or `describe` block, and then call `init` many times on
   * that instance inside the individual tests. Spinning up a "physical"
   * database instance takes a considerable amount of time, slowing down tests.
   * But initializing a new logical database inside that instance using `init`
   * is very fast.
   *
   * PostgreSQL IDs use a configured connection string, a matching installed
   * embedded PostgreSQL version, or a Docker container, in that order.
   *
   * The `POSTGRES` pseudo-ID stands for the newest and the oldest PostgreSQL
   * versions that Backstage supports, currently `POSTGRES_18` and
   * `POSTGRES_14`. It moves along with the supported range when you upgrade
   * Backstage.
   */
  static create(options?: {
    ids?: Array<TestDatabaseId | 'POSTGRES'>;
    disableDocker?: boolean;
  }): TestDatabases {
    const requestedIds = options?.ids ?? TestDatabases.defaultIds;
    const ids = requestedIds && expandIds(requestedIds);
    const disableDocker = options?.disableDocker ?? isDockerDisabledForTests();

    const supported = new Map<TestDatabaseId, TestDatabaseProperties>();
    for (const id of ids ?? (Object.keys(allDatabases) as TestDatabaseId[])) {
      const properties = allDatabases[id];
      if (!properties) {
        continue;
      }
      const connectionVariable =
        properties.connectionStringEnvironmentVariableName;
      if (connectionVariable && process.env[connectionVariable]) {
        supported.set(id, properties);
        continue;
      }

      const major = id.slice('POSTGRES_'.length);
      let mismatchedVersions: string[] = [];
      if (properties.driver === 'pg') {
        const embedded = resolveEmbeddedPostgres(
          major,
          expect.getState().testPath!,
        );
        if (embedded.path) {
          supported.set(id, {
            ...properties,
            embeddedPackagePath: embedded.path,
          });
          continue;
        }
        mismatchedVersions = embedded.mismatchedVersions;
      }

      if (!properties.dockerImageName || !disableDocker) {
        supported.set(id, properties);
      } else if (ids && mismatchedVersions.length > 0) {
        // An installed embedded-postgres of another major version is a likely
        // mistake when this ID was requested explicitly, for example after the
        // requested IDs were bumped, so say so rather than silently testing
        // against fewer databases.
        const installed = mismatchedVersions.join(', ');
        console.warn(
          `TestDatabases: Skipping ${id}, because the installed embedded-postgres ` +
            `(${installed}) does not match PostgreSQL ${major} and Docker is ` +
            `disabled. Install embedded-postgres ${major}.x, for example as the ` +
            `alias embedded-postgres-${major}, or set ` +
            `${properties.connectionStringEnvironmentVariableName}.`,
        );
      }
    }

    const databases = new TestDatabases(supported);

    if (supported.size > 0) {
      afterAll(async () => {
        await databases.shutdown();
      }, 60_000);
    }

    return databases;
  }

  /**
   * Sets the IDs to use when none are passed to {@link TestDatabases.create},
   * for example in a `setupTests.ts` file. Accepts the `POSTGRES` pseudo-ID,
   * see {@link TestDatabases.create}.
   */
  static setDefaults(options: { ids?: Array<TestDatabaseId | 'POSTGRES'> }) {
    TestDatabases.defaultIds = options.ids;
  }

  private constructor(databases: Map<TestDatabaseId, TestDatabaseProperties>) {
    this.engineByTestDatabaseId = new Map();
    this.databases = databases;
  }

  supports(id: TestDatabaseId): boolean {
    return this.databases.has(id);
  }

  eachSupportedId(): [TestDatabaseId][] {
    return Array.from(this.databases.keys(), id => [id]);
  }

  /**
   * Returns a fresh, unique, empty logical database on an instance of the
   * given database ID platform.
   *
   * @param id - The ID of the database platform to use, e.g. 'POSTGRES_14'
   * @returns A `Knex` connection object
   */
  async init(id: TestDatabaseId): Promise<Knex> {
    const properties = this.databases.get(id);
    if (!properties) {
      const candidates = Array.from(this.databases.keys()).join(', ');
      throw new Error(
        `Unsupported test database ${id} for this environment, possible values are ${candidates}`,
      );
    }

    let engine = this.engineByTestDatabaseId.get(id);
    if (!engine) {
      const factory = this.engineFactoryByDriver[properties.driver];
      if (!factory) {
        throw new Error(`Unknown database driver ${properties.driver}`);
      }
      engine = factory(properties).catch(error => {
        this.engineByTestDatabaseId.delete(id);
        throw error;
      });
      this.engineByTestDatabaseId.set(id, engine);
    }

    return (await engine).createDatabaseInstance();
  }

  private async shutdown() {
    const engines = [...this.engineByTestDatabaseId.values()];
    this.engineByTestDatabaseId.clear();

    await Promise.all(
      engines.map(async engine => {
        try {
          await (await engine).shutdown();
        } catch (error) {
          console.warn(`TestDatabases: Failed to shutdown engine`, {
            engine,
            error,
          });
        }
      }),
    );
  }
}
