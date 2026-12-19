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
import { CronTime } from 'cron';
import { Duration } from 'luxon';
import { z } from 'zod/v4';
import { continuousTaskTiming } from './util';

function isValidOptionalDurationString(d: string | undefined): boolean {
  try {
    return !d || Duration.fromISO(d).isValid;
  } catch {
    return false;
  }
}

function isValidCronFormat(c: string | undefined): boolean {
  try {
    if (!c) {
      return false;
    }
    // parse cron format to ensure it's a valid format.
    // eslint-disable-next-line no-new
    new CronTime(c);
    return true;
  } catch {
    return false;
  }
}

function isValidTrigger(t: string): boolean {
  return t === 'manual' || t === 'continuous';
}

export const taskSettingsV2Schema = z
  .object({
    version: z.literal(2),
    cadence: z
      .string()
      .refine(isValidCronFormat, { message: 'Invalid cron' })
      .or(
        z.string().refine(isValidTrigger, {
          message: "Invalid trigger, expecting 'manual' or 'continuous'",
        }),
      )
      .or(
        z.string().refine(isValidOptionalDurationString, {
          message: 'Invalid duration, expecting ISO Period',
        }),
      ),
    timeoutAfterDuration: z.string().refine(isValidOptionalDurationString, {
      message: 'Invalid duration, expecting ISO Period',
    }),
    initialDelayDuration: z
      .string()
      .optional()
      .refine(isValidOptionalDurationString, {
        message: 'Invalid duration, expecting ISO Period',
      }),
  })
  .superRefine((settings, ctx) => {
    if (settings.cadence === 'continuous') {
      try {
        continuousTaskTiming(settings.timeoutAfterDuration);
      } catch (error) {
        ctx.addIssue({
          code: 'custom',
          path: ['timeoutAfterDuration'],
          message: (error as Error).message,
        });
      }
    }
  });

/**
 * The properties that control a scheduled task (version 2).
 */
export type TaskSettingsV2 = z.infer<typeof taskSettingsV2Schema>;

/** Returns undefined for invalid or unsupported task settings. */
export function tryParseTaskSettings(
  settingsJson: string,
): TaskSettingsV2 | undefined {
  try {
    return taskSettingsV2Schema.parse(JSON.parse(settingsJson));
  } catch {
    return undefined;
  }
}

/**
 * The shape of a task definition as returned by the service's REST API.
 */
export interface TaskApiTasksResponse {
  taskId: string;
  pluginId: string;
  scope: 'global' | 'local';
  settings: { version: number } & JsonObject;
  taskState:
    | {
        status: 'running';
        startedAt: string;
        timesOutAt?: string;
        lastRunError?: string;
        lastRunEndedAt?: string;
      }
    | {
        status: 'idle';
        startsAt?: string;
        lastRunError?: string;
        lastRunEndedAt?: string;
      }
    | null;
  workerState:
    | {
        status: 'initial-wait';
      }
    | {
        status: 'idle';
      }
    | {
        status: 'running';
      }
    | null;
}
