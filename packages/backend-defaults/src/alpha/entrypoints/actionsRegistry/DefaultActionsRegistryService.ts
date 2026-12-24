/*
 * Copyright 2025 The Backstage Authors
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
  BackstageCredentials,
  HttpAuthService,
  LoggerService,
  PermissionsRegistryService,
  PermissionsService,
  PluginMetadataService,
  RootConfigService,
} from '@backstage/backend-plugin-api';
import PromiseRouter from 'express-promise-router';
import { Router, json } from 'express';
import type { Writable } from 'node:stream';
import zodToJsonSchema from 'zod-to-json-schema';
import {
  getActionJsonSchema,
  invokeAction,
  prepareAction,
} from '@internal/backend';
import type {
  ActionsRegistryActionOptions,
  ActionsRegistryService,
  ActionsRegistrySchemas,
  ActionsServiceAction,
} from '@backstage/backend-plugin-api/alpha';
import { NotAllowedError, NotFoundError } from '@backstage/errors';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { filterActions } from './actionFilters';

type ActionEntry = [string, ActionsRegistryActionOptions<any>];

export class DefaultActionsRegistryService implements ActionsRegistryService {
  private actions: Map<string, ActionsRegistryActionOptions<any>> = new Map();

  private readonly logger: LoggerService;
  private readonly httpAuth: HttpAuthService;
  private readonly auth: AuthService;
  private readonly config: RootConfigService;
  private readonly metadata: PluginMetadataService;
  private readonly permissions: PermissionsService;
  private readonly permissionsRegistry: PermissionsRegistryService;

  private constructor(
    logger: LoggerService,
    httpAuth: HttpAuthService,
    auth: AuthService,
    config: RootConfigService,
    metadata: PluginMetadataService,
    permissions: PermissionsService,
    permissionsRegistry: PermissionsRegistryService,
  ) {
    this.logger = logger;
    this.httpAuth = httpAuth;
    this.auth = auth;
    this.config = config;
    this.metadata = metadata;
    this.permissions = permissions;
    this.permissionsRegistry = permissionsRegistry;
  }

  static create({
    httpAuth,
    logger,
    auth,
    config,
    metadata,
    permissions,
    permissionsRegistry,
  }: {
    httpAuth: HttpAuthService;
    logger: LoggerService;
    auth: AuthService;
    config: RootConfigService;
    metadata: PluginMetadataService;
    permissions: PermissionsService;
    permissionsRegistry: PermissionsRegistryService;
  }): DefaultActionsRegistryService {
    return new DefaultActionsRegistryService(
      logger,
      httpAuth,
      auth,
      config,
      metadata,
      permissions,
      permissionsRegistry,
    );
  }

  createRouter(): Router {
    const router = PromiseRouter();
    router.use('/.backstage/actions/', json());

    router.get('/.backstage/actions/v1/actions', async (req, res) => {
      const credentials = await this.httpAuth.credentials(req);
      const entries = Array.from(this.actions.entries()).filter(entry =>
        this.isActionAllowed(entry),
      );

      const allowedActions = await this.filterByPermissions(
        entries,
        credentials,
      );

      return res.json({
        actions: allowedActions.map(([id, action]) => ({
          id,
          name: action.name,
          title: action.title,
          description: action.description,
          pluginId: this.metadata.getId(),
          attributes: this.toActionAttributes(action),
          examples: action.examples,
          schema: getActionJsonSchema(action.schema, zodToJsonSchema),
        })),
      });
    });

    router.get('/.backstage/actions/v1/status', async (req, res) => {
      await this.httpAuth.credentials(req, { allow: ['service'] });

      return res.json({
        hasActions: this.actions.size > 0,
      });
    });

    const invokeHandler =
      (opts: { wrapped: boolean }) =>
      async (
        req: import('express').Request,
        res: import('express').Response,
      ) => {
        const credentials = await this.httpAuth.credentials(req);
        if (this.auth.isPrincipal(credentials, 'none')) {
          throw new NotAllowedError(
            `Actions must be invoked by an authenticated principal, not an anonymous request`,
          );
        }

        const action = this.actions.get(req.params.actionId);

        if (!action) {
          throw new NotFoundError(`Action "${req.params.actionId}" not found`);
        }

        if (!this.isActionAllowed([req.params.actionId, action])) {
          throw new NotFoundError(`Action "${req.params.actionId}" not found`);
        }

        if (action.visibilityPermission) {
          const [decision] = await this.permissions.authorize(
            [{ permission: action.visibilityPermission }],
            { credentials },
          );
          if (decision.result !== AuthorizeResult.ALLOW) {
            throw new NotFoundError(
              `Action "${req.params.actionId}" not found`,
            );
          }
        }

        const result = await invokeWithCancellation(res, signal =>
          invokeAction(action, {
            signal,
            id: req.params.actionId,
            input: opts.wrapped ? req.body.input : req.body,
            secrets: opts.wrapped ? req.body.secrets : undefined,
            credentials,
            logger: this.logger,
          }),
        );
        if (result) {
          res.json(result);
        }
      };

    // Deprecated: remove v1 invoke route once all callers have migrated to v2
    router.post(
      '/.backstage/actions/v1/actions/:actionId/invoke',
      invokeHandler({ wrapped: false }),
    );

    router.post(
      '/.backstage/actions/v2/actions/:actionId/invoke',
      invokeHandler({ wrapped: true }),
    );

    return router;
  }

  register<TSchema extends ActionsRegistrySchemas>(
    registration: ActionsRegistryActionOptions<TSchema>,
  ): void {
    const options = prepareAction(registration);
    const id = `${this.metadata.getId()}:${options.name}`;

    if (this.actions.has(id)) {
      throw new Error(`Action with id "${id}" is already registered`);
    }

    if (options.visibilityPermission) {
      this.permissionsRegistry.addPermissions([options.visibilityPermission]);
    }

    this.actions.set(id, options);
  }

  private isActionAllowed([id, action]: ActionEntry): boolean {
    const pluginSources = this.config.getOptionalStringArray(
      'backend.actions.pluginSources',
    );

    if (pluginSources && !pluginSources.includes(this.metadata.getId())) {
      return false;
    }

    return (
      filterActions(this.config, [
        {
          id,
          attributes: this.toActionAttributes(action),
        },
      ]).length === 1
    );
  }

  private toActionAttributes(
    action: ActionEntry[1],
  ): ActionsServiceAction['attributes'] {
    // Resolve optional attributes to the values exposed by ActionsService.
    return {
      destructive:
        action.attributes?.destructive ?? !action.attributes?.readOnly,
      idempotent: action.attributes?.idempotent ?? false,
      readOnly: action.attributes?.readOnly ?? false,
    };
  }

  private async filterByPermissions(
    entries: ActionEntry[],
    credentials: BackstageCredentials,
  ): Promise<ActionEntry[]> {
    const permissionedEntries = entries.filter(
      ([_, action]) => action.visibilityPermission,
    );

    if (permissionedEntries.length === 0) {
      return entries;
    }

    const decisions = await this.permissions.authorize(
      permissionedEntries.map(([_, action]) => ({
        permission: action.visibilityPermission!,
      })),
      { credentials },
    );

    const deniedIds = new Set(
      permissionedEntries
        .filter((_, index) => decisions[index].result !== AuthorizeResult.ALLOW)
        .map(([id]) => id),
    );

    return entries.filter(([id]) => !deniedIds.has(id));
  }
}

export async function invokeWithCancellation<T>(
  res: Writable,
  invoke: (signal: AbortSignal) => Promise<T>,
): Promise<T | undefined> {
  if (res.destroyed) {
    return undefined;
  }
  const controller = new AbortController();
  const onClose = () => controller.abort();
  res.once('close', onClose);
  try {
    const result = await invoke(controller.signal);
    return controller.signal.aborted ? undefined : result;
  } catch (error) {
    if (!controller.signal.aborted) {
      throw error;
    }
    return undefined;
  } finally {
    res.off('close', onClose);
  }
}
