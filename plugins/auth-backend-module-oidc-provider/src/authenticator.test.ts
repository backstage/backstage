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
import {
  OAuthAuthenticatorAuthenticateInput,
  OAuthAuthenticatorRefreshInput,
  OAuthAuthenticatorStartInput,
  OAuthState,
  decodeOAuthState,
  encodeOAuthState,
} from '@backstage/plugin-auth-node';
import { oidcAuthenticator } from './authenticator';
import { setupServer } from 'msw/node';
import { registerMswTestHooks } from '@backstage/backend-test-utils';
import { ConfigReader } from '@backstage/config';
import { JWK, SignJWT, exportJWK, generateKeyPair } from 'jose';
import { http, HttpResponse } from 'msw';
import express from 'express';
import { custom, TokenSet } from 'openid-client';

describe('oidcAuthenticator', () => {
  let implementation: any;
  let oauthState: OAuthState;
  let nonce: string;
  let idToken: string;
  let publicKey: JWK;
  const revokedTokenMap: Record<string, boolean> = {};

  const mswServer = setupServer();
  registerMswTestHooks(mswServer);

  const issuerMetadata = {
    issuer: 'https://oidc.test',
    authorization_endpoint: 'https://oidc.test/oauth2/authorize',
    token_endpoint: 'https://oidc.test/oauth2/token',
    revocation_endpoint: 'https://oidc.test/oauth2/revoke_token',
    userinfo_endpoint: 'https://oidc.test/idp/userinfo.openid',
    introspection_endpoint: 'https://oidc.test/introspect.oauth2',
    jwks_uri: 'https://oidc.test/jwks.json',
    scopes_supported: [
      'openid',
      'offline_access',
      'oidc:request-audience',
      'username',
      'groups',
    ],
    claims_supported: ['email', 'username', 'groups', 'additionalClaims'],
    response_types_supported: ['code'],
    id_token_signing_alg_values_supported: ['RS256', 'RS512', 'HS256'],
    token_endpoint_auth_signing_alg_values_supported: [
      'RS256',
      'RS512',
      'HS256',
    ],
    request_object_signing_alg_values_supported: ['RS256', 'RS512', 'HS256'],
  };

  function createAuthenticatorResult(emailVerified?: boolean) {
    return {
      fullProfile: {
        tokenset: new TokenSet(),
        userinfo: {
          sub: 'test',
          name: 'Alice Adams',
          email: 'alice@test.com',
          picture: 'http://testPictureUrl/photo.jpg',
          ...(emailVerified === undefined
            ? {}
            : { email_verified: emailVerified }),
        },
      },
      session: {
        accessToken: 'accessToken',
        tokenType: 'bearer',
        scope: 'openid profile email',
      },
    };
  }

  describe('#defaultProfileTransform', () => {
    const resolverContext = {} as Parameters<
      typeof oidcAuthenticator.defaultProfileTransform
    >[1];

    it('includes an email that the identity provider verified', async () => {
      await expect(
        oidcAuthenticator.defaultProfileTransform(
          createAuthenticatorResult(true),
          resolverContext,
        ),
      ).resolves.toEqual({
        profile: {
          displayName: 'Alice Adams',
          email: 'alice@test.com',
          picture: 'http://testPictureUrl/photo.jpg',
        },
      });
    });

    it('omits an email that the identity provider did not verify', async () => {
      await expect(
        oidcAuthenticator.defaultProfileTransform(
          createAuthenticatorResult(false),
          resolverContext,
        ),
      ).resolves.toEqual({
        profile: {
          displayName: 'Alice Adams',
          picture: 'http://testPictureUrl/photo.jpg',
        },
      });
    });

    it('omits an email without a verification claim', async () => {
      await expect(
        oidcAuthenticator.defaultProfileTransform(
          createAuthenticatorResult(),
          resolverContext,
        ),
      ).resolves.toEqual({
        profile: {
          displayName: 'Alice Adams',
          picture: 'http://testPictureUrl/photo.jpg',
        },
      });
    });
  });

  beforeEach(() => {
    mswServer.use(
      http.get('https://oidc.test/.well-known/openid-configuration', () =>
        HttpResponse.json(issuerMetadata),
      ),
      http.get('https://oidc.test/jwks.json', async () =>
        HttpResponse.json({ keys: [{ ...publicKey }] }),
      ),
      http.get('https://oidc.test/oauth2/authorize', async ({ request }) => {
        nonce =
          new URL(request.url).searchParams.get('nonce') ??
          'nonceGeneratedByAuthServer';
        return HttpResponse.text('');
      }),
      http.post('https://oidc.test/oauth2/token', async ({ request }) => {
        const formBody = new URLSearchParams(await request.text());
        if (
          formBody.get('grant_type') === 'refresh_token' &&
          revokedTokenMap[formBody.get('refresh_token') as string]
        ) {
          return HttpResponse.json({});
        }

        const keyPair = await generateKeyPair('RS256', { extractable: true });
        const privateKey = await exportJWK(keyPair.privateKey);
        publicKey = await exportJWK(keyPair.publicKey);
        publicKey.alg = privateKey.alg = 'RS256';

        idToken = await new SignJWT({
          sub: 'test',
          iss: 'https://oidc.test',
          iat: Date.now(),
          aud: 'clientId',
          exp: Date.now() + 10000,
          nonce,
        })
          .setProtectedHeader({ alg: privateKey.alg, kid: privateKey.kid })
          .sign(keyPair.privateKey);

        return request.headers.get('Authorization')
          ? HttpResponse.json({
              access_token: 'accessToken',
              id_token: idToken,
              refresh_token: 'refreshToken',
              scope: 'testScope',
              expires_in: 3600,
            })
          : new HttpResponse(null, { status: 401 });
      }),
      http.get('https://oidc.test/idp/userinfo.openid', async () =>
        HttpResponse.json({
          sub: 'test',
          name: 'Alice Adams',
          given_name: 'Alice',
          family_name: 'Adams',
          email: 'alice@test.com',
          picture: 'http://testPictureUrl/photo.jpg',
        }),
      ),
      http.post(
        'https://oidc.test/oauth2/revoke_token',
        async ({ request }) => {
          const formBody = new URLSearchParams(await request.text());
          revokedTokenMap[formBody.get('token') as string] = true;
          return new HttpResponse(null, { status: 200 });
        },
      ),
    );

    implementation = oidcAuthenticator.initialize({
      callbackUrl: 'https://backstage.test/callback',
      config: new ConfigReader({
        metadataUrl: 'https://oidc.test/.well-known/openid-configuration',
        clientId: 'clientId',
        clientSecret: 'clientSecret',
      }),
    });

    oauthState = {
      nonce: 'nonce',
      env: 'env',
    };
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('timeout configuration', () => {
    const TEST_URL = new URL('https://test.com');

    it('should use default timeout when no timeout is configured', async () => {
      const { promise } = oidcAuthenticator.initialize({
        callbackUrl: 'https://backstage.test/callback',
        config: new ConfigReader({
          metadataUrl: 'https://oidc.test/.well-known/openid-configuration',
          clientId: 'clientId',
          clientSecret: 'clientSecret',
        }),
      });
      const { client } = await promise;

      const timeout = client[custom.http_options](TEST_URL, {}).timeout;

      // Check if the HTTP timeout is set to the default value
      expect(timeout).toBeDefined();
      expect(timeout).toBe(10000);
    });

    it('should use configured timeout when provided in the config', async () => {
      const { promise } = oidcAuthenticator.initialize({
        callbackUrl: 'https://backstage.test/callback',
        config: new ConfigReader({
          metadataUrl: 'https://oidc.test/.well-known/openid-configuration',
          clientId: 'clientId',
          clientSecret: 'clientSecret',
          timeout: {
            seconds: 30,
          },
        }),
      });
      const { client } = await promise;

      const timeout = client[custom.http_options](TEST_URL, {}).timeout;

      // Check if the HTTP timeout is set to the configured value (30 seconds)
      expect(timeout).toBeDefined();
      expect(timeout).toBe(30000);
    });

    it('should handle invalid timeout configuration gracefully', async () => {
      expect(() => {
        oidcAuthenticator.initialize({
          callbackUrl: 'https://backstage.test/callback',
          config: new ConfigReader({
            metadataUrl: 'https://oidc.test/.well-known/openid-configuration',
            clientId: 'clientId',
            clientSecret: 'clientSecret',
            timeout: 123, // Invalid: should be a duration object
          }),
        });
      }).toThrow();

      expect(() => {
        oidcAuthenticator.initialize({
          callbackUrl: 'https://backstage.test/callback',
          config: new ConfigReader({
            metadataUrl: 'https://oidc.test/.well-known/openid-configuration',
            clientId: 'clientId',
            clientSecret: 'clientSecret',
            timeout: {
              invalid: 'value',
            },
          }),
        });
      }).toThrow();
    });
  });

  describe('#start', () => {
    let fakeSession: Record<string, any>;
    let startRequest: OAuthAuthenticatorStartInput;

    beforeEach(() => {
      fakeSession = {};
      startRequest = {
        state: encodeOAuthState(oauthState),
        req: {
          method: 'GET',
          url: 'test',
          session: fakeSession,
        },
      } as unknown as OAuthAuthenticatorStartInput;
    });

    it('redirects to authorization endpoint returned from OIDC metadata endpoint', async () => {
      const startResponse = await oidcAuthenticator.start(
        startRequest,
        implementation,
      );
      const url = new URL(startResponse.url);

      expect(url.protocol).toBe('https:');
      expect(url.hostname).toBe('oidc.test');
      expect(url.pathname).toBe('/oauth2/authorize');
    });

    it('initiates authorization code grant', async () => {
      const startResponse = await oidcAuthenticator.start(
        startRequest,
        implementation,
      );
      const { searchParams } = new URL(startResponse.url);

      expect(searchParams.get('response_type')).toBe('code');
    });

    it('passes custom start URL search parameters', async () => {
      const customImplementation = oidcAuthenticator.initialize({
        callbackUrl: 'https://backstage.test/callback',
        config: new ConfigReader({
          metadataUrl: 'https://oidc.test/.well-known/openid-configuration',
          clientId: 'clientId123',
          clientSecret: 'clientSecret',
          startUrlSearchParams: {
            foo: '1',
            bar: '2',
          },
        }),
      });

      const startResponse = await oidcAuthenticator.start(
        startRequest,
        customImplementation,
      );

      const { searchParams } = new URL(startResponse.url);

      expect(searchParams.get('foo')).toBe('1');
      expect(searchParams.get('bar')).toBe('2');
    });

    it('does not override the core start URL search parameters with custom ones', async () => {
      const customImplementation = oidcAuthenticator.initialize({
        callbackUrl: 'https://backstage.test/callback',
        config: new ConfigReader({
          metadataUrl: 'https://oidc.test/.well-known/openid-configuration',
          clientId: 'clientId123',
          clientSecret: 'clientSecret',
          startUrlSearchParams: {
            foo: '1',
            prompt: 'customPrompt',
            scope: 'customScope',
            state: 'customState',
            nonce: 'customNonce',
          },
        }),
      });

      const startResponse = await oidcAuthenticator.start(
        startRequest,
        customImplementation,
      );

      const { searchParams } = new URL(startResponse.url);

      expect(searchParams.get('foo')).toBe('1');
      expect(searchParams.get('scope')).not.toBe('customScope');
      expect(searchParams.get('state')).not.toBe('customState');
      expect(searchParams.get('nonce')).not.toBe('customNonce');
      expect(searchParams.get('prompt')).not.toBe('customPrompt');
    });

    it('passes a nonce', async () => {
      const startResponse = await oidcAuthenticator.start(
        startRequest,
        implementation,
      );
      const { searchParams } = new URL(startResponse.url);
      expect(searchParams.get('nonce')).not.toBeNull();
    });

    it('passes client ID from config', async () => {
      const startResponse = await oidcAuthenticator.start(
        startRequest,
        implementation,
      );
      const { searchParams } = new URL(startResponse.url);

      expect(searchParams.get('client_id')).toBe('clientId');
    });

    it('passes callback URL from config', async () => {
      const startResponse = await oidcAuthenticator.start(
        startRequest,
        implementation,
      );
      const { searchParams } = new URL(startResponse.url);

      expect(searchParams.get('redirect_uri')).toBe(
        'https://backstage.test/callback',
      );
    });

    it('generates PKCE challenge', async () => {
      const startResponse = await oidcAuthenticator.start(
        startRequest,
        implementation,
      );
      const { searchParams } = new URL(startResponse.url);

      expect(searchParams.get('code_challenge_method')).toBe('S256');
      expect(searchParams.get('code_challenge')).not.toBeNull();
    });

    it('stores PKCE verifier in session', async () => {
      await oidcAuthenticator.start(startRequest, implementation);
      expect(fakeSession['oidc:oidc.test'].code_verifier).toBeDefined();
    });

    it('encodes OAuth state in query param', async () => {
      const startResponse = await oidcAuthenticator.start(
        startRequest,
        implementation,
      );
      const { searchParams } = new URL(startResponse.url);
      const stateParam = searchParams.get('state');
      const decodedState = decodeOAuthState(stateParam!);

      expect(decodedState).toMatchObject(oauthState);
    });

    it('fails when request has no session', async () => {
      return expect(
        oidcAuthenticator.start(
          {
            state: encodeOAuthState(oauthState),
            req: {
              method: 'GET',
              url: 'test',
            },
          } as unknown as OAuthAuthenticatorStartInput,
          implementation,
        ),
      ).rejects.toThrow('authentication requires session support');
    });
  });

  describe('#authenticate', () => {
    let handlerRequest: OAuthAuthenticatorAuthenticateInput;

    beforeEach(() => {
      handlerRequest = {
        req: {
          method: 'GET',
          url: `https://test?code=authorization_code&state=${encodeOAuthState(
            oauthState,
          )}`,
          session: {
            'oidc:oidc.test': {
              state: encodeOAuthState(oauthState),
            },
          },
        } as unknown as express.Request,
      };
    });

    it('exchanges authorization code for access token', async () => {
      const authenticatorResult = await oidcAuthenticator.authenticate(
        handlerRequest,
        implementation,
      );
      const accessToken = authenticatorResult.session.accessToken;

      expect(accessToken).toEqual('accessToken');
    });

    it('exchanges authorization code for refresh token', async () => {
      const authenticatorResult = await oidcAuthenticator.authenticate(
        handlerRequest,
        implementation,
      );
      const refreshToken = authenticatorResult.session.refreshToken;

      expect(refreshToken).toEqual('refreshToken');
    });

    it('returns granted scope', async () => {
      const authenticatorResult = await oidcAuthenticator.authenticate(
        handlerRequest,
        implementation,
      );
      const responseScope = authenticatorResult.session.scope;

      expect(responseScope).toEqual('testScope');
    });

    it('returns a default session.tokentype field', async () => {
      const authenticatorResult = await oidcAuthenticator.authenticate(
        handlerRequest,
        implementation,
      );
      const tokenType = authenticatorResult.session.tokenType;

      expect(tokenType).toEqual('bearer');
    });

    it('returns picture and email', async () => {
      const authenticatorResult = await oidcAuthenticator.authenticate(
        handlerRequest,
        implementation,
      );

      expect(authenticatorResult).toMatchObject({
        fullProfile: {
          userinfo: {
            email: 'alice@test.com',
            picture: 'http://testPictureUrl/photo.jpg',
            name: 'Alice Adams',
          },
        },
      });
    });

    it('returns idToken', async () => {
      const authenticatorResult = await oidcAuthenticator.authenticate(
        handlerRequest,
        implementation,
      );

      expect(authenticatorResult).toMatchObject({
        session: {
          idToken,
        },
      });
      expect(
        Math.abs(authenticatorResult.session.expiresInSeconds! - 3600),
      ).toBeLessThan(5);
    });

    it('fails without authorization code', async () => {
      handlerRequest.req.url = 'https://test.com';
      return expect(
        oidcAuthenticator.authenticate(handlerRequest, implementation),
      ).rejects.toThrow('Unexpected redirect');
    });

    it('fails without oauth state', async () => {
      return expect(
        oidcAuthenticator.authenticate(
          {
            req: {
              method: 'GET',
              url: `https://test?code=authorization_code}`,
              session: {
                ['oidc:pinniped.test']: {
                  state: { handle: 'sessionid', code_verifier: 'foo' },
                },
              },
            } as unknown as express.Request,
          },
          implementation,
        ),
      ).rejects.toThrow(
        'Authentication failed, did not find expected authorization request details in session, req.session["oidc:oidc.test"] is undefined',
      );
    });

    it('fails when request has no session', async () => {
      return expect(
        oidcAuthenticator.authenticate(
          {
            req: {
              method: 'GET',
              url: 'https://test.com',
            } as unknown as express.Request,
          },
          implementation,
        ),
      ).rejects.toThrow('authentication requires session support');
    });
  });

  describe('#refresh', () => {
    let refreshRequest: OAuthAuthenticatorRefreshInput;

    beforeEach(() => {
      refreshRequest = {
        scope: '',
        refreshToken: 'otherRefreshToken',
        req: {} as express.Request,
      };
    });

    it('gets new refresh token', async () => {
      const refreshResponse = await oidcAuthenticator.refresh(
        refreshRequest,
        implementation,
      );

      expect(refreshResponse.session.refreshToken).toBe('refreshToken');
    });

    it('gets access token', async () => {
      const refreshResponse = await oidcAuthenticator.refresh(
        refreshRequest,
        implementation,
      );

      expect(refreshResponse.session.accessToken).toBe('accessToken');
    });

    it('gets id token', async () => {
      const refreshResponse = await oidcAuthenticator.refresh(
        refreshRequest,
        implementation,
      );

      expect(refreshResponse.session.idToken).toBe(idToken);
    });
  });

  describe('#logout', () => {
    it('should revoke refreshToken', async () => {
      const refreshToken = 'revokeRefreshToken';
      const refreshRequest = {
        scope: '',
        refreshToken,
        req: {} as express.Request,
      };
      const logoutRequest = {
        refreshToken,
        req: {} as express.Request,
      };

      await oidcAuthenticator.logout?.(logoutRequest, implementation);

      const refreshResponse = oidcAuthenticator.refresh(
        refreshRequest,
        implementation,
      );

      await expect(refreshResponse).rejects.toEqual(
        new Error('Refresh failed'),
      );
    });

    it('should not revoke refreshToken when issuer revocation_endpoint is undefined', async () => {
      const refreshToken = 'revokeRefreshToken2';
      const refreshRequest = {
        scope: 'testScope',
        refreshToken,
        req: {} as express.Request,
      };
      const logoutRequest = {
        refreshToken,
        req: {} as express.Request,
      };

      // override .well-known endpoint response, set revocation_endpoint to undefined
      mswServer.use(
        http.get('https://oidc.test/.well-known/openid-configuration', () =>
          HttpResponse.json({
            ...issuerMetadata,
            revocation_endpoint: undefined,
          }),
        ),
      );

      const newImplementation = oidcAuthenticator.initialize({
        callbackUrl: 'https://backstage.test/callback',
        config: new ConfigReader({
          metadataUrl: 'https://oidc.test/.well-known/openid-configuration',
          clientId: 'clientId',
          clientSecret: 'clientSecret',
        }),
      });

      await oidcAuthenticator.logout?.(logoutRequest, newImplementation);

      const refreshResponse = await oidcAuthenticator.refresh(
        refreshRequest,
        newImplementation,
      );

      expect(refreshResponse.session.refreshToken).toBe('refreshToken');
    });
  });

  describe('discovery failure', () => {
    it('retries a failed discovery on the next request', async () => {
      // Let the discovery started by the outer beforeEach settle first
      await implementation.promise;

      let discoveryAvailable = false;
      let discoveryRequests = 0;
      mswServer.use(
        http.get('https://oidc.test/.well-known/openid-configuration', () => {
          discoveryRequests += 1;
          return discoveryAvailable
            ? HttpResponse.json(issuerMetadata)
            : new HttpResponse(null, { status: 503 });
        }),
      );

      const ctx = oidcAuthenticator.initialize({
        callbackUrl: 'https://backstage.test/callback',
        config: new ConfigReader({
          metadataUrl: 'https://oidc.test/.well-known/openid-configuration',
          clientId: 'clientId',
          clientSecret: 'clientSecret',
        }),
      });
      const startRequest = {
        state: encodeOAuthState(oauthState),
        req: {
          method: 'GET',
          url: 'test',
          session: {},
        },
      } as unknown as OAuthAuthenticatorStartInput;

      // The request shares the discovery started by initialize
      await expect(oidcAuthenticator.start(startRequest, ctx)).rejects.toThrow(
        'expected 200 OK, got: 503 Service Unavailable',
      );
      expect(discoveryRequests).toBe(1);

      // The failure is not kept, so the next request runs discovery again
      await expect(
        oidcAuthenticator.logout?.(
          { refreshToken: 'refreshToken', req: {} as express.Request },
          ctx,
        ),
      ).rejects.toThrow('expected 200 OK, got: 503 Service Unavailable');
      expect(discoveryRequests).toBe(2);

      // Once the provider is back, concurrent requests share one discovery
      discoveryAvailable = true;
      const startResponses = await Promise.all([
        oidcAuthenticator.start(startRequest, ctx),
        oidcAuthenticator.start(startRequest, ctx),
      ]);
      for (const startResponse of startResponses) {
        const url = new URL(startResponse.url);
        expect(url.hostname).toBe('oidc.test');
        expect(url.pathname).toBe('/oauth2/authorize');
      }
      expect(discoveryRequests).toBe(3);

      // A successful discovery stays cached
      await oidcAuthenticator.start(startRequest, ctx);
      expect(discoveryRequests).toBe(3);
    });
  });
});
