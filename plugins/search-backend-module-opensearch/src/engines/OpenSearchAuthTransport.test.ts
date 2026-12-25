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

import { Client, Transport } from '@opensearch-project/opensearch';
import { Readable } from 'node:stream';
import { createOpenSearchAuthTransport } from './OpenSearchAuthTransport';

// Mirrors the initial result object the OpenSearch Transport passes to its
// callback even on error (body/statusCode/headers/meta plus a warnings
// getter that resolves to null when there are no headers).
const fallbackResponse = {
  body: null,
  statusCode: null,
  headers: null,
  warnings: null,
  meta: {},
};

describe('createOpenSearchAuthTransport', () => {
  it('returns an OpenSearch Transport constructor', () => {
    const TransportClass = createOpenSearchAuthTransport({
      getAuthHeaders: jest.fn().mockResolvedValue({}),
    });

    expect(TransportClass.prototype).toBeInstanceOf(Transport);
    expect(TransportClass.sniffReasons).toBeDefined();
  });

  it('injects resolved headers into each request', async () => {
    let token = 'first';
    const getAuthHeaders = jest
      .fn()
      .mockImplementation(async () => ({ Authorization: `Bearer ${token}` }));
    const TransportClass = createOpenSearchAuthTransport({ getAuthHeaders });
    const parentRequest = jest
      .fn()
      .mockResolvedValue({ body: { acknowledged: true } });

    const transport = Object.create(TransportClass.prototype);
    Object.getPrototypeOf(Object.getPrototypeOf(transport)).request =
      parentRequest;

    await transport.request(
      { method: 'GET', path: '/' },
      { headers: { 'X-Trace': 'abc' } },
    );
    token = 'rotated';
    await transport.request({ method: 'GET', path: '/' }, {});

    expect(getAuthHeaders).toHaveBeenCalledTimes(2);
    expect(parentRequest).toHaveBeenNthCalledWith(
      1,
      { method: 'GET', path: '/' },
      {
        headers: { 'X-Trace': 'abc', Authorization: 'Bearer first' },
      },
    );
    expect(parentRequest).toHaveBeenNthCalledWith(
      2,
      { method: 'GET', path: '/' },
      { headers: { Authorization: 'Bearer rotated' } },
    );
  });

  it('passes authentication failures to the callback in callback mode', async () => {
    const failure = new Error('Token fetch failed');
    const TransportClass = createOpenSearchAuthTransport({
      getAuthHeaders: jest.fn().mockRejectedValue(failure),
    });
    const transport = Object.create(TransportClass.prototype);
    const parentRequest = jest.fn();
    Object.getPrototypeOf(Object.getPrototypeOf(transport)).request =
      parentRequest;
    const callback = jest.fn();

    const result = transport.request({ method: 'GET', path: '/' }, callback);

    expect(result).toHaveProperty('abort', expect.any(Function));
    await new Promise(resolve => setImmediate(resolve));
    // The callback must receive a response object alongside the error: the
    // OpenSearch bulk helper destructures `{ body }` from the second
    // argument before checking the error, so `undefined` makes it throw a
    // secondary error and leaves the bulk operation pending forever.
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith(failure, fallbackResponse);
    expect(parentRequest).not.toHaveBeenCalled();
  });

  it('rejects with the original error in promise mode when auth fails', async () => {
    const failure = new Error('Token fetch failed');
    const TransportClass = createOpenSearchAuthTransport({
      getAuthHeaders: jest.fn().mockRejectedValue(failure),
    });
    const transport = Object.create(TransportClass.prototype);
    const parentRequest = jest.fn();
    Object.getPrototypeOf(Object.getPrototypeOf(transport)).request =
      parentRequest;

    await expect(
      transport.request({ method: 'GET', path: '/' }, {}),
    ).rejects.toBe(failure);
    expect(parentRequest).not.toHaveBeenCalled();
  });

  it('propagates authentication failures through the real bulk helper', async () => {
    const failure = new Error('Token fetch failed');
    const getAuthHeaders = jest.fn().mockRejectedValue(failure);
    const TransportClass = createOpenSearchAuthTransport({ getAuthHeaders });
    const client = new Client({
      node: 'http://127.0.0.1:9200',
      Transport: TransportClass,
    });

    const helper = client.helpers.bulk({
      datasource: Readable.from([{ title: 'One', text: 'First document' }]),
      onDocument: () => ({ index: { _index: 'docs-index__1' } }),
    } as any);

    // The authentication failure must reject the bulk operation promptly
    // with the original error, instead of the helper throwing while
    // destructuring `{ body }` and leaving the operation pending.
    let timeout: NodeJS.Timeout | undefined;
    const promptness = new Promise<never>((_, reject) => {
      timeout = setTimeout(
        () => reject(new Error('bulk helper did not settle promptly')),
        2000,
      );
    });
    try {
      const error = await Promise.race([
        Promise.resolve(helper).then(
          () => undefined,
          (e: any) => e,
        ),
        promptness,
      ]);
      expect(error).toBe(failure);
    } finally {
      if (timeout) {
        clearTimeout(timeout);
      }
    }
    expect(getAuthHeaders).toHaveBeenCalled();
  });

  it('does not dispatch a promise request aborted before auth resolves', async () => {
    let resolveAuth!: (headers: Record<string, string>) => void;
    const getAuthHeaders = jest.fn().mockImplementation(
      () =>
        new Promise<Record<string, string>>(resolve => {
          resolveAuth = resolve;
        }),
    );
    const TransportClass = createOpenSearchAuthTransport({ getAuthHeaders });
    const transport = Object.create(TransportClass.prototype);
    const parentRequest = jest.fn();
    Object.getPrototypeOf(Object.getPrototypeOf(transport)).request =
      parentRequest;

    const result = transport.request({ method: 'GET', path: '/' }, {});
    result.abort();
    resolveAuth({ Authorization: 'Bearer token' });

    const failure = await result.then(
      () => undefined,
      (e: any) => e,
    );
    expect(failure).toMatchObject({ name: 'RequestAbortedError' });
    expect(parentRequest).not.toHaveBeenCalled();
  });

  it('forwards abort to the dispatched promise request', async () => {
    const abort = jest.fn();
    const dispatched = Object.assign(Promise.resolve({ body: {} }), {
      abort,
    });
    const TransportClass = createOpenSearchAuthTransport({
      getAuthHeaders: jest.fn().mockResolvedValue({}),
    });
    const transport = Object.create(TransportClass.prototype);
    const parentRequest = jest.fn().mockReturnValue(dispatched);
    Object.getPrototypeOf(Object.getPrototypeOf(transport)).request =
      parentRequest;

    const result = transport.request({ method: 'GET', path: '/' }, {});
    await Promise.resolve();
    await Promise.resolve();
    result.abort();

    expect(abort).toHaveBeenCalledTimes(1);
    await expect(result).resolves.toEqual({ body: {} });
  });

  it('does not dispatch a callback request aborted before auth resolves', async () => {
    let resolveAuth!: (headers: Record<string, string>) => void;
    const getAuthHeaders = jest.fn().mockImplementation(
      () =>
        new Promise<Record<string, string>>(resolve => {
          resolveAuth = resolve;
        }),
    );
    const TransportClass = createOpenSearchAuthTransport({ getAuthHeaders });
    const transport = Object.create(TransportClass.prototype);
    const parentRequest = jest.fn();
    Object.getPrototypeOf(Object.getPrototypeOf(transport)).request =
      parentRequest;
    const callback = jest.fn();

    const result = transport.request({ method: 'GET', path: '/' }, callback);
    result.abort();

    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback.mock.calls[0][0]).toMatchObject({
      name: 'RequestAbortedError',
    });
    expect(callback.mock.calls[0][1]).toEqual(fallbackResponse);

    resolveAuth({ Authorization: 'Bearer token' });
    await new Promise(resolve => setImmediate(resolve));

    expect(parentRequest).not.toHaveBeenCalled();
    expect(callback).toHaveBeenCalledTimes(1);
  });

  it('forwards abort to the dispatched callback request', async () => {
    const abort = jest.fn();
    let innerCallback: ((err: any, result?: any) => void) | undefined;
    const parentRequest = jest
      .fn()
      .mockImplementation((_params: any, _options: any, cb: any) => {
        innerCallback = cb;
        return { abort };
      });
    const TransportClass = createOpenSearchAuthTransport({
      getAuthHeaders: jest.fn().mockResolvedValue({}),
    });
    const transport = Object.create(TransportClass.prototype);
    Object.getPrototypeOf(Object.getPrototypeOf(transport)).request =
      parentRequest;
    const callback = jest.fn();

    const result = transport.request({ method: 'GET', path: '/' }, callback);
    await new Promise(resolve => setImmediate(resolve));
    expect(parentRequest).toHaveBeenCalledTimes(1);

    result.abort();
    expect(abort).toHaveBeenCalledTimes(1);

    const failure = new Error('Request aborted');
    innerCallback!(failure);
    innerCallback!(new Error('must not be delivered twice'));
    expect(callback).toHaveBeenCalledTimes(1);
    // Even errors forwarded from a dispatched request are completed with a
    // response object, matching the Transport callback contract.
    expect(callback).toHaveBeenCalledWith(failure, fallbackResponse);
  });
});
