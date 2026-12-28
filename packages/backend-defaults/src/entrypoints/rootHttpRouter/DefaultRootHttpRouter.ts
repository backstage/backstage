/*
 * Copyright 2023 The Backstage Authors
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
  RootHttpRouterServiceWebSocketHandler,
  LoggerService,
  RootHttpRouterService,
  RootLifecycleService,
} from '@backstage/backend-plugin-api';
import type { IncomingMessage, Server } from 'node:http';
import type { Duplex } from 'node:stream';
import { Handler, Router } from 'express';
import escapeRegExp from 'lodash/escapeRegExp';
import trimEnd from 'lodash/trimEnd';

function normalizePath(path: string): string {
  return `${trimEnd(path, '/')}/`.toLowerCase();
}

// Normalize each segment separately so an encoded slash stays within its segment.
function normalizeWebSocketSegment(segment: string): string {
  return encodeURIComponent(decodeURIComponent(segment));
}

// The Server type in @types/node lacks this property, which Node reads for
// each upgrade request to decide between the 'upgrade' and 'request' events.
type UpgradeCallbackServer = Server & {
  shouldUpgradeCallback(request: IncomingMessage): boolean;
};

/**
 * Options for the {@link DefaultRootHttpRouter} class.
 *
 * @public
 */
export interface DefaultRootHttpRouterOptions {
  /**
   * The path to forward all unmatched requests to. Defaults to '/api/app' if
   * not given. Disables index path behavior if false is given.
   */
  indexPath?: string | false;
  /** The HTTP server whose upgrades this router handles. Required for WebSocket registrations. */
  server?: Server;
  /** Root lifecycle for WebSocket cleanup. Required when supplying a server. */
  lifecycle?: RootLifecycleService;
  /** Logger for failed WebSocket upgrades. */
  logger?: LoggerService;
}

/**
 * The default implementation of the {@link @backstage/backend-plugin-api#RootHttpRouterService} interface for
 * {@link @backstage/backend-plugin-api#CoreServices.rootHttpRouter | coreServices.rootHttpRouter}.
 *
 * @public
 */
export class DefaultRootHttpRouter implements RootHttpRouterService {
  #indexPath?: string;
  #webSocketHandlers = new Map<
    string,
    RootHttpRouterServiceWebSocketHandler['handler']
  >();
  #webSocketPatterns = new Map<
    string,
    {
      regexp: RegExp;
      names: string[];
      handler: RootHttpRouterServiceWebSocketHandler['handler'];
    }
  >();
  #webSockets = new Set<Duplex>();
  #webSocketServer?: Server;
  #webSocketLogger?: LoggerService;
  #webSocketsStopped = false;

  #router = Router();
  #namedRoutes = Router();
  #indexRouter = Router();
  #existingPaths = new Array<string>();

  static create(options?: DefaultRootHttpRouterOptions) {
    let indexPath;
    if (options?.indexPath === false) {
      indexPath = undefined;
    } else if (options?.indexPath === undefined) {
      indexPath = '/api/app';
    } else if (options?.indexPath === '') {
      throw new Error('indexPath option may not be an empty string');
    } else {
      indexPath = options.indexPath;
    }
    return new DefaultRootHttpRouter({ ...options, indexPath });
  }

  private constructor({
    indexPath,
    server,
    lifecycle,
    logger,
  }: DefaultRootHttpRouterOptions) {
    if (server && !lifecycle) {
      throw new Error(
        'WebSocket routing requires a root lifecycle in the router options',
      );
    }
    lifecycle?.addShutdownHook(() => {
      this.#webSocketsStopped = true;
      for (const socket of this.#webSockets) {
        socket.destroy();
      }
      this.#webSockets.clear();
    });
    this.#indexPath = indexPath || undefined;
    this.#webSocketServer = server;
    this.#webSocketLogger = logger;
    this.#router.use(this.#namedRoutes);

    // Any request with a /api/ prefix will skip the index router, even if no named router matches
    this.#router.use('/api/', (_req, _res, next) => {
      next('router');
    });

    if (this.#indexPath) {
      this.#router.use(this.#indexRouter);
    }
  }

  use(path: string, handler: Handler) {
    if (path.match(/^[/\s]*$/)) {
      throw new Error(`Root router path may not be empty`);
    }
    const conflictingPath = this.#findConflictingPath(path);
    if (conflictingPath) {
      throw new Error(
        `Path ${path} conflicts with the existing path ${conflictingPath}`,
      );
    }
    this.#existingPaths.push(path);
    this.#namedRoutes.use(path, handler);

    if (this.#indexPath === path) {
      this.#indexRouter.use(handler);
    }
  }

  /**
   * Registers an upgrade handler. Upgrades that match no registered
   * path are left to other upgrade listeners when there are any. Otherwise,
   * they are handled as regular requests, for example by Express routes.
   * Multiple listeners produce a warning. Prefer registered routes over
   * Express routes for new upgrade handlers.
   */
  addWebSocketHandler<Path extends string>(
    input: RootHttpRouterServiceWebSocketHandler<Path>,
  ): void {
    const { path, handler } = input;
    if (
      !path.startsWith('/') ||
      /[?#\\]/.test(path) ||
      new URL(path, 'http://localhost').pathname !== path
    ) {
      throw new Error(
        'WebSocket path must be an absolute pathname without a query or fragment',
      );
    }
    if (this.#webSocketsStopped) {
      throw new Error('Cannot register WebSocket handlers after shutdown');
    }
    const names: string[] = [];
    const segments = path.split('/').map(segment => {
      if (!segment.startsWith(':')) {
        return normalizeWebSocketSegment(segment);
      }
      if (!/^:[a-zA-Z_]\w*$/.test(segment)) {
        throw new Error(`Invalid WebSocket parameter ${segment} in ${path}`);
      }
      const name = segment.slice(1);
      if (names.includes(name)) {
        throw new Error(`Duplicate WebSocket parameter ${name} in ${path}`);
      }
      names.push(name);
      return ':';
    });
    const key = segments.join('/');
    if (this.#webSocketHandlers.has(key) || this.#webSocketPatterns.has(key)) {
      throw new Error(`WebSocket handler already registered for ${path}`);
    }
    if (!this.#webSocketServer) {
      throw new Error(
        'WebSocket routing requires an HTTP server in the router options',
      );
    }
    if (
      this.#webSocketHandlers.size === 0 &&
      this.#webSocketPatterns.size === 0
    ) {
      const server = this.#webSocketServer;
      let warnedAboutOtherListeners = false;
      const warnAboutOtherListeners = () => {
        if (!warnedAboutOtherListeners) {
          this.#webSocketLogger?.warn(
            'Multiple HTTP upgrade listeners are registered; migrate legacy listeners to WebSocket routes to avoid handling sockets more than once',
          );
          warnedAboutOtherListeners = true;
        }
      };
      if (server.listenerCount('upgrade') > 0) {
        warnAboutOtherListeners();
      }
      // Only claim upgrades that this router can route, or that other upgrade
      // listeners may want. Node emits the rest as regular requests, so
      // upgrade handlers routed through Express keep working.
      const upgradeServer = server as UpgradeCallbackServer;
      const previousShouldUpgrade = upgradeServer.shouldUpgradeCallback;
      upgradeServer.shouldUpgradeCallback = request => {
        if (this.#findWebSocketHandler(request)) {
          return true;
        }
        if (server.listenerCount('upgrade') > 1) {
          return previousShouldUpgrade.call(server, request);
        }
        return false;
      };
      server.on('upgrade', (request, socket, head) => {
        const hasOtherListeners = server.listenerCount('upgrade') > 1;
        if (hasOtherListeners) {
          warnAboutOtherListeners();
        }
        const match = this.#findWebSocketHandler(request);
        if (!match && hasOtherListeners) {
          return;
        }
        let handlerCompleted = false;
        // Node does not handle rejected promises from event listeners.
        const onError = (error: Error) => {
          if (!handlerCompleted) {
            this.#webSocketLogger?.warn('WebSocket upgrade failed', error);
          }
          socket.destroy();
        };
        socket.on('error', onError);
        socket.once('close', () => {
          this.#webSockets.delete(socket);
          socket.off('error', onError);
        });
        this.#webSockets.add(socket);
        if (this.#webSocketsStopped) {
          socket.destroy();
          return;
        }
        if (!match) {
          socket.end(
            'HTTP/1.1 404 Not Found\r\nConnection: close\r\nContent-Length: 0\r\n\r\n',
            () => socket.destroy(),
          );
          return;
        }
        Promise.resolve()
          .then(() =>
            match.handler({ request, socket, head, params: match.params }),
          )
          .then(() => {
            handlerCompleted = true;
          })
          .catch(onError);
      });
    }
    if (names.length) {
      const pattern = segments
        .map(segment => (segment === ':' ? '([^/]+)' : escapeRegExp(segment)))
        .join('/');
      this.#webSocketPatterns.set(key, {
        regexp: new RegExp(`^${pattern}$`),
        names,
        handler,
      });
    } else {
      this.#webSocketHandlers.set(key, handler);
    }
  }

  handler(): Handler {
    return this.#router;
  }

  #findWebSocketHandler(request: IncomingMessage) {
    if (request.headers.upgrade?.toLowerCase() !== 'websocket') {
      return undefined;
    }
    const pathName = request.url?.split('?')[0];
    if (!pathName) {
      return undefined;
    }
    let key: string;
    try {
      key = pathName.split('/').map(normalizeWebSocketSegment).join('/');
    } catch {
      // Malformed percent escapes must not throw from Node's upgrade callback.
      return undefined;
    }
    const exact = this.#webSocketHandlers.get(key);
    if (exact) {
      return { handler: exact, params: {} };
    }
    for (const { regexp, names, handler } of this.#webSocketPatterns.values()) {
      const match = regexp.exec(key);
      if (match) {
        const params = Object.fromEntries(
          names.map((name, i) => [name, decodeURIComponent(match[i + 1])]),
        );
        return { handler, params };
      }
    }
    return undefined;
  }

  #findConflictingPath(newPath: string): string | undefined {
    const normalizedNewPath = normalizePath(newPath);
    for (const path of this.#existingPaths) {
      const normalizedPath = normalizePath(path);
      if (normalizedPath.startsWith(normalizedNewPath)) {
        return path;
      }
      if (normalizedNewPath.startsWith(normalizedPath)) {
        return path;
      }
    }
    return undefined;
  }
}
