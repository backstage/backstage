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

import { NotFoundError } from '@backstage/errors';
import { Knex } from 'knex';
import chunk from 'lodash/chunk';
import { CatalogDatabase, RefreshOptions, Transaction } from './types';
import { DbRefreshStateRow } from './tables';
import { rethrowError } from './conversion';
import { MAX_ANCESTOR_DEPTH, processingSchedule } from './util';
import { LoggerService } from '@backstage/backend-plugin-api';

export class DefaultCatalogDatabase implements CatalogDatabase {
  constructor(
    private readonly options: {
      database: Knex;
      logger: LoggerService;
    },
  ) {}

  async transaction<T>(fn: (tx: Transaction) => Promise<T>): Promise<T> {
    try {
      let result: T | undefined = undefined;

      await this.options.database.transaction(
        async tx => {
          // We can't return here, as knex swallows the return type in case the transaction is rolled back:
          // https://github.com/knex/knex/blob/e37aeaa31c8ef9c1b07d2e4d3ec6607e557d800d/lib/transaction.js#L136
          result = await fn(tx);
        },
        {
          // If we explicitly trigger a rollback, don't fail.
          doNotRejectOnRollback: true,
        },
      );

      return result!;
    } catch (e) {
      this.options.logger.debug(`Error during transaction, ${e}`);
      throw rethrowError(e);
    }
  }

  async refresh(txOpaque: Transaction, options: RefreshOptions): Promise<void> {
    const tx = txOpaque as Knex.Transaction;
    const candidateIds = await this.#refreshTargets(tx, options.entityRef);
    for (const ids of chunk([...candidateIds].sort(), 500)) {
      const updated = await tx<DbRefreshStateRow>('refresh_state')
        .whereIn('entity_id', ids)
        .update(processingSchedule(tx));
      if (updated !== ids.length) {
        throw new NotFoundError(
          `Failed to schedule ${options.entityRef} for refresh`,
        );
      }
    }
  }

  async #refreshTargets(tx: Knex.Transaction, entityRef: string) {
    const candidates = () =>
      tx<DbRefreshStateRow>('refresh_state').select(
        'entity_id',
        'source_type',
        'source_key',
        'orphan',
      );
    let level = await candidates().where('entity_ref', entityRef.toLowerCase());
    if (!level.length) {
      throw new NotFoundError(`Entity ${entityRef.toLowerCase()} not found`);
    }

    // Only the requested ref fans out. An ancestor ref can belong to unrelated trees.
    const candidateIds = new Set<string>();
    for (let depth = 0; level.length; depth += 1) {
      const parents = new Set<string>();
      for (const row of level) {
        candidateIds.add(row.entity_id);
        if (!row.orphan && row.source_type === 'entity') {
          parents.add(row.source_key);
        }
      }
      const pending = [...parents].filter(id => !candidateIds.has(id));
      if (pending.length && depth >= MAX_ANCESTOR_DEPTH) {
        throw new Error(
          `Unable to retrieve ancestors for ${entityRef}, exceeded maximum depth of ${MAX_ANCESTOR_DEPTH}`,
        );
      }
      level = [];
      for (const ids of chunk(pending, 500)) {
        const rows = await candidates().whereIn('entity_id', ids);
        if (rows.length !== ids.length) {
          const missing = ids.find(
            id => !rows.some(row => row.entity_id === id),
          );
          throw new NotFoundError(
            `Entity ${entityRef} has a broken parent reference chain at ${missing}`,
          );
        }
        level.push(...rows);
      }
    }
    return candidateIds;
  }
}
