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
import { z } from 'zod/v4';
import { InputError } from '@backstage/errors';
import type { Expand, JsonObject } from '@backstage/types';
import type {
  ConnectionTypeDefinition,
  ConnectionLookupIdentity,
  PortableSchema,
  WithoutReservedAuthMethods,
  WithoutReservedFields,
} from '../api/ConnectionType';

type ConnectionAuthMethodSchema<
  TMethod extends string = string,
  TConfigSchema extends z.ZodObject = z.ZodObject,
> = {
  method: TMethod;
  title: string;
  configSchema: TConfigSchema;
};

type ConnectionConfigSchema =
  | z.ZodObject
  | z.ZodPipe<z.ZodObject, z.ZodType<Record<string, unknown>>>;

type ConfigFromSchema<TConfigSchema extends z.ZodType> =
  z.infer<TConfigSchema> extends Record<string, never>
    ? Record<never, never>
    : z.infer<TConfigSchema>;

// Expand flattens the intersection into a single object literal so that
// editor tooltips show each auth method variant as a readable flat shape
// rather than a chain of truncated intersections.
type ConfiguredConnectionAuthFromSchema<
  TAuthMethod extends ConnectionAuthMethodSchema,
> = TAuthMethod extends ConnectionAuthMethodSchema<
  infer TMethod,
  infer TConfigSchema
>
  ? Expand<{ method: TMethod } & ConfigFromSchema<TConfigSchema>>
  : never;

function createPortableSchema<TSchema extends z.ZodType>(
  schema: TSchema,
  errorMessage: string,
): PortableSchema<z.infer<TSchema>, unknown> {
  let cachedJsonSchema: JsonObject | undefined;
  return {
    parse(input: unknown) {
      try {
        return schema.parse(input);
      } catch (cause) {
        if (cause instanceof z.ZodError) {
          throw new InputError(errorMessage, cause);
        }
        throw cause;
      }
    },
    schema() {
      if (!cachedJsonSchema) {
        cachedJsonSchema = schema.toJSONSchema({
          target: 'draft-07',
          io: 'input',
        }) as JsonObject;
      }
      return { schema: structuredClone(cachedJsonSchema) };
    },
  };
}

export function createConnectionType<
  TType extends string,
  TConfigSchema extends ConnectionConfigSchema,
  const TAuthMethods extends readonly ConnectionAuthMethodSchema[],
  TQuery extends object = { url: string },
  TCardinality extends 'singleton' | 'multiton' = 'multiton',
>({
  configSchema,
  type,
  title,
  cardinality,
  getLookupIdentity,
  authMethods,
  match,
  matchAuth,
  validate,
}: {
  type: TType;
  title: string;
  cardinality?: TCardinality;
  getLookupIdentity: (
    config: ConfigFromSchema<TConfigSchema>,
  ) => ConnectionLookupIdentity | undefined;
  configSchema: WithoutReservedFields<TConfigSchema>;
  authMethods: WithoutReservedAuthMethods<TAuthMethods>;
  /** Overrides the default base URL matching for this connection type. */
  match?: <TConnection extends ConfigFromSchema<TConfigSchema>>(
    connections: readonly TConnection[],
    query: TQuery,
  ) => TConnection | undefined;
  matchAuth?: (
    authMethods: Expand<
      ConfiguredConnectionAuthFromSchema<TAuthMethods[number]> & {
        title: string;
      }
    >[],
    query: TQuery,
  ) =>
    | Expand<
        ConfiguredConnectionAuthFromSchema<TAuthMethods[number]> & {
          title: string;
        }
      >
    | undefined;
  // Checks the connection as a whole once every schema has accepted its own
  // part — for rules like "only one entry may be the fallback" that no
  // single entry can verify. Entries include their plugin `match` so that
  // rules can take scoping into account. Throwing rejects the connection.
  validate?: (connection: {
    config: ConfigFromSchema<TConfigSchema>;
    auth: readonly Expand<
      ConfiguredConnectionAuthFromSchema<TAuthMethods[number]> & {
        match?: { plugins: string[] };
      }
    >[];
  }) => void;
}): ConnectionTypeDefinition<{
  type: TType;
  cardinality: TCardinality;
  query: TQuery;
  configSchema: ConfigFromSchema<TConfigSchema>;
  auth: readonly ConfiguredConnectionAuthFromSchema<TAuthMethods[number]>[];
}> {
  const validatedAuthMethods = authMethods as TAuthMethods;
  if (validatedAuthMethods.length < 1) {
    throw new InputError(
      `Connection type "${type}" must declare at least one auth method`,
    );
  }
  const schema = configSchema as unknown as TConfigSchema;
  // Make the input object strict while retaining the pipe's output transform
  // and any refinements attached to the pipe itself.
  const strictSchema =
    schema instanceof z.ZodPipe
      ? schema.clone({ ...schema.def, in: schema.in.strict() })
      : schema.strict();
  const portableConfigSchema = createPortableSchema(
    strictSchema,
    `Invalid configuration for connection type "${type}"`,
  );

  return {
    type,
    title,
    cardinality: cardinality ?? 'multiton',
    getLookupIdentity,
    authMethods: validatedAuthMethods.map(
      ({ method, title: authTitle, configSchema: authConfigSchema }) => ({
        method,
        title: authTitle,
        configSchema: createPortableSchema(
          authConfigSchema,
          `Invalid configuration for auth method "${method}" of connection type "${type}"`,
        ),
      }),
    ),
    configSchema: portableConfigSchema,
    match:
      match ??
      ((
        connections: readonly { baseUrl?: string; host?: string }[],
        query: object,
      ) => {
        if (!('url' in query)) {
          return connections[0];
        }
        let url: URL;
        try {
          url = new URL(query.url as string);
        } catch {
          throw new InputError(
            `Invalid url "${query.url}" passed to ConnectionsService.find`,
          );
        }
        return connections.find(connection =>
          connection.baseUrl
            ? new URL(connection.baseUrl).host === url.host
            : connection.host === url.host,
        );
      }),
    matchAuth,
    validate,
  } as unknown as ConnectionTypeDefinition<{
    type: TType;
    cardinality: TCardinality;
    query: TQuery;
    configSchema: ConfigFromSchema<TConfigSchema>;
    auth: readonly ConfiguredConnectionAuthFromSchema<TAuthMethods[number]>[];
  }>;
}
