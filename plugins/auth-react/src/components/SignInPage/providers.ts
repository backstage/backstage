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

import {
  ApiHolder,
  coreApis,
  IdentityApi,
} from '@backstage/frontend-plugin-api';
import { z } from 'zod/v3';
import {
  decodeBase64Url,
  ProxiedSignInIdentity,
} from '../ProxiedSignInPage/ProxiedSignInIdentity';
import type { SignInProviderConfig } from './SignInPage';
import { readSetting, saveSetting } from '../session';

const redirectKey = '@backstage/auth-react:SignInPage:redirect';

export function consumeRedirect() {
  const id = readSetting(redirectKey, 'sessionStorage');
  saveSetting(redirectKey, undefined, 'sessionStorage');
  return id;
}

export async function signInWithProvider(
  apis: ApiHolder,
  provider: SignInProviderConfig,
  optional: boolean,
): Promise<IdentityApi | undefined> {
  const api = apis.get(provider.apiRef);
  if (!api) {
    throw new Error(`No API available for ${provider.apiRef.id}`);
  }
  // Redirects leave this request pending. Only the returning tab should
  // treat its next successful restore as a new session.
  const redirect =
    !optional &&
    apis
      .get(coreApis.config)
      ?.getOptionalBoolean('enableExperimentalRedirectFlow');
  if (redirect) {
    saveSetting(redirectKey, provider.id, 'sessionStorage');
  }
  let response;
  try {
    response = await api.getBackstageIdentity(
      optional ? { optional: true } : { instantPopup: true },
    );
  } finally {
    if (redirect) {
      consumeRedirect();
    }
  }
  if (!response) {
    if (optional) {
      return undefined;
    }
    throw new Error(
      `The ${provider.title} provider is not configured to support sign-in`,
    );
  }

  const profile = await api.getProfile();
  return {
    getProfileInfo: async () => profile ?? {},
    getBackstageIdentity: async () => response.identity,
    getCredentials: async () => ({
      token: (await api.getBackstageIdentity())?.token,
    }),
    signOut: () => api.signOut(),
  };
}

const claimsSchema = z.object({
  sub: z.string().min(1),
  ent: z.array(z.string()).optional(),
});

export function parseCustomToken(token: string) {
  if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token)) {
    return undefined;
  }
  try {
    const payload = decodeBase64Url(token.split('.')[1]);
    return claimsSchema.parse(JSON.parse(payload));
  } catch {
    return undefined;
  }
}

export function createLocalIdentity(
  userId: string,
  token?: string,
): IdentityApi {
  const ref = `user:default/${userId}`;
  const claims = token && parseCustomToken(token);
  if (token && !claims) {
    throw new Error('Invalid ID token');
  }

  return {
    getProfileInfo: async () => ({
      email: `${userId}@example.com`,
      displayName: userId === 'guest' ? 'Guest' : undefined,
    }),
    getBackstageIdentity: async () => ({
      type: 'user',
      userEntityRef: claims ? claims.sub : ref,
      ownershipEntityRefs: claims ? claims.ent ?? [] : [ref],
    }),
    getCredentials: async () => ({ token }),
    signOut: async () => {},
  };
}

const legacyKey = 'enableLegacyGuestToken';

export async function signInAsGuest(options: {
  apis: ApiHolder;
  optional: boolean;
  signal: AbortSignal;
  fallbackMessage: string;
  switchMessage: string;
}): Promise<IdentityApi | undefined> {
  const { apis, optional, signal } = options;
  const guest = new ProxiedSignInIdentity({
    provider: 'guest',
    discoveryApi: apis.get(coreApis.discovery)!,
  });
  const abort = () => void guest.signOut();
  signal.addEventListener('abort', abort);
  const legacy = optional && readSetting(legacyKey) === 'true';
  try {
    await guest.start();
  } catch (error) {
    signal.throwIfAborted();
    if (legacy) {
      return createLocalIdentity('guest');
    }
    if (optional) {
      return undefined;
    }
    // eslint-disable-next-line no-alert
    if (!window.confirm(options.fallbackMessage)) {
      throw error;
    }
    saveSetting(legacyKey, 'true');
    return createLocalIdentity('guest');
  } finally {
    signal.removeEventListener('abort', abort);
  }

  signal.throwIfAborted();
  // eslint-disable-next-line no-alert
  if (legacy && !window.confirm(options.switchMessage)) {
    await guest.signOut();
    return createLocalIdentity('guest');
  }
  saveSetting(legacyKey);
  return guest;
}
