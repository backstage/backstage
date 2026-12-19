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
  HttpRequestListener,
  LoggerService,
} from '@backstage/backend-plugin-api';
import { AsyncLocalStorage } from 'node:async_hooks';
import type { IncomingMessage, ServerResponse } from 'node:http';

function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as PromiseLike<unknown>).then === 'function'
  );
}

// Express routers resolve next('route') and next('router') internally, but a
// bare Express middleware may pass them through, and routers complete with
// null after next('router'). Express also treats any falsy value passed to
// next() as "no error". All of these mean "not mine".
function isFallThroughSignal(arg: unknown): boolean {
  return !arg || arg === 'route' || arg === 'router';
}

// Errors can carry large or sensitive properties, such as response bodies or
// query parameters, which the logger would otherwise include in full
function summarizeError(error: unknown): Error {
  if (!(error instanceof Error)) {
    return new Error(String(error));
  }
  const summary = new Error(error.message);
  summary.name = error.name;
  summary.stack = error.stack;
  return summary;
}

/**
 * Runs a request through a chain of listeners, in order, until one of them
 * responds. Each listener either responds or calls `next()`. A thrown error or
 * a rejected promise is treated as `next(error)`. A resolved promise carries no
 * meaning, since many handlers resolve before they have finished responding.
 *
 * Calls `done()` when every listener declined the request, and `done(error)`
 * as soon as one of them fails.
 *
 * @internal
 */
export function dispatchListeners(
  req: IncomingMessage,
  res: ServerResponse,
  listeners: readonly HttpRequestListener[],
  done: (error?: unknown) => void,
  logger: LoggerService,
): void {
  let index = 0;

  const step = (arg?: unknown) => {
    if (!isFallThroughSignal(arg)) {
      done(arg);
      return;
    }

    const position = index++;
    const listener = listeners[position];
    if (!listener) {
      done();
      return;
    }

    let settled = false;
    // Bound to the current async context, so that later listeners keep it
    // even if this one calls next() from a callback that runs elsewhere, such
    // as an event emitted by a shared connection
    const next = AsyncLocalStorage.bind((nextArg?: unknown) => {
      if (settled) {
        logger.warn(
          `HTTP request listener at index ${position} called next() more than once for ${req.method} ${req.url}`,
        );
        return;
      }
      settled = true;
      step(nextArg);
    });

    const onError = (error: unknown) => {
      if (settled) {
        logger.error(
          `HTTP request listener at index ${position} failed after passing on ${req.method} ${req.url}`,
          summarizeError(error),
        );
        return;
      }
      // A thrown or rejected value is always a failure, even if it is falsy or
      // happens to look like a fall-through signal
      next(
        isFallThroughSignal(error)
          ? new Error(`Request listener failed with ${String(error)}`)
          : error,
      );
    };

    try {
      const result = listener(req, res, next);
      if (isPromiseLike(result)) {
        result.then(undefined, onError);
      }
    } catch (error) {
      onError(error);
    }
  };

  step();
}
