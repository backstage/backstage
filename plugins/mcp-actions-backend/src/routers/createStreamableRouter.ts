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
import { AsyncLocalStorage } from 'node:async_hooks';
import PromiseRouter from 'express-promise-router';
import { Router } from 'express';
import { performance } from 'node:perf_hooks';
import { format } from 'node:util';
import { McpService } from '../services/McpService';
import {
  createMcpHandler,
  SUPPORTED_PROTOCOL_VERSIONS,
} from '@modelcontextprotocol/server';
import { toNodeHandler } from '@modelcontextprotocol/node';
import { toError } from '@backstage/errors';
import { TracingService } from '@backstage/backend-plugin-api/alpha';
import {
  AuditorService,
  AuditorServiceEvent,
  HttpAuthService,
  LoggerService,
} from '@backstage/backend-plugin-api';
import { MetricsService } from '@backstage/backend-plugin-api/alpha';
import { bucketBoundaries, McpServerSessionAttributes } from '../metrics';
import { McpServerConfig } from '../config';
import { toJsonRpcError } from './errorResponse';

// The SDK exports no constant for the 2026-07-28 revision. The list bounds
// the values that a client can put on the metric attribute.
const KNOWN_PROTOCOL_VERSIONS: ReadonlySet<string> = new Set([
  ...SUPPORTED_PROTOCOL_VERSIONS,
  '2026-07-28',
]);

export const createStreamableRouter = ({
  mcpService,
  httpAuth,
  logger,
  metrics,
  tracing,
  auditor,
  serverConfig,
}: {
  mcpService: McpService;
  logger: LoggerService;
  httpAuth: HttpAuthService;
  metrics: MetricsService;
  tracing: TracingService;
  auditor: AuditorService;
  serverConfig?: McpServerConfig;
}): Router => {
  const router = PromiseRouter();

  const sessionDuration = metrics.createHistogram<McpServerSessionAttributes>(
    'mcp.server.session.duration',
    {
      description:
        'The duration of the MCP session as observed on the MCP server',
      unit: 's',
      advice: { explicitBucketBoundaries: bucketBoundaries },
    },
  );

  router.post('/', async (req, res) => {
    const sessionStart = performance.now();

    const protocolVersion = req.get('mcp-protocol-version');
    const baseAttributes: McpServerSessionAttributes = {
      ...(protocolVersion &&
        KNOWN_PROTOCOL_VERSIONS.has(protocolVersion) && {
          'mcp.protocol.version': protocolVersion,
        }),
      'network.transport': 'tcp',
      'network.protocol.name': 'http',
    };

    let connectionEvent: AuditorServiceEvent | undefined;

    try {
      connectionEvent = await auditor.createEvent({
        eventId: 'connection',
        request: req,
        meta: { transport: 'streamable', actionType: 'established' },
      });

      const credentials = await httpAuth.credentials(req);

      // One handler per request, so that the factory closes over the
      // credentials of this request. Stateless serving lets several backend
      // instances run without sticky sessions.
      const handler = createMcpHandler(
        () => mcpService.getServer({ credentials, serverConfig, req }),
        {
          onerror: err => logger.error(err.message),
          // The SDK calls these with console-style arguments.
          logger: {
            debug: (...args) => logger.debug(format(...args)),
            warn: (...args) => logger.warn(format(...args)),
          },
        },
      );

      const ctx = tracing.propagation.extract(
        tracing.context.active(),
        req.headers,
      );
      await tracing.context.with(ctx, () =>
        toNodeHandler(handler)(req, res, req.body),
      );

      await connectionEvent.success();

      // The close event is emitted from the socket, so bind the handler to
      // the async context of this request.
      res.on(
        'close',
        AsyncLocalStorage.bind(async () => {
          await handler.close();

          const durationSeconds = (performance.now() - sessionStart) / 1000;

          sessionDuration.record(durationSeconds, baseAttributes);

          const e = await auditor.createEvent({
            eventId: 'connection',
            request: req,
            meta: { transport: 'streamable', actionType: 'closed' },
          });
          await e.success();
        }),
      );
    } catch (error) {
      const err = toError(error);
      const errorType = err.name;

      const { status, code, message } = toJsonRpcError(err);
      if (status >= 500) {
        logger.error(err.message);
      } else {
        logger.warn(err.message);
      }

      if (!res.headersSent) {
        res.status(status).json({
          jsonrpc: '2.0',
          error: {
            code: code,
            message: message,
          },
          id: null,
        });
      }

      const durationSeconds = (performance.now() - sessionStart) / 1000;

      sessionDuration.record(durationSeconds, {
        ...baseAttributes,
        'error.type': errorType,
      });

      await connectionEvent?.fail({ error: err });
    }
  });

  router.get('/', async (_, res) => {
    // We only support POST requests, so we return a 405 error for all other methods.
    res.writeHead(405).end(
      JSON.stringify({
        jsonrpc: '2.0',
        error: {
          code: -32000,
          message: 'Method not allowed.',
        },
        id: null,
      }),
    );
  });

  router.delete('/', async (_, res) => {
    // We only support POST requests, so we return a 405 error for all other methods.
    res.writeHead(405).end(
      JSON.stringify({
        jsonrpc: '2.0',
        error: {
          code: -32000,
          message: 'Method not allowed.',
        },
        id: null,
      }),
    );
  });

  return router;
};
