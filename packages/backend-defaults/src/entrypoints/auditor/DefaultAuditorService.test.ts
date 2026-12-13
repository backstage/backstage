/*
 * Copyright 2024 The Backstage Authors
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

import { mockCredentials, mockServices } from '@backstage/backend-test-utils';
import express from 'express';
import { createServer, IncomingMessage } from 'node:http';
import request from 'supertest';
import { DefaultAuditorService } from './DefaultAuditorService';

const mockDeps = {
  auth: mockServices.auth.mock(),
  httpAuth: mockServices.httpAuth.mock(),
  plugin: {
    getId: () => 'test',
  },
};

describe('DefaultAuditorService', () => {
  it('creates a auditor instance with default options', () => {
    const auditor = DefaultAuditorService.create(jest.fn(), mockDeps);
    expect(auditor).toBeInstanceOf(DefaultAuditorService);
  });

  it('should log a status "initiated" using createEvent', async () => {
    const logFn = jest.fn();
    const auditor = DefaultAuditorService.create(logFn, mockDeps);

    await auditor.createEvent({
      eventId: 'test-event',
    });

    expect(logFn).toHaveBeenCalledWith({
      eventId: 'test-event',
      status: 'initiated',
      plugin: 'test',
      severityLevel: 'low',
      actor: {},
    });
  });

  it('should log a status "succeeded" using createEvent', async () => {
    const logFn = jest.fn();
    const auditor = DefaultAuditorService.create(logFn, mockDeps);

    const auditorEvent = await auditor.createEvent({
      eventId: 'test-event',
    });

    await auditorEvent.success();

    expect(logFn).toHaveBeenCalledTimes(2);
    expect(logFn).toHaveBeenLastCalledWith({
      eventId: 'test-event',
      status: 'succeeded',
      plugin: 'test',
      severityLevel: 'low',
      actor: {},
    });
  });

  it('should log a status "failed"', async () => {
    const logFn = jest.fn();
    const auditor = DefaultAuditorService.create(logFn, mockDeps);

    const auditorEvent = await auditor.createEvent({
      eventId: 'test-event',
    });

    const error = new Error('error');
    await auditorEvent.fail({ error });

    expect(logFn).toHaveBeenCalledTimes(2);
    expect(logFn).toHaveBeenLastCalledWith({
      eventId: 'test-event',
      status: 'failed',
      error,
      plugin: 'test',
      severityLevel: 'low',
      actor: {},
    });
  });

  it('should use root meta', async () => {
    const logFn = jest.fn();
    const auditor = DefaultAuditorService.create(logFn, mockDeps);

    const auditorEvent = await auditor.createEvent({
      eventId: 'test-event',
      meta: {
        initiated: 'test',
      },
    });

    await auditorEvent.success({ meta: { succeeded: 'test' } });

    const error = new Error('error');
    await auditorEvent.fail({ error, meta: { failed: 'test' } });

    expect(logFn).toHaveBeenCalledTimes(3);
    expect(logFn).toHaveBeenNthCalledWith(1, {
      eventId: 'test-event',
      status: 'initiated',
      meta: {
        initiated: 'test',
      },
      plugin: 'test',
      severityLevel: 'low',
      actor: {},
    });
    expect(logFn).toHaveBeenNthCalledWith(2, {
      eventId: 'test-event',
      status: 'succeeded',
      meta: {
        initiated: 'test',
        succeeded: 'test',
      },
      plugin: 'test',
      severityLevel: 'low',
      actor: {},
    });
    expect(logFn).toHaveBeenNthCalledWith(3, {
      eventId: 'test-event',
      status: 'failed',
      meta: {
        initiated: 'test',
        failed: 'test',
      },
      error,
      plugin: 'test',
      severityLevel: 'low',
      actor: {},
    });
  });

  it('includes request details from both Express and plain node:http requests', async () => {
    const httpAuth = mockServices.httpAuth.mock({
      credentials: jest.fn().mockResolvedValue(mockCredentials.user()),
    });
    const deps = { ...mockDeps, auth: mockServices.auth(), httpAuth };

    const record = (req: IncomingMessage) => {
      const logFn = jest.fn();
      return DefaultAuditorService.create(logFn, deps)
        .createEvent({ eventId: 'test-event', request: req })
        .then(() => logFn.mock.calls[0][0]);
    };

    let expressEvent: unknown;
    const app = express();
    app.set('trust proxy', true);
    app.use('/base', async (req, res) => {
      expressEvent = await record(req);
      res.end();
    });
    await request(app)
      .get('/base/path?q=1')
      .set('Host', 'example.com:7007')
      .set('User-Agent', 'test-agent')
      .set('X-Forwarded-For', '203.0.113.1');

    expect(expressEvent).toMatchObject({
      actor: {
        actorId: mockCredentials.user().principal.userEntityRef,
        ip: '203.0.113.1',
        hostname: 'example.com',
        userAgent: 'test-agent',
      },
      request: { url: '/base/path?q=1', method: 'GET' },
    });

    let plainEvent: any;
    const server = createServer(async (req, res) => {
      plainEvent = await record(req);
      res.end();
    });
    await request(server)
      .post('/plain/path')
      .set('Host', 'example.com:7007')
      .set('User-Agent', 'test-agent');

    expect(plainEvent).toMatchObject({
      actor: {
        actorId: mockCredentials.user().principal.userEntityRef,
        hostname: 'example.com',
        userAgent: 'test-agent',
      },
      request: { url: '/plain/path', method: 'POST' },
    });
    expect(plainEvent.actor.ip).toMatch(/127\.0\.0\.1|::1/);
    expect(httpAuth.credentials).toHaveBeenCalledTimes(2);
  });
});
