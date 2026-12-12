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
import { setTimeout as sleep } from 'node:timers/promises';
import {
  advanceGenerationCursor,
  ensureGenerationCursor,
  readGenerationCursor,
  recordGenerationCursorFailure,
  resetGenerationCursorFailures,
} from '../../database/operations/changes/generationCursors';
import { readGenerationChanges } from '../../database/operations/changes/readGenerationChanges';

/**
 * How long a run waits before reading, after the given number of failures in
 * a row. The longest wait plus the run's time budget stays well within the
 * task timeout.
 */
const DEFAULT_BACKOFF: HumanDuration[] = [
  { seconds: 1 },
  { seconds: 2 },
  { seconds: 5 },
  { seconds: 10 },
  { seconds: 30 },
  { minutes: 1 },
  { minutes: 2 },
];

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
 * When a call to the consumer fails, the error is rethrown for the scheduler
 * to report, and the failure is counted on the position. Each run first waits
 * according to how many times in a row the consumer has failed, so that a
 * consumer that keeps failing is retried less and less often. Aborts aren't
 * counted as failures.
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
  readonly #backoffMs: number[];

  constructor(options: {
    knex: Knex;
    logger: LoggerService;
    consumer: CatalogEntityChangesConsumer;
    batchSize?: number;
    /** How long a run keeps starting new batches. */
    runBudget?: HumanDuration;
    /** How long to wait before a run, after 1, 2, ... failures in a row. */
    backoff?: HumanDuration[];
  }) {
    this.#knex = options.knex;
    this.#logger = options.logger;
    this.#consumer = options.consumer;
    this.#cursorName = `consumer:${options.consumer.id}`;
    this.#batchSize = options.batchSize ?? 500;
    this.#runBudgetMs = durationToMilliseconds(
      options.runBudget ?? { minutes: 1 },
    );
    this.#backoffMs = (options.backoff ?? DEFAULT_BACKOFF).map(
      durationToMilliseconds,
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
    const cursor = await readGenerationCursor(this.#knex, this.#cursorName);
    if (cursor === undefined) {
      throw new Error(
        `The entity changes position for '${this.#consumer.id}' is missing`,
      );
    }
    let position = cursor.generation;
    let failing = cursor.failureCount > 0;

    if (failing) {
      const index = Math.min(cursor.failureCount, this.#backoffMs.length) - 1;
      // Rejects if the run is aborted while waiting
      await sleep(this.#backoffMs[index], undefined, { signal });
    }

    const startedAt = Date.now();

    for (;;) {
      const { changes, nextGeneration, caughtUp } = await readGenerationChanges(
        this.#knex,
        { afterGeneration: position, limit: this.#batchSize },
      );

      if (changes.length > 0) {
        // Checked right before the call, since the run can be aborted while
        // reading
        signal.throwIfAborted();
        try {
          await this.#consume(
            [...new Set(changes.map(c => c.entityRef))],
            signal,
          );
        } catch (error) {
          if (!signal.aborted) {
            // Keeps the consumer's error, if the failure can't be recorded
            await recordGenerationCursorFailure(
              this.#knex,
              this.#cursorName,
            ).catch(recordError =>
              this.#logger.warn(
                `Failed to record a failure of entity changes consumer '${
                  this.#consumer.id
                }'`,
                recordError,
              ),
            );
          }
          throw error;
        }
        if (failing) {
          await resetGenerationCursorFailures(this.#knex, this.#cursorName);
          failing = false;
        }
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
