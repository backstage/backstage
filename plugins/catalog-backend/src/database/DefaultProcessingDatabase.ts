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

import { Entity, stringifyEntityRef } from '@backstage/catalog-model';
import { ConflictError } from '@backstage/errors';
import { DeferredEntity } from '@backstage/plugin-catalog-node';
import { Knex } from 'knex';
import { ProcessingIntervalFunction } from '../processing/refresh';
import { rethrowError, timestampToDateTime } from './conversion';
import { initDatabaseMetrics } from './metrics';
import {
  DbRefreshKeysRow,
  DbRefreshStateReferencesRow,
  DbRefreshStateRow,
  DbRelationsRow,
} from './tables';
import {
  GetProcessableEntitiesResult,
  ListParentsOptions,
  ListParentsResult,
  ProcessingDatabase,
  RefreshStateItem,
  Transaction,
  UpdateEntityCacheOptions,
  UpdateProcessedEntityErrorsOptions,
  UpdateProcessedEntityOptions,
} from './types';
import { checkLocationKeyConflict } from './operations/refreshState/checkLocationKeyConflict';
import { isEmittedBySource } from './operations/refreshState/isEmittedBySource';
import { insertUnprocessedEntity } from './operations/refreshState/insertUnprocessedEntity';
import { updateUnprocessedEntity } from './operations/refreshState/updateUnprocessedEntity';
import { generateStableHash, generateTargetKey, whereInArray } from './util';
import {
  syncRelations,
  SyncRelationsResult,
} from './operations/relations/syncRelations';
import { EventParams, EventsService } from '@backstage/plugin-events-node';
import { DateTime } from 'luxon';
import { CATALOG_CONFLICTS_TOPIC } from '../constants';
import { CatalogConflictEventPayload } from '../catalog/types';
import { LoggerService } from '@backstage/backend-plugin-api';
import { MetricsService } from '@backstage/backend-plugin-api/alpha';

// The number of items that are sent per batch to the database layer, when
// doing .batchInsert calls to knex. This needs to be low enough to not cause
// errors in the underlying engine due to exceeding query limits, but large
// enough to get the speed benefits.
const BATCH_SIZE = 50;

export class DefaultProcessingDatabase implements ProcessingDatabase {
  private readonly options: {
    database: Knex;
    logger: LoggerService;
    refreshInterval: ProcessingIntervalFunction;
    events: EventsService;
    metrics: MetricsService;
  };

  constructor(options: {
    database: Knex;
    logger: LoggerService;
    refreshInterval: ProcessingIntervalFunction;
    events: EventsService;
    metrics: MetricsService;
  }) {
    this.options = options;
    initDatabaseMetrics(options.database, options.metrics);
  }

  async updateProcessedEntity(
    txOpaque: Transaction,
    options: UpdateProcessedEntityOptions,
  ): Promise<{ relationsChange: SyncRelationsResult }> {
    const tx = txOpaque as Knex.Transaction;
    const {
      id,
      processedEntity,
      resultHash,
      errors,
      relations,
      deferredEntities,
      refreshKeys,
      locationKey,
    } = options;
    const refreshResult = await tx<DbRefreshStateRow>('refresh_state')
      .update({
        processed_entity: JSON.stringify(processedEntity),
        result_hash: resultHash,
        errors,
        location_key: locationKey,
      })
      .where('entity_id', id)
      .andWhere(inner => {
        if (!locationKey) {
          return inner.whereNull('location_key');
        }
        return inner
          .where('location_key', locationKey)
          .orWhereNull('location_key');
      });
    if (refreshResult === 0) {
      throw new ConflictError(
        `Conflicting write of processing result for ${id} with location key '${locationKey}'`,
      );
    }
    const sourceEntityRef = stringifyEntityRef(processedEntity);

    // Schedule all deferred entities for future processing.
    await this.addUnprocessedEntities(tx, {
      entities: deferredEntities,
      sourceEntityRef,
    });

    // Sync relations using a diff-based approach — only touches rows that
    // actually changed, eliminating steady-state write churn.
    const relationRows: DbRelationsRow[] = relations.map(
      ({ source, target, type }) => ({
        originating_entity_id: id,
        source_entity_ref: stringifyEntityRef(source),
        target_entity_ref: stringifyEntityRef(target),
        type,
      }),
    );

    const relationsResult = await syncRelations(tx, id, relationRows);

    // Delete old refresh keys
    await tx<DbRefreshKeysRow>('refresh_keys')
      .where({ entity_id: id })
      .delete();

    // Insert the refresh keys for the processed entity
    await tx.batchInsert(
      'refresh_keys',
      refreshKeys.map(k => ({
        entity_id: id,
        key: generateTargetKey(k.key),
      })),
      BATCH_SIZE,
    );

    return {
      relationsChange: relationsResult,
    };
  }

  async updateProcessedEntityErrors(
    txOpaque: Transaction,
    options: UpdateProcessedEntityErrorsOptions,
  ): Promise<void> {
    await this.updateProcessingState(txOpaque, options, {
      errors: options.errors,
      result_hash: options.resultHash,
    });
  }

  async updateEntityCache(
    txOpaque: Transaction,
    options: UpdateEntityCacheOptions,
  ): Promise<void> {
    await this.updateProcessingState(txOpaque, options, {
      cache: JSON.stringify(options.state ?? {}),
    });
  }

  private async updateProcessingState(
    txOpaque: Transaction,
    { id, locationKey }: { id: string; locationKey?: string },
    changes: Partial<DbRefreshStateRow>,
  ): Promise<void> {
    const tx = txOpaque as Knex.Transaction;
    const updated = await tx<DbRefreshStateRow>('refresh_state')
      .where('entity_id', id)
      .where('location_key', locationKey ?? null)
      .update(changes);
    if (updated === 0) {
      throw new ConflictError(
        `Conflicting write of processing result for ${id} with location key '${locationKey}'`,
      );
    }
  }

  async getProcessableEntities(
    maybeTx: Transaction | Knex,
    request: { processBatchSize: number },
  ): Promise<GetProcessableEntitiesResult> {
    const knex = maybeTx as Knex.Transaction | Knex;
    const useLocking = ['mysql', 'mysql2', 'pg'].includes(
      knex.client.config.client,
    );

    const interval = this.options.refreshInterval();

    const nextUpdateAt = (
      tx: Knex | Knex.Transaction,
      refreshInterval: number,
    ) => {
      if (tx.client.config.client.includes('sqlite3')) {
        return tx.raw(`datetime('now', ?)`, [`${refreshInterval} seconds`]);
      } else if (tx.client.config.client.includes('mysql')) {
        return tx.raw(`now() + interval ${refreshInterval} second`);
      }
      return tx.raw(`now() + interval '${refreshInterval} seconds'`);
    };

    // The SELECT FOR UPDATE SKIP LOCKED + UPDATE must run inside a
    // single transaction so that the row locks persist until
    // next_update_at has been bumped.
    const run = async (tx: Knex | Knex.Transaction) => {
      const items: DbRefreshStateRow[] = await tx('refresh_state')
        .select([
          'entity_id',
          'entity_ref',
          'unprocessed_entity',
          'result_hash',
          'cache',
          'errors',
          'location_key',
          'next_update_at',
        ])
        .where('next_update_at', '<=', tx.fn.now())
        .limit(request.processBatchSize)
        .orderBy('next_update_at', 'asc')
        .modify(qb => {
          if (useLocking) {
            qb.forUpdate().skipLocked();
          }
        });

      if (items.length > 0) {
        await tx('refresh_state')
          .where(
            whereInArray(
              'entity_ref',
              items.map(i => i.entity_ref),
            ),
          )
          .update({
            next_update_at: nextUpdateAt(tx, interval),
          });
      }

      return items;
    };

    const items =
      knex.isTransaction || !useLocking
        ? await run(knex)
        : await knex.transaction(run);

    return {
      items: items.map(
        i =>
          ({
            id: i.entity_id,
            entityRef: i.entity_ref,
            unprocessedEntity: JSON.parse(i.unprocessed_entity) as Entity,
            resultHash: i.result_hash || '',
            nextUpdateAt: timestampToDateTime(i.next_update_at),
            state: i.cache ? JSON.parse(i.cache) : undefined,
            errors: i.errors,
            locationKey: i.location_key,
          } satisfies RefreshStateItem),
      ),
    };
  }

  async listParents(
    txOpaque: Transaction,
    options: ListParentsOptions,
  ): Promise<ListParentsResult> {
    const tx = txOpaque as Knex.Transaction;

    const rows = await tx<DbRefreshStateReferencesRow>(
      'refresh_state_references',
    )
      .whereIn('target_entity_ref', options.entityRefs)
      .select();

    const entityRefs: string[] = [];
    const unreferencedRefs = new Set(options.entityRefs);
    for (const row of rows) {
      unreferencedRefs.delete(row.target_entity_ref);
      if (row.source_entity_ref) {
        entityRefs.push(row.source_entity_ref);
      }
    }

    return { entityRefs, unreferencedRefs };
  }

  async hasMissingEntities(entityRefs: ReadonlySet<string>): Promise<boolean> {
    const [row] = await this.options
      .database<DbRefreshStateRow>('refresh_state')
      .where(whereInArray('entity_ref', [...entityRefs]))
      .count({ count: '*' });
    return Number(row.count) < entityRefs.size;
  }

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

  /**
   * Add a set of deferred entities for processing.
   * The entities will be added at the front of the processing queue.
   */
  private async addUnprocessedEntities(
    txOpaque: Transaction,
    options: {
      sourceEntityRef: string;
      entities: DeferredEntity[];
    },
  ): Promise<void> {
    const tx = txOpaque as Knex.Transaction;

    // Keeps track of the entities that we end up inserting to update refresh_state_references afterwards
    const stateReferences = new Set<string>();

    // Only move a child if all occurrences agree on its new key.
    const moveKeys = new Map<string, string | undefined>();
    for (const { entity, locationKey } of options.entities) {
      const entityRef = stringifyEntityRef(entity);
      if (!moveKeys.has(entityRef)) {
        moveKeys.set(entityRef, locationKey);
      } else if (moveKeys.get(entityRef) !== locationKey) {
        moveKeys.set(entityRef, undefined);
      }
    }

    // Upsert all of the unprocessed entities into the refresh_state table, by
    // their entity ref.
    for (const { entity, locationKey } of options.entities) {
      const entityRef = stringifyEntityRef(entity);
      const hash = generateStableHash(entity);

      const updated = await updateUnprocessedEntity({
        tx,
        entity,
        hash,
        locationKey,
      });
      if (updated) {
        stateReferences.add(entityRef);
        continue;
      }

      const inserted = await insertUnprocessedEntity({
        tx,
        entity,
        hash,
        locationKey,
        logger: this.options.logger,
      });
      if (inserted) {
        stateReferences.add(entityRef);
        continue;
      }

      // If the row can't be inserted, we have a conflict, but it could be either
      // because of a conflicting locationKey or a race with another instance, so check
      // whether the conflicting entity has the same entityRef but a different locationKey
      const conflictingKey = await checkLocationKeyConflict({
        tx,
        entityRef,
        locationKey,
      });
      if (
        conflictingKey &&
        locationKey &&
        moveKeys.get(entityRef) === locationKey &&
        (await isEmittedBySource({
          tx,
          sourceEntityRef: options.sourceEntityRef,
          entityRef,
        }))
      ) {
        // The source that already emits this entity now emits it from a new
        // location, for example after its registration was moved. It owned
        // the entity before and still does, so it may replace the key.
        const replaced = await updateUnprocessedEntity({
          tx,
          entity,
          hash,
          locationKey,
          replacedLocationKey: conflictingKey,
        });
        if (replaced) {
          this.options.logger.info(
            `Moved entityRef ${entityRef} from ${conflictingKey} to ${locationKey}, since both were emitted by ${options.sourceEntityRef}`,
          );
          stateReferences.add(entityRef);
          continue;
        }
      }
      if (conflictingKey) {
        this.options.logger.warn(
          `Detected conflicting entityRef ${entityRef} already referenced by ${conflictingKey} and now also ${locationKey}`,
        );
        if (locationKey) {
          const eventParams: EventParams<CatalogConflictEventPayload> = {
            topic: CATALOG_CONFLICTS_TOPIC,
            eventPayload: {
              unprocessedEntity: entity,
              entityRef,
              newLocationKey: locationKey,
              existingLocationKey: conflictingKey,
              lastConflictAt: DateTime.now().toISO()!,
            },
          };
          await this.options.events.publish(eventParams);
        }
      }
    }

    const targets = [...stateReferences];
    // Lastly, replace refresh state references for the originating entity and any successfully added entities
    await tx<DbRefreshStateReferencesRow>('refresh_state_references')
      // Remove all existing references from the originating entity
      .where({ source_entity_ref: options.sourceEntityRef })
      // And remove any existing references to entities that we're inserting new references for
      .orWhereIn('target_entity_ref', targets)
      .delete();
    await tx.batchInsert(
      'refresh_state_references',
      targets.map(entityRef => ({
        source_entity_ref: options.sourceEntityRef,
        target_entity_ref: entityRef,
      })),
      BATCH_SIZE,
    );
  }
}
