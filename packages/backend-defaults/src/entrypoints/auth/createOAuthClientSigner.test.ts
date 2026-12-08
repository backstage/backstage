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

import { mockServices, TestDatabases } from '@backstage/backend-test-utils';
import express from 'express';
import { createLocalJWKSet, jwtVerify } from 'jose';
import request from 'supertest';
import { createOAuthClientSigner } from './index';
import { DatabaseKeyStore } from './plugin/keys/DatabaseKeyStore';

jest.setTimeout(60_000);

describe('createOAuthClientSigner', () => {
  const databases = TestDatabases.create();
  const clientId = 'https://client.example.com/metadata.json';
  const tokenEndpoint = 'https://issuer.example.com/token';

  it.each(databases.eachSupportedId())(
    'publishes the client keys across replicas on %s',
    async id => {
      const knex = await databases.init(id);
      const options = {
        database: mockServices.database({ knex }),
        logger: mockServices.logger.mock(),
        clientId,
      };
      const signer = await createOAuthClientSigner(options);
      const replica = await createOAuthClientSigner(options);
      const app = express();
      app.get('/metadata.json', (_req, res) => {
        res.json({
          client_id: clientId,
          jwks_uri: 'https://client.example.com/keys',
          token_endpoint_auth_method: 'private_key_jwt',
        });
      });
      app.get('/keys', async (_req, res) => {
        res.json(await replica.listPublicKeys());
      });
      const metadata = (await request(app).get('/metadata.json').expect(200))
        .body;
      const path = new URL(metadata.jwks_uri).pathname;
      expect((await request(app).get(path).expect(200)).body.keys).toHaveLength(
        1,
      );
      const assertion = await signer.signClientAssertion(tokenEndpoint);
      const jwks = (await request(app).get(path).expect(200)).body;
      expect(jwks.keys).toHaveLength(2);
      for (const key of jwks.keys) {
        expect(key).toEqual({
          kty: 'RSA',
          kid: expect.any(String),
          alg: 'RS256',
          n: expect.any(String),
          e: expect.any(String),
        });
      }
      const keySet = createLocalJWKSet(jwks);
      const claims = {
        algorithms: ['RS256'],
        issuer: metadata.client_id,
        subject: metadata.client_id,
        audience: tokenEndpoint,
      };
      const { payload } = await jwtVerify(assertion, keySet, claims);
      expect(payload.exp! - payload.iat!).toBe(60);
      expect(payload.jti).toEqual(expect.any(String));
      const next = await jwtVerify(
        await signer.signClientAssertion(tokenEndpoint),
        keySet,
        claims,
      );
      expect(next.payload.jti).not.toBe(payload.jti);
      await expect(
        jwtVerify(assertion, keySet, {
          ...claims,
          audience: 'https://other.example.com/token',
        }),
      ).rejects.toThrow('aud');
      await expect(
        jwtVerify(assertion, keySet, { ...claims, issuer: 'other-client' }),
      ).rejects.toThrow('iss');
      const clock = jest
        .spyOn(Date, 'now')
        .mockReturnValue(Date.now() + 3600_001);
      try {
        const rotated = await signer.signClientAssertion(tokenEndpoint);
        const rotatedJwks = (await request(app).get(path).expect(200)).body;
        expect(rotatedJwks.keys).toEqual(expect.arrayContaining(jwks.keys));
        await jwtVerify(rotated, createLocalJWKSet(rotatedJwks), claims);
        await expect(jwtVerify(rotated, keySet, claims)).rejects.toThrow();
      } finally {
        clock.mockRestore();
      }
      const other = await createOAuthClientSigner({
        ...options,
        clientId: clientId.replace('metadata', 'Metadata'),
      });
      expect((await other.listPublicKeys()).keys).toHaveLength(1);
      await expect(
        jwtVerify(await other.signClientAssertion(tokenEndpoint), keySet),
      ).rejects.toThrow();
      expect(await (await DatabaseKeyStore.create(options)).listKeys()).toEqual(
        { keys: [] },
      );
    },
  );
});
