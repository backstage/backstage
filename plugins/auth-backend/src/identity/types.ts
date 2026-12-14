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

import { BackstageUserIdentity } from '@backstage/plugin-auth-node';
import { JsonValue } from '@backstage/types';

/** Represents any form of serializable JWK */
export interface AnyJWK extends Record<string, string> {
  use: 'sig';
  alg: string;
  kid: string;
  kty: string;
}

/** Identifies the client and user for an ID token and carries the requested nonce. */
export type IdTokenParams = {
  clientId: string;
  userEntityRef: string;
  nonce?: string;
};

/** Identifies the user for a Backstage user token, along with its claims. */
export type UserTokenParams = {
  /** The entity ref of the user */
  sub: string;
  /** The entity refs that the user claims ownership through */
  ent?: string[];
  /**
   * Claims that are carried over to every token issued for the user. They're
   * signed into the user identity proof and listed in the `atc` claim.
   */
  tokenClaims?: Record<string, JsonValue>;
  /**
   * Claims that are only included in this specific token, such as the
   * additional claims passed through the deprecated `claims` of `TokenParams`.
   */
  tokenOnlyClaims?: Record<string, JsonValue>;
};

/** Issues Backstage user tokens and OpenID Connect ID tokens. */
export type TokenIssuer = {
  /**
   * Issues a Backstage user token.
   */
  issueToken(
    params: UserTokenParams,
  ): Promise<{ token: string; identity?: BackstageUserIdentity }>;

  /** Issues an ID token for the client that requested authentication. */
  issueIdToken(params: IdTokenParams): Promise<string>;

  /**
   * List all public keys that are currently being used to sign tokens, or have been used
   * in the past within the token expiration time, including a grace period.
   */
  listPublicKeys(): Promise<{ keys: AnyJWK[] }>;
};

/**
 * A JWK stored by a KeyStore
 */
export type StoredKey = {
  key: AnyJWK;
  createdAt: Date;
};

/**
 * A KeyStore stores JWKs for later and shared use.
 */
export type KeyStore = {
  /**
   * Store a new key to be used for signing.
   */
  addKey(key: AnyJWK): Promise<void>;

  /**
   * Remove all keys with the provided kids.
   */
  removeKeys(kids: string[]): Promise<void>;

  /**
   * List all stored keys.
   */
  listKeys(): Promise<{ items: StoredKey[] }>;
};
