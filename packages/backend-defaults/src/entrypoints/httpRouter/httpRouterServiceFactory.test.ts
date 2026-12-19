/*
 * Copyright 2022 The Backstage Authors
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
  ServiceFactoryTester,
  mockCredentials,
  mockServices,
  startTestBackend,
} from '@backstage/backend-test-utils';
import { httpRouterServiceFactory } from './httpRouterServiceFactory';
import request from 'supertest';
import { AuthenticationError, NotAllowedError } from '@backstage/errors';
import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import Router from 'express-promise-router';
import type express from 'express';
import PlainExpress from 'express';
import { request as httpRequest, IncomingMessage, Server } from 'node:http';
import { Duplex, PassThrough } from 'node:stream';
import { once } from 'node:events';

describe('httpRouterFactory', () => {
  it('should register plugin paths', async () => {
    const rootHttpRouter = mockServices.rootHttpRouter.mock();
    const lifecycle = mockServices.lifecycle.mock();
    const tester = ServiceFactoryTester.from(httpRouterServiceFactory, {
      dependencies: [rootHttpRouter.factory, lifecycle.factory],
    });

    const router1 = await tester.getSubject('test1');
    router1.use(() => {});
    expect(rootHttpRouter.use).toHaveBeenCalledTimes(1);
    expect(rootHttpRouter.use).toHaveBeenCalledWith(
      '/api/test1',
      expect.any(Function),
    );

    expect(lifecycle.addStartupHook).toHaveBeenCalledTimes(1);
    expect(lifecycle.addShutdownHook).toHaveBeenCalledTimes(1);
    const handler = jest.fn();
    router1.addWebSocketHandler({
      path: '/events',
      handler: handler,
      authPolicy: 'unauthenticated',
    });
    expect(rootHttpRouter.addWebSocketHandler).toHaveBeenCalledWith({
      path: '/api/test1/events',
      handler: expect.any(Function),
    });
    expect(() =>
      router1.addWebSocketHandler({ path: 'events', handler: handler }),
    ).toThrow('must start with /');

    router1.addWebSocketHandler({ path: '/other', handler });
    expect(lifecycle.addStartupHook).toHaveBeenCalledTimes(2);
    expect(lifecycle.addShutdownHook).toHaveBeenCalledTimes(2);
    const router2 = await tester.getSubject('test2');
    expect(lifecycle.addStartupHook).toHaveBeenCalledTimes(3);
    expect(lifecycle.addShutdownHook).toHaveBeenCalledTimes(3);
    router2.use(() => {});
    expect(rootHttpRouter.use).toHaveBeenCalledTimes(2);
    expect(rootHttpRouter.use).toHaveBeenCalledWith(
      '/api/test2',
      expect.any(Function),
    );
  });

  it('routes the first WebSocket request by plugin path and preserves upgrade data', async () => {
    const handlers = [jest.fn(), jest.fn()];
    const { server } = await startTestBackend({
      features: ['first', 'second'].map((pluginId, index) =>
        createBackendPlugin({
          pluginId,
          register(reg) {
            reg.registerInit({
              deps: { http: coreServices.httpRouter },
              async init({ http }) {
                http.addWebSocketHandler({
                  path: '/events',
                  handler: async ({ request: req, socket, head }) => {
                    handlers[index](
                      req.url,
                      req.headers['sec-websocket-protocol'],
                      head.toString(),
                    );
                    await Promise.resolve();
                    socket.write(
                      'HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Protocol: example\r\n\r\n',
                    );
                    socket.write(head);
                    socket.pipe(socket);
                  },
                  authPolicy: 'unauthenticated',
                });
              },
            });
          },
        }),
      ),
    });

    const first = await upgrade(
      server,
      '/api/first/events?filter=all',
      'initial',
    );
    const second = await upgrade(server, '/api/second/events');
    try {
      expect(first.response.headers['sec-websocket-protocol']).toBe('example');
      expect(handlers[0]).toHaveBeenCalledWith(
        '/api/first/events?filter=all',
        'example',
        'initial',
      );
      expect(handlers[1]).toHaveBeenCalledWith(
        '/api/second/events',
        'example',
        '',
      );
      expect(first.head.toString()).toBe('initial');
      const data = once(first.socket, 'data');
      first.socket.write('forwarded');
      expect((await data)[0].toString()).toBe('forwarded');
      await expect(upgrade(server, '/api/first/events/')).rejects.toThrow(
        '404',
      );
      await expect(upgrade(server, '/api/first/events/child')).rejects.toThrow(
        '404',
      );
      await expect(upgrade(server, '/api/FIRST/events')).rejects.toThrow('404');
      await expect(upgrade(server, '/api/missing/events')).rejects.toThrow(
        '404',
      );
      expect(handlers[0]).toHaveBeenCalledTimes(1);
      expect(handlers[1]).toHaveBeenCalledTimes(1);
      await request(server).get('/api/first/events').expect(404);
    } finally {
      first.socket.destroy();
      second.socket.destroy();
    }
  });

  it('authenticates upgrades by default before invoking the raw handler', async () => {
    const handler = jest.fn();
    const backend = await startTestBackend({
      features: [
        createBackendPlugin({
          pluginId: 'secure',
          register(reg) {
            reg.registerInit({
              deps: { http: coreServices.httpRouter },
              async init({ http }) {
                http.addWebSocketHandler({
                  path: '/',
                  handler: context => {
                    handler(context);
                    const { socket } = context;
                    socket.write(
                      'HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n',
                    );
                  },
                });
              },
            });
          },
        }),
      ],
    });
    await expect(upgrade(backend.server, '/api/secure')).rejects.toThrow('401');
    expect(handler).not.toHaveBeenCalled();
    const accepted = await upgrade(backend.server, '/api/secure', '', {
      'sec-websocket-protocol': `application, ${mockCredentials.user.token()}`,
    });
    expect(handler).toHaveBeenCalledWith({
      request: expect.objectContaining({ url: '/api/secure' }),
      socket: expect.any(Duplex),
      head: Buffer.alloc(0),
      credentials: mockCredentials.user(),
      authProtocol: mockCredentials.user.token(),
    });
    accepted.socket.destroy();
  });

  it('waits for startup before authenticating upgrades and rejects after shutdown', async () => {
    const lifecycle = mockServices.lifecycle.mock();
    const rootHttpRouter = mockServices.rootHttpRouter.mock();
    const auth = mockServices.auth.mock({
      authenticate: async () => mockCredentials.user(),
      isPrincipal: mockServices.auth().isPrincipal,
    });
    const tester = ServiceFactoryTester.from(httpRouterServiceFactory, {
      dependencies: [lifecycle.factory, rootHttpRouter.factory, auth.factory],
    });
    const router = await tester.getSubject();
    const handler = jest.fn();
    router.addWebSocketHandler({ path: '/events', handler });
    const upgradeHandler =
      rootHttpRouter.addWebSocketHandler.mock.calls[0][0].handler;
    const socket = new PassThrough();
    const context = {
      request: {
        headers: { authorization: mockCredentials.user.header() },
      } as IncomingMessage,
      socket,
      head: Buffer.alloc(0),
    };
    const pending = upgradeHandler(context);
    expect(auth.authenticate).not.toHaveBeenCalled();
    expect(handler).not.toHaveBeenCalled();

    for (const [hook] of lifecycle.addStartupHook.mock.calls) {
      await hook();
    }
    await pending;
    expect(auth.authenticate).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith(expect.objectContaining({ socket }));

    for (const [hook] of lifecycle.addShutdownHook.mock.calls) {
      await hook();
    }
    const end = jest.spyOn(socket, 'end');
    await upgradeHandler(context);
    expect(end).toHaveBeenCalledWith(
      expect.stringContaining('503 Service Unavailable'),
      expect.any(Function),
    );
    expect(auth.authenticate).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledTimes(1);
    socket.destroy();
  });

  it('rejects startup timeouts and shutdown during authentication', async () => {
    const lifecycle = mockServices.lifecycle.mock();
    const rootHttpRouter = mockServices.rootHttpRouter.mock();
    const auth = mockServices.auth.mock({
      authenticate: async () => mockCredentials.user(),
      isPrincipal: mockServices.auth().isPrincipal,
    });
    const tester = ServiceFactoryTester.from(httpRouterServiceFactory, {
      dependencies: [
        lifecycle.factory,
        rootHttpRouter.factory,
        auth.factory,
        mockServices.rootConfig.factory({
          data: {
            backend: {
              lifecycle: { startupRequestPauseTimeout: { milliseconds: 1 } },
            },
          },
        }),
      ],
    });
    const router = await tester.getSubject();
    const handler = jest.fn();
    router.addWebSocketHandler({ path: '/events', handler });
    const upgradeHandler =
      rootHttpRouter.addWebSocketHandler.mock.calls[0][0].handler;
    const socket = new PassThrough();
    const end = jest.spyOn(socket, 'end');
    const context = {
      request: {
        headers: { authorization: mockCredentials.user.header() },
      } as IncomingMessage,
      socket,
      head: Buffer.alloc(0),
    };
    await upgradeHandler(context);
    expect(end).toHaveBeenCalledWith(
      expect.stringContaining('503 Service Unavailable'),
      expect.any(Function),
    );
    expect(auth.authenticate).not.toHaveBeenCalled();
    expect(handler).not.toHaveBeenCalled();
    socket.destroy();

    for (const [hook] of lifecycle.addStartupHook.mock.calls) {
      await hook();
    }
    let finishAuthentication: (
      credentials: ReturnType<typeof mockCredentials.user>,
    ) => void;
    const authenticating = new Promise<void>(resolve => {
      auth.authenticate.mockImplementationOnce(() => {
        resolve();
        return new Promise(r => {
          finishAuthentication = r;
        });
      });
    });
    const secondSocket = new PassThrough();
    const secondEnd = jest.spyOn(secondSocket, 'end');
    const pending = upgradeHandler({ ...context, socket: secondSocket });
    await authenticating;
    for (const [hook] of lifecycle.addShutdownHook.mock.calls) {
      await hook();
    }
    finishAuthentication!(mockCredentials.user());
    await pending;
    expect(secondEnd).toHaveBeenCalledWith(
      expect.stringContaining('503 Service Unavailable'),
      expect.any(Function),
    );
    expect(handler).not.toHaveBeenCalled();
    secondSocket.destroy();
  });

  it('logs safe rejection diagnostics and preserves authentication versus server errors', async () => {
    const lifecycle = mockServices.lifecycle.mock();
    const rootHttpRouter = mockServices.rootHttpRouter.mock();
    const logger = mockServices.logger.mock();
    const auth = mockServices.auth.mock();
    const tester = ServiceFactoryTester.from(httpRouterServiceFactory, {
      dependencies: [
        lifecycle.factory,
        rootHttpRouter.factory,
        logger.factory,
        auth.factory,
      ],
    });
    const router = await tester.getSubject();
    const handler = jest.fn();
    router.addWebSocketHandler({ path: '/events', handler });
    const upgradeHandler =
      rootHttpRouter.addWebSocketHandler.mock.calls[0][0].handler;
    for (const [hook] of lifecycle.addStartupHook.mock.calls) {
      await hook();
    }
    const token = 'never-log-this-token';
    for (const [error, status, errorType] of [
      [
        new AuthenticationError(token),
        '401 Unauthorized',
        'AuthenticationError',
      ],
      [new NotAllowedError(token), '403 Forbidden', 'NotAllowedError'],
      [new Error(token), '401 Unauthorized', 'AuthenticationError'],
    ] as const) {
      auth.authenticate.mockRejectedValueOnce(error);
      const socket = new PassThrough();
      const end = jest.spyOn(socket, 'end');
      await upgradeHandler({
        request: {
          headers: { authorization: `Bearer ${token}` },
          socket: { remoteAddress: '192.0.2.1' },
        } as unknown as IncomingMessage,
        socket,
        head: Buffer.alloc(0),
      });
      expect(end).toHaveBeenCalledWith(
        expect.stringContaining(status),
        expect.any(Function),
      );
      expect(logger.warn).toHaveBeenLastCalledWith(
        'WebSocket upgrade rejected',
        {
          pluginId: 'test',
          path: '/events',
          remoteAddress: '192.0.2.1',
          errorType,
          status,
        },
      );
      expect(logger.debug).toHaveBeenLastCalledWith(
        'WebSocket authentication candidate failed',
        {
          source: 'authorization',
          candidateIndex: 0,
          errorType: error.name,
        },
      );
      socket.destroy();
    }
    expect(handler).not.toHaveBeenCalled();
    expect(
      JSON.stringify([logger.warn.mock.calls, logger.debug.mock.calls]),
    ).not.toContain(token);
  });

  describe('auth services', () => {
    const pluginSubject = createBackendPlugin({
      pluginId: 'test',
      register(reg) {
        reg.registerInit({
          deps: {
            httpRouter: coreServices.httpRouter,
            auth: coreServices.auth,
            httpAuth: coreServices.httpAuth,
          },
          async init({ httpRouter, auth, httpAuth }) {
            const router = Router();
            httpRouter.use(router);
            httpRouter.addAuthPolicy({
              path: '/public',
              allow: 'unauthenticated',
            });
            httpRouter.addAuthPolicy({
              path: '/cookie',
              allow: 'user-cookie',
            });

            router.get('/public', (_req, res) => {
              res.json({ ok: true });
            });
            router.get('/cookie', (_req, res) => {
              res.json({ ok: true });
            });
            router.get('/protected/no-checks', (_req, res) => {
              res.json({ ok: true });
            });
            router.get('/protected/only-users', async (req, res) => {
              await httpAuth.credentials(req, { allow: ['user'] });
              res.json({ ok: true });
            });
            router.get('/protected/only-services', async (req, res) => {
              await httpAuth.credentials(req, { allow: ['service'] });
              res.json({ ok: true });
            });
            router.get('/protected/credentials', async (req, res) => {
              res.json({
                credentials: await httpAuth.credentials(req),
              });
            });
            router.get('/protected/service-token', async (req, res) => {
              res.json(
                await auth.getPluginRequestToken({
                  onBehalfOf: await httpAuth.credentials(req),
                  targetPluginId: 'test',
                }),
              );
            });
          },
        });
      },
    });

    const defaultServices = [
      httpRouterServiceFactory,
      mockServices.httpAuth.factory({
        defaultCredentials: mockCredentials.none(),
      }),
    ];

    it('should block unauthenticated requests by default', async () => {
      const { server } = await startTestBackend({
        features: [pluginSubject, ...defaultServices],
      });

      await expect(
        request(server).get('/api/test/public'),
      ).resolves.toMatchObject({
        status: 200,
      });

      // TODO: cookie

      await expect(
        request(server).get('/api/test/protected/no-checks'),
      ).resolves.toMatchObject({
        status: 401,
      });
    });

    it('should not block unauthenticated requests if default policy is disabled', async () => {
      const { server } = await startTestBackend({
        features: [
          pluginSubject,
          ...defaultServices,
          mockServices.rootConfig.factory({
            data: {
              backend: { auth: { dangerouslyDisableDefaultAuthPolicy: true } },
            },
          }),
        ],
      });

      await expect(
        request(server).get('/api/test/public'),
      ).resolves.toMatchObject({
        status: 200,
      });

      // TODO: cookie

      await expect(
        request(server).get('/api/test/protected/no-checks'),
      ).resolves.toMatchObject({
        status: 200,
        body: { ok: true },
      });

      await expect(
        request(server).get('/api/test/protected/only-users'),
      ).resolves.toMatchObject({
        status: 401,
      });

      await expect(
        request(server).get('/api/test/protected/only-services'),
      ).resolves.toMatchObject({
        status: 401,
      });

      await expect(
        request(server).get('/api/test/protected/credentials'),
      ).resolves.toMatchObject({
        status: 200,
        body: { credentials: mockCredentials.none() },
      });

      await expect(
        request(server)
          .get('/api/test/protected/credentials')
          .set('authorization', mockCredentials.user.header()),
      ).resolves.toMatchObject({
        status: 200,
        body: { credentials: mockCredentials.user() },
      });

      await expect(
        request(server)
          .get('/api/test/protected/credentials')
          .set('authorization', mockCredentials.service.header()),
      ).resolves.toMatchObject({
        status: 200,
        body: { credentials: mockCredentials.service() },
      });

      await expect(
        request(server).get('/api/test/protected/service-token'),
      ).resolves.toMatchObject({
        status: 200,
        body: { token: '' },
      });

      await expect(
        request(server)
          .get('/api/test/protected/service-token')
          .set('authorization', mockCredentials.user.header()),
      ).resolves.toMatchObject({
        status: 200,
        body: {
          token: mockCredentials.service.token({
            onBehalfOf: mockCredentials.user(),
            targetPluginId: 'test',
          }),
        },
      });

      await expect(
        request(server)
          .get('/api/test/protected/service-token')
          .set('authorization', mockCredentials.service.header()),
      ).resolves.toMatchObject({
        status: 200,
        body: {
          token: mockCredentials.service.token({
            onBehalfOf: mockCredentials.service(),
            targetPluginId: 'test',
          }),
        },
      });
    });
  });
});

async function upgrade(
  server: Server,
  path: string,
  head = '',
  headers: Record<string, string> = {},
): Promise<{
  response: IncomingMessage;
  socket: Duplex;
  head: Buffer;
}> {
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Expected a listening test server');
  }
  return new Promise((resolve, reject) => {
    const req = httpRequest({
      hostname: 'localhost',
      port: address.port,
      path,
      headers: {
        connection: 'Upgrade',
        upgrade: 'websocket',
        'sec-websocket-protocol': 'example',
        ...headers,
      },
    });
    req.once('error', reject);
    req.once('response', response => {
      response.resume();
      reject(new Error(`Upgrade rejected: ${response.statusCode}`));
    });
    req.once('upgrade', (response, socket, data) => {
      resolve({ response, socket, head: data });
    });
    req.end(head);
  });
}

describe('httpRouterFactory request listeners', () => {
  it('dispatches use and handle registrations as one case-sensitive chain', async () => {
    const calls = new Array<string>();
    const { server } = await startTestBackend({
      features: [
        mockServices.rootConfig.factory({
          data: {
            backend: { auth: { dangerouslyDisableDefaultAuthPolicy: true } },
          },
        }),
        createBackendPlugin({
          pluginId: 'test',
          register(reg) {
            reg.registerInit({
              deps: { http: coreServices.httpRouter },
              async init({ http }) {
                http.handle((req, _res, next) => {
                  calls.push(`first ${req.url}`);
                  next();
                });
                const router = Router();
                router.get('/legacy', (_req, res) => {
                  res.json({ from: 'use' });
                });
                // Leaving the router completes it with null, which must
                // still pass the request on to the following listeners
                router.get('/native', (_req, _res, next) => next('router'));
                http.use(router);
                http.handle((req, res, next) => {
                  if (req.url === '/native') {
                    res.setHeader('content-type', 'application/json');
                    res.end(JSON.stringify({ from: 'handle' }));
                    return;
                  }
                  next();
                });
                http.handle((req, _res, next) => {
                  if (req.url === '/throw') {
                    throw new NotAllowedError('thrown');
                  }
                  if (req.url === '/reject') {
                    return Promise.reject(new NotAllowedError('rejected'));
                  }
                  if (req.url === '/next-error') {
                    next(new NotAllowedError('passed'));
                    return undefined;
                  }
                  next();
                  return undefined;
                });
              },
            });
          },
        }),
      ],
    });

    await expect(
      request(server).get('/api/test/legacy'),
    ).resolves.toMatchObject({ status: 200, body: { from: 'use' } });
    await expect(
      request(server).get('/api/test/native'),
    ).resolves.toMatchObject({ status: 200, body: { from: 'handle' } });
    expect(calls).toEqual(['first /legacy', 'first /native']);

    for (const [path, message] of [
      ['/throw', 'thrown'],
      ['/reject', 'rejected'],
      ['/next-error', 'passed'],
    ]) {
      const res = await request(server).get(`/api/test${path}`);
      expect(res.status).toBe(403);
      expect(res.body.error).toMatchObject({
        name: 'NotAllowedError',
        message,
      });
    }

    await expect(
      request(server).get('/api/test/missing'),
    ).resolves.toMatchObject({ status: 404 });

    calls.length = 0;
    await expect(
      request(server).get('/api/TEST/native'),
    ).resolves.toMatchObject({ status: 404 });
    await expect(
      request(server).get('/API/test/native'),
    ).resolves.toMatchObject({ status: 404 });
    expect(calls).toEqual([]);
  });

  it('lets an error handler registered with use handle errors from earlier use handlers', async () => {
    const { server } = await startTestBackend({
      features: [
        mockServices.rootConfig.factory({
          data: {
            backend: { auth: { dangerouslyDisableDefaultAuthPolicy: true } },
          },
        }),
        createBackendPlugin({
          pluginId: 'test',
          register(reg) {
            reg.registerInit({
              deps: { http: coreServices.httpRouter },
              async init({ http }) {
                const router = Router();
                router.get('/fail', () => {
                  throw new Error('boom');
                });
                http.use(router);
                // The Handler type does not admit error handlers, but JavaScript
                // callers and casts register them anyway
                http.use(((
                  err: Error,
                  _req: express.Request,
                  res: express.Response,
                  _next: express.NextFunction,
                ) => {
                  res.status(418).json({ handled: err.message });
                }) as unknown as express.Handler);
              },
            });
          },
        }),
      ],
    });

    const res = await request(server).get('/api/test/fail');
    expect(res.status).toBe(418);
    expect(res.body).toEqual({ handled: 'boom' });
  });

  it('dispatches to plugins when the root routes are mounted under a prefix', async () => {
    const rootHttpRouter = mockServices.rootHttpRouter.mock();
    const lifecycle = mockServices.lifecycle.mock();
    const tester = ServiceFactoryTester.from(httpRouterServiceFactory, {
      dependencies: [rootHttpRouter.factory, lifecycle.factory],
    });
    const http = await tester.getSubject('test');
    http.handle((req, res) => {
      res.end(`handled ${req.url}`);
    });
    for (const [hook] of lifecycle.addStartupHook.mock.calls) {
      await hook();
    }

    // Mirrors a root router whose routes are mounted under a prefix by a
    // custom configure callback
    const [path, handler] = rootHttpRouter.use.mock.calls[0];
    const routes = Router();
    routes.use(path, handler);
    const app = PlainExpress();
    app.use('/backstage', routes);

    const res = await request(app).get('/backstage/api/test/thing');
    expect(res.status).toBe(200);
    expect(res.text).toBe('handled /thing');

    const wrongCase = await request(app).get('/backstage/api/TEST/thing');
    expect(wrongCase.status).toBe(404);
  });
});
