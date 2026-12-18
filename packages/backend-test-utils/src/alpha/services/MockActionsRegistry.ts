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
  BackstageCredentials,
  LoggerService,
} from '@backstage/backend-plugin-api';
import { NotFoundError } from '@backstage/errors';
import { JsonObject, JsonValue } from '@backstage/types';
import { AnyZodObject } from 'zod/v3';
import zodToJsonSchema from 'zod-to-json-schema';
import {
  getActionJsonSchema,
  invokeAction,
  StandardActionSchemaAdapter,
} from '@internal/backend';
import { mockCredentials } from '../../services';
import {
  ActionsRegistryActionOptions,
  ActionsRegistryService,
  ActionsRegistryStandardActionOptions,
  ActionsRegistryStandardSchemas,
  ActionsService,
  ActionsServiceAction,
} from '@backstage/backend-plugin-api/alpha';

/**
 * A mock implementation of the ActionsRegistryService and ActionsService that can be used in tests.
 *
 * This is useful for testing actions that are registered with the ActionsRegistryService and ActionsService.
 *
 * The plugin ID is hardcoded to `testing` in the mock implementation.
 *
 * @example
 * ```ts
 * const actionsRegistry = mockServices.actionsRegistry();
 *
 * actionsRegistry.register({
 *   name: 'test',
 *   title: 'Test',
 *   description: 'Test',
 *   schema: {
 *     input: z.object({ name: z.string() }),
 *     output: z.object({ name: z.string() }),
 *   },
 *   action: async ({ input }) => ({ output: { name: input.name } }),
 * });
 *
 *
 * const result = await actionsRegistry.invoke({
 *   id: 'testing:test',
 *   input: { name: 'test' },
 * });
 *
 * expect(result).toEqual({ output: { name: 'test' } });
 * ```
 *
 * @alpha
 */
export class MockActionsRegistry
  implements ActionsRegistryService, ActionsService
{
  private readonly logger: LoggerService;

  private constructor(logger: LoggerService) {
    this.logger = logger;
  }

  static create(opts: { logger: LoggerService }) {
    return new MockActionsRegistry(opts.logger);
  }

  readonly actions: Map<string, ActionsRegistryActionOptions<any, any, any>> =
    new Map();

  async list(): Promise<{ actions: ActionsServiceAction[] }> {
    return {
      actions: Array.from(this.actions.entries()).map(([id, action]) => ({
        id,
        pluginId: 'test',
        name: action.name,
        title: action.title,
        description: action.description,
        attributes: {
          destructive:
            action.attributes?.destructive ?? !action.attributes?.readOnly,
          idempotent: action.attributes?.idempotent ?? false,
          readOnly: action.attributes?.readOnly ?? false,
        },
        examples: action.examples,
        schema: getActionJsonSchema(action.schema, zodToJsonSchema),
      })),
    };
  }

  async invoke(opts: {
    id: string;
    input?: JsonObject;
    secrets?: JsonObject;
    credentials?: BackstageCredentials;
  }): Promise<{ output: JsonValue }> {
    const action = this.actions.get(opts.id);

    if (!action) {
      const availableActionIds = Array.from(this.actions.keys()).join(', ');
      throw new NotFoundError(
        `Action "${opts.id}" not found, available actions: ${
          availableActionIds ? `"${availableActionIds}"` : 'none'
        }`,
      );
    }

    return invokeAction(action, {
      id: opts.id,
      input: opts.input,
      secrets: opts.secrets,
      credentials: opts.credentials ?? mockCredentials.none(),
      logger: this.logger,
    });
  }

  register<
    TInputSchema extends AnyZodObject,
    TOutputSchema extends AnyZodObject,
    TSecretsSchema extends AnyZodObject | undefined = undefined,
  >(
    options: ActionsRegistryActionOptions<
      TInputSchema,
      TOutputSchema,
      TSecretsSchema
    >,
  ): void {
    this.addAction(options);
  }

  /** Register an action using Standard Schema and Standard JSON Schema. */
  registerStandard<TSchema extends ActionsRegistryStandardSchemas>(
    options: ActionsRegistryStandardActionOptions<TSchema>,
  ): void {
    this.addAction({
      ...options,
      schema: new StandardActionSchemaAdapter(options.name, options.schema),
    });
  }

  private addAction(
    options: ActionsRegistryActionOptions<any, any, any>,
  ): void {
    // hardcode test: prefix similar to how the default actions registry does it
    // and other places around the testing ecosystem:
    // https://github.com/backstage/backstage/blob/a9219496d5c073aaa0b8caf32ece10455cf65e61/packages/backend-test-utils/src/next/services/mockServices.ts#L321
    // https://github.com/backstage/backstage/blob/861f162b4a39117b824669d67a951ed1db142e3d/packages/backend-test-utils/src/next/wiring/ServiceFactoryTester.ts#L99
    const id = `test:${options.name}`;

    if (this.actions.has(id)) {
      throw new Error(`Action with id "${id}" is already registered`);
    }

    this.actions.set(id, options);
  }
}
