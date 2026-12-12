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
import { durationToMilliseconds, HumanDuration } from '@backstage/types';
import { Knex } from 'knex';
import {
  advanceGenerationCursor,
  ensureGenerationCursor,
  readGenerationCursor,
} from '../../database/operations/changes/generationCursors';
import { readGenerationChanges } from '../../database/operations/changes/readGenerationChanges';

/**
 * Hands out catalog entity changes to a consumer, in batches.
 *
 * @remarks
 *
 * The consumer's position is kept in an internal table that no API exposes,
 * under a name derived from its ID. The position is created at startup, at
 * the latest change, so existing entities aren't handed out. Each batch moves
 * the position only after it has been consumed, so delivery is at least once.
 *
 * Runs are scheduled so that one instance runs a consumer at a time. The
 * scheduler's lock expires at the task timeout, after which another instance
 * can start a run, so a run voluntarily stops starting batches after its time
 * budget, well before that. The run's signal is only for unusual
 * circumstances: it aborts at the timeout, at shutdown, or when another
 * instance has taken over. The run then gives up on any call in progress and
 * throws, which the scheduler reports based on why it aborted.
 *
 * A consumer that ignores the signal can keep working after its run has given
 * up, so its work can overlap with a later run. The position stays safe: it
 * only moves if it hasn't moved since it was read, and a run that finds that
 * it has, stops.
 */
export class EntityChangesConsumerRunner {
  readonly #knex: Knex;
  readonly #logger: LoggerService;
  readonly #consumer: CatalogEntityChangesConsumer;
  readonly #cursorName: string;
  readonly #batchSize: number;
  readonly #runBudgetMs: number;

  constructor(options: {
    knex: Knex;
    logger: LoggerService;
    consumer: CatalogEntityChangesConsumer;
    batchSize?: number;
    /** How long a run keeps starting new batches. */
    runBudget?: HumanDuration;
  }) {
    this.#knex = options.knex;
    this.#logger = options.logger;
    this.#consumer = options.consumer;
    this.#cursorName = `consumer:${options.consumer.id}`;
    this.#batchSize = options.batchSize ?? 500;
    this.#runBudgetMs = durationToMilliseconds(
      options.runBudget ?? { minutes: 1 },
    );
  }

  /**
   * Creates the consumer's position if it doesn't exist yet. Call before the
   * first run.
   */
  async start(): Promise<void> {
    await ensureGenerationCursor(this.#knex, this.#cursorName);
  }

  async run(signal: AbortSignal): Promise<void> {
    const startedAt = Date.now();
    let position = await readGenerationCursor(this.#knex, this.#cursorName);
    if (position === undefined) {
      throw new Error(
        `The entity changes position for '${this.#consumer.id}' is missing`,
      );
    }

    for (;;) {
      const { changes, nextGeneration, caughtUp } = await readGenerationChanges(
        this.#knex,
        { afterGeneration: position, limit: this.#batchSize },
      );

      if (changes.length > 0) {
        // Checked right before the call, since the run can be aborted while
        // reading
        signal.throwIfAborted();
        await this.#consume(
          [...new Set(changes.map(c => c.entityRef))],
          signal,
        );
      }

      if (nextGeneration !== position) {
        const advanced = await advanceGenerationCursor(this.#knex, {
          name: this.#cursorName,
          from: position,
          to: nextGeneration,
        });
        if (!advanced) {
          this.#logger.warn(
            `Stopped handing out entity changes to '${
              this.#consumer.id
            }', since another run moved its position`,
          );
          return;
        }
        position = nextGeneration;
      }

      if (caughtUp || Date.now() - startedAt >= this.#runBudgetMs) {
        return;
      }
    }
  }

  /**
   * Calls the consumer, and gives up when the run's signal aborts, even if
   * the consumer doesn't stop.
   */
  async #consume(entityRefs: string[], signal: AbortSignal): Promise<void> {
    let onAbort: (() => void) | undefined;
    const aborted = new Promise<never>((_, reject) => {
      onAbort = () => reject(signal.reason);
      signal.addEventListener('abort', onAbort, { once: true });
    });
    // The signal can abort just after the call finished, when nothing waits
    // for this any more
    aborted.catch(() => {});
    // Also turns a consumer that throws synchronously into a rejection
    const consumed = Promise.resolve().then(() =>
      this.#consumer.consume({ entityRefs }, { signal }),
    );
    // A call that is given up on can still fail later, which is then ignored
    consumed.catch(() => {});
    try {
      await Promise.race([consumed, aborted]);
    } finally {
      signal.removeEventListener('abort', onAbort!);
    }
  }
}
