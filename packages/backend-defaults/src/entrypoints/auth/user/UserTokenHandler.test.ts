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

import { JsonObject } from '@backstage/types';
import { UserTokenHandler } from './UserTokenHandler';
import {
  mockServices,
  registerMswTestHooks,
} from '@backstage/backend-test-utils';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { AuthenticationError } from '@backstage/errors';
import {
  SignJWT,
  GeneralSign,
  importJWK,
  base64url,
  decodeJwt,
  exportJWK,
  generateKeyPair,
} from 'jose';
import { randomUUID as uuid } from 'node:crypto';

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

const server = setupServer();

function encodeData(data: JsonObject) {
  return base64url.encode(JSON.stringify(data));
}

async function createToken(options: {
  header: JsonObject;
  payload: JsonObject;
  signature?: string;
}) {
  if (options.signature) {
    const header = encodeData(options.header);
    const payload = encodeData(options.payload);

    return `${header}.${payload}.${options.signature}`;
  }

  return await new SignJWT(options.payload)
    .setProtectedHeader({ ...options.header, alg: 'ES256' })
    .sign(await importJWK(mockPrivateKey));
}

describe('UserTokenHandler', () => {
  let userTokenHandler: UserTokenHandler;

  const logger = mockServices.logger.mock();

  registerMswTestHooks(server);

  afterEach(() => {
    jest.restoreAllMocks();
  });

  beforeEach(() => {
    jest.useRealTimers();
    jest.resetAllMocks();

    userTokenHandler = UserTokenHandler.create({
      discovery: mockServices.discovery(),
      logger,
    });

    server.use(
      http.get('http://localhost:0/api/auth/.well-known/jwks.json', () =>
        HttpResponse.json({
          keys: [mockPublicKey],
        }),
      ),
    );
  });

  describe('verifyToken', () => {
    it('should return undefined if token format or type is unknown', async () => {
      await expect(
        userTokenHandler.verifyToken('invalid-token'),
      ).resolves.toBeUndefined();

      await expect(
        userTokenHandler.verifyToken('a.b.c'),
      ).resolves.toBeUndefined();

      await expect(
        userTokenHandler.verifyToken(
          await createToken({
            header: { typ: 'unknown' },
            payload: { sub: 'mock' },
            signature: 'sig',
          }),
        ),
      ).resolves.toBeUndefined();
    });

    it('should fail to verify tokens with invalid signatures', async () => {
      await expect(
        userTokenHandler.verifyToken(
          await createToken({
            header: {
              typ: 'vnd.backstage.user',
              alg: 'ES256',
              kid: mockPublicKey.kid,
            },
            payload: { sub: 'mock' },
            signature: 'sig',
          }),
        ),
      ).rejects.toThrow('Failed user token verification');

      await expect(
        userTokenHandler.verifyToken(
          await createToken({
            header: { alg: 'ES256', kid: mockPublicKey.kid },
            payload: { aud: 'backstage', sub: 'mock' },
            signature: 'sig',
          }),
        ),
      ).rejects.toThrow('Failed user token verification');

      expect(logger.warn).toHaveBeenCalledWith(
        'Failed to verify incoming user token',
        { code: 'ERR_JWS_SIGNATURE_VERIFICATION_FAILED' },
      );
    });

    it.each([
      { metadata: { code: 'ERR_JWT_EXPIRED' }, exp: 1712075314 },
      {
        metadata: {
          code: 'ERR_JWT_CLAIM_VALIDATION_FAILED',
          claim: 'exp',
          reason: 'invalid',
        },
        exp: 'dummy-invalid-expiration',
      },
    ])(
      'should log $metadata.code without exposing token contents',
      async ({ metadata, exp }) => {
        jest.useFakeTimers({
          doNotFake: ['nextTick'],
          now: 1712075314 * 1000 + 600_000,
        });

        const token = await createToken({
          header: {
            typ: 'vnd.backstage.user',
            alg: 'ES256',
            kid: mockPublicKey.kid,
          },
          payload: {
            sub: 'user:default/dummy-sensitive-user',
            STUID: 'dummy-sensitive-analytics-id',
            customClaim: 'dummy-sensitive-custom-claim',
            iat: 1712071714,
            exp,
          },
        });

        await expect(userTokenHandler.verifyToken(token)).rejects.toMatchObject(
          {
            name: 'AuthenticationError',
            message: 'Failed user token verification',
          },
        );
        expect(logger.warn.mock.calls).toStrictEqual([
          ['Failed to verify incoming user token', metadata],
        ]);
      },
    );

    it('should log when no verification key matches the token', async () => {
      const iat = Math.floor(Date.now() / 1000);
      const token = await createToken({
        header: { typ: 'vnd.backstage.user', kid: 'dummy-unpublished-key' },
        payload: { sub: 'user:default/dummy-user', iat, exp: iat + 3600 },
      });

      await expect(userTokenHandler.verifyToken(token)).rejects.toThrow(
        'Failed user token verification',
      );
      expect(logger.warn.mock.calls).toStrictEqual([
        [
          'Failed to verify incoming user token',
          { code: 'ERR_JWKS_NO_MATCHING_KEY' },
        ],
      ]);
    });

    it.each([
      {
        failure: 'times out',
        fetchError: new DOMException('Dummy timeout', 'TimeoutError'),
        metadata: { code: 'ERR_JWKS_TIMEOUT' },
      },
      {
        failure: 'is aborted',
        fetchError: new DOMException('Dummy abort', 'AbortError'),
        metadata: { name: 'AbortError' },
      },
      {
        failure: 'fails to fetch',
        fetchError: new TypeError('Dummy fetch failure'),
        metadata: { name: 'TypeError' },
      },
      {
        failure: 'fails with a custom error',
        fetchError: Object.assign(new Error('Dummy custom failure'), {
          name: 'CustomKeyLookupError',
          code: 'dummy-custom-error-code',
        }),
        metadata: { name: 'CustomKeyLookupError' },
      },
      {
        failure: 'fails without an error name',
        fetchError: { message: 'Dummy unnamed failure' },
        metadata: { name: 'Error' },
      },
    ])(
      'should log safe diagnostics when the verification key lookup $failure',
      async ({ fetchError, metadata }) => {
        const iat = Math.floor(Date.now() / 1000);
        const token = await createToken({
          header: { typ: 'vnd.backstage.user', kid: mockPublicKey.kid },
          payload: { sub: 'user:default/dummy-user', iat, exp: iat + 3600 },
        });
        jest.spyOn(globalThis, 'fetch').mockRejectedValueOnce(fetchError);

        await expect(userTokenHandler.verifyToken(token)).rejects.toThrow(
          'Failed user token verification',
        );
        expect(logger.warn.mock.calls).toStrictEqual([
          ['Failed to verify incoming user token', metadata],
        ]);
      },
    );

    it('should fail to verify tokens that have a bad alg', async () => {
      const expectedIssuedAt = 1712071714;
      const expectedExpiresAt = 1712075314;

      jest.useFakeTimers({
        doNotFake: ['nextTick'],
        now: expectedIssuedAt * 1000 + 600_000,
      });

      const header = encodeData({
        typ: 'vnd.backstage.user',
        alg: 'none',
      });
      const payload = encodeData({
        iss: 'http://localhost:7007/api/auth',
        sub: 'user:development/guest',
        ent: ['user:development/guest', 'group:default/team-a'],
        aud: 'backstage',
        iat: expectedIssuedAt,
        exp: expectedExpiresAt,
        uip: 'proof',
      });
      const token = `${header}.${payload}.`;

      expect(logger.warn).not.toHaveBeenCalled();
      await expect(userTokenHandler.verifyToken(token)).rejects.toThrow(
        'Failed user token verification',
      );
      expect(logger.warn).toHaveBeenCalledWith(
        'Failed to verify incoming user token',
        { code: 'ERR_JOSE_NOT_SUPPORTED' },
      );
    });

    it('should verify a valid legacy backstage token', async () => {
      const expectedIssuedAt = 1712071714;
      const expectedExpiresAt = 1712075314;

      jest.useFakeTimers({
        doNotFake: ['nextTick'],
        now: expectedIssuedAt * 1000 + 600_000,
      });

      const parts = {
        header: {
          alg: 'ES256',
          kid: mockPublicKey.kid,
        },
        payload: {
          iss: 'http://localhost:7007/api/auth',
          sub: 'user:development/guest',
          ent: ['user:development/guest', 'group:default/team-a'],
          aud: 'backstage',
          iat: expectedIssuedAt,
          exp: expectedExpiresAt,
        },
      };

      const token = await createToken(parts);
      await expect(userTokenHandler.verifyToken(token)).resolves.toEqual({
        userEntityRef: parts.payload.sub,
      });
    });

    it('should verify a valid user token signed with ML-DSA-65', async () => {
      const algorithm = 'ML-DSA-65';
      const pair = await generateKeyPair(algorithm);
      const publicKey = await exportJWK(pair.publicKey);
      const kid = uuid();
      publicKey.kid = kid;
      publicKey.alg = algorithm;

      server.use(
        http.get('http://localhost:0/api/auth/.well-known/jwks.json', () =>
          HttpResponse.json({ keys: [publicKey] }),
        ),
      );

      const sub = 'user:development/guest';
      const iat = Math.floor(Date.now() / 1000);
      const token = await new SignJWT({
        sub,
        aud: 'backstage',
        iat,
        exp: iat + 3600,
      })
        .setProtectedHeader({
          typ: 'vnd.backstage.user',
          alg: algorithm,
          kid,
        })
        .sign(pair.privateKey);

      await expect(userTokenHandler.verifyToken(token)).resolves.toEqual({
        userEntityRef: sub,
      });
    });

    it('should fail to verify when the sub claim is missing', async () => {
      const expectedIssuedAt = 1712071714;
      const expectedExpiresAt = 1712075314;

      jest.useFakeTimers({
        doNotFake: ['nextTick'],
        now: expectedIssuedAt * 1000 + 600_000,
      });

      const parts = {
        header: {
          alg: 'ES256',
          kid: mockPublicKey.kid,
        },
        payload: {
          iss: 'http://localhost:7007/api/auth',
          ent: ['user:development/guest', 'group:default/team-a'],
          aud: 'backstage',
          iat: expectedIssuedAt,
          exp: expectedExpiresAt,
        },
      };

      const token = await createToken(parts);
      await expect(userTokenHandler.verifyToken(token)).rejects.toThrow(
        'No user sub found in token',
      );
    });

    it('should verify a valid user token', async () => {
      const expectedIssuedAt = 1712071714;
      const expectedExpiresAt = 1712075314;

      jest.useFakeTimers({
        doNotFake: ['nextTick'],
        now: expectedIssuedAt * 1000 + 600_000,
      });

      const parts = {
        header: {
          typ: 'vnd.backstage.user',
          alg: 'ES256',
          kid: mockPublicKey.kid,
        },
        payload: {
          iss: 'http://localhost:7007/api/auth',
          sub: 'user:development/guest',
          ent: ['user:development/guest', 'group:default/team-a'],
          aud: 'backstage',
          iat: expectedIssuedAt,
          exp: expectedExpiresAt,
          uip: 'proof',
        },
      };

      const token = await createToken(parts);

      await expect(userTokenHandler.verifyToken(token)).resolves.toEqual({
        userEntityRef: parts.payload.sub,
      });
    });

    it('should verify a valid limited user token', async () => {
      const expectedIssuedAt = 1712071714;
      const expectedExpiresAt = 1712075314;

      jest.useFakeTimers({
        doNotFake: ['nextTick'],
        now: expectedIssuedAt * 1000 + 600_000,
      });

      const parts = {
        header: {
          typ: 'vnd.backstage.limited-user',
          alg: 'ES256',
          kid: mockPublicKey.kid,
        },
        payload: {
          sub: 'user:development/guest',
          ent: ['user:development/guest', 'group:default/team-a'],
          iat: expectedIssuedAt,
          exp: expectedExpiresAt,
        },
      };

      const token = await createToken(parts);

      await expect(userTokenHandler.verifyToken(token)).resolves.toEqual({
        userEntityRef: parts.payload.sub,
      });
    });

    it('should validate the issuer when strict issuer validation is enabled', async () => {
      const issuedAt = 1712071714;
      jest.useFakeTimers({
        doNotFake: ['nextTick'],
        now: issuedAt * 1000 + 600_000,
      });

      let jwksRequests = 0;
      server.use(
        http.get('http://localhost:0/api/auth/.well-known/jwks.json', () => {
          jwksRequests += 1;
          return HttpResponse.json({ keys: [mockPublicKey] });
        }),
      );

      const strictHandler = UserTokenHandler.create({
        discovery: mockServices.discovery(),
        logger,
        strictIssuerValidation: true,
      });
      const payload = {
        sub: 'user:development/guest',
        iat: issuedAt,
        exp: issuedAt + 3600,
      };
      const userHeader = {
        typ: 'vnd.backstage.user',
        alg: 'ES256',
        kid: mockPublicKey.kid,
      };
      const limitedHeader = {
        ...userHeader,
        typ: 'vnd.backstage.limited-user',
      };
      const issuer = 'http://localhost:0/api/auth';

      for (const header of [
        userHeader,
        limitedHeader,
        { alg: 'ES256', kid: mockPublicKey.kid },
      ]) {
        await expect(
          strictHandler.verifyToken(
            await createToken({
              header,
              payload: { ...payload, iss: issuer, aud: 'backstage' },
            }),
          ),
        ).resolves.toEqual({ userEntityRef: payload.sub });
      }
      expect(jwksRequests).toBe(1);

      for (const [header, iss] of [
        [userHeader, 'http://localhost:0/api/other'],
        [userHeader, `${issuer}/`],
        [userHeader, undefined],
        [limitedHeader, undefined],
        [{ alg: 'ES256', kid: mockPublicKey.kid }, undefined],
        [limitedHeader, 'https://evil.example.com/api/auth'],
      ] as const) {
        await expect(
          strictHandler.verifyToken(
            await createToken({
              header,
              payload: { ...payload, iss, aud: 'backstage' },
            }),
          ),
        ).rejects.toThrow('Failed user token verification');
      }

      // The default handler does not validate the issuer
      await expect(
        userTokenHandler.verifyToken(
          await createToken({ header: limitedHeader, payload }),
        ),
      ).resolves.toEqual({ userEntityRef: payload.sub });
      expect(jwksRequests).toBe(2);
    });
  });

  describe('createLimitedUserToken', () => {
    it('should return the original token if it a legacy backstage token', async () => {
      const backstageToken = await createToken({
        // Without header.typ param
        header: { alg: 'ES256' },
        payload: {},
      });
      const result = userTokenHandler.createLimitedUserToken(backstageToken);
      expect(result).toEqual({
        token: backstageToken,
        expiresAt: expect.any(Date),
      });
    });

    it('should return the original token if it is already a limited user token', async () => {
      const backstageToken = await createToken({
        header: { typ: 'vnd.backstage.user', alg: 'ES256' },
        payload: { sub: 'mock', iat: 1, exp: 2, uip: 'proof' },
        signature: 'some-signature',
      });
      const result = userTokenHandler.createLimitedUserToken(backstageToken);
      expect(result).toEqual({
        token: await createToken({
          header: { typ: 'vnd.backstage.limited-user', alg: 'ES256' },
          payload: { sub: 'mock', iat: 1, exp: 2 },
          signature: 'proof',
        }),
        expiresAt: expect.any(Date),
      });
    });

    it('should throw an AuthenticationError if the token type is invalid', async () => {
      const backstageToken = await createToken({
        header: { typ: 'invalid' },
        payload: {},
      });

      expect(() => {
        userTokenHandler.createLimitedUserToken(backstageToken);
      }).toThrow(
        new AuthenticationError(
          'Failed to create limited user token, invalid token type',
        ),
      );
    });

    it('should throw if payload.uip is missing', async () => {
      const backstageToken = await createToken({
        header: { typ: 'vnd.backstage.user', alg: 'ES256' },
        payload: {
          aud: 'backstage',
          sub: 'mock',
          ent: ['mock'],
          iat: 1,
          exp: 2,
        },
      });

      expect(() =>
        userTokenHandler.createLimitedUserToken(backstageToken),
      ).toThrow(
        new AuthenticationError(
          'Failed to create limited user token, missing user identity proof',
        ),
      );
    });

    it('should create a limited user token from a user token', async () => {
      const backstageToken = await createToken({
        header: { typ: 'vnd.backstage.user', alg: 'ES256' },
        payload: {
          aud: 'backstage',
          sub: 'mock',
          ent: ['mock'],
          iat: 1,
          exp: 2,
          uip: 'proof',
        },
        signature: 'sig',
      });

      const result = userTokenHandler.createLimitedUserToken(backstageToken);
      expect(result).toEqual({
        token: await createToken({
          header: { typ: 'vnd.backstage.limited-user', alg: 'ES256' },
          payload: {
            sub: 'mock',
            iat: 1,
            exp: 2,
          },
          signature: 'proof',
        }),
        expiresAt: expect.any(Date),
      });
    });

    it('should create limited token that can be verified', async () => {
      jest.useFakeTimers({
        doNotFake: ['nextTick'],
        now: 1712071714 * 1000 + 600_000,
      });
      const parts = {
        header: {
          typ: 'vnd.backstage.user',
          alg: 'ES256',
          kid: mockPublicKey.kid,
        },
        payload: {
          iss: 'http://localhost:7007/api/auth',
          sub: 'user:development/guest',
          ent: ['user:development/guest', 'group:default/team-a'],
          aud: 'backstage',
          iat: 1712071714,
          exp: 1712075314,
          uip: '01AQB_IjGMtVsh2Zh3dH55xN_oiIYaCQw82cx6y3PP1yiN38xc31ZLKe4aSCBRSO-tr1sdU3OoD-LIa_-5_QUA',
        },
        signature: 'sig',
      };

      const {
        signatures: [{ signature: uip }],
      } = await new GeneralSign(
        new TextEncoder().encode(
          JSON.stringify({
            sub: parts.payload.sub,
            iat: parts.payload.iat,
            exp: parts.payload.exp,
          }),
        ),
      )
        .addSignature(await importJWK(mockPrivateKey))
        .setProtectedHeader({
          ...parts.header,
          typ: 'vnd.backstage.limited-user',
        })
        .done()
        .sign();

      parts.payload.uip = uip;
      const token = await createToken(parts);

      const result = userTokenHandler.createLimitedUserToken(token);
      await expect(userTokenHandler.verifyToken(result.token)).resolves.toEqual(
        {
          userEntityRef: 'user:development/guest',
        },
      );
    });

    it('should create limited tokens from the listed user identity proof claims', async () => {
      jest.useFakeTimers({
        doNotFake: ['nextTick'],
        now: 1712071714 * 1000 + 600_000,
      });
      const header = {
        typ: 'vnd.backstage.user',
        alg: 'ES256',
        kid: mockPublicKey.kid,
      };
      const claims = {
        sub: 'user:development/guest',
        iat: 1712071714,
        exp: 1712075314,
        iss: 'http://localhost:7007/api/auth',
        extra: 'claim',
      };

      async function createUserToken(uipc: string[]) {
        const {
          signatures: [{ signature: uip }],
        } = await new GeneralSign(
          new TextEncoder().encode(
            JSON.stringify(
              Object.fromEntries(
                uipc.map(claim => [
                  claim,
                  claims[claim as keyof typeof claims],
                ]),
              ),
            ),
          ),
        )
          .addSignature(await importJWK(mockPrivateKey))
          .setProtectedHeader({ ...header, typ: 'vnd.backstage.limited-user' })
          .done()
          .sign();
        return createToken({
          header,
          payload: { ...claims, aud: 'backstage', ent: [], uip, uipc },
          signature: 'sig',
        });
      }

      for (const uipc of [
        ['sub', 'iat', 'exp'],
        ['sub', 'iat', 'exp', 'iss'],
        ['iss', 'extra', 'sub', 'iat', 'exp'],
      ]) {
        const { token } = userTokenHandler.createLimitedUserToken(
          await createUserToken(uipc),
        );
        expect(Object.keys(decodeJwt(token))).toEqual(uipc);
        await expect(userTokenHandler.verifyToken(token)).resolves.toEqual({
          userEntityRef: 'user:development/guest',
        });
      }
    });

    it('should reject invalid user identity proof claims', async () => {
      const createUserToken = (payload: JsonObject) =>
        createToken({
          header: { typ: 'vnd.backstage.user', alg: 'ES256' },
          payload: {
            sub: 'mock',
            iat: 1,
            exp: 2,
            uip: 'proof',
            ...payload,
          },
          signature: 'sig',
        });

      const invalid = await createUserToken({ uipc: 'sub' });
      expect(() => userTokenHandler.createLimitedUserToken(invalid)).toThrow(
        new AuthenticationError(
          'Failed to create limited user token, invalid user identity proof claims',
        ),
      );
      const missingRequired = await createUserToken({ uipc: ['sub', 'iat'] });
      expect(() =>
        userTokenHandler.createLimitedUserToken(missingRequired),
      ).toThrow(
        new AuthenticationError(
          "Failed to create limited user token, user identity proof is missing required claim 'exp'",
        ),
      );
      const missingFromToken = await createUserToken({
        uipc: ['sub', 'iat', 'exp', 'iss'],
      });
      expect(() =>
        userTokenHandler.createLimitedUserToken(missingFromToken),
      ).toThrow(
        new AuthenticationError(
          "Failed to create limited user token, user identity proof claim 'iss' is missing from the token",
        ),
      );
    });
  });
});
