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
import { getHostLookupIdentity } from './getHostLookupIdentity';
import { createConnectionType } from './createConnectionType';

describe('createConnectionType', () => {
  it('builds a single-auth-method connection type whose schema validates correctly', () => {
    const tokenAuth = {
      method: 'token',
      title: 'Token',
      configSchema: z.object({ token: z.string() }),
    } as const;

    const SingleAuthType = createConnectionType({
      getLookupIdentity: getHostLookupIdentity,
      type: 'single',
      title: 'Single',
      configSchema: z.object({ host: z.string() }),
      authMethods: [tokenAuth],
    });

    expect(SingleAuthType.type).toBe('single');
    expect(SingleAuthType).not.toHaveProperty('query');
    expect(SingleAuthType).not.toHaveProperty('auth');
    // @ts-expect-error - query is an input to find, not a descriptor property
    expect(SingleAuthType.query).toBeUndefined();
    // @ts-expect-error - auth values are derived from the auth method schemas
    expect(SingleAuthType.auth).toBeUndefined();
    expect(SingleAuthType.authMethods).toEqual([
      expect.objectContaining({ method: 'token', title: 'Token' }),
    ]);
    expect(
      SingleAuthType.authMethods[0].configSchema.schema().schema,
    ).toMatchObject({
      type: 'object',
      properties: { token: { type: 'string' } },
    });
    expect(
      SingleAuthType.authMethods[0].configSchema.parse({ token: 'abc' }).token,
    ).toBe('abc');
    expect(SingleAuthType.configSchema.schema().schema).toMatchObject({
      type: 'object',
      properties: {
        host: { type: 'string' },
      },
      additionalProperties: false,
    });
    expect(SingleAuthType.configSchema.schema().schema.required).toEqual([
      'host',
    ]);
    expect(SingleAuthType.configSchema.parse).toBeInstanceOf(Function);

    const parsed = SingleAuthType.configSchema.parse({
      host: 'example.com',
    });
    expect(parsed.host).toBe('example.com');

    // Missing required config field should fail.
    expect(() => SingleAuthType.configSchema.parse({})).toThrow();

    // Unknown top-level fields should fail (strict mode).
    expect(() =>
      SingleAuthType.configSchema.parse({
        host: 'example.com',
        host2: 'example.com',
      }),
    ).toThrow();
  });

  it('calculates key/value identity from parsed configuration without exposing it in data', () => {
    const definition = createConnectionType({
      type: 'derived-identity',
      title: 'Derived',
      configSchema: z.object({
        endpoint: z.string().transform(value => value.toLowerCase()),
      }),
      getLookupIdentity: config => ({ key: 'host', value: config.endpoint }),
      authMethods: [
        { method: 'none', title: 'None', configSchema: z.object({}) },
      ],
    });
    const parsed = definition.configSchema.parse({ endpoint: 'EXAMPLE.COM' });
    expect(definition.getLookupIdentity(parsed)).toEqual({
      key: 'host',
      value: 'example.com',
    });
    expect(parsed).toEqual({ endpoint: 'example.com' });
    expect(JSON.parse(JSON.stringify(parsed))).not.toHaveProperty(
      'getLookupIdentity',
    );
    expect(definition).not.toHaveProperty('lookupStrategy');
    // @ts-expect-error - the callback receives inferred parsed configuration
    definition.getLookupIdentity({ url: 'https://example.com' });
  });

  it('defaults to base URL matching and supports existing hosts', () => {
    const connectionType = createConnectionType({
      getLookupIdentity: () => undefined,
      type: 'example',
      title: 'Example',
      configSchema: z.object({
        baseUrl: z.string().optional(),
        host: z.string().optional(),
      }),
      authMethods: [
        { method: 'none', title: 'None', configSchema: z.object({}) },
      ],
    });
    const connections = [
      {
        type: 'example' as const,
        baseUrl: 'https://first.example.com',
        auth: [],
      },
      {
        type: 'example' as const,
        baseUrl: 'https://second.example.com',
        host: 'old.example.com',
        auth: [],
      },
      { type: 'example' as const, host: 'legacy.example.com', auth: [] },
    ];

    expect(
      connectionType.match(connections, {
        url: 'https://second.example.com/project',
      }),
    ).toBe(connections[1]);
    expect(
      connectionType.match(connections, {
        url: 'https://legacy.example.com/project',
      }),
    ).toBe(connections[2]);
    expect(
      connectionType.match(connections, { url: 'https://old.example.com' }),
    ).toBeUndefined();
    expect(
      connectionType.match(connections, { url: 'https://unknown.example.com' }),
    ).toBeUndefined();
    expect(
      connectionType.match([], { url: 'https://first.example.com' }),
    ).toBeUndefined();
    expect(() => connectionType.match(connections, { url: 'invalid' })).toThrow(
      InputError,
    );
    expect(() => connectionType.match(connections, { url: '' })).toThrow(
      InputError,
    );
  });

  it('lets a custom matcher select connections on different hosts', () => {
    const connectionType = createConnectionType({
      getLookupIdentity: () => undefined,
      type: 'example',
      title: 'Example',
      configSchema: z.object({ baseUrl: z.string(), apiBaseUrl: z.string() }),
      authMethods: [
        { method: 'none', title: 'None', configSchema: z.object({}) },
      ],
      match: (connections, query) =>
        connections.find(connection =>
          [connection.baseUrl, connection.apiBaseUrl].some(
            baseUrl => new URL(baseUrl).host === new URL(query.url).host,
          ),
        ),
    });
    const connection = {
      type: 'example' as const,
      baseUrl: 'https://code.example.com',
      apiBaseUrl: 'https://api.example.net',
      auth: [{ method: 'none' as const, title: 'Anonymous' }],
      title: 'Example connection',
    };
    const readonlyConnections = [connection] as const;
    const selected = connectionType.match(readonlyConnections, {
      url: 'https://api.example.net/project',
    });
    expect(selected?.title).toBe('Example connection');
    expect(selected?.auth[0].method).toBe('none');

    expect(
      connectionType.match([connection], {
        url: 'https://code.example.com/project',
      }),
    ).toBe(connection);
    expect(
      connectionType.match([connection], {
        url: 'https://api.example.net/project',
      }),
    ).toBe(connection);
    expect(
      connectionType.match([connection], {
        url: 'https://unknown.example.com',
      }),
    ).toBeUndefined();
  });

  it('rejects framework-owned auth method config fields at compile time', () => {
    const reservedAuth = {
      method: 'token',
      title: 'Token',
      configSchema: z.object({
        method: z.string(),
        match: z.object({ plugins: z.array(z.string()) }),
        title: z.string(),
      }),
    } as const;

    createConnectionType({
      getLookupIdentity: getHostLookupIdentity,
      type: 'reserved-auth',
      title: 'Reserved Auth',
      configSchema: z.object({ host: z.string() }),
      // @ts-expect-error - auth method config must not declare framework-owned fields
      authMethods: [reservedAuth],
    });
  });

  it('supports object transforms while keeping strict input and reserved-field checks', () => {
    const schema = z
      .object({ baseUrl: z.string() })
      .transform(config => ({ ...config, apiBaseUrl: config.baseUrl }));
    const connectionType = createConnectionType({
      getLookupIdentity: getHostLookupIdentity,
      type: 'transformed',
      title: 'Transformed',
      configSchema: schema,
      authMethods: [
        { method: 'none', title: 'None', configSchema: z.object({}) },
      ],
    });
    const parsed = connectionType.configSchema.parse({
      baseUrl: 'https://example.com/context/',
    });
    expect(parsed.apiBaseUrl).toBe('https://example.com/context/');
    expect(connectionType.configSchema.schema().schema).toMatchObject({
      properties: { baseUrl: { type: 'string' } },
      required: ['baseUrl'],
      additionalProperties: false,
    });
    expect(() =>
      connectionType.configSchema.parse({
        baseUrl: 'https://example.com/',
        host: 'other.example.com',
      }),
    ).toThrow(InputError);

    createConnectionType({
      getLookupIdentity: getHostLookupIdentity,
      type: 'invalid-output',
      title: 'Invalid output',
      // @ts-expect-error - connection configuration must remain an object
      configSchema: z.object({ host: z.string() }).transform(() => 1),
      authMethods: [
        { method: 'none', title: 'None', configSchema: z.object({}) },
      ],
    });

    createConnectionType({
      getLookupIdentity: getHostLookupIdentity,
      type: 'reserved-input',
      title: 'Reserved input',
      // @ts-expect-error - reserved input fields cannot be hidden by a transform
      configSchema: z
        .object({ type: z.string() })
        .transform(() => ({ host: 'example.com' })),
      authMethods: [
        { method: 'none', title: 'None', configSchema: z.object({}) },
      ],
    });
    createConnectionType({
      getLookupIdentity: getHostLookupIdentity,
      type: 'reserved-output',
      title: 'Reserved output',
      // @ts-expect-error - transforms must not produce framework-owned fields
      configSchema: z
        .object({ host: z.string() })
        .transform(config => ({ ...config, type: 'other' })),
      authMethods: [
        { method: 'none', title: 'None', configSchema: z.object({}) },
      ],
    });
  });

  it('wraps schema validation failures in an InputError', () => {
    const connectionType = createConnectionType({
      getLookupIdentity: getHostLookupIdentity,
      type: 'wrapped-error',
      title: 'Wrapped Error',
      configSchema: z.object({ host: z.string() }),
      authMethods: [
        {
          method: 'none',
          title: 'None',
          configSchema: z.object({}),
        },
      ],
    });

    let error: unknown;
    try {
      connectionType.configSchema.parse({});
    } catch (caughtError) {
      error = caughtError;
    }

    expect(error).toBeInstanceOf(InputError);
    expect(error).toMatchObject({
      message: expect.stringContaining(
        'Invalid configuration for connection type "wrapped-error"',
      ),
      cause: expect.any(z.ZodError),
    });
  });

  it('does not wrap unexpected schema errors', () => {
    const expectedError = new Error('Unexpected schema error');
    const connectionType = createConnectionType({
      getLookupIdentity: getHostLookupIdentity,
      type: 'unexpected-error',
      title: 'Unexpected Error',
      configSchema: z.object({
        host: z.string().transform(() => {
          throw expectedError;
        }),
      }),
      authMethods: [
        {
          method: 'none',
          title: 'None',
          configSchema: z.object({}),
        },
      ],
    });

    let error: unknown;
    try {
      connectionType.configSchema.parse({
        host: 'example.com',
      });
    } catch (caughtError) {
      error = caughtError;
    }

    expect(error).toBe(expectedError);
  });

  it('exposes the validate hook for rules that span a whole connection', () => {
    const ValidatedType = createConnectionType({
      getLookupIdentity: () => undefined,
      type: 'validated',
      title: 'Validated',
      configSchema: z.object({ defaultToken: z.string().optional() }),
      authMethods: [
        {
          method: 'token',
          title: 'Token',
          configSchema: z.object({
            token: z.string(),
            primary: z.boolean().optional(),
          }),
        },
      ],
      validate: ({ config, auth }) => {
        if (auth.filter(a => a.primary).length > 1) {
          throw new InputError('At most one auth entry may be primary');
        }
        if (config.defaultToken && auth.some(a => a.primary)) {
          throw new InputError(
            'defaultToken and a primary auth entry are mutually exclusive',
          );
        }
      },
    });

    expect(() =>
      (ValidatedType as any).validate?.({
        config: {},
        auth: [
          { method: 'token', token: 'a', primary: true },
          { method: 'token', token: 'b', match: { plugins: ['catalog'] } },
        ],
      }),
    ).not.toThrow();
    expect(() =>
      (ValidatedType as any).validate?.({
        config: {},
        auth: [
          { method: 'token', token: 'a', primary: true },
          { method: 'token', token: 'b', primary: true },
        ],
      }),
    ).toThrow('At most one auth entry may be primary');
    expect(() =>
      (ValidatedType as any).validate?.({
        config: { defaultToken: 't' },
        auth: [{ method: 'token', token: 'a', primary: true }],
      }),
    ).toThrow(/mutually exclusive/);
  });

  it('builds a multi-auth-method connection type that discriminates on method', () => {
    const MultiAuthType = createConnectionType({
      getLookupIdentity: getHostLookupIdentity,
      type: 'multi',
      title: 'Multi',
      configSchema: z.object({ host: z.string() }),
      authMethods: [
        {
          method: 'token',
          title: 'Token',
          configSchema: z.object({ token: z.string() }),
        },
        {
          method: 'app',
          title: 'App',
          configSchema: z.object({
            appId: z.number(),
            privateKey: z.string(),
          }),
        },
      ],
    });

    const tokenAuthMethod = MultiAuthType.authMethods.find(
      authMethod => authMethod.method === 'token',
    );
    expect(tokenAuthMethod?.configSchema.parse({ token: 'abc' }).token).toBe(
      'abc',
    );

    const appAuthMethod = MultiAuthType.authMethods.find(
      authMethod => authMethod.method === 'app',
    );
    expect(
      appAuthMethod?.configSchema.parse({
        appId: 1,
        privateKey: 'pk',
      }).appId,
    ).toBe(1);

    // Config schema only validates user-defined fields.
    expect(() =>
      MultiAuthType.configSchema.parse({ host: 'example.com' }),
    ).not.toThrow();

    // Unknown config fields should fail (strict mode).
    expect(() =>
      MultiAuthType.configSchema.parse({
        host: 'example.com',
        extra: 'field',
      }),
    ).toThrow();
  });
});
