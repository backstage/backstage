/*
 * Copyright 2020 The Backstage Authors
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

import { stringifyEntityRef } from '@backstage/catalog-model';
import {
  base64url,
  createLocalJWKSet,
  decodeJwt,
  decodeProtectedHeader,
  jwtVerify,
} from 'jose';
import { MemoryKeyStore } from './MemoryKeyStore';
import { TokenFactory } from './TokenFactory';
import { tokenTypes } from '@backstage/plugin-auth-node';
import { mockServices } from '@backstage/backend-test-utils';
import { JsonValue } from '@backstage/types';

const logger = mockServices.logger.mock();
const discovery = mockServices.discovery.mock({
  getExternalBaseUrl: async () => 'my-issuer',
});

function jwtKid(jwt: string): string {
  const header = decodeProtectedHeader(jwt);
  if (!header.kid) {
    throw new Error('JWT Header did not contain a key ID (kid)');
  }
  return header.kid;
}

const entityRef = stringifyEntityRef({
  kind: 'User',
  namespace: 'default',
  name: 'JackFrost',
});

describe('TokenFactory', () => {
  it('should issue valid tokens signed by a listed key', async () => {
    const keyDurationSeconds = 5;
    const factory = new TokenFactory({
      discovery,
      keyStore: new MemoryKeyStore(),
      keyDurationSeconds,
      logger,
    });

    await expect(factory.listPublicKeys()).resolves.toEqual({ keys: [] });
    const { token, identity } = await factory.issueToken({
      claims: {
        sub: entityRef,
        ent: [entityRef],
        'x-fancy-claim': 'my special claim',
        client_id: 'test-client',
        aud: 'this value will be overridden',
      },
    });
    expect(identity).toEqual({
      type: 'user',
      userEntityRef: entityRef,
      ownershipEntityRefs: [entityRef],
    });

    const { keys } = await factory.listPublicKeys();
    const keyStore = createLocalJWKSet({ keys: keys });

    const verifyResult = await jwtVerify(token, keyStore);
    expect(verifyResult.protectedHeader.typ).toBe(tokenTypes.user.typParam);
    expect(verifyResult.payload).toEqual({
      iss: 'my-issuer',
      aud: tokenTypes.user.audClaim,
      sub: entityRef,
      ent: [entityRef],
      'x-fancy-claim': 'my special claim',
      client_id: 'test-client',
      iat: expect.any(Number),
      exp: expect.any(Number),
      uip: expect.any(String),
      uipc: ['sub', 'iat', 'exp'],
    });
    expect(verifyResult.payload.exp).toBe(
      verifyResult.payload.iat! + keyDurationSeconds,
    );

    // Emulate the reconstruction of a limited user token
    const limitedUserToken = [
      base64url.encode(
        JSON.stringify({
          typ: tokenTypes.limitedUser.typParam,
          alg: verifyResult.protectedHeader.alg,
          kid: verifyResult.protectedHeader.kid!,
        }),
      ),
      base64url.encode(
        JSON.stringify({
          sub: verifyResult.payload.sub,
          iat: verifyResult.payload.iat,
          exp: verifyResult.payload.exp,
        }),
      ),
      verifyResult.payload.uip,
    ].join('.');

    const verifyProofResult = await jwtVerify(limitedUserToken, keyStore);
    expect(verifyProofResult.protectedHeader.typ).toBe(
      tokenTypes.limitedUser.typParam,
    );
    expect(verifyProofResult.payload).toEqual({
      sub: entityRef,
      iat: expect.any(Number),
      exp: expect.any(Number),
    });
    expect(verifyProofResult.payload.exp).toBe(
      verifyProofResult.payload.iat! + keyDurationSeconds,
    );
  });

  it('should include the issuer in the user identity proof when enabled', async () => {
    const factory = new TokenFactory({
      discovery,
      keyStore: new MemoryKeyStore(),
      keyDurationSeconds: 5,
      logger,
      includeIssuerInProof: true,
    });

    const { token } = await factory.issueToken({
      claims: { sub: entityRef, ent: [entityRef] },
    });
    const keyStore = createLocalJWKSet(await factory.listPublicKeys());
    const { payload, protectedHeader } = await jwtVerify(token, keyStore);
    expect(payload.uipc).toEqual(['sub', 'iat', 'exp', 'iss']);

    // Emulate the reconstruction of a limited user token
    const limitedUserToken = [
      base64url.encode(
        JSON.stringify({
          typ: tokenTypes.limitedUser.typParam,
          alg: protectedHeader.alg,
          kid: protectedHeader.kid!,
        }),
      ),
      base64url.encode(
        JSON.stringify(
          Object.fromEntries(
            (payload.uipc as string[]).map(claim => [claim, payload[claim]]),
          ),
        ),
      ),
      payload.uip,
    ].join('.');

    const verifyProofResult = await jwtVerify(limitedUserToken, keyStore);
    expect(verifyProofResult.payload).toEqual({
      sub: entityRef,
      iat: expect.any(Number),
      exp: expect.any(Number),
      iss: 'my-issuer',
    });
  });

  it('should include the OAuth client in the user identity proof when enabled', async () => {
    const factory = new TokenFactory({
      discovery,
      keyStore: new MemoryKeyStore(),
      keyDurationSeconds: 5,
      logger,
      includeIssuerInProof: true,
      includeClientIdInProof: true,
    });

    const { token } = await factory.issueToken({
      claims: { sub: entityRef, ent: [entityRef], client_id: 'my-client' },
    });
    const keyStore = createLocalJWKSet(await factory.listPublicKeys());
    const { payload, protectedHeader } = await jwtVerify(token, keyStore);
    expect(payload.uipc).toEqual(['sub', 'iat', 'exp', 'iss', 'client_id']);

    // Emulate the reconstruction of a limited user token
    const verifyLimited = (claims: object) =>
      jwtVerify(
        [
          base64url.encode(
            JSON.stringify({
              typ: tokenTypes.limitedUser.typParam,
              alg: protectedHeader.alg,
              kid: protectedHeader.kid!,
            }),
          ),
          base64url.encode(JSON.stringify(claims)),
          payload.uip,
        ].join('.'),
        keyStore,
      );

    const { sub, iat, exp, iss } = payload;
    await expect(
      verifyLimited({ sub, iat, exp, iss, client_id: 'my-client' }),
    ).resolves.toMatchObject({ payload: { sub, client_id: 'my-client' } });
    // The client can be neither replaced nor left out
    await expect(
      verifyLimited({ sub, iat, exp, iss, client_id: 'other-client' }),
    ).rejects.toThrow('signature verification failed');
    await expect(verifyLimited({ sub, iat, exp, iss })).rejects.toThrow(
      'signature verification failed',
    );

    // Tokens that weren't issued to a client are not affected
    const { token: interactiveToken } = await factory.issueToken({
      claims: { sub: entityRef, ent: [entityRef] },
    });
    expect(decodeJwt(interactiveToken).uipc).toEqual([
      'sub',
      'iat',
      'exp',
      'iss',
    ]);
  });

  it('should look up the issuer for each issued token', async () => {
    let issuer = 'first-issuer';
    const factory = new TokenFactory({
      discovery: mockServices.discovery.mock({
        getExternalBaseUrl: async () => issuer,
      }),
      keyStore: new MemoryKeyStore(),
      keyDurationSeconds: 5,
      logger,
    });

    const first = await factory.issueToken({
      claims: { sub: entityRef, ent: [entityRef] },
    });
    issuer = 'second-issuer';
    const second = await factory.issueToken({
      claims: { sub: entityRef, ent: [entityRef] },
    });
    const idToken = await factory.issueIdToken({
      clientId: 'my-client',
      userEntityRef: entityRef,
    });

    expect(decodeJwt(first.token).iss).toBe('first-issuer');
    expect(decodeJwt(second.token).iss).toBe('second-issuer');
    await expect(
      jwtVerify(idToken, createLocalJWKSet(await factory.listPublicKeys()), {
        issuer: 'second-issuer',
      }),
    ).resolves.toBeDefined();
  });

  it('should include claims from user token claims providers in the token and user identity proof', async () => {
    const getAdditionalClaims = jest.fn(
      async (): Promise<{ claims: Record<string, JsonValue> }> => ({
        claims: { department: 'engineering' },
      }),
    );
    const factory = new TokenFactory({
      discovery,
      keyStore: new MemoryKeyStore(),
      keyDurationSeconds: 5,
      logger,
      includeIssuerInProof: true,
      claimsProviders: [
        { getAdditionalClaims },
        { getAdditionalClaims: async () => ({ claims: { team: 'auth' } }) },
        { getAdditionalClaims: async () => undefined },
      ],
    });

    const { token } = await factory.issueToken({
      claims: { sub: entityRef, ent: [entityRef], custom: 'value' },
    });
    const keyStore = createLocalJWKSet(await factory.listPublicKeys());
    const { payload, protectedHeader } = await jwtVerify(token, keyStore);

    expect(payload).toMatchObject({
      department: 'engineering',
      team: 'auth',
      custom: 'value',
      sub: entityRef,
      uipc: ['sub', 'iat', 'exp', 'iss', 'department', 'team'],
    });
    expect(getAdditionalClaims).toHaveBeenCalledWith({
      identity: {
        type: 'user',
        userEntityRef: entityRef,
        ownershipEntityRefs: [entityRef],
      },
    });

    // Emulate the reconstruction of a limited user token
    const limitedUserToken = [
      base64url.encode(
        JSON.stringify({
          typ: tokenTypes.limitedUser.typParam,
          alg: protectedHeader.alg,
          kid: protectedHeader.kid!,
        }),
      ),
      base64url.encode(
        JSON.stringify(
          Object.fromEntries(
            (payload.uipc as string[]).map(claim => [claim, payload[claim]]),
          ),
        ),
      ),
      payload.uip,
    ].join('.');
    await expect(
      jwtVerify(limitedUserToken, keyStore).then(r => r.payload),
    ).resolves.toEqual({
      sub: entityRef,
      iat: expect.any(Number),
      exp: expect.any(Number),
      iss: 'my-issuer',
      department: 'engineering',
      team: 'auth',
    });

    await expect(
      factory.issueToken({
        claims: { sub: entityRef, ent: [entityRef], department: 'other' },
      }),
    ).rejects.toThrow(
      "Failed to issue user token, the 'department' claim can't be overridden",
    );

    getAdditionalClaims.mockResolvedValueOnce({
      claims: { sub: 'user:default/other' },
    });
    await expect(
      factory.issueToken({ claims: { sub: entityRef, ent: [entityRef] } }),
    ).rejects.toThrow(
      "Failed to issue user token, the 'sub' claim can't be overridden",
    );

    getAdditionalClaims.mockResolvedValueOnce({ claims: { team: 'other' } });
    await expect(
      factory.issueToken({ claims: { sub: entityRef, ent: [entityRef] } }),
    ).rejects.toThrow(
      "Failed to issue user token, the 'team' claim was provided by multiple user token claims providers",
    );
  });

  it('should compute the issue time after calling user token claims providers', async () => {
    const fixedTime = Date.now();
    jest.spyOn(Date, 'now').mockImplementation(() => fixedTime);
    const factory = new TokenFactory({
      discovery,
      keyStore: new MemoryKeyStore(),
      keyDurationSeconds: 5,
      logger,
      claimsProviders: [
        {
          async getAdditionalClaims() {
            jest.spyOn(Date, 'now').mockImplementation(() => fixedTime + 3000);
            return { claims: { department: 'engineering' } };
          },
        },
      ],
    });

    const { token } = await factory.issueToken({
      claims: { sub: entityRef, ent: [entityRef] },
    });

    const iat = Math.floor((fixedTime + 3000) / 1000);
    expect(decodeJwt(token)).toMatchObject({ iat, exp: iat + 5 });
  });

  it('should generate new signing keys when the current one expires', async () => {
    const fixedTime = Date.now();
    jest.spyOn(Date, 'now').mockImplementation(() => fixedTime);

    const factory = new TokenFactory({
      discovery,
      keyStore: new MemoryKeyStore(),
      keyDurationSeconds: 5,
      logger,
    });

    const { token: token1 } = await factory.issueToken({
      claims: { sub: entityRef, ent: [entityRef] },
    });
    const { token: token2 } = await factory.issueToken({
      claims: { sub: entityRef, ent: [entityRef] },
    });
    expect(jwtKid(token1)).toBe(jwtKid(token2));

    await expect(factory.listPublicKeys()).resolves.toEqual({
      keys: [
        expect.objectContaining({
          kid: jwtKid(token1),
        }),
      ],
    });

    jest.spyOn(Date, 'now').mockImplementation(() => fixedTime + 60000);

    await expect(factory.listPublicKeys()).resolves.toEqual({
      keys: [],
    });

    const { token: token3 } = await factory.issueToken({
      claims: { sub: entityRef, ent: [entityRef] },
    });
    expect(jwtKid(token3)).not.toBe(jwtKid(token2));

    await expect(factory.listPublicKeys()).resolves.toEqual({
      keys: [
        expect.objectContaining({
          kid: jwtKid(token3),
        }),
      ],
    });
  });

  it('should throw an error with a non entityRef sub claim', async () => {
    const keyDurationSeconds = 5;
    const factory = new TokenFactory({
      discovery,
      keyStore: new MemoryKeyStore(),
      keyDurationSeconds,
      logger,
    });

    await expect(() => {
      return factory.issueToken({
        claims: { sub: 'UserId', ent: [entityRef] },
      });
    }).rejects.toThrow();
  });

  it('should throw error on empty algorithm string', async () => {
    const keyDurationSeconds = 5;
    const factory = new TokenFactory({
      discovery,
      keyStore: new MemoryKeyStore(),
      keyDurationSeconds,
      logger,
      algorithm: '',
    });

    await expect(() => {
      return factory.issueToken({
        claims: { sub: 'UserId', ent: [entityRef] },
      });
    }).rejects.toThrow();
  });

  it('should refuse to issue excessively large tokens', async () => {
    const factory = new TokenFactory({
      discovery,
      keyStore: new MemoryKeyStore(),
      keyDurationSeconds: 5,
      logger,
    });

    await expect(() => {
      return factory.issueToken({
        claims: { sub: 'user:ns/n', ent: Array(10000).fill('group:ns/n') },
      });
    }).rejects.toThrow(
      /^Failed to issue a new user token. The resulting token is excessively large, with either too many ownership claims or too large custom claims./,
    );
  });

  it('should defaults to ES256 when no algorithm string is supplied', async () => {
    const keyDurationSeconds = 5;
    const factory = new TokenFactory({
      discovery,
      keyStore: new MemoryKeyStore(),
      keyDurationSeconds,
      logger,
    });

    const { token } = await factory.issueToken({
      claims: { sub: entityRef, ent: [entityRef] },
    });

    const { keys } = await factory.listPublicKeys();
    const keyStore = createLocalJWKSet({ keys: keys });

    const verifyResult = await jwtVerify(token, keyStore);
    expect(verifyResult.protectedHeader.alg).toBe('ES256');
  });

  it('should issue valid tokens signed with ML-DSA-65', async () => {
    const factory = new TokenFactory({
      discovery,
      keyStore: new MemoryKeyStore(),
      keyDurationSeconds: 5,
      logger,
      algorithm: 'ML-DSA-65',
    });

    const { token } = await factory.issueToken({
      claims: { sub: entityRef, ent: [entityRef] },
    });

    const { keys } = await factory.listPublicKeys();
    const verifyResult = await jwtVerify(token, createLocalJWKSet({ keys }));
    expect(verifyResult.protectedHeader.alg).toBe('ML-DSA-65');
    expect(verifyResult.payload.sub).toBe(entityRef);
  });
});
