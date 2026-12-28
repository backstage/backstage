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
import type { z } from 'zod/v3';

/**
 * The shape of a single task returned by a plugin's
 * `/.backstage/scheduler/v1/tasks` endpoint. Used both to validate what each
 * plugin returns and as the action's output schema, so that a change in the
 * upstream format is reported per plugin instead of being passed on as-is.
 */
export const createScheduledTaskSchema = (zod: typeof z) =>
  zod.object({
    taskId: zod.string().describe('The ID of the task'),
    pluginId: zod.string().describe('The ID of the plugin that owns the task'),
    scope: zod
      .enum(['global', 'local'])
      .describe(
        'Whether the task runs on one instance (global) or on every instance (local)',
      ),
    settings: zod
      .object({ version: zod.number() })
      .catchall(zod.any())
      .describe('The schedule settings of the task'),
    taskState: zod
      .discriminatedUnion('status', [
        zod.object({
          status: zod.literal('running'),
          startedAt: zod.string(),
          timesOutAt: zod.string().optional(),
          lastRunError: zod.string().optional(),
          lastRunEndedAt: zod.string().optional(),
        }),
        zod.object({
          status: zod.literal('idle'),
          startsAt: zod.string().optional(),
          lastRunError: zod.string().optional(),
          lastRunEndedAt: zod.string().optional(),
        }),
      ])
      .nullable()
      .describe(
        'The run state of the task, such as its status, next start time, and last run error',
      ),
    workerState: zod
      .object({ status: zod.enum(['initial-wait', 'idle', 'running']) })
      .nullable()
      .describe('The state of the worker running the task'),
  });

export const createScheduledTasksResponseSchema = (zod: typeof z) =>
  zod.object({ tasks: zod.array(createScheduledTaskSchema(zod)) });
