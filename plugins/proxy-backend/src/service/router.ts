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
  Options,
} from 'http-proxy-middleware';
import http from 'node:http';
import { format } from 'node:util';
import { JsonObject } from '@backstage/types';
import {
  DiscoveryService,
  HttpAuthService,
  HttpRouterService,
  LoggerService,
  RootConfigService,
} from '@backstage/backend-plugin-api';
import { ProxyConfig } from '@backstage/plugin-proxy-node/alpha';
import {
  createRedirectHandler,
  MAX_REDIRECTS,
  skippedLocations,
} from './redirects';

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
  additionalEndpoints?: Record<string, string | ProxyConfig>;
}

type CredentialsPolicy =
  | 'require'
  | 'forward'
  | 'dangerously-allow-unauthenticated';

// Query strings can contain secrets, so they are left out of the logs
function formatLogMessage(...args: unknown[]): string {
  return format(...args).replace(/\?\S+/g, '');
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

// Joins the target path and the request path the way http-proxy-middleware did
// before version 4: repeated slashes are collapsed, except after the first
// "http:" and "https:", and a trailing slash of the request path is kept, also
// when the request path is just "/".
function joinPaths(targetPath: string, requestPath: string): string {
  const [path, ...query] = requestPath.split('?');
  const joinedPath = [targetPath, path]
    .filter(Boolean)
    .join('/')
    .replace(/\/+/g, '/')
    .replace('http:/', 'http://')
    .replace('https:/', 'https://');
  return [joinedPath, ...query].join('?');
}

/** The responses with a location that options such as autoRewrite apply to */
const REWRITTEN_STATUSES = [201, 301, 302, 303, 307, 308];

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
): express.RequestHandler {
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

  const pathRewriteRules = Object.entries(fullConfig.pathRewrite).map(
    ([pattern, replacement]) => ({ regex: new RegExp(pattern), replacement }),
  );

  // Join the target path and the rewritten request path here rather than in
  // http-proxy-middleware, to keep sending the same paths to the target as
  // earlier versions did. Skip this for the options outside of the config
  // schema that change how the target path is used.
  const { router, ignorePath, toProxy, prependPath, forward } =
    fullConfig as Options;
  const target = new URL(fullConfig.target);
  let targetPath = '';
  if (!router && !ignorePath && !toProxy && !forward) {
    targetPath =
      prependPath === false ? '' : `${target.pathname}${target.search}`;
    target.pathname = '/';
    target.search = '';
  }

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

  // Node.js has already responded to this header, and http-proxy-middleware
  // doesn't call `onProxyReq` for requests that have it
  requestHeaderAllowList.delete('expect');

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

  // Only forward the allowed HTTP headers to not forward unwanted secret headers
  const responseHeaderAllowList = new Set<string>(
    [
      // allow all safe headers
      ...safeForwardHeaders,

      // allow all configured headers
      ...(fullConfig.allowedHeaders || []),
    ].map(h => h.toLowerCase()),
  );

  const { hostRewrite, autoRewrite, protocolRewrite } = fullConfig;
  const rewritesLocations = hostRewrite || autoRewrite || protocolRewrite;
  const rewriteLocation = (location: string, requestHost?: string) => {
    if (!URL.canParse(location)) {
      return location;
    }
    const url = new URL(location);
    if (url.host !== target.host) {
      return location;
    }
    const host = hostRewrite || (autoRewrite && requestHost);
    if (host) {
      url.port = '';
      url.host = host;
    }
    if (protocolRewrite) {
      url.protocol = protocolRewrite;
    }
    return url.href;
  };

  const onProxyRes = (
    proxyRes: http.IncomingMessage,
    req: http.IncomingMessage,
    res: express.Response,
  ) => {
    const skippedLocation = skippedLocations.get(proxyRes);
    if (skippedLocation !== undefined) {
      proxyRes.headers.location = skippedLocation;
    }

    // only forward the allowed headers in backend->client
    const headerNames = Object.keys(proxyRes.headers);

    headerNames.forEach(h => {
      if (!responseHeaderAllowList.has(h.toLowerCase())) {
        delete proxyRes.headers[h];
      }
    });

    // http-proxy-middleware would make relative locations absolute, fail for
    // invalid ones, and keep the port of the target if the new host has none
    const { location } = proxyRes.headers;
    if (location && rewritesLocations) {
      delete proxyRes.headers.location;
      res.setHeader(
        'location',
        REWRITTEN_STATUSES.includes(proxyRes.statusCode!)
          ? rewriteLocation(location, req.headers.host)
          : location,
      );
    }

    // handle SSE connections closed by the backend
    // https://github.com/chimurai/http-proxy-middleware/discussions/765
    proxyRes.on('close', () => {
      if (!res.writableEnded) {
        res.end();
      }
    });
  };

  const rewrittenPaths = new WeakMap<http.IncomingMessage, string>();
  const handleRedirects = createRedirectHandler();

  // This is called for the request to the target, and then for each redirect
  // that is followed
  const onProxyReq = (
    proxyReq: http.ClientRequest,
    req: express.Request,
    res: express.Response,
    options: { target?: unknown; headers?: Options['headers'] },
  ) => {
    // The default error handler ends the response, which would then look
    // complete if the connection breaks in the middle of it
    proxyReq.prependListener('error', () => {
      if (res.headersSent) {
        res.destroy();
      }
    });

    const rewrittenPath = rewrittenPaths.get(req);
    if (rewrittenPath !== undefined) {
      // Error responses include the URL, and shouldn't reveal the target path
      req.url = rewrittenPath;
    }
    // Locations can't be resolved against IPv6 targets, as they aren't URLs
    const currentTarget =
      options.target instanceof URL ? options.target : target;
    options.target = currentTarget;
    if (fullConfig.followRedirects) {
      handleRedirects(proxyReq, req, currentTarget, options);
    }
    if (reviveConsumedRequestBodies) {
      fixRequestBody(proxyReq, req);
    }
    // The request is otherwise ended when all of the body has been read, which
    // has already happened if another middleware consumed it
    if (
      fullConfig.followRedirects &&
      rewrittenPath !== undefined &&
      req.readableEnded
    ) {
      proxyReq.end();
    }
    rewrittenPaths.delete(req);
  };

  const proxyMiddleware = createProxyMiddleware<
    express.Request,
    express.Response
  >({
    // Do not keep connections to the target alive, like earlier versions of
    // http-proxy-middleware, unless an agent is passed in.
    agent: false,
    ...fullConfig,
    ...(fullConfig.followRedirects && { followRedirects: MAX_REDIRECTS }),
    target: target.toString(),
    pathFilter: filter,
    pathRewrite: (path, req) => {
      const rule = pathRewriteRules.find(r => r.regex.test(path));
      const rewrittenPath = rule
        ? path.replace(rule.regex, rule.replacement)
        : path;
      rewrittenPaths.set(req, rewrittenPath);
      return joinPaths(targetPath, rewrittenPath);
    },
    // http-proxy-middleware logs each proxied request at the info level
    logger: {
      info: (...args: unknown[]) => logger.debug(formatLogMessage(...args)),
      warn: (...args: unknown[]) => logger.warn(formatLogMessage(...args)),
      error: (...args: unknown[]) => logger.error(formatLogMessage(...args)),
    },
    on: {
      proxyRes: onProxyRes,
      proxyReq: onProxyReq,
    },
  });

  // The path rewrites apply to the full request path, so hand the full path to
  // http-proxy-middleware, and restore the routed path if it passes the request
  // on.
  const proxy: express.RequestHandler = (req, res, next) => {
    const url = req.url;
    req.url = req.originalUrl;
    proxyMiddleware(req, res, err => {
      req.url = url;
      next(err);
    });
  };

  if (
    credentialsPolicy === 'dangerously-allow-unauthenticated' ||
    disableDefaultAuthPolicy
  ) {
    return proxy;
  }

  return (req, res, next) => {
    if (!isMethodAllowed(req.method)) {
      proxy(req, res, next);
      return;
    }

    httpAuthService
      .credentials(req, { allow: ['user', 'service'] })
      .then(() => proxy(req, res, next), next);
  };
}

function readProxyConfig(
  config: RootConfigService,
  logger: LoggerService,
): Record<string, string | ProxyConfig> {
  const endpoints = config
    .getOptionalConfig('proxy.endpoints')
    ?.get<Record<string, string | ProxyConfig>>();
  if (endpoints) {
    return endpoints;
  }

  const root = config.getOptionalConfig('proxy')?.get<JsonObject>();
  if (!root) {
    return {};
  }

  const rootEndpoints = Object.fromEntries(
    Object.entries(root).filter(([key]) => key.startsWith('/')),
  ) as Record<string, string | ProxyConfig>;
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

  const proxyConfig: Record<string, string | ProxyConfig> = {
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
  proxyConfig: Record<string, string | ProxyConfig>,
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
