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

import { LoggerService } from '@backstage/backend-plugin-api';
import { ConflictError, NotFoundError } from '@backstage/errors';
import { CronTime } from 'cron';
import { Knex } from 'knex';
import { DateTime, Duration } from 'luxon';
import { randomUUID as uuid } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { DB_TASKS_TABLE, DbTasksRow } from '../database/tables';
import {
  TaskSettingsV2,
  taskSettingsV2Schema,
  tryParseTaskSettings,
  TaskApiTasksResponse,
} from './types';
import {
  abortTask,
  continuousTaskTiming,
  continuousTaskExpiresAt,
  createTaskTimeoutError,
  getTaskAbortCause,
  nowPlus,
  sleep,
  startTaskTimeout,
  dbTime,
  serializeError,
} from './util';
import { SchedulerServiceTaskFunction } from '@backstage/backend-plugin-api';
import { TaskStatePoller } from './TaskStatePoller';

const DEFAULT_WORK_CHECK_FREQUENCY = Duration.fromObject({ seconds: 5 });
const CONTINUOUS_COOLDOWN = Duration.fromObject({ seconds: 1 });

function sameSettings(a: TaskSettingsV2, b: TaskSettingsV2): boolean {
  return (
    a.cadence === b.cadence &&
    a.timeoutAfterDuration === b.timeoutAfterDuration &&
    a.initialDelayDuration === b.initialDelayDuration
  );
}

/**
 * Implements tasks that run across worker hosts, with collaborative locking.
 *
 * @private
 */
export class TaskWorker {
  #workerState: TaskApiTasksResponse['workerState'] = {
    status: 'idle',
  };
  private readonly taskId: string;
  private readonly fn: SchedulerServiceTaskFunction;
  private readonly knex: Knex;
  private readonly logger: LoggerService;
  private readonly poller: TaskStatePoller;
  private readonly workCheckFrequency: Duration;

  constructor(
    taskId: string,
    fn: SchedulerServiceTaskFunction,
    knex: Knex,
    logger: LoggerService,
    poller: TaskStatePoller,
    workCheckFrequency: Duration = DEFAULT_WORK_CHECK_FREQUENCY,
  ) {
    this.taskId = taskId;
    this.fn = fn;
    this.knex = knex;
    this.logger = logger;
    this.poller = poller;
    this.workCheckFrequency = workCheckFrequency;
  }

  async start(settings: TaskSettingsV2, options: { signal: AbortSignal }) {
    try {
      await this.persistTask(settings);
    } catch (e) {
      throw new Error(`Failed to persist task, ${e}`);
    }

    this.logger.info(
      `Registered scheduled task: ${this.taskId}, ${JSON.stringify(settings)}`,
    );

    let workCheckFrequency = this.workCheckFrequency;
    const isDuration = settings.cadence.startsWith('P');
    if (isDuration) {
      const cadence = Duration.fromISO(settings.cadence);
      if (cadence.as('milliseconds') > 0 && cadence < workCheckFrequency) {
        workCheckFrequency = cadence;
      }
    }

    (async () => {
      let attemptNum = 1;
      for (;;) {
        try {
          await this.performInitialWait(settings, options.signal);

          while (!options.signal.aborted) {
            const runResult = await this.runOnce(
              settings,
              options.signal,
              workCheckFrequency,
            );
            if (runResult.result === 'abort') {
              break;
            }
          }

          this.logger.info(`Task worker finished: ${this.taskId}`);
          attemptNum = 0;
          break;
        } catch (e) {
          if (options.signal.aborted) {
            break;
          }
          attemptNum += 1;
          this.logger.warn(
            `Task worker failed unexpectedly, attempt number ${attemptNum}, ${e}`,
          );
          await sleep(Duration.fromObject({ seconds: 1 }), options.signal);
        }
      }
    })();
  }

  /**
   * Does the once-at-startup initial wait, if configured.
   */
  private async performInitialWait(
    settings: TaskSettingsV2,
    signal: AbortSignal,
  ): Promise<void> {
    if (settings.initialDelayDuration) {
      this.#workerState = {
        status: 'initial-wait',
      };
      await sleep(Duration.fromISO(settings.initialDelayDuration), signal);
    }
    this.#workerState = {
      status: 'idle',
    };
  }

  static async trigger(knex: Knex, taskId: string): Promise<void> {
    // check if task exists
    const rows = await knex<DbTasksRow>(DB_TASKS_TABLE)
      .select(knex.raw(1))
      .where('id', '=', taskId);
    if (rows.length !== 1) {
      throw new NotFoundError(`Task ${taskId} does not exist`);
    }

    const updatedRows = await knex<DbTasksRow>(DB_TASKS_TABLE)
      .where('id', '=', taskId)
      .whereNull('current_run_ticket')
      .update({
        next_run_start_at: knex.fn.now(),
      });
    if (updatedRows < 1) {
      throw new ConflictError(`Task ${taskId} is currently running`);
    }
  }

  static async cancel(knex: Knex, taskId: string): Promise<void> {
    const [row] = await knex<DbTasksRow>(DB_TASKS_TABLE)
      .where('id', '=', taskId)
      .select('settings_json', 'current_run_ticket');
    if (!row) {
      throw new NotFoundError(`Task ${taskId} does not exist`);
    }
    if (!row.current_run_ticket) {
      throw new ConflictError(`Task ${taskId} is not running`);
    }

    const settings = taskSettingsV2Schema.parse(JSON.parse(row.settings_json));
    const nextRun = TaskWorker.computeNextRunStartAt(knex, settings);

    const updatedRows = await knex<DbTasksRow>(DB_TASKS_TABLE)
      .where('id', '=', taskId)
      .where('current_run_ticket', '=', row.current_run_ticket)
      .update({
        next_run_start_at: nextRun,
        current_run_ticket: knex.raw('null'),
        current_run_started_at: knex.raw('null'),
        current_run_expires_at: knex.raw('null'),
        last_run_ended_at: knex.fn.now(),
        last_run_error_json: serializeError(new Error('Task was cancelled')),
      });
    if (updatedRows < 1) {
      throw new ConflictError(`Task ${taskId} is not running`);
    }
  }

  static async taskStates(
    knex: Knex,
  ): Promise<Map<string, TaskApiTasksResponse['taskState']>> {
    const rows = await knex<DbTasksRow>(DB_TASKS_TABLE);
    return new Map(
      rows.map(row => {
        const startedAt = row.current_run_started_at
          ? dbTime(row.current_run_started_at).toISO()!
          : undefined;
        const timesOutAt = row.current_run_expires_at
          ? dbTime(row.current_run_expires_at).toISO()!
          : undefined;
        const startsAt = row.next_run_start_at
          ? dbTime(row.next_run_start_at).toISO()!
          : undefined;
        const lastRunEndedAt = row.last_run_ended_at
          ? dbTime(row.last_run_ended_at).toISO()!
          : undefined;
        const lastRunError = row.last_run_error_json || undefined;

        return [
          row.id,
          startedAt
            ? {
                status: 'running',
                startedAt,
                timesOutAt,
                lastRunEndedAt,
                lastRunError,
              }
            : {
                status: 'idle',
                startsAt,
                lastRunEndedAt,
                lastRunError,
              },
        ];
      }),
    );
  }

  workerState(): TaskApiTasksResponse['workerState'] {
    return this.#workerState;
  }

  /**
   * Makes a single attempt at running the task to completion, if ready.
   * Waits for the shared poller to signal readiness instead of querying
   * the database directly.
   */
  private async runOnce(
    registeredSettings: TaskSettingsV2,
    signal: AbortSignal,
    workCheckFrequency: Duration,
  ): Promise<
    | { result: 'abort' }
    | { result: 'claim-lost' }
    | { result: 'failed' }
    | { result: 'run-aborted' }
    | { result: 'completed' }
  > {
    const findResult = await this.poller.waitForTask(this.taskId, {
      signal,
      pollInterval: workCheckFrequency,
      continuous: registeredSettings.cadence === 'continuous',
    });
    if (findResult.result === 'abort') {
      return findResult;
    }
    // A previous deployment's callback could otherwise reclaim the new
    // schedule and keep renewing its lease indefinitely.
    if (
      (registeredSettings.cadence === 'continuous' ||
        findResult.settings.cadence === 'continuous') &&
      !sameSettings(registeredSettings, findResult.settings)
    ) {
      return { result: 'abort' };
    }
    return this.claimAndRun(
      findResult.settings,
      findResult.settingsJson,
      signal,
    );
  }

  private async claimAndRun(
    taskSettings: TaskSettingsV2,
    settingsJson: string,
    signal: AbortSignal,
  ): Promise<
    | { result: 'claim-lost' }
    | { result: 'failed' }
    | { result: 'run-aborted' }
    | { result: 'completed' }
  > {
    const ticket = uuid();

    const claimStartedAt = performance.now();
    const claimed = await this.tryClaimTask(ticket, taskSettings, settingsJson);
    if (!claimed) {
      return { result: 'claim-lost' };
    }

    if (taskSettings.cadence === 'continuous') {
      await this.runContinuous(ticket, taskSettings, signal, claimStartedAt);
      return { result: 'completed' };
    }

    // Abort the task execution either if the worker is stopped, or if the
    // task timeout is hit, or if the task ticket was lost (e.g. due to
    // cancellation from another host)
    const taskAbortController = new AbortController();
    const onWorkerStopped = () => abortTask(taskAbortController, 'shutdown');
    if (signal.aborted) {
      onWorkerStopped();
    } else {
      signal.addEventListener('abort', onWorkerStopped, { once: true });
    }
    const stopTimeout = startTaskTimeout(
      taskAbortController,
      Duration.fromISO(taskSettings.timeoutAfterDuration),
    );
    const timeoutError = (cause?: unknown) =>
      createTaskTimeoutError(
        this.taskId,
        taskSettings.timeoutAfterDuration,
        cause,
      );
    let livenessHandle: ReturnType<typeof setTimeout> | undefined;
    const scheduleLivenessCheck = () => {
      livenessHandle = setTimeout(async () => {
        await this.checkLiveness(ticket, taskAbortController);
        if (!taskAbortController.signal.aborted) {
          scheduleLivenessCheck();
        }
      }, this.workCheckFrequency.as('milliseconds'));
    };
    scheduleLivenessCheck();

    try {
      this.#workerState = {
        status: 'running',
      };
      await this.fn(taskAbortController.signal);
    } catch (e) {
      // Errors thrown after the scheduler itself aborted the run are expected
      // consequences of that abort, and are reported based on its cause.
      const abortCause = getTaskAbortCause(taskAbortController.signal);
      // Stop the liveness check from acting on this run while it's released
      taskAbortController.abort();
      if (abortCause === 'shutdown') {
        this.logger.debug(`Task "${this.taskId}" stopped on shutdown, ${e}`);
        await this.tryReleaseTask(ticket, taskSettings);
        return { result: 'run-aborted' };
      } else if (abortCause === 'timeout') {
        // Keep what the task threw, in case it wasn't caused by the timeout
        const error = timeoutError(e);
        this.logger.warn(error.message);
        await this.tryReleaseTask(ticket, taskSettings, error);
        return { result: 'failed' };
      } else if (abortCause === 'ticket-lost') {
        // Already logged by the liveness check, and the run belongs to
        // another host now, so there is nothing to release.
        return { result: 'run-aborted' };
      }
      this.logger.error(e);
      await this.tryReleaseTask(ticket, taskSettings, e);
      return { result: 'failed' };
    } finally {
      this.#workerState = {
        status: 'idle',
      };
      stopTimeout();
      clearTimeout(livenessHandle);
      signal.removeEventListener('abort', onWorkerStopped);
    }

    // The task may also return normally after timing out
    if (getTaskAbortCause(taskAbortController.signal) === 'timeout') {
      const error = timeoutError();
      this.logger.warn(error.message);
      await this.tryReleaseTask(ticket, taskSettings, error);
      return { result: 'failed' };
    }

    const abortCause = getTaskAbortCause(taskAbortController.signal);
    taskAbortController.abort(); // releases resources
    if (abortCause === 'ticket-lost') {
      // The run belongs to another host now, so there is nothing to release
      return { result: 'run-aborted' };
    }
    // A task that finished its work is completed, even if a shutdown started
    // just before it returned
    await this.tryReleaseTask(ticket, taskSettings);
    return { result: 'completed' };
  }

  /**
   * Retains a ticket across sequential invocations. Renewal is independent of
   * callback completion; the configured timeout controls lease expiration.
   */
  private async runContinuous(
    ticket: string,
    settings: TaskSettingsV2,
    signal: AbortSignal,
    claimStartedAt: number,
  ): Promise<void> {
    const timing = continuousTaskTiming(settings.timeoutAfterDuration);
    const ownership = new AbortController();
    let invocation: AbortController | undefined;
    let deadline = claimStartedAt + timing.safetyMs;
    let deadlineWait: AbortController | undefined;
    const onStopped = () => abortTask(ownership, 'shutdown');
    const onOwnershipLost = () => {
      deadlineWait?.abort();
      if (invocation) {
        abortTask(
          invocation,
          getTaskAbortCause(ownership.signal) ?? 'ticket-lost',
        );
      }
    };
    ownership.signal.addEventListener('abort', onOwnershipLost);
    signal.addEventListener('abort', onStopped, { once: true });
    if (signal.aborted) {
      onStopped();
    }

    const checkDeadline = () => {
      if (performance.now() >= deadline) {
        this.logger.warn(
          `Lease renewal deadline reached for task "${this.taskId}"`,
        );
        abortTask(ownership, 'ticket-lost');
      }
    };
    const armDeadline = () => {
      deadlineWait?.abort();
      const stop = new AbortController();
      deadlineWait = stop;
      checkDeadline();
      if (!ownership.signal.aborted) {
        // sleep supports durations beyond the native timer's 32-bit limit.
        sleep(
          Duration.fromMillis(Math.max(1, deadline - performance.now())),
          stop.signal,
        ).then(() => {
          if (!stop.signal.aborted) {
            checkDeadline();
            if (!ownership.signal.aborted) {
              armDeadline();
            }
          }
        });
      }
    };
    armDeadline();

    const heartbeat = async () => {
      let nextHeartbeatAt = claimStartedAt + timing.heartbeatMs;
      while (!ownership.signal.aborted) {
        await sleep(
          Duration.fromMillis(Math.max(0, nextHeartbeatAt - performance.now())),
          ownership.signal,
        );
        checkDeadline();
        if (ownership.signal.aborted) {
          return;
        }
        const startedAt = performance.now();
        try {
          const renewed = await this.tryRenewTask(ticket, settings);
          // A delayed response must not resurrect locally expired ownership.
          checkDeadline();
          if (ownership.signal.aborted) {
            return;
          }
          if (!renewed) {
            this.logger.info(
              `Task ticket for "${this.taskId}" is no longer valid; aborting execution`,
            );
            abortTask(ownership, 'ticket-lost');
            return;
          }
          deadline = startedAt + timing.safetyMs;
          armDeadline();
          nextHeartbeatAt = startedAt + timing.heartbeatMs;
        } catch (error) {
          this.logger.warn(
            `Failed to renew lease for task "${this.taskId}", ${error}`,
          );
          // Transient failures may recover while the last confirmed lease is
          // valid. The independent deadline also covers a stalled DB request.
          nextHeartbeatAt =
            performance.now() + CONTINUOUS_COOLDOWN.as('milliseconds');
        }
      }
    };
    // Do not await a potentially stalled database request during shutdown. Every
    // update is ticket-guarded, including responses arriving after release.
    heartbeat().catch(error => {
      this.logger.warn(`Task heartbeat failed, ${error}`);
      abortTask(ownership, 'ticket-lost');
    });

    let retrySeconds = 1;
    try {
      while (!ownership.signal.aborted) {
        checkDeadline();
        if (ownership.signal.aborted) {
          break;
        }
        invocation = new AbortController();
        let thrown: Error | undefined;
        this.#workerState = { status: 'running' };
        try {
          await this.fn(invocation.signal);
        } catch (error) {
          thrown = error instanceof Error ? error : new Error(String(error));
        } finally {
          this.#workerState = { status: 'idle' };
        }

        invocation.abort();
        invocation = undefined;
        if (ownership.signal.aborted) {
          if (thrown) {
            this.logger.debug(
              `Task "${this.taskId}" stopped after losing ownership or shutting down, ${thrown}`,
            );
          }
          break;
        }
        if (thrown) {
          this.logger.error(`Task "${this.taskId}" failed`, thrown);
        }
        const updated = await this.knex<DbTasksRow>(DB_TASKS_TABLE)
          .where('id', this.taskId)
          .where('current_run_ticket', ticket)
          .where('current_run_expires_at', '>', this.knex.fn.now())
          .update({
            last_run_ended_at: this.knex.fn.now(),
            last_run_error_json: thrown
              ? serializeError(thrown)
              : this.knex.raw('null'),
          });
        if (updated !== 1) {
          abortTask(ownership, 'ticket-lost');
        }
        await sleep(
          thrown
            ? Duration.fromObject({ seconds: retrySeconds })
            : CONTINUOUS_COOLDOWN,
          ownership.signal,
        );
        retrySeconds = thrown ? Math.min(60, retrySeconds * 2) : 1;
      }
    } finally {
      ownership.abort();
      deadlineWait?.abort();
      signal.removeEventListener('abort', onStopped);
      ownership.signal.removeEventListener('abort', onOwnershipLost);
      await this.tryReleaseTask(ticket, settings);
    }
  }

  async tryRenewTask(
    ticket: string,
    settings: TaskSettingsV2,
  ): Promise<boolean> {
    const row = await this.knex<DbTasksRow>(DB_TASKS_TABLE)
      .where('id', this.taskId)
      .where('current_run_ticket', ticket)
      .first('settings_json');
    if (!row) {
      return false;
    }
    const storedSettings = tryParseTaskSettings(row.settings_json);
    if (!storedSettings) {
      this.logger.info(
        `Task settings for "${this.taskId}" are no longer understood; aborting execution`,
      );
      return false;
    }
    if (!sameSettings(storedSettings, settings)) {
      return false;
    }
    const rows = await this.knex<DbTasksRow>(DB_TASKS_TABLE)
      .where('id', this.taskId)
      .where('current_run_ticket', ticket)
      .where('current_run_expires_at', '>', this.knex.fn.now())
      .where('settings_json', row.settings_json)
      .update({
        current_run_expires_at: continuousTaskExpiresAt(
          continuousTaskTiming(settings.timeoutAfterDuration).lease,
          this.knex,
        ),
      });
    return rows === 1;
  }

  /**
   * Perform the initial store of the task info
   */
  async persistTask(settings: TaskSettingsV2) {
    // Perform an initial parse to ensure that we will definitely be able to
    // read it back again.
    taskSettingsV2Schema.parse(settings);

    const settingsJson = JSON.stringify(settings);
    if (settings.cadence === 'continuous') {
      // Continuous readiness depends on the lease. A due time here could
      // become an unintended trigger if a later deployment switches to manual.
      await this.knex<DbTasksRow>(DB_TASKS_TABLE)
        .insert({
          id: this.taskId,
          settings_json: settingsJson,
          next_run_start_at: this.knex.raw('null'),
        })
        .onConflict('id')
        .merge(['settings_json', 'next_run_start_at']);
      return;
    }

    const isManual = settings?.cadence === 'manual';
    const isDuration = settings?.cadence.startsWith('P');
    const isCron = !isManual && !isDuration;

    let startAt: Knex.Raw | undefined;
    let nextStartAt: Knex.Raw | undefined;
    if (settings.initialDelayDuration) {
      startAt = nowPlus(
        Duration.fromISO(settings.initialDelayDuration),
        this.knex,
      );
    }

    if (isCron) {
      const time = new CronTime(settings.cadence)
        .sendAt()
        .minus({ seconds: 1 }) // immediately, if "* * * * * *"
        .toUTC();
      // We make a conversion here to make typescript happy, because the luxon versions of the cron library and here may not be the same
      const timeConverted = DateTime.fromJSDate(time.toJSDate());

      nextStartAt = TaskWorker.nextRunAtRaw(this.knex, timeConverted);
      startAt ||= nextStartAt;
    } else if (isManual) {
      nextStartAt = this.knex.raw('null');
      startAt ||= nextStartAt;
    } else {
      startAt ||= this.knex.fn.now();
      nextStartAt = nowPlus(Duration.fromISO(settings.cadence), this.knex);
    }

    this.logger.debug(`task: ${this.taskId} configured to run at: ${startAt}`);

    // It's OK if the task already exists; if it does, just replace its
    // settings with the new value and start the loop as usual.
    await this.knex<DbTasksRow>(DB_TASKS_TABLE)
      .insert({
        id: this.taskId,
        settings_json: settingsJson,
        next_run_start_at: startAt,
      })
      .onConflict('id')
      .merge(
        this.knex.client.config.client.includes('mysql')
          ? {
              settings_json: settingsJson,
              next_run_start_at: this.knex.raw(
                `CASE WHEN ?? IS NULL OR ?? < ?? THEN ?? ELSE ?? END`,
                [
                  'next_run_start_at',
                  nextStartAt,
                  'next_run_start_at',
                  nextStartAt,
                  'next_run_start_at',
                ],
              ),
            }
          : {
              settings_json: this.knex.ref('excluded.settings_json'),
              next_run_start_at: this.knex.raw(
                `CASE WHEN ?? IS NULL OR ?? < ?? THEN ?? ELSE ?? END`,
                [
                  `${DB_TASKS_TABLE}.next_run_start_at`,
                  nextStartAt,
                  `${DB_TASKS_TABLE}.next_run_start_at`,
                  nextStartAt,
                  `${DB_TASKS_TABLE}.next_run_start_at`,
                ],
              ),
            },
      );
  }

  /**
   * Checks whether the current task ticket is still valid in the database.
   * If the ticket has been cleared (e.g. by cancellation or janitor cleanup),
   * aborts the task execution.
   */
  private async checkLiveness(
    ticket: string,
    taskAbortController: AbortController,
  ): Promise<void> {
    try {
      const [row] = await this.knex<DbTasksRow>(DB_TASKS_TABLE)
        .where('id', '=', this.taskId)
        .select('current_run_ticket');

      if (!row || row.current_run_ticket !== ticket) {
        this.logger.info(
          `Task ticket for "${this.taskId}" is no longer valid; aborting execution`,
        );
        abortTask(taskAbortController, 'ticket-lost');
      }
    } catch (e) {
      this.logger.warn(
        `Failed to check liveness for task "${this.taskId}", ${e}`,
      );
    }
  }

  /**
   * Attempts to claim a task that's ready for execution, on this worker's
   * behalf. We should not attempt to perform the work unless the claim really
   * goes through.
   *
   * @param ticket - A globally unique string that changes for each invocation
   * @param settings - The settings of the task to claim
   * @param settingsJson - The stored settings snapshot, required for continuous claims
   * @returns True if it was successfully claimed
   */
  async tryClaimTask(
    ticket: string,
    settings: TaskSettingsV2,
    settingsJson?: string,
  ): Promise<boolean> {
    const startedAt = this.knex.fn.now();
    const continuous = settings.cadence === 'continuous';
    if (continuous && settingsJson === undefined) {
      return false;
    }
    let expiresAt = this.knex.raw('null');
    if (continuous) {
      expiresAt = continuousTaskExpiresAt(
        continuousTaskTiming(settings.timeoutAfterDuration).lease,
        this.knex,
      );
    } else if (settings.timeoutAfterDuration) {
      expiresAt = nowPlus(
        Duration.fromISO(settings.timeoutAfterDuration),
        this.knex,
      );
    }

    const rows = await this.knex<DbTasksRow>(DB_TASKS_TABLE)
      .where('id', '=', this.taskId)
      .where(builder => {
        builder.whereNull('current_run_ticket');
        if (continuous) {
          builder.orWhere('current_run_expires_at', '<=', this.knex.fn.now());
        }
      })
      .modify(builder => {
        if (continuous && settingsJson !== undefined) {
          builder.where('settings_json', settingsJson);
        }
      })
      .update({
        current_run_ticket: ticket,
        current_run_started_at: startedAt,
        current_run_expires_at: expiresAt,
      });

    return rows === 1;
  }

  private static computeNextRunStartAt(
    knex: Knex,
    settings: TaskSettingsV2,
  ): Knex.Raw {
    const isManual = settings?.cadence === 'manual';
    const isContinuous = settings.cadence === 'continuous';
    const isDuration = settings?.cadence.startsWith('P');
    const isCron = !isManual && !isContinuous && !isDuration;

    if (isCron) {
      const time = new CronTime(settings.cadence).sendAt().toUTC();
      const timeConverted = DateTime.fromJSDate(time.toJSDate());
      return TaskWorker.nextRunAtRaw(knex, timeConverted);
    }

    if (isManual || isContinuous) {
      return knex.raw('null');
    }

    const dt = Duration.fromISO(settings.cadence).as('seconds');

    if (knex.client.config.client.includes('sqlite3')) {
      return knex.raw(`max(datetime(next_run_start_at, ?), datetime('now'))`, [
        `+${dt} seconds`,
      ]);
    }

    if (knex.client.config.client.includes('mysql')) {
      return knex.raw(
        `greatest(next_run_start_at + interval ${dt} second, now())`,
      );
    }

    return knex.raw(
      `greatest(next_run_start_at + interval '${dt} seconds', now())`,
    );
  }

  async tryReleaseTask(
    ticket: string,
    settings: TaskSettingsV2,
    error?: Error,
  ): Promise<boolean> {
    // A continuous lease may outlive a deployment that changes its schedule.
    // Release according to the current settings, guarded against another change.
    let settingsJson: string | undefined;
    let releaseSettings: TaskSettingsV2 | undefined = settings;
    if (settings.cadence === 'continuous') {
      const row = await this.knex<DbTasksRow>(DB_TASKS_TABLE)
        .where('id', this.taskId)
        .where('current_run_ticket', ticket)
        .first('settings_json');
      if (!row) {
        return false;
      }
      settingsJson = row.settings_json;
      releaseSettings = tryParseTaskSettings(settingsJson);
    }
    const nextRun = releaseSettings
      ? TaskWorker.computeNextRunStartAt(this.knex, releaseSettings)
      : undefined;

    const rows = await this.knex<DbTasksRow>(DB_TASKS_TABLE)
      .where('id', '=', this.taskId)
      .where('current_run_ticket', '=', ticket)
      .modify(builder => {
        if (settingsJson !== undefined && releaseSettings) {
          builder.where('settings_json', settingsJson);
        }
      })
      .update({
        // Preserve the stored schedule if its settings cannot be parsed.
        ...(nextRun ? { next_run_start_at: nextRun } : {}),
        current_run_ticket: this.knex.raw('null'),
        current_run_started_at: this.knex.raw('null'),
        current_run_expires_at: this.knex.raw('null'),
        ...(settings.cadence === 'continuous'
          ? {}
          : {
              last_run_ended_at: this.knex.fn.now(),
              last_run_error_json: error
                ? serializeError(error)
                : this.knex.raw('null'),
            }),
      });

    return rows === 1;
  }

  private static nextRunAtRaw(knex: Knex, time: DateTime): Knex.Raw {
    if (knex.client.config.client.includes('sqlite3')) {
      return knex.raw('datetime(?)', [time.toISO()]);
    }
    if (knex.client.config.client.includes('mysql')) {
      return knex.raw(`?`, [time.toSQL({ includeOffset: false })]);
    }
    return knex.raw(`?`, [time.toISO()]);
  }
}
