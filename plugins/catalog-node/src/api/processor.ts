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

import { Entity } from '@backstage/catalog-model';
import { JsonValue } from '@backstage/types';
import { EntityRelationSpec } from './common';
import { LocationSpec } from '@backstage/plugin-catalog-common';

/**
 * @public
 */
export type CatalogProcessor = {
  /**
   * A unique identifier for the Catalog Processor.
   */
  getProcessorName(): string;

  /**
   * Reads the contents of a location.
   *
   * @param location - The location to read
   * @param optional - Whether a missing target should trigger an error
   * @param emit - A sink for items resulting from the read
   * @param parser - A parser, that is able to take the raw catalog descriptor
   *               data and turn it into the actual result pieces.
   * @param cache - A cache for storing values local to this processor and the current entity.
   * @param signal - An optional signal that is aborted, with an error
   *   describing the timeout as its reason, when the configured processing
   *   deadline expires. Implementations should observe the signal and stop
   *   their work as soon as possible. If an implementation cannot complete
   *   after the signal is aborted, it must reject/throw rather than return
   *   partially produced output as a successful result; a run that settles
   *   after being aborted is treated as failed and its output is discarded.
   *   The signal is cooperative and cannot forcibly terminate work that does
   *   not observe it.
   * @returns True if handled by this processor, false otherwise
   */
  readLocation?(
    location: LocationSpec,
    optional: boolean,
    emit: CatalogProcessorEmit,
    parser: CatalogProcessorParser,
    cache: CatalogProcessorCache,
    signal?: AbortSignal,
  ): Promise<boolean>;

  /**
   * Pre-processes an emitted entity, after it has been emitted but before it
   * has been validated.
   *
   * This type of processing usually involves enriching the entity with
   * additional data, and the input entity may actually still be incomplete
   * when the processor is invoked.
   *
   * @param entity - The (possibly partial) entity to process
   * @param location - The location that the entity came from
   * @param emit - A sink for auxiliary items resulting from the processing
   * @param originLocation - The location that the entity originally came from.
   *   While location resolves to the direct parent location, originLocation
   *   tells which location was used to start the ingestion loop.
   * @param cache - A cache for storing values local to this processor and the current entity.
   * @param signal - An optional signal that is aborted, with an error
   *   describing the timeout as its reason, when the configured processing
   *   deadline expires. Implementations should observe the signal and stop
   *   their work as soon as possible. If an implementation cannot complete
   *   after the signal is aborted, it must reject/throw rather than return
   *   partially produced output as a successful result; a run that settles
   *   after being aborted is treated as failed and its output is discarded.
   *   The signal is cooperative and cannot forcibly terminate work that does
   *   not observe it.
   * @returns The same entity or a modified version of it
   */
  preProcessEntity?(
    entity: Entity,
    location: LocationSpec,
    emit: CatalogProcessorEmit,
    originLocation: LocationSpec,
    cache: CatalogProcessorCache,
    signal?: AbortSignal,
  ): Promise<Entity>;

  /**
   * Validates the entity as a known entity kind, after it has been pre-
   * processed and has passed through basic overall validation.
   *
   * @param entity - The entity to validate
   * @returns Resolves to true, if the entity was of a kind that was known and
   *   handled by this processor, and was found to be valid. Resolves to false,
   *   if the entity was not of a kind that was known by this processor.
   *   Rejects to an Error describing the problem, if the entity was of a kind
   *   that was known by this processor and was not valid.
   * @param signal - An optional signal that is aborted, with an error
   *   describing the timeout as its reason, when the configured processing
   *   deadline expires. Implementations should observe the signal and stop
   *   their work as soon as possible. If an implementation cannot complete
   *   after the signal is aborted, it must reject/throw rather than return
   *   partially produced output as a successful result; a run that settles
   *   after being aborted is treated as failed and its output is discarded.
   *   The signal is cooperative and cannot forcibly terminate work that does
   *   not observe it.
   */
  validateEntityKind?(entity: Entity, signal?: AbortSignal): Promise<boolean>;

  /**
   * Post-processes an emitted entity, after it has been validated.
   *
   * @param entity - The entity to process
   * @param location - The location that the entity came from
   * @param emit - A sink for auxiliary items resulting from the processing
   * @param cache - A cache for storing values local to this processor and the current entity.
   * @param signal - An optional signal that is aborted, with an error
   *   describing the timeout as its reason, when the configured processing
   *   deadline expires. Implementations should observe the signal and stop
   *   their work as soon as possible. If an implementation cannot complete
   *   after the signal is aborted, it must reject/throw rather than return
   *   partially produced output as a successful result; a run that settles
   *   after being aborted is treated as failed and its output is discarded.
   *   The signal is cooperative and cannot forcibly terminate work that does
   *   not observe it.
   * @returns The same entity or a modified version of it
   */
  postProcessEntity?(
    entity: Entity,
    location: LocationSpec,
    emit: CatalogProcessorEmit,
    cache: CatalogProcessorCache,
    signal?: AbortSignal,
  ): Promise<Entity>;

  /**
   * Returns a processor priority, which is used to determine the order in which
   * processors are run. The default priority is 20, and lower value means
   * that the processor runs earlier.
   * @returns A number representing the priority of the processor.
   */
  getPriority?(): number;
};

/**
 * A parser, that is able to take the raw catalog descriptor data and turn it
 * into the actual result pieces. The default implementation performs a YAML
 * document parsing.
 * @public
 */
export type CatalogProcessorParser = (options: {
  data: Buffer;
  location: LocationSpec;
}) => AsyncIterable<CatalogProcessorResult>;

/**
 * A cache for storing data during processing.
 *
 * The values stored in the cache are always local to each processor, meaning
 * no processor can see cache values from other processors.
 *
 * The cache instance provided to the CatalogProcessor is also scoped to the
 * entity being processed, meaning that each processor run can't see cache
 * values from processing runs for other entities.
 *
 * Values that are set during a processing run will only be visible in the directly
 * following run. The cache will be overwritten every run unless no new cache items
 * are written, in which case the existing values remain in the cache.
 *
 * @public
 */
export interface CatalogProcessorCache {
  /**
   * Retrieve a value from the cache.
   */
  get<ItemType extends JsonValue>(key: string): Promise<ItemType | undefined>;

  /**
   * Store a value in the cache.
   */
  set<ItemType extends JsonValue>(key: string, value: ItemType): Promise<void>;
}

/** @public */
export type CatalogProcessorEmit = (generated: CatalogProcessorResult) => void;

/** @public */
export type CatalogProcessorLocationResult = {
  type: 'location';
  location: LocationSpec;
};

/** @public */
export type CatalogProcessorEntityResult = {
  type: 'entity';
  entity: Entity;
  location: LocationSpec;
  locationKey?: string | null;
};

/** @public */
export type CatalogProcessorRelationResult = {
  type: 'relation';
  relation: EntityRelationSpec;
};

/** @public */
export type CatalogProcessorErrorResult = {
  type: 'error';
  error: Error;
  location: LocationSpec;
};

/** @public */
export type CatalogProcessorRefreshKeysResult = {
  type: 'refresh';
  key: string;
};

/** @public */
export type CatalogProcessorResult =
  | CatalogProcessorLocationResult
  | CatalogProcessorEntityResult
  | CatalogProcessorRelationResult
  | CatalogProcessorErrorResult
  | CatalogProcessorRefreshKeysResult;
