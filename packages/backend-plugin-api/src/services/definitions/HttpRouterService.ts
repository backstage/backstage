/*
 * Copyright 2022 The Backstage Authors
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

import type { Handler } from 'express';
import type { IncomingMessage } from 'node:http';
import type { Duplex } from 'node:stream';
import type { BackstageCredentials } from './AuthService';

/**
 * Parameters for each possible WebSocket route. Dynamic paths accept any key.
 *
 * @public
 */
export type WebSocketPathParams<Path extends string> = string extends Path
  ? Record<string, string>
  : Path extends `${infer Segment}/${infer Rest}`
  ? WebSocketPathParams<Segment> & WebSocketPathParams<Rest>
  : Path extends `:${infer Name}`
  ? Record<Name, string>
  : Record<never, string>;

/**
 * Request, transport, and credentials available to a WebSocket upgrade handler.
 *
 * @public
 */
export interface HttpRouterServiceWebSocketContext<
  Path extends string = string,
> {
  request: IncomingMessage;
  socket: Duplex;
  head: Buffer;
  /** Decoded path parameters, or an empty object for a literal path. */
  params: WebSocketPathParams<Path>;
  credentials: BackstageCredentials;
  /** The offered protocol value that authenticated the caller, if any. */
  authProtocol?: string;
}

/**
 * Options for {@link HttpRouterService.addWebSocketHandler}.
 *
 * @public
 */
export interface HttpRouterServiceWebSocketHandler<
  Path extends string = string,
> {
  /** A path relative to the plugin base URL. Use `/` for the base URL. */
  path: Path;
  /**
   * Handles an authenticated upgrade or forwards it upstream. The request retains
   * its full URL. Take ownership of the socket or close it before resolving.
   */
  handler(
    context: HttpRouterServiceWebSocketContext<Path>,
  ): void | Promise<void>;
  /**
   * Requires token authentication by default. Set to `unauthenticated` to handle
   * authentication in the handler. Cookie authentication is not supported.
   * HTTP rate limiting and request logging do not run for unauthenticated
   * WebSocket routes either; the handler must provide any protections it needs.
   * Handlers accepting cookies or other ambient credentials should validate the
   * request origin to prevent cross-site WebSocket hijacking.
   */
  authPolicy?: 'unauthenticated';
}

/**
 * Options for {@link HttpRouterService.addAuthPolicy}.
 *
 * @public
 */
export interface HttpRouterServiceAuthPolicy {
  path: string;
  allow: 'unauthenticated' | 'user-cookie';
}

/**
 * Allows plugins to register HTTP routes.
 *
 * See the {@link https://backstage.io/docs/backend-system/core-services/http-router | service documentation} for more details.
 *
 * @public
 */
export interface HttpRouterService {
  /**
   * Registers an Express request handler under the plugin's base router. This
   * typically makes its base path `/api/<plugin-id>`.
   */
  use(handler: Handler): void;

  /**
   * Registers a WebSocket upgrade handler at a plugin-relative path.
   * Paths must start with `/`. Matching is case-sensitive, ignores the query
   * string, and treats a trailing slash as significant. Use `:name` for a whole
   * segment, for example `/rooms/:roomId`. Literal paths take precedence, then
   * parameterized paths match in registration order.
   *
   * The handler receives the raw upgrade request, socket, and buffered data.
   * The framework waits for plugin startup and authenticates before invoking the
   * handler, rejecting upgrades during shutdown. The handler owns the handshake
   * or forwarding, including protocol selection. HTTP middleware, including
   * rate limiting and request logging, and path-based auth policies do not apply,
   * even when the route uses `authPolicy: 'unauthenticated'`. Upgrade requests
   * that match no registered route are left to other server `upgrade` listeners
   * if there are any, and otherwise go through the regular Express routes. New
   * upgrade handlers should use this method instead of Express routes.
   * The framework destroys upgraded sockets when the backend shuts down.
   */
  addWebSocketHandler<Path extends string>(
    options: HttpRouterServiceWebSocketHandler<Path>,
  ): void;

  /**
   * Adds an auth policy to the router. This is used to allow unauthenticated or
   * cookie based access to parts of a plugin's API.
   *
   * @remarks
   *
   * The paths given follow the same pattern as the routers given to the `use`
   * method, that is, they are relative to the plugin's base URL, and can
   * contain placeholders.
   *
   * @example
   *
   * ```ts
   * http.addAuthPolicy({
   *   path: '/static/:id',
   *   allow: 'user-cookie',
   * });
   * ```
   *
   * This allows limited access tokens via cookies on the
   * `/api/<plugin-id>/static/*` paths, but not unauthenticated access.
   */
  addAuthPolicy(policy: HttpRouterServiceAuthPolicy): void;
}
