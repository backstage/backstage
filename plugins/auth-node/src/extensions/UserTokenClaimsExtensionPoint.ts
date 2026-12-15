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

import { createExtensionPoint } from '@backstage/backend-plugin-api';
import { JsonValue } from '@backstage/types';
import { BackstageUserIdentity } from '@backstage/plugin-auth-node';

/**
 * Describes the user token that is about to be issued, passed to
 * {@link UserTokenClaimsProvider.getAdditionalClaims}.
 *
 * @alpha
 */
export interface TokenClaimsContext {
  /** The identity of the user that the token is issued for */
  identity: BackstageUserIdentity;
}

/**
 * Provides additional claims to include in user tokens as they are issued.
 *
 * @alpha
 */
export interface UserTokenClaimsProvider {
  /**
   * Called each time a user token is issued. The returned claims are added to
   * the token, and to the limited user tokens that are derived from it. They
   * can't override any of the standard claims of the token, claims provided
   * by the sign-in resolver, or claims provided by other providers.
   */
  getAdditionalClaims(
    context: TokenClaimsContext,
  ): Promise<{ claims: Record<string, JsonValue> } | undefined>;
}

/** @alpha */
export interface UserTokenClaimsExtensionPoint {
  addUserTokenClaimsProvider(provider: UserTokenClaimsProvider): void;
}

/** @alpha */
export const userTokenClaimsExtensionPoint =
  createExtensionPoint<UserTokenClaimsExtensionPoint>({
    id: 'alpha.auth.userTokenClaims',
  });
