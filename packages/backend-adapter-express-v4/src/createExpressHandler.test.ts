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

import {
  coreServices,
  createBackendPlugin,
  HttpRequestListener,
} from '@backstage/backend-plugin-api';
import {
  mockCredentials,
  mockServices,
  startTestBackend,
} from '@backstage/backend-test-utils';
import express from 'express';
import Router from 'express-promise-router';
import {
  createServer,
  get as httpGet,
  type IncomingMessage,
  type RequestListener,
  type ServerResponse,
} from 'node:http';
import { AsyncLocalStorage } from 'node:async_hooks';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { createExpressHandler } from './createExpressHandler';

describe('createExpressHandler', () => {
  it('runs Express routers as a plugin request listener', async () => {
    const router = Router();
    router.get('/things/:id', async (req, res) => {
      res.json({ id: req.params.id, query: req.query, ip: typeof req.ip });
    });
    router.get('/fail', async () => {
      throw Object.assign(new Error('nope'), { name: 'NotFoundError' });
    });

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
                http.handle(createExpressHandler(router));
                http.handle((req, res, next) => {
                  if (req.url === '/after') {
                    res.end('reached the next listener');
                    return;
                  }
                  next();
                });
              },
            });
          },
        }),
      ],
    });

    const ok = await request(server).get('/api/test/things/1?a=b');
    expect(ok.status).toBe(200);
    expect(ok.body).toEqual({ id: '1', query: { a: 'b' }, ip: 'string' });

    const failed = await request(server).get('/api/test/fail');
    expect(failed.status).toBe(404);
    expect(failed.body.error).toMatchObject({
      name: 'NotFoundError',
      message: 'nope',
    });

    const fellThrough = await request(server).get('/api/test/after');
    expect(fellThrough.status).toBe(200);
    expect(fellThrough.text).toBe('reached the next listener');

    const unmatched = await request(server).get('/api/test/missing');
    expect(unmatched.status).toBe(404);
  });

  it('works with auth policies, httpAuth and body parsing, as a migrated plugin would', async () => {
    const { server } = await startTestBackend({
      features: [
        mockServices.httpAuth.factory({
          defaultCredentials: mockCredentials.none(),
        }),
        createBackendPlugin({
          pluginId: 'test',
          register(reg) {
            reg.registerInit({
              deps: {
                http: coreServices.httpRouter,
                httpAuth: coreServices.httpAuth,
              },
              async init({ http, httpAuth }) {
                const router = Router();
                router.use(express.json());
                router.post('/echo', async (req, res) => {
                  const credentials = await httpAuth.credentials(req, {
                    allow: ['user'],
                  });
                  res.json({
                    user: credentials.principal.userEntityRef,
                    body: req.body,
                  });
                });
                router.get('/public/health', (_req, res) => {
                  res.json({ ok: true });
                });
                http.addAuthPolicy({
                  path: '/public',
                  allow: 'unauthenticated',
                });
                http.handle(createExpressHandler(router));
              },
            });
          },
        }),
      ],
    });

    const echoed = await request(server)
      .post('/api/test/echo')
      .set('Authorization', mockCredentials.user.header())
      .send({ hello: 'world' });
    expect(echoed.status).toBe(200);
    expect(echoed.body).toEqual({
      user: mockCredentials.user().principal.userEntityRef,
      body: { hello: 'world' },
    });

    const anonymous = await request(server)
      .post('/api/test/echo')
      .send({ hello: 'world' });
    expect(anonymous.status).toBe(401);

    const service = await request(server)
      .post('/api/test/echo')
      .set('Authorization', mockCredentials.service.header())
      .send({});
    expect(service.status).toBe(403);

    const health = await request(server).get('/api/test/public/health');
    expect(health.status).toBe(200);
    expect(health.body).toEqual({ ok: true });
  });

  it('inherits settings from an Express app that the request came through', async () => {
    const router = express.Router();
    router.get('/', (req, res) => {
      res.json({
        ip: req.ip,
        protocol: req.protocol,
        query: req.query,
        views: req.app.get('views'),
      });
    });

    const outer = express();
    outer.set('trust proxy', true);
    outer.set('query parser', 'simple');
    outer.set('views', '/custom/views');
    outer.disable('x-powered-by');
    outer.use(createExpressHandler(router) as express.RequestHandler);

    const res = await request(outer)
      .get('/?y[a]=b')
      .set('X-Forwarded-For', '203.0.113.7')
      .set('X-Forwarded-Proto', 'https');

    expect(res.body).toEqual({
      ip: '203.0.113.7',
      protocol: 'https',
      query: { 'y[a]': 'b' },
      views: '/custom/views',
    });
    expect(res.header['x-powered-by']).toBeUndefined();
  });

  it('mounts Express apps, keeping handler order', async () => {
    const inner = express();
    inner.get('/app', (req, res) => {
      res.json({ ip: req.ip, protocol: req.protocol });
    });

    const calls = new Array<string>();
    const before = Router();
    before.use(async (_req, _res, next) => {
      calls.push('before');
      next();
    });
    const after = Router();
    after.get('/after', async (_req, res) => {
      calls.push('after');
      res.json({ ok: true });
    });

    const outer = express();
    outer.set('trust proxy', true);
    outer.use(
      createExpressHandler(before, inner, after) as express.RequestHandler,
    );

    const res = await request(outer)
      .get('/app')
      .set('X-Forwarded-For', '203.0.113.7')
      .set('X-Forwarded-Proto', 'https');
    expect(res.body).toEqual({ ip: '203.0.113.7', protocol: 'https' });
    expect(calls).toEqual(['before']);

    const passed = await request(outer).get('/after');
    expect(passed.body).toEqual({ ok: true });
    expect(calls).toEqual(['before', 'before', 'after']);
  });

  it('runs error handlers after a mounted Express app', async () => {
    const inner = express();
    inner.get('/sync', () => {
      throw new Error('sync');
    });
    const failing = Router();
    failing.get('/async', async () => {
      throw new Error('async');
    });
    const errorHandler = (async (
      err: Error,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      await Promise.resolve();
      res.status(418).json({ handled: err.message });
    }) as unknown as express.ErrorRequestHandler;
    const rejectingErrorHandler = (async (
      _err: Error,
      _req: express.Request,
      _res: express.Response,
      _next: express.NextFunction,
    ) => {
      throw new Error('handler failed');
    }) as unknown as express.ErrorRequestHandler;

    const outer = express();
    outer.use(
      createExpressHandler(
        inner,
        failing,
        errorHandler,
      ) as express.RequestHandler,
    );
    outer.use(
      '/rejecting',
      createExpressHandler(
        inner,
        rejectingErrorHandler,
      ) as express.RequestHandler,
    );
    outer.use(
      (
        err: Error,
        _req: express.Request,
        res: express.Response,
        _next: express.NextFunction,
      ) => {
        res.status(500).json({ outer: err.message });
      },
    );

    const sync = await request(outer).get('/sync');
    expect(sync.status).toBe(418);
    expect(sync.body).toEqual({ handled: 'sync' });

    const asyncRes = await request(outer).get('/async');
    expect(asyncRes.status).toBe(418);
    expect(asyncRes.body).toEqual({ handled: 'async' });

    const rejecting = await request(outer).get('/rejecting/sync');
    expect(rejecting.status).toBe(500);
    expect(rejecting.body).toEqual({ outer: 'handler failed' });

    // Values that Express would read as "no error" or a routing signal are
    // still errors when an error handler throws or rejects with them
    for (const value of [undefined, null, '', 'route', 'router']) {
      for (const fail of ['throw', 'reject']) {
        const failingErrorHandler = ((
          _err: Error,
          _req: express.Request,
          _res: express.Response,
          _next: express.NextFunction,
        ) => {
          if (fail === 'throw') {
            throw value;
          }
          return Promise.reject(value);
        }) as unknown as express.ErrorRequestHandler;
        const app = express();
        app.use(
          createExpressHandler(
            inner,
            failingErrorHandler,
          ) as express.RequestHandler,
        );
        app.use((_req: express.Request, res: express.Response) => {
          res.status(200).json({ reached: 'fallthrough' });
        });
        app.use(
          (
            err: Error,
            _req: express.Request,
            res: express.Response,
            _next: express.NextFunction,
          ) => {
            res.status(500).json({ outer: err.message });
          },
        );
        const failed = await request(app).get('/sync');
        expect({ value, fail, status: failed.status }).toEqual({
          value,
          fail,
          status: 500,
        });
        expect(failed.body).toEqual({
          outer: `Error handler failed with ${String(value)}`,
        });
      }
    }
  });

  it('keeps the async local storage context in handlers, error handlers and later listeners', async () => {
    const storage = new AsyncLocalStorage<string>();
    const seen = new Array<string>();
    const see = (where: string) => seen.push(`${where}=${storage.getStore()}`);

    const inner = express();
    inner.get('/inner', () => {
      see('inner');
      throw new Error('inner');
    });
    const failing = Router();
    failing.get('/async', async () => {
      await new Promise(resolve => setTimeout(resolve, 1));
      see('async');
      throw new Error('async');
    });
    const errorHandler = (async (
      _err: Error,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      await new Promise(resolve => setTimeout(resolve, 1));
      see('error');
      res.status(418).end();
    }) as unknown as express.ErrorRequestHandler;
    const passing = Router();
    passing.use(async (_req, _res, next) => {
      await new Promise(resolve => setTimeout(resolve, 1));
      see('passing');
      next();
    });

    const outer = express();
    outer.use((req, _res, next) => {
      storage.run(String(req.headers['x-id']), next);
    });
    outer.use(
      createExpressHandler(
        inner,
        failing,
        errorHandler,
      ) as express.RequestHandler,
    );
    outer.use(createExpressHandler(passing) as express.RequestHandler);
    outer.use((_req, res) => {
      see('after');
      res.status(200).end();
    });

    await Promise.all([
      request(outer).get('/inner').set('x-id', 'a').expect(418),
      request(outer).get('/async').set('x-id', 'b').expect(418),
      request(outer).get('/other').set('x-id', 'c').expect(200),
    ]);

    expect(seen.sort()).toEqual([
      'after=c',
      'async=b',
      'error=a',
      'error=b',
      'inner=a',
      'passing=c',
    ]);
  });

  it('shares the outer app locals and handles rejections from plain async middleware', async () => {
    const outer = express();
    outer.locals.greeting = 'hello';
    outer.use(
      createExpressHandler(
        async (
          req: express.Request,
          res: express.Response,
          next: express.NextFunction,
        ) => {
          if (req.path === '/locals') {
            res.json({ greeting: req.app.locals.greeting });
            return;
          }
          next();
        },
        async () => {
          throw new Error('rejected');
        },
      ) as express.RequestHandler,
    );
    outer.use(
      (
        err: Error,
        _req: express.Request,
        res: express.Response,
        _next: express.NextFunction,
      ) => {
        res.status(500).json({ caught: err.message });
      },
    );

    const locals = await request(outer).get('/locals');
    expect(locals.body).toEqual({ greeting: 'hello' });

    const rejected = await request(outer).get('/fail');
    expect(rejected.status).toBe(500);
    expect(rejected.body).toEqual({ caught: 'rejected' });
  });

  it('restores the request and response when passing a request on', async () => {
    const outer = express();
    const listener = createExpressHandler(express.Router());
    outer.use((req, res) => {
      listener(req, res, () => {
        res.json({ sameApp: req.app === outer, sameRes: res.app === outer });
      });
    });

    const res = await request(outer).get('/anything');
    expect(res.body).toEqual({ sameApp: true, sameRes: true });
  });

  it('streams SSE-style responses in order on a raw node:http server', async () => {
    const frames = ['data: one\n\n', 'data: two\n\n', 'data: three\n\n'];
    const router = Router();
    router.get('/stream', (_req, res) => {
      res.setHeader('Content-Type', 'text/event-stream');
      res.writeHead(200);
      for (const frame of frames) {
        res.write(frame);
      }
      res.end();
    });

    const server = createServer(
      createExpressHandler(router) as unknown as RequestListener,
    );
    await new Promise<void>(resolve => server.listen(0, 'localhost', resolve));
    const port = (server.address() as AddressInfo).port;

    const chunks: string[] = [];
    await new Promise<void>((resolve, reject) => {
      httpGet(`http://localhost:${port}/stream`, res => {
        expect(res.statusCode).toBe(200);
        expect(res.headers['content-type']).toBe('text/event-stream');
        res.setEncoding('utf8');
        res.on('data', (chunk: string) => chunks.push(chunk));
        res.on('end', () => resolve());
        res.on('error', reject);
      }).on('error', reject);
    });
    await new Promise(resolve => server.close(resolve));

    expect(chunks.join('')).toBe(frames.join(''));
  });

  it('is required for Express apps and routers, but not other listeners, at the type level', () => {
    const accepts = (_listener: HttpRequestListener) => {};

    accepts((_req, res) => {
      res.end();
    });
    accepts(async (_req, _res, next) => next());
    accepts((_req, res) => res.end());
    accepts(async (_req, res) => res.end('ok'));
    accepts(express.json());
    accepts(createExpressHandler(Router()));
    // Shaped like connect and the standalone router package, which work as
    // request listeners without an adapter
    accepts(
      Object.assign(
        (
          _req: IncomingMessage,
          _res: ServerResponse,
          next: (error?: unknown) => void,
        ) => next(),
        { use() {}, handle() {} },
      ),
    );
    // @ts-expect-error
    accepts(express());
    // @ts-expect-error
    accepts(express.Router());
    // @ts-expect-error
    accepts(Router());
  });

  it('requires at least one handler', () => {
    expect(() => createExpressHandler()).toThrow(
      'createExpressHandler requires at least one handler',
    );
  });
});
