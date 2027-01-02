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
import PromiseRouter from 'express-promise-router';
import { Router } from 'express';
import { performance } from 'node:perf_hooks';
import { McpService } from '../services/McpService';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { LATEST_PROTOCOL_VERSION } from '@modelcontextprotocol/sdk/types.js';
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

    const baseAttributes: McpServerSessionAttributes = {
      'mcp.protocol.version': LATEST_PROTOCOL_VERSION,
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

      const server = mcpService.getServer({
        credentials: await httpAuth.credentials(req),
        serverConfig,
        req,
      });

      const transport = new StreamableHTTPServerTransport({
        // stateless implementation for now, so that we can support multiple
        // instances of the server backend, and avoid sticky sessions.
        sessionIdGenerator: undefined,
      });

      await server.connect(transport);

      // A client can disconnect while handleRequest is still streaming the response.
      const closed = new Promise<void>(resolve => {
        res.once('close', () => resolve());
      }).then(() => server.close());

      const ctx = tracing.propagation.extract(
        tracing.context.active(),
        req.headers,
      );
      await tracing.context.with(ctx, () =>
        transport.handleRequest(req, res, req.body),
      );

      await connectionEvent.success();
      await closed;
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
      return;
    }

    const durationSeconds = (performance.now() - sessionStart) / 1000;
    sessionDuration.record(durationSeconds, baseAttributes);

    const closedEvent = await auditor.createEvent({
      eventId: 'connection',
      request: req,
      meta: { transport: 'streamable', actionType: 'closed' },
    });
    await closedEvent.success();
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
