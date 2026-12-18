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

import { DefaultRootLoggerService } from './DefaultRootLoggerService';
import { jsonFormat } from './formats';
import { LogSink, LogSinkEntry } from './logSinks';

describe('log sinks', () => {
  afterEach(() => jest.restoreAllMocks());

  it('delivers normalized, redacted entries to every sink', () => {
    jest.replaceProperty(process, 'env', {
      ...process.env,
      NODE_ENV: 'production',
    });
    const stdout = jest.spyOn(process.stdout, 'write').mockReturnValue(true);
    const entries: LogSinkEntry[] = [];
    const logger = DefaultRootLoggerService.create({
      format: jsonFormat(),
      sinks: [{ write: entry => entries.push(entry) }],
    });
    logger.addRedactions(['hunter22']);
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
    });

    expect(entries).toHaveLength(1);
    const [entry] = entries;
    expect(entry.level).toBe('info');
    expect(entry.message).toBe('using ***');
    expect(entry.timestamp).toEqual(expect.any(Number));
    expect(entry.attributes).toEqual({
      plugin: 'catalog',
      circular: { token: 'a ***', count: 2, self: '[Circular]' },
      '***': [{ '***': true, none: null }],
      named: 'field named',
    });
    expect(JSON.stringify(entry)).not.toContain('hunter22');

    // The printed line and the sink entry describe the same log record
    const printed = JSON.parse(String(stdout.mock.calls[0][0]));
    expect(printed).toEqual({
      level: 'info',
      message: entry.message,
      timestamp: new Date(entry.timestamp as number).toISOString(),
      ...entry.attributes,
    });
  });

  it('preserves a numeric timestamp on the entry', () => {
    const format = {
      transform: (info: any) => ({ ...info, timestamp: 1609504210150 }),
    };
    const entries: LogSinkEntry[] = [];
    DefaultRootLoggerService.create({
      format,
      sinks: [{ write: entry => entries.push(entry) }],
    }).info('hello');

    expect(entries[0].timestamp).toBe(1609504210150);
    expect(entries[0].attributes).toEqual({});
  });

  it('keeps a timestamp that is not ISO 8601 as an attribute', () => {
    const entries: LogSinkEntry[] = [];
    const format = {
      transform: (info: any) => ({ ...info, timestamp: 'yesterday' }),
    };
    const isoTime = {
      transform: (info: any) => ({
        ...info,
        timestamp: '2026-12-18T14:23:05.123Z',
      }),
    };

    const logger = DefaultRootLoggerService.create({
      format,
      sinks: [{ write: entry => entries.push(entry) }],
    });
    logger.info('hello');
    expect(entries[0].timestamp).toBeUndefined();
    expect(entries[0].attributes).toEqual({ timestamp: 'yesterday' });

    // Date formats that Date.parse accepts, but that are ambiguous or lose
    // the order of records within a second, stay in attributes too
    for (const ambiguous of ['05-12-2026', '14:23:05']) {
      const ambiguousFormat = {
        transform: (info: any) => ({ ...info, timestamp: ambiguous }),
      };
      DefaultRootLoggerService.create({
        format: ambiguousFormat,
        sinks: [{ write: entry => entries.push(entry) }],
      }).info('hello');
      expect(entries.at(-1)?.timestamp).toBeUndefined();
      expect(entries.at(-1)?.attributes).toEqual({ timestamp: ambiguous });
    }

    DefaultRootLoggerService.create({
      format: isoTime,
      sinks: [{ write: entry => entries.push(entry) }],
    }).info('hello');
    expect(entries.at(-1)?.timestamp).toBe(
      Date.parse('2026-12-18T14:23:05.123Z'),
    );
    expect(entries.at(-1)?.attributes).toEqual({});
  });

  it('describes errors with the standard attributes', () => {
    const entries: LogSinkEntry[] = [];
    const logger = DefaultRootLoggerService.create({
      sinks: [{ write: entry => entries.push(entry) }],
    });
    logger.addRedactions(['hunter22']);

    logger
      .child({ name: 'provider' })
      .error('failed', new TypeError('hunter22 is invalid'));
    logger.error(
      'failed',
      Object.assign(new Error('no table'), { name: 'DbError' }),
    );
    logger.error('failed', { stack: 'no error' });

    expect(entries[0].attributes).toMatchObject({
      name: 'provider',
      'exception.type': 'TypeError',
      'exception.message': '*** is invalid',
      'exception.stacktrace': expect.stringMatching(
        /^TypeError: \*\*\* is invalid/,
      ),
    });
    expect(entries[0].attributes).not.toHaveProperty('stack');
    expect(entries[1].attributes).toMatchObject({
      'exception.type': 'DbError',
      'exception.message': 'no table',
    });
    // A plain meta object with a stack is not an error
    expect(entries[2].attributes).toEqual({ stack: 'no error' });
  });

  it('sends the redacted text when a secret spans the JSON syntax', () => {
    const entries: LogSinkEntry[] = [];
    const logger = DefaultRootLoggerService.create({
      format: jsonFormat(),
      sinks: [{ write: entry => entries.push(entry) }],
    });
    logger.addRedactions(['{"access_token":"abcdef123456"}']);

    logger.info('token', { credential: { access_token: 'abcdef123456' } });

    expect(entries[0].message).toContain('"credential":***');
    expect(JSON.stringify(entries[0])).not.toContain('abcdef123456');
    expect(entries[0].attributes).toEqual({});
  });

  it('reports a failing sink without breaking the others or the output', () => {
    const stdout = jest.spyOn(process.stdout, 'write').mockReturnValue(true);
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const failing: LogSink = {
      write: () => {
        throw new Error('sink is broken');
      },
    };
    const working: LogSink = { write: jest.fn() };
    const logger = DefaultRootLoggerService.create({
      sinks: [failing, working],
    });

    logger.info('hello');

    expect(working.write).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining('sink is broken'),
    );
    expect(stdout).toHaveBeenCalledWith(expect.stringContaining('hello'));
  });

  it('leaves the output to custom transports', () => {
    const sink: LogSink = { write: jest.fn() };
    const logger = DefaultRootLoggerService.create({
      transports: [],
      sinks: [sink],
    });

    logger.info('hello');

    expect(sink.write).not.toHaveBeenCalled();
  });

  it('uses the level that a colorized format leaves on the entry', () => {
    const entries: LogSinkEntry[] = [];
    const logger = DefaultRootLoggerService.create({
      format: {
        transform: (info: any) => {
          info.level = `\u001b[32m${info.level}\u001b[39m`;
          return info;
        },
      },
      sinks: [{ write: entry => entries.push(entry) }],
    });

    logger.warn('hello');

    expect(entries[0].level).toBe('warn');
  });
});
