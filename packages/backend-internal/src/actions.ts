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

import type {
  BackstageCredentials,
  LoggerService,
} from '@backstage/backend-plugin-api';
import type {
  ActionsRegistryActionOptions,
  ActionsRegistrySchemas,
  ActionsRegistryStandardSchemas,
  ActionsService,
  ActionsServiceAction,
} from '@backstage/backend-plugin-api/alpha';
import { InputError, toError } from '@backstage/errors';
import { z } from 'zod/v3';

type Action = ActionsRegistryActionOptions<any>;
type ActionSchema =
  | Exclude<ActionsRegistrySchemas, ActionsRegistryStandardSchemas>
  | StandardActionSchemaAdapter;

class StandardActionSchemaAdapter {
  readonly input;
  readonly output;
  readonly secrets;
  readonly jsonSchema: ActionsServiceAction['schema'];

  constructor(name: string, schema: ActionsRegistryStandardSchemas) {
    const { input, output, secrets } = schema;
    this.input = () => input;
    this.output = () => output;
    this.secrets = secrets && (() => secrets);

    const convert = (key: keyof ActionsRegistryStandardSchemas) => {
      const standard = schema[key]?.['~standard'];
      const direction = key === 'output' ? 'output' : 'input';
      if (
        typeof standard?.validate !== 'function' ||
        typeof standard.jsonSchema?.[direction] !== 'function'
      ) {
        throw new Error(
          `Action "${name}" ${key} schema must support Standard Schema validation and Standard JSON Schema conversion`,
        );
      }
      return standard.jsonSchema[direction]({ target: 'draft-07' });
    };

    this.jsonSchema = {
      input: convert('input'),
      output: convert('output'),
      ...(secrets && { secrets: convert('secrets') }),
    };
    if (this.jsonSchema.input.type !== 'object') {
      throw new Error(
        `Action "${name}" requires an input JSON Schema with type "object" at the root`,
      );
    }
  }
}

function isStandardSchema(
  schema: ActionsRegistrySchemas,
): schema is ActionsRegistryStandardSchemas {
  return !!schema?.input && '~standard' in schema.input;
}

export function prepareAction<TSchema extends ActionsRegistrySchemas>(
  options: ActionsRegistryActionOptions<TSchema>,
): Action {
  if (!isStandardSchema(options.schema)) {
    return options;
  }
  return {
    name: options.name,
    title: options.title,
    description: options.description,
    attributes: options.attributes,
    visibilityPermission: options.visibilityPermission,
    examples: options.examples,
    schema: new StandardActionSchemaAdapter(options.name, options.schema),
    action: context => options.action(context),
  };
}

export function getActionJsonSchema(
  schema: ActionSchema,
  zodToJsonSchema: (schema: z.AnyZodObject) => object,
): ActionsServiceAction['schema'] {
  if (schema instanceof StandardActionSchemaAdapter) {
    return schema.jsonSchema;
  }
  return {
    input: zodToJsonSchema(schema?.input?.(z) ?? z.object({})),
    output: zodToJsonSchema(schema?.output?.(z) ?? z.object({})),
    ...(schema?.secrets && { secrets: zodToJsonSchema(schema.secrets(z)) }),
  };
}

async function parse(
  schema: ActionSchema,
  key: keyof ActionsRegistryStandardSchemas,
  value: unknown,
  message: string,
  logger: LoggerService,
) {
  if (!(schema instanceof StandardActionSchemaAdapter)) {
    const result = schema?.[key]?.(z).safeParse(value);
    if (!result) {
      return key === 'output' ? value : undefined;
    }
    if (!result.success) {
      throw new InputError(message, result.error);
    }
    return result.data;
  }

  const validator = schema[key]?.();
  if (!validator) {
    return undefined;
  }

  let result;
  try {
    result = await validator['~standard'].validate(value);
  } catch (error) {
    // Exceptions from secret and output validators can contain sensitive data.
    if (key === 'input') {
      logger.error(message, toError(error));
    }
    throw new Error(message);
  }
  if (result.issues) {
    if (key !== 'input') {
      throw new InputError(message);
    }
    const details = result.issues.map(issue => {
      const path = issue.path
        ?.map(segment =>
          String(typeof segment === 'object' ? segment.key : segment),
        )
        .join('.');
      return path ? `${path}: ${issue.message}` : issue.message;
    });
    throw new InputError(`${message}: ${details.join(', ')}`);
  }
  if (
    key === 'output' &&
    (typeof result.value !== 'object' ||
      result.value === null ||
      Array.isArray(result.value))
  ) {
    throw new InputError(message);
  }
  return result.value;
}

export async function invokeAction(
  action: Action,
  opts: {
    id: string;
    input: unknown;
    secrets: unknown;
    credentials: BackstageCredentials;
    logger: LoggerService;
  },
): ReturnType<ActionsService['invoke']> {
  const { id, credentials, logger } = opts;
  const input = await parse(
    action.schema,
    'input',
    opts.input,
    `Invalid input to action "${id}"`,
    logger,
  );

  if (action.schema?.secrets && !opts.secrets) {
    throw new InputError(
      `Action "${id}" requires secrets but none were provided`,
    );
  }
  if (!action.schema?.secrets && opts.secrets) {
    throw new InputError(`Action "${id}" does not accept secrets`);
  }

  const secrets = await parse(
    action.schema,
    'secrets',
    opts.secrets,
    `Invalid secrets for action "${id}"`,
    logger,
  );
  const result = await action.action({ input, secrets, credentials, logger });
  const output = await parse(
    action.schema,
    'output',
    result?.output,
    `Invalid output from action "${id}"`,
    logger,
  );
  return { output } as Awaited<ReturnType<ActionsService['invoke']>>;
}
