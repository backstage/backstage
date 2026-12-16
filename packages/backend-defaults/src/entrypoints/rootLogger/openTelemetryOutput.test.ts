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

import { PassThrough } from 'node:stream';
import { logs, SeverityNumber } from '@opentelemetry/api';
import { DefaultRootLoggerService } from './DefaultRootLoggerService';

describe('OpenTelemetry output of the root logger', () => {
  const emit = jest.fn();
  const enabled = jest.fn(() => true);

  beforeEach(() => {
    jest.spyOn(process.stdout, 'write').mockReturnValue(true);
    logs.setGlobalLoggerProvider({ getLogger: () => ({ emit, enabled }) });
  });

  afterEach(() => {
    logs.disable();
    jest.restoreAllMocks();
    emit.mockClear();
  });

  it('sends the log entries that are written to stdout, without secrets', () => {
    const logger = DefaultRootLoggerService.create({
      meta: { service: 'backstage' },
    });
    logger.addRedactions(['hunter22', '12345678', 'BEGIN\\nkey\\nEND']);
    const child = logger.child({ plugin: 'catalog' });

    const circular: any = { token: 'a hunter22', pin: 12345678, count: 2 };
    circular.self = circular;
    child.debug('filtered out');
    child.info('using hunter22', {
      circular,
      skipped: undefined,
      hunter22: [{ hunter22: true }],
      key: 'BEGIN\nkey\nEND',
    });
    child.error('failed', new TypeError('hunter22 is invalid'));

    expect(emit).toHaveBeenCalledTimes(2);
    expect(emit).toHaveBeenNthCalledWith(1, {
      severityNumber: SeverityNumber.INFO,
      severityText: 'info',
      body: 'using ***',
      attributes: {
        service: 'backstage',
        plugin: 'catalog',
        timestamp: expect.any(String),
        circular: {
          token: 'a ***',
          pin: '***',
          count: 2,
          self: '[Circular]',
        },
        '***': [{ '***': true }],
        key: '***',
      },
    });
    expect(emit).toHaveBeenNthCalledWith(2, {
      severityNumber: SeverityNumber.ERROR,
      severityText: 'error',
      body: 'failed *** is invalid',
      attributes: {
        service: 'backstage',
        plugin: 'catalog',
        timestamp: expect.any(String),
        'exception.type': 'TypeError',
        'exception.message': '*** is invalid',
        'exception.stacktrace': expect.stringMatching(
          /^TypeError: \*\*\* is invalid/,
        ),
      },
    });
  });

  it('describes errors with the standard attributes', () => {
    const removeMessage = {
      transform: (info: any) => ({ ...info, message: 'x', stack: 'Error: x' }),
    };
    const error = Object.assign(new Error('no table'), { name: 'DbError' });

    DefaultRootLoggerService.create()
      .child({ name: 'provider' })
      .error('failed', new TypeError('not valid'));
    DefaultRootLoggerService.create().error('failed', error);
    DefaultRootLoggerService.create({ format: removeMessage }).error('', error);
    DefaultRootLoggerService.create().error('failed', { stack: 'no error' });

    const attributes = emit.mock.calls.map(([record]) => record.attributes);
    expect(attributes[0]).toMatchObject({
      name: 'provider',
      'exception.type': 'TypeError',
      'exception.message': 'not valid',
    });
    expect(attributes[1]).toMatchObject({
      'exception.type': 'DbError',
      'exception.message': 'no table',
      'exception.stacktrace': error.stack,
    });
    expect(attributes[2]).toEqual({
      name: 'DbError',
      'exception.type': 'DbError',
      'exception.stacktrace': 'Error: x',
    });
    expect(attributes[3]).toEqual({
      stack: 'no error',
      timestamp: expect.any(String),
    });
  });

  it('applies a custom format, and leaves the output to custom transports', () => {
    const format = {
      transform: (info: any) =>
        info.message === 'drop' ? false : { ...info, extra: 'field' },
    };
    const withFormat = DefaultRootLoggerService.create({ format });
    withFormat.info('drop');
    withFormat.info('keep');
    expect(emit).toHaveBeenCalledTimes(1);
    expect(emit).toHaveBeenCalledWith(
      expect.objectContaining({ body: 'keep', attributes: { extra: 'field' } }),
    );

    DefaultRootLoggerService.create({
      transports: [new PassThrough({ objectMode: true })],
    }).info('hello');
    DefaultRootLoggerService.create({ transports: [] }).info('hello');
    expect(emit).toHaveBeenCalledTimes(1);
  });

  it('sends nothing when the provider is not interested or the API has no logs support', () => {
    enabled.mockReturnValueOnce(false);
    DefaultRootLoggerService.create().info('hello');
    expect(emit).not.toHaveBeenCalled();

    jest.isolateModules(() => {
      jest.doMock('@opentelemetry/api', () => ({}));
      const isolated = require('./DefaultRootLoggerService');
      isolated.DefaultRootLoggerService.create().info('hello');
      jest.dontMock('@opentelemetry/api');
    });
    expect(emit).not.toHaveBeenCalled();
    expect(process.stdout.write).toHaveBeenCalledTimes(2);
  });
});
