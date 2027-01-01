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

import { DiscoveryService, LoggerService } from '@backstage/backend-plugin-api';
import { decodeJwt, importJWK, SignJWT, decodeProtectedHeader } from 'jose';
import { AuthenticationError, toError } from '@backstage/errors';
import { jwtVerify } from 'jose';
import { tokenTypes } from '@backstage/plugin-auth-node';
import { JwksClient } from '../JwksClient';
import { getTokenVerificationErrorLogMetadata } from '../helpers';
import {
  HumanDuration,
  JsonValue,
  durationToMilliseconds,
} from '@backstage/types';
import { PluginKeySource } from './keys/types';
import { PluginTokenAlgorithm } from './pluginTokenAlgorithms';

const SECONDS_IN_MS = 1000;

// Matches the timeout used by the JWKS client when fetching keys
const JWKS_CHECK_TIMEOUT_MS = 5000;

const ALLOWED_PLUGIN_ID_PATTERN = /^[a-z0-9_-]+$/i;

type Options = {
  ownPluginId: string;
  keyDuration: HumanDuration;
  keySource: PluginKeySource;
  discovery: DiscoveryService;
  logger: LoggerService;
  /**
   * When enabled, the issuer of every plugin token must match the external
   * base URL of the plugin that is the subject of the token.
   */
  strictIssuerValidation?: boolean;
  /**
   * JWS "alg" (Algorithm) Header Parameter value. Defaults to ES256.
   * Must match one of the algorithms defined for IdentityClient.
   * When setting a different algorithm, check if the `key` field
   * of the `signing_keys` table can fit the length of the generated keys.
   * If not, add a knex migration file in the migrations folder.
   * More info on supported algorithms: https://github.com/panva/jose
   */
  algorithm?: PluginTokenAlgorithm;
};

/**
 * @public
 * Issues and verifies {@link https://backstage.io/docs/auth/service-to-service-auth | service-to-service tokens}.
 */
export interface PluginTokenHandler {
  verifyToken(
    token: string,
  ): Promise<{ subject: string; limitedUserToken?: string } | undefined>;
  issueToken(options: {
    pluginId: string;
    targetPluginId: string;
    onBehalfOf?: { limitedUserToken: string; expiresAt: Date };
    /**
     * Additional claims to include in the issued token. These can't override
     * any of the standard claims of the token.
     */
    additionalClaims?: Record<string, JsonValue>;
  }): Promise<{ token: string }>;
}

export class DefaultPluginTokenHandler implements PluginTokenHandler {
  private jwksMap = new Map<string, JwksClient>();

  // Tracking state for isTargetPluginSupported
  private supportedTargetPlugins = new Set<string>();
  private targetPluginInflightChecks = new Map<string, Promise<boolean>>();

  static create(options: Options) {
    return new DefaultPluginTokenHandler(
      options.logger,
      options.ownPluginId,
      options.keySource,
      options.algorithm ?? 'ES256',
      Math.round(durationToMilliseconds(options.keyDuration) / 1000),
      options.discovery,
      options.strictIssuerValidation ?? false,
    );
  }

  private readonly logger: LoggerService;
  private readonly ownPluginId: string;
  private readonly keySource: PluginKeySource;
  private readonly algorithm: PluginTokenAlgorithm;
  private readonly keyDurationSeconds: number;
  private readonly discovery: DiscoveryService;
  private readonly strictIssuerValidation: boolean;

  private constructor(
    logger: LoggerService,
    ownPluginId: string,
    keySource: PluginKeySource,
    algorithm: PluginTokenAlgorithm,
    keyDurationSeconds: number,
    discovery: DiscoveryService,
    strictIssuerValidation: boolean,
  ) {
    this.logger = logger;
    this.ownPluginId = ownPluginId;
    this.keySource = keySource;
    this.algorithm = algorithm;
    this.keyDurationSeconds = keyDurationSeconds;
    this.discovery = discovery;
    this.strictIssuerValidation = strictIssuerValidation;
  }

  async verifyToken(
    token: string,
  ): Promise<{ subject: string; limitedUserToken?: string } | undefined> {
    try {
      const { typ } = decodeProtectedHeader(token);
      if (typ !== tokenTypes.plugin.typParam) {
        return undefined;
      }
    } catch {
      return undefined;
    }

    const pluginId = String(decodeJwt(token).sub);
    if (!pluginId) {
      throw new AuthenticationError('Invalid plugin token: missing subject');
    }
    if (!ALLOWED_PLUGIN_ID_PATTERN.test(pluginId)) {
      throw new AuthenticationError(
        'Invalid plugin token: forbidden subject format',
      );
    }

    const issuer = this.strictIssuerValidation
      ? await this.discovery.getExternalBaseUrl(pluginId)
      : undefined;

    const jwksClient = await this.getJwksClient(pluginId);

    const { payload } = await jwtVerify<{ sub: string; obo?: string }>(
      token,
      jwksClient.getKey,
      {
        typ: tokenTypes.plugin.typParam,
        audience: this.ownPluginId,
        issuer,
        requiredClaims: ['iat', 'exp', 'sub', 'aud'],
      },
    ).catch(error => {
      this.logger.warn(
        'Failed to verify incoming plugin token',
        getTokenVerificationErrorLogMetadata(error, {
          expectedIssuer: issuer,
        }),
      );
      throw new AuthenticationError('Failed plugin token verification');
    });

    return { subject: `plugin:${payload.sub}`, limitedUserToken: payload.obo };
  }

  async issueToken(options: {
    pluginId: string;
    targetPluginId: string;
    onBehalfOf?: { limitedUserToken: string; expiresAt: Date };
    additionalClaims?: Record<string, JsonValue>;
  }): Promise<{ token: string }> {
    const { pluginId, targetPluginId, onBehalfOf, additionalClaims } = options;
    const key = await this.keySource.getPrivateSigningKey();

    const sub = pluginId;
    const aud = targetPluginId;
    const iat = Math.floor(Date.now() / SECONDS_IN_MS);
    const ourExp = iat + this.keyDurationSeconds;
    const exp = onBehalfOf
      ? Math.min(
          ourExp,
          Math.floor(onBehalfOf.expiresAt.getTime() / SECONDS_IN_MS),
        )
      : ourExp;

    const iss = await this.discovery.getExternalBaseUrl(pluginId);

    // The obo claim is always present here, even when undefined, so that it
    // can't be supplied as an additional claim either
    const claims = {
      iss,
      sub,
      aud,
      iat,
      exp,
      obo: onBehalfOf?.limitedUserToken,
    };
    for (const claim of Object.keys(additionalClaims ?? {})) {
      if (claim in claims) {
        throw new Error(
          `Failed to issue plugin token, the '${claim}' claim can't be overridden`,
        );
      }
    }

    const token = await new SignJWT({ ...additionalClaims, ...claims })
      .setProtectedHeader({
        typ: tokenTypes.plugin.typParam,
        // Prefer the signing key's alg so static key stores stay consistent
        // with each key's own algorithm setting.
        alg: key.alg ?? this.algorithm,
        kid: key.kid,
      })
      .setAudience(aud)
      .setSubject(sub)
      .setIssuedAt(iat)
      .setExpirationTime(exp)
      .sign(await importJWK(key));

    return { token };
  }

  private async isTargetPluginSupported(
    targetPluginId: string,
  ): Promise<boolean> {
    if (this.supportedTargetPlugins.has(targetPluginId)) {
      return true;
    }
    const inFlight = this.targetPluginInflightChecks.get(targetPluginId);
    if (inFlight) {
      return inFlight;
    }

    const doCheck = async () => {
      try {
        const res = await fetch(
          await this.getJwksUrl(targetPluginId),
          // Apply the same restrictions as the JWKS client so that an
          // endpoint that passes this check can also be used to fetch keys
          {
            redirect: 'manual',
            signal: AbortSignal.timeout(JWKS_CHECK_TIMEOUT_MS),
          },
        );
        if (res.status === 404) {
          return false;
        }

        if (res.status !== 200) {
          throw new Error(`Failed to fetch jwks.json, ${res.status}`);
        }

        const data = await res.json();
        if (!data.keys) {
          throw new Error(`Invalid jwks.json response, missing keys`);
        }

        this.supportedTargetPlugins.add(targetPluginId);
        return true;
      } catch (error) {
        this.logger.error(
          'Unexpected failure for target JWKS check',
          toError(error),
        );
        return false;
      } finally {
        this.targetPluginInflightChecks.delete(targetPluginId);
      }
    };

    const check = doCheck();
    this.targetPluginInflightChecks.set(targetPluginId, check);
    return check;
  }

  private async getJwksClient(pluginId: string) {
    // Double check that the source plugin has a valid JWKS endpoint, otherwise avoid creating a remote key set
    if (
      !this.jwksMap.has(pluginId) &&
      !(await this.isTargetPluginSupported(pluginId))
    ) {
      throw new AuthenticationError(
        `Received a plugin token where the source '${pluginId}' plugin unexpectedly does not have a JWKS endpoint. ` +
          'The target plugin needs to be migrated to be installed in an app using the new backend system.',
      );
    }

    // Concurrent callers may have populated the map while we checked support.
    // Reuse their client so that key fetches and refreshes stay deduplicated.
    const existingClient = this.jwksMap.get(pluginId);
    if (existingClient) {
      return existingClient;
    }

    const newClient = new JwksClient(
      async () => new URL(await this.getJwksUrl(pluginId)),
    );

    this.jwksMap.set(pluginId, newClient);
    return newClient;
  }

  private async getJwksUrl(pluginId: string) {
    return `${await this.discovery.getBaseUrl(
      pluginId,
    )}/.backstage/auth/v1/jwks.json`;
  }
}
