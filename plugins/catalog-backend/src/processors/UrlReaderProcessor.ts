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
import { Entity } from '@backstage/catalog-model';
import { toError } from '@backstage/errors';
import limiterFactory, { Limit } from 'p-limit';
import { LocationSpec } from '@backstage/plugin-catalog-common';
import {
  CatalogProcessor,
  CatalogProcessorCache,
  CatalogProcessorEmit,
  CatalogProcessorEntityResult,
  CatalogProcessorParser,
  CatalogProcessorResult,
  processingResult,
} from '@backstage/plugin-catalog-node';
import { LoggerService, UrlReaderService } from '@backstage/backend-plugin-api';

const CACHE_KEY = 'v1';

// WARNING: If you change this type, you likely need to bump the CACHE_KEY as well
type CacheItem = {
  etag: string;
  value: {
    type: 'entity';
    entity: Entity;
    location: LocationSpec;
  }[];
};

/** @public */
export class UrlReaderProcessor implements CatalogProcessor {
  // This limiter is used for only consuming a limited number of read streams
  // concurrently.
  #limiter: Limit;
  private readonly options: {
    reader: UrlReaderService;
    logger: LoggerService;
  };

  constructor(options: { reader: UrlReaderService; logger: LoggerService }) {
    this.options = options;
    this.#limiter = limiterFactory(5);
  }

  getProcessorName() {
    return 'url-reader';
  }

  async readLocation(
    location: LocationSpec,
    optional: boolean,
    emit: CatalogProcessorEmit,
    parser: CatalogProcessorParser,
    cache: CatalogProcessorCache,
    signal?: AbortSignal,
  ): Promise<boolean> {
    if (location.type !== 'url') {
      return false;
    }

    const cacheItem = await cache.get<CacheItem>(CACHE_KEY);

    try {
      const { response, etag: newEtag } = await this.doRead(
        location.target,
        cacheItem?.etag,
        signal,
      );

      if (response.length === 0 && !optional) {
        emit(
          processingResult.notFoundError(
            location,
            `Unable to read ${location.type}, no matching files found for ${location.target}`,
          ),
        );
      }

      const parseResults: CatalogProcessorResult[] = [];
      for (const item of response) {
        for await (const parseResult of parser({
          data: item.data,
          location: { type: location.type, target: item.url },
        })) {
          parseResults.push(parseResult);
          emit(parseResult);
        }
      }

      const isOnlyEntities = parseResults.every(r => r.type === 'entity');
      if (newEtag && isOnlyEntities) {
        await cache.set<CacheItem>(CACHE_KEY, {
          etag: newEtag,
          value: parseResults as CatalogProcessorEntityResult[],
        });
      }

      emit(processingResult.refresh(`${location.type}:${location.target}`));
    } catch (error) {
      const err = toError(error);
      const message =
        `Unable to read ${location.type}, ${err.message}`.substring(0, 5000);
      if (err.name === 'NotModifiedError' && cacheItem) {
        for (const parseResult of cacheItem.value) {
          emit(parseResult);
        }
        emit(processingResult.refresh(`${location.type}:${location.target}`));
        await cache.set(CACHE_KEY, cacheItem);
      } else if (err.name === 'NotFoundError') {
        if (!optional) {
          emit(processingResult.notFoundError(location, message));
        }
      } else {
        emit(processingResult.generalError(location, message));
      }
    }

    return true;
  }

  private async doRead(
    location: string,
    etag?: string,
    signal?: AbortSignal,
  ): Promise<{ response: { data: Buffer; url: string }[]; etag?: string }> {
    // Keep the old call shape when there is no signal, so existing readers and
    // tests that do not know about cancellation are unaffected.
    const response = await this.options.reader.search(
      location,
      signal ? { etag, signal } : { etag },
    );

    const output = response.files.map(async file => ({
      url: file.url,
      // The limiter is shared across reads, so a file may only start
      // loading long after its search returned. Check the signal at that
      // point, immediately before doing the actual content work, rather
      // than consuming a limiter slot for timed-out processing. Binding
      // to the caller's async context keeps queued reads in that context
      // instead of whichever caller freed up the slot.
      data: await this.#limiter(
        AsyncLocalStorage.bind(() => {
          signal?.throwIfAborted();
          return file.content();
        }),
      ),
    }));

    return { response: await Promise.all(output), etag: response.etag };
  }
}
