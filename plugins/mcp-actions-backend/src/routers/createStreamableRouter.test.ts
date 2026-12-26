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

import { mockServices } from '@backstage/backend-test-utils';
import {
  metricsServiceMock,
  tracingServiceMock,
} from '@backstage/backend-test-utils/alpha';
import {
  AuthenticationError,
  ForwardedError,
  NotAllowedError,
} from '@backstage/errors';
import express from 'express';
import { AsyncLocalStorage } from 'node:async_hooks';
import request from 'supertest';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { McpService } from '../services/McpService';
import { createStreamableRouter } from './createStreamableRouter';

jest.mock('@modelcontextprotocol/server', () => ({
  ...jest.requireActual('@modelcontextprotocol/server'),
  createMcpHandler: jest.fn(),
}));

jest.mock('@modelcontextprotocol/node', () => ({
  toNodeHandler: () => async (_req: unknown, res: express.Response) => {
    // Start a streamed response and leave it open
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    res.write('\n');
  },
}));

describe('createStreamableRouter', () => {
  const setup = () => {
    const httpAuth = mockServices.httpAuth.mock();
    const logger = mockServices.logger.mock();
    const auditor = mockServices.auditor.mock();
    const metrics = metricsServiceMock.mock();
    const tracing = tracingServiceMock.mock();
    const mcpService = { getServer: jest.fn() };

    const connectionEvent = { success: jest.fn(), fail: jest.fn() };
    auditor.createEvent.mockResolvedValue(connectionEvent);

    const record = jest.fn();
    metrics.createHistogram.mockReturnValue({ record });

    const app = express();
    app.use(express.json());
    app.use(
      createStreamableRouter({
        mcpService: mcpService as unknown as McpService,
        httpAuth,
        logger,
        metrics,
        tracing,
        auditor,
      }),
    );

    return {
      app,
      httpAuth,
      logger,
      auditor,
      mcpService,
      connectionEvent,
      record,
    };
  };

  it.each([
    {
      name: 'AuthenticationError',
      error: new AuthenticationError('missing credentials'),
      status: 401,
      code: -32001,
      message: 'Unauthorized',
      logLevel: 'warn' as const,
    },
    {
      name: 'NotAllowedError',
      error: new NotAllowedError('not permitted'),
      status: 403,
      code: -32002,
      message: 'Forbidden',
      logLevel: 'warn' as const,
    },
    {
      name: 'Error',
      error: new Error('something broke'),
      status: 500,
      code: -32603,
      message: 'Internal server error',
      logLevel: 'error' as const,
    },
  ])(
    'responds with $status and JSON-RPC code $code when credentials fail with $name',
    async ({ name, error, status, code, message, logLevel }) => {
      const { app, httpAuth, logger, mcpService, connectionEvent, record } =
        setup();
      httpAuth.credentials.mockRejectedValue(error);

      const response = await request(app)
        .post('/')
        .set('MCP-Protocol-Version', '2025-11-25')
        .send({ jsonrpc: '2.0', method: 'tools/list', id: 1 });

      expect(response.status).toBe(status);
      expect(response.body).toEqual({
        jsonrpc: '2.0',
        error: { code, message },
        id: null,
      });
      expect(mcpService.getServer).not.toHaveBeenCalled();
      expect(logger[logLevel]).toHaveBeenCalledWith(error.message);
      expect(
        logger[logLevel === 'warn' ? 'error' : 'warn'],
      ).not.toHaveBeenCalled();
      expect(connectionEvent.fail).toHaveBeenCalledWith({ error });
      expect(connectionEvent.success).not.toHaveBeenCalled();
      expect(record).toHaveBeenCalledWith(expect.any(Number), {
        'mcp.protocol.version': '2025-11-25',
        'network.transport': 'tcp',
        'network.protocol.name': 'http',
        'error.type': name,
      });
    },
  );

  it('responds with a JSON-RPC 401 when the auditor fails to resolve credentials', async () => {
    const { app, httpAuth, logger, mcpService, auditor, connectionEvent } =
      setup();
    auditor.createEvent.mockRejectedValue(
      new ForwardedError(
        'Could not resolve credentials',
        new AuthenticationError('invalid token'),
      ),
    );

    const response = await request(app)
      .post('/')
      .send({ jsonrpc: '2.0', method: 'tools/list', id: 1 });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      jsonrpc: '2.0',
      error: { code: -32001, message: 'Unauthorized' },
      id: null,
    });
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('Could not resolve credentials'),
    );
    expect(logger.error).not.toHaveBeenCalled();
    expect(httpAuth.credentials).not.toHaveBeenCalled();
    expect(mcpService.getServer).not.toHaveBeenCalled();
    expect(connectionEvent.fail).not.toHaveBeenCalled();
  });

  it('should clean up a closed connection in the async context of its request', async () => {
    const asyncStorage = new AsyncLocalStorage<string>();

    const auditor = mockServices.auditor.mock();
    const closedAuditStores: Array<string | undefined> = [];
    let onClosedAuditSuccess: () => void = () => {};
    const closedAuditSucceeded = new Promise<void>(resolve => {
      onClosedAuditSuccess = resolve;
    });
    auditor.createEvent.mockImplementation(async options => {
      if (options.meta?.actionType === 'closed') {
        closedAuditStores.push(asyncStorage.getStore());
      }
      return {
        success: jest.fn(async () => {
          if (options.meta?.actionType === 'closed') {
            closedAuditStores.push(asyncStorage.getStore());
            onClosedAuditSuccess();
          }
        }),
        fail: jest.fn(),
      };
    });

    const metrics = metricsServiceMock.mock();
    const sessionDurationStores: Array<string | undefined> = [];
    metrics.createHistogram.mockImplementation(
      () =>
        ({
          record: () => sessionDurationStores.push(asyncStorage.getStore()),
        } as any),
    );

    const closeStores: Array<string | undefined> = [];
    jest.mocked(createMcpHandler).mockReturnValue({
      close: jest.fn(async () => {
        closeStores.push(asyncStorage.getStore());
      }),
    } as unknown as ReturnType<typeof createMcpHandler>);
    const mcpService = {} as McpService;

    const logger = mockServices.logger.mock();
    const app = express()
      .use((_req, _res, next) => asyncStorage.run('request', next))
      .use(
        createStreamableRouter({
          mcpService,
          httpAuth: mockServices.httpAuth(),
          logger,
          metrics,
          tracing: tracingServiceMock.mock(),
          auditor,
        }),
      );

    // The client disconnects from the open stream, so the close event comes
    // from the socket rather than from the request's async context
    const req = request(app)
      .post('/')
      .send({})
      .parse((res, _) => {
        (res as unknown as NodeJS.ReadableStream).once('data', () =>
          req.abort(),
        );
      });
    req.catch(() => {
      // ignore 'aborted' error
    });
    await closedAuditSucceeded;

    expect(closeStores).toEqual(['request']);
    expect(sessionDurationStores).toEqual(['request']);
    expect(closedAuditStores).toEqual(['request', 'request']);

    const sdkLogger = jest.mocked(createMcpHandler).mock.calls[0][1]?.logger;
    sdkLogger?.warn?.('tool %s is invalid', 'foo');
    expect(logger.warn).toHaveBeenCalledWith('tool foo is invalid');
  });
});
