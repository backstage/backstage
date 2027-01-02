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

import { createValidatedOpenApiRouter } from '@backstage/backend-openapi-utils';
import express, { Router } from 'express';
import request from 'supertest';
import { wrapServer } from './index';
import { Proxy } from './proxy/setup';

describe('wrapServer', () => {
  it('forwards Supertest requests through the OpenAPI validation proxy', async () => {
    const router = createValidatedOpenApiRouter({
      openapi: '3.0.3',
      info: { title: 'Proxy test', version: '1.0.0' },
      paths: {
        '/ping': {
          get: {
            responses: {
              '200': {
                description: 'Success',
                content: {
                  'application/json': { schema: { type: 'string' } },
                },
              },
            },
          },
        },
      },
    } as const);
    // Instantiating the typed route handler exceeds the type comparison
    // depth limit on TypeScript 7.0, and this test verifies the runtime proxy
    // behavior rather than the handler types.
    (router as Router).get('/ping', (_, res) => res.json('pong'));
    const server = await wrapServer(express().use(router));

    expect(server.address()).toMatchObject({
      address: 'localhost',
      port: expect.any(Number),
    });
    const response = await request(server).get('/ping').expect(200);
    expect(response.body).toBe('pong');

    const proxyUrl = jest.spyOn(Proxy.prototype, 'url', 'get');
    try {
      proxyUrl.mockReturnValue('http://[::1]:12345');
      expect(server.address()).toEqual({
        address: '::1',
        family: 'IPv6',
        port: 12345,
      });
    } finally {
      proxyUrl.mockRestore();
    }
  });
});
