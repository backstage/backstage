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

import {
  ANNOTATION_LOCATION,
  Entity,
  stringifyEntityRef,
} from '@backstage/catalog-model';
import {
  InputError,
  serializeError,
  stringifyError,
  toError,
} from '@backstage/errors';
import { Hash } from 'node:crypto';
import stableStringify from 'fast-json-stable-stringify';
import { Knex } from 'knex';
import { trace } from '@opentelemetry/api';
import { ProcessingDatabase, RefreshStateItem } from '../database/types';
import { createCounterMetric, createSummaryMetric } from '../util/metrics';
import { CatalogProcessingOrchestrator, EntityProcessingResult } from './types';
import { startTaskPipeline } from './TaskPipeline';
import { Config, readDurationFromConfig } from '@backstage/config';
import { durationToMilliseconds } from '@backstage/types';
import {
  addEntityAttributes,
  TRACER_ID,
  withActiveSpan,
} from '../util/opentelemetry';
import { deleteOrphanedEntities } from '../database/operations/util/deleteOrphanedEntities';
import { markForStitching } from '../database/operations/stitcher/markForStitching';
import { createMissingStitchRepair } from '../database/operations/stitcher/repairMissingStitches';
import { EventsService } from '@backstage/plugin-events-node';
import { CATALOG_ERRORS_TOPIC } from '../constants';
import { retryOnDeadlock } from '../database/util';
import { LoggerService, SchedulerService } from '@backstage/backend-plugin-api';
import { MetricsService } from '@backstage/backend-plugin-api/alpha';

const CACHE_TTL = 5;

const tracer = trace.getTracer(TRACER_ID);

export type ProgressTracker = ReturnType<typeof progressTracker>;

const stableStringifyArray = (arr: any[]) => {
  const sorted = arr.map(stableStringify).sort();
  return `[${sorted.join(',')}]`;
};

// NOTE(freben): Perhaps surprisingly, this class does not implement the
// CatalogProcessingEngine type. That type is externally visible and its name is
// the way it is for historic reasons. This class has no particular reason to
// implement that precise interface; nowadays there are several different
// engines "hiding" behind the CatalogProcessingEngine interface, of which this
// is just one.
export class DefaultCatalogProcessingEngine {
  private readonly config: Config;
  private readonly scheduler: SchedulerService;
  private readonly logger: LoggerService;
  private readonly knex: Knex;
  private readonly processingDatabase: ProcessingDatabase;
  private readonly orchestrator: CatalogProcessingOrchestrator;
  private readonly createHash: () => Hash;
  private readonly pollingIntervalMs: number;
  private readonly orphanCleanupIntervalMs: number;
  private readonly processingTimeoutMs: number | undefined;
  private readonly processingTimeouts: ReturnType<
    MetricsService['createCounter']
  >;
  private readonly onProcessingError?: (event: {
    unprocessedEntity: Entity;
    errors: Error[];
  }) => Promise<void> | void;
  private readonly tracker: ProgressTracker;
  private readonly events: EventsService;

  private stopFunc?: () => void;

  constructor(options: {
    config: Config;
    scheduler: SchedulerService;
    logger: LoggerService;
    knex: Knex;
    processingDatabase: ProcessingDatabase;
    orchestrator: CatalogProcessingOrchestrator;
    createHash: () => Hash;
    pollingIntervalMs?: number;
    orphanCleanupIntervalMs?: number;
    onProcessingError?: (event: {
      unprocessedEntity: Entity;
      errors: Error[];
    }) => Promise<void> | void;
    tracker?: ProgressTracker;
    events: EventsService;
    metrics: MetricsService;
  }) {
    this.config = options.config;
    this.scheduler = options.scheduler;
    this.logger = options.logger;
    this.knex = options.knex;
    this.processingDatabase = options.processingDatabase;
    this.orchestrator = options.orchestrator;
    this.createHash = options.createHash;
    this.pollingIntervalMs = options.pollingIntervalMs ?? 1_000;
    this.orphanCleanupIntervalMs = options.orphanCleanupIntervalMs ?? 30_000;
    const processingTimeout = this.config.getOptional(
      'catalog.processingTimeout',
    );
    const configuredTimeoutMs =
      processingTimeout === undefined
        ? undefined
        : durationToMilliseconds(
            readDurationFromConfig(this.config, {
              key: 'catalog.processingTimeout',
            }),
          );
    if (
      configuredTimeoutMs !== undefined &&
      (!Number.isFinite(configuredTimeoutMs) ||
        configuredTimeoutMs <= 0 ||
        configuredTimeoutMs > 2_147_483_647)
    ) {
      throw new InputError(
        `Invalid catalog.processingTimeout: must be between 1 millisecond and 2147483647 milliseconds`,
      );
    }
    this.processingTimeoutMs = configuredTimeoutMs;
    this.processingTimeouts = options.metrics.createCounter(
      'catalog.processing.timeouts.count',
      {
        description:
          'Number of processing runs that exceeded the configured timeout',
      },
    );
    this.onProcessingError = options.onProcessingError;
    this.tracker = options.tracker ?? progressTracker(options.metrics);
    this.events = options.events;

    this.stopFunc = undefined;
  }

  async start() {
    if (this.stopFunc) {
      throw new Error('Processing engine is already started');
    }

    // A permanent integrity sweep; see createMissingStitchRepair.
    await this.scheduler.scheduleTask({
      id: 'catalog_repair_missing_stitches',
      scope: 'global',
      frequency: { minutes: 10 },
      timeout: { minutes: 2 },
      fn: createMissingStitchRepair({ knex: this.knex, logger: this.logger }),
    });
    const stopPipeline = this.startPipeline();
    const stopCleanup = this.startOrphanCleanup();

    this.stopFunc = () => {
      stopPipeline();
      stopCleanup();
    };
  }

  async stop() {
    if (this.stopFunc) {
      this.stopFunc();
      this.stopFunc = undefined;
    }
  }

  private startPipeline(): () => void {
    return startTaskPipeline<RefreshStateItem>({
      lowWatermark: 5,
      highWatermark: 10,
      pollingIntervalMs: this.pollingIntervalMs,
      loadTasks: async count => {
        try {
          const { items } = await this.processingDatabase.transaction(
            async tx => {
              return this.processingDatabase.getProcessableEntities(tx, {
                processBatchSize: count,
              });
            },
          );
          return items;
        } catch (error) {
          this.logger.warn('Failed to load processing items', error);
          return [];
        }
      },
      processTask: async item => {
        const abortController = new AbortController();
        let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
        let timeoutError: Error | undefined;
        if (this.processingTimeoutMs !== undefined) {
          timeoutHandle = setTimeout(() => {
            timeoutError = new Error(
              `Processing timed out after ${this.processingTimeoutMs}ms`,
            );
            this.logger.warn(
              `Processing of ${item.entityRef} timed out after ${this.processingTimeoutMs}ms; cancelling cooperatively. The processing slot is held until the work settles.`,
            );
            this.processingTimeouts.add(1);
            abortController.abort(timeoutError);
          }, this.processingTimeoutMs);
        }

        try {
          await withActiveSpan(tracer, 'ProcessingRun', async span => {
            const track = this.tracker.processStart(item, this.logger);
            addEntityAttributes(span, item.unprocessedEntity);

            try {
              const {
                id,
                state,
                unprocessedEntity,
                entityRef,
                locationKey,
                resultHash: previousResultHash,
              } = item;
              let result: EntityProcessingResult;
              try {
                result = await this.orchestrator.process({
                  entity: unprocessedEntity,
                  state,
                  signal: abortController.signal,
                });
              } finally {
                // The deadline applies to processor work only. Clear it as
                // soon as that work settles so that slower database writes do
                // not get reported as processing timeouts.
                if (timeoutHandle) {
                  clearTimeout(timeoutHandle);
                  timeoutHandle = undefined;
                }
              }

              // A processor that observes the abort and returns early instead
              // of throwing can settle with an incomplete, apparently
              // successful result. Never persist such partial output: treat
              // any run whose signal was aborted as failed, so that the
              // timeout error is recorded through the usual errors path and
              // previously persisted entities and relations stay untouched.
              if (abortController.signal.aborted) {
                const reason =
                  timeoutError ?? toError(abortController.signal.reason);
                const alreadyRecorded = result.errors.some(
                  error => error === reason || error.message === reason.message,
                );
                result = {
                  ok: false,
                  errors: alreadyRecorded
                    ? result.errors
                    : [...result.errors, reason],
                };
              }

              track.markProcessorsCompleted(result);

              if (result.ok) {
                const { ttl: _, ...stateWithoutTtl } = state ?? {};
                if (
                  stableStringify(stateWithoutTtl) !==
                  stableStringify(result.state)
                ) {
                  await this.processingDatabase.transaction(async tx => {
                    await this.processingDatabase.updateEntityCache(tx, {
                      id,
                      state: {
                        ttl: CACHE_TTL,
                        ...result.state,
                      },
                    });
                  });
                }
              } else {
                const maybeTtl = state?.ttl;
                const ttl = Number.isInteger(maybeTtl)
                  ? (maybeTtl as number)
                  : 0;
                await this.processingDatabase.transaction(async tx => {
                  await this.processingDatabase.updateEntityCache(tx, {
                    id,
                    state: ttl > 0 ? { ...state, ttl: ttl - 1 } : {},
                  });
                });
              }

              const location =
                unprocessedEntity?.metadata?.annotations?.[ANNOTATION_LOCATION];
              if (result.errors.length) {
                this.events.publish({
                  topic: CATALOG_ERRORS_TOPIC,
                  eventPayload: {
                    entity: entityRef,
                    location,
                    errors: result.errors,
                  },
                });
              }
              const errorsString = JSON.stringify(
                result.errors.map(e => serializeError(e)),
              );

              let hashBuilder = this.createHash().update(errorsString);
              let unreferencedChildren: Set<string> | undefined;

              if (result.ok) {
                const { entityRefs: parents, unreferencedRefs } =
                  await this.processingDatabase.transaction(tx =>
                    this.processingDatabase.listParents(tx, {
                      entityRefs: [
                        entityRef,
                        ...result.deferredEntities.map(e =>
                          stringifyEntityRef(e.entity),
                        ),
                      ],
                    }),
                  );
                unreferencedChildren = unreferencedRefs;
                unreferencedChildren.delete(entityRef);

                hashBuilder = hashBuilder
                  .update(stableStringify({ ...result.completedEntity }))
                  .update(stableStringifyArray([...result.deferredEntities]))
                  .update(stableStringifyArray([...result.relations]))
                  .update(stableStringifyArray([...result.refreshKeys]))
                  .update(stableStringifyArray([...parents]));
              }

              const resultHash = hashBuilder.digest('hex');
              // A location key conflict can leave a child orphaned. Deleting
              // that orphan doesn't change the list of parents, so an unchanged
              // result can still need to recreate the child.
              if (resultHash === previousResultHash) {
                const missingChildren =
                  unreferencedChildren?.size &&
                  (await this.processingDatabase.hasMissingEntities(
                    unreferencedChildren,
                  ));
                if (!missingChildren) {
                  track.markSuccessfulWithNoChanges();
                  return;
                }
              }

              // If the result was marked as not OK, it signals that some part of the
              // processing pipeline threw an exception. This can happen both as part of
              // non-catastrophic things such as due to validation errors, as well as if
              // something fatal happens inside the processing for other reasons. In any
              // case, this means we can't trust that anything in the output is okay. So
              // just store the errors and trigger a stitch so that they become visible to
              // the outside.
              if (!result.ok) {
                // notify the error listener if the entity can not be processed.
                Promise.resolve(undefined)
                  .then(() =>
                    this.onProcessingError?.({
                      unprocessedEntity,
                      errors: result.errors,
                    }),
                  )
                  .catch(error => {
                    this.logger.debug(
                      `Processing error listener threw an exception, ${stringifyError(
                        error,
                      )}`,
                    );
                  });

                await retryOnDeadlock(
                  () =>
                    this.processingDatabase.transaction(async tx => {
                      await this.processingDatabase.updateProcessedEntityErrors(
                        tx,
                        {
                          id,
                          errors: errorsString,
                          resultHash,
                        },
                      );
                      await markForStitching({
                        knex: tx as Knex.Transaction,
                        entityRefs: [stringifyEntityRef(unprocessedEntity)],
                      });
                    }),
                  this.knex,
                );

                track.markSuccessfulWithErrors();
                return;
              }

              result.completedEntity.metadata.uid = id;
              await retryOnDeadlock(
                () =>
                  this.processingDatabase.transaction(async tx => {
                    const { relationsChange } =
                      await this.processingDatabase.updateProcessedEntity(tx, {
                        id,
                        processedEntity: result.completedEntity,
                        resultHash,
                        errors: errorsString,
                        relations: result.relations,
                        deferredEntities: result.deferredEntities,
                        locationKey,
                        refreshKeys: result.refreshKeys,
                      });

                    // Only stitch entities whose relations actually changed.
                    // In steady state (no relation changes), this is just the
                    // entity itself — no unnecessary stitching of neighbors.
                    const setOfThingsToStitch = new Set<string>([
                      stringifyEntityRef(result.completedEntity),
                    ]);
                    for (const r of relationsChange.deleted) {
                      setOfThingsToStitch.add(r.source_entity_ref);
                    }
                    for (const r of relationsChange.inserted) {
                      setOfThingsToStitch.add(r.source_entity_ref);
                    }

                    await markForStitching({
                      knex: tx as Knex.Transaction,
                      entityRefs: setOfThingsToStitch,
                    });
                  }),
                this.knex,
              );

              track.markSuccessfulWithChanges();
            } catch (error) {
              track.markFailed(toError(error));
            }
          });
        } finally {
          if (timeoutHandle) {
            clearTimeout(timeoutHandle);
          }
        }
      },
    });
  }

  private startOrphanCleanup(): () => void {
    const orphanStrategy =
      this.config.getOptionalString('catalog.orphanStrategy') ?? 'delete';
    if (orphanStrategy !== 'delete') {
      return () => {};
    }

    const runOnce = async () => {
      try {
        const n = await deleteOrphanedEntities({
          knex: this.knex,
        });
        if (n > 0) {
          this.logger.info(`Deleted ${n} orphaned entities`);
        }
      } catch (error) {
        this.logger.warn(`Failed to delete orphaned entities`, error);
      }
    };

    const abortController = new AbortController();
    this.scheduler.scheduleTask({
      id: 'catalog_orphan_cleanup',
      frequency: { milliseconds: this.orphanCleanupIntervalMs },
      timeout: { milliseconds: this.orphanCleanupIntervalMs * 0.8 },
      fn: runOnce,
      signal: abortController.signal,
    });

    return () => {
      abortController.abort();
    };
  }
}

// Helps wrap the timing and logging behaviors
function progressTracker(metrics: MetricsService) {
  // prom-client metrics are deprecated in favour of OpenTelemetry metrics.
  const promProcessedEntities = createCounterMetric({
    name: 'catalog_processed_entities_count',
    help: 'Amount of entities processed, DEPRECATED, use OpenTelemetry metrics instead',
    labelNames: ['result'],
  });
  const promProcessingDuration = createSummaryMetric({
    name: 'catalog_processing_duration_seconds',
    help: 'Time spent executing the full processing flow, DEPRECATED, use OpenTelemetry metrics instead',
    labelNames: ['result'],
  });
  const promProcessorsDuration = createSummaryMetric({
    name: 'catalog_processors_duration_seconds',
    help: 'Time spent executing catalog processors, DEPRECATED, use OpenTelemetry metrics instead',
    labelNames: ['result'],
  });
  const promProcessingQueueDelay = createSummaryMetric({
    name: 'catalog_processing_queue_delay_seconds',
    help: 'The amount of delay between being scheduled for processing, and the start of actually being processed, DEPRECATED, use OpenTelemetry metrics instead',
  });

  const processedEntities = metrics.createCounter(
    'catalog.processed.entities.count',
    { description: 'Amount of entities processed' },
  );

  const processingDuration = metrics.createHistogram(
    'catalog.processing.duration',
    {
      description: 'Time spent executing the full processing flow',
      unit: 'seconds',
    },
  );

  const processorsDuration = metrics.createHistogram(
    'catalog.processors.duration',
    {
      description: 'Time spent executing catalog processors',
      unit: 'seconds',
    },
  );

  const processingQueueDelay = metrics.createHistogram(
    'catalog.processing.queue.delay',
    {
      description:
        'The amount of delay between being scheduled for processing, and the start of actually being processed',
      unit: 'seconds',
    },
  );

  function processStart(item: RefreshStateItem, logger: LoggerService) {
    const startTime = process.hrtime();
    const endOverallTimer = promProcessingDuration.startTimer();
    const endProcessorsTimer = promProcessorsDuration.startTimer();

    logger.debug(`Processing ${item.entityRef}`);

    if (item.nextUpdateAt) {
      const seconds = -item.nextUpdateAt.diffNow().as('seconds');
      promProcessingQueueDelay.observe(seconds);
      processingQueueDelay.record(seconds);
    }

    function endTime() {
      const delta = process.hrtime(startTime);
      return delta[0] + delta[1] / 1e9;
    }

    function markProcessorsCompleted(result: EntityProcessingResult) {
      endProcessorsTimer({ result: result.ok ? 'ok' : 'failed' });
      processorsDuration.record(endTime(), {
        result: result.ok ? 'ok' : 'failed',
      });
    }

    function markSuccessfulWithNoChanges() {
      endOverallTimer({ result: 'unchanged' });
      promProcessedEntities.inc({ result: 'unchanged' }, 1);

      processingDuration.record(endTime(), { result: 'unchanged' });
      processedEntities.add(1, { result: 'unchanged' });
    }

    function markSuccessfulWithErrors() {
      endOverallTimer({ result: 'errors' });
      promProcessedEntities.inc({ result: 'errors' }, 1);

      processingDuration.record(endTime(), { result: 'errors' });
      processedEntities.add(1, { result: 'errors' });
    }

    function markSuccessfulWithChanges() {
      endOverallTimer({ result: 'changed' });
      promProcessedEntities.inc({ result: 'changed' }, 1);

      processingDuration.record(endTime(), { result: 'changed' });
      processedEntities.add(1, { result: 'changed' });
    }

    function markFailed(error: Error) {
      promProcessedEntities.inc({ result: 'failed' }, 1);
      processedEntities.add(1, { result: 'failed' });
      logger.warn(`Processing of ${item.entityRef} failed`, error);
    }

    return {
      markProcessorsCompleted,
      markSuccessfulWithNoChanges,
      markSuccessfulWithErrors,
      markSuccessfulWithChanges,
      markFailed,
    };
  }

  return { processStart };
}
