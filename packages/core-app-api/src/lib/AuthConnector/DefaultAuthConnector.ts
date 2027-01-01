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
import {
  AuthProviderInfo,
  ConfigApi,
  DiscoveryApi,
  OAuthRequestApi,
  OAuthRequester,
} from '@backstage/core-plugin-api';
import { openLoginPopup } from '../loginPopup';
import { AuthConnectionError } from './errors';
import {
  AuthConnector,
  AuthConnectorCreateSessionOptions,
  PopupOptions,
  AuthConnectorRefreshSessionOptions,
} from './types';

let warned = false;

type Options<AuthSession> = {
  /**
   * DiscoveryApi instance used to locate the auth backend endpoint.
   */
  discoveryApi: DiscoveryApi;
  /**
   * Environment hint passed on to auth backend, for example 'production' or 'development'
   */
  environment: string;
  /**
   * Information about the auth provider to be shown to the user.
   * The ID Must match the backend auth plugin configuration, for example 'google'.
   */
  provider: AuthProviderInfo;
  /**
   * API used to instantiate an auth requester.
   */
  oauthRequestApi: OAuthRequestApi;
  /**
   * Function used to join together a set of scopes, defaults to joining with a space character.
   */
  joinScopes?: (scopes: Set<string>) => string;
  /**
   * Function used to transform an auth response into the session type.
   */
  sessionTransform?(response: any): AuthSession | Promise<AuthSession>;
  /**
   * ConfigApi instance used to configure authentication flow of pop-up or redirect.
   */
  configApi?: ConfigApi;
  /**
   * Options used to configure auth popup
   */
  popupOptions?: PopupOptions;
};

function defaultJoinScopes(scopes: Set<string>) {
  return [...scopes].join(' ');
}

/**
 * DefaultAuthConnector is the default auth connector in Backstage. It talks to the
 * backend auth plugin through the standardized API, and requests user permission
 * via the OAuthRequestApi.
 */
export class DefaultAuthConnector<AuthSession>
  implements AuthConnector<AuthSession>
{
  private readonly discoveryApi: DiscoveryApi;
  private readonly environment: string;
  private readonly provider: AuthProviderInfo;
  private readonly joinScopesFunc: (scopes: Set<string>) => string;
  private readonly authRequester: OAuthRequester<AuthSession>;
  private readonly sessionTransform: (response: any) => Promise<AuthSession>;
  private readonly enableExperimentalRedirectFlow: boolean;
  private readonly popupOptions: PopupOptions | undefined;
  constructor(options: Options<AuthSession>) {
    const {
      configApi,
      discoveryApi,
      environment,
      provider,
      joinScopes = defaultJoinScopes,
      oauthRequestApi,
      sessionTransform = id => id,
      popupOptions,
    } = options;

    if (!warned && !configApi) {
      // eslint-disable-next-line no-console
      console.warn(
        'DEPRECATION WARNING: Authentication providers require a configApi instance to configure the authentication flow. Please provide one to the authentication provider constructor.',
      );
      warned = true;
    }

    this.enableExperimentalRedirectFlow = configApi
      ? configApi.getOptionalBoolean('enableExperimentalRedirectFlow') ?? false
      : false;

    this.authRequester = oauthRequestApi.createAuthRequester({
      provider,
      onAuthRequest: async scopes => {
        if (!this.enableExperimentalRedirectFlow) {
          return this.showPopup(scopes);
        }
        return this.executeRedirect(scopes);
      },
    });

    this.discoveryApi = discoveryApi;
    this.environment = environment;
    this.provider = provider;
    this.joinScopesFunc = joinScopes;
    this.sessionTransform = sessionTransform;
    this.popupOptions = popupOptions;
  }

  async createSession(
    options: AuthConnectorCreateSessionOptions,
  ): Promise<AuthSession> {
    if (options.instantPopup) {
      if (this.enableExperimentalRedirectFlow) {
        return this.executeRedirect(options.scopes);
      }
      return this.showPopup(options.scopes);
    }
    return this.authRequester(options.scopes);
  }

  async refreshSession(
    options?: AuthConnectorRefreshSessionOptions,
  ): Promise<any> {
    const url = await this.buildUrl('/refresh', {
      optional: true,
      ...(options && { scope: this.joinScopesFunc(options.scopes) }),
    });
    const refresh = () =>
      fetch(url, {
        headers: {
          'x-requested-with': 'XMLHttpRequest',
        },
        credentials: 'include',
      }).catch(error => {
        // Preserve transient network failures so session managers can retry
        // instead of prompting for an interactive login.
        throw new AuthConnectionError(
          `Auth refresh request failed, ${error}`,
          error,
        );
      });

    // Tabs share the refresh token cookie. Wait for any ongoing refresh to
    // receive its response (and updated cookie) before sending another request.
    // Scopes and environment are excluded because they share the same cookie.
    const { origin, pathname } = new URL(url);
    const locks = window.navigator.locks;
    const res = locks
      ? await locks.request(
          `backstage-auth-refresh:${origin}${pathname}`,
          refresh,
        )
      : await refresh();

    if (!res.ok) {
      const error: any = new Error(
        `Auth refresh request failed, ${res.statusText}`,
      );
      error.status = res.status;
      throw error;
    }

    const authInfo = await res.json();

    if (authInfo.error) {
      const error = new Error(authInfo.error.message);
      if (authInfo.error.name) {
        error.name = authInfo.error.name;
      }
      throw error;
    }
    return await this.sessionTransform(authInfo);
  }

  async removeSession(): Promise<void> {
    const res = await fetch(await this.buildUrl('/logout'), {
      method: 'POST',
      headers: {
        'x-requested-with': 'XMLHttpRequest',
      },
      credentials: 'include',
    }).catch(error => {
      throw new Error(`Logout request failed, ${error}`);
    });

    if (!res.ok) {
      const error: any = new Error(`Logout request failed, ${res.statusText}`);
      error.status = res.status;
      throw error;
    }

    // If the auth provider returned a logout URL (e.g. for Auth0 federated
    // logout), redirect the browser to clear the provider's session cookies.
    try {
      const contentType = res.headers.get('content-type');
      if (contentType?.includes('application/json')) {
        const body = await res.json();
        if (body.logoutUrl) {
          const url = new URL(body.logoutUrl);
          if (url.protocol === 'https:' || url.hostname === 'localhost') {
            window.location.href = body.logoutUrl;
            return new Promise(() => {});
          }
        }
      }
    } catch {
      // Provider logout redirect is best-effort - the backend session
      // (refresh token cookie and persisted scopes) is already cleared,
      // so we degrade gracefully.
    }

    return undefined;
  }

  private async showPopup(scopes: Set<string>): Promise<AuthSession> {
    const scope = this.joinScopesFunc(scopes);
    const popupUrl = await this.buildUrl('/start', {
      scope,
      origin: window.location.origin,
      flow: 'popup',
    });

    const width = this.popupOptions?.size?.fullscreen
      ? window.screen.width
      : this.popupOptions?.size?.width || 450;

    const height = this.popupOptions?.size?.fullscreen
      ? window.screen.height
      : this.popupOptions?.size?.height || 730;

    const payload = await openLoginPopup({
      url: popupUrl,
      // A retry must not reuse a rejected popup whose response is still pending.
      name: '_blank',
      width,
      height,
    });

    return await this.sessionTransform(payload);
  }

  private async executeRedirect(scopes: Set<string>): Promise<AuthSession> {
    const scope = this.joinScopesFunc(scopes);
    // redirect to auth api
    window.location.href = await this.buildUrl('/start', {
      scope,
      origin: window.location.origin,
      redirectUrl: window.location.href,
      flow: 'redirect',
    });
    // return a promise that never resolves
    return new Promise(() => {});
  }

  private async buildUrl(
    path: string,
    query?: { [key: string]: string | boolean | undefined },
  ): Promise<string> {
    const baseUrl = await this.discoveryApi.getBaseUrl('auth');
    const queryString = this.buildQueryString({
      ...query,
      env: this.environment,
    });

    return `${baseUrl}/${this.provider.id}${path}${queryString}`;
  }

  private buildQueryString(query?: {
    [key: string]: string | boolean | undefined;
  }): string {
    if (!query) {
      return '';
    }

    const queryString = Object.entries<string | boolean | undefined>(query)
      .map(([key, value]) => {
        if (typeof value === 'string') {
          return `${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
        } else if (value) {
          return encodeURIComponent(key);
        }
        return undefined;
      })
      .filter(Boolean)
      .join('&');

    if (!queryString) {
      return '';
    }
    return `?${queryString}`;
  }
}
