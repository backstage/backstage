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

import type express from 'express';
import Router from 'express-promise-router';
import {
  createProxyMiddleware,
  fixRequestBody,
  RequestHandler,
} from 'http-proxy-middleware';
import http from 'node:http';
import { JsonObject } from '@backstage/types';
import {
  DiscoveryService,
  HttpAuthService,
  HttpRouterService,
  LoggerService,
  RootConfigService,
} from '@backstage/backend-plugin-api';
import { ProxyConfig } from '@backstage/plugin-proxy-node/alpha';

// A list of headers that are always forwarded to the proxy targets.
const safeForwardHeaders = [
  // https://fetch.spec.whatwg.org/#cors-safelisted-request-header
  'cache-control',
  'content-language',
  'content-length',
  'content-type',
  'expires',
  'last-modified',
  'pragma',

  // host is overridden by default. if changeOrigin is configured to false,
  // we assume this is a intentional and should also be forwarded.
  'host',

  // other headers that we assume to be ok
  'accept',
  'accept-language',
  'user-agent',
];

/**
 * @internal
 */
export interface RouterOptions {
  logger: LoggerService;
  config: RootConfigService;
  discovery: DiscoveryService;
  httpAuthService: HttpAuthService;
  httpRouterService: HttpRouterService;
  additionalEndpoints?: ProxyConfig;
}

type CredentialsPolicy =
  | 'require'
  | 'forward'
  | 'dangerously-allow-unauthenticated';

function cutWordAtQueryString(word: string): string {
  const questionMarkIndex = word.indexOf('?');
  if (questionMarkIndex < 0) {
    return word;
  }

  const rest = word.slice(questionMarkIndex + 1);
  if (rest === '' || rest === '"') {
    return word;
  }

  return word.slice(0, questionMarkIndex) + (word.endsWith('"') ? '"' : '');
}

function redactQueryStrings(message: string): string {
  return message
    .split(/([ \t\n\r\f\v]+)/)
    .map((part, index) => (index % 2 ? part : cutWordAtQueryString(part)))
    .join('');
}

function readCredentialsPolicy(
  route: string,
  config: string | ProxyConfig,
): CredentialsPolicy {
  const credentialsPolicy =
    typeof config === 'string' ? 'require' : config.credentials ?? 'require';
  const credentialsPolicyCandidates: CredentialsPolicy[] = [
    'require',
    'forward',
    'dangerously-allow-unauthenticated',
  ];

  if (!credentialsPolicyCandidates.includes(credentialsPolicy)) {
    const valid = credentialsPolicyCandidates.map(c => `'${c}'`).join(', ');
    throw new Error(
      `Unknown credentials policy '${credentialsPolicy}' for proxy route '${route}'; expected one of ${valid}`,
    );
  }

  return credentialsPolicy;
}

// Creates a proxy middleware, possibly with defaults added on top of the
// given config.
export function buildMiddleware(
  pathPrefix: string,
  logger: LoggerService,
  route: string,
  config: string | ProxyConfig,
  httpAuthService: HttpAuthService,
  disableDefaultAuthPolicy: boolean,
  reviveConsumedRequestBodies?: boolean,
): RequestHandler {
  let fullConfig: ProxyConfig;
  if (typeof config === 'string') {
    fullConfig = { target: config };
  } else {
    const { credentials: _, ...rest } = config;
    fullConfig = rest;
  }

  const credentialsPolicy = readCredentialsPolicy(route, config);

  // Validate that target is a valid URL.
  const targetType = typeof fullConfig.target;
  if (targetType !== 'string') {
    throw new Error(
      `Proxy target for route "${route}" must be a string, but is of type ${targetType}`,
    );
  }
  try {
    // eslint-disable-next-line no-new
    new URL(fullConfig.target! as string);
  } catch {
    throw new Error(
      `Proxy target is not a valid URL: ${fullConfig.target ?? ''}`,
    );
  }

  // Default is to do a path rewrite that strips out the proxy's path prefix
  // and the rest of the route.
  if (fullConfig.pathRewrite === undefined) {
    let routeWithSlash = route.endsWith('/') ? route : `${route}/`;

    if (!pathPrefix.endsWith('/') && !routeWithSlash.startsWith('/')) {
      // Need to insert a / between pathPrefix and routeWithSlash
      routeWithSlash = `/${routeWithSlash}`;
    } else if (pathPrefix.endsWith('/') && routeWithSlash.startsWith('/')) {
      // Never expect this to happen at this point in time as
      // pathPrefix is set using `getExternalBaseUrl` which "Returns the
      // external HTTP base backend URL for a given plugin,
      // **without a trailing slash.**". But in case this changes in future, we
      // need to drop a / on either pathPrefix or routeWithSlash
      routeWithSlash = routeWithSlash.substring(1);
    }

    // The ? makes the slash optional for the rewrite, so that a base path without an ending slash
    // will also be matched (e.g. '/sample' and then requesting just '/api/proxy/sample' without an
    // ending slash). Otherwise the target gets called with the full '/api/proxy/sample' path
    // appended.
    fullConfig.pathRewrite = {
      [`^${pathPrefix}${routeWithSlash}?`]: '/',
    };
  }

  // Default is to update the Host header to the target
  if (fullConfig.changeOrigin === undefined) {
    fullConfig.changeOrigin = true;
  }

  // Attach the logger to the proxy config
  fullConfig.logProvider = () => ({
    log: (message: string) => logger.info(redactQueryStrings(message)),
    debug: (message: string) => logger.debug(redactQueryStrings(message)),
    info: (message: string) => logger.info(redactQueryStrings(message)),
    warn: (message: string) => logger.warn(redactQueryStrings(message)),
    error: (message: string) => logger.error(redactQueryStrings(message)),
  });
  // http-proxy-middleware uses this log level to check if it should log the
  // requests that it proxies. Setting this to the most verbose log level
  // ensures that it always logs these requests. Our logger ends up deciding
  // if the logs are displayed or not.
  fullConfig.logLevel = 'debug';

  // Only return the allowed HTTP headers to not forward unwanted secret headers
  const requestHeaderAllowList = new Set<string>(
    [
      // allow all safe headers
      ...safeForwardHeaders,

      // allow all headers that are set by the proxy
      ...((fullConfig.headers && Object.keys(fullConfig.headers)) || []),

      // allow all configured headers
      ...(fullConfig.allowedHeaders || []),
    ].map(h => h.toLowerCase()),
  );

  if (credentialsPolicy === 'forward') {
    requestHeaderAllowList.add('authorization');
  }

  const isMethodAllowed = (method: string | undefined) =>
    fullConfig.allowedMethods?.includes(method ?? '') ?? true;

  // Use the custom middleware filter to do two things:
  //  1. Remove any headers not in the allow list to stop them being forwarded
  //  2. Only permit the allowed HTTP methods if configured
  //
  // We are filtering the proxy request headers here rather than in
  // `onProxyReq` because when global-agent is enabled then `onProxyReq`
  // fires _after_ the agent has already sent the headers to the proxy
  // target, causing a ERR_HTTP_HEADERS_SENT crash
  const filter = (_pathname: string, req: http.IncomingMessage): boolean => {
    const headerNames = Object.keys(req.headers);
    headerNames.forEach(h => {
      if (!requestHeaderAllowList.has(h.toLowerCase())) {
        delete req.headers[h];
      }
    });

    return isMethodAllowed(req.method);
  };
  // Makes http-proxy-middleware logs look nicer and include the mount path
  filter.toString = () => route;

  // Only forward the allowed HTTP headers to not forward unwanted secret headers
  const responseHeaderAllowList = new Set<string>(
    [
      // allow all safe headers
      ...safeForwardHeaders,

      // allow all configured headers
      ...(fullConfig.allowedHeaders || []),
    ].map(h => h.toLowerCase()),
  );

  fullConfig.onProxyRes = (
    proxyRes: http.IncomingMessage,
    _,
    res: express.Response,
  ) => {
    // only forward the allowed headers in backend->client
    const headerNames = Object.keys(proxyRes.headers);

    headerNames.forEach(h => {
      if (!responseHeaderAllowList.has(h.toLowerCase())) {
        delete proxyRes.headers[h];
      }
    });

    // handle SSE connections closed by the backend
    // https://github.com/chimurai/http-proxy-middleware/discussions/765
    proxyRes.on('close', () => {
      if (!res.writableEnded) {
        res.end();
      }
    });
  };

  if (reviveConsumedRequestBodies) {
    fullConfig.onProxyReq = fixRequestBody;
  }

  const proxyMiddleware = createProxyMiddleware(filter, fullConfig);
  if (
    credentialsPolicy === 'dangerously-allow-unauthenticated' ||
    disableDefaultAuthPolicy
  ) {
    return proxyMiddleware;
  }

  return (req, res, next) => {
    if (!isMethodAllowed(req.method)) {
      proxyMiddleware(req, res, next);
      return;
    }

    httpAuthService
      .credentials(req, { allow: ['user', 'service'] })
      .then(() => proxyMiddleware(req, res, next), next);
  };
}

function readProxyConfig(
  config: RootConfigService,
  logger: LoggerService,
): JsonObject {
  const endpoints = config
    .getOptionalConfig('proxy.endpoints')
    ?.get<JsonObject>();
  if (endpoints) {
    return endpoints;
  }

  const root = config.getOptionalConfig('proxy')?.get<JsonObject>();
  if (!root) {
    return {};
  }

  const rootEndpoints = Object.fromEntries(
    Object.entries(root).filter(([key]) => key.startsWith('/')),
  );
  if (Object.keys(rootEndpoints).length === 0) {
    return {};
  }

  logger.warn(
    "Configuring proxy endpoints in the root 'proxy' configuration is deprecated. Move this configuration to 'proxy.endpoints' instead.",
  );

  return rootEndpoints;
}

/** @internal */
export async function createRouter(
  options: RouterOptions,
): Promise<express.Router> {
  const router = Router();
  let currentRouter = Router();

  const skipInvalidProxies =
    options.config.getOptionalBoolean('proxy.skipInvalidProxies') ?? false;
  const reviveConsumedRequestBodies =
    options.config.getOptionalBoolean('proxy.reviveConsumedRequestBodies') ??
    false;
  const proxyOptions = {
    disableDefaultAuthPolicy:
      options.config.getOptionalBoolean(
        'backend.auth.dangerouslyDisableDefaultAuthPolicy',
      ) ?? false,
    skipInvalidProxies,
    reviveConsumedRequestBodies,
    logger: options.logger,
  };

  const pathPrefix = '/api/proxy';

  const proxyConfig: ProxyConfig = {
    ...(options.additionalEndpoints ?? {}),
    ...readProxyConfig(options.config, options.logger),
  };

  configureMiddlewares(
    proxyOptions,
    currentRouter,
    pathPrefix,
    proxyConfig,
    options.httpAuthService,
    options.httpRouterService,
  );
  router.use((...args) => currentRouter(...args));

  if (options.config.subscribe) {
    let currentKey = JSON.stringify(proxyConfig);

    options.config.subscribe(() => {
      const newProxyConfig = readProxyConfig(options.config, options.logger);
      const newKey = JSON.stringify(newProxyConfig);

      if (currentKey !== newKey) {
        currentKey = newKey;
        currentRouter = Router();
        configureMiddlewares(
          proxyOptions,
          currentRouter,
          pathPrefix,
          newProxyConfig,
          options.httpAuthService,
          options.httpRouterService,
        );
      }
    });
  }

  options.httpRouterService.use(router);
  return router;
}

function configureMiddlewares(
  options: {
    disableDefaultAuthPolicy: boolean;
    reviveConsumedRequestBodies: boolean;
    skipInvalidProxies: boolean;
    logger: LoggerService;
  },
  router: express.Router,
  pathPrefix: string,
  proxyConfig: ProxyConfig,
  httpAuthService: HttpAuthService,
  httpRouterService: HttpRouterService,
) {
  Object.entries(proxyConfig).forEach(([route, proxyRouteConfig]) => {
    try {
      const credentialsPolicy = readCredentialsPolicy(route, proxyRouteConfig);
      router.use(
        route,
        (req, res, next) => {
          try {
            const p = decodeURIComponent(req.url.split('?')[0]);
            if (!p.replace(/\\/g, '/').split('/').includes('..')) {
              next();
              return;
            }
          } catch {
            // malformed encoding
          }
          res.sendStatus(400);
        },
        buildMiddleware(
          pathPrefix,
          options.logger,
          route,
          proxyRouteConfig,
          httpAuthService,
          options.disableDefaultAuthPolicy,
          options.reviveConsumedRequestBodies,
        ),
      );

      if (credentialsPolicy === 'dangerously-allow-unauthenticated') {
        httpRouterService.addAuthPolicy({
          path: route,
          allow: 'unauthenticated',
        });
      }
    } catch (e) {
      if (options.skipInvalidProxies) {
        options.logger.warn(`skipped configuring ${route} due to ${e.message}`);
      } else {
        throw e;
      }
    }
  });
}
