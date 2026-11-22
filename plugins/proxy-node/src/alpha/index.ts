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
import { createExtensionPoint } from '@backstage/backend-plugin-api';

/**
 * The configuration of a proxy endpoint, in the same format as the endpoints
 * under `proxy.endpoints` in the app config.
 *
 * @alpha
 */
export interface ProxyConfig {
  /**
   * The URL of the proxy target.
   */
  target: string;
  /**
   * Extra headers to add to requests to the target.
   */
  headers?: Record<string, string>;
  /**
   * Whether to change the origin of the host header to the target URL.
   * Defaults to `true`.
   */
  changeOrigin?: boolean;
  /**
   * Rewrites of the request path. The keys are regular expressions that are
   * matched against the full request path, including the path of the proxy
   * plugin. Defaults to a single rewrite that removes the proxy plugin path and
   * the route of the endpoint.
   */
  pathRewrite?: Record<string, string>;
  /**
   * The HTTP methods to forward. Defaults to all methods.
   */
  allowedMethods?: string[];
  /**
   * Extra headers to forward to and from the target, in addition to the
   * headers that are considered safe and the headers set by the proxy.
   */
  allowedHeaders?: string[];
  /**
   * The credentials policy of the endpoint. Defaults to `'require'`.
   */
  credentials?: 'require' | 'forward' | 'dangerously-allow-unauthenticated';
  /**
   * Has no effect.
   *
   * @deprecated Set `proxy.reviveConsumedRequestBodies` in the configuration
   * instead, which revives request bodies that earlier middleware consumed, for
   * all endpoints.
   */
  reviveRequestBody?: boolean;
  /**
   * Whether to verify the TLS certificate of the target. Defaults to `true`.
   */
  secure?: boolean;
  /**
   * Whether to proxy WebSocket connections.
   */
  ws?: boolean;
  /**
   * Whether to add `x-forwarded-*` headers to requests to the target.
   */
  xfwd?: boolean;
  /**
   * Whether to follow redirects from the target.
   */
  followRedirects?: boolean;
  /**
   * Timeout in milliseconds for incoming requests.
   */
  timeout?: number;
  /**
   * Timeout in milliseconds for the target to respond.
   */
  proxyTimeout?: number;
  /**
   * Rewrites the host name of the location header of redirect responses.
   */
  hostRewrite?: string;
  /**
   * Whether to rewrite the host and port of the location header of redirect
   * responses to the ones of the incoming request.
   */
  autoRewrite?: boolean;
  /**
   * Rewrites the protocol of the location header of redirect responses.
   */
  protocolRewrite?: string;
  /**
   * Rewrites the domain of `set-cookie` headers, either to a single domain or
   * with a map from old to new domains.
   */
  cookieDomainRewrite?: string | false | Record<string, string>;
  /**
   * Rewrites the path of `set-cookie` headers, either to a single path or with
   * a map from old to new paths.
   */
  cookiePathRewrite?: string | false | Record<string, string>;
}

/**
 * Extension point interface for managing proxy endpoints.
 *
 * @alpha
 */
export interface ProxyEndpointsExtensionPoint {
  addProxyEndpoints(endpoints: Record<string, string | ProxyConfig>): void;
}

/**
 * Extension point for managing proxy endpoints.
 *
 * @alpha
 */
export const proxyEndpointsExtensionPoint =
  createExtensionPoint<ProxyEndpointsExtensionPoint>({
    id: 'proxy.endpoints',
  });
