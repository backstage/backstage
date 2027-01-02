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
  AuthService,
  DiscoveryService,
  LoggerService,
  RootConfigService,
} from '@backstage/backend-plugin-api';
import { tokenTypes } from '@backstage/plugin-auth-node';
import { TokenIssuer } from '../identity/types';
import { UserInfoDatabase } from '../database/UserInfoDatabase';
import {
  AuthenticationError,
  InputError,
  NotFoundError,
} from '@backstage/errors';
import { decodeJwt } from 'jose';
import crypto from 'node:crypto';
import { OidcDatabase } from '../database/OidcDatabase';
import { DateTime } from 'luxon';
import matcher from 'matcher';
import { OfflineAccessService } from './OfflineAccessService';
import { OidcAuthorizationError, OidcError } from './OidcError';
import { validateCimdUrl, fetchCimdMetadata } from './CimdClient';
import { readBackstageTokenExpiration } from './readTokenExpiration';

const WILDCARD_PORT = /:\*(?=\/|$)/;
const EXPLICIT_PROTOCOL = /^[a-z][a-z0-9+.-]*:/i;

function supportsAuthorizationResponseIssuer(issuer: string): boolean {
  return URL.parse(issuer)?.protocol === 'https:' && !/[?#]/.test(issuer);
}

function createUrlPatternMatcher(pattern: string): (url: URL) => boolean {
  if (pattern === '*') {
    return () => true;
  }

  if (!EXPLICIT_PROTOCOL.test(pattern)) {
    throw new Error(
      `Invalid URL pattern '${pattern}', an explicit protocol is required`,
    );
  }

  // A ':*' port wildcard can only appear in patterns with an authority
  // section; in patterns such as 'cursor:*' the '*' is part of the path
  const hasWildcardPort =
    pattern.includes('://') && WILDCARD_PORT.test(pattern);

  let patternUrl: URL;
  try {
    patternUrl = new URL(
      hasWildcardPort ? pattern.replace(WILDCARD_PORT, ':1') : pattern,
    );
  } catch {
    throw new Error(`Invalid URL pattern '${pattern}'`);
  }

  const hostnamePattern = patternUrl.hostname || '*';
  // The path is never empty for http(s) URLs, only for non-special
  // schemes such as in 'cursor://*', where any path is matched instead
  const pathPattern = patternUrl.pathname || '*';

  return url =>
    url.protocol === patternUrl.protocol &&
    matcher.isMatch(url.hostname, hostnamePattern) &&
    (hasWildcardPort || url.port === patternUrl.port) &&
    // URL paths are case-sensitive, unlike schemes and hosts (RFC 3986)
    matcher.isMatch(url.pathname, pathPattern, { caseSensitive: true });
}

function validateRedirectUri(
  redirectUri: string,
  allowedPatterns: string[],
): void {
  const parsed = new URL(redirectUri);
  const normalized = `${parsed.protocol}//${parsed.host}${parsed.pathname}`;

  if (parsed.username || parsed.password) {
    throw new InputError(`Invalid redirect_uri '${normalized}'`);
  }

  const allowedMatchers = allowedPatterns.map(createUrlPatternMatcher);
  if (!allowedMatchers.some(matches => matches(parsed))) {
    throw new InputError(`Invalid redirect_uri '${normalized}'`);
  }
}

const LOOPBACK_HOSTS = ['localhost', '127.0.0.1', '[::1]'];
const LOOPBACK_REDIRECT_PATTERNS = [
  'http://localhost:*/*',
  'http://localhost/*',
  'http://127.0.0.1:*/*',
  'http://127.0.0.1/*',
  'http://[::1]:*/*',
  'http://[::1]/*',
];

/**
 * RFC 8252 Section 7.3: For loopback redirect URIs, the authorization server
 * MUST allow any port to be specified at the time of the request. This matches
 * redirect URIs by scheme, hostname, and path only, ignoring the port.
 */
function matchesRedirectUri(
  requestUri: string,
  registeredUris: string[],
): boolean {
  const requested = new URL(requestUri);

  if (!LOOPBACK_HOSTS.includes(requested.hostname)) {
    return registeredUris.includes(requestUri);
  }

  return registeredUris.some(registered => {
    let reg: URL;
    try {
      reg = new URL(registered);
    } catch {
      return false;
    }
    return (
      LOOPBACK_HOSTS.includes(reg.hostname) &&
      reg.protocol === requested.protocol &&
      reg.hostname === requested.hostname &&
      reg.pathname === requested.pathname
    );
  });
}

type StaticClient = {
  clientName: string;
  clientSecret?: string;
  redirectUris: string[];
};

function readStaticClients(
  config: RootConfigService,
): Map<string, StaticClient> {
  const clients = new Map<string, StaticClient>();

  const clientConfigs =
    config.getOptionalConfigArray('auth.staticClients') ?? [];
  for (const clientConfig of clientConfigs) {
    const clientId = clientConfig.getString('clientId');
    if (clientId === tokenTypes.user.audClaim) {
      throw new Error(
        `The client ID '${clientId}' is reserved for Backstage access tokens`,
      );
    }
    if (URL.canParse(clientId)) {
      throw new Error(
        `Invalid client ID '${clientId}' in auth.staticClients, client IDs must not be URLs`,
      );
    }
    if (clients.has(clientId)) {
      throw new Error(
        `Duplicate client ID '${clientId}' in auth.staticClients`,
      );
    }

    const redirectUris = clientConfig.getStringArray('redirectUris');
    if (redirectUris.length === 0) {
      throw new Error(
        `Client '${clientId}' in auth.staticClients must have at least one redirect URI`,
      );
    }
    for (const redirectUri of redirectUris) {
      if (!URL.canParse(redirectUri)) {
        throw new Error(
          `Invalid redirect URI '${redirectUri}' for client '${clientId}' in auth.staticClients`,
        );
      }
    }

    clients.set(clientId, {
      clientName: clientConfig.getOptionalString('clientName') ?? clientId,
      clientSecret: clientConfig.getOptionalString('clientSecret'),
      redirectUris,
    });
  }

  return clients;
}

function safeEqual(a: string, b: string): boolean {
  const expected = Buffer.from(a, 'utf8');
  const provided = Buffer.from(b, 'utf8');
  if (expected.length !== provided.length) {
    return false;
  }
  return crypto.timingSafeEqual(expected, provided);
}

/**
 * Credentials presented by an OAuth client. Confidential clients authenticate
 * with both a client ID and a client secret, while public clients identify
 * themselves with a client ID alone.
 */
export type OidcClientCredentials = {
  clientId: string;
  clientSecret?: string;
};

export class OidcService {
  private readonly auth: AuthService;
  private readonly tokenIssuer: TokenIssuer;
  private readonly discovery: DiscoveryService;
  private readonly userInfo: UserInfoDatabase;
  private readonly oidc: OidcDatabase;
  private readonly config: RootConfigService;
  private readonly logger: LoggerService;
  private readonly offlineAccess?: OfflineAccessService;
  private readonly tokenExpirationSeconds: number;
  private readonly staticClients: Map<string, StaticClient>;

  private constructor(
    auth: AuthService,
    tokenIssuer: TokenIssuer,
    discovery: DiscoveryService,
    userInfo: UserInfoDatabase,
    oidc: OidcDatabase,
    config: RootConfigService,
    logger: LoggerService,
    offlineAccess?: OfflineAccessService,
  ) {
    this.auth = auth;
    this.tokenIssuer = tokenIssuer;
    this.discovery = discovery;
    this.userInfo = userInfo;
    this.oidc = oidc;
    this.config = config;
    this.logger = logger;
    this.offlineAccess = offlineAccess;
    this.tokenExpirationSeconds = readBackstageTokenExpiration(config);
    this.staticClients = readStaticClients(config);
  }

  static create(options: {
    auth: AuthService;
    tokenIssuer: TokenIssuer;
    discovery: DiscoveryService;
    userInfo: UserInfoDatabase;
    oidc: OidcDatabase;
    config: RootConfigService;
    logger: LoggerService;
    offlineAccess?: OfflineAccessService;
  }) {
    return new OidcService(
      options.auth,
      options.tokenIssuer,
      options.discovery,
      options.userInfo,
      options.oidc,
      options.config,
      options.logger,
      options.offlineAccess,
    );
  }

  public async getConfiguration() {
    const baseUrl = await this.discovery.getExternalBaseUrl('auth');
    const cimdEnabled = this.isCimdEnabled();
    const staticClientsEnabled = this.hasStaticClients();
    const confidentialClientsEnabled = [...this.staticClients.values()].some(
      client => !!client.clientSecret,
    );
    const publicClientsEnabled =
      cimdEnabled ||
      [...this.staticClients.values()].some(client => !client.clientSecret);

    return {
      issuer: baseUrl,
      token_endpoint: `${baseUrl}/v1/token`,
      userinfo_endpoint: `${baseUrl}/v1/userinfo`,
      jwks_uri: `${baseUrl}/.well-known/jwks.json`,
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
      scopes_supported: [
        'openid',
        ...(this.offlineAccess ? ['offline_access'] : []),
      ],
      token_endpoint_auth_methods_supported: [
        ...(confidentialClientsEnabled
          ? ['client_secret_basic', 'client_secret_post']
          : []),
        ...(publicClientsEnabled ? ['none'] : []),
      ],
      claims_supported: ['sub', 'ent'],
      grant_types_supported: [
        'authorization_code',
        ...(this.offlineAccess ? ['refresh_token'] : []),
      ],
      authorization_endpoint: `${baseUrl}/v1/authorize`,
      code_challenge_methods_supported: ['S256'],
      ...((cimdEnabled || staticClientsEnabled) && {
        revocation_endpoint: `${baseUrl}/v1/revoke`,
        ...(supportsAuthorizationResponseIssuer(baseUrl) && {
          authorization_response_iss_parameter_supported: true,
        }),
      }),
      ...(cimdEnabled && { client_id_metadata_document_supported: true }),
    };
  }

  private async createAuthorizationResponse(
    redirectUri: string,
    params: Record<string, string>,
    state?: string,
  ): Promise<string> {
    const redirectUrl = new URL(redirectUri);
    for (const [name, value] of Object.entries(params)) {
      redirectUrl.searchParams.set(name, value);
    }
    if (state) {
      redirectUrl.searchParams.set('state', state);
    }
    const issuer = await this.discovery.getExternalBaseUrl('auth');
    if (supportsAuthorizationResponseIssuer(issuer)) {
      redirectUrl.searchParams.set('iss', issuer);
    }
    return redirectUrl.toString();
  }

  public async createAuthorizationError(
    redirectUri: string,
    error: string,
    description: string,
    state?: string,
  ): Promise<OidcAuthorizationError> {
    // Callers must validate the redirect URI before building a client response.
    return new OidcAuthorizationError(
      error,
      description,
      await this.createAuthorizationResponse(
        redirectUri,
        { error, error_description: description },
        state,
      ),
    );
  }

  public isCimdEnabled(): boolean {
    return (
      this.config.getOptionalBoolean(`${this.getCimdConfigPath()}.enabled`) ??
      false
    );
  }

  public hasStaticClients(): boolean {
    return this.staticClients.size > 0;
  }

  public async listPublicKeys() {
    return await this.tokenIssuer.listPublicKeys();
  }

  public async getUserInfo({ token }: { token: string }) {
    const credentials = await this.auth.authenticate(token, {
      allowLimitedAccess: true,
    });
    if (!this.auth.isPrincipal(credentials, 'user')) {
      throw new InputError(
        'Userinfo endpoint must be called with a token that represents a user principal',
      );
    }

    const { sub: userEntityRef } = decodeJwt(token);

    if (typeof userEntityRef !== 'string') {
      throw new Error('Invalid user token, user entity ref must be a string');
    }
    return await this.userInfo.getUserInfo(userEntityRef);
  }

  public async createAuthorizationSession(opts: {
    clientId: string;
    redirectUri: string;
    responseType: string;
    scope?: string;
    state?: string;
    nonce?: string;
    codeChallenge?: string;
    codeChallengeMethod?: string;
  }) {
    const {
      clientId,
      redirectUri,
      responseType,
      scope,
      state,
      nonce,
      codeChallenge,
      codeChallengeMethod,
    } = opts;

    const client = await this.resolveClient({ clientId, redirectUri });

    if (responseType !== 'code') {
      throw await this.createAuthorizationError(
        redirectUri,
        'unsupported_response_type',
        'Only authorization code flow is supported',
        state,
      );
    }

    if (!codeChallenge) {
      throw await this.createAuthorizationError(
        redirectUri,
        'invalid_request',
        'PKCE is required for all clients. Provide a code_challenge parameter.',
        state,
      );
    }

    if (codeChallengeMethod !== 'S256') {
      throw await this.createAuthorizationError(
        redirectUri,
        'invalid_request',
        'Invalid code_challenge_method',
        state,
      );
    }

    const sessionId = crypto.randomUUID();
    const sessionExpiresAt = DateTime.now().plus({ hours: 1 }).toJSDate();

    await this.oidc.createAuthorizationSession({
      id: sessionId,
      clientId,
      redirectUri,
      responseType,
      scope,
      state,
      codeChallenge,
      codeChallengeMethod,
      nonce,
      expiresAt: sessionExpiresAt,
    });

    return {
      id: sessionId,
      clientName: client.clientName,
      scope,
      redirectUri,
    };
  }

  private getCimdConfigPath() {
    return this.config.has('auth.clientIdMetadataDocuments')
      ? 'auth.clientIdMetadataDocuments'
      : 'auth.experimentalClientIdMetadataDocuments';
  }

  private async getCimdConfig() {
    const configPath = this.getCimdConfigPath();
    const enabled = this.isCimdEnabled();

    const baseUrl = await this.discovery.getExternalBaseUrl('auth');
    const cliClientId = `${baseUrl}/.well-known/oauth-client/cli.json`;

    // This backend serves the CLI client metadata document itself at
    // /.well-known/oauth-client/cli.json whenever CIMD is enabled, so its
    // client_id is always accepted. Configuring allowedClientIdPatterns
    // narrows which third-party clients are allowed, it does not turn off the
    // built-in CLI.
    const configuredClientIdPatterns = this.config.getOptionalStringArray(
      `${configPath}.allowedClientIdPatterns`,
    );

    return {
      enabled,
      allowedClientIdPatterns: configuredClientIdPatterns
        ? [...new Set([...configuredClientIdPatterns, cliClientId])]
        : [
            'https://claude.ai/*',
            'https://vscode.dev/*',
            'https://chatgpt.com/oauth/codex/*/client.json',
            'https://cursor.com/oauth/mcp-client.json',
            cliClientId,
          ],
      allowedRedirectUriPatterns:
        this.config.getOptionalStringArray(
          `${configPath}.allowedRedirectUriPatterns`,
        ) ?? LOOPBACK_REDIRECT_PATTERNS,
    };
  }

  private async resolveClient(opts: {
    clientId: string;
    redirectUri?: string;
  }): Promise<{
    clientName: string;
    redirectUris: string[];
  }> {
    const staticClient = this.staticClients.get(opts.clientId);
    if (staticClient) {
      if (
        opts.redirectUri &&
        !staticClient.redirectUris.includes(opts.redirectUri)
      ) {
        throw new InputError(`Invalid redirect_uri '${opts.redirectUri}'`);
      }
      return {
        clientName: staticClient.clientName,
        redirectUris: staticClient.redirectUris,
      };
    }

    const cimdUrl = validateCimdUrl(opts.clientId);
    return this.resolveCimdClient({ ...opts, cimdUrl });
  }

  private async resolveCimdClient(opts: {
    clientId: string;
    cimdUrl: URL;
    redirectUri?: string;
  }) {
    const cimd = await this.getCimdConfig();

    if (!cimd.enabled) {
      throw new InputError('Client ID metadata documents not enabled');
    }

    const matchingPattern = cimd.allowedClientIdPatterns.find(pattern => {
      const matches = createUrlPatternMatcher(pattern);
      return matches(opts.cimdUrl);
    });
    if (!matchingPattern) {
      throw new InputError(`Invalid client_id '${opts.clientId}'`);
    }

    // Exact patterns (no wildcards) mean the admin explicitly listed this
    // URL, so we can skip the SSRF check. Wildcard patterns could match
    // attacker-controlled subdomains that resolve to internal IPs.
    const isExactPattern =
      !matchingPattern.includes('*') && !matchingPattern.includes('?');

    const cimdClient = await fetchCimdMetadata({
      clientId: opts.clientId,
      validatedUrl: opts.cimdUrl,
      skipSsrfCheck: isExactPattern,
    });

    if (opts.redirectUri) {
      validateRedirectUri(opts.redirectUri, cimd.allowedRedirectUriPatterns);

      if (!matchesRedirectUri(opts.redirectUri, cimdClient.redirectUris)) {
        throw new InputError(
          `Invalid redirect_uri '${opts.redirectUri}', not registered in client metadata`,
        );
      }
    }

    return cimdClient;
  }

  private async getValidPendingSession(sessionId: string) {
    const session = await this.oidc.getAuthorizationSession({ id: sessionId });

    if (!session) {
      throw new NotFoundError('Invalid authorization session');
    }

    if (DateTime.fromJSDate(session.expiresAt) < DateTime.now()) {
      throw new InputError('Authorization session expired');
    }

    if (session.status !== 'pending') {
      throw new NotFoundError('Authorization session not found or expired');
    }

    return session;
  }

  public async approveAuthorizationSession(opts: {
    sessionId: string;
    userEntityRef: string;
  }) {
    const { sessionId, userEntityRef } = opts;
    const session = await this.getValidPendingSession(sessionId);
    const authorizationCode = crypto.randomBytes(32).toString('base64url');
    const redirectUrl = await this.createAuthorizationResponse(
      session.redirectUri,
      { code: authorizationCode },
      session.state,
    );

    const resolved = await this.oidc.resolveAuthorizationSession({
      id: session.id,
      userEntityRef,
      status: 'approved',
    });
    if (!resolved) {
      throw new NotFoundError('Authorization session not found or expired');
    }

    const codeExpiresAt = DateTime.now().plus({ minutes: 10 }).toJSDate();

    await this.oidc.createAuthorizationCode({
      code: authorizationCode,
      sessionId: session.id,
      expiresAt: codeExpiresAt,
    });

    return { redirectUrl };
  }

  public async getAuthorizationSession(opts: { sessionId: string }) {
    const session = await this.getValidPendingSession(opts.sessionId);
    const { clientName } = await this.resolveClient({
      clientId: session.clientId,
    });

    return {
      id: session.id,
      clientId: session.clientId,
      clientName,
      redirectUri: session.redirectUri,
      scope: session.scope,
      state: session.state,
      responseType: session.responseType,
      codeChallenge: session.codeChallenge,
      codeChallengeMethod: session.codeChallengeMethod,
      nonce: session.nonce,
      expiresAt: session.expiresAt,
      status: session.status,
    };
  }

  public async rejectAuthorizationSession(opts: {
    sessionId: string;
    userEntityRef: string;
  }) {
    const { sessionId, userEntityRef } = opts;
    const session = await this.getValidPendingSession(sessionId);

    const resolved = await this.oidc.resolveAuthorizationSession({
      id: session.id,
      status: 'rejected',
      userEntityRef,
    });
    if (!resolved) {
      throw new NotFoundError('Authorization session not found or expired');
    }
  }

  public async exchangeCodeForToken(params: {
    clientId?: string;
    code: string;
    redirectUri: string;
    codeVerifier?: string;
    grantType: string;
    authenticatedClientId?: string;
  }) {
    const {
      clientId,
      code,
      redirectUri,
      codeVerifier,
      grantType,
      authenticatedClientId,
    } = params;

    if (grantType !== 'authorization_code') {
      throw new InputError('Unsupported grant type');
    }

    const authCode = await this.oidc.getAuthorizationCode({ code });
    if (!authCode) {
      throw new AuthenticationError('Invalid authorization code');
    }

    if (DateTime.fromJSDate(authCode.expiresAt) < DateTime.now()) {
      throw new AuthenticationError('Authorization code expired');
    }

    if (authCode.used) {
      throw new AuthenticationError('Authorization code already used');
    }

    const session = await this.oidc.getAuthorizationSession({
      id: authCode.sessionId,
    });

    if (!session) {
      throw new NotFoundError('Invalid authorization session');
    }

    if (clientId && clientId !== session.clientId) {
      throw new AuthenticationError('Client ID mismatch');
    }

    if (session.redirectUri !== redirectUri) {
      throw new AuthenticationError('Redirect URI mismatch');
    }

    const requiresClientAuthentication = this.requiresClientAuthentication(
      session.clientId,
    );
    if (!authenticatedClientId && requiresClientAuthentication) {
      throw new OidcError(
        'invalid_client',
        'Client authentication required',
        401,
      );
    }
    if (authenticatedClientId && authenticatedClientId !== session.clientId) {
      throw new AuthenticationError(
        'Authorization code was not issued to this client',
      );
    }

    if (session.status !== 'approved') {
      throw new AuthenticationError('Authorization not approved');
    }

    if (!session.userEntityRef) {
      throw new AuthenticationError('No user associated with authorization');
    }

    if (!codeVerifier) {
      throw new AuthenticationError('Code verifier required for PKCE');
    }

    if (
      !session.codeChallenge ||
      !this.verifyPkce({
        codeChallenge: session.codeChallenge,
        codeVerifier,
        method: session.codeChallengeMethod,
      })
    ) {
      throw new AuthenticationError('Invalid code verifier');
    }

    const consumed = await this.oidc.consumeAuthorizationCode({ code });
    if (!consumed) {
      throw new AuthenticationError('Authorization code already used');
    }

    if (!clientId) {
      this.logger.warn(
        'Authorization-code exchange without client_id is deprecated and will be rejected in a future release. Update the client to include client_id.',
      );
    }

    const { token } = await this.tokenIssuer.issueToken({
      claims: {
        sub: session.userEntityRef,
        client_id: session.clientId,
      },
    });

    const scope = session.scope || 'openid';
    const scopes = scope.split(' ');
    const idToken = scopes.includes('openid')
      ? await this.tokenIssuer.issueIdToken({
          clientId: session.clientId,
          userEntityRef: session.userEntityRef,
          nonce: session.nonce,
        })
      : undefined;

    let refreshToken: string | undefined;
    if (scopes.includes('offline_access') && this.offlineAccess) {
      try {
        refreshToken = await this.offlineAccess.issueRefreshToken({
          userEntityRef: session.userEntityRef,
          oidcClientId: session.clientId,
        });
      } catch (err) {
        // Don't fail the entire token exchange if refresh token issuance fails.
        // The access token is still valid and should be returned.
        this.logger.warn(
          `Failed to issue refresh token for user ${session.userEntityRef}, offline_access will not be available: ${err}`,
        );
      }
    }

    return {
      accessToken: token,
      tokenType: 'Bearer',
      expiresIn: this.tokenExpirationSeconds,
      idToken,
      scope,
      refreshToken,
    };
  }

  public async refreshAccessToken(params: {
    refreshToken: string;
    clientId?: string;
    authenticatedClientId?: string;
  }): Promise<{
    accessToken: string;
    tokenType: string;
    expiresIn: number;
    refreshToken: string;
  }> {
    if (!this.offlineAccess) {
      throw new InputError('Refresh tokens are not enabled');
    }

    const { accessToken, refreshToken } =
      await this.offlineAccess.refreshAccessToken({
        refreshToken: params.refreshToken,
        tokenIssuer: this.tokenIssuer,
        clientId: params.clientId,
        isClientAuthenticationRequired: clientId => {
          const required = this.requiresClientAuthentication(clientId);
          return required && params.authenticatedClientId !== clientId;
        },
      });

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: this.tokenExpirationSeconds,
      refreshToken,
    };
  }

  /**
   * Verifies the credentials of a configured confidential client.
   */
  public async verifyClientCredentials(
    options: Required<OidcClientCredentials>,
  ): Promise<boolean> {
    const { clientId, clientSecret } = options;
    const staticClient = this.staticClients.get(clientId);
    if (!staticClient?.clientSecret) {
      return false;
    }
    return safeEqual(staticClient.clientSecret, clientSecret);
  }

  private requiresClientAuthentication(clientId: string): boolean {
    const staticClient = this.staticClients.get(clientId);
    if (staticClient) {
      return !!staticClient.clientSecret;
    }

    // CIMD clients have no database registration and need no metadata fetch here.
    try {
      validateCimdUrl(clientId);
      return false;
    } catch {
      throw new AuthenticationError('Client is no longer registered');
    }
  }

  /**
   * Confidential static clients must present a valid secret for revocation.
   * Public static clients and CIMD clients use their client ID alone. CIMD
   * metadata is not fetched, so tokens can still be revoked when the document
   * is unreachable or has been removed.
   */
  public async verifyRevocationClient(
    options: OidcClientCredentials,
  ): Promise<boolean> {
    const { clientId, clientSecret } = options;

    const staticClient = this.staticClients.get(clientId);
    if (staticClient) {
      return (
        !staticClient.clientSecret ||
        (!!clientSecret && safeEqual(staticClient.clientSecret, clientSecret))
      );
    }

    let cimdUrl: URL | undefined;
    try {
      cimdUrl = validateCimdUrl(clientId);
    } catch {
      return false;
    }

    const cimd = await this.getCimdConfig();
    return (
      cimd.enabled &&
      cimd.allowedClientIdPatterns.some(pattern =>
        createUrlPatternMatcher(pattern)(cimdUrl),
      )
    );
  }

  /**
   * Revoke a refresh token if offline access is enabled
   */
  public async revokeRefreshToken(token: string): Promise<void> {
    if (!this.offlineAccess) {
      return;
    }
    await this.offlineAccess.revokeRefreshToken(token);
  }

  private verifyPkce(opts: {
    codeChallenge: string;
    codeVerifier: string;
    method?: string;
  }): boolean {
    if (opts.method === 'S256') {
      const hash = crypto
        .createHash('sha256')
        .update(opts.codeVerifier)
        .digest('base64url');
      return opts.codeChallenge === hash;
    }

    return false;
  }
}
