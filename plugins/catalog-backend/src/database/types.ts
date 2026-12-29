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

import { Entity } from '@backstage/catalog-model';
import { JsonObject } from '@backstage/types';
import { ConflictError } from '@backstage/errors';
import { DateTime } from 'luxon';
import {
  EntityRelationSpec,
  DeferredEntity,
} from '@backstage/plugin-catalog-node';
import { SyncRelationsResult } from './operations/relations/syncRelations';
import { RefreshKeyData } from '../processing/types';
import { Knex } from 'knex';

/**
 * An abstraction for transactions of the underlying database technology.
 */
export type Transaction = {
  rollback(): Promise<unknown>;
};

export class StaleProcessingError extends ConflictError {}

export type ProcessingClaim = {
  id: string;
  /** Exact BIGINT value claimed by this worker, independent of driver number handling. */
  processingRevision: string;
  locationKey?: string;
};

export type UpdateProcessedEntityOptions = ProcessingClaim & {
  processedEntity: Entity;
  resultHash: string;
  errors?: string;
  relations: EntityRelationSpec[];
  deferredEntities: DeferredEntity[];
  refreshKeys: RefreshKeyData[];
};

export type UpdateEntityCacheOptions = ProcessingClaim & {
  state?: JsonObject;
};

export type UpdateProcessedEntityErrorsOptions = ProcessingClaim & {
  errors?: string;
  resultHash: string;
};

export type RefreshStateItem = ProcessingClaim & {
  entityRef: string;
  unprocessedEntity: Entity;
  resultHash: string;
  nextUpdateAt: DateTime;
  state?: JsonObject;
  errors?: string;
};

export type GetProcessableEntitiesResult = {
  items: RefreshStateItem[];
};

export type PreparedDeferredEntity = {
  deferred: DeferredEntity;
  entityRef: string;
  hash: string;
};

export type PrepareUnprocessedEntitiesOptions =
  | {
      sourceKey: string;
      items: DeferredEntity[];
      type: 'full';
    }
  | {
      sourceKey: string;
      added: DeferredEntity[];
      removed: (DeferredEntity | { entityRef: string; locationKey?: string })[];
      type: 'delta';
    };

export type ReplaceUnprocessedEntitiesOptions =
  | {
      sourceKey: string;
      items: DeferredEntity[];
      preparedItems?: PreparedDeferredEntity[];
      type: 'full';
    }
  | {
      sourceKey: string;
      added: DeferredEntity[];
      removed: { entityRef: string; locationKey?: string }[];
      preparedItems?: PreparedDeferredEntity[];
      type: 'delta';
    };

export type RefreshByKeyOptions = {
  keys: string[];
};

export type RefreshOptions = {
  entityRef: string;
};

export type ListAncestorsOptions = {
  entityRef: string;
};

export type ListAncestorsResult = {
  entityRefs: string[];
};

export type ListParentsOptions = {
  entityRefs: string[];
};

export type ListParentsResult = {
  entityRefs: string[];
  /** Requested refs with no incoming reference from a provider or parent. */
  unreferencedRefs: Set<string>;
};

/**
 * The database abstraction layer for Entity Processor interactions.
 */
export interface ProcessingDatabase {
  transaction<T>(fn: (tx: Transaction) => Promise<T>): Promise<T>;

  assertProcessingClaim(claim: ProcessingClaim): Promise<void>;

  getProcessableEntities(
    txOpaque: Transaction | Knex,
    request: { processBatchSize: number },
  ): Promise<GetProcessableEntitiesResult>;

  /**
   * Updates a processed entity.
   *
   * Any deferred entities are added at the front of the processing queue for
   * immediate processing, meaning this should only be called when the entity has changes.
   */
  updateProcessedEntity(
    txOpaque: Transaction,
    options: UpdateProcessedEntityOptions,
  ): Promise<{ relationsChange: SyncRelationsResult }>;

  /**
   * Updates the cache associated with an entity.
   */
  updateEntityCache(
    txOpaque: Transaction,
    options: UpdateEntityCacheOptions,
  ): Promise<void>;

  /**
   * Updates only the errors of a processed entity
   */
  updateProcessedEntityErrors(
    txOpaque: Transaction,
    options: UpdateProcessedEntityErrorsOptions,
  ): Promise<void>;

  listParents(options: ListParentsOptions): Promise<ListParentsResult>;

  /** Checks whether any of the given refs are absent from refresh state. */
  hasMissingEntities(entityRefs: ReadonlySet<string>): Promise<boolean>;

  /** Requests a stitch if a published orphan annotation is stale. */
  repairOrphanAnnotation(entityRef: string): Promise<void>;
}

/**
 * The database abstraction layer for Entity Provider interactions.
 */
export interface ProviderDatabase {
  transaction<T>(fn: (tx: Transaction) => Promise<T>): Promise<T>;

  /**
   * Performs CPU-intensive mutation preparation before opening a transaction.
   */
  prepareUnprocessedEntities(
    options: PrepareUnprocessedEntitiesOptions,
  ): Promise<ReplaceUnprocessedEntitiesOptions>;

  /**
   * Add unprocessed entities to the front of the processing queue using a mutation.
   */
  replaceUnprocessedEntities(
    txOpaque: Transaction,
    options: ReplaceUnprocessedEntitiesOptions,
  ): Promise<void>;

  /**
   * Schedules a refresh for every entity that has a matching set of refresh key stored for it.
   */
  refreshByRefreshKeys(
    txOpaque: Transaction,
    options: RefreshByKeyOptions,
  ): Promise<void>;

  /**
   * List the names of all the entity providers that have references in the provider database.
   */
  listReferenceSourceKeys(txOpaque: Transaction): Promise<string[]>;
}

// TODO(Rugvip): This is only partial for now
/**
 * The database abstraction layer for catalog access.
 */
export interface CatalogDatabase {
  transaction<T>(fn: (tx: Transaction) => Promise<T>): Promise<T>;

  /**
   * Lists all ancestors of a given entityRef.
   *
   * The returned list is ordered from the most immediate ancestor to the most distant one.
   */
  listAncestors(
    txOpaque: Transaction,
    options: ListAncestorsOptions,
  ): Promise<ListAncestorsResult>;

  /**
   * Schedules a refresh of a given entityRef.
   */
  refresh(txOpaque: Transaction, options: RefreshOptions): Promise<void>;
}
