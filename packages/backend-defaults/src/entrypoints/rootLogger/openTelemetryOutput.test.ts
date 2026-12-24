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
import { jsonFormat } from './formats';

describe('OpenTelemetry output of the root logger', () => {
  const emit = jest.fn();
  const enabled = jest.fn(() => true);
  const getLogger = jest.fn((_name: string) => ({ emit, enabled }));
  let stdout: string[];

  beforeEach(() => {
    stdout = [];
    jest.spyOn(process.stdout, 'write').mockImplementation(chunk => {
      stdout.push(String(chunk));
      return true;
    });
    logs.setGlobalLoggerProvider({ getLogger });
    process.env.OTEL_LOGS_EXPORTER = 'otlp';
  });

  afterEach(() => {
    delete process.env.OTEL_LOGS_EXPORTER;
    logs.disable();
    jest.restoreAllMocks();
    emit.mockClear();
    getLogger.mockClear();
  });

  it('sends the log entries that are written to stdout, redacted the same way', () => {
    const logger = DefaultRootLoggerService.create({
      meta: { service: 'backstage' },
      format: jsonFormat(),
    });
    const key = '-----BEGIN KEY-----\nc2VjcmV0\n-----END KEY-----';
    logger.addRedactions(['hunter22', key]);
    const child = logger.child({ plugin: 'catalog' });

    const circular: any = { token: 'a hunter22', count: 2 };
    circular.self = circular;
    const named: any = { toJSON: (field: string) => `field ${field}` };
    child.debug('filtered out');
    child.info('using hunter22', {
      circular,
      skipped: undefined,
      hunter22: [{ hunter22: true, none: null }],
      named,
      key,
    });

    expect(getLogger.mock.calls[0][0]).toBe('backstage-service-root-logger');
    expect(emit).toHaveBeenCalledTimes(1);
    const [record] = emit.mock.calls[0];
    expect(record).toEqual({
      severityNumber: SeverityNumber.INFO,
      severityText: 'info',
      timestamp: expect.any(Date),
      body: 'using ***',
      attributes: {
        service: 'backstage',
        plugin: 'catalog',
        circular: { token: 'a ***', count: 2, self: '[Circular]' },
        '***': [{ '***': true, none: null }],
        named: 'field named',
        key: '***',
      },
    });
    const printed = JSON.parse(stdout[0]);
    expect(printed).toEqual({
      level: 'info',
      message: record.body,
      timestamp: record.timestamp.toISOString(),
      ...record.attributes,
    });
  });

  it('sends the redacted text when a secret spans the JSON syntax', () => {
    const logger = DefaultRootLoggerService.create({ format: jsonFormat() });
    logger.addRedactions(['{"access_token":"abcdef123456"}']);

    logger.info('token', { credential: { access_token: 'abcdef123456' } });

    const [record] = emit.mock.calls[0];
    expect(stdout[0]).toContain('"credential":***');
    expect(record.body).toContain('"credential":***');
    expect(JSON.stringify(record)).not.toContain('abcdef123456');
    expect(record.attributes).toEqual({});
  });

  it('describes errors with the standard attributes', () => {
    const removeMessage = {
      transform: (info: any) => ({ ...info, message: 'x', stack: 'Error: x' }),
    };
    const error = Object.assign(new Error('no table'), { name: 'DbError' });

    const logger = DefaultRootLoggerService.create();
    logger.addRedactions(['hunter22']);
    logger
      .child({ name: 'provider' })
      .error('failed', new TypeError('hunter22 is invalid'));
    DefaultRootLoggerService.create().error('failed', error);
    DefaultRootLoggerService.create({ format: removeMessage }).error('', error);
    DefaultRootLoggerService.create().error('failed', { stack: 'no error' });

    const records = emit.mock.calls.map(([record]) => record);
    expect(records[0]).toMatchObject({
      severityNumber: SeverityNumber.ERROR,
      body: 'failed *** is invalid',
      attributes: {
        name: 'provider',
        'exception.type': 'TypeError',
        'exception.message': '*** is invalid',
        'exception.stacktrace': expect.stringMatching(
          /^TypeError: \*\*\* is invalid/,
        ),
      },
    });
    expect(records[0].attributes).not.toHaveProperty('stack');
    expect(records[1].attributes).toMatchObject({
      'exception.type': 'DbError',
      'exception.message': 'no table',
      'exception.stacktrace': error.stack,
    });
    expect(records[2].attributes).toEqual({
      name: 'DbError',
      'exception.type': 'DbError',
      'exception.stacktrace': 'Error: x',
    });
    expect(records[3].attributes).toEqual({ stack: 'no error' });
  });

  it.each([
    1609504210150,
    '2021-01-01T12:30:10.150Z',
    '2021-01-01 13:30:10.150+01:00',
  ])('uses the timestamp %p of the entry', timestamp => {
    const logger = DefaultRootLoggerService.create({ format: jsonFormat() });

    logger.info('hello', { timestamp });

    expect(JSON.parse(stdout[0]).timestamp).toBe(timestamp);
    const [record] = emit.mock.calls[0];
    expect(record.timestamp).toEqual(new Date(1609504210150));
    expect(record.attributes).toEqual({});
  });

  it.each([
    'yesterday',
    '05/11/2026 10:00:00',
    '2026-10-25 02:30:00',
    '10',
    1e300,
    true,
    null,
  ])(
    'keeps the timestamp %p, which is not a clear date, as an attribute',
    timestamp => {
      const format = { transform: (info: any) => ({ ...info, timestamp }) };

      DefaultRootLoggerService.create({ format }).info('hello');

      const [record] = emit.mock.calls[0];
      expect(record).not.toHaveProperty('timestamp');
      expect(record.attributes).toEqual({ timestamp });
    },
  );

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

  it.each([undefined, '', ' ', 'none', 'otlp, none'])(
    'sends nothing when OTEL_LOGS_EXPORTER is %p',
    value => {
      if (value === undefined) {
        delete process.env.OTEL_LOGS_EXPORTER;
      } else {
        process.env.OTEL_LOGS_EXPORTER = value;
      }

      DefaultRootLoggerService.create().info('hello');

      expect(getLogger).not.toHaveBeenCalled();
      expect(emit).not.toHaveBeenCalled();
      expect(stdout).toHaveLength(1);
    },
  );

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
    expect(stdout).toHaveLength(2);
  });
});
