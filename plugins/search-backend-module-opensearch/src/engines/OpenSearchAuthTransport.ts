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

import { errors, Transport } from '@opensearch-project/opensearch';
import type { OpenSearchAuthProvider } from '../auth';

type AbortableRequest = { abort?: () => void };

/**
 * Creates an OpenSearch Transport that resolves authentication headers from
 * the given provider immediately before each request.
 *
 * @internal
 */
export function createOpenSearchAuthTransport(
  authProvider: OpenSearchAuthProvider,
): typeof Transport {
  class AuthTransport extends Transport {
    request(
      params: any,
      optionsOrCallback: any = {},
      maybeCallback?: any,
    ): any {
      const isOptionsCallback = typeof optionsOrCallback === 'function';
      const options = isOptionsCallback ? {} : optionsOrCallback;
      const callback = isOptionsCallback ? optionsOrCallback : maybeCallback;

      const mergeHeaders = (authHeaders: Record<string, string>) => ({
        ...options,
        headers: { ...options.headers, ...authHeaders },
      });

      if (callback !== undefined) {
        let settled = false;
        let aborted = false;
        let dispatched: AbortableRequest | undefined;
        const finish = (err?: any, result?: any) => {
          if (!settled) {
            settled = true;
            // The Transport callback contract always passes a result object,
            // even on error: the base Transport initializes
            // `{ body: null, statusCode: null, headers: null, meta }` (with
            // `warnings` derived from the headers) and forwards that same
            // object on every error path. Callers such as the bulk helper
            // destructure `{ body }` before checking the error, so passing
            // `undefined` here makes them throw a secondary error and leaves
            // the operation pending. Mirroring that initial result for error
            // completions that arrive without one (authentication failures
            // and aborts before dispatch) keeps the original error flowing
            // to the caller.
            const response =
              err && (result === null || result === undefined)
                ? {
                    body: null,
                    statusCode: null,
                    headers: null,
                    warnings: null,
                    meta: {},
                  }
                : result;
            callback(err, response);
          }
        };
        const handle = {
          abort() {
            aborted = true;
            if (dispatched?.abort) {
              dispatched.abort();
            } else {
              // Authentication is still resolving; complete the request now
              // so callers are not left waiting, and skip dispatch below.
              finish(new errors.RequestAbortedError('Request aborted'));
            }
            return handle;
          },
        };

        authProvider
          .getAuthHeaders()
          .then(authHeaders => {
            if (aborted || settled) {
              return;
            }
            dispatched = super.request(
              params,
              mergeHeaders(authHeaders),
              (err: any, result: any) => finish(err, result),
            );
          })
          .catch((err: any) => finish(err));

        return handle;
      }

      let aborted = false;
      let dispatched: AbortableRequest | undefined;
      const result = authProvider.getAuthHeaders().then(authHeaders => {
        if (aborted) {
          throw new errors.RequestAbortedError('Request aborted');
        }
        const request = super.request(params, mergeHeaders(authHeaders));
        if (request && typeof request.abort === 'function') {
          dispatched = request;
        }
        return request;
      });
      // The request may be aborted without anyone consuming the result.
      result.catch(() => {});

      const transportResult = {
        then(onFulfilled: any, onRejected: any) {
          return result.then(onFulfilled, onRejected);
        },
        catch(onRejected: any) {
          return result.catch(onRejected);
        },
        finally(onFinally: any) {
          return result.finally(onFinally);
        },
        abort() {
          aborted = true;
          dispatched?.abort?.();
          return transportResult;
        },
      };
      return transportResult;
    }
  }

  return AuthTransport;
}
