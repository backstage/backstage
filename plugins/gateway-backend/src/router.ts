/*
 * Copyright 2025 The Backstage Authors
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
  DiscoveryService,
  RootInstanceMetadataService,
  LoggerService,
} from '@backstage/backend-plugin-api';
import { Request, Response, NextFunction } from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { context } from '@opentelemetry/api';
import { getRPCMetadata } from '@opentelemetry/core';

const MAX_HOPS = 3;
const HOPS_HEADER = 'backstage-gateway-hops';

// Joins the base path of the plugin and the request path the way
// http-proxy-middleware did before version 4: repeated slashes are collapsed,
// except after the first "http:" and "https:", and a trailing slash of the
// request path is kept, also when the request path is just "/".
function joinPaths(basePath: string, requestPath: string): string {
  const [path, ...query] = requestPath.split('?');
  const joinedPath = [basePath, path]
    .filter(Boolean)
    .join('/')
    .replace(/\/+/g, '/')
    .replace('http:/', 'http://')
    .replace('https:/', 'https://');
  return [joinedPath, ...query].join('?');
}

export async function createRouter({
  discovery,
  instanceMeta,
  logger,
}: {
  discovery: DiscoveryService;
  instanceMeta: RootInstanceMetadataService;
  logger: LoggerService;
}) {
  const plugins = await instanceMeta.getInstalledPlugins();
  const localPluginIds = new Set(plugins.map(f => f.pluginId));

  const proxy = createProxyMiddleware({
    changeOrigin: true,
    // Do not keep connections to the plugin backends alive, like earlier
    // versions of http-proxy-middleware
    agent: false,
    // Proxy to the origin of the plugin backend, with its base path and the
    // request path joined here rather than in http-proxy-middleware, to keep
    // sending the same paths as earlier versions did
    router: async (req: Request<{ pluginId: string }>) => {
      const pluginId = req.params.pluginId;
      const baseUrl = new URL(await discovery.getBaseUrl(pluginId));
      req.url = joinPaths(baseUrl.pathname, req.url);
      // Node.js has already responded to this header, and proxyReq below isn't
      // called for requests that have it
      delete req.headers.expect;
      return baseUrl.origin;
    },
    on: {
      proxyReq(proxyReq, req: Request<{ pluginId: string }>, res) {
        // The default error handler ends the response, which would then look
        // complete if the connection breaks in the middle of it
        proxyReq.prependListener('error', () => {
          if (res.headersSent) {
            res.destroy();
          }
        });

        // Error responses include the URL, and shouldn't reveal the base path of
        // the plugin backend
        req.url = req.originalUrl.slice(req.baseUrl.length) || '/';

        const currentHops =
          Math.max(parseInt(req.headers[HOPS_HEADER] as string, 10), 0) || 0;

        proxyReq.setHeader(HOPS_HEADER, currentHops + 1);
      },
      proxyRes(proxyRes, _req, res) {
        // https://github.com/chimurai/http-proxy-middleware/discussions/765
        proxyRes.on('close', () => {
          if (!res.writableEnded) {
            res.end();
          }
        });
      },
    },
  });

  return function proxyMiddleware(
    req: Request<{ pluginId: string }>,
    res: Response,
    next: NextFunction,
  ) {
    if (localPluginIds.has(req.params.pluginId)) {
      next();
      return;
    }

    const currentHops = parseInt(req.headers[HOPS_HEADER] as string, 10) || 0;
    if (currentHops >= MAX_HOPS) {
      logger.warn(
        `Proxy loop detected for plugin '${req.params.pluginId}': request exceeded maximum hop count (${currentHops})`,
      );
      res.status(508).json({
        error: {
          name: 'LoopDetectedError',
          message: `Maximum proxy hop count exceeded (${currentHops})`,
        },
      });
      return;
    }

    const rpcMetadata = getRPCMetadata(context.active());
    if (rpcMetadata) {
      rpcMetadata.route = req.baseUrl;
    }

    proxy(req, res, next);
  };
}
