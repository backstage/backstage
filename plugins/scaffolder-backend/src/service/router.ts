/*
 * Copyright 2020 The Backstage Authors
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

import { AsyncLocalStorage } from 'node:async_hooks';
import {
  AuditorService,
  AuditorServiceEvent,
  AuthService,
  BackstageCredentials,
  DatabaseService,
  HttpAuthService,
  LifecycleService,
  LoggerService,
  PermissionsRegistryService,
  PermissionsService,
  resolveSafeChildPath,
  SchedulerService,
} from '@backstage/backend-plugin-api';
import { validate, ValidatorResult } from 'jsonschema';
import {
  CompoundEntityRef,
  Entity,
  parseEntityRef,
  stringifyEntityRef,
  UserEntity,
} from '@backstage/catalog-model';
import { Config, readDurationFromConfig } from '@backstage/config';
import {
  ConflictError,
  InputError,
  NotAllowedError,
  NotFoundError,
} from '@backstage/errors';
import { ScmIntegrations } from '@backstage/integration';

import { EventsService } from '@backstage/plugin-events-node';

import {
  ConditionTransformer,
  createConditionAuthorizer,
  createConditionTransformer,
} from '@backstage/plugin-permission-node';
import {
  TaskSpec,
  TemplateEntityV1beta3,
  templateEntityV1beta3Validator,
} from '@backstage/plugin-scaffolder-common';
import {
  resolveParameterSteps,
  scaffolderActionPermissions,
  scaffolderTaskPermissions,
  scaffolderTemplatePermissions,
  taskCancelPermission,
  taskCreatePermission,
  taskReadPermission,
  taskResumePermission,
  templateDryRunPermission,
  templateManagementPermission,
  templateParameterReadPermission,
  templateStepReadPermission,
} from '@backstage/plugin-scaffolder-common/alpha';
import {
  TaskBroker,
  TaskFilters,
  SerializedTask,
  TaskStatus,
  TemplateAction,
  TemplateFilter,
  TemplateGlobal,
} from '@backstage/plugin-scaffolder-node';
import {
  AutocompleteHandler,
  CreatedTemplateFilter,
  CreatedTemplateGlobal,
  scaffolderActionPermissionResourceRef,
  scaffolderTaskPermissionResourceRef,
  scaffolderTemplatePermissionResourceRef,
  WorkspaceProvider,
} from '@backstage/plugin-scaffolder-node/alpha';
import { HumanDuration, JsonObject, JsonValue } from '@backstage/types';
import express from 'express';
import { Duration } from 'luxon';
import { pathToFileURL } from 'node:url';
import { randomUUID as uuid } from 'node:crypto';
import { z } from 'zod/v3';
import {
  DatabaseTaskStore,
  DefaultTemplateActionRegistry,
  TaskWorker,
} from '../scaffolder';
import { createDryRunner } from '../scaffolder/dryrun';
import { StorageTaskBroker } from '../scaffolder/tasks/StorageTaskBroker';
import { isTaskRecoveryEnabled } from '../scaffolder/tasks/taskRecoveryHelper';
import { InternalTaskSecrets } from '../scaffolder/tasks/types';
import { createOpenApiRouter } from '../schema/openapi';
import type { SerializedTask as SerializedTaskResponse } from '../schema/openapi/generated/models/SerializedTask.model';
import {
  checkPermission,
  checkTaskPermission,
  getAuthorizeConditions,
  getTaskPermissionDecisions,
} from '../util/checkPermissions';
import {
  findTemplate,
  getEntityBaseUrl,
  getWorkingDirectory,
  parseStringsParam,
} from './helpers';

import {
  convertFiltersToRecord,
  convertGlobalsToRecord,
  extractFilterMetadata,
  extractGlobalFunctionMetadata,
  extractGlobalValueMetadata,
} from '../util/templating';
import { createDefaultFilters } from '../lib/templating/filters/createDefaultFilters';
import {
  ActionPermissionRuleInput,
  isActionPermissionRuleInput,
  isTaskPermissionRuleInput,
  isTemplatePermissionRuleInput,
  ScaffolderPermissionRuleInput,
  TaskPermissionRuleInput,
  TemplatePermissionRuleInput,
} from './permissions';
import { CatalogService } from '@backstage/plugin-catalog-node';
import { authorizeTaskResume } from './resumeAuthorization';

import {
  scaffolderActionRules,
  scaffolderTaskRules,
  scaffolderTemplateRules,
} from './rules';
import {
  ActionsService,
  MetricsService,
} from '@backstage/backend-plugin-api/alpha';

/**
 * RouterOptions
 */
export interface RouterOptions {
  logger: LoggerService;
  config: Config;
  lifecycle?: LifecycleService;
  database: DatabaseService;
  catalog: CatalogService;
  scheduler?: SchedulerService;
  actions?: TemplateAction<any, any, any>[];
  /**
   * Sets the number of concurrent tasks that can be run at any given time on the TaskWorker
   * @defaultValue 10
   */
  concurrentTasksLimit?: number;
  taskBroker?: TaskBroker;
  additionalTemplateFilters?:
    | Record<string, TemplateFilter>
    | CreatedTemplateFilter<any, any>[];
  additionalTemplateGlobals?:
    | Record<string, TemplateGlobal>
    | CreatedTemplateGlobal[];
  additionalWorkspaceProviders?: Record<string, WorkspaceProvider>;
  permissions?: PermissionsService;
  permissionsRegistry: PermissionsRegistryService;
  permissionRules?: Array<ScaffolderPermissionRuleInput>;
  auth: AuthService;
  httpAuth: HttpAuthService;
  events?: EventsService;
  auditor?: AuditorService;
  autocompleteHandlers?: Record<string, AutocompleteHandler>;
  actionsRegistry: ActionsService;
  metrics: MetricsService;
}

function isSupportedTemplate(entity: TemplateEntityV1beta3) {
  return entity.apiVersion === 'scaffolder.backstage.io/v1beta3';
}

const readDuration = (
  config: Config,
  key: string,
  defaultValue: HumanDuration,
) => {
  if (config.has(key)) {
    return readDurationFromConfig(config, { key });
  }
  return defaultValue;
};

const taskOrderFields = new Set(['created_at', 'status', 'created_by']);

function formatSecretsValidationErrors(result: ValidatorResult) {
  return result.errors.map(err => {
    const property = err.property.replace(/^instance/, 'secrets');
    const secretName = err.argument;
    const message =
      err.name === 'required'
        ? `secrets.${secretName} is required`
        : `${property} ${err.message}`;
    return {
      ...err,
      property,
      message,
      instance: {},
    };
  });
}

async function validateSecrets(options: {
  template: TemplateEntityV1beta3;
  secrets: Record<string, unknown>;
  res: express.Response;
  auditorEvent?: AuditorServiceEvent;
}): Promise<boolean> {
  const { template, secrets, res, auditorEvent } = options;
  if (!template.spec.secrets?.schema) {
    return true;
  }

  const result = validate(secrets, template.spec.secrets.schema);
  if (result.valid) {
    return true;
  }

  await auditorEvent?.fail({
    error: new InputError('Secrets validation failed'),
  });

  res.status(400).json({
    errors: formatSecretsValidationErrors(result),
  });
  return false;
}

/**
 * Validates the values against the parameter steps that are visible, and
 * returns the values with those owned only by hidden steps removed.
 */
function validateParameterSteps(
  template: TemplateEntityV1beta3,
  values: Record<string, JsonValue>,
): { result?: ValidatorResult; values: Record<string, JsonValue> } {
  const parameters = [template.spec.parameters ?? []].flat();
  const resolved = resolveParameterSteps(
    values,
    parameters.map(schema => ({ schema, when: schema.when })),
  );
  for (const [index, schema] of parameters.entries()) {
    if (!resolved.visible[index]) continue;
    const result = validate(values, schema);
    if (!result.valid) {
      return { result, values: resolved.values };
    }
  }
  return { values: resolved.values };
}

function serializeTask(task: SerializedTask): SerializedTaskResponse {
  return {
    id: task.id,
    spec: task.spec,
    status: task.status,
    createdAt: task.createdAt,
    lastHeartbeatAt: task.lastHeartbeatAt,
    createdBy: task.createdBy,
  };
}

/**
 * A method to create a router for the scaffolder backend plugin.
 */
export async function createRouter(
  options: RouterOptions,
): Promise<express.Router> {
  const router = await createOpenApiRouter({
    middleware: [
      // Be generous in upload size to support a wide range of templates in dry-run mode.
      express.json({ limit: '10MB' }),
    ],
  });

  const {
    logger: parentLogger,
    config,
    database,
    catalog,
    actions = [],
    scheduler,
    additionalTemplateFilters,
    additionalTemplateGlobals,
    additionalWorkspaceProviders,
    permissions,
    permissionsRegistry,
    permissionRules,
    autocompleteHandlers = {},
    events: eventsService,
    auth,
    httpAuth,
    auditor,
    actionsRegistry,
    metrics,
  } = options;

  const concurrentTasksLimit =
    options.concurrentTasksLimit ??
    options.config.getOptionalNumber('scaffolder.concurrentTasksLimit');

  const logger = parentLogger.child({ plugin: 'scaffolder' });

  const workingDirectory = await getWorkingDirectory(config, logger);
  const integrations = ScmIntegrations.fromConfig(config);

  let taskBroker: TaskBroker;
  if (!options.taskBroker) {
    const databaseTaskStore = await DatabaseTaskStore.create({
      database,
      events: eventsService,
      recoverTasksEnabled: isTaskRecoveryEnabled(config),
    });
    taskBroker = new StorageTaskBroker(
      databaseTaskStore,
      logger,
      config,
      auth,
      additionalWorkspaceProviders,
      auditor,
    );

    if (scheduler && databaseTaskStore.listStaleTasks) {
      await scheduler.scheduleTask({
        id: 'close_stale_tasks',
        frequency: readDuration(
          config,
          'scaffolder.taskTimeoutJanitorFrequency',
          {
            minutes: 5,
          },
        ),
        timeout: { minutes: 15 },
        fn: async () => {
          const { tasks } = await databaseTaskStore.listStaleTasks({
            timeoutS: Duration.fromObject(
              readDuration(config, 'scaffolder.taskTimeout', {
                hours: 24,
              }),
            ).as('seconds'),
          });

          for (const task of tasks) {
            await databaseTaskStore.shutdownTask(task);
            logger.info(`Successfully closed stale task ${task.taskId}`);
          }
        },
      });
    }
  } else {
    taskBroker = options.taskBroker;
  }

  const actionRegistry = new DefaultTemplateActionRegistry(
    actionsRegistry,
    logger,
  );

  const templateExtensions = {
    additionalTemplateFilters: convertFiltersToRecord(
      additionalTemplateFilters,
    ),
    additionalTemplateGlobals: convertGlobalsToRecord(
      additionalTemplateGlobals,
    ),
  };

  const workers: TaskWorker[] = [];
  if (concurrentTasksLimit !== 0) {
    const gracefulShutdown = config.getOptionalBoolean(
      'scaffolder.EXPERIMENTAL_gracefulShutdown',
    );

    const worker = await TaskWorker.create({
      taskBroker,
      actionRegistry,
      integrations,
      logger,
      auditor,
      config,
      workingDirectory,
      concurrentTasksLimit,
      permissions,
      gracefulShutdown,
      metrics,
      ...templateExtensions,
    });

    workers.push(worker);
  }

  for (const action of actions) {
    actionRegistry.register(action);
  }

  const launchWorkers = () => workers.forEach(worker => worker.start());

  const shutdownWorkers = async () => {
    await Promise.allSettled(workers.map(worker => worker.stop()));
  };

  if (options.lifecycle) {
    options.lifecycle.addStartupHook(launchWorkers);
    options.lifecycle.addShutdownHook(shutdownWorkers);
  } else {
    launchWorkers();
  }

  const dryRunner = createDryRunner({
    actionRegistry,
    integrations,
    logger,
    auditor,
    workingDirectory,
    permissions,
    config,
    metrics,
    ...templateExtensions,
  });

  const templateRules: TemplatePermissionRuleInput[] = Object.values(
    scaffolderTemplateRules,
  );
  const actionRules: ActionPermissionRuleInput[] = Object.values(
    scaffolderActionRules,
  );
  const taskRules: TaskPermissionRuleInput[] =
    Object.values(scaffolderTaskRules);

  if (permissionRules) {
    templateRules.push(
      ...permissionRules.filter(isTemplatePermissionRuleInput),
    );
    actionRules.push(...permissionRules.filter(isActionPermissionRuleInput));
    taskRules.push(...permissionRules.filter(isTaskPermissionRuleInput));
  }

  const isTemplateAuthorized = createConditionAuthorizer(
    Object.values(templateRules),
  );
  const taskRuleset = permissionsRegistry.getPermissionRuleset(
    scaffolderTaskPermissionResourceRef,
  );
  const isTaskAuthorized = createConditionAuthorizer(taskRuleset);

  // Suspension rules evaluate against the live suspension, so task
  // permission checks that may use them carry it on the resource.
  const withLiveSuspension = async (task: SerializedTask) => ({
    ...task,
    suspension: await taskBroker.getLiveSuspension?.({ taskId: task.id }),
  });

  const taskTransformConditions: ConditionTransformer<TaskFilters> =
    createConditionTransformer(taskRuleset);

  permissionsRegistry.addResourceType({
    resourceRef: scaffolderTemplatePermissionResourceRef,
    permissions: scaffolderTemplatePermissions,
    rules: templateRules,
  });

  permissionsRegistry.addResourceType({
    resourceRef: scaffolderActionPermissionResourceRef,
    permissions: scaffolderActionPermissions,
    rules: actionRules,
  });

  permissionsRegistry.addResourceType({
    resourceRef: scaffolderTaskPermissionResourceRef,
    permissions: scaffolderTaskPermissions,
    rules: taskRules,
    getResources: async resourceRefs => {
      return Promise.all(
        resourceRefs.map(async taskId =>
          withLiveSuspension(await taskBroker.get(taskId)),
        ),
      );
    },
  });

  permissionsRegistry.addPermissions([
    taskCreatePermission,
    templateDryRunPermission,
    templateManagementPermission,
  ]);

  router
    .get(
      '/v2/templates/:namespace/:kind/:name/parameter-schema',
      async (req, res) => {
        const requestedTemplateRef = `${req.params.kind}:${req.params.namespace}/${req.params.name}`;

        const auditorEvent = await auditor?.createEvent({
          eventId: 'template-parameter-schema',
          request: req,
          meta: { templateRef: requestedTemplateRef },
        });

        try {
          const credentials = await httpAuth.credentials(req);

          const template = await authorizeTemplate(req.params, credentials);

          const parameters = [template.spec.parameters ?? []].flat();

          const presentation = template.spec.presentation;

          const templateRef = `${template.kind}:${
            template.metadata.namespace || 'default'
          }/${template.metadata.name}`;

          await auditorEvent?.success({ meta: { templateRef: templateRef } });

          res.json({
            title: template.metadata.title ?? template.metadata.name,
            ...(presentation ? { presentation } : {}),
            description: template.metadata.description,
            'ui:options': template.metadata['ui:options'],
            steps: parameters.map(({ when, ...schema }) => ({
              title:
                (schema.title as string) ??
                'Please enter the following information',
              description: schema.description as string,
              ...(typeof when === 'string' || typeof when === 'boolean'
                ? { when }
                : {}),
              schema,
            })),
            formDecorators:
              template.spec.formDecorators ??
              template.spec.EXPERIMENTAL_formDecorators,
          });
        } catch (err) {
          await auditorEvent?.fail({ error: err });
          throw err;
        }
      },
    )
    .get('/v2/actions', async (req, res) => {
      const auditorEvent = await auditor?.createEvent({
        eventId: 'action-fetch',
        request: req,
      });
      const credentials = await httpAuth.credentials(req);

      try {
        const list = await actionRegistry.list({ credentials });
        const actionsList = Array.from(list.values())
          .map(action => {
            return {
              id: action.id,
              description: action.description,
              examples: action.examples,
              schema: action.schema,
            };
          })
          .sort((a, b) => a.id.localeCompare(b.id));

        await auditorEvent?.success();

        res.json(actionsList);
      } catch (err) {
        await auditorEvent?.fail({ error: err });
        throw err;
      }
    })
    .post('/v2/tasks', async (req, res) => {
      const templateRef: string = req.body.templateRef;
      const { kind, namespace, name } = parseEntityRef(templateRef, {
        defaultKind: 'template',
      });

      const auditorEvent = await auditor?.createEvent({
        eventId: 'task',
        severityLevel: 'medium',
        request: req,
        meta: {
          actionType: 'create',
          templateRef: templateRef,
        },
      });

      try {
        const credentials = await httpAuth.credentials(req);
        await checkPermission({
          credentials,
          permissions: [taskCreatePermission],
          permissionService: permissions,
        });

        const userEntityRef = auth.isPrincipal(credentials, 'user')
          ? credentials.principal.userEntityRef
          : undefined;

        const userEntity = userEntityRef
          ? await catalog.getEntityByRef(userEntityRef, { credentials })
          : undefined;

        let auditLog = `Scaffolding task for ${templateRef}`;
        if (userEntityRef) {
          auditLog += ` created by ${userEntityRef}`;
        }
        logger.info(auditLog);

        const values = req.body.values;

        const template = await authorizeTemplate(
          { kind, namespace, name },
          credentials,
        );

        const { result: validationResult, values: filteredValues } =
          validateParameterSteps(template, values as Record<string, JsonValue>);

        if (validationResult) {
          await auditorEvent?.fail({
            // TODO(Rugvip): Seems like there aren't proper types for AggregateError yet
            error: (AggregateError as any)(
              validationResult.errors,
              'Could not create entity',
            ),
          });

          res.status(400).json({ errors: validationResult.errors });
          return;
        }

        const secretsValid = await validateSecrets({
          template,
          secrets: req.body.secrets ?? {},
          res,
          auditorEvent,
        });
        if (!secretsValid) {
          return;
        }

        const baseUrl = getEntityBaseUrl(template);

        const taskSpec: TaskSpec = {
          apiVersion: template.apiVersion,
          steps: template.spec.steps.map((step, index) => ({
            ...step,
            id: step.id ?? `step-${index + 1}`,
            name: step.name ?? step.action,
          })),
          EXPERIMENTAL_recovery: template.spec.EXPERIMENTAL_recovery,
          output: template.spec.output ?? {},
          parameters: filteredValues,
          user: {
            entity: userEntity as UserEntity,
            ref: userEntityRef,
          },
          templateInfo: {
            entityRef: stringifyEntityRef({ kind, name, namespace }),
            baseUrl,
            entity: {
              metadata: template.metadata,
            },
          },
        };

        const secrets: InternalTaskSecrets = {
          ...req.body.secrets,
          backstageToken: (credentials as any).token,
          __initiatorCredentials: JSON.stringify({
            ...credentials,
            // credentials.token is nonenumerable and will not be serialized, so we need to add it explicitly
            token: (credentials as any).token,
          }),
        };

        const result = await taskBroker.dispatch({
          spec: taskSpec,
          createdBy: userEntityRef,
          secrets,
        });

        await auditorEvent?.success({ meta: { taskId: result.taskId } });

        res.status(201).json({ id: result.taskId });
      } catch (err) {
        await auditorEvent?.fail({ error: err });
        throw err;
      }
    })
    .get('/v2/tasks', async (req, res) => {
      const auditorEvent = await auditor?.createEvent({
        eventId: 'task',
        request: req,
        meta: {
          actionType: 'list',
        },
      });

      try {
        const credentials = await httpAuth.credentials(req);

        if (!taskBroker.list) {
          throw new Error(
            'TaskBroker does not support listing tasks, please implement the list method on the TaskBroker.',
          );
        }

        const createdBy = parseStringsParam(req.query.createdBy, 'createdBy');
        const status = parseStringsParam(req.query.status, 'status');

        const order = parseStringsParam(req.query.order, 'order')?.map(item => {
          const match = item.match(/^(asc|desc):(.+)$/);
          if (!match) {
            throw new InputError(
              `Invalid order parameter "${item}", expected "<asc or desc>:<field name>"`,
            );
          }

          if (!taskOrderFields.has(match[2])) {
            throw new InputError(`Invalid order field "${match[2]}"`);
          }

          return {
            order: match[1] as 'asc' | 'desc',
            field: match[2],
          };
        });

        const { limit, offset } = req.query;

        const taskPermissionFilters = await getAuthorizeConditions({
          credentials: credentials,
          permission: taskReadPermission,
          permissionService: permissions,
          transformConditions: taskTransformConditions,
        });

        const taskList = await taskBroker.list({
          filters: {
            createdBy,
            status: status ? (status as TaskStatus[]) : undefined,
          },
          order,
          pagination: {
            limit,
            offset,
          },
          permissionFilters: taskPermissionFilters,
        });

        await auditorEvent?.success();

        res.status(200).json({
          tasks: taskList.tasks.map(serializeTask),
          totalTasks: taskList.totalTasks,
        });
      } catch (err) {
        await auditorEvent?.fail({ error: err });
        throw err;
      }
    })
    .get('/v2/tasks/:taskId', async (req, res) => {
      const { taskId } = req.params;

      const auditorEvent = await auditor?.createEvent({
        eventId: 'task',
        request: req,
        meta: {
          actionType: 'get',
          taskId: taskId,
        },
      });

      try {
        const credentials = await httpAuth.credentials(req);

        const task = await taskBroker.get(taskId);

        await checkTaskPermission({
          credentials,
          permissions: [taskReadPermission],
          permissionService: permissions,
          task: await withLiveSuspension(task),
          isTaskAuthorized,
        });

        if (!task) {
          throw new NotFoundError(`Task with id ${taskId} does not exist`);
        }

        await auditorEvent?.success();

        res.status(200).json(serializeTask(task));
      } catch (err) {
        await auditorEvent?.fail({ error: err });
        throw err;
      }
    })
    .post('/v2/tasks/:taskId/cancel', async (req, res) => {
      const { taskId } = req.params;

      const auditorEvent = await auditor?.createEvent({
        eventId: 'task',
        severityLevel: 'medium',
        request: req,
        meta: {
          actionType: 'cancel',
          taskId: taskId,
        },
      });

      try {
        const credentials = await httpAuth.credentials(req);
        const task = await taskBroker.get(taskId);
        // Requires both read and cancel permissions
        await checkTaskPermission({
          credentials,
          permissions: [taskCancelPermission, taskReadPermission],
          permissionService: permissions,
          task: task,
          isTaskAuthorized,
        });

        await taskBroker.cancel?.(taskId);

        await auditorEvent?.success();

        res.status(200).json({ status: 'cancelled' });
      } catch (err) {
        await auditorEvent?.fail({ error: err });
        throw err;
      }
    })

    .post('/v2/tasks/:taskId/resume', async (req, res) => {
      const { taskId } = req.params;
      const bodySchema = z.object({
        attempt: z.number().int().positive(),
        key: z.string().min(1),
        triggerId: z.string().min(1),
        payload: z.record(z.unknown()).optional().default({}),
        // Caller-supplied identity is intentionally ignored. resumedBy is
        // always derived from authenticated credentials below.
        resumedBy: z.unknown().optional(),
      });
      const body = await bodySchema.parseAsync(req.body).catch(e => {
        throw new InputError(`Malformed request: ${e}`);
      });

      const auditorEvent = await auditor?.createEvent({
        eventId: 'task',
        severityLevel: 'medium',
        request: req,
        meta: {
          actionType: 'resume',
          taskId,
          attempt: body.attempt,
          suspensionKey: body.key,
          triggerId: body.triggerId,
        },
      });

      let suspension:
        | Awaited<ReturnType<NonNullable<TaskBroker['getLiveSuspension']>>>
        | undefined;
      let requestedSuspension:
        | Awaited<ReturnType<NonNullable<TaskBroker['getSuspension']>>>
        | undefined;
      try {
        const credentials = await httpAuth.credentials(req);
        const task = await taskBroker.get(taskId);
        if (
          !taskBroker.getSuspension ||
          !taskBroker.getLiveSuspension ||
          !taskBroker.resume
        ) {
          throw new InputError(
            'TaskBroker does not support resuming suspended tasks',
          );
        }
        const [readDecision, resumeDecision] = await getTaskPermissionDecisions(
          {
            credentials,
            permissions: [taskReadPermission, taskResumePermission],
            permissionService: permissions,
          },
        );
        // Load the live suspension of the current attempt, independent of
        // the requested key, so a retry that parked on a different key
        // cannot pull back a previous attempt's suspension. The exact
        // requested suspension is only used, after authorization, to
        // distinguish a consumed key from an unknown one.
        suspension = await taskBroker.getLiveSuspension({ taskId });
        requestedSuspension =
          suspension?.attempt === body.attempt && suspension?.key === body.key
            ? suspension
            : await taskBroker.getSuspension({
                taskId,
                attempt: body.attempt,
                key: body.key,
              });

        let callerRefs: string[] = [];
        let resumedBy = 'none';
        if (auth.isPrincipal(credentials, 'user')) {
          resumedBy = credentials.principal.userEntityRef;
          callerRefs = [resumedBy];
          const userEntity = await catalog
            .getEntityByRef(resumedBy, { credentials })
            .catch(() => undefined);
          callerRefs.push(
            ...(userEntity?.relations
              ?.filter(relation => relation.type === 'memberOf')
              .map(relation => relation.targetRef) ?? []),
          );
        } else if (auth.isPrincipal(credentials, 'service')) {
          resumedBy = credentials.principal.subject;
        }

        const authorization = authorizeTaskResume({
          readDecision,
          resumeDecision,
          isTaskAuthorized,
          task,
          callerRefs,
          suspension,
          requestedSuspension,
          attempt: body.attempt,
          key: body.key,
          triggerId: body.triggerId,
        });
        if (authorization.result === 'deny') {
          if (authorization.status === 403) {
            throw new NotAllowedError(authorization.message);
          }
          if (authorization.status === 404) {
            throw new NotFoundError(authorization.message);
          }
          throw new ConflictError(authorization.message);
        }

        const trigger = suspension?.resumeOn.find(
          candidate => candidate.id === body.triggerId,
        );
        if (trigger?.schema) {
          const validation = validate(body.payload, trigger.schema);
          if (!validation.valid) {
            throw new InputError(
              `Resume payload does not match trigger schema: ${validation.errors
                .map(error => error.stack)
                .join(', ')}`,
            );
          }
        }

        await taskBroker.resume({
          taskId,
          attempt: body.attempt,
          key: body.key,
          triggerId: body.triggerId,
          payload: body.payload as JsonObject,
          resumedBy,
        });

        await auditorEvent?.success({
          meta: {
            resumedBy,
            outcome: 'resumed',
            policyContext:
              suspension?.policyContext ?? requestedSuspension?.policyContext,
          },
        });
        res.status(200).json({ status: 'resumed' });
      } catch (err) {
        await auditorEvent?.fail({
          error: err,
          meta: {
            outcome: 'rejected',
            // Fall back to the requested suspension so a rejected resume
            // against an already-consumed key still records the policy
            // context that governed it.
            policyContext:
              suspension?.policyContext ?? requestedSuspension?.policyContext,
          },
        });
        throw err;
      }
    })
    .post('/v2/tasks/:taskId/retry', async (req, res) => {
      const { taskId } = req.params;

      const auditorEvent = await auditor?.createEvent({
        eventId: 'task',
        severityLevel: 'medium',
        request: req,
        meta: {
          actionType: 'retry',
          taskId: taskId,
        },
      });

      try {
        const credentials = await httpAuth.credentials(req);
        const task = await taskBroker.get(taskId);

        // Requires both read and create permissions
        await checkPermission({
          credentials,
          permissions: [taskCreatePermission],
          permissionService: permissions,
        });

        await checkTaskPermission({
          credentials,
          permissions: [taskReadPermission],
          permissionService: permissions,
          task: await withLiveSuspension(task),
          isTaskAuthorized,
        });

        // Validate secrets against template schema if defined
        if (task.spec.templateInfo?.entityRef) {
          const templateEntityRef = parseEntityRef(
            task.spec.templateInfo.entityRef,
            { defaultKind: 'template' },
          );
          const template = await authorizeTemplate(
            templateEntityRef,
            credentials,
          );

          const secretsValid = await validateSecrets({
            template,
            secrets: req.body.secrets ?? {},
            res,
            auditorEvent,
          });
          if (!secretsValid) {
            return;
          }
        }

        await auditorEvent?.success();

        const { token } = await auth.getPluginRequestToken({
          onBehalfOf: credentials,
          targetPluginId: 'catalog',
        });

        const secrets: InternalTaskSecrets = {
          ...req.body.secrets,
          backstageToken: token,
          __initiatorCredentials: JSON.stringify({
            ...credentials,
            // credentials.token is nonenumerable and will not be serialized, so we need to add it explicitly
            token: (credentials as any).token,
          }),
        };

        await taskBroker.retry?.({ secrets, taskId });
        res.status(201).json({ id: taskId });
      } catch (err) {
        await auditorEvent?.fail({ error: err });
        throw err;
      }
    });
  (router as express.Router).get(
    '/v2/tasks/:taskId/eventstream',
    async (req, res) => {
      const { taskId } = req.params;

      // The client may disconnect while we are still authorizing the request.
      // Track it from the start, since a 'close' listener registered after the
      // awaits below would never fire and the subscription would leak.
      let clientClosed = false;
      req.on('close', () => {
        clientClosed = true;
      });
      const isClientGone = () =>
        clientClosed || req.destroyed || res.destroyed || res.writableEnded;

      const auditorEvent = await auditor?.createEvent({
        eventId: 'task',
        request: req,
        meta: {
          actionType: 'stream',
          taskId: taskId,
        },
      });

      try {
        const credentials = await httpAuth.credentials(req);
        const task = await taskBroker.get(taskId);

        await checkTaskPermission({
          credentials,
          permissions: [taskReadPermission],
          permissionService: permissions,
          task: await withLiveSuspension(task),
          isTaskAuthorized,
        });

        const after =
          req.query.after !== undefined ? Number(req.query.after) : undefined;

        if (isClientGone()) {
          logger.debug(
            `Event stream observing taskId '${taskId}' closed before opening`,
          );
          await auditorEvent?.success();
          return;
        }

        logger.debug(`Event stream observing taskId '${taskId}' opened`);

        // Mandatory headers and http status to keep connection open
        res.writeHead(200, {
          Connection: 'keep-alive',
          'Cache-Control': 'no-cache',
          'Content-Type': 'text/event-stream',
        });

        // After client opens connection send all events as string
        const subscription = taskBroker.event$({ taskId, after }).subscribe({
          error: async error => {
            logger.error(
              `Received error from event stream when observing taskId '${taskId}', ${error}`,
            );
            await auditorEvent?.fail({ error: error });
            res.end();
          },
          next: ({ events }) => {
            if (isClientGone()) {
              subscription.unsubscribe();
              return;
            }
            let shouldUnsubscribe = false;
            for (const event of events) {
              res.write(
                `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`,
              );
              if (event.type === 'completion' && !event.isTaskRecoverable) {
                shouldUnsubscribe = true;
              }
            }
            // res.flush() is only available with the compression middleware
            res.flush?.();
            if (shouldUnsubscribe) {
              subscription.unsubscribe();
              res.end();
            }
          },
        });

        // When client closes connection we update the clients list
        // avoiding the disconnected one. The close event is emitted from the
        // socket, so bind the handler to the async context of this request.
        req.on(
          'close',
          AsyncLocalStorage.bind(async () => {
            subscription.unsubscribe();
            logger.debug(`Event stream observing taskId '${taskId}' closed`);
            await auditorEvent?.success();
          }),
        );
      } catch (err) {
        await auditorEvent?.fail({ error: err });
        throw err;
      }
    },
  );
  router
    .get('/v2/tasks/:taskId/events', async (req, res) => {
      const { taskId } = req.params;

      const auditorEvent = await auditor?.createEvent({
        eventId: 'task',
        request: req,
        meta: {
          actionType: 'events',
          taskId: taskId,
        },
      });

      try {
        const credentials = await httpAuth.credentials(req);
        const task = await taskBroker.get(taskId);

        await checkTaskPermission({
          credentials,
          permissions: [taskReadPermission],
          permissionService: permissions,
          task: await withLiveSuspension(task),
          isTaskAuthorized,
        });

        const after =
          req.query.after !== undefined ? Number(req.query.after) : undefined;

        // cancel the request after 30 seconds. this aligns with the recommendations of RFC 6202.
        const timeout = setTimeout(() => {
          res.json([]);
        }, 30_000);

        // Get all known events after an id (always includes the completion event) and return the first callback
        const subscription = taskBroker.event$({ taskId, after }).subscribe({
          error: async error => {
            logger.error(
              `Received error from event stream when observing taskId '${taskId}', ${error}`,
            );
            await auditorEvent?.fail({ error: error });
          },
          next: async ({ events }) => {
            clearTimeout(timeout);
            subscription.unsubscribe();
            await auditorEvent?.success();
            res.json(events);
          },
        });

        // When client closes connection we update the clients list
        // avoiding the disconnected one
        req.on('close', () => {
          subscription.unsubscribe();
          clearTimeout(timeout);
        });
      } catch (err) {
        await auditorEvent?.fail({ error: err });
        throw err;
      }
    })
    .post('/v2/dry-run', async (req, res) => {
      const auditorEvent = await auditor?.createEvent({
        eventId: 'task',
        request: req,
        meta: {
          actionType: 'dry-run',
        },
      });

      try {
        const credentials = await httpAuth.credentials(req);
        await checkPermission({
          credentials,
          permissions: [taskCreatePermission, templateDryRunPermission],
          permissionService: permissions,
        });

        const bodySchema = z.object({
          template: z.unknown(),
          values: z.record(z.unknown()),
          secrets: z.record(z.string()).optional(),
          directoryContents: z.array(
            z.object({ path: z.string(), base64Content: z.string() }),
          ),
        });
        const body = await bodySchema.parseAsync(req.body).catch(e => {
          throw new InputError(`Malformed request: ${e}`);
        });

        const template = body.template as TemplateEntityV1beta3;
        if (!(await templateEntityV1beta3Validator.check(template))) {
          throw new InputError('Input template is not a template');
        }

        const userEntityRef = auth.isPrincipal(credentials, 'user')
          ? credentials.principal.userEntityRef
          : undefined;

        const userEntity = userEntityRef
          ? await catalog.getEntityByRef(userEntityRef, { credentials })
          : undefined;

        const templateRef: string = `${template.kind}:${
          template.metadata.namespace || 'default'
        }/${template.metadata.name}`;

        const { result: validationResult, values: dryRunFilteredValues } =
          validateParameterSteps(
            template,
            body.values as Record<string, JsonValue>,
          );

        if (validationResult) {
          await auditorEvent?.fail({
            // TODO(Rugvip): Seems like there aren't proper types for AggregateError yet
            error: (AggregateError as any)(
              validationResult.errors,
              'Could not execute dry run',
            ),
            meta: {
              templateRef: templateRef,
              parameters: template.spec.parameters,
            },
          });

          res.status(400).json({ errors: validationResult.errors });
          return;
        }

        const secretsValid = await validateSecrets({
          template,
          secrets: body.secrets ?? {},
          res,
          auditorEvent,
        });
        if (!secretsValid) {
          return;
        }

        const steps = template.spec.steps.map((step, index) => ({
          ...step,
          id: step.id ?? `step-${index + 1}`,
          name: step.name ?? step.action,
        }));

        const dryRunId = uuid();
        const contentsPath = resolveSafeChildPath(
          workingDirectory,
          `dry-run-content-${dryRunId}`,
        );
        const templateInfo = {
          entityRef: 'template:default/dry-run',
          entity: {
            metadata: template.metadata,
          },
          baseUrl: pathToFileURL(
            resolveSafeChildPath(contentsPath, 'template.yaml'),
          ).toString(),
        };

        const result = await dryRunner({
          spec: {
            apiVersion: template.apiVersion,
            steps,
            output: template.spec.output ?? {},
            parameters: dryRunFilteredValues as JsonObject,
            user: {
              entity: userEntity as UserEntity,
              ref: userEntityRef,
            },
          },
          templateInfo: templateInfo,
          directoryContents: (body.directoryContents ?? []).map(file => ({
            path: file.path,
            content: Buffer.from(file.base64Content, 'base64'),
          })),
          secrets: {
            ...body.secrets,
            backstageToken: (credentials as any).token,
          },
          credentials,
        });

        await auditorEvent?.success({
          meta: {
            templateRef: templateRef,
            parameters: template.spec.parameters,
          },
        });

        res.status(200).json({
          ...result,
          steps,
          directoryContents: result.directoryContents.map(file => ({
            path: file.path,
            executable: file.executable,
            base64Content: file.content.toString('base64'),
          })),
        });
      } catch (err) {
        await auditorEvent?.fail({ error: err });
        throw err;
      }
    })
    .post('/v2/autocomplete/:provider/:resource', async (req, res) => {
      const { token, context } = req.body;
      const { provider, resource } = req.params;

      if (!token) throw new InputError('Missing token query parameter');

      if (!autocompleteHandlers[provider]) {
        throw new InputError(`Unsupported provider: ${provider}`);
      }

      const { results } = await autocompleteHandlers[provider]({
        resource,
        token,
        context,
      });

      res.status(200).json({ results });
    })
    .get('/v2/templating-extensions', async (_req, res) => {
      res.status(200).json({
        filters: {
          ...extractFilterMetadata(createDefaultFilters({ integrations })),
          ...extractFilterMetadata(additionalTemplateFilters),
        },
        globals: {
          functions: extractGlobalFunctionMetadata(additionalTemplateGlobals),
          values: extractGlobalValueMetadata(additionalTemplateGlobals),
        },
      });
    });

  const app = express();
  app.set('logger', logger);
  app.use('/', router);

  async function authorizeTemplate(
    entityRef: CompoundEntityRef,
    credentials: BackstageCredentials,
  ) {
    const template = await findTemplate({
      catalog,
      entityRef,
      credentials,
    });

    if (!isSupportedTemplate(template)) {
      throw new InputError(
        `Unsupported apiVersion field in schema entity, ${
          (template as Entity).apiVersion
        }`,
      );
    }

    if (!permissions) {
      return template;
    }

    const [parameterDecision, stepDecision] =
      await permissions.authorizeConditional(
        [
          { permission: templateParameterReadPermission },
          { permission: templateStepReadPermission },
        ],
        { credentials },
      );

    // Authorize parameters
    if (Array.isArray(template.spec.parameters)) {
      template.spec.parameters = template.spec.parameters.filter(step =>
        isTemplateAuthorized(parameterDecision, step),
      );
    } else if (
      template.spec.parameters &&
      !isTemplateAuthorized(parameterDecision, template.spec.parameters)
    ) {
      template.spec.parameters = undefined;
    }

    // Authorize steps
    template.spec.steps = template.spec.steps.filter(step =>
      isTemplateAuthorized(stepDecision, step),
    );

    return template;
  }

  return app;
}
