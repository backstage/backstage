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

import { createBackendModule } from '@backstage/backend-plugin-api';
import {
  mockCredentials,
  mockServices,
  startTestBackend,
  TestDatabases,
} from '@backstage/backend-test-utils';
import { RELATION_MEMBER_OF } from '@backstage/catalog-model';
import { authOwnershipResolutionExtensionPoint } from '@backstage/plugin-auth-node';
import { catalogServiceMock } from '@backstage/plugin-catalog-node/testUtils';
import request from 'supertest';
import { createHash, randomBytes } from 'node:crypto';
import { createLocalJWKSet, jwtVerify } from 'jose';
import { authPlugin } from './authPlugin';
import { AuthDatabase } from './database/AuthDatabase';
import authModuleGuestProvider from '@backstage/plugin-auth-backend-module-guest-provider';
import { httpAuthServiceFactory } from '@backstage/backend-defaults/httpAuth';
import { authServiceFactory } from '@backstage/backend-defaults/auth';

describe('authPlugin', () => {
  const databases = TestDatabases.create();

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should provide an OpenID configuration', async () => {
    const { server } = await startTestBackend({
      features: [
        authPlugin,
        mockServices.rootConfig.factory({
          data: {
            app: {
              baseUrl: 'http://localhost:3000',
            },
          },
        }),
      ],
    });

    const res = await request(server).get(
      '/api/auth/.well-known/openid-configuration',
    );
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      claims_supported: ['sub', 'ent'],
      issuer: `http://localhost:${server.port()}/api/auth`,
    });
  });

  it('should clean up expired authorization sessions every hour', async () => {
    const hour = 60 * 60 * 1000;
    const knex = await databases.init('SQLITE_3');
    await AuthDatabase.runMigrations(knex);
    await knex('oauth_authorization_sessions').insert(
      ['expired', 'valid'].map(id => ({
        id,
        client_id: 'https://example.com/client.json',
        redirect_uri: 'https://example.com/callback',
        response_type: 'code',
        expires_at: new Date(Date.now() + (id === 'valid' ? 1 : -2) * hour),
      })),
    );
    const getSessions = () => knex('oauth_authorization_sessions').select('id');

    const setIntervalSpy = jest.spyOn(global, 'setInterval');
    await startTestBackend({
      features: [
        authPlugin,
        mockServices.database.factory({ knex }),
        mockServices.rootConfig.factory({
          data: { app: { baseUrl: 'http://localhost:3000' } },
        }),
      ],
    });
    await expect(getSessions()).resolves.toHaveLength(2);

    const hourly = setIntervalSpy.mock.calls.filter(([, ms]) => ms === hour);
    expect(hourly).toHaveLength(1);
    await hourly[0][0]();
    await expect(getSessions()).resolves.toEqual([{ id: 'valid' }]);
  });

  describe('mock provider', () => {
    const mockProvidersConfig = {
      environment: 'test',
      providers: {
        guest: {
          dangerouslyAllowOutsideDevelopment: true,
          userEntityRef: 'user:default/tester',
          ownershipEntityRefs: [
            'group:default/testers',
            'group:default/testers2',
          ],
        },
      },
    };

    const expectedIdentity = {
      type: 'user',
      userEntityRef: 'user:default/tester',
      ownershipEntityRefs: ['group:default/testers', 'group:default/testers2'],
    };

    it('issues an ID token for the registered OpenID client', async () => {
      const clientId = 'portal-client';
      const redirectUri = 'https://example.com/callback';
      const nonce = randomBytes(32).toString('base64url');
      const verifier = randomBytes(32).toString('base64url');
      const { server } = await startTestBackend({
        features: [
          authPlugin,
          authModuleGuestProvider,
          authServiceFactory,
          httpAuthServiceFactory,
          mockServices.rootConfig.factory({
            data: {
              app: { baseUrl: 'http://localhost' },
              auth: {
                ...mockProvidersConfig,
                staticClients: [{ clientId, redirectUris: [redirectUri] }],
              },
            },
          }),
        ],
      });
      const api = request(server);
      const { body: metadata } = await api
        .get('/api/auth/.well-known/openid-configuration')
        .expect(200);
      const authorization = await api
        .get(new URL(metadata.authorization_endpoint).pathname)
        .query({
          client_id: clientId,
          redirect_uri: redirectUri,
          response_type: 'code',
          scope: 'openid',
          nonce,
          code_challenge: createHash('sha256')
            .update(verifier)
            .digest('base64url'),
          code_challenge_method: 'S256',
        })
        .expect(302);
      const sessionId = new URL(authorization.header.location).pathname
        .split('/')
        .pop();
      const guest = await api.post('/api/auth/guest/refresh').expect(200);
      const approval = await api
        .post(`/api/auth/v1/sessions/${sessionId}/approve`)
        .auth(guest.body.backstageIdentity.token, { type: 'bearer' })
        .expect(200);
      const { body: tokens } = await api
        .post(new URL(metadata.token_endpoint).pathname)
        .type('form')
        .send({
          grant_type: 'authorization_code',
          client_id: clientId,
          redirect_uri: redirectUri,
          code_verifier: verifier,
          code: new URL(approval.body.redirectUrl).searchParams.get('code'),
        })
        .expect(200);

      const jwks = await api
        .get(new URL(metadata.jwks_uri).pathname)
        .expect(200);
      const { payload } = await jwtVerify(
        tokens.id_token,
        createLocalJWKSet(jwks.body),
        {
          issuer: metadata.issuer,
          audience: clientId,
          algorithms: ['ES256'],
          requiredClaims: ['iat', 'exp'],
        },
      );
      expect(payload).toMatchObject({
        sub: expectedIdentity.userEntityRef,
        nonce,
      });
      await api
        .get(new URL(metadata.userinfo_endpoint).pathname)
        .auth(tokens.access_token, { type: 'bearer' })
        .expect(200);
      await api
        .get(new URL(metadata.userinfo_endpoint).pathname)
        .auth(tokens.id_token, { type: 'bearer' })
        .expect(401);
    });

    it('should return tokens with all identity claims by default', async () => {
      const { server } = await startTestBackend({
        features: [
          authPlugin,
          authModuleGuestProvider,
          authServiceFactory,
          mockServices.rootConfig.factory({
            data: {
              app: {
                baseUrl: 'http://localhost',
              },
              auth: {
                ...mockProvidersConfig,
              },
            },
          }),
        ],
      });

      const refreshRes = await request(server).post('/api/auth/guest/refresh');

      expect(refreshRes.status).toBe(200);
      expect(refreshRes.body).toMatchObject({
        backstageIdentity: {
          expiresInSeconds: expect.any(Number),
          identity: expectedIdentity,
          token: expect.any(String),
        },
        profile: {},
      });

      const token = refreshRes.body.backstageIdentity.token;
      const decoded = JSON.parse(atob(token.split('.')[1]));
      expect(decoded.sub).toEqual(expectedIdentity.userEntityRef);
      expect('ent' in decoded).toBeFalsy();

      const userInfoRes = await request(server)
        .get('/api/auth/v1/userinfo')
        .set('Authorization', `Bearer ${token}`);

      expect(userInfoRes.status).toBe(200);
      expect(userInfoRes.body).toMatchObject({
        claims: {
          sub: expectedIdentity.userEntityRef,
          ent: expectedIdentity.ownershipEntityRefs,
        },
      });
    });

    it('should include ownership claims in the token when the config is set to false', async () => {
      const { server } = await startTestBackend({
        features: [
          authPlugin,
          authModuleGuestProvider,
          authServiceFactory,
          mockServices.rootConfig.factory({
            data: {
              app: {
                baseUrl: 'http://localhost',
              },
              auth: {
                omitIdentityTokenOwnershipClaim: false,
                ...mockProvidersConfig,
              },
            },
          }),
        ],
      });

      const refreshRes = await request(server).post('/api/auth/guest/refresh');
      expect(refreshRes.status).toBe(200);
      expect(refreshRes.body).toMatchObject({
        backstageIdentity: {
          expiresInSeconds: expect.any(Number),
          identity: expectedIdentity,
          token: expect.any(String),
        },
        profile: {},
      });

      const token = refreshRes.body.backstageIdentity.token;
      const decoded = JSON.parse(atob(token.split('.')[1]));
      expect(decoded.sub).toEqual(expectedIdentity.userEntityRef);
      expect(decoded.ent).toEqual(expectedIdentity.ownershipEntityRefs);

      const userInfoRes = await request(server)
        .get('/api/auth/v1/userinfo')
        .set('Authorization', `Bearer ${token}`);

      expect(userInfoRes.status).toBe(200);
      expect(userInfoRes.body).toMatchObject({
        claims: {
          sub: expectedIdentity.userEntityRef,
          ent: expectedIdentity.ownershipEntityRefs,
        },
      });
    });

    it('should re-resolve ownership claims and update userinfo when refreshing an OAuth token', async () => {
      const runMigrationsSpy = jest.spyOn(AuthDatabase, 'runMigrations');
      let currentGroups = ['group:default/initial-group'];
      const catalogMock = catalogServiceMock.mock({
        getEntityByRef: jest.fn().mockImplementation(async () => ({
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'User',
          metadata: { name: 'tester', namespace: 'default' },
          spec: {},
          relations: currentGroups.map(targetRef => ({
            type: RELATION_MEMBER_OF,
            targetRef,
          })),
        })),
      });

      const customOwnershipModule = createBackendModule({
        pluginId: 'auth',
        moduleId: 'custom-ownership',
        register(reg) {
          reg.registerInit({
            deps: { ownership: authOwnershipResolutionExtensionPoint },
            async init({ ownership }) {
              ownership.setAuthOwnershipResolver({
                async resolveOwnershipEntityRefs(entity) {
                  const groups =
                    entity.relations
                      ?.filter(r => r.type === RELATION_MEMBER_OF)
                      .map(r => r.targetRef) ?? [];
                  return {
                    ownershipEntityRefs: [
                      `user:default/${entity.metadata.name}`,
                      ...groups,
                    ],
                  };
                },
              });
            },
          });
        },
      });

      const { server } = await startTestBackend({
        features: [
          authPlugin,
          authModuleGuestProvider,
          customOwnershipModule,
          authServiceFactory,
          catalogMock.factory,
          mockServices.rootConfig.factory({
            data: {
              app: {
                baseUrl: 'http://localhost:3000',
              },
              auth: {
                ...mockProvidersConfig,
                staticClients: [
                  {
                    clientId: 'mcp-client',
                    redirectUris: ['http://localhost:8080/callback'],
                  },
                ],
                experimentalRefreshToken: {
                  enabled: true,
                },
              },
            },
          }),
        ],
      });

      expect(runMigrationsSpy).toHaveBeenCalledTimes(1);
      runMigrationsSpy.mockRestore();

      // 1. Initial interactive login populates user_info with initial ownershipEntityRefs
      const signInRes = await request(server)
        .post('/api/auth/guest/refresh')
        .expect(200);
      const interactiveToken = signInRes.body.backstageIdentity.token;

      const initialUserInfoRes = await request(server)
        .get('/api/auth/v1/userinfo')
        .set('Authorization', `Bearer ${interactiveToken}`)
        .expect(200);
      expect(initialUserInfoRes.body).toMatchObject({
        claims: {
          sub: 'user:default/tester',
          ent: ['user:default/tester', 'group:default/initial-group'],
        },
      });

      // 2. Complete authorization_code flow with offline_access for configured static client
      const verifier = randomBytes(32).toString('base64url');
      const authRes = await request(server)
        .get('/api/auth/v1/authorize')
        .query({
          client_id: 'mcp-client',
          redirect_uri: 'http://localhost:8080/callback',
          response_type: 'code',
          scope: 'openid offline_access',
          code_challenge: createHash('sha256')
            .update(verifier)
            .digest('base64url'),
          code_challenge_method: 'S256',
        })
        .expect(302);

      const sessionId = authRes.header.location.split('/').pop()!;
      const approveRes = await request(server)
        .post(`/api/auth/v1/sessions/${sessionId}/approve`)
        .set(
          'Authorization',
          mockCredentials.user.header('user:default/tester'),
        )
        .expect(200);

      const code = new URL(approveRes.body.redirectUrl).searchParams.get(
        'code',
      )!;
      const tokenRes = await request(server)
        .post('/api/auth/v1/token')
        .send({
          grant_type: 'authorization_code',
          client_id: 'mcp-client',
          code,
          redirect_uri: 'http://localhost:8080/callback',
          code_verifier: verifier,
        })
        .expect(200);

      // 3. Refresh the OAuth token after catalog group membership changed
      currentGroups = ['group:default/updated-group'];
      const refreshedTokenRes = await request(server)
        .post('/api/auth/v1/token')
        .send({
          grant_type: 'refresh_token',
          refresh_token: tokenRes.body.refresh_token,
        })
        .expect(200);

      // 4. Verify /v1/userinfo returns the newly resolved ownership claims
      const userInfoRes = await request(server)
        .get('/api/auth/v1/userinfo')
        .set('Authorization', `Bearer ${refreshedTokenRes.body.access_token}`)
        .expect(200);

      expect(userInfoRes.body).toMatchObject({
        claims: {
          sub: 'user:default/tester',
          ent: ['user:default/tester', 'group:default/updated-group'],
        },
      });
    });
  });

  describe('offline session revocation', () => {
    jest.setTimeout(60_000);

    it.each(databases.eachSupportedId())(
      'should revoke all offline sessions of a user, %p',
      async databaseId => {
        const knex = await databases.init(databaseId);
        const auditor = mockServices.auditor.mock();

        const { server } = await startTestBackend({
          features: [
            authPlugin,
            mockServices.database.factory({ knex }),
            auditor.factory,
            catalogServiceMock.factory(),
            mockServices.rootConfig.factory({
              data: {
                app: { baseUrl: 'http://localhost:3000' },
                auth: { experimentalRefreshToken: { enabled: true } },
              },
            }),
          ],
        });

        const sessions = ['a', 'b', 'c'].map((id, index) => ({
          id,
          user_entity_ref:
            index < 2 ? 'user:default/target' : 'user:default/other',
          oidc_client_id: null,
          token_hash: `hash-${id}`,
          created_at: knex.fn.now(),
          last_used_at: knex.fn.now(),
        }));
        await knex('offline_sessions').insert(sessions);

        // Only other backend services may call this endpoint
        await request(server)
          .post('/api/auth/v1/offline-sessions/revoke')
          .set('Authorization', mockCredentials.user.header())
          .send({ userEntityRef: 'user:default/target' })
          .expect(403);
        await request(server)
          .post('/api/auth/v1/offline-sessions/revoke')
          .set('Authorization', mockCredentials.none.header())
          .send({ userEntityRef: 'user:default/target' })
          .expect(401);

        await request(server)
          .post('/api/auth/v1/offline-sessions/revoke')
          .set('Authorization', mockCredentials.service.header())
          .send({ userEntityRef: 'group:default/target' })
          .expect(400);
        await request(server)
          .post('/api/auth/v1/offline-sessions/revoke')
          .set('Authorization', mockCredentials.service.header())
          .send({})
          .expect(400);
        expect(auditor.createEvent).not.toHaveBeenCalled();

        // The kind and namespace default to user and default
        const res = await request(server)
          .post('/api/auth/v1/offline-sessions/revoke')
          .set('Authorization', mockCredentials.service.header())
          .send({ userEntityRef: 'TARGET' });
        expect(res.status).toBe(200);
        expect(res.body).toEqual({ revokedCount: 2 });

        await expect(
          knex('offline_sessions').select('id').orderBy('id'),
        ).resolves.toEqual([{ id: 'c' }]);

        expect(auditor.createEvent).toHaveBeenCalledTimes(1);
        expect(auditor.createEvent).toHaveBeenCalledWith({
          eventId: 'offline-sessions-revoke',
          severityLevel: 'high',
          request: expect.anything(),
          meta: { userEntityRef: 'user:default/target' },
        });
        const event = await auditor.createEvent.mock.results[0].value;
        expect(event.success).toHaveBeenCalledWith({
          meta: { revokedCount: 2 },
        });
      },
    );

    it('should not expose the endpoint when refresh tokens are disabled', async () => {
      const { server } = await startTestBackend({
        features: [
          authPlugin,
          mockServices.rootConfig.factory({
            data: { app: { baseUrl: 'http://localhost:3000' } },
          }),
        ],
      });

      const res = await request(server)
        .post('/api/auth/v1/offline-sessions/revoke')
        .set('Authorization', mockCredentials.service.header())
        .send({ userEntityRef: 'user:default/target' });
      expect(res.status).toBe(404);
    });
  });
});
