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
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { startTestBackend } from '../../wiring';
import { actionsRegistryServiceMock } from './ActionsRegistryServiceMock';
import { mockCredentials } from '../../services';
import { Router } from 'express';
import supertest from 'supertest';
import { z as z3 } from 'zod/v3';
import { z as z4 } from 'zod/v4';
import {
  actionsRegistryServiceRef,
  actionsServiceRef,
} from '@backstage/backend-plugin-api/alpha';

describe('MockActionsRegistry', () => {
  it('skips the handler when the caller has already cancelled', async () => {
    const registry = actionsRegistryServiceMock();
    const action = jest.fn();
    registry.register({
      name: 'cancel',
      title: 'Cancel',
      description: 'Should not run',
      schema: { input: z4.object({}), output: z4.object({}) },
      action,
    });
    const reason = new Error('Task cancelled');
    await expect(
      registry.invoke({
        id: 'test:cancel',
        input: {},
        signal: AbortSignal.abort(reason),
      }),
    ).rejects.toBe(reason);
    expect(action).not.toHaveBeenCalled();
  });

  it.each(['handler', 'output validation'])(
    'rejects the invocation when cancelled during %s',
    async phase => {
      const registry = actionsRegistryServiceMock();
      const controller = new AbortController();
      const reason = new Error('Task cancelled');
      const output = z4.object({});
      const validate = jest
        .spyOn(output['~standard'], 'validate')
        .mockImplementation(async () => {
          controller.abort(reason);
          return { value: {} };
        });
      registry.register({
        name: 'cancel',
        title: 'Cancel',
        description: 'Cancel during execution',
        schema: { input: z4.object({}), output },
        async action() {
          if (phase === 'handler') {
            controller.abort(reason);
          }
          return { output: {} };
        },
      });

      await expect(
        registry.invoke({
          id: 'test:cancel',
          input: {},
          signal: controller.signal,
        }),
      ).rejects.toBe(reason);
      expect(validate).toHaveBeenCalledTimes(phase === 'handler' ? 0 : 1);
    },
  );

  it('should be able to register and invoke actions', async () => {
    const registry = actionsRegistryServiceMock();

    registry.register({
      name: 'my-demo-action',
      title: 'Test',
      description: 'Test',
      schema: {
        input: z =>
          z.object({
            name: z.string(),
          }),
        output: z =>
          z.object({
            name: z.string(),
          }),
      },
      action: async ({ input, signal }) => {
        signal.throwIfAborted();
        return { output: { name: input.name } };
      },
    });

    const result = await registry.invoke({
      id: 'test:my-demo-action',
      input: { name: 'test' },
    });

    expect(result).toEqual({ output: { name: 'test' } });
  });

  it('recognizes callable Standard Schemas in the registry and its Jest mock', async () => {
    const registry = actionsRegistryServiceMock();
    const mock = actionsRegistryServiceMock.mock();
    mock.register.mockImplementation(options => registry.register(options));
    const schema = z4.object({ text: z4.string() });
    const callable = Object.assign(() => z3.object({ other: z3.string() }), {
      '~standard': schema['~standard'],
    });

    mock.register({
      name: 'length',
      title: 'Length',
      description: 'Count characters',
      schema: {
        input: callable,
        output: z4.object({ count: z4.number() }),
      },
      action: async ({ input }) => ({ output: { count: input.text.length } }),
    });

    const { input } = mock.register.mock.calls[0][0].schema;
    if (!('~standard' in input)) {
      throw new Error('Expected a direct schema');
    }
    expect(await input['~standard'].validate({ text: 3 })).toHaveProperty(
      'issues',
    );
    await expect(
      registry.invoke({ id: 'test:length', input: { text: 'abc' } }),
    ).resolves.toEqual({ output: { count: 3 } });
  });

  it('shares action IDs and validates direct schemas from different vendors', async () => {
    const registry = actionsRegistryServiceMock();
    const id = 'test:greet';
    const metadata = {
      name: 'greet',
      title: 'Greet',
      description: 'Greet by name',
    };
    registry.register({
      ...metadata,
      schema: {
        input: z4.object({ name: z4.string().trim() }),
        output: {
          '~standard': {
            version: 1,
            vendor: 'test',
            jsonSchema: {
              input: () => ({ type: 'string' }),
              output: () => ({
                type: 'object',
                properties: { greeting: { type: 'string' } },
              }),
            },
            async validate(value: unknown) {
              return { value: { greeting: `Hello ${String(value)}` } };
            },
          },
        },
      },
      action: async ({ input, secrets }) => {
        const noSecrets: undefined = secrets;
        expect(noSecrets).toBeUndefined();
        return { output: input.name };
      },
    });

    expect(() =>
      registry.register({
        ...metadata,
        schema: { input: v3 => v3.object({}), output: v3 => v3.object({}) },
        action: async () => ({ output: {} }),
      }),
    ).toThrow('Action with id "test:greet" is already registered');
    expect((await registry.list()).actions).toMatchObject([
      {
        id,
        schema: { output: { properties: { greeting: { type: 'string' } } } },
      },
    ]);
    const input = { name: ' Lin ' };
    await expect(registry.invoke({ id, input })).resolves.toEqual({
      output: { greeting: 'Hello Lin' },
    });
    await expect(registry.invoke({ id, input, secrets: {} })).rejects.toThrow(
      'does not accept secrets',
    );
  });

  it.each([true, false])(
    'passes transformed secrets when the schema is enabled (%s)',
    async enabled => {
      const registry = actionsRegistryServiceMock();
      const secret = z4
        .object({ offset: z4.string() })
        .transform(value => Number(value.offset));
      registry.register({
        name: 'sum',
        title: 'Sum',
        description: 'Add an optional offset',
        schema: {
          input: z4.object({ amount: z4.number() }),
          output: z4.object({ total: z4.number() }),
          ...(enabled ? { secrets: secret } : {}),
        },
        action: async ({ input, secrets }) => {
          const expected: typeof secrets = enabled ? 2 : undefined;
          expect(secrets).toBe(expected);
          return { output: { total: input.amount + (secrets ?? 0) } };
        },
      });

      await expect(
        registry.invoke({
          id: 'test:sum',
          input: { amount: 3 },
          ...(enabled ? { secrets: { offset: '2' } } : {}),
        }),
      ).resolves.toEqual({ output: { total: enabled ? 5 : 3 } });
    },
  );

  it('accepts a list in an output object but rejects a top-level array', async () => {
    const registry = actionsRegistryServiceMock();
    const items = z4.array(z4.string()).readonly();
    const input = z4.object({});
    registry.register({
      name: 'list',
      title: 'List',
      description: 'List items',
      schema: { input, output: z4.object({ items }) },
      action: async () => ({ output: { items: ['one'] } }),
    });
    registry.register({
      name: 'array',
      title: 'Array',
      description: 'Return a top-level array',
      schema: {
        input,
        // @ts-expect-error MCP structured content requires an object.
        output: items,
      },
      action: async () => ({ output: ['one'] }),
    });

    await expect(
      registry.invoke({ id: 'test:list', input: {} }),
    ).resolves.toEqual({ output: { items: ['one'] } });
    await expect(
      registry.invoke({ id: 'test:array', input: {} }),
    ).rejects.toMatchObject({
      name: 'InputError',
      message: 'Invalid output from action "test:array"',
    });
  });

  it('rejects a schema without a JSON Schema converter at registration', async () => {
    const registry = actionsRegistryServiceMock();
    expect(() =>
      registry.register({
        name: 'lookup',
        title: 'Lookup',
        description: 'Lookup',
        schema: {
          input: z4.object({}),
          output: z4.object({}),
          // @ts-expect-error Zod 3 supports validation but lacks a JSON Schema converter.
          secrets: z3.object({ token: z3.string() }),
        },
        action: async () => ({ output: {} }),
      }),
    ).toThrow(/Action "lookup" secrets schema.*Standard JSON Schema/);
    expect((await registry.list()).actions).toEqual([]);
  });

  it('rejects input without an object root before listing the action', async () => {
    const registry = actionsRegistryServiceMock();
    expect(() =>
      registry.register({
        name: 'test',
        title: 'Test',
        description: 'Test',
        schema: {
          input: z4.union([
            z4.object({ id: z4.number() }),
            z4.object({ name: z4.string() }),
          ]),
          output: z4.object({}),
        },
        action: async () => ({ output: {} }),
      }),
    ).toThrow(
      'Action "test" requires an input JSON Schema with type "object" at the root',
    );
    expect((await registry.list()).actions).toEqual([]);
  });

  it('should throw an error when the input is invalid to the action', async () => {
    const registry = actionsRegistryServiceMock();

    registry.register({
      name: 'my-demo-action',
      title: 'Test',
      description: 'Test',
      schema: {
        input: z => z.object({ name: z.string() }),
        output: z => z.object({ name: z.string() }),
      },
      action: async ({ input }) => ({ output: { name: input.name } }),
    });

    await expect(
      registry.invoke({ id: 'test:my-demo-action', input: { name: 1 } }),
    ).rejects.toThrow('Invalid input to action "test:my-demo-action"');
  });

  it('should throw an error when the action is not found', async () => {
    const registry = actionsRegistryServiceMock();

    await expect(registry.invoke({ id: 'test' })).rejects.toThrow(
      'Action "test" not found, available actions: none',
    );
  });

  it('should throw an error when the action is not found with recommended actions', async () => {
    const registry = actionsRegistryServiceMock();

    registry.register({
      name: 'my-demo-action',
      title: 'Test',
      description: 'Test',
      schema: {
        input: z => z.object({ name: z.string() }),
        output: z => z.object({ name: z.string() }),
      },
      action: async ({ input }) => ({ output: { name: input.name } }),
    });

    await expect(registry.invoke({ id: 'test' })).rejects.toThrow(
      'Action "test" not found, available actions: "test:my-demo-action"',
    );
  });

  it('should throw an error when the output is invalid', async () => {
    const registry = actionsRegistryServiceMock();

    registry.register({
      name: 'my-demo-action',
      title: 'Test',
      description: 'Test',
      schema: {
        input: z => z.object({ name: z.number() }),
        output: z => z.object({ name: z.string() }),
      },
      // @ts-expect-error - we want to test the error case
      action: async ({ input }) => ({ output: { name: input.name } }),
    });

    await expect(
      registry.invoke({ id: 'test:my-demo-action', input: { name: 1 } }),
    ).rejects.toThrow('Invalid output from action "test:my-demo-action"');
  });

  it('should list the actions correctly', async () => {
    const registry = actionsRegistryServiceMock();

    registry.register({
      name: 'my-demo-action',
      title: 'Test',
      description: 'Test',
      schema: {
        input: z => z.object({ name: z.string() }),
        output: z => z.object({ name: z.string() }),
      },
      action: async ({ input }) => ({ output: { name: input.name } }),
    });
    registry.register({
      name: 'explicit-non-destructive-action',
      title: 'Explicitly Non-Destructive',
      description: 'Explicitly Non-Destructive',
      attributes: {
        destructive: false,
      },
      schema: {
        input: z => z.object({}),
        output: z => z.object({}),
      },
      action: async () => ({ output: {} }),
    });
    registry.register({
      name: 'read-only-action',
      title: 'Read Only',
      description: 'Read Only',
      attributes: {
        readOnly: true,
      },
      schema: {
        input: z => z.object({}),
        output: z => z.object({}),
      },
      action: async () => ({ output: {} }),
    });
    registry.register({
      name: 'explicit-destructive-read-only-action',
      title: 'Explicitly Destructive Read Only',
      description: 'Explicitly Destructive Read Only',
      attributes: {
        destructive: true,
        readOnly: true,
      },
      schema: {
        input: z => z.object({}),
        output: z => z.object({}),
      },
      action: async () => ({ output: {} }),
    });

    const result = await registry.list();

    expect(result).toMatchObject({
      actions: [
        {
          id: 'test:my-demo-action',
          name: 'my-demo-action',
          title: 'Test',
          description: 'Test',
          attributes: {
            destructive: true,
            idempotent: false,
            readOnly: false,
          },
          schema: {
            input: {
              type: 'object',
              properties: {
                name: { type: 'string' },
              },
            },
            output: {
              type: 'object',
              properties: {
                name: { type: 'string' },
              },
            },
          },
        },
        {
          id: 'test:explicit-non-destructive-action',
          name: 'explicit-non-destructive-action',
          attributes: {
            destructive: false,
            idempotent: false,
            readOnly: false,
          },
        },
        {
          id: 'test:read-only-action',
          name: 'read-only-action',
          attributes: {
            destructive: false,
            idempotent: false,
            readOnly: true,
          },
        },
        {
          id: 'test:explicit-destructive-read-only-action',
          name: 'explicit-destructive-read-only-action',
          attributes: {
            destructive: true,
            idempotent: false,
            readOnly: true,
          },
        },
      ],
    });
  });

  describe('actionsRegistryServiceMock + mockService.actionsRegistry', () => {
    it('should be able to register and invoke actions', async () => {
      const pluginWithAction = createBackendPlugin({
        pluginId: 'my-plugin',
        register(reg) {
          reg.registerInit({
            deps: { actionsRegistry: actionsRegistryServiceRef },
            async init({ actionsRegistry }) {
              actionsRegistry.register({
                name: 'test',
                title: 'Test',
                description: 'Test',
                schema: {
                  input: z => z.object({ name: z.string() }),
                  output: z => z.object({ name: z.string() }),
                },
                action: async ({ input }) => {
                  expect(input).toEqual({ name: 'test' });
                  return { output: { name: input.name } };
                },
              });
            },
          });
        },
      });

      const pluginToCallAction = createBackendPlugin({
        pluginId: 'my-plugin-to-call-action',
        register(reg) {
          reg.registerInit({
            deps: {
              actions: actionsServiceRef,
              router: coreServices.httpRouter,
            },
            async init({ actions, router }) {
              const testRouter = Router();
              router.use(testRouter);

              testRouter.post('/test', async (_, res) => {
                const { output } = await actions.invoke({
                  id: 'my-plugin:test',
                  input: { name: 'test' },
                  credentials: mockCredentials.service(),
                });

                res.json(output);
              });
            },
          });
        },
      });

      const { server } = await startTestBackend({
        features: [pluginWithAction, pluginToCallAction],
      });

      const { body, status } = await supertest(server).post(
        '/api/my-plugin-to-call-action/test',
      );

      expect(status).toBe(200);
      expect(body).toEqual({ name: 'test' });
    });
  });
});
