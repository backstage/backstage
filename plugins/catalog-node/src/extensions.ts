/*
 * Copyright 2022 The Backstage Authors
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

import { createExtensionPoint } from '@backstage/backend-plugin-api';
import { Entity, Validators } from '@backstage/catalog-model';
import { CatalogModelSource } from '@backstage/catalog-model/alpha';
import type {
  CatalogProcessor,
  CatalogProcessorParser,
  EntityProvider,
  LocationAnalyzer,
  PlaceholderResolver,
  ScmLocationAnalyzer,
} from '@backstage/plugin-catalog-node';

/**
 * @public
 */
export interface CatalogLocationsExtensionPoint {
  /**
   * Allows setting custom location types, such as showcased in: https://backstage.io/docs/features/software-catalog/external-integrations/#creating-a-catalog-data-reader-processor
   * @param locationTypes - List of location types to allow, default is "url" and "file"
   */
  setAllowedLocationTypes(locationTypes: Array<string>): void;
}

/**
 * @public
 */
export const catalogLocationsExtensionPoint =
  createExtensionPoint<CatalogLocationsExtensionPoint>({
    id: 'catalog.locations',
  });

/**
 * @public
 */
export interface CatalogProcessingExtensionPoint {
  /**
   * Adds entity processors. These are responsible for reading, parsing, and
   * processing entities before they are persisted in the catalog.
   *
   * This function also can replace a Default processor if the provided processor
   * matches the processor name.
   *
   * @param processors - One or more processors
   */
  addProcessor(
    ...processors: Array<CatalogProcessor | Array<CatalogProcessor>>
  ): void;

  /**
   * Adds or replaces entity providers. These are responsible for bootstrapping
   * the list of entities out of original data sources. For example, there is
   * one entity source for the config locations, and one for the database
   * stored locations. If you ingest entities out of a third party system, you
   * may want to implement that in terms of an entity provider as well.
   *
   * @param providers - One or more entity providers
   */
  addEntityProvider(
    ...providers: Array<EntityProvider | Array<EntityProvider>>
  ): void;

  /**
   * Adds, or overwrites, a handler for placeholders (e.g. $file) in entity
   * definition files.
   *
   * @param key - The key that identifies the placeholder, e.g. "file"
   * @param resolver - The resolver that gets values for this placeholder
   */
  addPlaceholderResolver(key: string, resolver: PlaceholderResolver): void;

  setOnProcessingErrorHandler(
    handler: (event: {
      unprocessedEntity: Entity;
      errors: Error[];
    }) => Promise<void> | void,
  ): void;
}

/** @alpha */
export interface CatalogModelExtensionPoint {
  /**
   * Sets the validator function to use for one or more special fields of an
   * entity. This is useful if the default rules for formatting of fields are
   * not sufficient.
   *
   * @param validators - The (subset of) validators to set
   */
  setFieldValidators(validators: Partial<Validators>): void;

  /**
   * Sets the entity data parser which is used to read raw data from locations.
   *
   * @param parser - Parser which will used to extract entities from raw data
   */
  setEntityDataParser(parser: CatalogProcessorParser): void;

  /**
   * Adds a catalog model source to be part of the compiled entity model.
   *
   * @param source - The model source to add
   */
  addModelSource(source: CatalogModelSource): void;
}

/**
 * @public
 */
export const catalogProcessingExtensionPoint =
  createExtensionPoint<CatalogProcessingExtensionPoint>({
    id: 'catalog.processing',
  });

/**
 * @public
 */
export interface CatalogAnalysisExtensionPoint {
  /**
   * Replaces the entire location analyzer with a new one.
   *
   * @remarks
   *
   * By providing a factory function you can access all the SCM analyzers that
   * have been added through `addScmLocationAnalyzer`. If you provide a
   * `LocationAnalyzer` directly, the SCM analyzers will be ignored.
   */
  setLocationAnalyzer(
    analyzerOrFactory:
      | LocationAnalyzer
      | ((options: {
          scmLocationAnalyzers: ScmLocationAnalyzer[];
        }) => Promise<{ locationAnalyzer: LocationAnalyzer }>),
  ): void;

  /**
   * Adds an analyzer for a specific SCM type to the default location analyzer.
   */
  addScmLocationAnalyzer(analyzer: ScmLocationAnalyzer): void;
}

/**
 * @public
 */
export const catalogAnalysisExtensionPoint =
  createExtensionPoint<CatalogAnalysisExtensionPoint>({
    id: 'catalog.analysis',
  });

/** @alpha */
export const catalogModelExtensionPoint =
  createExtensionPoint<CatalogModelExtensionPoint>({
    id: 'catalog.model',
  });

/**
 * A batch of catalog entity changes.
 *
 * @alpha
 */
export interface CatalogEntityChangesBatch {
  /**
   * The refs of entities that were created, updated or deleted. Read the
   * entities to find out their current state; an entity that isn't found was
   * deleted.
   */
  entityRefs: string[];
}

/**
 * Receives batches of catalog entity changes.
 *
 * @alpha
 */
export interface CatalogEntityChangesConsumer {
  /**
   * A unique ID for the consumer. The catalog keeps track of how far each
   * consumer has read under this ID, so changing it makes the consumer start
   * over from the latest change.
   */
  id: string;
  /**
   * Handles a batch of changes.
   *
   * @remarks
   *
   * Batches are handed out one at a time, normally by one instance of the
   * catalog at a time, and the next batch isn't handed out until the promise resolves.
   * If the promise rejects, the same changes are handed out again later, with
   * increasing delays while it keeps rejecting, so delivery is at least once, and a change can be delivered more than once.
   * The first batch starts from the latest change at the time the consumer
   * was first seen, so existing entities aren't delivered.
   *
   * The signal is only for unusual circumstances: it aborts when the catalog
   * shuts down, or when the call has taken so long that another instance may
   * take over. It's safe to just call `signal.throwIfAborted()`. When it
   * aborts, the catalog gives up on the call and hands out the same changes
   * again later, so a call that keeps going after that can overlap with later
   * calls.
   */
  consume(
    batch: CatalogEntityChangesBatch,
    options: { signal: AbortSignal },
  ): Promise<void>;
}

/**
 * @alpha
 */
export interface CatalogEntityChangesExtensionPoint {
  /**
   * Adds a consumer of catalog entity changes.
   */
  addConsumer(consumer: CatalogEntityChangesConsumer): void;
}

/**
 * Lets modules consume catalog entity changes.
 *
 * @alpha
 */
export const catalogEntityChangesExtensionPoint =
  createExtensionPoint<CatalogEntityChangesExtensionPoint>({
    id: 'catalog.entityChanges',
  });
