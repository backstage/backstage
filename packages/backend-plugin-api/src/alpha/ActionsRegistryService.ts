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
import type {
  StandardJSONSchemaV1,
  StandardSchemaV1,
} from '@standard-schema/spec';
import { z, AnyZodObject } from 'zod/v3';
import { BasicPermission } from '@backstage/plugin-permission-common';
import {
  LoggerService,
  BackstageCredentials,
} from '@backstage/backend-plugin-api';

/**
 * @alpha
 */
export type ActionsRegistryActionContext<
  TSchema extends ActionsRegistrySchemas,
> = {
  input: InferSchemaOutput<TSchema['input']>;
  secrets: InferSchemaOutput<TSchema['secrets']>;
  /** Aborted when the caller cancels the request. */
  signal?: AbortSignal;
  logger: LoggerService;
  credentials: BackstageCredentials;
};

/**
 * An example of how to use an action registered in the actions registry.
 *
 * @alpha
 */
export type ActionsRegistryActionExample<
  TSchema extends ActionsRegistrySchemas,
> = {
  title: string;
  description?: string;
  input: InferSchemaInput<TSchema['input']>;
  output?: InferSchemaOutput<TSchema['output']>;
};

/**
 * The handler receives validated input and secrets. Examples use the caller's types.
 *
 * @alpha
 */
export type ActionsRegistryActionOptions<
  TSchema extends ActionsRegistrySchemas,
> = {
  name: string;
  title: string;
  description: string;
  schema: TSchema;
  examples?: Array<ActionsRegistryActionExample<TSchema>>;
  visibilityPermission?: BasicPermission;
  attributes?: {
    /**
     * Whether the action may perform destructive updates. Defaults to `false`
     * when `readOnly` is `true`, and `true` otherwise.
     */
    destructive?: boolean;
    idempotent?: boolean;
    /** Whether the action only reads from its environment. Defaults to `false`. */
    readOnly?: boolean;
  };
  action: (
    context: ActionsRegistryActionContext<TSchema>,
  ) => Promise<{ output: InferSchemaInput<TSchema['output']> }>;
};

/**
 * The schemas must describe JSON objects in draft-07. The input schema must
 * declare `type: 'object'` at its root so that MCP clients can discover it.
 *
 * @alpha
 */
export type ActionsRegistryStandardSchemas = {
  input: StandardSchemaV1<object, unknown> & StandardJSONSchemaV1;
  output: StandardSchemaV1<unknown, Record<string, unknown>> &
    StandardJSONSchemaV1;
  secrets?: StandardSchemaV1<object, unknown> & StandardJSONSchemaV1;
};

/**
 * Supply all schemas directly. Zod v3 callbacks are deprecated.
 *
 * @alpha
 */
export type ActionsRegistrySchemas =
  | ActionsRegistryStandardSchemas
  | {
      input: (zod: typeof z) => AnyZodObject;
      output: (zod: typeof z) => AnyZodObject;
      secrets?: (zod: typeof z) => AnyZodObject;
    };

/** @ignore */
type InferSchemaOutput<T> = T extends StandardSchemaV1
  ? StandardSchemaV1.InferOutput<T>
  : T extends ((zod: typeof z) => infer TSchema extends AnyZodObject)
  ? z.infer<TSchema>
  : undefined;

/** @ignore */
type InferSchemaInput<T> = T extends StandardSchemaV1
  ? StandardSchemaV1.InferInput<T>
  : InferSchemaOutput<T>;

/**
 * @alpha
 */
export interface ActionsRegistryService {
  /** Register an action with Standard Schema and Standard JSON Schema. */
  register: <TSchema extends ActionsRegistrySchemas>(
    options: ActionsRegistryActionOptions<TSchema>,
  ) => void;
}
