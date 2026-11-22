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

import { ClientRequest, IncomingMessage } from 'node:http';
import type { ProxyConfig } from '@backstage/plugin-proxy-node/alpha';

const REDIRECT_STATUSES = [301, 302, 303, 307, 308];
const CREDENTIAL_HEADERS = ['authorization', 'cookie', 'proxy-authorization'];

/** The limit in earlier versions of http-proxy-middleware */
export const MAX_REDIRECTS = 21;

/** The limit in earlier versions of http-proxy-middleware */
const MAX_BODY_LENGTH = 10 * 1024 * 1024;

/** The locations of redirects that can't be followed */
export const skippedLocations = new WeakMap<IncomingMessage, string>();

function isRedirect({ statusCode = 0, headers }: IncomingMessage) {
  return REDIRECT_STATUSES.includes(statusCode) && !!headers.location;
}

/** Returns the new location if the response is a redirect to follow */
function getNextUrl(
  response: IncomingMessage,
  current: { url: URL; count: number },
): URL | undefined {
  if (!isRedirect(response) || current.count >= MAX_REDIRECTS) {
    return undefined;
  }
  const location = response.headers.location!;
  if (!URL.canParse(location, current.url)) {
    return undefined;
  }
  const next = new URL(location, current.url);
  // http-proxy-middleware can't connect to IPv6 addresses in locations
  const canFollow =
    ['http:', 'https:'].includes(next.protocol) &&
    !next.hostname.startsWith('[');
  return canFollow ? next : undefined;
}

type RequestHeaders = ProxyConfig['headers'];

function omitHeaders(headers: RequestHeaders, names: string[]): RequestHeaders {
  return Object.fromEntries(
    Object.entries(headers ?? {}).filter(
      ([name]) => !names.includes(name.toLowerCase()),
    ),
  );
}

/**
 * The body is kept in memory, and only sent to the new location if all of it
 * has been read. This limits the size, and makes redirects wait for the body.
 */
function waitForBody(
  proxyReq: ClientRequest,
  req: IncomingMessage,
  isFollowed: (response: IncomingMessage) => boolean,
) {
  const emit = proxyReq.emit.bind(proxyReq);
  let redirect: IncomingMessage | undefined;
  let isTooLarge = false;

  proxyReq.emit = (event: string | symbol, ...args: any[]) => {
    // The target can close the connection once it has sent the redirect
    if (event === 'error' && (redirect || isTooLarge)) {
      return true;
    }
    if (event === 'response' && !req.readableEnded && isFollowed(args[0])) {
      redirect = args[0];
      return true;
    }
    return emit(event, ...args);
  };

  let length = 0;
  req.on('data', chunk => {
    length += chunk.length;
    if (length > MAX_BODY_LENGTH) {
      isTooLarge = true;
      req.removeAllListeners('data').removeAllListeners('end').resume();
      emit(
        'error',
        new Error('The request body is too large to follow redirects'),
      );
      proxyReq.destroy();
    }
  });
  req.on('end', () => {
    if (redirect) {
      // Runs after the other listeners, which end the request
      process.nextTick(() => emit('response', redirect));
    }
  });
}

/**
 * Creates a handler that makes http-proxy-middleware follow redirects like it
 * did before version 4, including which headers it sends, how it resolves
 * relative locations, and which request method it uses.
 *
 * It must be called for the request to the target, and then for the request of
 * each redirect that is followed.
 */
export function createRedirectHandler() {
  const states = new WeakMap<IncomingMessage, { url: URL; count: number }>();

  return (
    proxyReq: ClientRequest,
    req: IncomingMessage,
    target: URL,
    options: { headers?: RequestHeaders },
  ) => {
    // A configured host header only applies to the target. The headers are read
    // again for each redirect, where the host is also the TLS server name.
    options.headers = omitHeaders(options.headers, ['host']);

    let state = states.get(req);
    if (state) {
      // The body isn't sent when a redirect changes the method to GET
      if (proxyReq.method === 'GET' && req.method !== 'GET') {
        proxyReq
          .getHeaderNames()
          .filter(name => name.startsWith('content-'))
          .forEach(name => proxyReq.removeHeader(name));
      }
    } else {
      // Agents that use a forward proxy make the path an absolute URL
      const { pathname, search } = new URL(
        URL.canParse(proxyReq.path)
          ? proxyReq.path
          : target.origin + proxyReq.path,
      );
      state = { url: new URL(target.origin + pathname + search), count: 0 };
      states.set(req, state);
    }

    const current = state;
    if (!req.readableEnded) {
      waitForBody(proxyReq, req, response => !!getNextUrl(response, current));
    }

    // This runs before http-proxy-middleware looks at the response
    proxyReq.prependListener('response', response => {
      const { statusCode = 0, headers } = response;
      const next = getNextUrl(response, current);
      if (!next) {
        // http-proxy-middleware follows the redirect if there is a location
        if (isRedirect(response)) {
          skippedLocations.set(response, headers.location!);
          delete headers.location;
        }
        return;
      }

      if (
        next.host !== current.url.host ||
        (next.protocol !== current.url.protocol && next.protocol !== 'https:')
      ) {
        // Removed here and not from the next request, where the agent can have
        // added credentials for a forward proxy
        options.headers = omitHeaders(options.headers, CREDENTIAL_HEADERS);
        CREDENTIAL_HEADERS.forEach(name => delete req.headers[name]);
      }
      current.url = next;
      current.count++;
      // The target can close the connection once it has sent the redirect,
      // which must not affect the request to the new location
      proxyReq.removeAllListeners('error').on('error', () => {});
      headers.location = next.href;

      const { method } = proxyReq;
      const changesToGet =
        statusCode === 303
          ? method !== 'HEAD'
          : statusCode <= 302 && method === 'POST';
      // The method of the incoming request is used for 307, and GET for 302
      response.statusCode = !changesToGet && method === req.method ? 307 : 302;
    });
  };
}
