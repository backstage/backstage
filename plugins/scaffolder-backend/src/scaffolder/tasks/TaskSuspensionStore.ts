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

import { randomUUID } from 'node:crypto';
import {
  ConflictError,
  InputError,
  isError,
  NotFoundError,
} from '@backstage/errors';
import { JsonObject } from '@backstage/types';
import { Knex } from 'knex';

type SuspensionKey = {
  taskId: string;
  attempt: number;
  key: string;
};

type ManualTrigger = {
  id: string;
  type: 'manual';
  principals?: string[];
  schema?: JsonObject;
  dryRunPayload?: JsonObject;
};

type ParkOptions = SuspensionKey & {
  stepId: string;
  reason?: string;
  replaces?: string;
  policyContext?: JsonObject;
  resumeOn: ManualTrigger[];
  expiresAt: number;
};

type ResumeOptions = SuspensionKey & {
  triggerId: string;
  payload: JsonObject;
  resumedBy: string;
};

export class TaskSuspensionStore {
  constructor(
    private readonly db: Knex,
    private readonly recoveryEnabled: boolean,
  ) {}

  async get({ taskId, attempt, key }: SuspensionKey) {
    const row = await this.db('task_suspensions')
      .where({ task_id: taskId, attempt, key })
      .first();
    return row ? this.#parseRow(row) : undefined;
  }

  async getLive({ taskId }: { taskId: string }) {
    const row = await this.db('task_suspensions as s')
      .join('tasks as t', function joinTask() {
        this.on('t.id', 's.task_id').andOn('t.attempt', 's.attempt');
      })
      .where({ 's.task_id': taskId })
      .whereNull('s.consumed_at')
      .select('s.*')
      .first();
    return row ? this.#parseRow(row) : undefined;
  }

  #parseRow(row: Record<string, unknown>) {
    return {
      taskId: row.task_id as string,
      attempt: Number(row.attempt),
      key: row.key as string,
      stepId: row.step_id as string,
      reason: (row.reason as string | null) ?? undefined,
      policyContext: row.policy_context
        ? (JSON.parse(row.policy_context as string) as JsonObject)
        : undefined,
      resumeOn: JSON.parse(row.resume_on as string) as ManualTrigger[],
      expiresAt: Number(row.expires_at),
      outcome: row.outcome as 'resumed' | 'timed_out' | 'cancelled' | null,
      triggerId: row.trigger_id as string | null,
      payload: row.payload
        ? (JSON.parse(row.payload as string) as JsonObject)
        : undefined,
      resumedBy: row.resumed_by as string | null,
    };
  }

  async park(options: ParkOptions) {
    if (!this.recoveryEnabled) {
      throw new InputError(
        'Set scaffolder.taskRecovery.enabled to true to suspend tasks',
      );
    }
    const { taskId, attempt, key, stepId, resumeOn } = options;
    if (
      !resumeOn.length ||
      new Set(resumeOn.map(t => t.id)).size !== resumeOn.length
    ) {
      throw new InputError('Expected at least one trigger with unique IDs');
    }
    await this.db.transaction(async tx => {
      // Lock the task first so cancellation and parking cannot pass each other.
      const changed = await tx('tasks')
        .where({ id: taskId, attempt, status: 'processing' })
        .update({ status: 'waiting' });
      if (
        !changed ||
        (await tx('task_events')
          .where({ task_id: taskId, event_type: 'cancelled' })
          .first())
      ) {
        throw new ConflictError('Only a running task can be suspended');
      }
      const waits = tx('task_suspensions').where({ task_id: taskId, attempt });
      if (await waits.clone().where({ key }).first()) {
        throw new ConflictError('Suspension key already used in this attempt');
      }
      if (
        options.replaces &&
        !(await waits
          .clone()
          .where({
            key: options.replaces,
            step_id: stepId,
            outcome: 'timed_out',
          })
          .first())
      ) {
        throw new InputError(
          'Only a timed out wait in this step can be replaced',
        );
      }
      const id = randomUUID();
      await tx('task_suspensions').insert({
        id,
        task_id: taskId,
        attempt,
        key,
        step_id: stepId,
        reason: options.reason,
        replaces: options.replaces,
        resume_on: JSON.stringify(resumeOn),
        policy_context: JSON.stringify(options.policyContext),
        expires_at: options.expiresAt,
      });
      const principals = resumeOn.flatMap(trigger =>
        Array.from(new Set(trigger.principals), entity_ref => ({
          suspension_id: id,
          trigger_id: trigger.id,
          entity_ref,
        })),
      );
      if (principals.length)
        await tx('task_suspension_principals').insert(principals);
    });
  }

  // The caller must authorize the trigger and derive resumedBy from authenticated credentials.
  async resume(options: ResumeOptions) {
    await this.consume(options);
  }

  private async consume(options: SuspensionKey | ResumeOptions) {
    const { taskId, attempt, key } = options;
    const resume = 'triggerId' in options ? options : undefined;
    return this.db.transaction(async tx => {
      const queued = await tx('tasks')
        .where({ id: taskId, attempt, status: 'waiting' })
        .update({ status: 'open', last_heartbeat_at: tx.fn.now() });
      const wait = tx('task_suspensions').where({
        task_id: taskId,
        attempt,
        key,
      });
      const row = await wait.clone().first();
      if (!row) throw new NotFoundError('Unknown suspension');
      if (!queued || row.consumed_at)
        throw new ConflictError('Suspension is no longer active');
      if (resume) {
        const triggers: ManualTrigger[] = JSON.parse(row.resume_on);
        if (!triggers.some(t => t.id === resume.triggerId))
          throw new NotFoundError('Unknown trigger');
      }
      const consumed = await wait
        .whereNull('consumed_at')
        .where('expires_at', resume ? '>' : '<=', Date.now())
        .update({
          consumed_at: tx.fn.now(),
          outcome: resume ? 'resumed' : 'timed_out',
          trigger_id: resume?.triggerId,
          payload: JSON.stringify(resume?.payload),
          resumed_by: resume?.resumedBy,
        });
      if (!consumed)
        throw new ConflictError('Suspension deadline changed or expired');
    });
  }

  async expire() {
    const expired = await this.db('task_suspensions as s')
      .join('tasks as t', function joinTask() {
        this.on('t.id', 's.task_id').andOn('t.attempt', 's.attempt');
      })
      .where('t.status', 'waiting')
      .whereNull('s.consumed_at')
      .where('s.expires_at', '<=', Date.now())
      .select('s.task_id as taskId', 's.attempt', 's.key')
      .orderBy('s.expires_at')
      .limit(100);
    for (const wait of expired) {
      try {
        await this.consume(wait);
      } catch (error) {
        // The wait may have been consumed or deleted since the scan.
        if (
          isError(error) &&
          (error.name === 'ConflictError' || error.name === 'NotFoundError')
        ) {
          continue;
        }
        throw error;
      }
    }
  }
}
