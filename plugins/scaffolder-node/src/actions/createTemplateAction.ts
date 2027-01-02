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

import type {
  StandardJSONSchemaV1,
  StandardSchemaV1,
} from '@standard-schema/spec';
import { InputError } from '@backstage/errors';
import { ActionContext, TemplateAction } from './types';
import { z } from 'zod/v3';
import { addAbortListener } from 'node:events';
import { Expand, JsonObject, JsonValue } from '@backstage/types';
import { parseSchemas } from './util';

/** @public */
export type TemplateExample = {
  description: string;
  example: string;
};

/**
 * Object schemas that support validation and draft-07 conversion.
 * @public
 */
export type TemplateActionStandardSchemas = {
  input: StandardSchemaV1<Record<string, unknown>, JsonObject> &
    StandardJSONSchemaV1;
  output?: StandardSchemaV1<Record<string, unknown>, JsonObject> &
    StandardJSONSchemaV1;
};

/**
 * Supply schemas directly. Zod v3 callbacks are deprecated.
 * @public
 */
export type TemplateActionSchema =
  | TemplateActionStandardSchemas['input']
  | Record<string, (zImpl: typeof z) => z.ZodType>
  | ((zImpl: typeof z) => z.ZodType);

/** @public */
export type TemplateActionOptions<
  TActionInput extends JsonObject = {},
  TActionOutput extends JsonObject = {},
  TInputSchema extends TemplateActionSchema = Record<
    string,
    (zImpl: typeof z) => z.ZodType
  >,
  TOutputSchema extends TemplateActionSchema = Record<
    string,
    (zImpl: typeof z) => z.ZodType
  >,
  TSchemaType extends 'v2' = 'v2',
> = {
  id: string;
  description?: string;
  examples?: TemplateExample[];
  supportsDryRun?: boolean;
  schema?: {
    output?: TOutputSchema;
  } & ([TOutputSchema] extends [StandardSchemaV1]
    ? { input: TInputSchema }
    : { input?: TInputSchema });
  handler: (
    ctx: ActionContext<TActionInput, TActionOutput, TSchemaType>,
  ) => Promise<void>;
};

/**
 * @ignore
 */
type FlattenOptionalProperties<T extends { [key in string]: unknown }> = Expand<
  {
    [K in keyof T as undefined extends T[K] ? never : K]: T[K];
  } & {
    [K in keyof T as undefined extends T[K] ? K : never]?: T[K];
  }
>;

/** @ignore */
type InferOutput<T> = T extends StandardSchemaV1
  ? StandardSchemaV1.InferOutput<T>
  : T extends Record<string, (zImpl: typeof z) => z.ZodType>
  ? { [K in keyof T]: z.output<ReturnType<T[K]>> }
  : T extends (zImpl: typeof z) => z.ZodType
  ? z.output<ReturnType<T>>
  : never;

/** @ignore */
type JsonInput<T> = T extends JsonObject
  ? T
  : { [K in keyof T]: T[K] & JsonValue };

/** @ignore */
type InferInput<T> = T extends StandardSchemaV1
  ? JsonInput<StandardSchemaV1.InferInput<T>>
  : InferOutput<T>;

/**
 * Creates a template action and converts its schemas to JSON Schema.
 * Standard Schema actions validate input before calling the handler and
 * validate the combined output after it returns. Zod v3 callbacks are deprecated.
 * @public
 */
export function createTemplateAction<
  TInputSchema extends TemplateActionSchema,
  TOutputSchema extends TInputSchema extends StandardSchemaV1
    ? NonNullable<TemplateActionStandardSchemas['output']>
    : Exclude<TemplateActionSchema, StandardSchemaV1>,
>(
  action: TemplateActionOptions<
    InferOutput<TInputSchema>,
    InferInput<TOutputSchema>,
    TInputSchema,
    TOutputSchema
  >,
): TemplateAction<
  FlattenOptionalProperties<InferInput<TInputSchema>>,
  FlattenOptionalProperties<InferOutput<TOutputSchema>>,
  'v2'
>;

export function createTemplateAction(
  action: TemplateActionOptions<any, any, any, any>,
): TemplateAction<any, any> {
  const { input, output } = action.schema ?? {};
  if (isStandardSchema(input)) {
    const inputSchema = convert(action.id, input, 'input');
    const outputSchema = output && convert(action.id, output, 'output');
    return {
      ...action,
      schema: { input: inputSchema, output: outputSchema },
      async handler(ctx) {
        const parsed = await validate(
          action.id,
          input,
          'input',
          ctx.input,
          ctx.signal,
          inputSchema.properties,
        );
        ctx.signal?.throwIfAborted();
        if (!output) {
          await action.handler({ ...ctx, input: parsed });
          return;
        }
        const values: JsonObject = Object.create(null);
        await action.handler({
          ...ctx,
          input: parsed,
          output(name, value) {
            values[String(name)] = value;
          },
        });
        const result = await validate(
          action.id,
          output,
          'output',
          values,
          ctx.signal,
        );
        ctx.signal?.throwIfAborted();
        for (const [name, value] of Object.entries(result)) {
          ctx.output(name, value);
        }
      },
    };
  }
  if (isStandardSchema(output)) {
    throw new Error(
      `Action "${action.id}" requires a Standard Schema input when using a Standard Schema output`,
    );
  }
  const { inputSchema, outputSchema } = parseSchemas(action);
  return {
    ...action,
    schema: { ...action.schema, input: inputSchema, output: outputSchema },
  };
}

function isStandardSchema(
  schema?: TemplateActionSchema,
): schema is TemplateActionStandardSchemas['input'] {
  return (
    !!schema && '~standard' in schema && typeof schema['~standard'] === 'object'
  );
}

function convert(
  id: string,
  schema: TemplateActionStandardSchemas['input'],
  direction: 'input' | 'output',
) {
  const standard = schema['~standard'];
  if (
    typeof standard?.validate !== 'function' ||
    typeof standard.jsonSchema?.[direction] !== 'function'
  ) {
    throw new Error(
      `Action "${id}" ${direction} schema must support Standard Schema validation and Standard JSON Schema conversion`,
    );
  }
  const json = standard.jsonSchema[direction]({ target: 'draft-07' });
  if (direction === 'input' && json.type !== 'object') {
    throw new Error(
      `Action "${id}" requires an input JSON Schema with type "object" at the root`,
    );
  }
  return json;
}

async function validate(
  id: string,
  schema: TemplateActionStandardSchemas['input'],
  direction: 'input' | 'output',
  value: JsonObject,
  signal?: AbortSignal,
  inputProperties?: unknown,
) {
  const message =
    direction === 'input'
      ? `Invalid input to action "${id}"`
      : `Invalid output from action "${id}"`;
  signal?.throwIfAborted();
  let listener: Disposable | undefined;
  let result;
  try {
    const validation = schema['~standard'].validate(value);
    if (signal && 'then' in validation) {
      const { promise: cancelled, reject } = Promise.withResolvers<never>();
      listener = addAbortListener(signal, () => reject(signal.reason));
      result = await Promise.race([validation, cancelled]);
    } else {
      result = await validation;
    }
  } catch {
    signal?.throwIfAborted();
    // A validator can include a template secret in its error.
    throw new Error(`Failed to validate ${direction} for action "${id}"`);
  } finally {
    listener?.[Symbol.dispose]();
  }
  if (result.issues && inputProperties && typeof inputProperties === 'object') {
    // Issue messages and dynamic path keys can contain template secrets.
    const fields = new Set<string>();
    for (const issue of result.issues) {
      const first = issue.path?.[0];
      const key = typeof first === 'object' ? first?.key : first;
      if (typeof key === 'string' && Object.hasOwn(inputProperties, key)) {
        fields.add(key);
      }
    }
    if (fields.size) {
      throw new InputError(`${message} (fields: ${[...fields].join(', ')})`);
    }
  }
  if (
    result.issues ||
    !result.value ||
    typeof result.value !== 'object' ||
    Array.isArray(result.value)
  ) {
    throw new InputError(message);
  }
  return result.value;
}
