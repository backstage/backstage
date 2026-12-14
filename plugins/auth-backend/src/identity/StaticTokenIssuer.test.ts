/*
 * Copyright 2023 The Backstage Authors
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
import { StaticTokenIssuer } from './StaticTokenIssuer';
import { createLocalJWKSet, jwtVerify } from 'jose';
import { stringifyEntityRef } from '@backstage/catalog-model';
import { StaticKeyStore } from './StaticKeyStore';
import { mockServices } from '@backstage/backend-test-utils';

const logger = mockServices.logger.mock();
const discovery = mockServices.discovery.mock({
  getExternalBaseUrl: async () => 'my-issuer',
});
const entityRef = stringifyEntityRef({
  kind: 'User',
  namespace: 'default',
  name: 'name',
});

describe('StaticTokenIssuer', () => {
  const staticKeyStore = {
    listKeys: () => {
      return Promise.resolve({
        items: [
          {
            createdAt: new Date(),
            key: {
              kty: 'EC',
              x: 'vrJVK0vSV4LRwdUXA55pb3rruB92ZoUEY72HTvjIP9w',
              y: 'UmyzoVoTERJPOE9Kvdf5t797FquRMxyFsNc0R0IrCmc',
              crv: 'P-256',
              kid: '1',
              alg: 'ES256',
              use: 'sig',
            },
          },
          {
            createdAt: new Date(),
            key: {
              kty: 'EC',
              x: 'vrJVK0vSV4LRwdUXA55pb3rruB92ZoUEY72HTvjIP9w',
              y: 'UmyzoVoTERJPOE9Kvdf5t797FquRMxyFsNc0R0IrCmc',
              crv: 'P-256',
              kid: '2',
              alg: 'ES256',
              use: 'sig',
            },
          },
        ],
      });
    },
    getPrivateKey: (kid: string) => {
      expect(kid).toEqual('1');
      return {
        kty: 'EC',
        x: 'vrJVK0vSV4LRwdUXA55pb3rruB92ZoUEY72HTvjIP9w',
        y: 'UmyzoVoTERJPOE9Kvdf5t797FquRMxyFsNc0R0IrCmc',
        crv: 'P-256',
        d: 'R8Ja2ppMEgOm1KeYKpje00U1luybndt6yC263vcgeKo',
        kid: '1',
        alg: 'ES256',
      };
    },
  };

  it('should issue valid tokens signed by the first listed key', async () => {
    const keyDurationSeconds = 86400;
    const issuer = new StaticTokenIssuer(
      {
        logger,
        discovery,
        sessionExpirationSeconds: keyDurationSeconds,
      },
      staticKeyStore as unknown as StaticKeyStore,
    );
    const { token } = await issuer.issueToken({
      sub: entityRef,
      ent: [entityRef],
      tokenOnlyClaims: {
        'x-fancy-claim': 'my special claim',
        aud: 'this value will be overridden',
      },
    });

    const { keys } = await issuer.listPublicKeys();
    const keyStore = createLocalJWKSet({ keys: keys });
    const verifyResult = await jwtVerify(token, keyStore);
    expect(verifyResult.protectedHeader).toEqual({
      kid: '1',
      alg: 'ES256',
      typ: 'vnd.backstage.user',
    });
    expect(verifyResult.payload).toEqual({
      iss: 'my-issuer',
      aud: 'backstage',
      sub: entityRef,
      ent: [entityRef],
      'x-fancy-claim': 'my special claim',
      iat: expect.any(Number),
      exp: expect.any(Number),
      uip: expect.any(String),
      uipc: ['sub', 'iat', 'exp'],
    });
    expect(verifyResult.payload.exp).toBe(
      verifyResult.payload.iat! + keyDurationSeconds,
    );
  });

  it('signs the client ID token with the active static key', async () => {
    const issuer = new StaticTokenIssuer(
      { logger, discovery, sessionExpirationSeconds: 3600 },
      staticKeyStore as unknown as StaticKeyStore,
    );
    const token = await issuer.issueIdToken({
      clientId: 'my-client',
      userEntityRef: entityRef,
    });
    const keys = createLocalJWKSet(await issuer.listPublicKeys());
    const { payload, protectedHeader } = await jwtVerify(token, keys, {
      issuer: 'my-issuer',
      audience: 'my-client',
      algorithms: ['ES256'],
    });
    expect(protectedHeader.kid).toBe('1');
    expect(payload).toEqual({
      sub: entityRef,
      aud: 'my-client',
      iss: 'my-issuer',
      exp: expect.any(Number),
      iat: expect.any(Number),
    });
  });

  it('should issue valid tokens with omitted claims', async () => {
    const keyDurationSeconds = 86400;
    const issuer = new StaticTokenIssuer(
      {
        logger,
        discovery,
        sessionExpirationSeconds: keyDurationSeconds,
        omitClaimsFromToken: ['ent'],
      },
      staticKeyStore as unknown as StaticKeyStore,
    );
    const { token } = await issuer.issueToken({
      sub: entityRef,
      ent: [entityRef],
      tokenOnlyClaims: {
        'x-fancy-claim': 'my special claim',
        aud: 'this value will be overridden',
      },
    });

    const { keys } = await issuer.listPublicKeys();
    const keyStore = createLocalJWKSet({ keys: keys });
    const verifyResult = await jwtVerify(token, keyStore);
    expect(verifyResult.protectedHeader).toEqual({
      kid: '1',
      alg: 'ES256',
      typ: 'vnd.backstage.user',
    });
    expect(verifyResult.payload).toEqual({
      iss: 'my-issuer',
      aud: 'backstage',
      sub: entityRef,
      'x-fancy-claim': 'my special claim',
      iat: expect.any(Number),
      exp: expect.any(Number),
      uip: expect.any(String),
      uipc: ['sub', 'iat', 'exp'],
    });
    expect(verifyResult.payload.exp).toBe(
      verifyResult.payload.iat! + keyDurationSeconds,
    );
  });
});
