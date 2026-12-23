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

import { useEffect, useRef, useState } from 'react';
import { useSyncedRef } from '@react-hookz/web';
import { ForwardedError, toError } from '@backstage/errors';
import {
  coreApis,
  IdentityApi,
  useAnalytics,
  useApi,
  useApiHolder,
  useAppLocation,
  useTranslationRef,
} from '@backstage/frontend-plugin-api';
import { authReactTranslationRef } from '../../translation';
import type { IdentityProviders, SignInPageProps } from './SignInPage';
import {
  createLocalIdentity,
  readSetting,
  saveSetting,
  signInAsGuest,
  signInWithProvider,
} from './providers';

const providerKey = '@backstage/core:SignInPage:provider';

export function providerId(provider: IdentityProviders[number]) {
  return typeof provider === 'string' ? provider : provider.id;
}

export function useSignIn(props: SignInPageProps) {
  const apis = useApiHolder();
  const errorApi = useApi(coreApis.error);
  const analytics = useAnalytics();
  const { t } = useTranslationRef(authReactTranslationRef);
  const { search } = useAppLocation();
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState<string>();
  const [error, setError] = useState<Error>();
  const controller = useRef<AbortController>();
  const onSuccess = useSyncedRef(props.onSignInSuccess);

  const single = 'provider' in props;
  const providers = single ? [props.provider] : props.providers;
  const ids = new Set<string>();
  for (const provider of providers) {
    const id = providerId(provider);
    if (ids.has(id)) {
      throw new Error(
        `"${id}" ID is duplicated. IDs of identity providers have to be unique.`,
      );
    }
    ids.add(id);
  }

  function succeed(identity: IdentityApi) {
    onSuccess.current({
      getProfileInfo: () => identity.getProfileInfo(),
      getBackstageIdentity: () => identity.getBackstageIdentity(),
      getCredentials: () => identity.getCredentials(),
      async signOut(options) {
        if (!single) {
          saveSetting(providerKey);
        }
        await identity.signOut(options);
        analytics.captureEvent('signOut', 'success');
      },
    });
    analytics.captureEvent('signIn', 'success');
  }

  function report(failure: Error) {
    if (single) {
      if (failure.name !== 'PopupRejectedError') {
        setError(failure);
      }
    } else {
      errorApi.post(new ForwardedError(t('signIn.loginFailed'), failure));
    }
  }

  async function signIn(
    provider: IdentityProviders[number],
    optional = false,
    auto = false,
  ) {
    if (controller.current) {
      return;
    }
    const request = new AbortController();
    controller.current = request;
    const id = providerId(provider);
    if (!optional) {
      setError(undefined);
      setPending(id);
      if (!single) {
        // Remember the selection before leaving the page in redirect flows.
        saveSetting(providerKey, id);
      }
    }
    try {
      let identity: IdentityApi | undefined;
      if (provider === 'guest') {
        identity = await signInAsGuest({
          apis,
          optional,
          signal: request.signal,
          fallbackMessage: t('signIn.guestProvider.fallback'),
          switchMessage: t('signIn.guestProvider.switch'),
        });
      } else if (provider !== 'custom') {
        identity = await signInWithProvider(apis, provider, optional);
        if (!identity && auto && !request.signal.aborted) {
          setLoading(false);
          setPending(id);
          identity = await signInWithProvider(apis, provider, false);
        }
      }
      if (!request.signal.aborted && identity) {
        succeed(identity);
        return;
      }
    } catch (reason) {
      if (request.signal.aborted) {
        return;
      }
      if (!single) {
        saveSetting(providerKey);
      }
      report(toError(reason));
    }
    if (!request.signal.aborted) {
      controller.current = undefined;
      setLoading(false);
      setPending(undefined);
    }
  }

  const restore = useSyncedRef(() => {
    const redirectError = new URLSearchParams(search).get('error');
    if (redirectError) {
      report(new Error(redirectError));
    }
    const selected = single ? props.provider.id : readSetting(providerKey);
    const provider = providers.find(p => providerId(p) === selected);
    if (provider && provider !== 'custom') {
      void signIn(provider, true, single && !!props.auto && !redirectError);
    } else {
      setLoading(false);
    }
  });

  useEffect(() => {
    // Defer until after StrictMode's initial cleanup to avoid opening two popups.
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        restore.current();
      }
    });
    return () => {
      active = false;
      controller.current?.abort();
      controller.current = undefined;
    };
  }, [restore]);

  return {
    providers,
    loading,
    pending,
    error,
    signIn,
    signInCustom(userId: string, token?: string) {
      if (controller.current) {
        return;
      }
      controller.current = new AbortController();
      setPending('custom');
      saveSetting(providerKey);
      try {
        succeed(createLocalIdentity(userId, token));
      } catch (reason) {
        controller.current = undefined;
        setPending(undefined);
        report(toError(reason));
      }
    },
  };
}
