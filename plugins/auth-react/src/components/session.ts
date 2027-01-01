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

import type { IdentityApi } from '@backstage/frontend-plugin-api';

// The storage API may depend on the identity we're still establishing.
export function readSetting(
  key: string,
  storage: 'localStorage' | 'sessionStorage' = 'localStorage',
) {
  try {
    return window[storage].getItem(key);
  } catch {
    return null;
  }
}

export function saveSetting(
  key: string,
  value?: string,
  storage: 'localStorage' | 'sessionStorage' = 'localStorage',
) {
  try {
    if (value === undefined) {
      window[storage].removeItem(key);
    } else {
      window[storage].setItem(key, value);
    }
  } catch {
    // Sign-in can still succeed when the browser blocks storage.
  }
}

// Shared with the auto-logout extension in @backstage/plugin-auth.
const lastSeenKey = '@backstage/autologout:lastSeenOnline';

export function createSessionIdentity(
  identity: IdentityApi,
  options?: { fresh: boolean; providerKey?: string; onSignOut: () => void },
): IdentityApi {
  if (options?.fresh) {
    saveSetting(lastSeenKey);
  }
  return {
    getProfileInfo: () => identity.getProfileInfo(),
    getBackstageIdentity: () => identity.getBackstageIdentity(),
    getCredentials: () => identity.getCredentials(),
    async signOut(signOutOptions) {
      // A provider can redirect away without resolving signOut.
      if (options?.providerKey) {
        saveSetting(options.providerKey);
      }
      await identity.signOut(signOutOptions);
      saveSetting(lastSeenKey);
      options?.onSignOut();
    },
  };
}
