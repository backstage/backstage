/*
 * Copyright 2027 The Backstage Authors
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

import { resolvePackagePath } from '@backstage/backend-plugin-api';
import {
  createMockDirectory,
  TestDatabases,
} from '@backstage/backend-test-utils';
import knex, { Knex } from 'knex';
import { applyDatabaseMigrations } from './migrations';

jest.mock('@backstage/backend-plugin-api', () => ({
  ...jest.requireActual('@backstage/backend-plugin-api'),
  resolvePackagePath: jest.fn(),
}));

const prerequisite = '20261227000000_processing_revision.js';
const fence = '20261228000000_bucket_fence.js';
const convert = '20261229000000_convert.js';
const step = `
  exports.up = async db => db.schema.createTable('fenced', t => t.integer('id'));
  exports.down = async () => {};
`;

const databases = TestDatabases.create({
  ids: ['SQLITE_3', 'POSTGRES_14', 'POSTGRES_18'],
});

for (const [id] of databases.eachSupportedId()) {
  if (id !== 'SQLITE_3') {
    const directory = createMockDirectory();
    it(`runs each checkpoint once on concurrent cold start (${id})`, async () => {
      directory.setContent({
        [fence]: step,
        [convert]: `
          exports.up = async db => db('fenced').insert({ id: 1 });
          exports.down = async () => {};
        `,
      });
      jest.mocked(resolvePackagePath).mockReturnValue(directory.path);
      const first = await databases.init(id);
      const second = knex(first.client.config);
      try {
        await Promise.all([first.raw('SELECT 1'), second.raw('SELECT 1')]);
        const results = await Promise.allSettled([
          applyDatabaseMigrations(first),
          applyDatabaseMigrations(second),
        ]);
        expect(results).toEqual([
          { status: 'fulfilled', value: undefined },
          { status: 'fulfilled', value: undefined },
        ]);
        expect(
          await first('knex_migrations').orderBy('id').select('name', 'batch'),
        ).toEqual([
          { name: fence, batch: 1 },
          { name: convert, batch: 2 },
        ]);
        expect(await first('fenced')).toEqual([{ id: 1 }]);
        expect(await first('knex_migrations_lock').pluck('is_locked')).toEqual([
          0,
        ]);
      } finally {
        await second.destroy();
      }
    });
  }
}

describe('applyDatabaseMigrations', () => {
  const directory = createMockDirectory();
  let db: Knex;
  let pg: Knex;

  beforeEach(async () => {
    db = await databases.init('SQLITE_3');
    jest.mocked(resolvePackagePath).mockReturnValue(directory.path);
    // Exercise the PostgreSQL runner with Knex's real migrator on local SQLite.
    const migrate = db.migrate;
    pg = {
      client: { config: { client: 'pg' } },
      migrate,
      transaction: jest.fn(callback => callback({ raw: jest.fn(), migrate })),
    } as unknown as Knex;
  });

  it('commits each checkpoint with its ledger entry and resumes after failure', async () => {
    directory.setContent({
      [prerequisite]: `
        exports.config = { transaction: false };
        exports.up = async db => {
          if (db.isTransaction) throw new Error('unexpected transaction');
        };
        exports.down = async () => {};
      `,
      [fence]: step,
      [convert]: `
        exports.up = async db => {
          await db('fenced').insert({ id: 1 });
          if (!(await db.schema.hasTable('ready'))) throw new Error('not ready');
        };
        exports.down = async () => {};
      `,
    });
    await expect(applyDatabaseMigrations(pg)).rejects.toThrow('not ready');
    expect(await db('knex_migrations').select('name', 'batch')).toEqual([
      { name: prerequisite, batch: 1 },
      { name: fence, batch: 2 },
    ]);
    expect(await db('fenced')).toEqual([]);
    await db.schema.createTable('ready', t => t.integer('id'));
    await applyDatabaseMigrations(pg);
    expect(await db('fenced')).toEqual([{ id: 1 }]);
    expect(await db('knex_migrations').pluck('name')).toEqual([
      prerequisite,
      fence,
      convert,
    ]);

    const up = jest.spyOn(pg.migrate, 'up');
    await applyDatabaseMigrations(pg);
    expect(up).not.toHaveBeenCalled();
  });

  it('continues when another startup already ran the first pending step', async () => {
    directory.setContent({
      [fence]: step,
      '20261230000000_finish.js': `
      exports.up = async db => db('fenced').insert({ id: 1 });
      exports.down = async () => {};
    `,
    });
    const list = pg.migrate.list.bind(pg.migrate);
    jest.spyOn(pg.migrate, 'list').mockImplementationOnce(async config => {
      const snapshot = await list(config);
      await db.migrate.up({ ...config, name: fence });
      return snapshot;
    });
    await applyDatabaseMigrations(pg);
    expect(await db('fenced')).toEqual([{ id: 1 }]);
  });

  it('does not replay a legacy step completed between selection and locking', async () => {
    const legacy = '20261226000000_legacy.js';
    directory.setContent({
      [legacy]: `exports.config = { transaction: false };${step}`,
    });
    const up = pg.migrate.up.bind(pg.migrate);
    jest.spyOn(pg.migrate, 'up').mockImplementationOnce(config =>
      up({
        ...config,
        async beforeAll(client, migrations) {
          // Simulate the ledger entry visible when this runner gets the lock.
          await db('knex_migrations').insert({ name: legacy, batch: 1 });
          await config?.beforeAll?.(client, migrations);
        },
      }),
    );
    await expect(applyDatabaseMigrations(pg)).rejects.toThrow('retry startup');
    expect(await db.schema.hasTable('fenced')).toBe(false);
    expect(await db('knex_migrations').pluck('name')).toEqual([legacy]);
  });

  it('leaves a pre-existing migration lock intact', async () => {
    directory.setContent({ [fence]: step });
    await db.migrate.list({ directory: directory.path });
    await db('knex_migrations_lock').update({ is_locked: 1 });
    await expect(applyDatabaseMigrations(pg)).rejects.toThrow('already locked');
    expect(await db('knex_migrations_lock').pluck('is_locked')).toEqual([1]);
    expect(await db.schema.hasTable('fenced')).toBe(false);
  });

  it('rejects a nontransactional checkpoint before executing it', async () => {
    directory.setContent({
      invalid: { [fence]: `exports.config = { transaction: false };${step}` },
    });
    jest
      .mocked(resolvePackagePath)
      .mockReturnValue(directory.resolve('invalid'));
    await expect(applyDatabaseMigrations(pg)).rejects.toThrow(fence);
    expect(await db.schema.hasTable('fenced')).toBe(false);
  });
});
