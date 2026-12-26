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
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Duplex } from 'node:stream';
import type { BackstageCredentials } from './AuthService';

/**
 * A request listener in the style of the `node:http` module, extended with a
 * `next` callback that passes the request on to the next listener.
 *
 * @remarks
 *
 * A listener must either respond to the request, or call `next()` to decline
 * it. Calling `next(error)` or throwing an error, synchronously or through a
 * rejected promise, makes the framework respond with an error. A resolved
 * promise has no meaning on its own, and does not decline the request. The
 * return type is `void` rather than a promise, so that listeners can be
 * written as expression-bodied or async functions.
 *
 * Express applications and routers are not request listeners, and are
 * rejected by this type. Register them with `createExpressHandler` from
 * `@backstage/backend-adapter-express-v4`, which runs them with the request
 * and response helpers and settings that Express handlers expect.
 *
 * @public
 */
export type HttpRequestListener = ((
  req: IncomingMessage,
  res: ServerResponse,
  next: (error?: unknown) => void,
) => void) & {
  // Excludes Express applications, which match the call signature but take
  // their settings and helpers from a parent app, and therefore need the
  // adapter to work correctly. Express routers are already excluded by their
  // Express-specific request type. Other frameworks built on node:http, such
  // as connect, are deliberately allowed.
  locals?: never;
};

/**
 * Request, transport, and credentials available to a WebSocket upgrade handler.
 *
 * @public
 */
export interface HttpRouterServiceWebSocketContext {
  request: IncomingMessage;
  socket: Duplex;
  head: Buffer;
  credentials: BackstageCredentials;
  /** The offered protocol value that authenticated the caller, if any. */
  authProtocol?: string;
}

/**
 * Options for {@link HttpRouterService.addWebSocketHandler}.
 *
 * @public
 */
export interface HttpRouterServiceWebSocketHandler {
  /** An exact path relative to the plugin base URL. Use `/` for the base URL. */
  path: string;
  /**
   * Handles an authenticated upgrade or forwards it upstream. The request retains
   * its full URL. Take ownership of the socket or close it before resolving.
   */
  handler(context: HttpRouterServiceWebSocketContext): void | Promise<void>;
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
   *
   * @deprecated Use {@link HttpRouterService.handle} instead. Express routers
   * can be registered through `createExpressHandler` from
   * `@backstage/backend-adapter-express-v4`.
   */
  use(handler: Handler): void;

  /**
   * Registers a request listener under the plugin's base path, which is
   * typically `/api/<plugin-id>`.
   *
   * @remarks
   *
   * The listener receives requests with the base path stripped from
   * `req.url`. Listeners registered with this method and with the deprecated
   * `use` method form a single chain, called in registration order, where each
   * listener either responds or calls `next()` to pass the request on.
   * Requests that no listener responds to receive a 404 response.
   *
   * Express applications and routers must be wrapped with
   * `createExpressHandler` from `@backstage/backend-adapter-express-v4`.
   */
  handle(listener: HttpRequestListener): void;

  /**
   * Registers a WebSocket upgrade handler at an exact plugin-relative path.
   * Paths must start with `/`. Matching is case-sensitive, ignores the query
   * string, and treats a trailing slash as significant. Patterns are not supported.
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
  addWebSocketHandler(options: HttpRouterServiceWebSocketHandler): void;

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
