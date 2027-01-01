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
import {
  AuthService,
  DiscoveryService,
  PermissionsService,
  RootConfigService,
} from '@backstage/backend-plugin-api';
import { ActionsRegistryService } from '@backstage/backend-plugin-api/alpha';
import { InputError, NotAllowedError, ResponseError } from '@backstage/errors';
import {
  devToolsTaskSchedulerReadPermission,
  TaskApiTasksResponse,
} from '@backstage/plugin-devtools-common/alpha';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { z as zod } from 'zod/v3';
import {
  createScheduledTaskSchema,
  createScheduledTasksResponseSchema,
} from './scheduledTaskSchema';

const PLUGIN_REQUEST_TIMEOUT_MS = 10_000;

/** Rejects with the signal's reason if it aborts before the promise settles */
function abortable<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) {
    return Promise.reject(signal.reason);
  }
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(signal.reason);
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(resolve, reject).finally(() => {
      signal.removeEventListener('abort', onAbort);
    });
  });
}

export const createGetScheduledTasksAction = ({
  auth,
  config,
  discovery,
  permissions,
  actionsRegistry,
}: {
  auth: AuthService;
  config: RootConfigService;
  discovery: DiscoveryService;
  permissions: PermissionsService;
  actionsRegistry: ActionsRegistryService;
}) => {
  actionsRegistry.register({
    name: 'get-scheduled-tasks',
    title: 'Get Scheduled Tasks',
    attributes: {
      destructive: false,
      readOnly: true,
      idempotent: true,
    },
    description: `Returns the scheduled tasks registered by backend plugins, including each task's schedule settings, current state, and last run error.
Each plugin's response is checked against the expected task format; a plugin that returns an unexpected format is reported in the errors list.
If no plugin IDs are given, the plugins listed in the "devTools.scheduledTasks.plugins" configuration are queried.
A failure to reach one plugin, including a plugin that does not respond within 10 seconds, is reported in the errors list and does not fail the whole request.
Requires the "devtools.scheduler.read" permission.`,
    schema: {
      input: z =>
        z.object({
          pluginIds: z
            .array(z.string())
            .optional()
            .describe(
              'The IDs of the plugins to list scheduled tasks for, e.g. ["catalog", "search"]. Defaults to the plugins configured in devTools.scheduledTasks.plugins.',
            ),
        }),
      output: z =>
        z.object({
          tasks: z
            .array(createScheduledTaskSchema(z))
            .describe('The scheduled tasks'),
          errors: z
            .array(
              z.object({
                pluginId: z.string(),
                message: z.string(),
              }),
            )
            .describe('Plugins whose scheduled tasks could not be fetched'),
        }),
    },
    action: async ({ input, credentials }) => {
      const [decision] = await permissions.authorize(
        [{ permission: devToolsTaskSchedulerReadPermission }],
        { credentials },
      );
      if (decision.result !== AuthorizeResult.ALLOW) {
        throw new NotAllowedError('Unauthorized');
      }

      const pluginIds =
        input.pluginIds ??
        config.getOptionalStringArray('devTools.scheduledTasks.plugins') ??
        [];
      if (pluginIds.length === 0) {
        throw new InputError(
          'No plugin IDs were given and none are configured in devTools.scheduledTasks.plugins',
        );
      }

      const tasks: TaskApiTasksResponse[] = [];
      const errors: { pluginId: string; message: string }[] = [];

      await Promise.all(
        [...new Set(pluginIds)].map(async pluginId => {
          // One deadline for every step of the plugin's request, including
          // the token, the URL lookup, and reading the body, so one stalled
          // plugin can't hold back the results of the others
          const signal = AbortSignal.timeout(PLUGIN_REQUEST_TIMEOUT_MS);
          try {
            const { token } = await abortable(
              auth.getPluginRequestToken({
                onBehalfOf: credentials,
                targetPluginId: pluginId,
              }),
              signal,
            );
            const baseUrl = await abortable(
              discovery.getBaseUrl(pluginId),
              signal,
            );
            const response = await fetch(
              `${baseUrl}/.backstage/scheduler/v1/tasks`,
              { headers: { Authorization: `Bearer ${token}` }, signal },
            );
            if (!response.ok) {
              throw await ResponseError.fromResponse(response);
            }
            const parsed = createScheduledTasksResponseSchema(zod).safeParse(
              await response.json(),
            );
            if (!parsed.success) {
              throw new Error(
                `Unexpected scheduled tasks response format: ${parsed.error.message}`,
              );
            }
            tasks.push(...parsed.data.tasks);
          } catch (error) {
            errors.push({
              pluginId,
              message: error instanceof Error ? error.message : String(error),
            });
          }
        }),
      );

      return { output: { tasks, errors } };
    },
  });
};
