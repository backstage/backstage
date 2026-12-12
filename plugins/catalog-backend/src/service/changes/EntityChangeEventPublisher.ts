/*
 * Copyright 2026 The Backstage Authors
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

import { LoggerService } from '@backstage/backend-plugin-api';
import { EventsService } from '@backstage/plugin-events-node';
import { Knex } from 'knex';
import { CATALOG_ENTITY_CHANGES_TOPIC } from '../../constants';
import {
  generationAsText,
  readGenerationChanges,
  readGenerationCounter,
} from '../../database/operations/changes/readGenerationChanges';
import { DbCatalogGenerationCursorsRow } from '../../database/tables';

const CURSOR_NAME = 'entity-change-events';

/**
 * The payload of each event on the entity changes topic.
 */
export type EntityChangeEventPayload = {
  entityRef: string;
  /**
   * The publication generation of the change. Within one catalog it only
   * grows, so receivers can use it to ignore duplicates and stale changes.
   */
  generation: string;
  /** True if the entity was deleted. */
  deleted: boolean;
};

/**
 * Publishes catalog entity changes to the events service.
 *
 * @remarks
 *
 * The position is kept in an internal table that no API exposes. Each run
 * publishes batches until it has caught up, and moves the position after each
 * batch has been published, so delivery is at least once. The first run
 * starts from the current position of the catalog, without publishing the
 * existing entities.
 *
 * Runs are meant to be scheduled so that only one runs at a time. As a
 * safeguard, the position only moves if it hasn't moved since it was read,
 * and a run that finds that it has, stops.
 */
export class EntityChangeEventPublisher {
  readonly #knex: Knex;
  readonly #events: EventsService;
  readonly #logger: LoggerService;
  readonly #batchSize: number;
  readonly #maxBatchesPerRun: number;

  constructor(options: {
    knex: Knex;
    events: EventsService;
    logger: LoggerService;
    batchSize?: number;
    maxBatchesPerRun?: number;
  }) {
    this.#knex = options.knex;
    this.#events = options.events;
    this.#logger = options.logger;
    this.#batchSize = options.batchSize ?? 500;
    this.#maxBatchesPerRun = options.maxBatchesPerRun ?? 100;
  }

  async run(): Promise<void> {
    let position = await this.#readOrCreatePosition();

    for (let batch = 0; batch < this.#maxBatchesPerRun; ++batch) {
      const { changes, nextGeneration, caughtUp } = await readGenerationChanges(
        this.#knex,
        {
          afterGeneration: position,
          limit: this.#batchSize,
        },
      );

      await Promise.all(
        changes.map(change =>
          this.#events.publish({
            topic: CATALOG_ENTITY_CHANGES_TOPIC,
            eventPayload: {
              entityRef: change.entityRef,
              generation: change.generation,
              deleted: change.deleted,
            } satisfies EntityChangeEventPayload,
          }),
        ),
      );

      if (nextGeneration !== position) {
        const updated = await this.#knex<DbCatalogGenerationCursorsRow>(
          'catalog_generation_cursors',
        )
          .where({ name: CURSOR_NAME, generation: position })
          .update({
            generation: nextGeneration,
            updated_at: this.#knex.fn.now(),
          });
        if (updated !== 1) {
          this.#logger.warn(
            'Stopped publishing entity changes, since another run moved the position',
          );
          return;
        }
        position = nextGeneration;
      }

      if (caughtUp) {
        return;
      }
    }
  }

  async #readOrCreatePosition(): Promise<string> {
    const read = async () => {
      const row = await this.#knex<DbCatalogGenerationCursorsRow>(
        'catalog_generation_cursors',
      )
        .where('name', CURSOR_NAME)
        .select({ generation: generationAsText(this.#knex, 'generation') })
        .first();
      return row ? String(row.generation) : undefined;
    };

    const existing = await read();
    if (existing !== undefined) {
      return existing;
    }

    await this.#knex<DbCatalogGenerationCursorsRow>(
      'catalog_generation_cursors',
    )
      .insert({
        name: CURSOR_NAME,
        generation: await readGenerationCounter(this.#knex),
      })
      .onConflict('name')
      .ignore();

    const created = await read();
    if (created === undefined) {
      throw new Error('Failed to create the entity change events position');
    }
    return created;
  }
}
