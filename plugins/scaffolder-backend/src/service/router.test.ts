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

import { DatabaseManager } from '@backstage/backend-defaults/database';
import { ConfigReader } from '@backstage/config';
import { ConflictError } from '@backstage/errors';
import express from 'express';
import { AsyncLocalStorage } from 'node:async_hooks';
import request from 'supertest';
import ObservableImpl from 'zen-observable';

import { stringifyEntityRef, UserEntity } from '@backstage/catalog-model';
import {
  createTemplateAction,
  TaskBroker,
  TemplateFilter,
  TemplateGlobal,
  SerializedTaskEvent,
  SerializedTask,
  TaskFilters,
} from '@backstage/plugin-scaffolder-node';
import { TaskSpec } from '@backstage/plugin-scaffolder-common';
import { JsonValue } from '@backstage/types';
import { StorageTaskBroker } from '../scaffolder/tasks/StorageTaskBroker';
import {
  AuthorizeResult,
  ConditionalPolicyDecision,
} from '@backstage/plugin-permission-common';
import {
  createPermissionIntegrationRouter,
  makeCreatePermissionRule,
} from '@backstage/plugin-permission-node';
import { z as zod } from 'zod/v3';
import { wrapServer } from '@backstage/backend-openapi-test-utils';
import {
  mockCredentials,
  mockErrorHandler,
  mockServices,
} from '@backstage/backend-test-utils';
import {
  AutocompleteHandler,
  CreatedTemplateFilter,
  CreatedTemplateGlobal,
  createTemplateFilter,
  createTemplateGlobalFunction,
  createTemplateGlobalValue,
} from '@backstage/plugin-scaffolder-node/alpha';
import { catalogServiceMock } from '@backstage/plugin-catalog-node/testUtils';
import { AuditorService, DatabaseService } from '@backstage/backend-plugin-api';
import { createDebugLogAction } from '../scaffolder/actions/builtin';
import { ScmIntegrations } from '@backstage/integration';
import {
  extractFilterMetadata,
  extractGlobalFunctionMetadata,
  extractGlobalValueMetadata,
} from '../util/templating';
import { createDefaultFilters } from '../lib/templating/filters/createDefaultFilters';
import { createRouter } from './router';
import { DatabaseTaskStore } from '../scaffolder/tasks/DatabaseTaskStore';
import {
  actionsRegistryServiceMock,
  metricsServiceMock,
} from '@backstage/backend-test-utils/alpha';
import { ActionsService } from '@backstage/backend-plugin-api/alpha';

function createDatabase(): DatabaseService {
  return DatabaseManager.fromConfig(
    new ConfigReader({
      backend: {
        database: {
          client: 'better-sqlite3',
          connection: ':memory:',
        },
      },
    }),
  ).forPlugin('scaffolder', {
    logger: mockServices.logger.mock(),
    lifecycle: mockServices.lifecycle.mock(),
  });
}

const config = new ConfigReader({});

// Returns a new mock template object each time to avoid mutation issues.
// Accepts optional spec overrides that are merged with the base spec.
const generateMockTemplate = (specOverrides?: Record<string, unknown>) => ({
  apiVersion: 'scaffolder.backstage.io/v1beta3',
  kind: 'Template',
  metadata: {
    description: 'Create a new CRA website project',
    name: 'create-react-app-template',
    tags: ['experimental', 'react', 'cra'],
    title: 'Create React App Template',
    annotations: {
      'backstage.io/managed-by-location': 'url:https://dev.azure.com',
    },
  },
  spec: {
    owner: 'web@example.com',
    type: 'website',
    steps: [
      {
        id: 'step-one',
        name: 'First log',
        action: 'debug:log',
        input: {
          message: 'hello',
        },
      },
      {
        id: 'step-two',
        name: 'Second log',
        action: 'debug:log',
        input: {
          message: 'world',
        },
        'backstage:permissions': {
          tags: ['steps-tag'],
        },
      },
    ],
    parameters: [
      {
        type: 'object',
        required: ['requiredParameter1'],
        properties: {
          requiredParameter1: {
            type: 'string',
            description: 'Required parameter 1',
          },
        },
      },
      {
        type: 'object',
        required: ['requiredParameter2'],
        'backstage:permissions': {
          tags: ['parameters-tag'],
        },
        properties: {
          requiredParameter2: {
            type: 'string',
            description: 'Required parameter 2',
          },
        },
      },
    ],
    ...specOverrides,
  },
});

const mockUser: UserEntity = {
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'User',
  metadata: {
    name: 'mock',
    annotations: {
      'google.com/email': 'bobby@tables.com',
    },
  },
  spec: {
    profile: {
      displayName: 'Robert Tables of the North',
    },
  },
};

const createTestRouter = async (
  overrides: {
    additionalTemplateFilters?:
      | Record<string, TemplateFilter>
      | CreatedTemplateFilter<any, any>[];
    additionalTemplateGlobals?:
      | Record<string, TemplateGlobal>
      | CreatedTemplateGlobal[];
    autocompleteHandlers?: Record<string, AutocompleteHandler>;
    actionsRegistry?: ActionsService;
    auditor?: AuditorService;
    entities?: any[];
  } = {},
) => {
  const logger = mockServices.logger.mock({
    child: () => logger,
  });

  const databaseTaskStore = await DatabaseTaskStore.create({
    database: createDatabase(),
  });

  const taskBroker = new StorageTaskBroker(databaseTaskStore, logger, config);

  jest.spyOn(taskBroker, 'dispatch');
  jest.spyOn(taskBroker, 'claim');
  jest.spyOn(taskBroker, 'cancel');
  jest.spyOn(taskBroker, 'retry');
  jest.spyOn(taskBroker, 'list');
  jest.spyOn(taskBroker, 'get');
  jest.spyOn(taskBroker, 'vacuumTasks');
  jest.spyOn(taskBroker, 'event$');

  const entities = overrides.entities ?? [generateMockTemplate(), mockUser];
  const catalog = catalogServiceMock({ entities });
  const permissions = mockServices.permissions();
  const auth = mockServices.auth();
  const httpAuth = mockServices.httpAuth();
  const events = mockServices.events();

  const permissionIntegrationRouter = createPermissionIntegrationRouter();
  const permissionsRegistry = mockServices.permissionsRegistry.mock({
    addResourceType: resource =>
      permissionIntegrationRouter.addResourceType({
        ...resource,
        resourceType: resource.resourceRef.resourceType,
      }),
    addPermissionRules: permissionIntegrationRouter.addPermissionRules,
    getPermissionRuleset: permissionIntegrationRouter.getPermissionRuleset,
  });
  const router = await createRouter({
    logger,
    config: new ConfigReader({}),
    database: createDatabase(),
    catalog,
    taskBroker,
    permissions,
    permissionsRegistry,
    auth,
    httpAuth,
    events,
    auditor: overrides.auditor,
    additionalTemplateFilters: overrides.additionalTemplateFilters,
    additionalTemplateGlobals: overrides.additionalTemplateGlobals,
    autocompleteHandlers: overrides.autocompleteHandlers,
    actions: [
      createTemplateAction({
        id: 'test',
        description: 'test',
        schema: {
          input: z =>
            z.object({
              test: z.string(),
            }),
        },
        handler: async () => {},
      }),
      createDebugLogAction(),
    ],
    actionsRegistry: overrides.actionsRegistry ?? actionsRegistryServiceMock(),
    metrics: metricsServiceMock.mock(),
  });

  router.use(mockErrorHandler());
  const wrappedRouter = await wrapServer(express().use(router));
  return {
    router: wrappedRouter,
    unwrappedRouter: router,
    logger,
    taskBroker,
    permissions,
    permissionsRegistry,
    catalog,
  };
};

describe('scaffolder router', () => {
  const credentials = mockCredentials.user();

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /v2/actions', () => {
    it('lists available actions', async () => {
      const { router } = await createTestRouter();
      const response = await request(router).get('/v2/actions').send();
      expect(response.status).toEqual(200);
      expect(response.body[0].id).toBeDefined();
      expect(response.body.length).toBe(2);
    });

    it('should include actions from the remote actions registry', async () => {
      const mockActionsRegistry = actionsRegistryServiceMock();
      mockActionsRegistry.register({
        name: 'my-demo-action',
        title: 'Test',
        description: 'Test',
        schema: {
          input: z => z.object({ name: z.string() }),
          output: z => z.object({ name: z.string() }),
        },
        action: async () => ({ output: { name: 'test' } }),
      });
      const { router } = await createTestRouter({
        actionsRegistry: mockActionsRegistry,
      });
      const response = await request(router).get('/v2/actions').send();

      expect(response.status).toEqual(200);
      expect(response.body.length).toBe(3);

      expect(response.body).toContainEqual({
        description: 'Test',
        id: 'test:my-demo-action',
        schema: {
          input: {
            $schema: 'http://json-schema.org/draft-07/schema#',
            additionalProperties: false,
            properties: { name: { type: 'string' } },
            required: ['name'],
            type: 'object',
          },
          output: {
            $schema: 'http://json-schema.org/draft-07/schema#',
            additionalProperties: false,
            properties: { name: { type: 'string' } },
            required: ['name'],
            type: 'object',
          },
        },
      });
    });
  });

  describe('GET /v2/templating-extensions', () => {
    it('lists template filters and globals', async () => {
      const { router } = await createTestRouter();
      const response = await request(router)
        .get('/v2/templating-extensions')
        .send();
      expect(response.status).toEqual(200);
      const integrations = ScmIntegrations.fromConfig(config);

      expect(response.body).toMatchObject({
        filters: {
          ...extractFilterMetadata(createDefaultFilters({ integrations })),
        },
        globals: {
          functions: {},
          values: {},
        },
      });
    });

    it('should include legacy template filters in templating extensions', async () => {
      const { router } = await createTestRouter({
        additionalTemplateFilters: {
          foo: (s: JsonValue) => s,
          bar: (bar: JsonValue) => !!bar,
          baz: (what: JsonValue, ever: JsonValue) =>
            String(what) + String(ever),
        } as Record<string, TemplateFilter>,
      });

      const response = await request(router)
        .get('/v2/templating-extensions')
        .send();
      expect(response.status).toEqual(200);

      const integrations = ScmIntegrations.fromConfig(config);

      expect(response.body).toMatchObject({
        filters: {
          ...extractFilterMetadata(createDefaultFilters({ integrations })),
          ...extractFilterMetadata({
            foo: (s: JsonValue) => s,
            bar: (bar: JsonValue) => !!bar,
            baz: (what: JsonValue, ever: JsonValue) =>
              String(what) + String(ever),
          }),
        },
        globals: {
          functions: {},
          values: {},
        },
      });
    });

    it('should include created template filters in templating extensions', async () => {
      const { router } = await createTestRouter({
        additionalTemplateFilters: [
          createTemplateFilter({
            id: 'foo',
            schema: z =>
              z
                .function()
                .args(z.any().describe('a value'))
                .returns(z.any().describe('same value')),
            filter: s => s,
          }),
          createTemplateFilter({
            id: 'bar',
            filter: bar => !!bar,
          }),
          createTemplateFilter({
            id: 'baz',
            description: 'append the argument to the incoming value',
            schema: z =>
              z
                .function()
                .args(
                  z.string(),
                  z.string().describe('value to append to input'),
                )
                .returns(z.string().describe('input+suffix')),
            filter: (what, ever) => what + ever,
          }),
          createTemplateFilter({
            id: 'blah',
            schema: z =>
              z
                .function()
                .args(
                  z.number(),
                  z.number().describe('factor by which to multiply input'),
                  z
                    .number()
                    .describe('addend by which to increase input * factor'),
                ),
            filter: (base, factor, addend) => base * factor + addend,
          }),
        ],
      });

      const response = await request(router)
        .get('/v2/templating-extensions')
        .send();

      expect(response.status).toEqual(200);

      const integrations = ScmIntegrations.fromConfig(config);

      expect(response.body.filters).toMatchObject({
        ...extractFilterMetadata(createDefaultFilters({ integrations })),
        foo: expect.any(Object),
        bar: expect.any(Object),
        baz: expect.any(Object),
        blah: expect.any(Object),
      });
    });

    it('should include legacy template globals in templating extensions', async () => {
      const { router } = await createTestRouter({
        additionalTemplateGlobals: {
          nul: null,
          nop: (x: JsonValue) => x,
        } as Record<string, TemplateGlobal>,
      });

      const response = await request(router)
        .get('/v2/templating-extensions')
        .send();

      expect(response.status).toEqual(200);

      expect(response.body.globals).toMatchObject({
        functions: extractGlobalFunctionMetadata({
          nul: null,
          nop: (x: JsonValue) => x,
        }),
        values: extractGlobalValueMetadata({
          nul: null,
          nop: (x: JsonValue) => x,
        }),
      });
    });

    it('should include created template globals in templating extensions', async () => {
      const { router } = await createTestRouter({
        additionalTemplateGlobals: [
          createTemplateGlobalValue({
            id: 'nul',
            description: 'null value',
            value: null,
          }),
          createTemplateGlobalFunction({
            id: 'nop',
            description: 'nop function',
            schema: z =>
              z
                .function()
                .args(z.any().describe('input'))
                .returns(z.any().describe('output')),
            fn: (x: JsonValue) => x,
          }),
        ],
      });
      const response = await request(router)
        .get('/v2/templating-extensions')
        .send();
      expect(response.status).toEqual(200);

      expect(response.body.globals).toMatchObject({
        functions: expect.objectContaining({
          nop: expect.any(Object),
        }),
        values: expect.objectContaining({
          nul: expect.any(Object),
        }),
      });
    });
  });

  describe('GET /v2/templates/:namespace/:kind/:name/parameter-schema', () => {
    it('returns the parameter schema', async () => {
      const { router, permissions } = await createTestRouter();
      jest
        .spyOn(permissions, 'authorizeConditional')
        .mockImplementationOnce(async () => [
          {
            result: AuthorizeResult.ALLOW,
          },
          {
            result: AuthorizeResult.ALLOW,
          },
        ]);
      const response = await request(router)
        .get(
          '/v2/templates/default/Template/create-react-app-template/parameter-schema',
        )
        .send();

      expect(response.status).toEqual(200);

      expect(response.body).toEqual({
        title: 'Create React App Template',
        description: 'Create a new CRA website project',
        steps: [
          {
            title: 'Please enter the following information',
            schema: {
              required: ['requiredParameter1'],
              type: 'object',
              properties: {
                requiredParameter1: {
                  description: 'Required parameter 1',
                  type: 'string',
                },
              },
            },
          },
          {
            title: 'Please enter the following information',
            schema: {
              type: 'object',
              required: ['requiredParameter2'],
              'backstage:permissions': {
                tags: ['parameters-tag'],
              },
              properties: {
                requiredParameter2: {
                  type: 'string',
                  description: 'Required parameter 2',
                },
              },
            },
          },
        ],
      });
    });

    it('filters parameters that the user is not authorized to see', async () => {
      const { router, permissions } = await createTestRouter();
      jest
        .spyOn(permissions, 'authorizeConditional')
        .mockImplementationOnce(async () => [
          {
            result: AuthorizeResult.DENY,
          },
          {
            result: AuthorizeResult.ALLOW,
          },
        ]);

      const response = await request(router)
        .get(
          '/v2/templates/default/Template/create-react-app-template/parameter-schema',
        )
        .send();
      expect(response.status).toEqual(200);
      expect(response.body).toEqual({
        title: 'Create React App Template',
        description: 'Create a new CRA website project',
        steps: [],
      });
    });

    it('filters parameters that the user is not authorized to see in case of conditional decision', async () => {
      const { permissions, router } = await createTestRouter();
      jest
        .spyOn(permissions, 'authorizeConditional')
        .mockImplementation(async () => [
          {
            conditions: {
              resourceType: 'scaffolder-template',
              rule: 'HAS_TAG',
              params: { tag: 'parameters-tag' },
            },
            pluginId: 'scaffolder',
            resourceType: 'scaffolder-template',
            result: AuthorizeResult.CONDITIONAL,
          },
          {
            result: AuthorizeResult.ALLOW,
          },
        ]);

      const response = await request(router)
        .get(
          '/v2/templates/default/Template/create-react-app-template/parameter-schema',
        )
        .send();

      expect(response.status).toEqual(200);
      expect(response.body).toEqual({
        title: 'Create React App Template',
        description: 'Create a new CRA website project',
        steps: [
          {
            title: 'Please enter the following information',
            schema: {
              type: 'object',
              required: ['requiredParameter2'],
              'backstage:permissions': {
                tags: ['parameters-tag'],
              },
              properties: {
                requiredParameter2: {
                  type: 'string',
                  description: 'Required parameter 2',
                },
              },
            },
          },
        ],
      });
    });
  });

  describe('POST /v2/tasks', () => {
    it('rejects template values which do not match the template schema definition', async () => {
      const { router } = await createTestRouter();
      const response = await request(router)
        .post('/v2/tasks')
        .send({
          templateRef: stringifyEntityRef({
            kind: 'template',
            name: 'create-react-app-template',
          }),
          values: {
            storePath: 'https://github.com/backstage/backstage',
          },
        });

      expect(response.status).toEqual(400);
    });

    it('rejects when required secrets are missing', async () => {
      const templateWithSecrets = generateMockTemplate({
        secrets: {
          schema: {
            type: 'object',
            required: ['NPM_TOKEN'],
            properties: {
              NPM_TOKEN: { type: 'string' },
            },
          },
        },
      });

      const { router } = await createTestRouter({
        entities: [templateWithSecrets, mockUser],
      });

      const response = await request(router)
        .post('/v2/tasks')
        .send({
          templateRef: stringifyEntityRef({
            kind: 'template',
            name: 'create-react-app-template',
          }),
          values: {
            requiredParameter1: 'required-value-1',
            requiredParameter2: 'required-value-2',
          },
          // No secrets provided
        });

      expect(response.status).toEqual(400);
      expect(response.body.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            property: 'secrets',
            message: 'secrets.NPM_TOKEN is required',
          }),
        ]),
      );
    });

    it('rejects when required secrets are missing without explicit type', async () => {
      const templateWithSecrets = generateMockTemplate({
        secrets: {
          schema: {
            // No explicit type: 'object' - should still work
            required: ['NPM_TOKEN'],
            properties: {
              NPM_TOKEN: { type: 'string' },
            },
          },
        },
      });

      const { router } = await createTestRouter({
        entities: [templateWithSecrets, mockUser],
      });

      const response = await request(router)
        .post('/v2/tasks')
        .send({
          templateRef: stringifyEntityRef({
            kind: 'template',
            name: 'create-react-app-template',
          }),
          values: {
            requiredParameter1: 'required-value-1',
            requiredParameter2: 'required-value-2',
          },
          // No secrets provided
        });

      expect(response.status).toEqual(400);
      expect(response.body.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            property: 'secrets',
            message: 'secrets.NPM_TOKEN is required',
          }),
        ]),
      );
    });

    it('accepts valid secrets matching the schema', async () => {
      const templateWithSecrets = generateMockTemplate({
        secrets: {
          schema: {
            type: 'object',
            required: ['NPM_TOKEN'],
            properties: {
              NPM_TOKEN: { type: 'string' },
            },
          },
        },
      });

      const { router, taskBroker } = await createTestRouter({
        entities: [templateWithSecrets, mockUser],
      });
      const broker = taskBroker.dispatch as jest.Mocked<TaskBroker>['dispatch'];

      broker.mockResolvedValue({
        taskId: 'a-random-id',
      });

      const response = await request(router)
        .post('/v2/tasks')
        .send({
          templateRef: stringifyEntityRef({
            kind: 'template',
            name: 'create-react-app-template',
          }),
          values: {
            requiredParameter1: 'required-value-1',
            requiredParameter2: 'required-value-2',
          },
          secrets: {
            NPM_TOKEN: 'my-secret-token',
          },
        });

      expect(response.status).toEqual(201);
      expect(response.body.id).toBe('a-random-id');
    });

    it('return the template id', async () => {
      const { router, taskBroker } = await createTestRouter();
      const broker = taskBroker.dispatch as jest.Mocked<TaskBroker>['dispatch'];

      broker.mockResolvedValue({
        taskId: 'a-random-id',
      });

      const response = await request(router)
        .post('/v2/tasks')
        .send({
          templateRef: stringifyEntityRef({
            kind: 'template',
            name: 'create-react-app-template',
          }),
          values: {
            requiredParameter1: 'required-value-1',
            requiredParameter2: 'required-value-2',
          },
        });

      expect(response.status).toEqual(201);
      expect(response.body.id).toBe('a-random-id');
    });

    it('should call the broker with a correct spec', async () => {
      const { router, taskBroker } = await createTestRouter();
      const broker = taskBroker.dispatch as jest.Mocked<TaskBroker>['dispatch'];
      const mockToken = mockCredentials.user.token();
      const mockTemplate = generateMockTemplate();

      await request(router)
        .post('/v2/tasks')
        .set('Authorization', `Bearer ${mockToken}`)
        .send({
          templateRef: stringifyEntityRef({
            kind: 'template',
            name: 'create-react-app-template',
          }),
          values: {
            requiredParameter1: 'required-value-1',
            requiredParameter2: 'required-value-2',
          },
        });

      expect(broker).toHaveBeenCalledWith(
        expect.objectContaining({
          createdBy: 'user:default/mock',
          secrets: {
            __initiatorCredentials: JSON.stringify({
              ...credentials,
              token: mockToken,
            }),
            backstageToken: mockToken,
          },
          spec: {
            apiVersion: mockTemplate.apiVersion,
            steps: mockTemplate.spec.steps.map((step, index) => ({
              ...step,
              id: step.id ?? `step-${index + 1}`,
              name: step.name ?? step.action,
            })),
            output: {},
            parameters: {
              requiredParameter1: 'required-value-1',
              requiredParameter2: 'required-value-2',
            },
            user: {
              entity: mockUser,
              ref: 'user:default/mock',
            },
            templateInfo: {
              entityRef: stringifyEntityRef({
                kind: 'Template',
                namespace: 'Default',
                name: mockTemplate.metadata?.name,
              }),
              baseUrl: 'https://dev.azure.com',
              entity: {
                metadata: mockTemplate.metadata,
              },
            },
          },
        }),
      );
    });

    it('should emit auditlog containing user identifier when backstage auth is passed', async () => {
      const { logger, router } = await createTestRouter();
      const mockToken = mockCredentials.user.token();

      const { status, body } = await request(router)
        .post('/v2/tasks')
        .set('Authorization', `Bearer ${mockToken}`)
        .send({
          templateRef: stringifyEntityRef({
            kind: 'template',
            name: 'create-react-app-template',
          }),
          values: {
            requiredParameter1: 'required-value-1',
            requiredParameter2: 'required-value-2',
          },
        });

      expect(status).toBe(201);
      expect(body).toMatchObject({
        id: expect.any(String),
      });
      expect(logger.info).toHaveBeenCalledWith(
        'Scaffolding task for template:default/create-react-app-template created by user:default/mock',
      );
    });

    it('filters steps that the user is not authorized to see', async () => {
      const { router, permissions, taskBroker } = await createTestRouter();
      jest
        .spyOn(permissions, 'authorizeConditional')
        .mockImplementation(async () => [
          {
            result: AuthorizeResult.ALLOW,
          },
          {
            result: AuthorizeResult.DENY,
          },
        ]);

      const broker = taskBroker.dispatch as jest.Mocked<TaskBroker>['dispatch'];
      const mockTemplate = generateMockTemplate();

      await request(router)
        .post('/v2/tasks')
        .send({
          templateRef: stringifyEntityRef({
            kind: 'template',
            name: 'create-react-app-template',
          }),
          values: {
            requiredParameter1: 'required-value-1',
            requiredParameter2: 'required-value-2',
          },
        });
      expect(broker).toHaveBeenCalledWith(
        expect.objectContaining({
          createdBy: 'user:default/mock',
          secrets: {
            __initiatorCredentials: JSON.stringify({
              ...credentials,
              token: mockCredentials.user.token(),
            }),
            backstageToken: mockCredentials.user.token(),
          },

          spec: {
            apiVersion: mockTemplate.apiVersion,
            steps: [],
            output: {},
            parameters: {
              requiredParameter1: 'required-value-1',
              requiredParameter2: 'required-value-2',
            },
            user: {
              entity: mockUser,
              ref: 'user:default/mock',
            },
            templateInfo: {
              entityRef: stringifyEntityRef({
                kind: 'Template',
                namespace: 'Default',
                name: mockTemplate.metadata?.name,
              }),
              baseUrl: 'https://dev.azure.com',
              entity: {
                metadata: mockTemplate.metadata,
              },
            },
          },
        }),
      );
    });

    it('filters steps that the user is not authorized to see in case of conditional decision', async () => {
      const { permissions, router, taskBroker } = await createTestRouter();
      jest
        .spyOn(permissions, 'authorizeConditional')
        .mockImplementation(async () => [
          {
            result: AuthorizeResult.ALLOW,
          },
          {
            conditions: {
              resourceType: 'scaffolder-template',
              rule: 'HAS_TAG',
              params: { tag: 'steps-tag' },
            },
            pluginId: 'scaffolder',
            resourceType: 'scaffolder-template',
            result: AuthorizeResult.CONDITIONAL,
          },
        ]);

      const broker = taskBroker.dispatch as jest.Mocked<TaskBroker>['dispatch'];
      const mockTemplate = generateMockTemplate();
      await request(router)
        .post('/v2/tasks')
        .send({
          templateRef: stringifyEntityRef({
            kind: 'template',
            name: 'create-react-app-template',
          }),
          values: {
            requiredParameter1: 'required-value-1',
            requiredParameter2: 'required-value-2',
          },
        });
      expect(broker).toHaveBeenCalledWith(
        expect.objectContaining({
          createdBy: 'user:default/mock',
          secrets: {
            __initiatorCredentials: JSON.stringify({
              ...credentials,
              token: mockCredentials.user.token(),
            }),
            backstageToken: mockCredentials.user.token(),
          },

          spec: {
            apiVersion: mockTemplate.apiVersion,
            steps: [
              {
                id: 'step-two',
                name: 'Second log',
                action: 'debug:log',
                input: {
                  message: 'world',
                },
                'backstage:permissions': {
                  tags: ['steps-tag'],
                },
              },
            ],
            output: {},
            parameters: {
              requiredParameter1: 'required-value-1',
              requiredParameter2: 'required-value-2',
            },
            user: {
              entity: mockUser,
              ref: 'user:default/mock',
            },
            templateInfo: {
              entityRef: stringifyEntityRef({
                kind: 'Template',
                namespace: 'Default',
                name: mockTemplate.metadata?.name,
              }),
              baseUrl: 'https://dev.azure.com',
              entity: {
                metadata: mockTemplate.metadata,
              },
            },
          },
        }),
      );
    });

    it('skips validation for parameter steps whose when condition evaluates to false', async () => {
      const templateWithConditionalParams = generateMockTemplate({
        parameters: [
          {
            type: 'object',
            required: ['provider'],
            properties: {
              provider: {
                type: 'string',
                description: 'Cloud provider',
              },
            },
          },
          {
            type: 'object',
            when: "${{ parameters.provider === 'AWS' }}",
            required: ['awsRegion'],
            properties: {
              awsRegion: {
                type: 'string',
                description: 'AWS Region',
              },
            },
          },
        ],
      });

      const { router } = await createTestRouter({
        entities: [templateWithConditionalParams, mockUser],
      });

      const response = await request(router)
        .post('/v2/tasks')
        .send({
          templateRef: stringifyEntityRef({
            kind: 'template',
            name: 'create-react-app-template',
          }),
          values: {
            provider: 'GCP',
          },
        });

      expect(response.status).toEqual(201);
    });

    it('strips hidden step values from task parameters', async () => {
      const templateWithConditionalParams = generateMockTemplate({
        parameters: [
          {
            type: 'object',
            required: ['provider'],
            properties: {
              provider: {
                type: 'string',
                description: 'Cloud provider',
              },
            },
          },
          {
            type: 'object',
            when: "${{ parameters.provider === 'AWS' }}",
            required: ['awsRegion'],
            properties: {
              awsRegion: {
                type: 'string',
                description: 'AWS Region',
              },
            },
          },
        ],
      });

      const { router, taskBroker } = await createTestRouter({
        entities: [templateWithConditionalParams, mockUser],
      });

      const broker = taskBroker.dispatch as jest.Mocked<TaskBroker>['dispatch'];

      const response = await request(router)
        .post('/v2/tasks')
        .send({
          templateRef: stringifyEntityRef({
            kind: 'template',
            name: 'create-react-app-template',
          }),
          values: {
            provider: 'GCP',
            awsRegion: 'us-east-1',
          },
        });

      expect(response.status).toEqual(201);
      expect(broker).toHaveBeenCalledWith(
        expect.objectContaining({
          spec: expect.objectContaining({
            parameters: { provider: 'GCP' },
          }),
        }),
      );
    });

    it('validates parameter steps whose when condition evaluates to true', async () => {
      const templateWithConditionalParams = generateMockTemplate({
        parameters: [
          {
            type: 'object',
            required: ['provider'],
            properties: {
              provider: {
                type: 'string',
                description: 'Cloud provider',
              },
            },
          },
          {
            type: 'object',
            when: "${{ parameters.provider === 'AWS' }}",
            required: ['awsRegion'],
            properties: {
              awsRegion: {
                type: 'string',
                description: 'AWS Region',
              },
            },
          },
        ],
      });

      const { router } = await createTestRouter({
        entities: [templateWithConditionalParams, mockUser],
      });

      const response = await request(router)
        .post('/v2/tasks')
        .send({
          templateRef: stringifyEntityRef({
            kind: 'template',
            name: 'create-react-app-template',
          }),
          values: {
            provider: 'AWS',
          },
        });

      expect(response.status).toEqual(400);
    });

    it('falls back to validating when a when expression is malformed', async () => {
      const templateWithBadCondition = generateMockTemplate({
        parameters: [
          {
            type: 'object',
            required: ['provider'],
            properties: {
              provider: {
                type: 'string',
                description: 'Cloud provider',
              },
            },
          },
          {
            type: 'object',
            when: '${{ invalid...syntax }}',
            required: ['region'],
            properties: {
              region: {
                type: 'string',
                description: 'Region',
              },
            },
          },
        ],
      });

      const { router } = await createTestRouter({
        entities: [templateWithBadCondition, mockUser],
      });

      const response = await request(router)
        .post('/v2/tasks')
        .send({
          templateRef: stringifyEntityRef({
            kind: 'template',
            name: 'create-react-app-template',
          }),
          values: {
            provider: 'AWS',
          },
        });

      // Should not 500; the malformed condition defaults to true (step visible),
      // so validation runs and catches the missing required field
      expect(response.status).toEqual(400);
    });

    it('does not re-evaluate user values that look like template expressions', async () => {
      const templateWithCondition = generateMockTemplate({
        parameters: [
          {
            type: 'object',
            required: ['name'],
            properties: {
              name: {
                type: 'string',
                description: 'Name',
              },
            },
          },
          {
            type: 'object',
            when: "${{ parameters.name === 'test' }}",
            required: ['extra'],
            properties: {
              extra: {
                type: 'string',
                description: 'Extra',
              },
            },
          },
        ],
      });

      const { router } = await createTestRouter({
        entities: [templateWithCondition, mockUser],
      });

      const response = await request(router)
        .post('/v2/tasks')
        .send({
          templateRef: stringifyEntityRef({
            kind: 'template',
            name: 'create-react-app-template',
          }),
          values: {
            name: '${{ 7 * 7 }}',
          },
        });

      // The value '${{ 7 * 7 }}' must be compared as a literal string,
      // not re-evaluated as a template expression. The condition is false
      // so the conditional step is skipped and the request succeeds.
      expect(response.status).toEqual(201);
    });
  });

  describe('task rules registered through the permissions registry', () => {
    const hasTaskId = makeCreatePermissionRule<
      SerializedTask,
      TaskFilters,
      'scaffolder-task'
    >()({
      name: 'HAS_TASK_ID',
      description: 'Matches explicitly permitted task IDs',
      resourceType: 'scaffolder-task',
      paramsSchema: zod.object({ taskIds: zod.array(zod.string()) }),
      apply: (task, { taskIds }) => taskIds.includes(task.id),
      toQuery: ({ taskIds }) => ({ key: 'id', values: taskIds }),
    });

    const condition = (taskId: string): ConditionalPolicyDecision => ({
      result: AuthorizeResult.CONDITIONAL,
      pluginId: 'scaffolder',
      resourceType: 'scaffolder-task',
      conditions: {
        rule: hasTaskId.name,
        resourceType: 'scaffolder-task',
        params: { taskIds: [taskId] },
      },
    });

    it.each(['', '/events'])(
      'applies a module rule to task reads at /v2/tasks/:taskId%s',
      async suffix => {
        const {
          unwrappedRouter: router,
          taskBroker,
          permissions,
          permissionsRegistry,
        } = await createTestRouter();
        // Modules can register their rules before or after the router is created.
        permissionsRegistry.addPermissionRules([hasTaskId]);
        jest
          .spyOn(permissions, 'authorizeConditional')
          .mockResolvedValue([condition('allowed-task')]);
        (taskBroker.get as jest.Mocked<TaskBroker>['get']).mockImplementation(
          async id => ({
            id,
            spec: {} as TaskSpec,
            status: 'failed',
            createdAt: '',
            createdBy: 'user:default/requester',
            secrets: { token: 'not-public' },
          }),
        );
        (
          taskBroker.event$ as jest.Mocked<TaskBroker>['event$']
        ).mockImplementation(
          () =>
            new ObservableImpl(observer => {
              setTimeout(() => observer.next({ events: [] }), 0);
            }),
        );

        const allowed = await request(router).get(
          `/v2/tasks/allowed-task${suffix}`,
        );
        expect(allowed.status).toBe(200);
        expect(JSON.stringify(allowed.body)).not.toContain('not-public');
        const denied = await request(router).get(
          `/v2/tasks/other-task${suffix}`,
        );
        expect(denied.status).toBe(403);
        expect(taskBroker.event$).toHaveBeenCalledTimes(suffix ? 1 : 0);
      },
    );

    it('filters the stored task list using a module rule', async () => {
      const {
        unwrappedRouter: router,
        taskBroker,
        permissions,
        permissionsRegistry,
      } = await createTestRouter();
      permissionsRegistry.addPermissionRules([hasTaskId]);
      const spec: TaskSpec = {
        apiVersion: 'scaffolder.backstage.io/v1beta3',
        steps: [],
        parameters: {},
        output: {},
      };
      const allowed = await taskBroker.dispatch({
        spec,
        createdBy: 'user:default/requester',
      });
      await taskBroker.dispatch({ spec, createdBy: 'user:default/requester' });
      jest
        .spyOn(permissions, 'authorizeConditional')
        .mockResolvedValue([condition(allowed.taskId)]);

      const response = await request(router).get('/v2/tasks');
      expect(response.status).toBe(200);
      expect(response.body.totalTasks).toBe(1);
      expect(
        response.body.tasks.map((task: SerializedTask) => task.id),
      ).toEqual([allowed.taskId]);
      expect(taskBroker.list).toHaveBeenCalledWith(
        expect.objectContaining({
          permissionFilters: { key: 'id', values: [allowed.taskId] },
        }),
      );
    });

    it('does not grant cancellation when a module rule permits reading', async () => {
      const {
        unwrappedRouter: router,
        taskBroker,
        permissions,
        permissionsRegistry,
      } = await createTestRouter();
      permissionsRegistry.addPermissionRules([hasTaskId]);
      (taskBroker.get as jest.Mocked<TaskBroker>['get']).mockResolvedValue({
        id: 'allowed-task',
        spec: {} as TaskSpec,
        status: 'open',
        createdAt: '',
        createdBy: 'user:default/requester',
      });
      jest
        .spyOn(permissions, 'authorizeConditional')
        .mockImplementation(async requests =>
          requests.map(({ permission }) =>
            permission.name === 'scaffolder.task.read'
              ? condition('allowed-task')
              : { result: AuthorizeResult.DENY },
          ),
        );

      const response = await request(router).post(
        '/v2/tasks/allowed-task/cancel',
      );
      expect(response.status).toBe(403);
      expect(taskBroker.cancel).not.toHaveBeenCalled();
    });
  });

  describe('POST /v2/tasks/:taskId/resume', () => {
    const suspension = {
      taskId: 'task-1',
      attempt: 1,
      key: 'approval',
      stepId: 'review',
      reason: 'approval-required',
      policyContext: { policy: 'two-person-rule', version: 2 },
      resumeOn: [
        {
          id: 'decision',
          type: 'manual' as const,
          principals: ['user:default/mock'],
          schema: {
            type: 'object',
            properties: { approved: { type: 'boolean' } },
            required: ['approved'],
          },
        },
      ],
      expiresAt: Date.now() + 60_000,
      outcome: null,
      triggerId: null,
      resumedBy: null,
    };

    async function setup(
      decisions: Record<string, AuthorizeResult>,
      storedSuspension?: typeof suspension | null,
      options: {
        requestedSuspension?: typeof suspension | null;
        auditor?: AuditorService;
        resumeConditions?: object;
      } = {},
    ) {
      const context = await createTestRouter({ auditor: options.auditor });
      jest
        .spyOn(context.permissions, 'authorizeConditional')
        .mockImplementation(async requests =>
          requests.map(({ permission }) => {
            const result = decisions[permission.name] ?? AuthorizeResult.ALLOW;
            return result === AuthorizeResult.CONDITIONAL
              ? {
                  result,
                  pluginId: 'scaffolder',
                  resourceType: 'scaffolder-task',
                  conditions:
                    permission.name === 'scaffolder.task.resume' &&
                    options.resumeConditions
                      ? (options.resumeConditions as never)
                      : {
                          rule: 'IS_TASK_OWNER',
                          resourceType: 'scaffolder-task',
                          params: { createdBy: ['user:default/requester'] },
                        },
                }
              : { result };
          }),
        );
      (context.taskBroker.get as jest.Mock).mockResolvedValue({
        id: 'task-1',
        spec: {} as TaskSpec,
        status: 'waiting',
        createdAt: '',
        createdBy: 'user:default/requester',
      });
      const liveSuspension =
        storedSuspension === null ? undefined : storedSuspension ?? suspension;
      const getLiveSuspension = jest
        .spyOn(context.taskBroker, 'getLiveSuspension')
        .mockResolvedValue(liveSuspension as never);
      const getSuspension = jest
        .spyOn(context.taskBroker, 'getSuspension')
        .mockImplementation(
          async ({ attempt, key }) =>
            (options.requestedSuspension === null
              ? undefined
              : options.requestedSuspension ??
                (liveSuspension?.attempt === attempt &&
                liveSuspension?.key === key
                  ? liveSuspension
                  : undefined)) as never,
        );
      const resume = jest
        .spyOn(context.taskBroker, 'resume')
        .mockResolvedValue(undefined);
      return { ...context, resume, getLiveSuspension, getSuspension };
    }

    const body = {
      attempt: 1,
      key: 'approval',
      triggerId: 'decision',
      payload: { approved: true },
      resumedBy: 'user:default/spoofed',
    };

    it('resumes for a conditional principal and derives resumedBy server-side', async () => {
      const { unwrappedRouter: router, resume } = await setup({
        'scaffolder.task.read': AuthorizeResult.ALLOW,
        'scaffolder.task.resume': AuthorizeResult.CONDITIONAL,
      });

      const response = await request(router)
        .post('/v2/tasks/task-1/resume')
        .send(body);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ status: 'resumed' });
      expect(resume).toHaveBeenCalledWith({
        taskId: 'task-1',
        attempt: 1,
        key: 'approval',
        triggerId: 'decision',
        payload: { approved: true },
        resumedBy: 'user:default/mock',
      });
    });

    it('does not consume when conditional principals do not match', async () => {
      const { unwrappedRouter: router, resume } = await setup(
        {
          'scaffolder.task.resume': AuthorizeResult.CONDITIONAL,
        },
        {
          ...suspension,
          resumeOn: [
            { ...suspension.resumeOn[0], principals: ['user:default/other'] },
          ],
        },
      );

      const response = await request(router)
        .post('/v2/tasks/task-1/resume')
        .send(body);

      expect(response.status).toBe(403);
      expect(resume).not.toHaveBeenCalled();
    });

    it('allows unconditional policy decisions to bypass trigger principals', async () => {
      const { unwrappedRouter: router, resume } = await setup(
        {},
        {
          ...suspension,
          resumeOn: [{ ...suspension.resumeOn[0], principals: [] }],
        },
      );

      const response = await request(router)
        .post('/v2/tasks/task-1/resume')
        .send(body);

      expect(response.status).toBe(200);
      expect(resume).toHaveBeenCalledTimes(1);
    });

    it('does not leak unknown suspensions to conditional callers', async () => {
      const conditional = await setup(
        { 'scaffolder.task.resume': AuthorizeResult.CONDITIONAL },
        null,
        {
          requestedSuspension: {
            ...suspension,
            outcome: 'resumed' as never,
          },
        },
      );
      expect(
        (
          await request(conditional.unwrappedRouter)
            .post('/v2/tasks/task-1/resume')
            .send(body)
        ).status,
      ).toBe(403);

      const allowed = await setup({}, null);
      expect(
        (
          await request(allowed.unwrappedRouter)
            .post('/v2/tasks/task-1/resume')
            .send(body)
        ).status,
      ).toBe(404);
    });

    it('returns 409 for a consumed key and 404 for an unknown key when no suspension is live', async () => {
      const consumed = await setup({}, null, {
        requestedSuspension: { ...suspension, outcome: 'resumed' as never },
      });
      const consumedResponse = await request(consumed.unwrappedRouter)
        .post('/v2/tasks/task-1/resume')
        .send(body);
      expect(consumedResponse.status).toBe(409);
      expect(consumed.resume).not.toHaveBeenCalled();

      const unknown = await setup({}, null, { requestedSuspension: null });
      const unknownResponse = await request(unknown.unwrappedRouter)
        .post('/v2/tasks/task-1/resume')
        .send({ ...body, key: 'never-existed' });
      expect(unknownResponse.status).toBe(404);
      expect(unknown.resume).not.toHaveBeenCalled();
    });

    it('authorizes the live suspension when a retry parked on a different key', async () => {
      const live = { ...suspension, attempt: 2, key: 'second-approval' };
      const previous = {
        ...suspension,
        outcome: 'cancelled' as never,
        resumeOn: [
          { ...suspension.resumeOn[0], principals: ['user:default/other'] },
        ],
      };
      const {
        unwrappedRouter: router,
        resume,
        getLiveSuspension,
        getSuspension,
      } = await setup(
        { 'scaffolder.task.resume': AuthorizeResult.CONDITIONAL },
        live,
        { requestedSuspension: previous },
      );

      // 409 rather than 403 proves authorization ran against the live
      // attempt's principals, not the previous attempt's.
      const response = await request(router)
        .post('/v2/tasks/task-1/resume')
        .send(body);
      expect(response.status).toBe(409);
      expect(resume).not.toHaveBeenCalled();
      expect(getLiveSuspension).toHaveBeenCalledWith({ taskId: 'task-1' });
      expect(getSuspension).toHaveBeenCalledWith({
        taskId: 'task-1',
        attempt: 1,
        key: 'approval',
      });

      const unknownKey = await setup(
        { 'scaffolder.task.resume': AuthorizeResult.CONDITIONAL },
        live,
        { requestedSuspension: null },
      );
      const unknownResponse = await request(unknownKey.unwrappedRouter)
        .post('/v2/tasks/task-1/resume')
        .send({ ...body, attempt: 2 });
      expect(unknownResponse.status).toBe(404);
      expect(unknownKey.resume).not.toHaveBeenCalled();
    });

    it('audits outcome and policy context without the payload', async () => {
      const auditEvent = { success: jest.fn(), fail: jest.fn() };
      const auditor = mockServices.auditor.mock();
      auditor.createEvent.mockResolvedValue(auditEvent as never);
      const payload = { approved: true, note: 'payload-secret-sentinel' };

      const allowed = await setup({}, undefined, { auditor });
      const successResponse = await request(allowed.unwrappedRouter)
        .post('/v2/tasks/task-1/resume')
        .send({ ...body, payload });
      expect(successResponse.status).toBe(200);
      expect(auditEvent.success).toHaveBeenCalledWith({
        meta: {
          resumedBy: 'user:default/mock',
          outcome: 'resumed',
          policyContext: { policy: 'two-person-rule', version: 2 },
        },
      });
      expect(auditEvent.fail).not.toHaveBeenCalled();

      auditEvent.success.mockClear();
      const rejected = await setup(
        { 'scaffolder.task.resume': AuthorizeResult.CONDITIONAL },
        {
          ...suspension,
          resumeOn: [
            { ...suspension.resumeOn[0], principals: ['user:default/other'] },
          ],
        },
        { auditor },
      );
      const rejectedResponse = await request(rejected.unwrappedRouter)
        .post('/v2/tasks/task-1/resume')
        .send({ ...body, payload });
      expect(rejectedResponse.status).toBe(403);
      expect(auditEvent.success).not.toHaveBeenCalled();
      expect(auditEvent.fail).toHaveBeenCalledWith({
        error: expect.objectContaining({ name: 'NotAllowedError' }),
        meta: {
          outcome: 'rejected',
          policyContext: { policy: 'two-person-rule', version: 2 },
        },
      });

      auditEvent.fail.mockClear();
      const consumed = await setup({}, null, {
        auditor,
        requestedSuspension: {
          ...suspension,
          outcome: 'resumed' as never,
        },
      });
      const consumedResponse = await request(consumed.unwrappedRouter)
        .post('/v2/tasks/task-1/resume')
        .send({ ...body, payload });
      expect(consumedResponse.status).toBe(409);
      expect(auditEvent.fail).toHaveBeenCalledWith({
        error: expect.objectContaining({ name: 'ConflictError' }),
        meta: {
          outcome: 'rejected',
          policyContext: { policy: 'two-person-rule', version: 2 },
        },
      });

      const metas = [auditor.createEvent, auditEvent.success, auditEvent.fail]
        .flatMap(mock => (mock as jest.Mock).mock.calls)
        .map(([arg]) => arg?.meta);
      expect(JSON.stringify(metas)).not.toContain('payload-secret-sentinel');
      for (const meta of metas) {
        expect(meta).not.toHaveProperty('payload');
      }
    });

    it('evaluates suspension rules against the live suspension', async () => {
      const matching = await setup(
        { 'scaffolder.task.resume': AuthorizeResult.CONDITIONAL },
        undefined,
        {
          resumeConditions: {
            allOf: [
              {
                rule: 'SUSPENSION_HAS_PRINCIPAL',
                resourceType: 'scaffolder-task',
                params: { principals: ['user:default/mock'] },
              },
              {
                rule: 'SUSPENSION_HAS_REASON',
                resourceType: 'scaffolder-task',
                params: { reasons: ['approval-required'] },
              },
            ],
          },
        },
      );
      const matchingResponse = await request(matching.unwrappedRouter)
        .post('/v2/tasks/task-1/resume')
        .send(body);
      expect(matchingResponse.status).toBe(200);
      expect(matching.resume).toHaveBeenCalledTimes(1);

      const mismatching = await setup(
        { 'scaffolder.task.resume': AuthorizeResult.CONDITIONAL },
        undefined,
        {
          resumeConditions: {
            rule: 'SUSPENSION_HAS_REASON',
            resourceType: 'scaffolder-task',
            params: { reasons: ['other-reason'] },
          },
        },
      );
      const mismatchingResponse = await request(mismatching.unwrappedRouter)
        .post('/v2/tasks/task-1/resume')
        .send(body);
      expect(mismatchingResponse.status).toBe(403);
      expect(mismatching.resume).not.toHaveBeenCalled();
    });

    it('validates payload against the trigger schema before resuming', async () => {
      const { unwrappedRouter: router, resume } = await setup({});

      const response = await request(router)
        .post('/v2/tasks/task-1/resume')
        .send({ ...body, payload: { approved: 'yes' } });

      expect(response.status).toBe(400);
      expect(resume).not.toHaveBeenCalled();
    });
  });

  describe('GET /v2/tasks', () => {
    it('rejects task listing when task read permission is denied', async () => {
      const { unwrappedRouter: router, permissions } = await createTestRouter();
      jest
        .spyOn(permissions, 'authorizeConditional')
        .mockImplementationOnce(async () => [
          {
            result: AuthorizeResult.DENY,
          },
        ]);

      const response = await request(router).get(`/v2/tasks`);

      expect(response.status).toBe(403);
    });

    it('lists tasks when task read permission is allowed', async () => {
      const { router, permissions } = await createTestRouter();
      jest
        .spyOn(permissions, 'authorizeConditional')
        .mockImplementationOnce(async () => [
          {
            result: AuthorizeResult.ALLOW,
          },
        ]);

      const response = await request(router).get(`/v2/tasks`);

      expect(response.status).toBe(200);
      expect(response.body).toStrictEqual({ tasks: [], totalTasks: 0 });
    });

    it('returns public task details without internal data', async () => {
      const { router, taskBroker } = await createTestRouter();
      const task = {
        id: 'a-random-id',
        spec: {} as TaskSpec,
        status: 'completed' as const,
        createdAt: '2026-08-19T12:00:00.000Z',
        lastHeartbeatAt: '2026-08-19T12:01:00.000Z',
        createdBy: 'user:default/mock',
        secrets: {
          __initiatorCredentials: JSON.stringify(credentials),
        },
        state: {
          checkpoints: {},
        },
        internalMetadata: 'not-public',
      };
      (
        taskBroker.list as jest.Mocked<Required<TaskBroker>>['list']
      ).mockResolvedValue({
        tasks: [task],
        totalTasks: 1,
      });

      const response = await request(router).get(`/v2/tasks`);
      expect(taskBroker.list).toHaveBeenCalledWith({
        filters: {},
        pagination: {},
      });
      expect(response.status).toEqual(200);
      expect(response.body).toStrictEqual({
        tasks: [
          {
            id: 'a-random-id',
            spec: {} as TaskSpec,
            status: 'completed',
            createdAt: '2026-08-19T12:00:00.000Z',
            lastHeartbeatAt: '2026-08-19T12:01:00.000Z',
            createdBy: 'user:default/mock',
          },
        ],
        totalTasks: 1,
      });
    });

    it('return filtered tasks', async () => {
      const { router, taskBroker } = await createTestRouter();
      (
        taskBroker.list as jest.Mocked<Required<TaskBroker>>['list']
      ).mockResolvedValue({
        tasks: [
          {
            id: 'a-random-id',
            spec: {} as TaskSpec,
            status: 'completed',
            createdAt: '',
            createdBy: 'user:default/foo',
          },
        ],
        totalTasks: 1,
      });

      const response = await request(router).get(
        `/v2/tasks?createdBy=user:default/foo&createdBy=user:default/bar&status=completed&status=open&limit=1&offset=0&order=desc:created_at`,
      );

      expect(response.status).toEqual(200);
      expect(response.body).toStrictEqual({
        tasks: [
          {
            id: 'a-random-id',
            spec: {} as TaskSpec,
            status: 'completed',
            createdAt: '',
            createdBy: 'user:default/foo',
          },
        ],
        totalTasks: 1,
      });
      expect(taskBroker.list).toHaveBeenCalledWith({
        filters: {
          createdBy: ['user:default/foo', 'user:default/bar'],
          status: ['completed', 'open'],
        },
        pagination: {
          limit: 1,
          offset: 0,
        },
        order: [{ order: 'desc', field: 'created_at' }],
      });
    });

    it('rejects ordering by unsupported task fields', async () => {
      const { router, taskBroker } = await createTestRouter();

      const response = await request(router).get(`/v2/tasks?order=asc:secrets`);

      expect(response.status).toEqual(400);
      expect(response.body).toEqual(
        expect.objectContaining({
          error: expect.objectContaining({ name: 'InputError' }),
        }),
      );
      expect(taskBroker.list).not.toHaveBeenCalled();
    });

    it('disallows users from seeing tasks they do not own', async () => {
      const { router, taskBroker, permissions } = await createTestRouter();
      jest
        .spyOn(permissions, 'authorizeConditional')
        .mockImplementationOnce(async () => [
          {
            conditions: {
              resourceType: 'scaffolder-task',
              rule: 'IS_TASK_OWNER',
              params: { createdBy: ['user'] },
            },
            pluginId: 'scaffolder',
            resourceType: 'scaffolder-task',
            result: AuthorizeResult.CONDITIONAL,
          },
        ]);
      const response = await request(router).get(
        `/v2/tasks?createdBy=not-user`,
      );
      expect(taskBroker.list).toHaveBeenCalledWith({
        filters: { createdBy: ['not-user'], status: undefined },
        order: undefined,
        pagination: { limit: undefined, offset: undefined },
        permissionFilters: { key: 'created_by', values: ['user'] },
      });
      expect(response.status).toBe(200);
      expect(response.body.totalTasks).toBe(0);
      expect(response.body.tasks).toEqual([]);
    });
  });

  describe('GET /v2/tasks/:taskId', () => {
    it('does not divulge secrets', async () => {
      const { router, taskBroker } = await createTestRouter();
      (taskBroker.get as jest.Mocked<TaskBroker>['get']).mockResolvedValue({
        id: 'a-random-id',
        spec: {} as TaskSpec,
        status: 'completed',
        createdAt: '',
        secrets: {
          __initiatorCredentials: JSON.stringify(credentials),
        },
        createdBy: '',
      });

      const response = await request(router).get(`/v2/tasks/a-random-id`);
      expect(response.status).toEqual(200);
      expect(response.body.status).toBe('completed');
      expect(response.body.secrets).toBeUndefined();
    });

    it('does not divulge internal task state', async () => {
      const { router, taskBroker } = await createTestRouter();
      (taskBroker.get as jest.Mocked<TaskBroker>['get']).mockResolvedValue({
        id: 'a-random-id',
        spec: {} as TaskSpec,
        status: 'completed',
        createdAt: '',
        createdBy: '',
        state: {
          checkpoints: {
            'checkpoint-secret-key': {
              value: 'checkpoint-secret-value',
            },
          },
        },
      });

      const response = await request(router).get(`/v2/tasks/a-random-id`);
      const responseBody = JSON.stringify(response.body);

      expect(response.status).toEqual(200);
      expect(response.body.state).toBeUndefined();
      expect(responseBody).not.toContain('checkpoint-secret-key');
      expect(responseBody).not.toContain('checkpoint-secret-value');
    });

    it('returns public task details without internal data', async () => {
      const { router, taskBroker } = await createTestRouter();
      const task = {
        id: 'a-random-id',
        spec: {} as TaskSpec,
        status: 'completed' as const,
        createdAt: '2026-08-19T12:00:00.000Z',
        createdBy: 'user:default/mock',
        secrets: {
          __initiatorCredentials: JSON.stringify(credentials),
        },
        state: {
          checkpoints: {},
        },
        internalMetadata: 'not-public',
      };
      (taskBroker.get as jest.Mocked<TaskBroker>['get']).mockResolvedValue(
        task,
      );

      const response = await request(router).get(`/v2/tasks/a-random-id`);

      expect(response.status).toEqual(200);
      expect(response.body).toStrictEqual({
        id: 'a-random-id',
        spec: {},
        status: 'completed',
        createdAt: '2026-08-19T12:00:00.000Z',
        createdBy: 'user:default/mock',
      });
    });

    it('disallows users from seeing tasks they do not own', async () => {
      const { router, permissions, taskBroker } = await createTestRouter();
      jest
        .spyOn(permissions, 'authorizeConditional')
        .mockImplementationOnce(async () => [
          {
            conditions: {
              resourceType: 'scaffolder-task',
              rule: 'IS_TASK_OWNER',
              params: { createdBy: ['user'] },
            },
            pluginId: 'scaffolder',
            resourceType: 'scaffolder-task',
            result: AuthorizeResult.CONDITIONAL,
          },
        ]);
      (taskBroker.get as jest.Mocked<TaskBroker>['get']).mockResolvedValue({
        id: 'a-random-id',
        spec: {} as any,
        status: 'completed',
        createdAt: '',
        secrets: {
          __initiatorCredentials: JSON.stringify(credentials),
        },
        createdBy: 'not-user',
      });

      const response = await request(router).get(`/v2/tasks/a-random-id`);
      expect(taskBroker.get).toHaveBeenCalledWith('a-random-id');
      expect(response.error).not.toBeFalsy();
    });
  });

  describe('POST /v2/tasks/:taskId/retry', () => {
    it('rejects when required secrets are missing', async () => {
      const templateWithSecrets = generateMockTemplate({
        secrets: {
          schema: {
            type: 'object',
            required: ['NPM_TOKEN'],
            properties: {
              NPM_TOKEN: { type: 'string' },
            },
          },
        },
      });

      const { router, taskBroker } = await createTestRouter({
        entities: [templateWithSecrets, mockUser],
      });

      (taskBroker.get as jest.Mocked<TaskBroker>['get']).mockResolvedValue({
        id: 'a-random-id',
        spec: {
          templateInfo: {
            entityRef: 'template:default/create-react-app-template',
            baseUrl: 'https://example.com',
            entity: { metadata: templateWithSecrets.metadata },
          },
        } as any,
        status: 'failed',
        createdAt: '',
        createdBy: 'user:default/mock',
      });

      const response = await request(router)
        .post('/v2/tasks/a-random-id/retry')
        .send({});

      expect(response.status).toEqual(400);
      expect(response.body.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            property: 'secrets',
            message: 'secrets.NPM_TOKEN is required',
          }),
        ]),
      );
    });

    it('accepts valid secrets on retry', async () => {
      const templateWithSecrets = generateMockTemplate({
        secrets: {
          schema: {
            type: 'object',
            required: ['NPM_TOKEN'],
            properties: {
              NPM_TOKEN: { type: 'string' },
            },
          },
        },
      });

      const { router, taskBroker } = await createTestRouter({
        entities: [templateWithSecrets, mockUser],
      });

      (taskBroker.get as jest.Mocked<TaskBroker>['get']).mockResolvedValue({
        id: 'a-random-id',
        spec: {
          templateInfo: {
            entityRef: 'template:default/create-react-app-template',
            baseUrl: 'https://example.com',
            entity: { metadata: templateWithSecrets.metadata },
          },
        } as any,
        status: 'failed',
        createdAt: '',
        createdBy: 'user:default/mock',
      });
      (
        taskBroker.retry as jest.Mocked<TaskBroker>['retry']
      ).mockResolvedValue();

      const response = await request(router)
        .post('/v2/tasks/a-random-id/retry')
        .send({
          secrets: {
            NPM_TOKEN: 'my-secret-token',
          },
        });

      expect(response.status).toEqual(201);
      expect(taskBroker.retry).toHaveBeenCalled();
    });

    it('returns a conflict when the task cannot be retried', async () => {
      const { router, taskBroker } = await createTestRouter();

      (taskBroker.get as jest.Mocked<TaskBroker>['get']).mockResolvedValue({
        id: 'a-random-id',
        spec: {} as TaskSpec,
        status: 'processing',
        createdAt: '',
        createdBy: 'user:default/mock',
      });
      (taskBroker.retry as jest.Mocked<TaskBroker>['retry']).mockRejectedValue(
        new ConflictError('Task with taskId a-random-id cannot be retried'),
      );

      const response = await request(router)
        .post('/v2/tasks/a-random-id/retry')
        .send({});

      expect(response).toMatchObject({
        status: 409,
        body: {
          error: {
            name: 'ConflictError',
            message: 'Task with taskId a-random-id cannot be retried',
          },
        },
      });
    });
  });

  describe('GET /v2/tasks/:taskId/eventstream', () => {
    it('should return log messages', async () => {
      const { unwrappedRouter: router, taskBroker } = await createTestRouter();
      (taskBroker.get as jest.Mocked<TaskBroker>['get']).mockResolvedValue({
        id: 'a-random-id',
        spec: {} as any,
        status: 'completed',
        createdAt: '',
        secrets: {
          __initiatorCredentials: JSON.stringify(credentials),
        },
        createdBy: '',
      });
      let subscriber: ZenObservable.SubscriptionObserver<{
        events: SerializedTaskEvent[];
      }>;
      (
        taskBroker.event$ as jest.Mocked<TaskBroker>['event$']
      ).mockImplementation(({ taskId }) => {
        return new ObservableImpl(observer => {
          subscriber = observer;
          setImmediate(() => {
            observer.next({
              events: [
                {
                  id: 0,
                  taskId,
                  type: 'log',
                  createdAt: '',
                  body: { message: 'My log message' },
                },
              ],
            });
            observer.next({
              events: [
                {
                  id: 1,
                  taskId,
                  type: 'completion',
                  createdAt: '',
                  body: { message: 'Finished!' },
                },
              ],
            });
          });
        });
        // emit after this function returned
      });

      let statusCode: number | undefined = undefined;
      let headers: Record<string, string> = {};
      let responseData = '';

      const req = request(router)
        .get('/v2/tasks/a-random-id/eventstream')
        .set('accept', 'text/event-stream')
        .parse((res, _) => {
          ({ statusCode, headers } = res as unknown as {
            statusCode: number;
            headers: Record<string, string>;
          });

          res.setEncoding('utf8');
          res.on('data', chunk => {
            responseData += chunk;

            // the server expects the client to abort the request
            if (
              responseData.includes('event: completion\n') &&
              responseData.endsWith('\n\n')
            ) {
              req.abort();
            }
          });
        });

      // wait for the request to finish
      await req.catch(() => {
        // ignore 'aborted' error
      });

      expect(statusCode).toBe(200);
      expect(headers['content-type']).toBe('text/event-stream');
      expect(responseData).toBe(`event: log
data: {"id":0,"taskId":"a-random-id","type":"log","createdAt":"","body":{"message":"My log message"}}

event: completion
data: {"id":1,"taskId":"a-random-id","type":"completion","createdAt":"","body":{"message":"Finished!"}}

`);

      expect(taskBroker.event$).toHaveBeenCalledTimes(1);
      expect(taskBroker.event$).toHaveBeenCalledWith({
        taskId: 'a-random-id',
      });
      expect(subscriber!.closed).toBe(true);
    });

    it('should clean up a closed stream in the async context of its request', async () => {
      const { unwrappedRouter, taskBroker } = await createTestRouter();
      (taskBroker.get as jest.Mocked<TaskBroker>['get']).mockResolvedValue({
        id: 'a-random-id',
        spec: {} as any,
        status: 'processing',
        createdAt: '',
        secrets: {
          __initiatorCredentials: JSON.stringify(credentials),
        },
        createdBy: '',
      });

      const asyncStorage = new AsyncLocalStorage<string>();
      let onCleanup: (store: string | undefined) => void = () => {};
      const cleanupStore = new Promise<string | undefined>(resolve => {
        onCleanup = resolve;
      });
      (
        taskBroker.event$ as jest.Mocked<TaskBroker>['event$']
      ).mockImplementation(() => {
        return new ObservableImpl(observer => {
          setImmediate(() =>
            observer.next({
              events: [
                {
                  id: 0,
                  taskId: 'a-random-id',
                  type: 'log',
                  createdAt: '',
                  body: { message: 'My log message' },
                },
              ],
            }),
          );
          return () => onCleanup(asyncStorage.getStore());
        });
      });

      const app = express()
        .use((_req, _res, next) => asyncStorage.run('request', next))
        .use(unwrappedRouter);

      const req = request(app)
        .get('/v2/tasks/a-random-id/eventstream')
        .set('accept', 'text/event-stream')
        .parse((res, _) => {
          // Disconnect as soon as the first event arrives
          (res as unknown as NodeJS.ReadableStream).once('data', () =>
            req.abort(),
          );
        });
      req.catch(() => {
        // ignore 'aborted' error
      });

      await expect(cleanupStore).resolves.toBe('request');
    });

    it('should return log messages with after query', async () => {
      const { unwrappedRouter: router, taskBroker } = await createTestRouter();
      (taskBroker.get as jest.Mocked<TaskBroker>['get']).mockResolvedValue({
        id: 'a-random-id',
        spec: {} as any,
        status: 'completed',
        createdAt: '',
        secrets: {
          __initiatorCredentials: JSON.stringify(credentials),
        },
        createdBy: '',
      });
      let subscriber: ZenObservable.SubscriptionObserver<{
        events: SerializedTaskEvent[];
      }>;
      (
        taskBroker.event$ as jest.Mocked<TaskBroker>['event$']
      ).mockImplementation(({ taskId }) => {
        return new ObservableImpl(observer => {
          subscriber = observer;
          setImmediate(() => {
            observer.next({
              events: [
                {
                  id: 1,
                  taskId,
                  type: 'completion',
                  createdAt: '',
                  body: { message: 'Finished!' },
                },
              ],
            });
          });
        });
      });

      let statusCode: number | undefined = undefined;
      let headers: Record<string, string> = {};

      const req = request(router)
        .get('/v2/tasks/a-random-id/eventstream')
        .query({ after: 10 })
        .set('accept', 'text/event-stream')
        .parse((res, _) => {
          ({ statusCode, headers } = res as unknown as {
            statusCode: number;
            headers: Record<string, string>;
          });

          res.on('data', () => {
            // close immediately
            req.abort();
          });
        });

      // wait for the request to finish
      await req.catch(() => {
        // ignore 'aborted' error
      });

      expect(statusCode).toBe(200);
      expect(headers['content-type']).toBe('text/event-stream');

      expect(taskBroker.event$).toHaveBeenCalledTimes(1);
      expect(taskBroker.event$).toHaveBeenCalledWith({
        taskId: 'a-random-id',
        after: 10,
      });

      expect(subscriber!.closed).toBe(true);
    });

    it('should not subscribe when the client disconnects before the stream is opened', async () => {
      const { unwrappedRouter: router, taskBroker } = await createTestRouter();

      let onGetCalled: () => void;
      const getCalled = new Promise<void>(resolve => {
        onGetCalled = resolve;
      });
      let releaseTask: () => void;
      const taskReleased = new Promise<void>(resolve => {
        releaseTask = resolve;
      });
      (taskBroker.get as jest.Mocked<TaskBroker>['get']).mockImplementation(
        async () => {
          onGetCalled();
          await taskReleased;
          return {
            id: 'a-random-id',
            spec: {} as any,
            status: 'completed',
            createdAt: '',
            secrets: {
              __initiatorCredentials: JSON.stringify(credentials),
            },
            createdBy: '',
          };
        },
      );

      const req = request(router)
        .get('/v2/tasks/a-random-id/eventstream')
        .set('accept', 'text/event-stream');
      const finished = req.catch(() => {
        // ignore 'aborted' error
      });

      // disconnect while the handler is still waiting for the task
      await getCalled;
      req.abort();
      await finished;
      await new Promise(resolve => setTimeout(resolve, 50));

      releaseTask!();
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(taskBroker.event$).not.toHaveBeenCalled();
    });
  });

  describe('GET /v2/tasks/:taskId/events', () => {
    it('should return log messages', async () => {
      const { router, taskBroker } = await createTestRouter();
      (taskBroker.get as jest.Mocked<TaskBroker>['get']).mockResolvedValue({
        id: 'a-random-id',
        spec: {} as any,
        status: 'completed',
        createdAt: '',
        secrets: {
          __initiatorCredentials: JSON.stringify(credentials),
        },
        createdBy: '',
      });
      let subscriber: ZenObservable.SubscriptionObserver<{
        events: SerializedTaskEvent[];
      }>;
      (
        taskBroker.event$ as jest.Mocked<TaskBroker>['event$']
      ).mockImplementation(({ taskId }) => {
        return new ObservableImpl(observer => {
          subscriber = observer;
          observer.next({
            events: [
              {
                id: 0,
                taskId,
                type: 'log',
                createdAt: '',
                body: { message: 'My log message' },
              },
              {
                id: 1,
                taskId,
                type: 'completion',
                createdAt: '',
                body: { message: 'Finished!' },
              },
            ],
          });
        });
      });

      const response = await request(router).get(
        '/v2/tasks/a-random-id/events',
      );

      expect(response.status).toEqual(200);
      expect(response.body).toEqual([
        {
          id: 0,
          taskId: 'a-random-id',
          type: 'log',
          createdAt: '',
          body: { message: 'My log message' },
        },
        {
          id: 1,
          taskId: 'a-random-id',
          type: 'completion',
          createdAt: '',
          body: { message: 'Finished!' },
        },
      ]);

      expect(taskBroker.event$).toHaveBeenCalledTimes(1);
      expect(taskBroker.event$).toHaveBeenCalledWith({
        taskId: 'a-random-id',
      });
      expect(subscriber!.closed).toBe(true);
    });

    it('should return log messages with after query', async () => {
      const { router, taskBroker } = await createTestRouter();
      (taskBroker.get as jest.Mocked<TaskBroker>['get']).mockResolvedValue({
        id: 'a-random-id',
        spec: {} as any,
        status: 'completed',
        createdAt: '',
        secrets: {
          __initiatorCredentials: JSON.stringify(credentials),
        },
        createdBy: '',
      });
      let subscriber: ZenObservable.SubscriptionObserver<{
        events: SerializedTaskEvent[];
      }>;
      (
        taskBroker.event$ as jest.Mocked<TaskBroker>['event$']
      ).mockImplementation(() => {
        return new ObservableImpl(observer => {
          subscriber = observer;
          observer.next({ events: [] });
        });
      });

      const response = await request(router)
        .get('/v2/tasks/a-random-id/events')
        .query({ after: 10 });

      expect(response.status).toEqual(200);
      expect(response.body).toEqual([]);

      expect(taskBroker.event$).toHaveBeenCalledTimes(1);
      expect(taskBroker.event$).toHaveBeenCalledWith({
        taskId: 'a-random-id',
        after: 10,
      });
      expect(subscriber!.closed).toBe(true);
    });

    it('should handle after=0 query param correctly', async () => {
      const { router, taskBroker } = await createTestRouter();
      (taskBroker.get as jest.Mocked<TaskBroker>['get']).mockResolvedValue({
        id: 'a-random-id',
        spec: {} as any,
        status: 'completed',
        createdAt: '',
        secrets: {
          __initiatorCredentials: JSON.stringify(credentials),
        },
        createdBy: '',
      });
      let subscriber: ZenObservable.SubscriptionObserver<{
        events: SerializedTaskEvent[];
      }>;
      (
        taskBroker.event$ as jest.Mocked<TaskBroker>['event$']
      ).mockImplementation(() => {
        return new ObservableImpl(observer => {
          subscriber = observer;
          observer.next({ events: [] });
        });
      });

      const response = await request(router)
        .get('/v2/tasks/a-random-id/events')
        .query({ after: 0 });

      expect(response.status).toEqual(200);
      expect(response.body).toEqual([]);

      expect(taskBroker.event$).toHaveBeenCalledTimes(1);
      expect(taskBroker.event$).toHaveBeenCalledWith({
        taskId: 'a-random-id',
        after: 0,
      });
      expect(subscriber!.closed).toBe(true);
    });

    it('disallows users from seeing events for tasks they do not own', async () => {
      const { permissions, router, taskBroker } = await createTestRouter();

      jest
        .spyOn(permissions, 'authorizeConditional')
        .mockImplementationOnce(async () => [
          {
            conditions: {
              resourceType: 'scaffolder-task',
              rule: 'IS_TASK_OWNER',
              params: { createdBy: ['user'] },
            },
            pluginId: 'scaffolder',
            resourceType: 'scaffolder-task',
            result: AuthorizeResult.CONDITIONAL,
          },
        ]);
      (taskBroker.get as jest.Mocked<TaskBroker>['get']).mockResolvedValue({
        id: 'a-random-id',
        spec: {} as any,
        status: 'completed',
        createdAt: '',
        secrets: {
          __initiatorCredentials: JSON.stringify(credentials),
        },
        createdBy: 'not-user',
      });

      const response = await request(router).get(
        `/v2/tasks/a-random-id/events`,
      );
      expect(taskBroker.get).toHaveBeenCalledWith('a-random-id');
      expect(response.error).not.toBeFalsy();
    });
  });

  describe('POST /v2/dry-run', () => {
    it('rejects dry runs without dry-run permission', async () => {
      const { unwrappedRouter, permissions } = await createTestRouter();
      const mockToken = mockCredentials.user.token();

      jest.spyOn(permissions, 'authorize').mockImplementation(async requests =>
        requests.map(permissionRequest => ({
          result:
            permissionRequest.permission.name === 'scaffolder.template.dry-run'
              ? AuthorizeResult.DENY
              : AuthorizeResult.ALLOW,
        })),
      );

      const response = await request(unwrappedRouter)
        .post('/v2/dry-run')
        .set('Authorization', `Bearer ${mockToken}`)
        .send({
          template: generateMockTemplate(),
          values: {
            requiredParameter1: 'required-value-1',
            requiredParameter2: 'required-value-2',
          },
          directoryContents: [],
        });

      expect(response.status).toEqual(403);
    });

    it('should get user entity', async () => {
      const { router, catalog } = await createTestRouter();
      const mockToken = mockCredentials.user.token();
      const mockTemplate = generateMockTemplate();

      // Spy on the catalog method to verify it's called correctly
      const getEntityByRefSpy = jest.spyOn(catalog, 'getEntityByRef');

      await request(router)
        .post('/v2/dry-run')
        .set('Authorization', `Bearer ${mockToken}`)
        .send({
          template: mockTemplate,
          values: {
            requiredParameter1: 'required-value-1',
            requiredParameter2: 'required-value-2',
          },
          directoryContents: [],
        });

      expect(getEntityByRefSpy).toHaveBeenCalledTimes(1);

      expect(getEntityByRefSpy).toHaveBeenCalledWith(
        'user:default/mock',
        expect.anything(),
      );
    });

    it('rejects when required secrets are missing', async () => {
      const { router } = await createTestRouter();
      const mockToken = mockCredentials.user.token();

      const templateWithSecrets = generateMockTemplate({
        secrets: {
          schema: {
            type: 'object',
            required: ['NPM_TOKEN'],
            properties: {
              NPM_TOKEN: { type: 'string' },
            },
          },
        },
      });

      const response = await request(router)
        .post('/v2/dry-run')
        .set('Authorization', `Bearer ${mockToken}`)
        .send({
          template: templateWithSecrets,
          values: {
            requiredParameter1: 'required-value-1',
            requiredParameter2: 'required-value-2',
          },
          directoryContents: [],
          // No secrets provided
        });

      expect(response.status).toEqual(400);
      expect(response.body.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            property: 'secrets',
            message: 'secrets.NPM_TOKEN is required',
          }),
        ]),
      );
    });

    it('allows payloads up to 10MB', async () => {
      const { unwrappedRouter } = await createTestRouter();
      const mockToken = mockCredentials.user.token();
      const mockTemplate = generateMockTemplate();

      const response = await request(unwrappedRouter)
        .post('/v2/dry-run')
        .set('Authorization', `Bearer ${mockToken}`)
        .send({
          template: mockTemplate,
          values: {
            requiredParameter1: 'A'.repeat(9 * 1024 * 1024), // ~9MB
            requiredParameter2: 'required-value-2',
          },
          directoryContents: [],
        });

      expect(response.status).toBe(200);
    });
  });

  describe.each(['/v2/tasks', '/v2/dry-run'])(
    'conditional parameters in %s',
    endpoint => {
      it.each(['nested', 'reference'])(
        'excludes hidden %s fields while preserving visible values',
        async shape => {
          const visible =
            shape === 'nested'
              ? {
                  properties: {
                    config: {
                      type: 'object',
                      properties: { project: { type: 'string' } },
                    },
                  },
                }
              : { properties: { name: { type: 'string' } } };
          const hidden =
            shape === 'nested'
              ? {
                  when: false,
                  properties: {
                    config: {
                      type: 'object',
                      properties: { awsRegion: { type: 'string' } },
                    },
                  },
                }
              : {
                  when: false,
                  definitions: {
                    Hidden: {
                      type: 'object',
                      properties: { awsRegion: { type: 'string' } },
                    },
                  },
                  allOf: [{ $ref: '#/definitions/Hidden' }],
                };
          const values =
            shape === 'nested'
              ? { config: { project: 'keep', awsRegion: 'remove' } }
              : { name: 'keep', awsRegion: 'remove' };
          const template = generateMockTemplate({
            parameters: [visible, hidden],
            output: { parameters: '${{ parameters }}' },
          });
          const { router, taskBroker } = await createTestRouter({
            entities: [template, mockUser],
          });
          const response = await request(router)
            .post(endpoint)
            .send(
              endpoint === '/v2/tasks'
                ? {
                    templateRef: 'template:default/create-react-app-template',
                    values,
                  }
                : { template, values, directoryContents: [] },
            );
          expect(response.status).toBe(endpoint === '/v2/tasks' ? 201 : 200);
          const dispatch =
            taskBroker.dispatch as jest.Mocked<TaskBroker>['dispatch'];
          const actual =
            endpoint === '/v2/tasks'
              ? dispatch.mock.calls[0][0].spec.parameters
              : response.body.output.parameters;
          expect(actual).toEqual(
            shape === 'nested'
              ? { config: { project: 'keep' } }
              : { name: 'keep' },
          );
        },
      );

      it('uses Nunjitsu conditions, validates visible fields, and removes only hidden fields', async () => {
        const template = generateMockTemplate({
          parameters: [
            {
              type: 'object',
              required: ['provider'],
              properties: {
                provider: { type: 'string' },
                shared: { type: 'string' },
              },
            },
            {
              type: 'object',
              when: "${{ parameters.provider | lower in ['aws'] and not parameters.skip }}",
              required: ['region'],
              properties: {
                region: { type: 'string' },
                shared: { type: 'string' },
              },
              allOf: [{ properties: { hiddenExtra: { type: 'string' } } }],
            },
          ],
          output: { parameters: '${{ parameters }}' },
        });
        const { router, taskBroker } = await createTestRouter({
          entities: [template, mockUser],
        });
        const send = (values: Record<string, JsonValue>) =>
          request(router)
            .post(endpoint)
            .send(
              endpoint === '/v2/tasks'
                ? {
                    templateRef: 'template:default/create-react-app-template',
                    values,
                  }
                : { template, values, directoryContents: [] },
            );

        const invalid = await send({ provider: 'AWS', shared: 'keep' });
        expect(invalid.status).toBe(400);
        expect(invalid.body.errors).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ name: 'required', argument: 'region' }),
          ]),
        );
        expect(taskBroker.dispatch).not.toHaveBeenCalled();

        const valid = await send({
          provider: 'GCP',
          shared: 'keep',
          region: 'remove',
          hiddenExtra: 'remove',
        });
        const expected = { provider: 'GCP', shared: 'keep' };
        const dispatch =
          taskBroker.dispatch as jest.Mocked<TaskBroker>['dispatch'];
        expect(valid.status).toBe(endpoint === '/v2/tasks' ? 201 : 200);
        expect(dispatch).toHaveBeenCalledTimes(
          endpoint === '/v2/tasks' ? 1 : 0,
        );
        const actual =
          endpoint === '/v2/tasks'
            ? dispatch.mock.calls[0][0].spec.parameters
            : valid.body.output.parameters;
        expect(actual).toEqual(expected);
      });

      it('keeps validation enabled for malformed conditions', async () => {
        const template = generateMockTemplate({
          parameters: [
            {
              when: '${{ invalid...syntax }}',
              required: ['name'],
              properties: { name: { type: 'string' } },
            },
          ],
        });
        const { router, taskBroker } = await createTestRouter({
          entities: [template, mockUser],
        });
        const response = await request(router)
          .post(endpoint)
          .send(
            endpoint === '/v2/tasks'
              ? {
                  templateRef: 'template:default/create-react-app-template',
                  values: {},
                }
              : { template, values: {}, directoryContents: [] },
          );
        expect(response.status).toBe(400);
        expect(response.body.errors).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ name: 'required', argument: 'name' }),
          ]),
        );
        expect(taskBroker.dispatch).not.toHaveBeenCalled();
      });
    },
  );

  describe('GET /v2/autocomplete/:provider/:resource', () => {
    it('should throw an error when the provider is not registered', async () => {
      const handleAutocompleteRequest = jest.fn().mockResolvedValue({
        results: [{ title: 'blob' }],
      });
      const { router } = await createTestRouter({
        autocompleteHandlers: {
          'test-provider': handleAutocompleteRequest,
        },
      });

      const response = await request(router)
        .post('/v2/autocomplete/unknown-provider/resource')
        .send({
          token: 'token',
          context: {},
        });

      expect(response.status).toEqual(400);
      expect(response.body).toEqual(
        expect.objectContaining({
          error: {
            message: 'Unsupported provider: unknown-provider',
            name: 'InputError',
          },
        }),
      );
    });

    it('should call the autocomplete handler', async () => {
      const handleAutocompleteRequest = jest.fn().mockResolvedValue({
        results: [{ id: 'a-random-id', title: 'blob' }],
      });

      const { router } = await createTestRouter({
        autocompleteHandlers: {
          'test-provider': handleAutocompleteRequest,
        },
      });

      const context = { mock: 'context' };
      const mockToken = 'mocktoken';

      const response = await request(router)
        .post('/v2/autocomplete/test-provider/resource')
        .send({
          token: mockToken,
          context,
        });

      expect(response.status).toEqual(200);

      expect(response.body).toEqual({
        results: [{ id: 'a-random-id', title: 'blob' }],
      });
      expect(handleAutocompleteRequest).toHaveBeenCalledWith({
        token: mockToken,
        context,
        resource: 'resource',
      });
    });
  });
});
