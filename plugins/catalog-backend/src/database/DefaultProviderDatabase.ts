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

import { stringifyEntityRef } from '@backstage/catalog-model';
import { Knex } from 'knex';
import { performance } from 'node:perf_hooks';
import { setImmediate } from 'node:timers/promises';
import {
  normalizeEmissions,
  PREPARATION_TIME_SLICE_MS,
} from '../util/normalizeEmissions';
import { rethrowError } from './conversion';
import { refreshByRefreshKeys } from './operations/provider/refreshByRefreshKeys';
import { writeBucket } from './operations/refreshState/writeBucket';
import { DbRefreshStateRow } from './tables';
import {
  PrepareUnprocessedEntitiesOptions,
  PreparedDeferredEntity,
  ProviderDatabase,
  RefreshByKeyOptions,
  ReplaceUnprocessedEntitiesOptions,
  Transaction,
} from './types';
import { prepareDeferredEntity, retryOnDeadlock } from './util';
import { LoggerService } from '@backstage/backend-plugin-api';

export class DefaultProviderDatabase implements ProviderDatabase {
  private readonly options: {
    database: Knex;
    logger: LoggerService;
  };

  constructor(options: { database: Knex; logger: LoggerService }) {
    this.options = options;
  }

  async prepareUnprocessedEntities(
    options: PrepareUnprocessedEntitiesOptions,
  ): Promise<ReplaceUnprocessedEntitiesOptions> {
    const { type, sourceKey } = options;
    const emissions = await normalizeEmissions(
      type === 'full' ? options.entities : options.added,
      `applying mutation from ${sourceKey}`,
      this.options.logger,
    );

    let start = performance.now();
    const prepared: PreparedDeferredEntity[] = [];
    for (const [entityRef, item] of emissions) {
      prepared.push(prepareDeferredEntity(entityRef, item));
      if (
        prepared.length < emissions.size &&
        performance.now() - start >= PREPARATION_TIME_SLICE_MS
      ) {
        await setImmediate();
        start = performance.now();
      }
    }
    if (type === 'full') {
      return { type, sourceKey, items: prepared };
    }

    // An explicit addition wins over a direct removal, regardless of key.
    const removed = new Set<string>();
    for (const item of options.removed) {
      const ref =
        'entityRef' in item ? item.entityRef : stringifyEntityRef(item.entity);
      if (!emissions.has(ref)) {
        removed.add(ref);
      }
      if (
        !('entityRef' in item) &&
        performance.now() - start >= PREPARATION_TIME_SLICE_MS
      ) {
        await setImmediate();
        start = performance.now();
      }
    }
    return { type, sourceKey, items: prepared, removed: [...removed] };
  }

  /**
   * Executes `fn` inside a database transaction, retrying automatically on
   * deadlock (PostgreSQL error 40P01). Because the callback may be invoked
   * more than once, it must not perform non-database side effects such as
   * emitting events, mutating in-memory state, or calling external services.
   */
  async transaction<T>(fn: (tx: Transaction) => Promise<T>): Promise<T> {
    return retryOnDeadlock(async () => {
      try {
        let result: T | undefined = undefined;
        await this.options.database.transaction(
          async tx => {
            // We can't return here, as knex swallows the return type in case the
            // transaction is rolled back:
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
    }, this.options.database);
  }

  async replaceUnprocessedEntities(
    txOpaque: Transaction,
    options: ReplaceUnprocessedEntitiesOptions,
  ): Promise<void> {
    const tx = txOpaque as Knex.Transaction;
    const conflicts = await writeBucket(
      tx,
      { type: 'provider', key: options.sourceKey },
      options,
    );
    for (const { item, existingKey } of conflicts) {
      this.options.logger.warn(
        existingKey === undefined
          ? `Source ${options.sourceKey} cannot replace retained orphan ${item.entityRef} owned by another source`
          : `Source ${options.sourceKey} detected conflicting entityRef ${item.entityRef} already referenced by ${existingKey} and now also ${item.locationKey}`,
      );
    }
  }

  async listReferenceSourceKeys(txOpaque: Transaction): Promise<string[]> {
    const tx = txOpaque as Knex.Transaction;
    const rows = await tx<DbRefreshStateRow>('refresh_state')
      .where({ source_type: 'provider', orphan: false })
      .distinct('source_key');
    return rows.map(row => row.source_key);
  }

  async refreshByRefreshKeys(
    txOpaque: Transaction,
    options: RefreshByKeyOptions,
  ) {
    const tx = txOpaque as Knex.Transaction;
    await refreshByRefreshKeys({ tx, keys: options.keys });
  }
}
