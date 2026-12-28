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

import type { HttpRequestListener } from '@backstage/backend-plugin-api';
import express from 'express';
import PromiseRouter from 'express-promise-router';
import type { Application, ErrorRequestHandler, RequestHandler } from 'express';

// Settings that the adapter deliberately keeps for itself, rather than
// inheriting them from the app that the request came through.
const OWN_SETTINGS = new Set(['x-powered-by']);

function isExpressApp(value: unknown): value is Application {
  return (
    typeof value === 'function' &&
    typeof (value as Partial<Application>).set === 'function' &&
    typeof (value as Partial<Application>).settings === 'object'
  );
}

// Passes errors thrown by an error handler on as errors, including
// rejections from async error handlers. Keeps the four parameters that
// Express uses to recognize error handlers.
function forwardRejections(handler: ErrorRequestHandler): ErrorRequestHandler {
  return (err, req, res, next) => {
    // Express reads falsy values as "no error", and 'route' and 'router' as
    // routing signals, but a thrown value is always a failure
    const fail = (error: unknown) =>
      next(
        !error || error === 'route' || error === 'router'
          ? new Error(`Error handler failed with ${String(error)}`)
          : error,
      );
    try {
      const result: unknown = handler(err, req, res, next);
      if (
        typeof result === 'object' &&
        result !== null &&
        typeof (result as PromiseLike<unknown>).then === 'function'
      ) {
        (result as PromiseLike<unknown>).then(undefined, fail);
      }
    } catch (error) {
      fail(error);
    }
  };
}

/**
 * Creates an HTTP request listener from Express request handlers, such as
 * routers created with `express.Router()` or `express-promise-router`.
 *
 * @remarks
 *
 * The handlers run inside an Express v4 application, which provides them with
 * the request and response helpers that Express handlers rely on, such as
 * `req.query`, `req.ip` and `res.json`. Requests that no handler responds to
 * are passed on, and errors are forwarded to the framework.
 *
 * @example
 *
 * ```ts
 * const router = Router();
 * router.get('/hello', (_req, res) => {
 *   res.json({ message: 'hello' });
 * });
 * httpRouter.handle(createExpressHandler(router));
 * ```
 *
 * @public
 */
export function createExpressHandler(
  ...handlers: Array<RequestHandler | ErrorRequestHandler>
): HttpRequestListener {
  if (handlers.length === 0) {
    throw new TypeError('createExpressHandler requires at least one handler');
  }

  const app = express();
  app.disable('x-powered-by');
  let router: ReturnType<typeof PromiseRouter> | undefined;
  for (const handler of handlers) {
    if (isExpressApp(handler)) {
      // Express only mounts apps that are registered with app.use(), which
      // gives them the settings of the app above them, such as `trust proxy`
      app.use(handler);
      router = undefined;
    } else if (handler.length === 4) {
      // Express skips everything but error handlers while passing on an
      // error, including routers, so an error from a mounted app would never
      // reach an error handler inside the router that follows it
      app.use(forwardRejections(handler as ErrorRequestHandler));
      router = undefined;
    } else {
      // A promise router forwards rejections from async handlers as errors,
      // which a plain Express v4 app would leave unhandled
      if (!router) {
        router = PromiseRouter();
        app.use(router);
      }
      router.use(handler);
    }
  }

  let mounted = false;

  return (req, res, next) => {
    // A request that has already passed through an Express app carries that
    // app as req.app. Mounting below it gives the handlers the same settings,
    // such as `trust proxy` and `json spaces`, as if they were registered
    // directly on that app.
    const parent = (req as { app?: unknown }).app;
    if (!mounted && isExpressApp(parent) && parent !== app) {
      mounted = true;
      app.emit('mount', parent);
      // Express doesn't share locals with mounted apps, but handlers that
      // were previously registered directly could read the root app's locals
      Object.setPrototypeOf(app.locals, parent.locals);
      // Every Express app sets its own defaults at creation, such as `etag`,
      // `query parser` and `views`, which would hide the parent's values
      for (const key of Object.keys(app.settings)) {
        if (!OWN_SETTINGS.has(key)) {
          delete app.settings[key];
        }
      }
    }

    // Express swaps the prototypes of the request and response for those of
    // the app, and only restores them when the app is mounted with use().
    // Restore them here, so that later listeners see the request as it was.
    const reqProto = Object.getPrototypeOf(req);
    const resProto = Object.getPrototypeOf(res);
    (app as unknown as HttpRequestListener)(req, res, (error?: unknown) => {
      Object.setPrototypeOf(req, reqProto);
      Object.setPrototypeOf(res, resProto);
      next(error);
    });
  };
}
