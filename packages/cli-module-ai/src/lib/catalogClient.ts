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
  CatalogClient,
  type CatalogApi,
  type QueryEntitiesInitialRequest,
} from '@backstage/catalog-client';
import type { Entity } from '@backstage/catalog-model';

const BATCH_SIZE = 100;

/** The catalog methods this module uses, so tests can pass a typed fake. */
export type CatalogReader = Pick<
  CatalogApi,
  'queryEntities' | 'getEntitiesByRefs' | 'getEntityByRef'
>;

/**
 * Creates a {@link @backstage/catalog-client#CatalogClient} that talks
 * directly to the catalog plugin's REST API of the given Backstage instance,
 * authenticating every request with the given token.
 */
export function createCatalogClient(
  baseUrl: string,
  token: string,
): CatalogClient {
  return new CatalogClient({
    fetchApi: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        headers.set('Authorization', `Bearer ${token}`);
        // The caller's signal, if any, is combined with the timeout, so that
        // it is not silently discarded.
        const timeout = AbortSignal.timeout(30_000);
        const signal = init?.signal
          ? AbortSignal.any([init.signal, timeout])
          : timeout;
        return fetch(input, {
          ...init,
          headers,
          signal,
        });
      },
    },
    discoveryApi: {
      async getBaseUrl(pluginId: string) {
        return `${baseUrl.replace(/\/+$/, '')}/api/${pluginId}`;
      },
    },
  });
}

/** Reads every page of a `queryEntities` request. */
export async function queryAllEntities(
  client: CatalogReader,
  request: QueryEntitiesInitialRequest,
): Promise<Entity[]> {
  const items: Entity[] = [];
  let response = await client.queryEntities(request);
  items.push(...response.items);
  while (response.pageInfo.nextCursor) {
    response = await client.queryEntities({
      cursor: response.pageInfo.nextCursor,
    });
    items.push(...response.items);
  }
  return items;
}

/** Fetches entities by ref in batches; missing entities are `undefined`. */
export async function getEntitiesInBatches(
  client: CatalogReader,
  refs: string[],
  fields?: string[],
): Promise<Array<Entity | undefined>> {
  const result: Array<Entity | undefined> = [];
  for (let i = 0; i < refs.length; i += BATCH_SIZE) {
    const { items } = await client.getEntitiesByRefs({
      entityRefs: refs.slice(i, i + BATCH_SIZE),
      fields,
    });
    result.push(...items);
  }
  return result;
}
