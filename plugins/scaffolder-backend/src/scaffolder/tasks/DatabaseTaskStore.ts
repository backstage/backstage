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

import { JsonObject } from '@backstage/types';
import {
  DatabaseService,
  resolvePackagePath,
} from '@backstage/backend-plugin-api';
import { ConflictError, NotFoundError } from '@backstage/errors';
import { Knex } from 'knex';
import { randomUUID as uuid } from 'node:crypto';
import {
  TaskStore,
  TaskStoreCreateTaskOptions,
  TaskStoreCreateTaskResult,
  TaskStoreEmitOptions,
  TaskStoreListEventsOptions,
  TaskStoreRecoverTaskOptions,
  TaskStoreShutDownTaskOptions,
} from './types';
import {
  SerializedTask,
  SerializedTaskEvent,
  TaskEventType,
  TaskFilter,
  TaskSecrets,
  TaskStatus,
} from '@backstage/plugin-scaffolder-node';
import { DateTime, Duration } from 'luxon';
import { TaskRecovery, TaskSpec } from '@backstage/plugin-scaffolder-common';
import { trimEventsTillLastRecovery } from './taskRecoveryHelper';
import { intervalFromNowTill } from './dbUtil';
import { flattenParams } from '../../service/helpers';
import { EventsService } from '@backstage/plugin-events-node';
import { PermissionCriteria } from '@backstage/plugin-permission-common';
import {
  isAndCriteria,
  isNotCriteria,
  isOrCriteria,
} from '@backstage/plugin-permission-node';
import { TaskFilters } from '@backstage/plugin-scaffolder-node';
import { TaskSuspensionStore } from './TaskSuspensionStore';
import { compact } from 'lodash';

const migrationsDir = resolvePackagePath(import.meta.url, 'migrations');

export type RawDbTaskRow = {
  id: string;
  spec: string;
  attempt: number;
  status: TaskStatus;
  state?: string;
  last_heartbeat_at?: string;
  created_at: string;
  created_by: string | null;
  secrets?: string | null;
  workspace?: Buffer;
};

export type RawDbTaskEventRow = {
  id: number;
  task_id: string;
  body: string;
  event_type: TaskEventType;
  created_at: string;
};

/**
 * DatabaseTaskStore
 */
export type DatabaseTaskStoreOptions = {
  database: DatabaseService | Knex;
  events?: EventsService;
  /**
   * Whether automatic task recovery is enabled. When enabled, task secrets are
   * retained until the task reaches a terminal state so that a recovered task
   * can resume. When disabled (the default), secrets are cleared as soon as the
   * task is claimed, preserving the original security lifecycle.
   */
  recoverTasksEnabled?: boolean;
};

/**
 * Type guard to help DatabaseTaskStore understand when database is DatabaseService vs. when database is a Knex instance.
 * */
function isDatabaseService(
  opt: DatabaseService | Knex,
): opt is DatabaseService {
  return (opt as DatabaseService).getClient !== undefined;
}

const parseSqlDateToIsoString = <T>(input: T): T | string => {
  if (typeof input === 'string') {
    const parsed = DateTime.fromSQL(input, { zone: 'UTC' });
    if (!parsed.isValid) {
      throw new Error(
        `Failed to parse database timestamp '${input}', ${parsed.invalidReason}: ${parsed.invalidExplanation}`,
      );
    }
    return parsed.toISO()!;
  }

  return input;
};

/**
 * DatabaseTaskStore
 */
export class DatabaseTaskStore implements TaskStore {
  readonly suspensions: TaskSuspensionStore;
  private readonly db: Knex;
  private readonly events?: EventsService;
  private readonly recoverTasksEnabled: boolean;

  static async create(
    options: DatabaseTaskStoreOptions,
  ): Promise<DatabaseTaskStore> {
    const { database } = options;
    const client = await this.getClient(database);

    await this.runMigrations(database, client);

    return new DatabaseTaskStore(
      client,
      options.events,
      options.recoverTasksEnabled ?? false,
    );
  }

  private isRecoverableTask(spec: TaskSpec): boolean {
    return ['startOver'].includes(
      spec.EXPERIMENTAL_recovery?.EXPERIMENTAL_strategy ?? 'none',
    );
  }

  private parseSpec({ spec, id }: { spec: string; id: string }): TaskSpec {
    try {
      return JSON.parse(spec);
    } catch (error) {
      throw new Error(`Failed to parse spec of task '${id}', ${error}`);
    }
  }

  private parseTaskSecrets(taskRow: RawDbTaskRow): TaskSecrets | undefined {
    try {
      return taskRow.secrets ? JSON.parse(taskRow.secrets) : undefined;
    } catch (error) {
      throw new Error(
        `Failed to parse secrets of task '${taskRow.id}', ${error}`,
      );
    }
  }

  private static async getClient(
    database: DatabaseService | Knex,
  ): Promise<Knex> {
    if (isDatabaseService(database)) {
      return database.getClient();
    }

    return database;
  }

  private static async runMigrations(
    database: DatabaseService | Knex,
    client: Knex,
  ): Promise<void> {
    if (!isDatabaseService(database)) {
      await client.migrate.latest({
        directory: migrationsDir,
      });

      return;
    }

    if (!database.migrations?.skip) {
      await client.migrate.latest({
        directory: migrationsDir,
      });
    }
  }

  private constructor(
    client: Knex,
    events: EventsService | undefined,
    recoverTasksEnabled: boolean,
  ) {
    this.db = client;
    this.suspensions = new TaskSuspensionStore(client, recoverTasksEnabled);
    this.events = events;
    this.recoverTasksEnabled = recoverTasksEnabled;
  }

  private getState(task: Pick<RawDbTaskRow, 'id' | 'state'>) {
    try {
      return task.state ? JSON.parse(task.state).state : undefined;
    } catch (error) {
      throw new Error(
        `Failed to parse state of the task '${task.id}', ${error}`,
      );
    }
  }

  private isTaskFilter(filter: any): filter is TaskFilter {
    return filter.hasOwnProperty('key');
  }

  private parseFilter(
    filter: PermissionCriteria<TaskFilters>,
    query: Knex.QueryBuilder,
    db: Knex,
    negate: boolean = false,
  ): Knex.QueryBuilder {
    if (isNotCriteria(filter)) {
      return this.parseFilter(filter.not, query, db, !negate);
    }

    if (this.isTaskFilter(filter)) {
      const values: string[] = compact(filter.values) ?? [];
      if (
        filter.key === 'suspension_principal' ||
        filter.key === 'suspension_reason'
      ) {
        // Suspension rules filter on the live suspension of the task's
        // current attempt, matching what their apply functions evaluate.
        const exists = (subQuery: Knex.QueryBuilder) => {
          subQuery
            .select(db.raw('1'))
            .from('task_suspensions as s')
            .whereRaw('s.task_id = tasks.id')
            .whereRaw('s.attempt = tasks.attempt')
            .whereNull('s.consumed_at');
          if (!values.length) {
            subQuery.whereRaw('1 = 0');
          } else if (filter.key === 'suspension_reason') {
            subQuery.whereIn('s.reason', values);
          } else {
            subQuery
              .join(
                'task_suspension_principals as p',
                'p.suspension_id',
                's.id',
              )
              .whereRaw(
                `lower(p.entity_ref) in (${values.map(() => '?').join(', ')})`,
                values.map(value => value.trim().toLowerCase()),
              );
          }
        };
        if (negate) {
          query.whereNotExists(exists);
        } else {
          query.whereExists(exists);
        }
        return query;
      }
      if (negate) {
        query.whereNotIn(filter.key, values);
      } else {
        query.whereIn(filter.key, values);
      }

      return query;
    }

    return query[negate ? 'andWhereNot' : 'andWhere'](subQuery => {
      if (isOrCriteria(filter)) {
        for (const subFilter of filter.anyOf ?? []) {
          subQuery.orWhere(subQueryInner =>
            this.parseFilter(subFilter, subQueryInner, db, false),
          );
        }
      } else if (isAndCriteria(filter)) {
        for (const subFilter of filter.allOf ?? []) {
          subQuery.andWhere(subQueryInner =>
            this.parseFilter(subFilter, subQueryInner, db, false),
          );
        }
      }
    });
  }

  async list(options: {
    createdBy?: string;
    status?: TaskStatus;
    filters?: {
      createdBy?: string | string[];
      status?: TaskStatus | TaskStatus[];
    };
    pagination?: {
      limit?: number;
      offset?: number;
    };
    order?: { order: 'asc' | 'desc'; field: string }[];
    permissionFilters?: PermissionCriteria<TaskFilters>;
  }): Promise<{ tasks: SerializedTask[]; totalTasks?: number }> {
    const { createdBy, status, pagination, order, filters, permissionFilters } =
      options ?? {};
    const queryBuilder = this.db<RawDbTaskRow & { count: number }>('tasks');

    const createdByValues = flattenParams<string>(
      createdBy,
      filters?.createdBy,
    );

    const combinedPermissionFilters:
      | PermissionCriteria<TaskFilters>
      | undefined =
      createdByValues.length > 0
        ? {
            allOf: [
              { key: 'created_by', values: createdByValues },
              ...(permissionFilters ? [permissionFilters] : []),
            ],
          }
        : permissionFilters;

    if (combinedPermissionFilters) {
      this.parseFilter(combinedPermissionFilters, queryBuilder, this.db);
    }

    if (status || filters?.status) {
      const arr: TaskStatus[] = flattenParams<TaskStatus>(
        status,
        filters?.status,
      );
      queryBuilder.whereIn('status', [...new Set(arr)]);
    }

    const countQuery = queryBuilder.clone();
    countQuery.count('tasks.id', { as: 'count' });

    if (order) {
      order.forEach(f => {
        queryBuilder.orderBy(f.field, f.order);
      });
    } else {
      queryBuilder.orderBy('created_at', 'desc');
    }

    if (pagination?.limit !== undefined) {
      queryBuilder.limit(pagination.limit);
    }

    if (pagination?.offset !== undefined) {
      queryBuilder.offset(pagination.offset);
    }

    const [results, [{ count }]] = await Promise.all([
      queryBuilder.select([
        'id',
        'spec',
        'status',
        'created_by',
        'last_heartbeat_at',
        'created_at',
      ]),
      countQuery,
    ]);

    const tasks = results.map(result => ({
      id: result.id,
      spec: JSON.parse(result.spec),
      status: result.status,
      createdBy: result.created_by ?? undefined,
      lastHeartbeatAt: parseSqlDateToIsoString(result.last_heartbeat_at),
      createdAt: parseSqlDateToIsoString(result.created_at),
    }));

    // `count` is coerced to a number because knex returns the result of a
    // `COUNT(*)` aggregate as a string on PostgreSQL (the underlying column is
    // a bigint), whereas it is a number on better-sqlite3. Without this the
    // `totalTasks` value would be a string in production, which breaks
    // consumers that expect a number (e.g. the `list-scaffolder-tasks` action
    // whose output schema declares `totalTasks: z.number()`).
    const totalTasks = Number(count);
    if (!Number.isSafeInteger(totalTasks)) {
      // A bigint count above Number.MAX_SAFE_INTEGER would silently lose
      // precision when coerced, so fail loudly rather than report a wrong total.
      throw new Error(
        `Task count '${count}' exceeds the safe integer range and cannot be represented accurately as 'totalTasks'`,
      );
    }

    return { tasks, totalTasks };
  }

  async getTask(taskId: string): Promise<SerializedTask> {
    const [result] = await this.db<RawDbTaskRow>('tasks')
      .where({ id: taskId })
      .select([
        'id',
        'spec',
        'attempt',
        'status',
        'state',
        'last_heartbeat_at',
        'created_at',
        'created_by',
        'secrets',
      ]);
    if (!result) {
      throw new NotFoundError(`No task with id '${taskId}' found`);
    }
    try {
      return this.parseTaskRow(result);
    } catch (error) {
      throw new Error(`Failed to parse spec of task '${taskId}', ${error}`);
    }
  }

  private parseTaskRow(result: RawDbTaskRow): SerializedTask {
    const spec = JSON.parse(result.spec);
    const secrets = result.secrets ? JSON.parse(result.secrets) : undefined;
    const state = this.getState(result);

    return {
      id: result.id,
      spec,
      status: result.status,
      lastHeartbeatAt: parseSqlDateToIsoString(result.last_heartbeat_at),
      createdAt: parseSqlDateToIsoString(result.created_at),
      createdBy: result.created_by ?? undefined,
      secrets,
      state,
    };
  }

  async createTask(
    options: TaskStoreCreateTaskOptions,
  ): Promise<TaskStoreCreateTaskResult> {
    const taskId = uuid();
    await this.db<RawDbTaskRow>('tasks').insert({
      id: taskId,
      spec: JSON.stringify(options.spec),
      secrets: options.secrets ? JSON.stringify(options.secrets) : undefined,
      created_by: options.createdBy ?? null,
      status: 'open',
    });

    this.events?.publish({
      topic: 'scaffolder.task',
      eventPayload: {
        id: taskId,
        spec: options.spec,
        createdBy: options.createdBy,
        status: 'open',
      },
    });

    return { taskId };
  }

  async claimTask(): Promise<
    (SerializedTask & { attempt: number }) | undefined
  > {
    return this.db.transaction(async tx => {
      const [task] = await tx<RawDbTaskRow>('tasks')
        .where({
          status: 'open',
        })
        .limit(1)
        .select([
          'id',
          'spec',
          'attempt',
          'status',
          'state',
          'last_heartbeat_at',
          'created_at',
          'created_by',
          'secrets',
        ]);

      if (!task) {
        return undefined;
      }

      const spec = this.parseSpec(task);

      const updateCount = await tx<RawDbTaskRow>('tasks')
        .where({ id: task.id, status: 'open', attempt: task.attempt })
        .update({
          status: 'processing',
          last_heartbeat_at: this.db.fn.now(),
          // Retain secrets only when recovery is enabled (globally or via the
          // legacy per-template strategy) so recovered tasks can resume.
          // Otherwise clear them on claim to preserve the default security
          // lifecycle.
          secrets:
            this.recoverTasksEnabled || this.isRecoverableTask(spec)
              ? task.secrets
              : null,
        });

      if (updateCount < 1) {
        return undefined;
      }

      const ret: SerializedTask = {
        id: task.id,
        spec,
        status: 'processing',
        lastHeartbeatAt: task.last_heartbeat_at,
        createdAt: task.created_at,
        createdBy: task.created_by ?? undefined,
        state: this.getState(task),
      };

      this.events?.publish({
        topic: 'scaffolder.task',
        eventPayload: ret,
      });

      const secrets = this.parseTaskSecrets(task);
      return { ...ret, secrets, attempt: task.attempt };
    });
  }

  async heartbeatTask(taskId: string): Promise<void> {
    const updateCount = await this.db<RawDbTaskRow>('tasks')
      .where({ id: taskId, status: 'processing' })
      .update({
        last_heartbeat_at: this.db.fn.now(),
      });
    if (updateCount === 0) {
      throw new ConflictError(`No running task with taskId ${taskId} found`);
    }
  }

  async listStaleTasks(options: { timeoutS: number }): Promise<{
    tasks: { taskId: string; recovery?: TaskRecovery }[];
  }> {
    const { timeoutS } = options;
    const heartbeatInterval = intervalFromNowTill(timeoutS, this.db);
    const rawRows = await this.db<RawDbTaskRow>('tasks')
      .where('status', 'processing')
      .andWhere('last_heartbeat_at', '<=', heartbeatInterval)
      .select(['id', 'spec']);
    const tasks = rawRows.map(row => ({
      recovery: (JSON.parse(row.spec) as TaskSpec).EXPERIMENTAL_recovery,
      taskId: row.id,
    }));
    return { tasks };
  }

  async completeTask(options: {
    taskId: string;
    status: TaskStatus;
    eventBody: JsonObject;
  }): Promise<void> {
    const { taskId, status, eventBody } = options;

    let oldStatus: TaskStatus;
    if (['failed', 'completed', 'cancelled'].includes(status)) {
      oldStatus = 'processing';
    } else {
      throw new Error(
        `Invalid status update of run '${taskId}' to status '${status}'`,
      );
    }

    await this.db.transaction(async tx => {
      const [task] = await tx<RawDbTaskRow>('tasks')
        .where({
          id: taskId,
        })
        .limit(1)
        .select([
          'id',
          'status',
          'state',
          'last_heartbeat_at',
          'created_at',
          'created_by',
        ]);

      const updateTask = async (criteria: {
        id: string;
        status?: TaskStatus;
      }) => {
        const updateCount = await tx<RawDbTaskRow>('tasks')
          .where(criteria)
          .update({
            status,
            secrets: null,
          });

        if (updateCount !== 1) {
          throw new ConflictError(
            `Failed to update status to '${status}' for taskId ${taskId}`,
          );
        }

        await this.finishSuspensions(tx, taskId, status);
        this.events?.publish({
          topic: 'scaffolder.task',
          eventPayload: {
            id: taskId,
            status: status,
            lastHeartbeatAt: task.last_heartbeat_at,
            createdAt: task.created_at,
            createdBy: task.created_by,
            state: this.getState(task),
          },
        });

        await tx<RawDbTaskEventRow>('task_events')
          .insert({
            task_id: taskId,
            event_type: 'completion',
            body: JSON.stringify(eventBody),
          })
          .returning('id');
      };

      if (status === 'cancelled') {
        await updateTask({
          id: taskId,
        });
        return;
      }

      if (task.status === 'cancelled') {
        return;
      }

      if (!task) {
        throw new Error(`No task with taskId ${taskId} found`);
      }
      if (task.status !== oldStatus) {
        throw new ConflictError(
          `Refusing to update status of run '${taskId}' to status '${status}' ` +
            `as it is currently '${task.status}', expected '${oldStatus}'`,
        );
      }

      await updateTask({
        id: taskId,
        status: oldStatus,
      });
    });
  }

  async emitLogEvent(
    options: TaskStoreEmitOptions<{ message: string } & JsonObject>,
  ): Promise<void> {
    const { taskId, body } = options;
    const serializedBody = JSON.stringify(body);
    await this.db<RawDbTaskEventRow>('task_events')
      .insert({
        task_id: taskId,
        event_type: 'log',
        body: serializedBody,
      })
      .returning('id');
  }

  async getTaskState({ taskId }: { taskId: string }): Promise<
    | {
        state: JsonObject;
      }
    | undefined
  > {
    const [result] = await this.db<RawDbTaskRow>('tasks')
      .where({ id: taskId })
      .select('state');
    return result.state ? JSON.parse(result.state) : undefined;
  }

  async saveTaskState(options: {
    taskId: string;
    state?: JsonObject;
  }): Promise<void> {
    if (options.state) {
      const serializedState = JSON.stringify({ state: options.state });
      await this.db<RawDbTaskRow>('tasks')
        .where({ id: options.taskId })
        .update({
          state: serializedState,
        });
    }
  }

  async listEvents(
    options: TaskStoreListEventsOptions,
  ): Promise<{ events: SerializedTaskEvent[] }> {
    const { taskId, after, isTaskRecoverable } = options;
    const rawEvents = await this.db<RawDbTaskEventRow>('task_events')
      .where({
        task_id: taskId,
      })
      .andWhere(builder => {
        if (typeof after === 'number') {
          builder.where('id', '>', after).orWhere('event_type', 'completion');
        }
      })
      .orderBy('id')
      .select();

    const events = rawEvents.map(event => {
      try {
        const body = JSON.parse(event.body) as SerializedTaskEvent['body'];
        return {
          id: Number(event.id),
          isTaskRecoverable,
          taskId,
          body,
          type: event.event_type,
          createdAt: parseSqlDateToIsoString(event.created_at),
        };
      } catch (error) {
        throw new Error(
          `Failed to parse event body from event taskId=${taskId} id=${event.id}, ${error}`,
        );
      }
    });

    return trimEventsTillLastRecovery(events);
  }

  async shutdownTask(options: TaskStoreShutDownTaskOptions): Promise<void> {
    const { taskId } = options;
    const message = `This task was marked as stale as it exceeded its timeout`;

    const statusStepEvents = (await this.listEvents({ taskId })).events.filter(
      ({ body }) => body?.stepId,
    );

    const completedSteps = statusStepEvents
      .filter(
        ({ body: { status } }) => status === 'failed' || status === 'completed',
      )
      .map(step => step.body.stepId);

    const hungProcessingSteps = statusStepEvents
      .filter(({ body: { status } }) => status === 'processing')
      .map(event => event.body.stepId)
      .filter(step => !completedSteps.includes(step));

    for (const step of hungProcessingSteps) {
      await this.emitLogEvent({
        taskId,
        body: {
          message,
          stepId: step,
          status: 'failed',
        },
      });
    }

    await this.completeTask({
      taskId,
      status: 'failed',
      eventBody: {
        message,
      },
    });
  }

  private async finishSuspensions(
    tx: Knex.Transaction,
    taskId: string,
    status: TaskStatus,
  ) {
    const waits = tx('task_suspensions').where({ task_id: taskId });
    if (status === 'cancelled') {
      await waits
        .clone()
        .whereNull('consumed_at')
        .update({ consumed_at: tx.fn.now(), outcome: 'cancelled' });
    }
    await waits.whereNotNull('payload').update({ payload: null });
  }

  async cancelTask(
    options: TaskStoreEmitOptions<{ message: string } & JsonObject>,
  ): Promise<void> {
    const { taskId, body } = options;
    const serializedBody = JSON.stringify(body);
    const ret = await this.db.transaction(async tx => {
      await tx<RawDbTaskRow>('tasks')
        .where({ id: taskId })
        .update({ secrets: null });

      const parked = await tx('tasks')
        .where({ id: taskId, status: 'waiting' })
        .update({ status: 'cancelled' });
      if (parked) {
        const wait = await tx('task_suspensions as s')
          .join('tasks as t', function joinTask() {
            this.on('t.id', 's.task_id').andOn('t.attempt', 's.attempt');
          })
          .where('s.task_id', taskId)
          .whereNull('s.consumed_at')
          .first('s.step_id');

        // Clients can stop listening as soon as they receive the cancellation.
        if (wait) {
          await tx('task_events').insert({
            task_id: taskId,
            event_type: 'log',
            body: JSON.stringify({
              stepId: wait.step_id,
              status: 'cancelled',
              message: `Step ${wait.step_id} has been cancelled.`,
            }),
          });
        }
      }

      const [event] = await tx<RawDbTaskEventRow>('task_events')
        .insert({
          task_id: taskId,
          event_type: 'cancelled',
          body: serializedBody,
        })
        .returning('id');

      if (parked) {
        await this.finishSuspensions(tx, taskId, 'cancelled');
        await tx('task_events').insert({
          task_id: taskId,
          event_type: 'completion',
          body: serializedBody,
        });
      }

      return event;
    });

    this.events?.publish({
      topic: 'scaffolder.task',
      eventPayload: {
        id: ret.id,
        taskId,
        status: 'cancelled',
        body,
      },
    });
  }

  async getSuspension(options: {
    taskId: string;
    attempt: number;
    key: string;
  }) {
    return this.suspensions.get(options);
  }

  async getLiveSuspension(options: { taskId: string }) {
    return this.suspensions.getLive(options);
  }

  async resumeTask(options: {
    taskId: string;
    attempt: number;
    key: string;
    triggerId: string;
    payload: JsonObject;
    resumedBy: string;
  }): Promise<void> {
    await this.suspensions.resume(options);
  }

  async retryTask(options: {
    secrets?: TaskSecrets;
    taskId: string;
  }): Promise<void> {
    const { secrets, taskId } = options;

    await this.db.transaction(async tx => {
      const updateCount = await tx<RawDbTaskRow>('tasks')
        .where('id', taskId)
        .whereIn('status', ['cancelled', 'completed', 'failed', 'skipped'])
        .update({
          attempt: tx.raw('?? + 1', ['attempt']),
          ...(secrets && { secrets: JSON.stringify(secrets) }),
          status: 'open',
          last_heartbeat_at: this.db.fn.now(),
        });

      if (Number(updateCount) !== 1) {
        throw new ConflictError(`Task with taskId ${taskId} cannot be retried`);
      }

      const [task] = await tx<RawDbTaskRow>('tasks')
        .where('id', taskId)
        .select('id', 'spec');
      const taskSpec = JSON.parse(task.spec) as TaskSpec;

      /**
       * Once task is picked up, all event types are replayed.
       * We have to remove cancelled or completion event_type as these are as actions for frontend to perform.
       * In contrary, we send 'recovered' event_type to reset the state on the frontend side.
       *
       */
      await tx<RawDbTaskEventRow>('task_events')
        .where('task_id', task.id)
        .andWhere(q => q.whereIn('event_type', ['cancelled', 'completion']))
        .del();

      await tx<RawDbTaskEventRow>('task_events').insert({
        task_id: task.id,
        event_type: 'recovered',
        body: JSON.stringify({
          recoverStrategy:
            taskSpec.EXPERIMENTAL_recovery?.EXPERIMENTAL_strategy ?? 'none',
        }),
      });
    });
  }

  async recoverTasks(
    options: TaskStoreRecoverTaskOptions,
  ): Promise<{ ids: string[] }> {
    const taskIdsToRecover: string[] = [];
    const timeoutS = Duration.fromObject(options.timeout).as('seconds');

    await this.db.transaction(async tx => {
      const heartbeatInterval = intervalFromNowTill(timeoutS, this.db);

      const result = await tx<RawDbTaskRow>('tasks')
        .where('status', 'processing')
        .andWhere('last_heartbeat_at', '<=', heartbeatInterval)
        .update(
          {
            status: 'open',
            last_heartbeat_at: this.db.fn.now(),
          },
          ['id', 'spec'],
        );

      taskIdsToRecover.push(...result.map(i => i.id));

      for (const { id, spec } of result) {
        const taskSpec = JSON.parse(spec as string) as TaskSpec;
        const event = {
          recoverStrategy:
            taskSpec.EXPERIMENTAL_recovery?.EXPERIMENTAL_strategy ?? 'none',
        };
        const [ret] = await tx<RawDbTaskEventRow>('task_events')
          .insert({
            task_id: id,
            event_type: 'recovered',
            body: JSON.stringify(event),
          })
          .returning('id');

        this.events?.publish({
          topic: 'scaffolder.task',
          eventPayload: {
            id: ret.id,
            taskId: id,
            status: 'recovered',
            body: event,
          },
        });
      }
    });

    return { ids: taskIdsToRecover };
  }
}
