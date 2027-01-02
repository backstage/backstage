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
import { mockServices } from '@backstage/backend-test-utils';
import { createDeferred } from '@backstage/types';
import { getEventListeners } from 'node:events';
import { z as z4 } from 'zod/v4';
import { createTemplateAction } from './createTemplateAction';

function createContext() {
  return {
    logger: mockServices.logger.mock(),
    task: { id: 'test' },
    workspacePath: '/workspace',
    checkpoint: jest.fn(),
    getInitiatorCredentials: jest.fn(),
    createTemporaryDirectory: jest.fn(),
  };
}

describe('createTemplateAction', () => {
  it('requires input for direct output schemas but allows output-only callbacks', () => {
    expect(() =>
      createTemplateAction({
        id: 'direct',
        // @ts-expect-error A direct output schema requires a direct input schema.
        schema: { output: z4.object({ name: z4.string() }) },
        handler: jest.fn(),
      }),
    ).toThrow('requires a Standard Schema input');

    expect(() =>
      createTemplateAction({
        id: 'callback',
        schema: { output: z => z.object({ name: z.string() }) },
        handler: jest.fn(),
      }),
    ).not.toThrow();
  });

  it('accepts coercing schemas and limits raw values to JSON', async () => {
    const schema = z4.object({ amount: z4.coerce.number() });
    const action = createTemplateAction({
      id: 'coerce',
      schema: { input: schema, output: schema },
      async handler(ctx) {
        ctx.output('amount', (ctx.input.amount + 1).toString());
        // @ts-expect-error Buffered output must be JSON.
        const invalid: Parameters<typeof ctx.output> = ['amount', new Date()];
        void invalid;
      },
    });

    type Input = Parameters<typeof action.handler>[0]['input'];
    // @ts-expect-error Coercion does not make the field optional.
    const missing: Input = {};
    // @ts-expect-error Action inputs must be JSON.
    const invalid: Input = { amount: new Date() };
    void [missing, invalid];

    const output = jest.fn();
    await action.handler({
      ...createContext(),
      input: { amount: '2' },
      output,
    });
    expect(output).toHaveBeenCalledWith('amount', 3);
  });

  it('validates input and transforms the combined output before publishing it', async () => {
    const action = createTemplateAction({
      id: 'convert',
      schema: {
        input: z4
          .object({ amount: z4.string() })
          .transform(async ({ amount }) => ({ amount: Number(amount) })),
        output: z4
          .object({ count: z4.number().positive() })
          .transform(async ({ count }) => ({ total: String(count) }))
          .pipe(z4.object({ total: z4.string() })),
      },
      async handler(ctx) {
        // @ts-expect-error The handler receives a number after validation.
        const raw: string = ctx.input.amount;
        void raw;
        ctx.output('count', ctx.input.amount * 2);
      },
    });
    type Output = Parameters<Parameters<typeof action.handler>[0]['output']>;
    // @ts-expect-error The caller sees the validated output, not the handler's count.
    const rawOutput: Output = ['count', 6];
    void rawOutput;
    expect(action.schema).toMatchObject({
      input: { properties: { amount: { type: 'string' } } },
      output: { properties: { total: { type: 'string' } } },
    });
    const output = jest.fn();
    const { signal } = new AbortController();
    const context = {
      signal,
      output,
      ...createContext(),
    };
    await expect(
      action.handler({ ...context, input: { amount: '-1' } }),
    ).rejects.toThrow(/^Invalid output from action "convert"$/);
    expect(output).not.toHaveBeenCalled();
    await action.handler({ ...context, input: { amount: '3' } });
    expect(output).toHaveBeenCalledWith('total', '6');
    expect(getEventListeners(signal, 'abort')).toHaveLength(0);
  });

  it('rejects a non-object input root when registering the action', () => {
    expect(() =>
      createTemplateAction({
        id: 'union',
        schema: {
          input: z4.union([
            z4.object({ a: z4.string() }),
            z4.object({ b: z4.string() }),
          ]),
        },
        handler: jest.fn(),
      }),
    ).toThrow(
      /Action "union" requires an input JSON Schema with type "object"/,
    );
  });

  it('skips the handler when cancelled during input validation', async () => {
    const controller = new AbortController();
    const reason = new Error('Task cancelled');
    const handler = jest.fn();
    const action = createTemplateAction({
      id: 'publish',
      schema: { input: z4.object({}).transform(async value => value) },
      handler,
    });

    const result = action.handler({
      ...createContext(),
      input: {},
      output: jest.fn(),
      signal: controller.signal,
    });
    controller.abort(reason);
    await expect(result).rejects.toBe(reason);
    expect(handler).not.toHaveBeenCalled();
  });

  it.each(['input', 'output'])(
    'stops waiting for pending %s validation on cancellation',
    async direction => {
      const controller = new AbortController();
      const reason = new Error('Task cancelled');
      const started = createDeferred();
      const pending = createDeferred<boolean>();
      const schema = z4.object({ name: z4.string() });
      const validating = schema.refine(async () => {
        started.resolve();
        return pending;
      });
      const handler = jest.fn(async ctx => {
        ctx.output('name', 'published');
      });
      const action = createTemplateAction({
        id: 'publish',
        schema: {
          input: direction === 'input' ? validating : schema,
          output: direction === 'output' ? validating : schema,
        },
        handler,
      });
      const output = jest.fn();
      const result = action.handler({
        ...createContext(),
        input: { name: 'test' },
        output,
        signal: controller.signal,
      });

      await started;
      controller.abort(reason);
      await expect(result).rejects.toBe(reason);
      expect(handler).toHaveBeenCalledTimes(direction === 'input' ? 0 : 1);
      expect(output).not.toHaveBeenCalled();
      expect(getEventListeners(controller.signal, 'abort')).toHaveLength(0);
    },
  );

  it('discards buffered output when the handler throws', async () => {
    const action = createTemplateAction({
      id: 'publish',
      schema: {
        input: z4.object({}),
        output: z4.object({ name: z4.string() }),
      },
      async handler(ctx) {
        ctx.output('name', 'partial');
        throw new Error('Failed to publish');
      },
    });
    const output = jest.fn();
    await expect(
      action.handler({ ...createContext(), input: {}, output }),
    ).rejects.toThrow('Failed to publish');
    expect(output).not.toHaveBeenCalled();
  });

  it('recognizes callable schemas and forwards output without an output schema', async () => {
    const schema = z4.object({ days: z4.string().pipe(z4.coerce.number()) });
    const input = Object.assign(
      () => {
        throw new Error('Called a schema as a Zod callback');
      },
      { '~standard': schema['~standard'] },
    );
    const action = createTemplateAction({
      id: 'duration',
      schema: { input },
      async handler(ctx) {
        ctx.output('hours', ctx.input.days * 24);
      },
    });
    const output = jest.fn();
    await action.handler({ ...createContext(), input: { days: '2' }, output });
    expect(output).toHaveBeenCalledWith('hours', 48);
  });

  it('reports only declared top-level input fields', async () => {
    const handler = jest.fn();
    const input = z4.object({ token: z4.string(), name: z4.string() });
    const issues = [
      { path: ['secret'], message: 'secret' },
      { path: ['constructor'], message: 'secret' },
    ];
    const validate = jest
      .spyOn(input['~standard'], 'validate')
      .mockReturnValue({ issues });
    const action = createTemplateAction({
      id: 'private',
      schema: { input },
      handler,
    });
    const context = {
      ...createContext(),
      input: { token: 'secret', name: '' },
      output: jest.fn(),
    };
    await expect(action.handler(context)).rejects.toThrow(
      /^Invalid input to action "private"$/,
    );
    issues.push(
      { path: ['token', 'secret'], message: 'secret' },
      { path: ['token'], message: 'secret' },
    );
    validate.mockReturnValue({
      issues: [...issues, { path: [{ key: 'name' }], message: 'secret' }],
    });
    await expect(action.handler(context)).rejects.toThrow(
      /^Invalid input to action "private" \(fields: token, name\)$/,
    );
    validate.mockRejectedValueOnce(new Error('secret'));
    await expect(action.handler(context)).rejects.toMatchObject({
      name: 'Error',
      message: 'Failed to validate input for action "private"',
    });
    expect(handler).not.toHaveBeenCalled();
  });

  it('should allow creating with new first class zod support', () => {
    const action = createTemplateAction({
      id: 'test',
      schema: {
        input: {
          repoUrl: d => d.string(),
        },
        output: {
          test: d => d.string(),
        },
      },
      handler: async ctx => {
        // @ts-expect-error - repoUrl is string
        const a: number = ctx.input.repoUrl;
        const b: string = ctx.input.repoUrl;

        // eslint-disable-next-line @typescript-eslint/no-unused-expressions
        [a, b];

        ctx.output('test', 'value');

        // @ts-expect-error - not valid output type
        ctx.output('test', 4);

        // @ts-expect-error - not valid output name
        ctx.output('test2', 'value');
      },
    });

    expect(action).toBeDefined();
  });

  it('should allow creating with a function for input and output schema for more complex types', () => {
    const action = createTemplateAction({
      id: 'test',
      schema: {
        input: z =>
          z.union([
            z.object({
              repoUrl: z.string(),
            }),
            z.object({
              numberThing: z.number(),
            }),
          ]),
        output: z =>
          z.object({
            test: z.string(),
          }),
      },
      handler: async ctx => {
        ctx.output('test', 'value');

        // @ts-expect-error - not valid output type
        ctx.output('test', 4);

        // @ts-expect-error - not valid output name
        ctx.output('test2', 'value');

        if ('repoUrl' in ctx.input) {
          // @ts-expect-error - not valid input type
          const a: number = ctx.input.repoUrl;

          const b: string = ctx.input.repoUrl;

          // eslint-disable-next-line @typescript-eslint/no-unused-expressions
          [a, b];
        }

        if ('numberThing' in ctx.input) {
          const a: number = ctx.input.numberThing;

          // @ts-expect-error - not valid input type
          const b: string = ctx.input.numberThing;

          // eslint-disable-next-line @typescript-eslint/no-unused-expressions
          [a, b];
        }
      },
    });

    expect(action).toBeDefined();
  });
});
