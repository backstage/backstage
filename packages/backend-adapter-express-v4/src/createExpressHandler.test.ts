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
} from '@backstage/backend-plugin-api';
import { mockServices, startTestBackend } from '@backstage/backend-test-utils';
import express from 'express';
import Router from 'express-promise-router';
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

  it('inherits settings from an Express app that the request came through', async () => {
    const router = express.Router();
    router.get('/', (req, res) => {
      res.json({ ip: req.ip, protocol: req.protocol });
    });

    const outer = express();
    outer.set('trust proxy', true);
    outer.disable('x-powered-by');
    outer.use(createExpressHandler(router) as express.RequestHandler);

    const res = await request(outer)
      .get('/')
      .set('X-Forwarded-For', '203.0.113.7')
      .set('X-Forwarded-Proto', 'https');

    expect(res.body).toEqual({ ip: '203.0.113.7', protocol: 'https' });
    expect(res.header['x-powered-by']).toBeUndefined();
  });

  it('requires at least one handler', () => {
    expect(() => createExpressHandler()).toThrow(
      'createExpressHandler requires at least one handler',
    );
  });
});
