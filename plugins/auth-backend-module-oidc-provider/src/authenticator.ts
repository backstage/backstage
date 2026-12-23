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

import crypto from 'node:crypto';
import {
  ClientSecretBasic,
  ClientSecretPost,
  None,
  TokenEndpointResponse,
  UserInfoResponse,
  allowInsecureRequests,
  authorizationCodeGrant,
  buildAuthorizationUrl,
  calculatePKCECodeChallenge,
  discovery,
  fetchUserInfo,
  randomPKCECodeVerifier,
  refreshTokenGrant,
  skipSubjectCheck,
  tokenRevocation,
} from 'openid-client';
import {
  createOAuthAuthenticator,
  OAuthAuthenticatorResult,
} from '@backstage/plugin-auth-node';
import { durationToMilliseconds } from '@backstage/types';
import { readDurationFromConfig } from '@backstage/config';
import { Request } from 'express';

const HTTP_OPTION_TIMEOUT_SECONDS = 10;

type OidcSessionData = {
  state?: string;
  nonce?: string;
  code_verifier?: string;
};

function isLocalHttpIssuer(issuerUrl: URL): boolean {
  if (issuerUrl.protocol !== 'http:') {
    return false;
  }
  const host = issuerUrl.hostname.replace(/^\[|\]$/g, '');
  return host === 'localhost' || host === '127.0.0.1' || host === '::1';
}

/**
 * authentication result for the OIDC which includes the token set and user
 * profile response
 * @public
 */
export type OidcAuthResult = {
  tokenset: TokenEndpointResponse;
  userinfo: UserInfoResponse;
};

function requireSession(req: Request): Record<string, OidcSessionData> {
  if (!req.session) {
    throw new Error(
      'authentication requires session support. Did you forget to use express-session middleware?',
    );
  }
  return req.session as unknown as Record<string, OidcSessionData>;
}

/** @public */
export const oidcAuthenticator = createOAuthAuthenticator({
  defaultProfileTransform: async (
    input: OAuthAuthenticatorResult<OidcAuthResult>,
  ) => ({
    profile: {
      ...(input.fullProfile.userinfo.email_verified === true && {
        email: input.fullProfile.userinfo.email as string | undefined,
      }),
      picture: input.fullProfile.userinfo.picture as string | undefined,
      displayName: input.fullProfile.userinfo.name as string | undefined,
    },
  }),
  scopes: {
    persist: true,
    required: ['openid', 'profile', 'email'],
  },
  initialize({ callbackUrl, config }) {
    const clientId = config.getString('clientId');
    const clientSecret = config.getString('clientSecret');
    const metadataUrl = config.getString('metadataUrl');
    const customCallbackUrl = config.getOptionalString('callbackUrl');
    const tokenEndpointAuthMethod = config.getOptionalString(
      'tokenEndpointAuthMethod',
    );
    const tokenSignedResponseAlg = config.getOptionalString(
      'tokenSignedResponseAlg',
    );
    const initializedPrompt = config.getOptionalString('prompt');

    const startUrlSearchParams: Record<string, string> =
      config.getOptional('startUrlSearchParams') || {};

    if (config.has('scope')) {
      throw new Error(
        'The oidc provider no longer supports the "scope" configuration option. Please use the "additionalScopes" option instead.',
      );
    }

    const timeoutSeconds = config.has('timeout')
      ? durationToMilliseconds(
          readDurationFromConfig(config, { key: 'timeout' }),
        ) / 1000
      : HTTP_OPTION_TIMEOUT_SECONDS;

    const redirectUri = customCallbackUrl || callbackUrl;
    const issuerUrl = new URL(metadataUrl);

    let clientAuth = ClientSecretBasic(clientSecret);
    switch (tokenEndpointAuthMethod) {
      case 'client_secret_post':
        clientAuth = ClientSecretPost(clientSecret);
        break;
      case 'none':
        clientAuth = None();
        break;
      default:
        break;
    }

    const promise = discovery(
      issuerUrl,
      clientId,
      {
        client_secret: clientSecret,
        redirect_uris: [redirectUri],
        response_types: ['code'],
        id_token_signed_response_alg: tokenSignedResponseAlg || 'RS256',
      },
      clientAuth,
      {
        timeout: timeoutSeconds,
        // openid-client v6 refuses HTTP by default. Only opt in for local
        // non-TLS IdPs (http://localhost); allowInsecureRequests is marked
        // @deprecated to discourage broader use.
        ...(isLocalHttpIssuer(issuerUrl) && {
          execute: [allowInsecureRequests],
        }),
      },
    ).then(oidcConfig => ({
      config: oidcConfig,
      callbackUrl: redirectUri,
      sessionKey: `oidc:${new URL(oidcConfig.serverMetadata().issuer).host}`,
    }));

    return { initializedPrompt, promise, searchParams: startUrlSearchParams };
  },

  async start(input, ctx) {
    const { initializedPrompt, promise, searchParams } = ctx;
    const { config, callbackUrl, sessionKey } = await promise;
    const session = requireSession(input.req);

    const code_verifier = randomPKCECodeVerifier();
    const code_challenge = await calculatePKCECodeChallenge(code_verifier);
    const nonce = crypto.randomBytes(16).toString('base64');

    session[sessionKey] = {
      state: input.state,
      nonce,
      code_verifier,
    };

    // Merge the custom start URL params, but do not override the standard params
    const parameters: Record<string, string> = {
      ...searchParams,
      redirect_uri: callbackUrl,
      response_type: 'code',
      scope: input.scope,
      state: input.state,
      nonce,
      code_challenge,
      code_challenge_method: 'S256',
    };

    const prompt = initializedPrompt || 'none';
    if (prompt !== 'auto') {
      parameters.prompt = prompt;
    }

    return {
      url: buildAuthorizationUrl(config, parameters).href,
      status: 302,
    };
  },

  async authenticate(
    input,
    ctx,
  ): Promise<OAuthAuthenticatorResult<OidcAuthResult>> {
    const { config, callbackUrl, sessionKey } = await ctx.promise;
    const session = requireSession(input.req);
    const sessionData = session[sessionKey];

    if (!sessionData) {
      throw new Error(
        `Authentication failed, did not find expected authorization request details in session, req.session["${sessionKey}"] is undefined`,
      );
    }

    const currentUrl = /^https?:\/\//i.test(input.req.url)
      ? new URL(input.req.url)
      : new URL(
          input.req.originalUrl || input.req.url,
          `${input.req.protocol}://${input.req.get('host')}`,
        );
    if (!currentUrl.searchParams.get('code')) {
      throw new Error('Unexpected redirect');
    }

    const callbackResponseUrl = new URL(callbackUrl);
    callbackResponseUrl.search = currentUrl.search;

    const tokenset = await authorizationCodeGrant(config, callbackResponseUrl, {
      expectedState: sessionData.state,
      expectedNonce: sessionData.nonce,
      pkceCodeVerifier: sessionData.code_verifier,
      idTokenExpected: true,
    });

    delete session[sessionKey];

    if (!tokenset.access_token) {
      throw new Error('Authentication failed, no access token returned');
    }

    const claims = tokenset.claims();
    if (!claims?.sub) {
      throw new Error('Authentication failed, ID token did not contain a sub');
    }

    if (!config.serverMetadata().userinfo_endpoint) {
      throw new Error(
        'OIDC IdP must provide a userinfo_endpoint in the metadata response',
      );
    }

    const userinfo = await fetchUserInfo(
      config,
      tokenset.access_token,
      claims.sub,
    );

    return {
      fullProfile: { tokenset, userinfo },
      session: {
        accessToken: tokenset.access_token,
        tokenType: tokenset.token_type ?? 'bearer',
        scope: tokenset.scope!,
        expiresInSeconds: tokenset.expires_in,
        idToken: tokenset.id_token,
        refreshToken: tokenset.refresh_token,
      },
    };
  },

  async refresh(input, ctx) {
    const { config } = await ctx.promise;
    const tokenset = await refreshTokenGrant(config, input.refreshToken);
    if (!tokenset.access_token) {
      throw new Error('Refresh failed');
    }

    // Match openid-client v5: refresh may omit id_token (e.g. some PingFederate
    // setups). Bind UserInfo to sub when present; otherwise skip subject check.
    const expectedSubject = tokenset.claims()?.sub ?? skipSubjectCheck;
    const userinfo = await fetchUserInfo(
      config,
      tokenset.access_token,
      expectedSubject,
    );

    return {
      fullProfile: { userinfo, tokenset },
      session: {
        accessToken: tokenset.access_token,
        tokenType: tokenset.token_type ?? 'bearer',
        scope: tokenset.scope!,
        expiresInSeconds: tokenset.expires_in,
        idToken: tokenset.id_token,
        refreshToken: tokenset.refresh_token,
      },
    };
  },

  async logout(input, ctx) {
    const { config } = await ctx.promise;
    /**
     * tokenRevocation will fail when revocation_endpoint is undefined.
     * If the OIDC server does not provide revocation_endpoint, skip revocation.
     */
    if (input.refreshToken && config.serverMetadata().revocation_endpoint) {
      await tokenRevocation(config, input.refreshToken);
    }
  },
});
