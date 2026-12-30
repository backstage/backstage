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

function newRefreshStateRow(tx: Knex, item: PreparedDeferredEntity) {
  return {
    entity_id: uuid(),
    entity_ref: item.entityRef,
    unprocessed_entity: JSON.stringify(item.deferred.entity),
    unprocessed_hash: item.hash,
    errors: '',
    location_key: item.deferred.locationKey,
    next_update_at: tx.fn.now(),
    last_discovery_at: tx.fn.now(),
  };
}

async function forEachWithYield<T>(
  items: readonly T[],
  fn: (item: T, index: number) => void,
): Promise<void> {
  let sliceStart = performance.now();
  for (let index = 0; index < items.length; index++) {
    fn(items[index], index);
    if (
      index + 1 < items.length &&
      performance.now() - sliceStart >= PREPARATION_TIME_SLICE_MS
    ) {
      await setImmediate();
      sliceStart = performance.now();
    }
  }
}

async function prepareDeferredEntities(
  items: readonly DeferredEntity[],
): Promise<PreparedDeferredEntity[]> {
  const prepared = new Array<PreparedDeferredEntity>();
  await forEachWithYield(items, deferred => {
    const entityRef = stringifyEntityRef(deferred.entity);
    const hash = generateStableHash(deferred.entity);
    prepared.push({ deferred, entityRef, hash });
  });
  return prepared;
}

async function prepareRemovedEntities(
  items: readonly (
    | DeferredEntity
    | { entityRef: string; locationKey?: string }
  )[],
): Promise<{ entityRef: string; locationKey?: string }[]> {
  const prepared = new Array<{ entityRef: string; locationKey?: string }>();
  let sliceStart = performance.now();
  for (let index = 0; index < items.length; index++) {
    const item = items[index];
    if ('entityRef' in item) {
      prepared.push(item);
      continue;
    }

    prepared.push({
      entityRef: stringifyEntityRef(item.entity),
      locationKey: item.locationKey,
    });
    if (
      index + 1 < items.length &&
      performance.now() - sliceStart >= PREPARATION_TIME_SLICE_MS
    ) {
      await setImmediate();
      sliceStart = performance.now();
    }
  }
  return prepared;
}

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
    if (options.type === 'full') {
      return {
        ...options,
        preparedItems: await prepareDeferredEntities(options.items),
      };
    }
    return {
      ...options,
      removed: await prepareRemovedEntities(options.removed),
      preparedItems: await prepareDeferredEntities(options.added),
    };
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
    txOpaque: Knex | Transaction,
    options: ReplaceUnprocessedEntitiesOptions,
  ): Promise<void> {
    const tx = txOpaque as Knex | Knex.Transaction;
    if (!tx.isTransaction) {
      await retryOnDeadlock(
        () =>
          tx.transaction(trx => this.replaceUnprocessedEntities(trx, options)),
        tx,
      );
      return;
    }
    const {
      toAdd,
      toUpsert,
      toRemove,
      keyChanges,
      acceptedKeys,
      unchangedAfterMove,
    } = await this.createDelta(tx, options);

    if (toRemove.length) {
      const removedCount = await deleteWithEagerPruningOfChildren({
        knex: tx,
        entityRefs: toRemove,
        sourceKey: options.sourceKey,
      });
      this.options.logger.debug(
        `removed, ${removedCount} entities: ${JSON.stringify(toRemove)}`,
      );
    }

    if (toAdd.length) {
      // The reason for this chunking, rather than just massively batch
      // inserting the entire payload, is that we fall back to the individual
      // upsert mechanism below on conflicts. That path is massively slower than
      // the fast batch path, so we don't want to end up accidentally having to
      // for example item-by-item upsert tens of thousands of entities in a
      // large initial delivery dump. The implication is that the size of these
      // chunks needs to weigh the benefit of fast successful inserts, against
      // the drawback of super slow but more rare fallbacks. There's quickly
      // diminishing returns though with turning up this value way high.
      for (const chunk of lodash.chunk(toAdd, 50)) {
        try {
          await tx.batchInsert(
            'refresh_state',
            chunk.map(item => newRefreshStateRow(tx, item)),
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
          if (acceptedKeys) {
            for (const item of chunk) {
              acceptedKeys.set(
                item.entityRef,
                item.deferred.locationKey ?? null,
              );
            }
          }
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
      const moves = new Map<string, PreparedDeferredEntity>();
      if (keyChanges?.size) {
        // Only the first pending copy may move a ref. Later copies still
        // go through the accepted-key checks below.
        for (const item of toUpsert) {
          const { entityRef } = item;
          if (
            keyChanges.has(entityRef) &&
            !acceptedKeys?.has(entityRef) &&
            !moves.has(entityRef)
          ) {
            moves.set(entityRef, item);
          }
        }
      }
      const moved = await moveOwnedEntities(
        tx,
        { sourceKey: options.sourceKey },
        moves,
      );
      for (const item of toUpsert) {
        const {
          deferred: { entity, locationKey },
          entityRef,
          hash,
        } = item;
        if (moved.has(item)) {
          keyChanges?.delete(entityRef);
          acceptedKeys?.set(entityRef, locationKey ?? null);
          continue;
        }
        const acceptedKey = acceptedKeys?.get(entityRef);
        if (
          acceptedKey !== undefined &&
          acceptedKey !== (locationKey ?? null)
        ) {
          this.options.logger.warn(
            `Source ${options.sourceKey} detected conflicting entityRef ${entityRef} already emitted with key ${acceptedKey} and now also ${locationKey}`,
          );
          continue;
        }
        const changingKey = keyChanges?.delete(entityRef);
        try {
          let ok = await updateUnprocessedEntity({
            tx,
            entity,
            entityRef,
            hash,
            locationKey,
          });
          if (!ok) {
            ok = await insertUnprocessedEntity({
              tx,
              entity,
              entityRef,
              hash,
              locationKey,
              logger: this.options.logger,
            });
          }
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
            acceptedKeys?.set(entityRef, locationKey ?? null);
          } else {
            // A rejected move relinquishes only this provider's reference.
            // Never unlink a copy already accepted in the same delta.
            if (
              options.type === 'full' ||
              (changingKey &&
                acceptedKey === undefined &&
                !unchangedAfterMove?.has(entityRef))
            ) {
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

  private async createDelta(
    tx: Knex | Knex.Transaction,
    options: ReplaceUnprocessedEntitiesOptions,
  ): Promise<{
    toAdd: PreparedDeferredEntity[];
    toUpsert: PreparedDeferredEntity[];
    toRemove: string[];
    keyChanges?: Set<string>;
    acceptedKeys?: Map<string, string | null>;
    unchangedAfterMove?: Set<string>;
  }> {
    if (options.type === 'delta') {
      const toAdd = new Array<PreparedDeferredEntity>();
      const toUpsert = new Array<PreparedDeferredEntity>();
      const removed = new Set(options.removed.map(e => e.entityRef));
      const keyChanges = new Set<string>();
      const unchangedAfterMove = new Set<string>();
      const prepared =
        options.preparedItems ?? (await prepareDeferredEntities(options.added));
      // A null key represents an accepted keyless copy, distinct from an unseen ref.
      const acceptedKeys = prepared.some(
        item => item.deferred.locationKey !== undefined,
      )
        ? new Map<string, string | null>()
        : undefined;

      for (const chunk of lodash.chunk(prepared, 1_000)) {
        const entityRefs = chunk.map(item => item.entityRef);
        const rows = await tx<DbRefreshStateRow>('refresh_state')
          .select(['entity_ref', 'unprocessed_hash', 'location_key'])
          .where(whereInArray('entity_ref', entityRefs));
        const oldStates = new Map(
          rows.map(row => [
            row.entity_ref,
            {
              unprocessed_hash: row.unprocessed_hash,
              location_key: row.location_key,
            },
          ]),
        );

        for (const item of chunk) {
          const { deferred, entityRef, hash } = item;
          // An explicit addition wins over removal, even if it's a no-op.
          removed.delete(entityRef);
          const oldState = oldStates.get(entityRef);
          if (oldState === undefined) {
            // Add any entity that does not exist in the database
            toAdd.push(item);
          } else if (
            (deferred.locationKey ?? null) !== (oldState.location_key ?? null)
          ) {
            keyChanges.add(entityRef);
            toUpsert.push(item);
          } else if (hash !== oldState.unprocessed_hash) {
            toUpsert.push(item);
          } else if (keyChanges.has(entityRef)) {
            // Don't preempt the earlier move, but retain the current reference
            // if that move is rejected and the provider still emits this copy.
            unchangedAfterMove.add(entityRef);
          } else {
            acceptedKeys?.set(entityRef, deferred.locationKey ?? null);
          }
        }
      }

      return {
        toAdd,
        toUpsert,
        toRemove: [...removed],
        keyChanges,
        acceptedKeys,
        unchangedAfterMove,
      };
    }

    const items =
      options.preparedItems ?? (await prepareDeferredEntities(options.items));

    // Do the yielding preparation above before reading the existing state, so
    // that it does not widen the interval between the read and the writes.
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

    const oldRefsSet = new Map(
      oldRefs.map(r => [
        r.target_entity_ref,
        {
          locationKey: r.location_key,
          oldEntityHash: r.unprocessed_hash,
        },
      ]),
    );

    // Reconcile each ref once. Otherwise a conflicting copy can prune the
    // accepted copy's subtree or remove its newly inserted provider edge.
    const selected = new Map<string, PreparedDeferredEntity>();
    const conflicts = new Set<string>();
    for (const item of items) {
      const { entityRef, deferred } = item;
      const previous = selected.get(entityRef);
      if (previous && previous.deferred.locationKey !== deferred.locationKey) {
        conflicts.add(entityRef);
        // Default to the first non-empty key and the last copy with that key.
        if (previous.deferred.locationKey) {
          continue;
        }
      }
      selected.set(entityRef, item);
    }

    if (conflicts.size) {
      const preferred = new Map<string, string | undefined>();
      for (const ref of conflicts) {
        this.options.logger.warn(
          `Source ${options.sourceKey} emitted ${ref} with conflicting location keys`,
        );
      }
      // Even our own snapshot can be stale after a concurrent replacement.
      // Lock the inputs first, then read current ownership in a fresh statement.
      const lockInputs = (refs: string[]) =>
        tx<DbRefreshStateRow>('refresh_state')
          .select('entity_ref', 'location_key', 'unprocessed_hash')
          .where(whereInArray('entity_ref', refs))
          .orderBy('entity_id')
          .forUpdate();
      for (const refs of lodash.chunk([...conflicts].sort(), 1_000)) {
        const rows = await lockInputs(refs);
        // PostgreSQL cannot lock a missing row. Unlike DO NOTHING, DO UPDATE
        // WHERE false locks a concurrent winner without rewriting it, so it
        // cannot be replaced before we read its key and hash.
        if (tx.client.config.client === 'pg' && rows.length < refs.length) {
          const missing = lodash.difference(
            refs,
            rows.map(row => row.entity_ref),
          );
          const inserted = await tx('refresh_state')
            .insert(
              missing.map(ref => newRefreshStateRow(tx, selected.get(ref)!)),
            )
            .onConflict('entity_ref')
            .merge(['unprocessed_hash'])
            .whereRaw('false')
            .returning('entity_ref');
          if (inserted.length) {
            await tx('refresh_state_references').insert(
              inserted.map(row => ({
                source_key: options.sourceKey,
                target_entity_ref: row.entity_ref,
              })),
            );
          }
          rows.push(...(await lockInputs(missing)));
        }
        for (const ref of refs) {
          oldRefsSet.delete(ref);
        }
        if (!rows.length) {
          continue;
        }
        const edges = await tx<DbRefreshStateReferencesRow>(
          'refresh_state_references',
        )
          .select('target_entity_ref', 'source_key')
          .where(whereInArray('target_entity_ref', refs))
          .forUpdate();
        const owned = new Set(
          edges
            .filter(edge => edge.source_key === options.sourceKey)
            .map(edge => edge.target_entity_ref),
        );
        for (const row of rows) {
          preferred.set(row.entity_ref, row.location_key ?? undefined);
          if (owned.has(row.entity_ref)) {
            oldRefsSet.set(row.entity_ref, {
              locationKey: row.location_key,
              oldEntityHash: row.unprocessed_hash,
            });
          }
        }
      }
      for (const item of items) {
        if (
          preferred.has(item.entityRef) &&
          preferred.get(item.entityRef) === item.deferred.locationKey
        ) {
          selected.set(item.entityRef, item);
        }
      }
    }

    const toAdd = new Array<PreparedDeferredEntity>();
    const toUpsert = new Array<PreparedDeferredEntity>();
    const toRemove = oldRefs
      .map(row => row.target_entity_ref)
      .filter(ref => !selected.has(ref));

    for (const item of selected.values()) {
      const oldRef = oldRefsSet.get(item.entityRef);
      if (!oldRef) {
        // Add any entity that does not exist in the database
        toAdd.push(item);
      } else if (
        (oldRef.locationKey ?? undefined) !==
        (item.deferred.locationKey ?? undefined)
      ) {
        // Remove and then re-add any entity that exists, but with a different location key
        toRemove.push(item.entityRef);
        toAdd.push(item);
      } else if (oldRef.oldEntityHash !== item.hash) {
        // Entities with modifications should be pushed through too
        toUpsert.push(item);
      }
    }

    return { toAdd, toUpsert, toRemove };
  }
}
