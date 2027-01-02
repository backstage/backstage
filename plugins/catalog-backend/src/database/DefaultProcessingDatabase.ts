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
import { ProcessingIntervalFunction } from '../processing/refresh';
import { rethrowError } from './conversion';
import { initDatabaseMetrics } from './metrics';
import { DbRefreshKeysRow, DbRelationsRow } from './tables';
import {
  GetProcessableEntitiesResult,
  ProcessingClaim,
  ProcessingDatabase,
  Transaction,
  UpdateEntityCacheOptions,
  UpdateProcessedEntityErrorsOptions,
  UpdateProcessedEntityOptions,
} from './types';
import { markForStitching } from './operations/stitcher/markForStitching';
import { writeBucket } from './operations/refreshState/writeBucket';
import { getProcessableEntities } from './operations/refreshState/getProcessableEntities';
import {
  assertProcessingClaim,
  updateProcessingState,
} from './operations/refreshState/processingClaim';
import { generateTargetKey, prepareDeferredEntity } from './util';
import {
  syncRelations,
  SyncRelationsResult,
} from './operations/relations/syncRelations';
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
    metrics: MetricsService;
  };

  constructor(options: {
    database: Knex;
    logger: LoggerService;
    refreshInterval: ProcessingIntervalFunction;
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
    await updateProcessingState({
      tx,
      claim: options,
      changes: {
        // MySQL evaluates assignments left to right. Inspect the old value
        // before replacing it, preserving null for already-processed legacy rows.
        ready_at: tx.raw(
          'CASE WHEN processed_entity IS NULL THEN CURRENT_TIMESTAMP ELSE ready_at END',
        ),
        processed_entity: JSON.stringify(processedEntity),
        result_hash: resultHash,
        errors,
      },
    });
    const sourceEntityRef = stringifyEntityRef(processedEntity);

    const items = Array.from(deferredEntities, ([ref, item]) =>
      prepareDeferredEntity(ref, item),
    );
    const entityRefs = new Set([sourceEntityRef]);
    const rejected = await writeBucket(
      tx,
      { type: 'entity', key: id, ref: sourceEntityRef, stitchRefs: entityRefs },
      { type: 'full', items },
    );
    for (const {
      item: { entityRef },
      reason,
    } of rejected) {
      this.options.logger.warn(
        `Parent ${sourceEntityRef} cannot emit ${entityRef}: ${
          reason === 'cycle'
            ? 'cycle detected'
            : 'maximum ancestry depth exceeded'
        }`,
      );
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

    // Take queue locks only after all candidate, relation and key writes.
    for (const relation of relationsResult.deleted) {
      entityRefs.add(relation.source_entity_ref);
    }
    for (const relation of relationsResult.inserted) {
      entityRefs.add(relation.source_entity_ref);
    }
    await markForStitching({ knex: tx, entityRefs });

    return {
      relationsChange: relationsResult,
    };
  }

  async updateProcessedEntityErrors(
    txOpaque: Transaction,
    options: UpdateProcessedEntityErrorsOptions,
  ): Promise<void> {
    await updateProcessingState({
      tx: txOpaque as Knex.Transaction,
      claim: options,
      changes: {
        errors: options.errors,
        result_hash: options.resultHash,
      },
    });
  }

  async updateEntityCache(
    txOpaque: Transaction,
    options: UpdateEntityCacheOptions,
  ): Promise<void> {
    await updateProcessingState({
      tx: txOpaque as Knex.Transaction,
      claim: options,
      changes: {
        cache: JSON.stringify(options.state ?? {}),
      },
    });
  }

  async assertProcessingClaim(claim: ProcessingClaim): Promise<void> {
    await assertProcessingClaim({ knex: this.options.database, claim });
  }

  async getProcessableEntities(
    maybeTx: Transaction | Knex,
    request: { processBatchSize: number },
  ): Promise<GetProcessableEntitiesResult> {
    return getProcessableEntities({
      knex: maybeTx as Knex.Transaction | Knex,
      processBatchSize: request.processBatchSize,
      intervalSeconds: this.options.refreshInterval(),
    });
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
