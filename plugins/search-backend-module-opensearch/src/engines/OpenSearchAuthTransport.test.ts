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

import { Transport } from '@opensearch-project/opensearch';
import { createOpenSearchAuthTransport } from './OpenSearchAuthTransport';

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
    expect(callback).toHaveBeenCalledWith(failure, undefined);
    expect(parentRequest).not.toHaveBeenCalled();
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
    expect(callback).toHaveBeenCalledWith(failure, undefined);
  });
});
