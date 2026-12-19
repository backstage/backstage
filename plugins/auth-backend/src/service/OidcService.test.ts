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
  mockServices,
  TestDatabaseId,
  TestDatabases,
} from '@backstage/backend-test-utils';
import { JsonObject } from '@backstage/types';
import { OidcService } from './OidcService';
import { OfflineAccessService } from './OfflineAccessService';
import {
  BackstageCredentials,
  BackstageServicePrincipal,
  BackstageUserPrincipal,
  resolvePackagePath,
} from '@backstage/backend-plugin-api';
import { AuthDatabase } from '../database/AuthDatabase';
import { OidcDatabase } from '../database/OidcDatabase';
import { UserInfoDatabase } from '../database/UserInfoDatabase';
import crypto from 'node:crypto';
import { AnyJWK, TokenIssuer } from '../identity/types';
import { CimdClientInfo } from './CimdClient';

jest.mock('./CimdClient', () => ({
  ...jest.requireActual('./CimdClient'),
  fetchCimdMetadata: jest.fn(),
}));

import * as CimdClient from './CimdClient';

const mockFetchCimdMetadata =
  CimdClient.fetchCimdMetadata as jest.MockedFunction<
    typeof CimdClient.fetchCimdMetadata
  >;

const TEST_CODE_CHALLENGE = crypto
  .createHash('sha256')
  .update('test-code-verifier')
  .digest('base64url');

jest.setTimeout(60_000);

describe('OidcService', () => {
  const databases = TestDatabases.create();

  interface CreateOidcServiceOptions {
    databaseId?: TestDatabaseId;
    config?: JsonObject;
    offlineAccess?: OfflineAccessService;
    baseUrl?: string;
  }

  function createCimdClient(options: {
    clientName: string;
    redirectUris: string[];
    responseTypes?: string[];
    grantTypes?: string[];
    scope?: string;
  }) {
    const client = {
      clientId: `https://example.com/${crypto.randomUUID()}.json`,
      responseTypes: ['code'],
      grantTypes: ['authorization_code'],
      ...options,
    };
    mockFetchCimdMetadata.mockResolvedValue(client);
    return client;
  }

  async function createOidcService(options: CreateOidcServiceOptions) {
    const {
      databaseId,
      config: configData = {
        auth: {
          clientIdMetadataDocuments: {
            enabled: true,
            allowedClientIdPatterns: ['https://example.com/*'],
            allowedRedirectUriPatterns: ['*'],
          },
        },
      },
      offlineAccess,
      baseUrl = 'http://mock-base-url',
    } = options;

    let oidcDatabase: OidcDatabase;
    if (databaseId) {
      const knex = await databases.init(databaseId);

      await knex.migrate.latest({
        directory: resolvePackagePath(import.meta.url, 'migrations'),
      });

      oidcDatabase = await OidcDatabase.create({
        database: AuthDatabase.create({
          getClient: async () => knex,
        }),
      });
    } else {
      oidcDatabase = {} as OidcDatabase;
    }

    const mockAuth = mockServices.auth.mock();
    const mockTokenIssuer = {
      issueIdToken: jest.fn().mockResolvedValue('mock-id-token'),
      issueToken: jest.fn(),
      listPublicKeys: jest.fn(),
    } as jest.Mocked<TokenIssuer>;

    const mockUserInfo = {
      addUserInfo: jest.fn(),
      getUserInfo: jest.fn(),
    } as unknown as jest.Mocked<UserInfoDatabase>;

    const config = mockServices.rootConfig({ data: configData });

    return {
      service: OidcService.create({
        auth: mockAuth,
        tokenIssuer: mockTokenIssuer,
        discovery: mockServices.discovery.mock({
          getExternalBaseUrl: async () => baseUrl,
        }),
        userInfo: mockUserInfo,
        oidc: oidcDatabase,
        config,
        logger: mockServices.logger.mock(),
        offlineAccess,
      }),
      mocks: {
        auth: mockAuth,
        tokenIssuer: mockTokenIssuer,
        userInfo: mockUserInfo,
      },
    };
  }

  describe('getConfiguration', () => {
    it('should look up the base URL for each request', async () => {
      let baseUrl = 'http://first';
      const service = OidcService.create({
        auth: mockServices.auth.mock(),
        tokenIssuer: {} as TokenIssuer,
        discovery: mockServices.discovery.mock({
          getExternalBaseUrl: async () => baseUrl,
        }),
        userInfo: {} as UserInfoDatabase,
        oidc: {} as OidcDatabase,
        config: mockServices.rootConfig(),
        logger: mockServices.logger.mock(),
      });

      await expect(service.getConfiguration()).resolves.toMatchObject({
        issuer: 'http://first',
        jwks_uri: 'http://first/.well-known/jwks.json',
      });
      baseUrl = 'http://second';
      await expect(service.getConfiguration()).resolves.toMatchObject({
        issuer: 'http://second',
        jwks_uri: 'http://second/.well-known/jwks.json',
      });
    });

    it('should return OIDC configuration', async () => {
      const { service } = await createOidcService({});

      const config = await service.getConfiguration();

      expect(config).toEqual({
        issuer: 'http://mock-base-url',
        token_endpoint: 'http://mock-base-url/v1/token',
        userinfo_endpoint: 'http://mock-base-url/v1/userinfo',
        jwks_uri: 'http://mock-base-url/.well-known/jwks.json',
        response_types_supported: ['code', 'id_token'],
        subject_types_supported: ['public'],
        id_token_signing_alg_values_supported: [
          'RS256',
          'RS384',
          'RS512',
          'ES256',
          'ES384',
          'ES512',
          'PS256',
          'PS384',
          'PS512',
          'EdDSA',
        ],
        scopes_supported: ['openid'],
        token_endpoint_auth_methods_supported: ['none'],
        revocation_endpoint: 'http://mock-base-url/v1/revoke',
        client_id_metadata_document_supported: true,
        claims_supported: ['sub', 'ent'],
        grant_types_supported: ['authorization_code'],
        authorization_endpoint: 'http://mock-base-url/v1/authorize',
        code_challenge_methods_supported: ['S256'],
      });
    });
  });

  describe('listPublicKeys', () => {
    it('should return public keys from token issuer', async () => {
      const { service, mocks } = await createOidcService({});
      const mockKeys = [{ kid: 'key-1', use: 'sig' }] as AnyJWK[];
      mocks.tokenIssuer.listPublicKeys.mockResolvedValue({ keys: mockKeys });

      const { keys } = await service.listPublicKeys();

      expect(keys).toEqual(mockKeys);
      expect(mocks.tokenIssuer.listPublicKeys).toHaveBeenCalledTimes(1);
    });
  });

  describe('getUserInfo', () => {
    it('should return user info for valid token', async () => {
      const { service, mocks } = await createOidcService({});
      const mockCredentials: BackstageCredentials<BackstageUserPrincipal> = {
        principal: {
          type: 'user',
          userEntityRef: 'user:default/test',
        },
        $$type: '@backstage/BackstageCredentials',
      };
      const mockUserInfo = { sub: 'user:default/test', name: 'Test User' };

      mocks.auth.authenticate.mockResolvedValue(mockCredentials);
      mocks.auth.isPrincipal.mockReturnValue(true);
      mocks.userInfo.getUserInfo.mockResolvedValue({
        claims: mockUserInfo,
      });

      const mockToken =
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyOmRlZmF1bHQvdGVzdCJ9.signature';

      const userInfo = await service.getUserInfo({ token: mockToken });

      expect(userInfo).toEqual({
        claims: mockUserInfo,
      });

      expect(mocks.auth.authenticate).toHaveBeenCalledWith(mockToken, {
        allowLimitedAccess: true,
      });

      expect(mocks.userInfo.getUserInfo).toHaveBeenCalledWith(
        'user:default/test',
      );
    });

    it('should throw error for non-user principal', async () => {
      const { service, mocks } = await createOidcService({});
      const mockCredentials: BackstageCredentials<BackstageServicePrincipal> = {
        principal: {
          type: 'service',
          subject: 'test-service',
        },
        $$type: '@backstage/BackstageCredentials',
      };

      mocks.auth.authenticate.mockResolvedValue(mockCredentials);
      mocks.auth.isPrincipal.mockReturnValue(false);

      const mockToken =
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyOmRlZmF1bHQvdGVzdCJ9.signature';

      await expect(service.getUserInfo({ token: mockToken })).rejects.toThrow(
        'Userinfo endpoint must be called with a token that represents a user principal',
      );
    });
  });

  describe('getConfiguration with CIMD', () => {
    it('should include client_id_metadata_document_supported when CIMD is enabled', async () => {
      const { service } = await createOidcService({
        config: {
          auth: {
            clientIdMetadataDocuments: {
              enabled: true,
              allowedClientIdPatterns: ['*'],
              allowedRedirectUriPatterns: ['*'],
            },
          },
        },
      });

      const config = await service.getConfiguration();

      expect(config.client_id_metadata_document_supported).toBe(true);
      expect(config.revocation_endpoint).toBe('http://mock-base-url/v1/revoke');
      expect(config).not.toHaveProperty('registration_endpoint');
    });

    it('should support the deprecated experimental CIMD configuration', async () => {
      const { service } = await createOidcService({
        config: {
          auth: {
            experimentalClientIdMetadataDocuments: {
              enabled: true,
            },
          },
        },
      });

      const config = await service.getConfiguration();

      expect(config.client_id_metadata_document_supported).toBe(true);
    });

    it('should not include client_id_metadata_document_supported when CIMD is disabled', async () => {
      const { service } = await createOidcService({
        config: {
          auth: {
            clientIdMetadataDocuments: { enabled: false },
          },
        },
      });

      const config = await service.getConfiguration();

      expect(config).not.toHaveProperty(
        'client_id_metadata_document_supported',
      );
      expect(config).not.toHaveProperty('revocation_endpoint');
    });
  });
  describe.each(databases.eachSupportedId())('%p', databaseId => {
    describe('createAuthorizationSession', () => {
      it('should create a authorization session for valid client', async () => {
        const { service } = await createOidcService({ databaseId });

        const client = createCimdClient({
          clientName: 'Test Client',
          redirectUris: ['http://localhost:8080/callback'],
        });

        const authSession = await service.createAuthorizationSession({
          codeChallenge: TEST_CODE_CHALLENGE,
          codeChallengeMethod: 'S256',
          clientId: client.clientId,
          redirectUri: 'http://localhost:8080/callback',
          responseType: 'code',
          scope: 'openid',
          state: 'test-state',
        });

        expect(authSession).toEqual({
          id: expect.any(String),
          clientName: 'Test Client',
          scope: 'openid',
          redirectUri: 'http://localhost:8080/callback',
        });
      });

      it('should throw error for invalid client', async () => {
        const { service } = await createOidcService({ databaseId });

        await expect(
          service.createAuthorizationSession({
            codeChallenge: TEST_CODE_CHALLENGE,
            codeChallengeMethod: 'S256',
            clientId: 'invalid-client',
            redirectUri: 'http://localhost:8080/callback',
            responseType: 'code',
          }),
        ).rejects.toThrow('Invalid client_id');
      });

      it('should throw error for invalid redirect URI', async () => {
        const { service } = await createOidcService({ databaseId });

        const client = createCimdClient({
          clientName: 'Test Client',
          redirectUris: ['http://localhost:8080/callback'],
        });

        await expect(
          service.createAuthorizationSession({
            codeChallenge: TEST_CODE_CHALLENGE,
            codeChallengeMethod: 'S256',
            clientId: client.clientId,
            redirectUri: 'https://invalid.com/callback',
            responseType: 'code',
          }),
        ).rejects.toThrow('Invalid redirect_uri');
      });

      it('should throw error for unsupported response type', async () => {
        const { service } = await createOidcService({ databaseId });

        const client = createCimdClient({
          clientName: 'Test Client',
          redirectUris: ['http://localhost:8080/callback'],
        });

        await expect(
          service.createAuthorizationSession({
            codeChallenge: TEST_CODE_CHALLENGE,
            codeChallengeMethod: 'S256',
            clientId: client.clientId,
            redirectUri: 'http://localhost:8080/callback',
            responseType: 'token',
          }),
        ).rejects.toThrow('Only authorization code flow is supported');
      });

      it('should handle PKCE parameters', async () => {
        const { service } = await createOidcService({ databaseId });

        const client = createCimdClient({
          clientName: 'Test Client',
          redirectUris: ['http://localhost:8080/callback'],
        });

        const authSession = await service.createAuthorizationSession({
          clientId: client.clientId,
          redirectUri: 'http://localhost:8080/callback',
          responseType: 'code',
          codeChallenge: 'test-challenge',
          codeChallengeMethod: 'S256',
        });

        expect(authSession.id).toBeDefined();
      });

      it.each(['plain', 'invalid', undefined])(
        'should reject PKCE method %s',
        async codeChallengeMethod => {
          const { service } = await createOidcService({ databaseId });

          const client = createCimdClient({
            clientName: 'Test Client',
            redirectUris: ['http://localhost:8080/callback'],
          });

          await expect(
            service.createAuthorizationSession({
              clientId: client.clientId,
              redirectUri: 'http://localhost:8080/callback',
              responseType: 'code',
              codeChallenge: 'test-challenge',
              codeChallengeMethod,
            }),
          ).rejects.toThrow('Invalid code_challenge_method');
        },
      );
    });

    describe('approveAuthorizationSession', () => {
      it('should approve a valid authorization session', async () => {
        const { service } = await createOidcService({ databaseId });

        const client = createCimdClient({
          clientName: 'Test Client',
          redirectUris: ['http://localhost:8080/callback'],
        });

        const authSession = await service.createAuthorizationSession({
          codeChallenge: TEST_CODE_CHALLENGE,
          codeChallengeMethod: 'S256',
          clientId: client.clientId,
          redirectUri: 'http://localhost:8080/callback',
          responseType: 'code',
          state: 'test-state',
        });

        const result = await service.approveAuthorizationSession({
          sessionId: authSession.id,
          userEntityRef: 'user:default/test',
        });

        expect(result.redirectUrl).toMatch(
          /^http:\/\/localhost:8080\/callback\?code=.+&state=test-state$/,
        );
      });

      it('should throw error for invalid authorization session', async () => {
        const { service } = await createOidcService({ databaseId });

        await expect(
          service.approveAuthorizationSession({
            sessionId: 'invalid-session',
            userEntityRef: 'user:default/test',
          }),
        ).rejects.toThrow('Invalid authorization session');
      });

      it('should throw error when trying to approve an already approved session', async () => {
        const { service } = await createOidcService({ databaseId });

        const client = createCimdClient({
          clientName: 'Test Client',
          redirectUris: ['http://localhost:8080/callback'],
        });

        const authSession = await service.createAuthorizationSession({
          codeChallenge: TEST_CODE_CHALLENGE,
          codeChallengeMethod: 'S256',
          clientId: client.clientId,
          redirectUri: 'http://localhost:8080/callback',
          responseType: 'code',
        });

        await service.approveAuthorizationSession({
          sessionId: authSession.id,
          userEntityRef: 'user:default/test',
        });

        await expect(
          service.approveAuthorizationSession({
            sessionId: authSession.id,
            userEntityRef: 'user:default/test',
          }),
        ).rejects.toThrow('Authorization session not found or expired');
      });

      it('should throw error when trying to approve an already rejected session', async () => {
        const { service } = await createOidcService({ databaseId });

        const client = createCimdClient({
          clientName: 'Test Client',
          redirectUris: ['http://localhost:8080/callback'],
        });

        const authSession = await service.createAuthorizationSession({
          codeChallenge: TEST_CODE_CHALLENGE,
          codeChallengeMethod: 'S256',
          clientId: client.clientId,
          redirectUri: 'http://localhost:8080/callback',
          responseType: 'code',
        });

        await service.rejectAuthorizationSession({
          sessionId: authSession.id,
          userEntityRef: 'user:default/test',
        });

        await expect(
          service.approveAuthorizationSession({
            sessionId: authSession.id,
            userEntityRef: 'user:default/test',
          }),
        ).rejects.toThrow('Authorization session not found or expired');
      });

      it('should only allow one concurrent approve or reject call to resolve a session', async () => {
        const { service } = await createOidcService({ databaseId });

        const client = createCimdClient({
          clientName: 'Test Client',
          redirectUris: ['http://localhost:8080/callback'],
        });

        const authSession = await service.createAuthorizationSession({
          codeChallenge: TEST_CODE_CHALLENGE,
          codeChallengeMethod: 'S256',
          clientId: client.clientId,
          redirectUri: 'http://localhost:8080/callback',
          responseType: 'code',
        });

        const results = await Promise.allSettled([
          service.approveAuthorizationSession({
            sessionId: authSession.id,
            userEntityRef: 'user:default/first',
          }),
          service.approveAuthorizationSession({
            sessionId: authSession.id,
            userEntityRef: 'user:default/second',
          }),
        ]);

        expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
        const rejected = results.filter(
          (r): r is PromiseRejectedResult => r.status === 'rejected',
        );
        expect(rejected).toHaveLength(1);
        expect(rejected[0].reason.message).toBe(
          'Authorization session not found or expired',
        );

        const raceSession = await service.createAuthorizationSession({
          codeChallenge: TEST_CODE_CHALLENGE,
          codeChallengeMethod: 'S256',
          clientId: client.clientId,
          redirectUri: 'http://localhost:8080/callback',
          responseType: 'code',
        });

        const mixedResults = await Promise.allSettled([
          service.approveAuthorizationSession({
            sessionId: raceSession.id,
            userEntityRef: 'user:default/first',
          }),
          service.rejectAuthorizationSession({
            sessionId: raceSession.id,
            userEntityRef: 'user:default/second',
          }),
        ]);

        expect(mixedResults.filter(r => r.status === 'fulfilled')).toHaveLength(
          1,
        );
        const mixedRejected = mixedResults.filter(
          (r): r is PromiseRejectedResult => r.status === 'rejected',
        );
        expect(mixedRejected).toHaveLength(1);
        expect(mixedRejected[0].reason.message).toBe(
          'Authorization session not found or expired',
        );
      });
    });

    describe('getAuthorizationSession', () => {
      it('should return authorization session details', async () => {
        const { service } = await createOidcService({ databaseId });

        const client = createCimdClient({
          clientName: 'Test Client',
          redirectUris: ['http://localhost:8080/callback'],
        });

        const authSession = await service.createAuthorizationSession({
          codeChallenge: TEST_CODE_CHALLENGE,
          codeChallengeMethod: 'S256',
          clientId: client.clientId,
          redirectUri: 'http://localhost:8080/callback',
          responseType: 'code',
          scope: 'openid',
          state: 'test-state',
        });

        const details = await service.getAuthorizationSession({
          sessionId: authSession.id,
        });

        expect(details).toEqual(
          expect.objectContaining({
            id: authSession.id,
            clientId: client.clientId,
            clientName: 'Test Client',
            redirectUri: 'http://localhost:8080/callback',
            scope: 'openid',
            state: 'test-state',
            responseType: 'code',
          }),
        );
      });

      it('should throw error when trying to get an already approved session', async () => {
        const { service } = await createOidcService({ databaseId });

        const client = createCimdClient({
          clientName: 'Test Client',
          redirectUris: ['http://localhost:8080/callback'],
        });

        const authSession = await service.createAuthorizationSession({
          codeChallenge: TEST_CODE_CHALLENGE,
          codeChallengeMethod: 'S256',
          clientId: client.clientId,
          redirectUri: 'http://localhost:8080/callback',
          responseType: 'code',
        });

        await service.approveAuthorizationSession({
          sessionId: authSession.id,
          userEntityRef: 'user:default/test',
        });

        await expect(
          service.getAuthorizationSession({
            sessionId: authSession.id,
          }),
        ).rejects.toThrow('Authorization session not found or expired');
      });

      it('should throw error when trying to get an already rejected session', async () => {
        const { service } = await createOidcService({ databaseId });

        const client = createCimdClient({
          clientName: 'Test Client',
          redirectUris: ['http://localhost:8080/callback'],
        });

        const authSession = await service.createAuthorizationSession({
          codeChallenge: TEST_CODE_CHALLENGE,
          codeChallengeMethod: 'S256',
          clientId: client.clientId,
          redirectUri: 'http://localhost:8080/callback',
          responseType: 'code',
        });

        await service.rejectAuthorizationSession({
          sessionId: authSession.id,
          userEntityRef: 'user:default/test',
        });

        await expect(
          service.getAuthorizationSession({
            sessionId: authSession.id,
          }),
        ).rejects.toThrow('Authorization session not found or expired');
      });
    });

    describe('rejectAuthorizationSession', () => {
      it('should reject a authorization session', async () => {
        const { service } = await createOidcService({ databaseId });

        const client = createCimdClient({
          clientName: 'Test Client',
          redirectUris: ['http://localhost:8080/callback'],
        });

        const authSession = await service.createAuthorizationSession({
          codeChallenge: TEST_CODE_CHALLENGE,
          codeChallengeMethod: 'S256',
          clientId: client.clientId,
          redirectUri: 'http://localhost:8080/callback',
          responseType: 'code',
        });

        await service.rejectAuthorizationSession({
          sessionId: authSession.id,
          userEntityRef: 'user:default/test',
        });

        await expect(
          service.getAuthorizationSession({
            sessionId: authSession.id,
          }),
        ).rejects.toThrow('Authorization session not found or expired');
      });

      it('should throw error for invalid authorization session', async () => {
        const { service } = await createOidcService({ databaseId });

        await expect(
          service.rejectAuthorizationSession({
            sessionId: 'invalid-session',
            userEntityRef: 'user:default/test',
          }),
        ).rejects.toThrow('Invalid authorization session');
      });

      it('should throw error when trying to reject an already approved session', async () => {
        const { service } = await createOidcService({ databaseId });

        const client = createCimdClient({
          clientName: 'Test Client',
          redirectUris: ['http://localhost:8080/callback'],
        });

        const authSession = await service.createAuthorizationSession({
          codeChallenge: TEST_CODE_CHALLENGE,
          codeChallengeMethod: 'S256',
          clientId: client.clientId,
          redirectUri: 'http://localhost:8080/callback',
          responseType: 'code',
        });

        await service.approveAuthorizationSession({
          sessionId: authSession.id,
          userEntityRef: 'user:default/test',
        });

        await expect(
          service.rejectAuthorizationSession({
            sessionId: authSession.id,
            userEntityRef: 'user:default/test',
          }),
        ).rejects.toThrow('Authorization session not found or expired');
      });

      it('should throw error when trying to reject an already rejected session', async () => {
        const { service } = await createOidcService({ databaseId });

        const client = createCimdClient({
          clientName: 'Test Client',
          redirectUris: ['http://localhost:8080/callback'],
        });

        const authSession = await service.createAuthorizationSession({
          codeChallenge: TEST_CODE_CHALLENGE,
          codeChallengeMethod: 'S256',
          clientId: client.clientId,
          redirectUri: 'http://localhost:8080/callback',
          responseType: 'code',
        });

        await service.rejectAuthorizationSession({
          sessionId: authSession.id,
          userEntityRef: 'user:default/test',
        });

        await expect(
          service.rejectAuthorizationSession({
            sessionId: authSession.id,
            userEntityRef: 'user:default/test',
          }),
        ).rejects.toThrow('Authorization session not found or expired');
      });
    });

    describe('exchangeCodeForToken', () => {
      it.each([
        ['openid', 'mock-id-token'],
        ['offline_access', undefined],
      ])(
        'should exchange valid code for tokens with scope %s',
        async (scope, idToken) => {
          const { service, mocks } = await createOidcService({ databaseId });
          const mockToken = 'mock-jwt-token';
          mocks.tokenIssuer.issueToken.mockResolvedValue({ token: mockToken });

          const client = createCimdClient({
            clientName: 'Test Client',
            redirectUris: ['http://localhost:8080/callback'],
          });

          const authSession = await service.createAuthorizationSession({
            codeChallenge: TEST_CODE_CHALLENGE,
            codeChallengeMethod: 'S256',
            clientId: client.clientId,
            redirectUri: 'http://localhost:8080/callback',
            responseType: 'code',
            scope,
          });

          const authResult = await service.approveAuthorizationSession({
            sessionId: authSession.id,
            userEntityRef: 'user:default/test',
          });

          const code = new URL(authResult.redirectUrl).searchParams.get(
            'code',
          )!;

          await expect(
            service.exchangeCodeForToken({
              clientId: 'https://example.com/other-client.json',
              code,
              redirectUri: 'http://localhost:8080/callback',
              grantType: 'authorization_code',
              codeVerifier: 'test-code-verifier',
            }),
          ).rejects.toThrow('Client ID mismatch');
          expect(mocks.tokenIssuer.issueToken).not.toHaveBeenCalled();

          const tokenResult = await service.exchangeCodeForToken({
            clientId: client.clientId,
            codeVerifier: 'test-code-verifier',
            code,
            redirectUri: 'http://localhost:8080/callback',
            grantType: 'authorization_code',
          });

          expect(tokenResult).toEqual({
            accessToken: mockToken,
            tokenType: 'Bearer',
            expiresIn: 3600,
            idToken,
            scope,
          });
        },
      );

      it('should use non-default backstageTokenExpiration when exchanging code for tokens', async () => {
        const { service, mocks } = await createOidcService({
          databaseId,
          config: {
            auth: {
              backstageTokenExpiration: '2 hours',
              clientIdMetadataDocuments: {
                enabled: true,
                allowedClientIdPatterns: ['https://example.com/*'],
                allowedRedirectUriPatterns: ['*'],
              },
            },
          },
        });
        const mockToken = 'mock-jwt-token';
        mocks.tokenIssuer.issueToken.mockResolvedValue({ token: mockToken });

        const client = createCimdClient({
          clientName: 'Test Client',
          redirectUris: ['http://localhost:8080/callback'],
        });

        const authSession = await service.createAuthorizationSession({
          codeChallenge: TEST_CODE_CHALLENGE,
          codeChallengeMethod: 'S256',
          clientId: client.clientId,
          redirectUri: 'http://localhost:8080/callback',
          responseType: 'code',
          scope: 'openid',
        });

        const authResult = await service.approveAuthorizationSession({
          sessionId: authSession.id,
          userEntityRef: 'user:default/test',
        });

        const code = new URL(authResult.redirectUrl).searchParams.get('code')!;

        const tokenResult = await service.exchangeCodeForToken({
          clientId: client.clientId,
          codeVerifier: 'test-code-verifier',
          code,
          redirectUri: 'http://localhost:8080/callback',
          grantType: 'authorization_code',
        });

        expect(tokenResult).toEqual({
          accessToken: mockToken,
          tokenType: 'Bearer',
          expiresIn: 7200,
          idToken: 'mock-id-token',
          scope: 'openid',
        });
      });

      it('should throw error for invalid grant type', async () => {
        const { service } = await createOidcService({ databaseId });

        await expect(
          service.exchangeCodeForToken({
            clientId: 'https://example.com/client.json',
            codeVerifier: 'test-code-verifier',
            code: 'test-code',
            redirectUri: 'http://localhost:8080/callback',
            grantType: 'client_credentials',
          }),
        ).rejects.toThrow('Unsupported grant type');
      });

      it('should handle PKCE verification', async () => {
        const { service, mocks } = await createOidcService({ databaseId });
        const mockToken = 'mock-jwt-token';
        mocks.tokenIssuer.issueToken.mockResolvedValue({ token: mockToken });

        const client = createCimdClient({
          clientName: 'Test Client',
          redirectUris: ['http://localhost:8080/callback'],
        });

        const codeVerifier = 'test-code-verifier';
        const codeChallenge = crypto
          .createHash('sha256')
          .update(codeVerifier)
          .digest('base64url');

        const authSession = await service.createAuthorizationSession({
          clientId: client.clientId,
          redirectUri: 'http://localhost:8080/callback',
          responseType: 'code',
          codeChallenge,
          codeChallengeMethod: 'S256',
        });

        const authResult = await service.approveAuthorizationSession({
          sessionId: authSession.id,
          userEntityRef: 'user:default/test',
        });

        const code = new URL(authResult.redirectUrl).searchParams.get('code')!;

        const tokenResult = await service.exchangeCodeForToken({
          clientId: client.clientId,
          code,
          redirectUri: 'http://localhost:8080/callback',
          grantType: 'authorization_code',
          codeVerifier,
        });

        expect(tokenResult.accessToken).toBe(mockToken);
      });

      it('should throw error for invalid PKCE verifier', async () => {
        const { service } = await createOidcService({ databaseId });

        const client = createCimdClient({
          clientName: 'Test Client',
          redirectUris: ['http://localhost:8080/callback'],
        });

        const codeChallenge = 'test-challenge';
        const authSession = await service.createAuthorizationSession({
          clientId: client.clientId,
          redirectUri: 'http://localhost:8080/callback',
          responseType: 'code',
          codeChallenge,
          codeChallengeMethod: 'S256',
        });

        const authResult = await service.approveAuthorizationSession({
          sessionId: authSession.id,
          userEntityRef: 'user:default/test',
        });

        const code = new URL(authResult.redirectUrl).searchParams.get('code')!;

        await expect(
          service.exchangeCodeForToken({
            clientId: client.clientId,
            code,
            redirectUri: 'http://localhost:8080/callback',
            grantType: 'authorization_code',
            codeVerifier: 'invalid-verifier',
          }),
        ).rejects.toThrow('Invalid code verifier');
      });

      it('should still return access token when refresh token issuance fails', async () => {
        const mockOfflineAccess = {
          issueRefreshToken: jest
            .fn()
            .mockRejectedValue(new Error('DB constraint violation')),
        } as unknown as OfflineAccessService;

        const { service, mocks } = await createOidcService({
          databaseId,
          offlineAccess: mockOfflineAccess,
        });
        const mockToken = 'mock-jwt-token';
        mocks.tokenIssuer.issueToken.mockResolvedValue({ token: mockToken });

        const client = createCimdClient({
          clientName: 'Test Client',
          redirectUris: ['http://localhost:8080/callback'],
        });

        const authSession = await service.createAuthorizationSession({
          codeChallenge: TEST_CODE_CHALLENGE,
          codeChallengeMethod: 'S256',
          clientId: client.clientId,
          redirectUri: 'http://localhost:8080/callback',
          responseType: 'code',
          scope: 'openid offline_access',
        });

        const authResult = await service.approveAuthorizationSession({
          sessionId: authSession.id,
          userEntityRef: 'user:default/test',
        });

        const code = new URL(authResult.redirectUrl).searchParams.get('code')!;

        const tokenResult = await service.exchangeCodeForToken({
          clientId: client.clientId,
          codeVerifier: 'test-code-verifier',
          code,
          redirectUri: 'http://localhost:8080/callback',
          grantType: 'authorization_code',
        });

        expect(tokenResult.accessToken).toBe(mockToken);
        expect(tokenResult.refreshToken).toBeUndefined();
        expect(mockOfflineAccess.issueRefreshToken).toHaveBeenCalledTimes(1);
      });

      it('should allow an authorization code to be exchanged only once under concurrent requests', async () => {
        const mockOfflineAccess = {
          issueRefreshToken: jest.fn().mockResolvedValue('mock-refresh-token'),
        } as unknown as OfflineAccessService;

        const { service, mocks } = await createOidcService({
          databaseId,
          offlineAccess: mockOfflineAccess,
        });
        mocks.tokenIssuer.issueToken.mockResolvedValue({
          token: 'mock-jwt-token',
        });

        const client = createCimdClient({
          clientName: 'Test Client',
          redirectUris: ['http://localhost:8080/callback'],
        });

        const authSession = await service.createAuthorizationSession({
          codeChallenge: TEST_CODE_CHALLENGE,
          codeChallengeMethod: 'S256',
          clientId: client.clientId,
          redirectUri: 'http://localhost:8080/callback',
          responseType: 'code',
          scope: 'openid offline_access',
        });

        const authResult = await service.approveAuthorizationSession({
          sessionId: authSession.id,
          userEntityRef: 'user:default/test',
        });

        const code = new URL(authResult.redirectUrl).searchParams.get('code')!;
        const exchangeParams = {
          clientId: client.clientId,
          codeVerifier: 'test-code-verifier',
          code,
          redirectUri: 'http://localhost:8080/callback',
          grantType: 'authorization_code',
        };

        const results = await Promise.allSettled([
          service.exchangeCodeForToken(exchangeParams),
          service.exchangeCodeForToken(exchangeParams),
          service.exchangeCodeForToken(exchangeParams),
        ]);

        const fulfilled = results.filter(
          (r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled',
        );
        const rejected = results.filter(
          (r): r is PromiseRejectedResult => r.status === 'rejected',
        );

        expect(fulfilled).toHaveLength(1);
        expect(fulfilled[0].value.accessToken).toBe('mock-jwt-token');
        expect(fulfilled[0].value.refreshToken).toBe('mock-refresh-token');
        expect(rejected).toHaveLength(2);
        for (const err of rejected) {
          expect(err.reason.message).toBe('Authorization code already used');
        }
        expect(mocks.tokenIssuer.issueToken).toHaveBeenCalledTimes(1);
        expect(mocks.tokenIssuer.issueIdToken).toHaveBeenCalledTimes(1);
        expect(mockOfflineAccess.issueRefreshToken).toHaveBeenCalledTimes(1);
      });
    });

    describe('refreshAccessToken', () => {
      it('should use non-default backstageTokenExpiration when refreshing an access token', async () => {
        const mockOfflineAccess = {
          refreshAccessToken: jest.fn().mockResolvedValue({
            accessToken: 'new-mock-token',
            refreshToken: 'new-mock-refresh-token',
          }),
        } as unknown as OfflineAccessService;

        const { service } = await createOidcService({
          databaseId,
          config: {
            auth: {
              backstageTokenExpiration: '2 hours',
            },
          },
          offlineAccess: mockOfflineAccess,
        });

        const tokenResult = await service.refreshAccessToken({
          refreshToken: 'mock-refresh-token',
        });

        expect(tokenResult).toEqual({
          accessToken: 'new-mock-token',
          tokenType: 'Bearer',
          expiresIn: 7200,
          refreshToken: 'new-mock-refresh-token',
        });
      });
    });

    describe('CIMD (Client ID Metadata Document) support', () => {
      const cimdClientId = 'https://example.com/oauth-metadata.json';
      const cimdMetadata: CimdClientInfo = {
        clientId: cimdClientId,
        clientName: 'CIMD Test Client',
        redirectUris: ['http://localhost:8080/callback'],
        responseTypes: ['code'],
        grantTypes: ['authorization_code'],
        scope: 'openid',
      };

      beforeEach(() => {
        mockFetchCimdMetadata.mockResolvedValue(cimdMetadata);
      });

      afterEach(() => {
        mockFetchCimdMetadata.mockReset();
      });

      const pkceCodeVerifier = 'test-code-verifier-for-pkce';
      const pkceCodeChallenge = crypto
        .createHash('sha256')
        .update(pkceCodeVerifier)
        .digest('base64url');
      const pkceParams = {
        codeChallenge: pkceCodeChallenge,
        codeChallengeMethod: 'S256' as const,
      };

      describe('verifyRevocationClient', () => {
        it('should accept allowed CIMD client IDs and reject other clients', async () => {
          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: ['https://example.com/*'],
                  allowedRedirectUriPatterns: ['*'],
                },
              },
            },
          });

          // CIMD clients are public clients and do not need a secret
          await expect(
            service.verifyRevocationClient({ clientId: cimdClientId }),
          ).resolves.toBe(true);

          // CIMD clients outside the allowed patterns are rejected
          await expect(
            service.verifyRevocationClient({
              clientId: 'https://evil.example.net/oauth-metadata.json',
            }),
          ).resolves.toBe(false);

          // Client IDs that match the full URL string but not the hostname
          // component are rejected
          await expect(
            service.verifyRevocationClient({
              clientId: 'https://other.com/.example.com/client.json',
            }),
          ).resolves.toBe(false);

          await expect(
            service.verifyRevocationClient({ clientId: 'legacy-client-id' }),
          ).resolves.toBe(false);
        });

        it('should reject CIMD client IDs when CIMD is disabled', async () => {
          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: { enabled: false },
              },
            },
          });

          await expect(
            service.verifyRevocationClient({ clientId: cimdClientId }),
          ).resolves.toBe(false);
        });

        it('should match client ID paths case-sensitively', async () => {
          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: [
                    'https://example.com/oauth-metadata.json',
                  ],
                },
              },
            },
          });

          await expect(
            service.verifyRevocationClient({
              clientId: 'https://example.com/oauth-metadata.json',
            }),
          ).resolves.toBe(true);

          for (const clientId of [
            'https://example.com/OAuth-Metadata.json',
            'https://example.com/OAUTH-METADATA.json',
          ]) {
            await expect(
              service.verifyRevocationClient({ clientId }),
            ).resolves.toBe(false);
          }
        });
      });

      describe('createAuthorizationSession with CIMD', () => {
        it('should match redirect allowlists by URL component and require explicit protocols', async () => {
          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: ['https://example.com/*'],
                  allowedRedirectUriPatterns: [
                    'https://*.example.com/callback',
                    'http://localhost:*',
                  ],
                },
              },
            },
          });
          mockFetchCimdMetadata.mockResolvedValue({
            ...cimdMetadata,
            redirectUris: [
              'https://app.example.com/callback',
              'https://other.com/.example.com/callback',
              'http://localhost:8080/other',
            ],
          });
          const params = {
            clientId: cimdClientId,
            responseType: 'code',
            codeChallenge: 'challenge',
            codeChallengeMethod: 'S256',
          };
          await expect(
            service.createAuthorizationSession({
              ...params,
              redirectUri: 'https://app.example.com/callback',
            }),
          ).resolves.toMatchObject({ clientName: cimdMetadata.clientName });
          for (const redirectUri of [
            'https://other.com/.example.com/callback',
            'http://localhost:8080/other',
          ]) {
            await expect(
              service.createAuthorizationSession({ ...params, redirectUri }),
            ).rejects.toThrow('Invalid redirect_uri');
          }

          const { service: invalidConfigService } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: ['https://example.com/*'],
                  allowedRedirectUriPatterns: ['*.example.com/callback'],
                },
              },
            },
          });
          await expect(
            invalidConfigService.createAuthorizationSession({
              ...params,
              redirectUri: 'https://app.example.com/callback',
            }),
          ).rejects.toThrow('an explicit protocol is required');
        });

        it('should match redirect URI paths case-sensitively', async () => {
          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: ['*'],
                  allowedRedirectUriPatterns: [
                    'https://app.example.com/oauth/callback',
                  ],
                },
              },
            },
          });
          mockFetchCimdMetadata.mockResolvedValue({
            ...cimdMetadata,
            redirectUris: [
              'https://app.example.com/oauth/callback',
              'https://app.example.com/OAUTH/callback',
              'https://app.example.com/OAuth/Callback',
            ],
          });
          const params = {
            clientId: cimdClientId,
            responseType: 'code',
            ...pkceParams,
          };

          await expect(
            service.createAuthorizationSession({
              ...params,
              redirectUri: 'https://app.example.com/oauth/callback',
            }),
          ).resolves.toMatchObject({ clientName: cimdMetadata.clientName });

          for (const redirectUri of [
            'https://app.example.com/OAUTH/callback',
            'https://app.example.com/OAuth/Callback',
          ]) {
            await expect(
              service.createAuthorizationSession({ ...params, redirectUri }),
            ).rejects.toThrow('Invalid redirect_uri');
          }
        });

        it('should match the literal text of wildcard path patterns case-sensitively', async () => {
          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: ['*'],
                  allowedRedirectUriPatterns: [
                    'https://app.example.com/oauth/*',
                  ],
                },
              },
            },
          });
          mockFetchCimdMetadata.mockResolvedValue({
            ...cimdMetadata,
            redirectUris: [
              'https://app.example.com/oauth/callback',
              'https://app.example.com/OAUTH/callback',
            ],
          });
          const params = {
            clientId: cimdClientId,
            responseType: 'code',
            ...pkceParams,
          };

          await expect(
            service.createAuthorizationSession({
              ...params,
              redirectUri: 'https://app.example.com/oauth/callback',
            }),
          ).resolves.toMatchObject({ clientName: cimdMetadata.clientName });

          await expect(
            service.createAuthorizationSession({
              ...params,
              redirectUri: 'https://app.example.com/OAUTH/callback',
            }),
          ).rejects.toThrow('Invalid redirect_uri');
        });

        it('should accept ChatGPT Codex client IDs with default CIMD patterns', async () => {
          const codexClientId =
            'https://chatgpt.com/oauth/codex/backstage/client.json';
          mockFetchCimdMetadata.mockResolvedValueOnce({
            ...cimdMetadata,
            clientId: codexClientId,
          });
          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: { enabled: true },
              },
            },
          });

          await expect(
            service.createAuthorizationSession({
              clientId: codexClientId,
              redirectUri: 'http://localhost:8080/callback',
              responseType: 'code',
              scope: 'openid',
              ...pkceParams,
            }),
          ).resolves.toEqual(
            expect.objectContaining({ clientName: 'CIMD Test Client' }),
          );
        });

        it('should accept the Cursor client ID with default CIMD patterns', async () => {
          const cursorClientId = 'https://cursor.com/oauth/mcp-client.json';
          mockFetchCimdMetadata.mockResolvedValueOnce({
            ...cimdMetadata,
            clientId: cursorClientId,
            redirectUris: ['http://localhost:8787/callback'],
          });
          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: { enabled: true },
              },
            },
          });

          await expect(
            service.createAuthorizationSession({
              clientId: cursorClientId,
              redirectUri: 'http://localhost:8787/callback',
              responseType: 'code',
              scope: 'openid',
              ...pkceParams,
            }),
          ).resolves.toEqual(
            expect.objectContaining({ clientName: 'CIMD Test Client' }),
          );
          expect(mockFetchCimdMetadata).toHaveBeenCalledWith({
            clientId: cursorClientId,
            validatedUrl: expect.any(URL),
            skipSsrfCheck: true,
          });
        });

        it('should accept loopback redirect URIs with default CIMD patterns', async () => {
          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: ['*'],
                },
              },
            },
          });

          const authSession = await service.createAuthorizationSession({
            clientId: cimdClientId,
            redirectUri: 'http://localhost:8080/callback',
            responseType: 'code',
            scope: 'openid',
            ...pkceParams,
          });

          expect(authSession).toEqual({
            id: expect.any(String),
            clientName: 'CIMD Test Client',
            scope: 'openid',
            redirectUri: 'http://localhost:8080/callback',
          });
        });

        it('should reject non-loopback redirect URIs with default CIMD patterns', async () => {
          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: ['*'],
                },
              },
            },
          });

          await expect(
            service.createAuthorizationSession({
              clientId: cimdClientId,
              redirectUri: 'https://example.com/callback',
              responseType: 'code',
              ...pkceParams,
            }),
          ).rejects.toThrow('Invalid redirect_uri');
        });

        it('should create authorization session for CIMD client', async () => {
          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: ['*'],
                  allowedRedirectUriPatterns: ['*'],
                },
              },
            },
          });

          const authSession = await service.createAuthorizationSession({
            clientId: cimdClientId,
            redirectUri: 'http://localhost:8080/callback',
            responseType: 'code',
            scope: 'openid',
            ...pkceParams,
          });

          expect(authSession).toEqual({
            id: expect.any(String),
            clientName: 'CIMD Test Client',
            scope: 'openid',
            redirectUri: 'http://localhost:8080/callback',
          });
          expect(mockFetchCimdMetadata).toHaveBeenCalledWith({
            clientId: cimdClientId,
            validatedUrl: expect.any(URL),
            skipSsrfCheck: false,
          });
        });

        it('should skip SSRF check for exact (non-wildcard) client_id patterns', async () => {
          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: [cimdClientId],
                  allowedRedirectUriPatterns: ['*'],
                },
              },
            },
          });

          await service.createAuthorizationSession({
            clientId: cimdClientId,
            redirectUri: 'http://localhost:8080/callback',
            responseType: 'code',
            scope: 'openid',
            ...pkceParams,
          });

          expect(mockFetchCimdMetadata).toHaveBeenCalledWith({
            clientId: cimdClientId,
            validatedUrl: expect.any(URL),
            skipSsrfCheck: true,
          });
        });

        it('should throw error when CIMD is disabled but URL client_id is provided', async () => {
          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: { enabled: false },
              },
            },
          });

          await expect(
            service.createAuthorizationSession({
              clientId: cimdClientId,
              redirectUri: 'http://localhost:8080/callback',
              responseType: 'code',
            }),
          ).rejects.toThrow('Client ID metadata documents not enabled');
        });

        it('should throw error when client_id does not match allowedClientIdPatterns', async () => {
          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: ['https://*.trusted.com/*'],
                },
              },
            },
          });

          for (const clientId of [
            cimdClientId, // https://example.com/oauth-metadata.json
            'https://example.org/.trusted.com/oauth-metadata.json',
            'https://sub.trusted.com:8443/oauth-metadata.json',
          ]) {
            await expect(
              service.createAuthorizationSession({
                clientId,
                redirectUri: 'http://localhost:8080/callback',
                responseType: 'code',
              }),
            ).rejects.toThrow('Invalid client_id');
          }
        });

        it('should accept client_id matching allowedClientIdPatterns', async () => {
          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: ['https://example.com/*'],
                },
              },
            },
          });

          const authSession = await service.createAuthorizationSession({
            clientId: cimdClientId,
            redirectUri: 'http://localhost:8080/callback',
            responseType: 'code',
            ...pkceParams,
          });

          expect(authSession).toEqual(
            expect.objectContaining({
              id: expect.any(String),
              clientName: 'CIMD Test Client',
            }),
          );
        });

        it('should allow the built-in CLI client_id when allowedClientIdPatterns is set', async () => {
          const authBaseUrl = 'https://backstage.example.com/api/auth';
          const cliClientId = `${authBaseUrl}/.well-known/oauth-client/cli.json`;

          const { service } = await createOidcService({
            databaseId,
            baseUrl: authBaseUrl,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: ['https://*.trusted.com/*'],
                },
              },
            },
          });

          mockFetchCimdMetadata.mockResolvedValue({
            clientId: cliClientId,
            clientName: 'Backstage CLI',
            redirectUris: ['http://127.0.0.1:8055/callback'],
            responseTypes: ['code'],
            grantTypes: ['authorization_code'],
          });

          const authSession = await service.createAuthorizationSession({
            clientId: cliClientId,
            redirectUri: 'http://127.0.0.1:8055/callback',
            responseType: 'code',
            ...pkceParams,
          });

          expect(authSession).toEqual(
            expect.objectContaining({
              id: expect.any(String),
              clientName: 'Backstage CLI',
            }),
          );
        });

        it('should throw error for redirect_uri not in CIMD metadata', async () => {
          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: ['*'],
                  allowedRedirectUriPatterns: ['*'],
                },
              },
            },
          });

          await expect(
            service.createAuthorizationSession({
              clientId: cimdClientId,
              redirectUri: 'http://unauthorized.com/callback',
              responseType: 'code',
            }),
          ).rejects.toThrow('not registered in client metadata');
        });

        it('should throw error when redirect_uri does not match allowedRedirectUriPatterns', async () => {
          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: ['*'],
                  allowedRedirectUriPatterns: ['https://*.example.com/*'],
                },
              },
            },
          });

          await expect(
            service.createAuthorizationSession({
              clientId: cimdClientId,
              redirectUri: 'http://localhost:8080/callback',
              responseType: 'code',
            }),
          ).rejects.toThrow('Invalid redirect_uri');

          for (const redirectUri of [
            'https://example.org/.example.com/cb',
            'https://example.net/x/.example.com/cb',
          ]) {
            mockFetchCimdMetadata.mockResolvedValue({
              ...cimdMetadata,
              redirectUris: [redirectUri],
            });
            await expect(
              service.createAuthorizationSession({
                clientId: cimdClientId,
                redirectUri,
                responseType: 'code',
              }),
            ).rejects.toThrow('Invalid redirect_uri');
          }
        });

        it('should accept loopback redirect_uri with a different port per RFC 8252', async () => {
          mockFetchCimdMetadata.mockResolvedValue({
            ...cimdMetadata,
            redirectUris: ['http://localhost/callback'],
          });

          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: ['*'],
                  allowedRedirectUriPatterns: ['*'],
                },
              },
            },
          });

          const authSession = await service.createAuthorizationSession({
            clientId: cimdClientId,
            redirectUri: 'http://localhost:60056/callback',
            responseType: 'code',
            scope: 'openid',
            ...pkceParams,
          });

          expect(authSession).toEqual({
            id: expect.any(String),
            clientName: 'CIMD Test Client',
            scope: 'openid',
            redirectUri: 'http://localhost:60056/callback',
          });
        });

        it('should reject non-loopback redirect_uri with a different port', async () => {
          mockFetchCimdMetadata.mockResolvedValue({
            ...cimdMetadata,
            redirectUris: ['https://example.com/callback'],
          });

          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: ['*'],
                  allowedRedirectUriPatterns: ['*'],
                },
              },
            },
          });

          await expect(
            service.createAuthorizationSession({
              clientId: cimdClientId,
              redirectUri: 'https://example.com:9999/callback',
              responseType: 'code',
              ...pkceParams,
            }),
          ).rejects.toThrow('not registered in client metadata');
        });

        it('should accept IPv6 loopback redirect_uri with a different port per RFC 8252', async () => {
          mockFetchCimdMetadata.mockResolvedValue({
            ...cimdMetadata,
            redirectUris: ['http://[::1]/callback'],
          });

          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: ['*'],
                  allowedRedirectUriPatterns: [
                    'http://[::1]:*/*',
                    'http://[::1]/*',
                  ],
                },
              },
            },
          });

          const authSession = await service.createAuthorizationSession({
            clientId: cimdClientId,
            redirectUri: 'http://[::1]:54321/callback',
            responseType: 'code',
            scope: 'openid',
            ...pkceParams,
          });

          expect(authSession).toEqual({
            id: expect.any(String),
            clientName: 'CIMD Test Client',
            scope: 'openid',
            redirectUri: 'http://[::1]:54321/callback',
          });
        });

        it('should accept 127.0.0.1 loopback redirect_uri with a different port per RFC 8252', async () => {
          mockFetchCimdMetadata.mockResolvedValue({
            ...cimdMetadata,
            redirectUris: ['http://127.0.0.1/callback'],
          });

          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: ['*'],
                  allowedRedirectUriPatterns: [
                    'http://127.0.0.1:*/*',
                    'http://127.0.0.1/*',
                  ],
                },
              },
            },
          });

          const authSession = await service.createAuthorizationSession({
            clientId: cimdClientId,
            redirectUri: 'http://127.0.0.1:54321/callback',
            responseType: 'code',
            scope: 'openid',
            ...pkceParams,
          });

          expect(authSession).toEqual({
            id: expect.any(String),
            clientName: 'CIMD Test Client',
            scope: 'openid',
            redirectUri: 'http://127.0.0.1:54321/callback',
          });
        });

        it('should reject redirect_uri when CIMD metadata uses wildcard patterns', async () => {
          mockFetchCimdMetadata.mockResolvedValue({
            ...cimdMetadata,
            redirectUris: ['http://localhost:*/callback'],
          });

          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: ['*'],
                  allowedRedirectUriPatterns: ['http://localhost:*/*'],
                },
              },
            },
          });

          await expect(
            service.createAuthorizationSession({
              clientId: cimdClientId,
              redirectUri: 'http://localhost:8080/callback',
              responseType: 'code',
              ...pkceParams,
            }),
          ).rejects.toThrow('not registered in client metadata');
        });

        it('should reject redirect_uri not exactly matching CIMD metadata', async () => {
          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: ['*'],
                  allowedRedirectUriPatterns: ['http://localhost:*/*'],
                },
              },
            },
          });

          await expect(
            service.createAuthorizationSession({
              clientId: cimdClientId,
              redirectUri: 'http://localhost:8080/other-path',
              responseType: 'code',
              ...pkceParams,
            }),
          ).rejects.toThrow('not registered in client metadata');
        });

        it('should require PKCE for CIMD clients', async () => {
          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: ['*'],
                  allowedRedirectUriPatterns: ['*'],
                },
              },
            },
          });

          await expect(
            service.createAuthorizationSession({
              clientId: cimdClientId,
              redirectUri: 'http://localhost:8080/callback',
              responseType: 'code',
            }),
          ).rejects.toThrow('PKCE is required for this client');
        });
      });

      describe('getAuthorizationSession with CIMD', () => {
        it('should return session details for CIMD client', async () => {
          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: ['*'],
                  allowedRedirectUriPatterns: ['*'],
                },
              },
            },
          });

          const authSession = await service.createAuthorizationSession({
            clientId: cimdClientId,
            redirectUri: 'http://localhost:8080/callback',
            responseType: 'code',
            scope: 'openid',
            state: 'test-state',
            ...pkceParams,
          });

          const details = await service.getAuthorizationSession({
            sessionId: authSession.id,
          });

          expect(details).toEqual(
            expect.objectContaining({
              id: authSession.id,
              clientId: cimdClientId,
              clientName: 'CIMD Test Client',
              redirectUri: 'http://localhost:8080/callback',
              scope: 'openid',
              state: 'test-state',
            }),
          );
        });
      });

      describe('full CIMD authorization flow', () => {
        it('should complete full authorization flow for CIMD client', async () => {
          const { service, mocks } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: ['*'],
                  allowedRedirectUriPatterns: ['*'],
                },
              },
            },
          });
          const mockToken = 'mock-jwt-token';
          mocks.tokenIssuer.issueToken.mockResolvedValue({ token: mockToken });

          const authSession = await service.createAuthorizationSession({
            clientId: cimdClientId,
            redirectUri: 'http://localhost:8080/callback',
            responseType: 'code',
            scope: 'openid',
            ...pkceParams,
          });

          const approveResult = await service.approveAuthorizationSession({
            sessionId: authSession.id,
            userEntityRef: 'user:default/test',
          });

          expect(approveResult.redirectUrl).toMatch(
            /^http:\/\/localhost:8080\/callback\?code=.+$/,
          );

          const code = new URL(approveResult.redirectUrl).searchParams.get(
            'code',
          )!;
          const tokenResult = await service.exchangeCodeForToken({
            clientId: cimdClientId,
            code,
            redirectUri: 'http://localhost:8080/callback',
            grantType: 'authorization_code',
            codeVerifier: pkceCodeVerifier,
          });

          expect(tokenResult).toEqual({
            accessToken: mockToken,
            tokenType: 'Bearer',
            expiresIn: 3600,
            idToken: 'mock-id-token',
            scope: 'openid',
          });
        });

        it('should complete CIMD flow with PKCE', async () => {
          const { service, mocks } = await createOidcService({
            databaseId,
            config: {
              auth: {
                clientIdMetadataDocuments: {
                  enabled: true,
                  allowedClientIdPatterns: ['*'],
                  allowedRedirectUriPatterns: ['*'],
                },
              },
            },
          });
          const mockToken = 'mock-jwt-token';
          mocks.tokenIssuer.issueToken.mockResolvedValue({ token: mockToken });

          const codeVerifier = 'test-code-verifier-for-pkce';
          const codeChallenge = crypto
            .createHash('sha256')
            .update(codeVerifier)
            .digest('base64url');

          // Create authorization session with PKCE
          const authSession = await service.createAuthorizationSession({
            clientId: cimdClientId,
            redirectUri: 'http://localhost:8080/callback',
            responseType: 'code',
            codeChallenge,
            codeChallengeMethod: 'S256',
          });

          // Approve the session
          const approveResult = await service.approveAuthorizationSession({
            sessionId: authSession.id,
            userEntityRef: 'user:default/test',
          });

          // Exchange code for token with verifier
          const code = new URL(approveResult.redirectUrl).searchParams.get(
            'code',
          )!;
          const tokenResult = await service.exchangeCodeForToken({
            clientId: cimdClientId,
            code,
            redirectUri: 'http://localhost:8080/callback',
            grantType: 'authorization_code',
            codeVerifier,
          });

          expect(tokenResult.accessToken).toBe(mockToken);
        });
      });
    });

    describe('static clients', () => {
      const redirectUri = 'https://integration.example.com/callback';
      const staticClientsConfig = {
        auth: {
          staticClients: [
            {
              clientId: 'confidential-client',
              clientName: 'Confidential Client',
              clientSecret: 'super-secret',
              redirectUris: [redirectUri],
            },
            { clientId: 'public-client', redirectUris: [redirectUri] },
          ],
        },
      };

      const codeVerifier = 'static-client-code-verifier-for-pkce';
      const codeChallenge = crypto
        .createHash('sha256')
        .update(codeVerifier)
        .digest('base64url');

      async function createCode(
        service: OidcService,
        clientId: string,
        extra: { codeChallenge?: string; codeChallengeMethod?: string } = {},
      ) {
        const authSession = await service.createAuthorizationSession({
          clientId,
          redirectUri,
          responseType: 'code',
          scope: 'openid',
          codeChallenge,
          codeChallengeMethod: 'S256',
          ...extra,
        });
        const { redirectUrl } = await service.approveAuthorizationSession({
          sessionId: authSession.id,
          userEntityRef: 'user:default/test',
        });
        return new URL(redirectUrl).searchParams.get('code')!;
      }

      it('should authorize and authenticate confidential static clients', async () => {
        const { service, mocks } = await createOidcService({
          databaseId,
          config: staticClientsConfig,
        });
        mocks.tokenIssuer.issueToken.mockResolvedValue({ token: 'token' });

        const config = await service.getConfiguration();
        expect(config.token_endpoint_auth_methods_supported).toEqual([
          'client_secret_basic',
          'client_secret_post',
          'none',
        ]);
        expect(config.revocation_endpoint).toBe(
          'http://mock-base-url/v1/revoke',
        );

        await expect(
          service.createAuthorizationSession({
            clientId: 'confidential-client',
            redirectUri: 'https://integration.example.com/other',
            responseType: 'code',
          }),
        ).rejects.toThrow('Invalid redirect_uri');

        await expect(
          service.verifyClientCredentials({
            clientId: 'confidential-client',
            clientSecret: 'wrong',
          }),
        ).resolves.toBe(false);
        await expect(
          service.verifyClientCredentials({
            clientId: 'confidential-client',
            clientSecret: 'super-secret',
          }),
        ).resolves.toBe(true);
        await expect(
          service.verifyRevocationClient({ clientId: 'confidential-client' }),
        ).resolves.toBe(false);

        const unauthenticatedCode = await createCode(
          service,
          'confidential-client',
        );
        await expect(
          service.exchangeCodeForToken({
            code: unauthenticatedCode,
            redirectUri,
            grantType: 'authorization_code',
          }),
        ).rejects.toThrow('Client authentication required');

        const code = await createCode(service, 'confidential-client');
        await expect(
          service.exchangeCodeForToken({
            code,
            redirectUri,
            grantType: 'authorization_code',
            authenticatedClientId: 'confidential-client',
            codeVerifier,
          }),
        ).resolves.toEqual(expect.objectContaining({ accessToken: 'token' }));
      });

      it.each(['public-client', 'confidential-client'])(
        'should require PKCE for static client %s',
        async clientId => {
          const { service } = await createOidcService({
            databaseId,
            config: staticClientsConfig,
          });

          await expect(
            service.createAuthorizationSession({
              clientId,
              redirectUri,
              responseType: 'code',
            }),
          ).rejects.toThrow('PKCE is required for this client');

          const authSession = await service.createAuthorizationSession({
            clientId,
            redirectUri,
            responseType: 'code',
            codeChallenge: 'challenge',
            codeChallengeMethod: 'S256',
          });
          expect(authSession.clientName).toBe(
            clientId === 'public-client' ? clientId : 'Confidential Client',
          );

          await expect(
            service.verifyRevocationClient({ clientId: 'public-client' }),
          ).resolves.toBe(true);
        },
      );

      describe('with requirePkce disabled', () => {
        const noPkceConfig = {
          auth: {
            staticClients: [
              {
                clientId: 'no-pkce-client',
                clientSecret: 'super-secret',
                requirePkce: false,
                redirectUris: [redirectUri],
              },
            ],
          },
        };

        it('should exchange a code created without a challenge for an authenticated client', async () => {
          const { service, mocks } = await createOidcService({
            databaseId,
            config: noPkceConfig,
          });
          mocks.tokenIssuer.issueToken.mockResolvedValue({ token: 'token' });

          const code = await createCode(service, 'no-pkce-client', {
            codeChallenge: undefined,
            codeChallengeMethod: undefined,
          });

          await expect(
            service.exchangeCodeForToken({
              code,
              redirectUri,
              grantType: 'authorization_code',
            }),
          ).rejects.toThrow('Client authentication required');

          const secondCode = await createCode(service, 'no-pkce-client', {
            codeChallenge: undefined,
            codeChallengeMethod: undefined,
          });
          await expect(
            service.exchangeCodeForToken({
              code: secondCode,
              redirectUri,
              grantType: 'authorization_code',
              authenticatedClientId: 'no-pkce-client',
            }),
          ).resolves.toEqual(expect.objectContaining({ accessToken: 'token' }));
        });

        it('should still verify a challenge that is sent', async () => {
          const { service, mocks } = await createOidcService({
            databaseId,
            config: noPkceConfig,
          });
          mocks.tokenIssuer.issueToken.mockResolvedValue({ token: 'token' });

          await expect(
            service.createAuthorizationSession({
              clientId: 'no-pkce-client',
              redirectUri,
              responseType: 'code',
              codeChallenge,
              codeChallengeMethod: 'plain',
            }),
          ).rejects.toThrow('Invalid code_challenge_method');

          const code = await createCode(service, 'no-pkce-client');
          await expect(
            service.exchangeCodeForToken({
              code,
              redirectUri,
              grantType: 'authorization_code',
              authenticatedClientId: 'no-pkce-client',
            }),
          ).rejects.toThrow('Code verifier required for PKCE');

          const secondCode = await createCode(service, 'no-pkce-client');
          await expect(
            service.exchangeCodeForToken({
              code: secondCode,
              redirectUri,
              grantType: 'authorization_code',
              authenticatedClientId: 'no-pkce-client',
              codeVerifier: 'wrong',
            }),
          ).rejects.toThrow('Invalid code verifier');
        });

        it('should not let other clients skip PKCE', async () => {
          const { service } = await createOidcService({
            databaseId,
            config: {
              auth: {
                staticClients: [
                  ...noPkceConfig.auth.staticClients,
                  {
                    clientId: 'default-client',
                    clientSecret: 'other-secret',
                    redirectUris: [redirectUri],
                  },
                ],
              },
            },
          });

          await expect(
            service.createAuthorizationSession({
              clientId: 'default-client',
              redirectUri,
              responseType: 'code',
            }),
          ).rejects.toThrow('PKCE is required for this client');
        });
      });
    });
  });

  describe('static client validation', () => {
    it.each([
      [
        [
          {
            clientId: 'https://example.com/client.json',
            redirectUris: ['a:b'],
          },
        ],
        'client IDs must not be URLs',
      ],
      [
        [
          { clientId: 'dup', redirectUris: ['https://example.com/cb'] },
          { clientId: 'dup', redirectUris: ['https://example.com/cb'] },
        ],
        "Duplicate client ID 'dup'",
      ],
      [
        [{ clientId: 'backstage', redirectUris: ['https://example.com/cb'] }],
        'reserved for Backstage access tokens',
      ],
      [
        [{ clientId: 'empty', redirectUris: [] }],
        'must have at least one redirect URI',
      ],
      [
        [{ clientId: 'invalid', redirectUris: ['/relative'] }],
        "Invalid redirect URI '/relative'",
      ],
      [
        [
          {
            clientId: 'public',
            requirePkce: false,
            redirectUris: ['https://example.com/cb'],
          },
        ],
        'can only set requirePkce to false when it has a clientSecret',
      ],
    ])('should reject invalid config %#', async (clients, message) => {
      await expect(
        createOidcService({ config: { auth: { staticClients: clients } } }),
      ).rejects.toThrow(message);
    });
  });
});
