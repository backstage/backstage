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
import { Expand, JsonObject } from '@backstage/types';
import { parseSchemas } from './util';

/** @public */
export type TemplateExample = {
  description: string;
  example: string;
};

/** @public */
export type TemplateActionOptions<
  TActionInput extends JsonObject = {},
  TActionOutput extends JsonObject = {},
  TInputSchema extends
    | { [key in string]: (zImpl: typeof z) => z.ZodType }
    | ((zImpl: typeof z) => z.ZodType) = {
    [key in string]: (zImpl: typeof z) => z.ZodType;
  },
  TOutputSchema extends
    | {
        [key in string]: (zImpl: typeof z) => z.ZodType;
      }
    | ((zImpl: typeof z) => z.ZodType) = {
    [key in string]: (zImpl: typeof z) => z.ZodType;
  },
  TSchemaType extends 'v2' = 'v2',
> = {
  id: string;
  description?: string;
  examples?: TemplateExample[];
  supportsDryRun?: boolean;
  schema?: {
    input?: TInputSchema;
    output?: TOutputSchema;
  };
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
type StandardActionSchema<I = JsonObject, O = JsonObject> = StandardSchemaV1<
  I,
  O
> &
  StandardJSONSchemaV1;

/**
 * Creates an action with Standard Schema validation and draft-07 JSON Schema
 * conversion. The handler receives validated input. The output schema validates
 * the combined output after the handler returns.
 * @public
 */
export function createTemplateAction<
  TInput extends JsonObject,
  TParsedInput extends JsonObject,
  TOutput extends JsonObject,
  TParsedOutput extends JsonObject,
>(
  action: Omit<TemplateAction<TParsedInput, TOutput>, 'schema'> & {
    schema: {
      input: StandardActionSchema<TInput, TParsedInput>;
      output?: StandardActionSchema<TOutput, TParsedOutput>;
    };
  },
): TemplateAction<TInput, TParsedOutput>;
/**
 * This function is used to create new template actions to get type safety.
 * Will convert zod schemas to json schemas for use throughout the system.
 * @public
 */
export function createTemplateAction<
  TInputSchema extends
    | { [key in string]: (zImpl: typeof z) => z.ZodType }
    | ((zImpl: typeof z) => z.ZodType),
  TOutputSchema extends
    | { [key in string]: (zImpl: typeof z) => z.ZodType }
    | ((zImpl: typeof z) => z.ZodType),
>(
  action: TemplateActionOptions<
    TInputSchema extends { [key in string]: (zImpl: typeof z) => z.ZodType }
      ? {
          [key in keyof TInputSchema]: z.infer<ReturnType<TInputSchema[key]>>;
        }
      : TInputSchema extends (zImpl: typeof z) => z.ZodType
      ? z.infer<ReturnType<TInputSchema>>
      : never,
    TOutputSchema extends { [key in string]: (zImpl: typeof z) => z.ZodType }
      ? {
          [key in keyof TOutputSchema]: z.infer<ReturnType<TOutputSchema[key]>>;
        }
      : TOutputSchema extends (zImpl: typeof z) => z.ZodType
      ? z.infer<ReturnType<TOutputSchema>>
      : never,
    TInputSchema,
    TOutputSchema,
    'v2'
  >,
): TemplateAction<
  FlattenOptionalProperties<
    TInputSchema extends { [key in string]: (zImpl: typeof z) => z.ZodType }
      ? {
          [key in keyof TInputSchema]: z.output<ReturnType<TInputSchema[key]>>;
        }
      : TInputSchema extends (zImpl: typeof z) => z.ZodType
      ? z.output<ReturnType<TInputSchema>>
      : never
  >,
  FlattenOptionalProperties<
    TOutputSchema extends { [key in string]: (zImpl: typeof z) => z.ZodType }
      ? {
          [key in keyof TOutputSchema]: z.output<
            ReturnType<TOutputSchema[key]>
          >;
        }
      : TOutputSchema extends (zImpl: typeof z) => z.ZodType
      ? z.output<ReturnType<TOutputSchema>>
      : never
  >,
  'v2'
>;

export function createTemplateAction(
  action: TemplateActionOptions<any, any, any, any>,
): TemplateAction<any, any> {
  const { input, output } = action.schema ?? {};
  if (input && '~standard' in input && typeof input['~standard'] === 'object') {
    const inputSchema = convert(input, 'input');
    const outputSchema = output && convert(output, 'output');
    return {
      ...action,
      schema: { input: inputSchema, output: outputSchema },
      async handler(ctx) {
        const parsed = await validate(input, 'input', ctx.input);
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
        const result = await validate(output, 'output', values);
        for (const [name, value] of Object.entries(result)) {
          ctx.output(name, value);
        }
      },
    };
  }
  const { inputSchema, outputSchema } = parseSchemas(action);
  return {
    ...action,
    schema: { ...action.schema, input: inputSchema, output: outputSchema },
  };
}

function convert(schema: StandardActionSchema, direction: 'input' | 'output') {
  const standard = schema['~standard'];
  if (
    typeof standard?.validate !== 'function' ||
    typeof standard.jsonSchema?.[direction] !== 'function'
  ) {
    throw new Error(
      `Action ${direction} schema must support Standard Schema validation and Standard JSON Schema conversion`,
    );
  }
  return standard.jsonSchema[direction]({ target: 'draft-07' });
}

async function validate(
  schema: StandardActionSchema,
  direction: 'input' | 'output',
  value: JsonObject,
) {
  const message = `Invalid action ${direction}`;
  let result;
  try {
    result = await schema['~standard'].validate(value);
  } catch {
    // A validator can include a template secret in its error.
    throw new InputError(message);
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
