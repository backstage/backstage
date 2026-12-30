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
import { DeferredEntity } from '@backstage/plugin-catalog-node';
import { Knex } from 'knex';
import lodash from 'lodash';
import { randomUUID as uuid } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { setImmediate } from 'node:timers/promises';
import { addEmission } from '../util/addEmission';
import { rethrowError } from './conversion';
import { deleteWithEagerPruningOfChildren } from './operations/provider/deleteWithEagerPruningOfChildren';
import { refreshByRefreshKeys } from './operations/provider/refreshByRefreshKeys';
import { checkLocationKeyConflict } from './operations/refreshState/checkLocationKeyConflict';
import { insertUnprocessedEntity } from './operations/refreshState/insertUnprocessedEntity';
import {
  moveOwnedEntities,
  updateUnprocessedEntity,
} from './operations/refreshState/updateUnprocessedEntity';
import { DbRefreshStateReferencesRow, DbRefreshStateRow } from './tables';
import {
  PrepareUnprocessedEntitiesOptions,
  PreparedDeferredEntity,
  ProviderDatabase,
  RefreshByKeyOptions,
  ReplaceUnprocessedEntitiesOptions,
  Transaction,
} from './types';
import {
  generateStableHash,
  isDeadlockError,
  retryOnDeadlock,
  whereInArray,
} from './util';
import {
  LoggerService,
  isDatabaseConflictError,
} from '@backstage/backend-plugin-api';

// The number of items that are sent per batch to the database layer, when
// doing .batchInsert calls to knex. This needs to be low enough to not cause
// errors in the underlying engine due to exceeding query limits, but large
// enough to get the speed benefits.
const BATCH_SIZE = 50;
const PREPARATION_TIME_SLICE_MS = 3;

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
    const items = options.type === 'full' ? options.entities : options.added;
    const emissions = new Map<string, DeferredEntity>();
    const source = `applying mutation from ${sourceKey}`;
    let start = performance.now();
    for (const item of items) {
      addEmission(emissions, item, source, this.options.logger);
      if (performance.now() - start >= PREPARATION_TIME_SLICE_MS) {
        await setImmediate();
        start = performance.now();
      }
    }

    const prepared: PreparedDeferredEntity[] = [];
    for (const [entityRef, { entity, locationKey }] of emissions) {
      prepared.push({
        entityRef,
        entity,
        locationKey,
        hash: generateStableHash(entity),
      });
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
    const { toAdd, toUpsert, moves } = await this.pruneAndPlanAdditions(
      tx,
      options,
    );

    if (toAdd.length) {
      // Limit the cost of falling back to individual upserts on a conflict.
      for (const chunk of lodash.chunk(toAdd, BATCH_SIZE)) {
        try {
          await tx.batchInsert(
            'refresh_state',
            chunk.map(item => ({
              entity_id: uuid(),
              entity_ref: item.entityRef,
              unprocessed_entity: JSON.stringify(item.entity),
              unprocessed_hash: item.hash,
              errors: '',
              location_key: item.locationKey,
              next_update_at: tx.fn.now(),
              last_discovery_at: tx.fn.now(),
            })),
            BATCH_SIZE,
          );
          await tx.batchInsert(
            'refresh_state_references',
            chunk.map(item => ({
              source_key: options.sourceKey,
              target_entity_ref: item.entityRef,
            })),
            BATCH_SIZE,
          );
        } catch (error) {
          if (!isDatabaseConflictError(error)) {
            throw error;
          } else {
            this.options.logger.debug(
              `Fast insert path failed, falling back to slow path, ${error}`,
            );
            toUpsert.push(...chunk);
          }
        }
      }
    }

    if (toUpsert.length) {
      const moved = await moveOwnedEntities(
        tx,
        { sourceKey: options.sourceKey },
        moves,
      );
      for (const item of toUpsert) {
        if (moved.has(item)) {
          continue;
        }
        const { entityRef, locationKey } = item;
        const changingKey = moves.has(entityRef);
        try {
          const ok =
            (await updateUnprocessedEntity(tx, item)) ||
            (await insertUnprocessedEntity(tx, item, this.options.logger));
          if (ok) {
            await tx<DbRefreshStateReferencesRow>('refresh_state_references')
              .where('target_entity_ref', entityRef)
              .delete();

            await tx<DbRefreshStateReferencesRow>(
              'refresh_state_references',
            ).insert({
              source_key: options.sourceKey,
              target_entity_ref: entityRef,
            });
          } else {
            // A rejected move relinquishes only this provider's reference.
            if (options.type === 'full' || changingKey) {
              await tx<DbRefreshStateReferencesRow>('refresh_state_references')
                .where('target_entity_ref', entityRef)
                .andWhere({ source_key: options.sourceKey })
                .modify(qb => {
                  // MySQL's default collation can match a different provider.
                  if (tx.client.config.client.includes('mysql')) {
                    qb.whereRaw(
                      'CAST(source_key AS BINARY) = CAST(? AS BINARY)',
                      [options.sourceKey],
                    );
                  }
                })
                .delete();
            }

            const conflictingKey = await checkLocationKeyConflict({
              tx,
              entityRef,
              locationKey,
            });
            if (conflictingKey) {
              this.options.logger.warn(
                `Source ${options.sourceKey} detected conflicting entityRef ${entityRef} already referenced by ${conflictingKey} and now also ${locationKey}`,
              );
            }
          }
        } catch (error) {
          // A failed move must roll back the entity and its ownership together.
          if (changingKey || isDeadlockError(tx, error)) {
            throw error;
          }
          this.options.logger.error(
            `Failed to add '${entityRef}' from source '${options.sourceKey}', ${error}`,
          );
        }
      }
    }
  }

  async listReferenceSourceKeys(txOpaque: Transaction): Promise<string[]> {
    const tx = txOpaque as Knex | Knex.Transaction;

    const rows = await tx<DbRefreshStateReferencesRow>(
      'refresh_state_references',
    )
      .distinct('source_key')
      .whereNotNull('source_key');

    return rows
      .map(row => row.source_key)
      .filter((key): key is string => !!key);
  }

  async refreshByRefreshKeys(
    txOpaque: Transaction,
    options: RefreshByKeyOptions,
  ) {
    const tx = txOpaque as Knex.Transaction;
    await refreshByRefreshKeys({ tx, keys: options.keys });
  }

  private async pruneAndPlanAdditions(
    tx: Knex,
    options: ReplaceUnprocessedEntitiesOptions,
  ): Promise<{
    toAdd: PreparedDeferredEntity[];
    toUpsert: PreparedDeferredEntity[];
    moves: Map<string, PreparedDeferredEntity>;
  }> {
    const toAdd: PreparedDeferredEntity[] = [];
    const toUpsert: PreparedDeferredEntity[] = [];
    const moves = new Map<string, PreparedDeferredEntity>();
    const prune = async (entityRefs: string[]) => {
      if (entityRefs.length) {
        const removedCount = await deleteWithEagerPruningOfChildren({
          knex: tx,
          entityRefs,
          sourceKey: options.sourceKey,
        });
        this.options.logger.debug(
          `removed, ${removedCount} entities: ${JSON.stringify(entityRefs)}`,
        );
      }
    };

    if (options.type === 'delta') {
      // Pruning a parent can remove an unchanged child that is now a root.
      await prune(options.removed);
      for (const chunk of lodash.chunk(options.items, 1_000)) {
        const entityRefs = chunk.map(item => item.entityRef);
        const rows = await tx<DbRefreshStateRow>('refresh_state')
          .select(['entity_ref', 'unprocessed_hash', 'location_key'])
          .where(whereInArray('entity_ref', entityRefs));
        const oldStates = new Map(rows.map(row => [row.entity_ref, row]));
        for (const item of chunk) {
          const old = oldStates.get(item.entityRef);
          if (!old) {
            toAdd.push(item);
          } else if (
            (item.locationKey ?? null) !== (old.location_key ?? null)
          ) {
            moves.set(item.entityRef, item);
            toUpsert.push(item);
          } else if (item.hash !== old.unprocessed_hash) {
            toUpsert.push(item);
          }
        }
      }
      return { toAdd, toUpsert, moves };
    }

    const oldRefs = await tx<DbRefreshStateReferencesRow>(
      'refresh_state_references',
    )
      .leftJoin<DbRefreshStateRow>('refresh_state', {
        target_entity_ref: 'entity_ref',
      })
      .where({ source_key: options.sourceKey })
      .select({
        target_entity_ref: 'refresh_state_references.target_entity_ref',
        location_key: 'refresh_state.location_key',
        unprocessed_hash: 'refresh_state.unprocessed_hash',
      });

    const remaining = new Map(oldRefs.map(row => [row.target_entity_ref, row]));
    for (const item of options.items) {
      const old = remaining.get(item.entityRef);
      if (!old || (old.location_key ?? null) !== (item.locationKey ?? null)) {
        // Full replacement prunes the previous key before re-adding the entity.
        toAdd.push(item);
      } else {
        remaining.delete(item.entityRef);
        if (old.unprocessed_hash !== item.hash) {
          toUpsert.push(item);
        }
      }
    }
    await prune([...remaining.keys()]);
    return { toAdd, toUpsert, moves };
  }
}
