/*
 * Copyright 2020 The Backstage Authors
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

import { AsyncLocalStorage } from 'node:async_hooks';
import {
  mockServices,
  registerMswTestHooks,
} from '@backstage/backend-test-utils';
import { setupServer } from 'msw/node';
import { HttpResponse, http } from 'msw';
import {
  CatalogProcessorCache,
  CatalogProcessorEntityResult,
  CatalogProcessorErrorResult,
  CatalogProcessorRefreshKeysResult,
  CatalogProcessorResult,
} from '@backstage/plugin-catalog-node';
import { defaultEntityDataParser } from '../util/parse';
import { UrlReaderProcessor } from './UrlReaderProcessor';
import { UrlReaders } from '@backstage/backend-defaults/urlReader';

describe('UrlReaderProcessor', () => {
  const mockApiOrigin = 'http://localhost';
  const mockCache: jest.Mocked<CatalogProcessorCache> = {
    get: jest.fn(),
    set: jest.fn(),
  };
  const server = setupServer();
  registerMswTestHooks(server);

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('should load from url', async () => {
    const logger = mockServices.logger.mock();
    const reader = UrlReaders.default({
      logger,
      config: mockServices.rootConfig({
        data: {
          backend: { reading: { allow: [{ host: 'localhost' }] } },
        },
      }),
    });
    const processor = new UrlReaderProcessor({ reader, logger });
    const spec = {
      type: 'url',
      target: `${mockApiOrigin}/component.yaml`,
    };

    server.use(
      http.get(`${mockApiOrigin}/component.yaml`, () =>
        HttpResponse.json(
          {
            kind: 'component',
            metadata: { name: 'mock-url-entity' },
          },
          {
            headers: { ETag: 'my-etag' },
          },
        ),
      ),
    );

    const emitted = new Array<CatalogProcessorResult>();
    await processor.readLocation(
      spec,
      false,
      result => emitted.push(result),
      defaultEntityDataParser,
      mockCache,
    );

    expect(emitted.length).toBe(2);
    expect(emitted[0]).toEqual({
      type: 'entity',
      location: spec,
      entity: { kind: 'component', metadata: { name: 'mock-url-entity' } },
    });
    expect(emitted[1]).toEqual({
      type: 'refresh',
      key: 'url:http://localhost/component.yaml',
    });
    expect(mockCache.set).toHaveBeenCalledWith('v1', {
      etag: 'my-etag',
      value: [
        {
          type: 'entity',
          location: spec,
          entity: { kind: 'component', metadata: { name: 'mock-url-entity' } },
        },
      ],
    });
    expect(mockCache.set).toHaveBeenCalledTimes(1);
  });

  it('should use cached data when available', async () => {
    const logger = mockServices.logger.mock();
    const reader = UrlReaders.default({
      logger,
      config: mockServices.rootConfig({
        data: {
          backend: { reading: { allow: [{ host: 'localhost' }] } },
        },
      }),
    });
    server.use(
      http.get(`${mockApiOrigin}/component.yaml`, () =>
        HttpResponse.json(null, { status: 304 }),
      ),
    );
    const spec = {
      type: 'url',
      target: `${mockApiOrigin}/component.yaml`,
    };
    const cacheItem = {
      etag: 'my-etag',
      value: [{ type: 'entity', location: spec, entity: { mock: 'entity' } }],
    };
    mockCache.get.mockResolvedValue(cacheItem);
    const processor = new UrlReaderProcessor({ reader, logger });

    const emitted = new Array<CatalogProcessorResult>();
    await processor.readLocation(
      spec,
      false,
      r => emitted.push(r),
      defaultEntityDataParser,
      mockCache,
    );

    const entity = emitted[0] as CatalogProcessorEntityResult;
    const refresh = emitted[1] as CatalogProcessorRefreshKeysResult;

    expect(entity.type).toBe('entity');
    expect(entity.location).toEqual(spec);
    expect(entity.entity).toEqual({ mock: 'entity' });

    expect(refresh.type).toBe('refresh');
    expect(refresh.key).toBe('url:http://localhost/component.yaml');

    expect(mockCache.get).toHaveBeenCalledWith('v1');
    expect(mockCache.get).toHaveBeenCalledTimes(1);
    expect(mockCache.set).toHaveBeenCalledTimes(1);
  });

  it('should fail load from url with error', async () => {
    const logger = mockServices.logger.mock();
    const reader = UrlReaders.default({
      logger,
      config: mockServices.rootConfig({
        data: {
          backend: { reading: { allow: [{ host: 'localhost' }] } },
        },
      }),
    });
    const processor = new UrlReaderProcessor({ reader, logger });
    const spec = {
      type: 'url',
      target: `${mockApiOrigin}/component-notfound.yaml`,
    };

    server.use(
      http.get(`${mockApiOrigin}/component-notfound.yaml`, () => {
        return HttpResponse.json(null, { status: 404 });
      }),
    );

    const generated = (await new Promise<CatalogProcessorResult>(emit =>
      processor.readLocation(
        spec,
        false,
        emit,
        defaultEntityDataParser,
        mockCache,
      ),
    )) as CatalogProcessorErrorResult;
    expect(generated.type).toBe('error');
    expect(generated.location).toBe(spec);
    expect(generated.error.name).toBe('NotFoundError');
    expect(generated.error.message).toBe(
      `Unable to read url, no matching files found for ${mockApiOrigin}/component-notfound.yaml`,
    );
  });

  it("uses reader' search method", async () => {
    const logger = mockServices.logger.mock();

    const reader = mockServices.urlReader.mock({
      search: jest.fn().mockResolvedValue([]),
    });

    const processor = new UrlReaderProcessor({ reader, logger });

    const emit = jest.fn();

    const controller = new AbortController();
    await processor.readLocation(
      { type: 'url', target: 'https://github.com/a/b/blob/x/b.yaml' },
      false,
      emit,
      defaultEntityDataParser,
      mockCache,
      controller.signal,
    );

    expect(reader.search).toHaveBeenCalledTimes(1);
    expect(reader.search).toHaveBeenCalledWith(expect.any(String), {
      etag: undefined,
      signal: controller.signal,
    });
  });

  it('reads files in the async context of the caller even when queued', async () => {
    const logger = mockServices.logger.mock();
    const storage = new AsyncLocalStorage<string>();
    const seen: Array<{ caller: string; store?: string }> = [];

    const reader = mockServices.urlReader.mock({
      search: jest.fn().mockImplementation(async () => {
        const caller = storage.getStore()!;
        return {
          files: Array.from({ length: 6 }, (_, index) => ({
            url: `https://github.com/a/b/blob/x/${caller}-${index}.yaml`,
            content: async () => {
              seen.push({ caller, store: storage.getStore() });
              await new Promise(resolve => setTimeout(resolve, 5));
              return Buffer.from('');
            },
          })),
        };
      }),
    });

    const processor = new UrlReaderProcessor({ reader, logger });

    await Promise.all(
      ['a', 'b'].map(caller =>
        storage.run(caller, () =>
          processor.readLocation(
            { type: 'url', target: 'https://github.com/a/b/blob/x/*.yaml' },
            false,
            jest.fn(),
            defaultEntityDataParser,
            mockCache,
          ),
        ),
      ),
    );

    expect(seen).toHaveLength(12);
    expect(seen.filter(s => s.caller !== s.store)).toEqual([]);
  });

  it('does not read file contents when the signal is already aborted', async () => {
    const logger = mockServices.logger.mock();

    const content = jest.fn().mockResolvedValue(Buffer.from('content'));
    const reader = mockServices.urlReader.mock({
      search: jest.fn().mockResolvedValue({
        files: [{ url: 'https://example.com/component.yaml', content }],
        etag: 'my-etag',
      }),
    });

    const processor = new UrlReaderProcessor({ reader, logger });

    const controller = new AbortController();
    controller.abort(new Error('Processing timed out after 30ms'));

    const emitted = new Array<CatalogProcessorResult>();
    await processor.readLocation(
      { type: 'url', target: 'https://github.com/a/b/blob/x/b.yaml' },
      false,
      result => emitted.push(result),
      defaultEntityDataParser,
      mockCache,
      controller.signal,
    );

    expect(content).not.toHaveBeenCalled();
    expect(emitted).toHaveLength(1);
    expect(emitted[0].type).toBe('error');
    expect((emitted[0] as CatalogProcessorErrorResult).error.message).toContain(
      'Processing timed out after 30ms',
    );
  });

  it('does not read file contents queued behind the limiter after abort', async () => {
    const logger = mockServices.logger.mock();

    let release!: () => void;
    const gate = new Promise<void>(resolve => {
      release = resolve;
    });
    const started = new Array<string>();
    const blockingFiles = Array.from({ length: 5 }, (_, i) => {
      const url = `https://example.com/blocking-${i}.yaml`;
      return {
        url,
        content: jest.fn(async () => {
          started.push(url);
          await gate;
          return Buffer.from(url);
        }),
      };
    });
    const queuedContent = jest
      .fn()
      .mockResolvedValue(Buffer.from('queued content'));
    const reader = mockServices.urlReader.mock({
      search: jest.fn().mockResolvedValue({
        files: [
          ...blockingFiles,
          { url: 'https://example.com/queued.yaml', content: queuedContent },
        ],
        etag: 'my-etag',
      }),
    });

    const processor = new UrlReaderProcessor({ reader, logger });
    const controller = new AbortController();

    const emitted = new Array<CatalogProcessorResult>();
    const readPromise = processor.readLocation(
      { type: 'url', target: 'https://github.com/a/b/blob/x/b.yaml' },
      false,
      result => emitted.push(result),
      defaultEntityDataParser,
      mockCache,
      controller.signal,
    );

    // The shared limiter runs five contents at a time, so the sixth file
    // stays queued until one of the blocking contents settles.
    for (let i = 0; i < 50 && started.length < 5; i++) {
      await new Promise(resolve => setImmediate(resolve));
    }
    expect(started).toHaveLength(5);

    controller.abort(new Error('Processing timed out after 30ms'));
    release();
    await readPromise;

    expect(queuedContent).not.toHaveBeenCalled();
    expect(emitted).toHaveLength(1);
    expect(emitted[0].type).toBe('error');
    expect((emitted[0] as CatalogProcessorErrorResult).error.message).toContain(
      'Processing timed out after 30ms',
    );
  });
});
