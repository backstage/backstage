/*
 * Copyright 2024 The Backstage Authors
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
  mockServices,
  registerMswTestHooks,
} from '@backstage/backend-test-utils';
import { DefaultPluginTokenHandler } from './PluginTokenHandler';
import {
  decodeJwt,
  decodeProtectedHeader,
  exportJWK,
  generateKeyPair,
  importJWK,
  SignJWT,
} from 'jose';
import { delay, http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { randomUUID as uuid } from 'node:crypto';

describe('PluginTokenHandler', () => {
  const server = setupServer();
  registerMswTestHooks(server);

  const mockPublicKey = {
    kty: 'EC',
    x: 'GHlwg744e8JekzukPTdtix6R868D6fcWy0ooOx-NEZI',
    y: 'Lyujcm0M6X9_yQi3l1eH09z0brU8K9cwrLml_fRFKro',
    crv: 'P-256',
    kid: 'mock',
    alg: 'ES256',
  };
  const mockPrivateKey = {
    ...mockPublicKey,
    d: 'KEn_mDqXYbZdRHb-JnCrW53LDOv5x4NL1FnlKcqBsFI',
  };

  beforeEach(() => {
    jest.useRealTimers();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  function createHandler(logger = mockServices.logger.mock()) {
    return DefaultPluginTokenHandler.create({
      discovery: mockServices.discovery.mock({
        getBaseUrl: async pluginId => `http://localhost:7007/api/${pluginId}`,
      }),
      keyDuration: { hours: 1 },
      logger,
      ownPluginId: 'test',
      keySource: {
        getPrivateSigningKey: async () => mockPrivateKey,
        listKeys: jest.fn(),
      },
    });
  }

  it('rejects a plugin token with the wrong audience without logging its claims', async () => {
    const logger = mockServices.logger.mock();
    const handler = createHandler(logger);
    server.use(
      http.get(
        'http://localhost:7007/api/source/.backstage/auth/v1/jwks.json',
        () => HttpResponse.json({ keys: [mockPublicKey] }),
      ),
    );
    const { token } = await handler.issueToken({
      pluginId: 'source',
      targetPluginId: 'another-target',
      onBehalfOf: {
        limitedUserToken: 'dummy-delegated-user-token',
        expiresAt: new Date(Date.now() + 60_000),
      },
    });

    await expect(handler.verifyToken(token)).rejects.toMatchObject({
      name: 'AuthenticationError',
      message: 'Failed plugin token verification',
    });
    expect(logger.warn.mock.calls).toStrictEqual([
      [
        'Failed to verify incoming plugin token',
        {
          code: 'ERR_JWT_CLAIM_VALIDATION_FAILED',
          claim: 'aud',
          reason: 'check_failed',
        },
      ],
    ]);
  });

  it('shares the JWKS client across cold verifications and later cache refreshes', async () => {
    const handler = createHandler();
    let requests = 0;
    server.use(
      http.get(
        'http://localhost:7007/api/source/.backstage/auth/v1/jwks.json',
        () => {
          requests += 1;
          return HttpResponse.json({ keys: [mockPublicKey] });
        },
      ),
    );
    const { token } = await handler.issueToken({
      pluginId: 'source',
      targetPluginId: 'test',
    });
    const verifyBurst = () =>
      Promise.all(Array.from({ length: 20 }, () => handler.verifyToken(token)));

    for (const result of await verifyBurst()) {
      expect(result).toEqual({ subject: 'plugin:source' });
    }
    // One endpoint support check and one shared key fetch, not one per token.
    expect(requests).toBe(2);

    await verifyBurst();
    expect(requests).toBe(2);

    // Expire JOSE's key cache without delaying HTTP requests or expiring tokens.
    jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 11 * 60_000);
    await verifyBurst();
    expect(requests).toBe(3);

    const { token: wrongAudience } = await handler.issueToken({
      pluginId: 'source',
      targetPluginId: 'another-target',
    });
    const [header, payload, signature] = token.split('.');
    const invalidSignature = `${
      signature[0] === 'A' ? 'B' : 'A'
    }${signature.slice(1)}`;
    for (const invalidToken of [
      wrongAudience,
      `${header}.${payload}.${invalidSignature}`,
    ]) {
      await expect(handler.verifyToken(invalidToken)).rejects.toThrow(
        'Failed plugin token verification',
      );
    }
    expect(requests).toBe(3);
  });

  it.each([
    { stage: 'missing endpoint', failureRequest: 1, status: 404 },
    { stage: 'endpoint check', failureRequest: 1, status: 503 },
    { stage: 'key fetch', failureRequest: 2, status: 503 },
    { stage: 'redirected endpoint check', failureRequest: 1, status: 302 },
    { stage: 'non-200 endpoint check', failureRequest: 1, status: 204 },
  ])('retries after a failed $stage', async ({ failureRequest, status }) => {
    const handler = createHandler();
    let requests = 0;
    let failing = true;
    server.use(
      http.get(
        'http://localhost:7007/api/source/.backstage/auth/v1/jwks.json',
        () => {
          requests += 1;
          if (failing && requests >= failureRequest) {
            return new HttpResponse(null, { status });
          }
          return HttpResponse.json({ keys: [mockPublicKey] });
        },
      ),
    );
    const { token } = await handler.issueToken({
      pluginId: 'source',
      targetPluginId: 'test',
    });
    const failures = await Promise.allSettled(
      Array.from({ length: 20 }, () => handler.verifyToken(token)),
    );
    for (const result of failures) {
      expect(result).toMatchObject({
        status: 'rejected',
        reason: { name: 'AuthenticationError' },
      });
    }
    expect(requests).toBe(failureRequest);

    failing = false;
    const results = await Promise.all(
      Array.from({ length: 20 }, () => handler.verifyToken(token)),
    );
    for (const result of results) {
      expect(result).toEqual({ subject: 'plugin:source' });
    }
    expect(requests).toBe(3);
  });

  it('times out the endpoint check', async () => {
    const timeout = AbortSignal.timeout;
    jest.spyOn(AbortSignal, 'timeout').mockImplementation(() => timeout(10));
    const handler = createHandler();
    let respond = false;
    server.use(
      http.get(
        'http://localhost:7007/api/source/.backstage/auth/v1/jwks.json',
        async () => {
          if (!respond) {
            await delay('infinite');
          }
          return HttpResponse.json({ keys: [mockPublicKey] });
        },
      ),
    );
    const { token } = await handler.issueToken({
      pluginId: 'source',
      targetPluginId: 'test',
    });

    await expect(handler.verifyToken(token)).rejects.toThrow(
      "source 'source' plugin unexpectedly does not have a JWKS endpoint",
    );
    expect(AbortSignal.timeout).toHaveBeenCalledWith(5000);

    respond = true;
    await expect(handler.verifyToken(token)).resolves.toEqual({
      subject: 'plugin:source',
    });
  });

  it('only checks endpoint support once per plugin', async () => {
    const getBaseUrl = jest.fn(
      async (pluginId: string) => `http://localhost:7007/api/${pluginId}`,
    );
    const handler = DefaultPluginTokenHandler.create({
      discovery: mockServices.discovery.mock({ getBaseUrl }),
      keyDuration: { hours: 1 },
      logger: mockServices.logger.mock(),
      ownPluginId: 'test',
      keySource: {
        getPrivateSigningKey: async () => mockPrivateKey,
        listKeys: jest.fn(),
      },
    });
    let requests = 0;
    server.use(
      http.get(
        'http://localhost:7007/api/source/.backstage/auth/v1/jwks.json',
        () => {
          requests += 1;
          return HttpResponse.json({ keys: [mockPublicKey] });
        },
      ),
    );
    const { token } = await handler.issueToken({
      pluginId: 'source',
      targetPluginId: 'test',
    });

    // The first verification checks the endpoint and then fetches keys
    await expect(handler.verifyToken(token)).resolves.toEqual({
      subject: 'plugin:source',
    });
    expect(requests).toBe(2);
    expect(getBaseUrl).toHaveBeenCalledTimes(2);

    // Later verifications skip the check and only resolve the key set location
    getBaseUrl.mockClear();
    await expect(handler.verifyToken(token)).resolves.toEqual({
      subject: 'plugin:source',
    });
    expect(requests).toBe(2);
    expect(getBaseUrl).toHaveBeenCalledTimes(1);
  });

  it('keeps clients separate for different source plugins and handlers', async () => {
    const handler = createHandler();
    const requests = new Map<string, number>();
    server.use(
      http.get(
        'http://localhost:7007/api/:pluginId/.backstage/auth/v1/jwks.json',
        ({ params }) => {
          const pluginId = String(params.pluginId);
          requests.set(pluginId, (requests.get(pluginId) ?? 0) + 1);
          return HttpResponse.json({ keys: [mockPublicKey] });
        },
      ),
    );
    const tokens = await Promise.all(
      ['first', 'second'].map(pluginId =>
        handler.issueToken({ pluginId, targetPluginId: 'test' }),
      ),
    );
    for (let i = 0; i < 2; i += 1) {
      await expect(
        Promise.all(tokens.map(({ token }) => handler.verifyToken(token))),
      ).resolves.toEqual([
        { subject: 'plugin:first' },
        { subject: 'plugin:second' },
      ]);
    }
    expect(requests).toEqual(
      new Map([
        ['first', 2],
        ['second', 2],
      ]),
    );

    await expect(createHandler().verifyToken(tokens[0].token)).resolves.toEqual(
      {
        subject: 'plugin:first',
      },
    );
    expect(requests).toEqual(
      new Map([
        ['first', 4],
        ['second', 2],
      ]),
    );
  });

  describe('strict issuer validation', () => {
    const validIssuer = 'https://backstage.example.com/api/source';

    async function setup(iss?: string) {
      server.use(
        http.get(
          'http://localhost:7007/api/source/.backstage/auth/v1/jwks.json',
          () => HttpResponse.json({ keys: [mockPublicKey] }),
        ),
      );
      const strictHandler = DefaultPluginTokenHandler.create({
        discovery: mockServices.discovery.mock({
          getBaseUrl: async pluginId => `http://localhost:7007/api/${pluginId}`,
          getExternalBaseUrl: async pluginId =>
            `https://backstage.example.com/api/${pluginId}`,
        }),
        keyDuration: { hours: 1 },
        logger: mockServices.logger.mock(),
        ownPluginId: 'test',
        keySource: {
          getPrivateSigningKey: async () => mockPrivateKey,
          listKeys: jest.fn(),
        },
        strictIssuerValidation: true,
      });
      const iat = Math.floor(Date.now() / 1000);
      const token = await new SignJWT({
        sub: 'source',
        aud: 'test',
        iat,
        exp: iat + 3600,
        iss,
      })
        .setProtectedHeader({
          typ: 'vnd.backstage.plugin',
          alg: 'ES256',
          kid: mockPublicKey.kid,
        })
        .sign(await importJWK(mockPrivateKey));
      return { token, strictHandler };
    }

    it('accepts a token with the valid issuer', async () => {
      const { token, strictHandler } = await setup(validIssuer);

      await expect(createHandler().verifyToken(token)).resolves.toEqual({
        subject: 'plugin:source',
      });
      await expect(strictHandler.verifyToken(token)).resolves.toEqual({
        subject: 'plugin:source',
      });
    });

    it.each([
      `${validIssuer}/`,
      'https://other.example.com/api/source',
      // Issued by a different plugin than the subject
      'https://backstage.example.com/api/other',
      undefined,
    ])('only rejects a token with issuer %s when enabled', async iss => {
      const { token, strictHandler } = await setup(iss);

      await expect(createHandler().verifyToken(token)).resolves.toEqual({
        subject: 'plugin:source',
      });
      await expect(strictHandler.verifyToken(token)).rejects.toThrow(
        'Failed plugin token verification',
      );
    });
  });

  it('runs issueToken', async () => {
    jest.useFakeTimers({
      doNotFake: ['nextTick'],
      now: new Date(0),
    });

    const getKeyMock = jest.fn(async () => mockPrivateKey);
    const handler = DefaultPluginTokenHandler.create({
      discovery: mockServices.discovery(),
      keyDuration: { seconds: 10 },
      logger: mockServices.logger.mock(),
      ownPluginId: 'test',
      keySource: {
        getPrivateSigningKey: getKeyMock,
        listKeys: jest.fn(),
      },
    });

    const { token } = await handler.issueToken({
      pluginId: 'test',
      targetPluginId: 'other',
    });
    const payload = decodeJwt(token);
    expect(payload).toMatchObject({
      iat: 0,
      exp: 10,
      sub: 'test',
      aud: 'other',
    });

    expect(getKeyMock).toHaveBeenCalledTimes(1);
  });

  it('issues and verifies tokens signed with ML-DSA-65', async () => {
    const algorithm = 'ML-DSA-65';
    const pair = await generateKeyPair(algorithm, { extractable: true });
    const privateKey = await exportJWK(pair.privateKey);
    const publicKey = await exportJWK(pair.publicKey);
    const kid = uuid();
    privateKey.kid = publicKey.kid = kid;
    privateKey.alg = publicKey.alg = algorithm;

    const handler = DefaultPluginTokenHandler.create({
      discovery: mockServices.discovery.mock({
        getBaseUrl: async pluginId => `http://localhost:7007/api/${pluginId}`,
        getExternalBaseUrl: async pluginId =>
          `http://localhost:7007/api/${pluginId}`,
      }),
      keyDuration: { hours: 1 },
      logger: mockServices.logger.mock(),
      ownPluginId: 'test',
      algorithm,
      keySource: {
        getPrivateSigningKey: async () => privateKey,
        listKeys: jest.fn(),
      },
    });

    server.use(
      http.get(
        'http://localhost:7007/api/source/.backstage/auth/v1/jwks.json',
        () => HttpResponse.json({ keys: [publicKey] }),
      ),
    );

    const { token } = await handler.issueToken({
      pluginId: 'source',
      targetPluginId: 'test',
    });

    expect(decodeProtectedHeader(token).alg).toBe(algorithm);
    await expect(handler.verifyToken(token)).resolves.toEqual({
      subject: 'plugin:source',
    });
  });

  it('prefers the signing key alg over the handler default algorithm', async () => {
    // Simulates a static key store where each key carries its own algorithm,
    // while the handler still defaults to ES256 (or a mismatched global option).
    const algorithm = 'ML-DSA-65';
    const pair = await generateKeyPair(algorithm, { extractable: true });
    const privateKey = await exportJWK(pair.privateKey);
    const publicKey = await exportJWK(pair.publicKey);
    const kid = uuid();
    privateKey.kid = publicKey.kid = kid;
    privateKey.alg = publicKey.alg = algorithm;

    const handler = DefaultPluginTokenHandler.create({
      discovery: mockServices.discovery.mock({
        getBaseUrl: async pluginId => `http://localhost:7007/api/${pluginId}`,
        getExternalBaseUrl: async pluginId =>
          `http://localhost:7007/api/${pluginId}`,
      }),
      keyDuration: { hours: 1 },
      logger: mockServices.logger.mock(),
      ownPluginId: 'test',
      // Intentionally leave algorithm at the ES256 default
      keySource: {
        getPrivateSigningKey: async () => privateKey,
        listKeys: jest.fn(),
      },
    });

    server.use(
      http.get(
        'http://localhost:7007/api/source/.backstage/auth/v1/jwks.json',
        () => HttpResponse.json({ keys: [publicKey] }),
      ),
    );

    const { token } = await handler.issueToken({
      pluginId: 'source',
      targetPluginId: 'test',
    });

    expect(decodeProtectedHeader(token).alg).toBe(algorithm);
    await expect(handler.verifyToken(token)).resolves.toEqual({
      subject: 'plugin:source',
    });
  });

  it('includes the issuer in issued tokens', async () => {
    const handler = DefaultPluginTokenHandler.create({
      discovery: mockServices.discovery.mock({
        getExternalBaseUrl: async pluginId =>
          `https://backstage.example.com/api/${pluginId}`,
      }),
      keyDuration: { seconds: 10 },
      logger: mockServices.logger.mock(),
      ownPluginId: 'test',
      keySource: {
        getPrivateSigningKey: async () => mockPrivateKey,
        listKeys: jest.fn(),
      },
    });

    const { token } = await handler.issueToken({
      pluginId: 'test',
      targetPluginId: 'other',
    });
    expect(decodeJwt(token)).toMatchObject({
      iss: 'https://backstage.example.com/api/test',
      sub: 'test',
      aud: 'other',
    });
  });

  it('includes additional claims in issued tokens', async () => {
    const handler = createHandler();

    const { token } = await handler.issueToken({
      pluginId: 'test',
      targetPluginId: 'other',
      additionalClaims: { department: 'engineering', teams: ['a', 'b'] },
    });
    expect(decodeJwt(token)).toMatchObject({
      department: 'engineering',
      teams: ['a', 'b'],
      sub: 'test',
      aud: 'other',
    });

    await expect(
      handler.issueToken({
        pluginId: 'test',
        targetPluginId: 'other',
        additionalClaims: { sub: 'other-plugin' },
      }),
    ).rejects.toThrow(
      "Failed to issue plugin token, the 'sub' claim can't be overridden",
    );

    // The obo claim is reserved even when not issuing on behalf of a user
    await expect(
      handler.issueToken({
        pluginId: 'test',
        targetPluginId: 'other',
        additionalClaims: { obo: 'other-token' },
      }),
    ).rejects.toThrow(
      "Failed to issue plugin token, the 'obo' claim can't be overridden",
    );
  });
});
