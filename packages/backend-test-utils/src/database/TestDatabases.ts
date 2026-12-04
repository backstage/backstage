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

import { createRequire } from 'node:module';
import { SourceTextModule } from 'node:vm';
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
} from './types';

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
  private static defaultIds?: TestDatabaseId[];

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
   * If the default selection would only run SQLite, tests use the installed
   * `embedded-postgres` package when running as a non-root user with VM
   * modules enabled. Explicit IDs and configured defaults take precedence.
   */
  static create(options?: {
    ids?: TestDatabaseId[];
    disableDocker?: boolean;
  }): TestDatabases {
    const ids = options?.ids ?? TestDatabases.defaultIds;
    const disableDocker = options?.disableDocker ?? isDockerDisabledForTests();

    const testRequire = createRequire(expect.getState().testPath!);
    const isRoot = process.getuid?.() === 0;
    const supportsVmModules = typeof SourceTextModule === 'function';
    const testDatabaseIds =
      ids ?? (Object.keys(allDatabases) as TestDatabaseId[]);

    const supported = new Map<TestDatabaseId, TestDatabaseProperties>();
    for (const id of testDatabaseIds) {
      const match = /^POSTGRES_EMBEDDED(?:_(\d+))?$/.exec(id);
      if (match) {
        if (isRoot) {
          throw new Error(`Run tests as a non-root user to use ${id}.`);
        }

        if (!supportsVmModules) {
          throw new Error(
            `Enable VM modules to use ${id} by setting NODE_OPTIONS=--experimental-vm-modules in your test script.`,
          );
        }

        const name = match[1]
          ? `embedded-postgres-${match[1]}`
          : 'embedded-postgres';
        supported.set(id, {
          name,
          driver: 'pg',
          embeddedPackagePath: testRequire.resolve(name),
        });
        continue;
      }

      const properties = allDatabases[id as keyof typeof allDatabases];
      if (
        properties &&
        (!properties.dockerImageName ||
          !disableDocker ||
          (properties.connectionStringEnvironmentVariableName &&
            process.env[properties.connectionStringEnvironmentVariableName]))
      ) {
        supported.set(id, properties);
      }
    }

    if (
      !ids &&
      supported.size === 1 &&
      supported.has('SQLITE_3') &&
      !isRoot &&
      supportsVmModules
    ) {
      const name = 'embedded-postgres';
      try {
        const embeddedPackagePath = testRequire.resolve(name);
        supported.delete('SQLITE_3');
        supported.set('POSTGRES_EMBEDDED', {
          name,
          driver: 'pg',
          embeddedPackagePath,
        });
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'MODULE_NOT_FOUND') {
          throw error;
        }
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

  static setDefaults(options: { ids?: TestDatabaseId[] }) {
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
