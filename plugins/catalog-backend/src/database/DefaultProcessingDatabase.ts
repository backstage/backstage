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
import { Knex } from 'knex';
import { ProcessingIntervalFunction } from '../processing/refresh';
import { rethrowError, timestampToDateTime } from './conversion';
import { initDatabaseMetrics } from './metrics';
import { DbRefreshKeysRow, DbRefreshStateRow, DbRelationsRow } from './tables';
import {
  GetProcessableEntitiesResult,
  ListParentsOptions,
  ListParentsResult,
  ProcessingClaim,
  ProcessingDatabase,
  RefreshStateItem,
  StaleProcessingError,
  Transaction,
  UpdateEntityCacheOptions,
  UpdateProcessedEntityErrorsOptions,
  UpdateProcessedEntityOptions,
} from './types';
import { writeBucket } from './operations/refreshState/writeBucket';
import { generateTargetKey, prepareDeferredEntity, whereInArray } from './util';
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
    } = options;
    await this.updateProcessingState(tx, options, {
      // MySQL evaluates assignments left to right. Inspect the old value
      // before replacing it, preserving null for already-processed legacy rows.
      ready_at: tx.raw(
        'CASE WHEN processed_entity IS NULL THEN CURRENT_TIMESTAMP ELSE ready_at END',
      ),
      processed_entity: JSON.stringify(processedEntity),
      result_hash: resultHash,
      errors,
    });
    const sourceEntityRef = stringifyEntityRef(processedEntity);

    const items = Array.from(deferredEntities, ([ref, item]) =>
      prepareDeferredEntity(ref, item),
    );
    const conflicts = await writeBucket(
      tx,
      { type: 'entity', key: id, ref: sourceEntityRef },
      { type: 'full', items },
    );
    for (const {
      item: { entity, entityRef, locationKey },
      existingKey,
      reason,
    } of conflicts) {
      if (reason) {
        this.options.logger.warn(
          `Parent ${sourceEntityRef} cannot emit ${entityRef}: ${
            reason === 'cycle'
              ? 'cycle detected'
              : 'maximum ancestry depth exceeded'
          }`,
        );
        continue;
      }
      if (existingKey === undefined) {
        this.options.logger.warn(
          `Parent ${sourceEntityRef} cannot replace retained orphan ${entityRef} owned by another source`,
        );
        continue;
      }
      this.options.logger.warn(
        `Detected conflicting entityRef ${entityRef} already referenced by ${existingKey} and now also ${locationKey}`,
      );
      if (locationKey) {
        const eventParams: EventParams<CatalogConflictEventPayload> = {
          topic: CATALOG_CONFLICTS_TOPIC,
          eventPayload: {
            unprocessedEntity: entity,
            entityRef,
            newLocationKey: locationKey,
            existingLocationKey: existingKey,
            lastConflictAt: DateTime.now().toISO()!,
          },
        };
        await this.options.events.publish(eventParams);
      }
    }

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

  private currentClaim(
    db: Knex,
    { id, locationKey, processingRevision }: ProcessingClaim,
  ) {
    const query = db<DbRefreshStateRow>('refresh_state').where({
      entity_id: id,
      processing_revision: processingRevision,
    });
    // Older writers may still change the key without advancing the revision
    // during a rolling upgrade.
    if (typeof locationKey !== 'string') {
      query.whereNull('location_key');
    } else if (db.client.config.client.includes('mysql')) {
      // MySQL's default collation would accept a stale claim after a case-only move.
      query.whereRaw('CAST(location_key AS BINARY) = CAST(? AS BINARY)', [
        locationKey,
      ]);
    } else {
      query.where('location_key', locationKey);
    }
    return query;
  }

  async assertProcessingClaim(claim: ProcessingClaim): Promise<void> {
    const row = await this.currentClaim(this.options.database, claim).first(
      'entity_id',
    );
    if (!row) {
      throw new StaleProcessingError(`Stale processing result for ${claim.id}`);
    }
  }

  private async updateProcessingState(
    txOpaque: Transaction,
    claim: ProcessingClaim,
    changes: Knex.DbRecord<DbRefreshStateRow>,
  ): Promise<void> {
    const updated = await this.currentClaim(
      txOpaque as Knex.Transaction,
      claim,
    ).update(changes);
    if (updated === 0) {
      throw new StaleProcessingError(
        `Conflicting write of processing result for ${claim.id} with location key '${claim.locationKey}'`,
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
    const sqlite = knex.client.config.client.includes('sqlite3');
    const mysql = knex.client.config.client.includes('mysql');
    const nextUpdateAt = (tx: Knex) => {
      if (sqlite) {
        return tx.raw(`datetime('now', ?)`, [`${interval} seconds`]);
      } else if (mysql) {
        return tx.raw(`now() + interval ${interval} second`);
      }
      return tx.raw(`now() + interval '${interval} seconds'`);
    };

    // Periodic claims must not invalidate slower runs over the same input.
    // Read the revision as text to preserve BIGINT precision across drivers.
    const run = async (tx: Knex | Knex.Transaction) => {
      const items: (DbRefreshStateRow & { claimed_revision: string })[] =
        await tx('refresh_state')
          .select([
            'entity_id',
            'entity_ref',
            'unprocessed_entity',
            'result_hash',
            'cache',
            'errors',
            'location_key',
            'next_update_at',
            tx.raw(
              `cast(processing_revision as ${
                mysql ? 'char' : 'text'
              }) as claimed_revision`,
            ),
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
              'entity_id',
              items.map(i => i.entity_id),
            ),
          )
          .update({ next_update_at: nextUpdateAt(tx) });
      }

      return items;
    };

    const items = knex.isTransaction
      ? await run(knex)
      : await knex.transaction(run);

    return {
      items: items.map(
        i =>
          ({
            id: i.entity_id,
            processingRevision: i.claimed_revision,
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

  async listParents(options: ListParentsOptions): Promise<ListParentsResult> {
    const rows = await this.options
      .database('refresh_state as child')
      .leftJoin('refresh_state as parent', function joinParent() {
        this.on('parent.entity_id', 'child.source_key').andOnVal(
          'child.source_type',
          'entity',
        );
      })
      .whereIn('child.entity_ref', options.entityRefs)
      .where('child.orphan', false)
      .select(
        'child.entity_ref as target_entity_ref',
        'parent.entity_ref as source_entity_ref',
      );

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
}
