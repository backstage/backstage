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
  coreApis,
  Progress,
  useApi,
  useTranslationRef,
} from '@backstage/frontend-plugin-api';
import { ComponentType, useEffect, useRef, useState } from 'react';
import type { SignInPageProps } from '@backstage/plugin-app-react';
import { createSessionIdentity } from '../session';
import { ProxiedSignInIdentity } from './ProxiedSignInIdentity';
import { Alert } from '@backstage/ui';
import { authReactTranslationRef } from '../../translation';

/**
 * Props for {@link ProxiedSignInPage}.
 *
 * @public
 */
export type ProxiedSignInPageProps = SignInPageProps & {
  /**
   * The provider to use, e.g. "gcpIap" or "awsalb". This must correspond to
   * a properly configured auth provider ID in the auth backend.
   */
  provider: string;

  /**
   * Optional headers which are passed along with the request to the
   * underlying provider
   */
  headers?: HeadersInit | (() => HeadersInit) | (() => Promise<HeadersInit>);

  /**
   * Error component to be rendered instead of the default error panel in case
   * sign in fails.
   */
  ErrorComponent?: ComponentType<{ error?: Error }>;
};

/**
 * A sign-in page that requires no interactive prompt. It relies on
 * sign-in being performed by a reverse authenticating proxy that Backstage is
 * deployed behind, and leverages its session handling.
 *
 * @remarks
 *
 * This sign-in page is useful when you are using products such as Google
 * Identity-Aware Proxy or AWS Application Load Balancer or similar, to front
 * your Backstage installation. This sign-in page implementation will silently
 * and regularly punch through the proxy to the auth backend to refresh your
 * frontend session information, without requiring user interaction.
 *
 * @public
 */
export function ProxiedSignInPage(props: ProxiedSignInPageProps) {
  const discoveryApi = useApi(coreApis.discovery);
  const { t } = useTranslationRef(authReactTranslationRef);

  const { provider, headers, onSignInSuccess } = props;
  const [error, setError] = useState<Error>();
  const [loading, setLoading] = useState(true);

  const headersRef = useRef(headers);
  const onSignInSuccessRef = useRef(onSignInSuccess);
  useEffect(() => {
    headersRef.current = headers;
    onSignInSuccessRef.current = onSignInSuccess;
  }, [headers, onSignInSuccess]);

  useEffect(() => {
    const identity = new ProxiedSignInIdentity({
      provider,
      discoveryApi,
      get headers() {
        return headersRef.current;
      },
    });
    let pending = true;
    setLoading(true);
    setError(undefined);

    identity.start().then(
      () => {
        if (pending) {
          // The app owns the identity once sign-in succeeds.
          pending = false;
          setLoading(false);
          onSignInSuccessRef.current(createSessionIdentity(identity));
        }
      },
      err => {
        if (pending) {
          setError(err);
          setLoading(false);
        }
      },
    );

    return () => {
      if (pending) {
        pending = false;
        void identity.signOut();
      }
    };
  }, [provider, discoveryApi]);

  if (loading) {
    return <Progress />;
  } else if (error) {
    return props.ErrorComponent ? (
      <props.ErrorComponent error={error} />
    ) : (
      <Alert
        role="alert"
        status="danger"
        title={t('proxiedSignInPage.title')}
        description={error.message}
      />
    );
  }

  return null;
}
