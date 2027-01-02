/*
 * Copyright 2020 The Backstage Authors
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
import { Knex } from 'knex';

const firstCheckpoint = '20261228000000_bucket_fence.js';

export async function applyDatabaseMigrations(knex: Knex): Promise<void> {
  const directory = resolvePackagePath(import.meta.url, 'migrations');
  if (knex.client.config.client !== 'pg') {
    await knex.migrate.latest({ directory });
    return;
  }

  // A mixed latest() batch can commit the DDL separately from its ledger
  // entry. Give each file its own batch, visiting only the pending files.
  // An empty up() result can mean another startup won just that step.
  const [, pending]: [unknown, { file: string }[]] = await knex.transaction(
    async tx => {
      // list() creates the ledger and seeds the lock row before Knex can
      // take its own lock. Serialize bootstrap, not the migration batches.
      await tx.raw(
        "SELECT pg_advisory_xact_lock(hashtext('backstage.catalog.migrations'))",
      );
      return tx.migrate.list({ directory });
    },
  );
  for (const { file } of pending) {
    await knex.migrate.up({
      directory,
      name: file,
      disableTransactions: false,
      async beforeAll(db) {
        if (db.isTransaction) {
          return;
        }
        if (file >= firstCheckpoint) {
          throw new Error(`Catalog migration ${file} must be transactional`);
        }

        // Knex only rechecks the ledger under the lock for transactional
        // batches. Don't replay a legacy prerequisite from a stale snapshot.
        const [completed]: [{ name: string }[]] = await db.migrate.list({
          directory,
        });
        if (completed.some(entry => entry.name === file)) {
          throw new Error(
            `Catalog migration ${file} already ran concurrently; retry startup`,
          );
        }
      },
    });
  }
}
