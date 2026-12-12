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

import { createServiceRef } from '@backstage/backend-plugin-api';
import { JsonValue } from '@backstage/types';
import { BackstageUserIdentity } from '../types';

/**
 * Describes the token that is about to be issued, passed to
 * {@link TokenClaimsProvider.getClaims}.
 *
 * @public
 */
export type TokenClaimsContext =
  | BackstageUserIdentity
  | {
      type: 'plugin';
      /** The ID of the plugin that the token is issued for */
      pluginId: string;
      /** The ID of the plugin that the token is targeting */
      targetPluginId: string;
      /** Set when the plugin is making a request on behalf of a user */
      onBehalfOf?: { userEntityRef: string };
    };

/**
 * Provides additional claims to include in issued user and plugin tokens.
 *
 * @public
 */
export interface TokenClaimsProvider {
  /**
   * Called each time a token is issued. The returned claims are added to the
   * token. Returning `undefined` adds no claims.
   */
  getClaims(
    context: TokenClaimsContext,
  ): Promise<Record<string, JsonValue> | undefined>;
}

/**
 * Service for supplying additional claims to issued user and plugin tokens.
 *
 * @remarks
 *
 * This is a multiton service, so any number of providers can be installed.
 * User tokens are issued by the auth backend, while plugin tokens are issued
 * by the auth service of each backend. Providers that target plugin tokens
 * must therefore be installed in every backend that should include the claims.
 *
 * User token claims are included in limited user tokens, which backends
 * running versions older than Backstage 1.58 can't create. Only install
 * providers once every backend in the deployment is up to date.
 *
 * @public
 */
export const tokenClaimsProviderServiceRef =
  createServiceRef<TokenClaimsProvider>({
    id: 'auth.tokenClaimsProvider',
    multiton: true,
  });

const reservedClaims: Record<
  TokenClaimsContext['type'],
  ReadonlySet<string>
> = {
  user: new Set(['iss', 'sub', 'ent', 'aud', 'iat', 'exp', 'uip', 'uipc']),
  plugin: new Set(['iss', 'sub', 'aud', 'iat', 'exp', 'obo']),
};

/**
 * Collects the additional claims from all providers for a token that is about
 * to be issued.
 *
 * @public
 */
export async function collectTokenClaims(
  providers: TokenClaimsProvider[],
  context: TokenClaimsContext,
): Promise<Record<string, JsonValue>> {
  const results = await Promise.all(providers.map(p => p.getClaims(context)));

  const claims: Record<string, JsonValue> = {};
  for (const result of results) {
    for (const [name, value] of Object.entries(result ?? {})) {
      if (reservedClaims[context.type].has(name)) {
        throw new Error(
          `Token claims provider attempted to set reserved claim '${name}'`,
        );
      }
      if (name in claims) {
        throw new Error(
          `Token claim '${name}' was provided by multiple token claims providers`,
        );
      }
      claims[name] = value;
    }
  }
  return claims;
}
