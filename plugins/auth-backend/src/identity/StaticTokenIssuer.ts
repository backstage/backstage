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

import { AnyJWK, IdTokenParams, TokenIssuer } from './types';
import { JWK } from 'jose';
import { DiscoveryService, LoggerService } from '@backstage/backend-plugin-api';
import { StaticKeyStore } from './StaticKeyStore';
import {
  BackstageSignInResult,
  TokenParams,
} from '@backstage/plugin-auth-node';
import { UserTokenClaimsProvider } from '@backstage/plugin-auth-node/alpha';
import { issueIdToken } from './issueIdToken';
import { issueUserToken } from './issueUserToken';

export type Config = {
  publicKeyFile: string;
  privateKeyFile: string;
  keyId: string;
  algorithm?: string;
};

export type Options = {
  logger: LoggerService;
  /** Used to look up the issuer claim of each issued token */
  discovery: DiscoveryService;
  /** Expiration time of the JWT in seconds */
  sessionExpirationSeconds: number;
  /**
   * A list of claims to omit from issued tokens and only store in the user info database
   */
  omitClaimsFromToken?: string[];
  /**
   * Whether to include the issuer in the signed user identity proof, see `auth.experimentalUserIdentityProofIssuer`
   */
  includeIssuerInProof?: boolean;
  /**
   * Whether to include the OAuth client ID in the signed user identity proof, see `auth.experimentalUserIdentityProofClientId`
   */
  includeClientIdInProof?: boolean;
  /**
   * Providers of additional claims to include in issued user tokens
   */
  claimsProviders?: UserTokenClaimsProvider[];
};

/**
 * A token issuer that issues tokens from predefined
 * public/private key pair stored in the static key store.
 */
export class StaticTokenIssuer implements TokenIssuer {
  private readonly discovery: DiscoveryService;
  private readonly logger: LoggerService;
  private readonly keyStore: StaticKeyStore;
  private readonly sessionExpirationSeconds: number;
  private readonly omitClaimsFromToken?: string[];
  private readonly includeIssuerInProof?: boolean;
  private readonly includeClientIdInProof?: boolean;
  private readonly claimsProviders?: UserTokenClaimsProvider[];

  public constructor(options: Options, keyStore: StaticKeyStore) {
    this.discovery = options.discovery;
    this.logger = options.logger;
    this.sessionExpirationSeconds = options.sessionExpirationSeconds;
    this.keyStore = keyStore;
    this.omitClaimsFromToken = options.omitClaimsFromToken;
    this.includeIssuerInProof = options.includeIssuerInProof;
    this.includeClientIdInProof = options.includeClientIdInProof;
    this.claimsProviders = options.claimsProviders;
  }

  public async issueToken(
    params: TokenParams & { claims: { ent: string[] } },
  ): Promise<BackstageSignInResult> {
    const key = await this.getSigningKey();

    return issueUserToken({
      issuer: await this.discovery.getExternalBaseUrl('auth'),
      key,
      keyDurationSeconds: this.sessionExpirationSeconds,
      logger: this.logger,
      omitClaimsFromToken: this.omitClaimsFromToken,
      params,
      includeIssuerInProof: this.includeIssuerInProof,
      includeClientIdInProof: this.includeClientIdInProof,
      claimsProviders: this.claimsProviders,
    });
  }

  async issueIdToken(params: IdTokenParams): Promise<string> {
    return issueIdToken(
      params,
      await this.getSigningKey(),
      await this.discovery.getExternalBaseUrl('auth'),
      this.sessionExpirationSeconds,
    );
  }

  private async getSigningKey(): Promise<JWK> {
    const { items: keys } = await this.keyStore.listKeys();
    if (keys.length >= 1) {
      return this.keyStore.getPrivateKey(keys[0].key.kid);
    }
    throw new Error('Keystore should hold at least 1 key');
  }

  public async listPublicKeys(): Promise<{ keys: AnyJWK[] }> {
    const { items: keys } = await this.keyStore.listKeys();
    return { keys: keys.map(({ key }) => key) };
  }
}
