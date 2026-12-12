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
import { CatalogEntityChangesConsumer } from '@backstage/plugin-catalog-node/alpha';
import { Knex } from 'knex';
import {
  generationAsText,
  readGenerationChanges,
  readGenerationCounter,
} from '../../database/operations/changes/readGenerationChanges';
import { DbCatalogGenerationCursorsRow } from '../../database/tables';

/**
 * Hands out catalog entity changes to a consumer, in batches.
 *
 * @remarks
 *
 * The consumer's position is kept in an internal table that no API exposes,
 * under a name derived from its ID. Each run hands out batches until it has
 * caught up, and moves the position after each batch has been consumed, so
 * delivery is at least once. The first run starts from the latest change,
 * without handing out existing entities.
 *
 * Runs are meant to be scheduled so that only one runs at a time for each
 * consumer. As a safeguard, the position only moves if it hasn't moved since
 * it was read, and a run that finds that it has, stops.
 */
export class EntityChangesConsumerRunner {
  readonly #knex: Knex;
  readonly #logger: LoggerService;
  readonly #consumer: CatalogEntityChangesConsumer;
  readonly #cursorName: string;
  readonly #batchSize: number;
  readonly #maxBatchesPerRun: number;

  constructor(options: {
    knex: Knex;
    logger: LoggerService;
    consumer: CatalogEntityChangesConsumer;
    batchSize?: number;
    maxBatchesPerRun?: number;
  }) {
    this.#knex = options.knex;
    this.#logger = options.logger;
    this.#consumer = options.consumer;
    this.#cursorName = `consumer:${options.consumer.id}`;
    this.#batchSize = options.batchSize ?? 500;
    this.#maxBatchesPerRun = options.maxBatchesPerRun ?? 100;
  }

  async run(signal: AbortSignal): Promise<void> {
    let position = await this.#readOrCreatePosition();

    for (let batch = 0; batch < this.#maxBatchesPerRun; ++batch) {
      if (signal.aborted) {
        return;
      }

      const { changes, nextGeneration, caughtUp } = await readGenerationChanges(
        this.#knex,
        {
          afterGeneration: position,
          limit: this.#batchSize,
        },
      );

      if (changes.length > 0) {
        await this.#consumer.consume(
          { entityRefs: [...new Set(changes.map(c => c.entityRef))] },
          { signal },
        );
      }

      if (nextGeneration !== position) {
        const updated = await this.#knex<DbCatalogGenerationCursorsRow>(
          'catalog_generation_cursors',
        )
          .where({ name: this.#cursorName, generation: position })
          .update({
            generation: nextGeneration,
            updated_at: this.#knex.fn.now(),
          });
        if (updated !== 1) {
          this.#logger.warn(
            `Stopped handing out entity changes to '${
              this.#consumer.id
            }', since another run moved its position`,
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
        .where('name', this.#cursorName)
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
        name: this.#cursorName,
        generation: await readGenerationCounter(this.#knex),
      })
      .onConflict('name')
      .ignore();

    const created = await read();
    if (created === undefined) {
      throw new Error(
        `Failed to create the entity changes position for '${
          this.#consumer.id
        }'`,
      );
    }
    return created;
  }
}
