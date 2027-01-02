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
import { createBackend } from '@backstage/backend-defaults';
import { Backend } from '@backstage/backend-app-api';
import { mockServices } from '@backstage/backend-test-utils';
import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { Router } from 'express';
import { EventSource } from 'eventsource';
import * as http from 'node:http';
import { AddressInfo } from 'node:net';
import { text } from 'node:stream/consumers';
import waitForExpect from 'wait-for-expect';

describe('gateway', () => {
  let backend: Backend;
  let anotherBackend: Backend;

  const dummyPlugin = createBackendPlugin({
    pluginId: 'dummy',
    register(env) {
      env.registerInit({
        deps: {
          httpRouter: coreServices.httpRouter,
        },
        async init({ httpRouter }) {
          const router = Router();
          router.get('/foo', (_req, res) => {
            res.json({ foo: true });
          });

          httpRouter.use(router);
        },
      });
    },
  });

  const targetRequests: Array<{
    url?: string;
    connection?: string;
    hops?: string | string[];
  }> = [];
  const targetServer = http.createServer((req, res) => {
    if (req.url?.endsWith('/reset')) {
      res.write('partial', () => req.socket.resetAndDestroy());
      return;
    }
    targetRequests.push({
      url: req.url,
      connection: req.headers.connection,
      hops: req.headers['backstage-gateway-hops'],
    });
    res.end('ok');
  });

  const discovery = mockServices.discovery.mock({
    async getBaseUrl(pluginId) {
      if (pluginId === 'external-plugin') {
        return 'http://localhost:7778/api/external-plugin';
      }
      if (pluginId === 'target-plugin') {
        const { port } = targetServer.address() as AddressInfo;
        return `http://localhost:${port}/api/target-plugin`;
      }
      if (pluginId === 'unreachable-plugin') {
        return 'http://localhost:1/internal/unreachable-plugin';
      }
      return `http://localhost:7777/api/${pluginId}`;
    },
  });

  beforeAll(async () => {
    backend = createBackend();
    backend.add(mockServices.rootHttpRouter.factory());
    backend.add(
      mockServices.rootConfig.factory({
        data: {
          backend: { baseUrl: 'http://localhost:7777', listen: { port: 7777 } },
        },
      }),
    );
    backend.add(mockServices.auth.factory());
    backend.add(mockServices.httpAuth.factory());
    backend.add(discovery.factory);
    backend.add(dummyPlugin);
    backend.add(import('./'));

    anotherBackend = createBackend();
    anotherBackend.add(mockServices.rootHttpRouter.factory());
    anotherBackend.add(
      mockServices.rootConfig.factory({
        data: {
          backend: { baseUrl: 'http://localhost:7778', listen: { port: 7778 } },
        },
      }),
    );
    anotherBackend.add(mockServices.auth.factory());
    anotherBackend.add(mockServices.httpAuth.factory());
    anotherBackend.add(mockServices.discovery.factory());
    anotherBackend.add(
      createBackendPlugin({
        pluginId: 'external-plugin',
        register(env) {
          env.registerInit({
            deps: {
              rootHttpRouter: coreServices.rootHttpRouter,
              httpRouter: coreServices.httpRouter,
            },
            async init({ httpRouter }) {
              const router = Router();
              router.get('/foo', (_req, res) => {
                res.json({ bar: true });
              });

              router.get('/endpoint-sse', async (_req, res) => {
                res.setHeader('Content-Type', 'text/event-stream');
                res.setHeader('Cache-Control', 'no-cache');
                res.setHeader('Connection', 'keep-alive');

                // Send periodic updates
                let data = { timestamp: new Date().toISOString() };
                res.write(`data: ${JSON.stringify(data)}\n\n`);
                res.flush();
                await pause(50);

                data = { timestamp: new Date().toISOString() };
                res.write(`data: ${JSON.stringify(data)}\n\n`);
                res.flush();
                await pause(50);

                data = { timestamp: new Date().toISOString() };
                res.write(`data: ${JSON.stringify(data)}\n\n`);
                res.flush();
                await pause(50);

                res.destroy();
              });

              httpRouter.use(router);
            },
          });
        },
      }),
    );
    await Promise.all([
      backend.start(),
      anotherBackend.start(),
      new Promise<void>(resolve =>
        targetServer.listen(0, 'localhost', resolve),
      ),
    ]);
  }, 30_000);

  afterAll(async () => {
    await backend.stop();
    await anotherBackend.stop();
    await new Promise(resolve => targetServer.close(resolve));
  });

  it('should invoke the endpoint of an installed plugin', async () => {
    const response = await fetch('http://localhost:7777/api/dummy/foo');
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data).toEqual({ foo: true });
  });

  it('should proxy requests for unknown plugins', async () => {
    const response = await fetch(
      'http://localhost:7777/api/external-plugin/foo',
    );
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data).toEqual({ bar: true });
  });

  it('should forward requests to the plugin backend like earlier versions', async () => {
    for (const [path, headers] of [
      ['/api/target-plugin', {}],
      ['/api/target-plugin/', {}],
      ['/api/target-plugin/a//b/?c=//d', {}],
      ['/api/target-plugin/x/http://example.com/a', {}],
      ['/api/target-plugin/hops', { 'backstage-gateway-hops': '1' }],
    ] as const) {
      const response = await fetch(`http://localhost:7777${path}`, {
        headers,
      });
      expect(response.status).toBe(200);
      await expect(response.text()).resolves.toBe('ok');
    }

    // The base path of the plugin and the request path are joined with
    // repeated slashes collapsed and the trailing slash and query kept, the
    // hop count is increased, and connections are not kept alive
    expect(targetRequests).toEqual([
      { url: '/api/target-plugin/', connection: 'close', hops: '1' },
      { url: '/api/target-plugin/', connection: 'close', hops: '1' },
      { url: '/api/target-plugin/a/b/?c=//d', connection: 'close', hops: '1' },
      {
        url: '/api/target-plugin/x/http://example.com/a',
        connection: 'close',
        hops: '1',
      },
      { url: '/api/target-plugin/hops', connection: 'close', hops: '2' },
    ]);
  });

  it('should not reveal the base path of an unreachable plugin backend', async () => {
    for (const headers of [{}, { expect: '100-continue' }]) {
      const response = await new Promise<http.IncomingMessage>(
        (resolve, reject) =>
          http
            .get(
              'http://localhost:7777/api/unreachable-plugin/a?b=c',
              // The global agent can be shared with other test files
              { headers, agent: false },
              resolve,
            )
            .on('error', reject),
      );
      expect(response.statusCode).toBe(504);
      await expect(text(response)).resolves.toBe(
        'Error occurred while trying to proxy: localhost:7777/a?b=c',
      );
    }
  });

  it('should not complete a response that breaks off', async () => {
    await expect(
      fetch('http://localhost:7777/api/target-plugin/reset').then(r =>
        r.text(),
      ),
    ).rejects.toThrow();
  });

  it('should detect looped requests', async () => {
    const response = await fetch(
      'http://localhost:7777/api/nonexistent-plugin/foo',
    );
    expect(response.status).toBe(508);

    const data = await response.json();
    expect(data).toEqual({
      error: {
        name: 'LoopDetectedError',
        message: 'Maximum proxy hop count exceeded (3)',
      },
    });
  });

  it('should detect looped requests with intentional negative hop count', async () => {
    const response = await fetch(
      'http://localhost:7777/api/nonexistent-plugin/foo',
      {
        headers: {
          'backstage-gateway-hops': '-1000000',
        },
      },
    );
    expect(response.status).toBe(508);

    const data = await response.json();
    expect(data).toEqual({
      error: {
        name: 'LoopDetectedError',
        message: 'Maximum proxy hop count exceeded (3)',
      },
    });
  });

  it('should close the response for sse connections', async () => {
    const eventSource = new EventSource(
      'http://localhost:7777/api/external-plugin/endpoint-sse',
    );

    const mockOnMessage = jest.fn();
    const mockOnError = jest.fn();
    eventSource.addEventListener('message', mockOnMessage);
    eventSource.addEventListener('error', mockOnError);

    await waitForExpect(() => {
      expect(mockOnMessage).toHaveBeenCalledTimes(3);
      expect(mockOnError).toHaveBeenCalled();
    });
  });
});

function pause(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
