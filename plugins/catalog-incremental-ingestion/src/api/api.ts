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
import { ResponseError } from '@backstage/errors';
import {
  CatalogIncrementalIngestionApi,
  IncrementalIngestionHealth,
  IncrementalIngestionMark,
  IncrementalIngestionMarks,
  IncrementalIngestionProvider,
} from '../types';
import { createApiRef } from '@backstage/frontend-plugin-api';

type MarksResponse =
  | { success: boolean; records: IncrementalIngestionMark[] }
  | { success: boolean; message: string };

/**
 * {@link @backstage/frontend-plugin-api#ApiRef} for the {@link CatalogIncrementalIngestionApi}.
 *
 * @public
 */
export const catalogIncrementalIngestionApiRef =
  createApiRef<CatalogIncrementalIngestionApi>().with({
    id: 'plugin.catalog-incremental-ingestion.service',
    pluginId: 'catalog-incremental-ingestion',
  });

/**
 * Default implementation of the {@link CatalogIncrementalIngestionApi}.
 *
 * @public
 */
export class CatalogIncrementalIngestionClient
  implements CatalogIncrementalIngestionApi
{
  private readonly discoveryApi: {
    getBaseUrl(pluginId: string): Promise<string>;
  };
  private readonly fetchApi: { fetch: typeof fetch };

  constructor(
    discoveryApi: { getBaseUrl(pluginId: string): Promise<string> },
    fetchApi?: { fetch: typeof fetch },
  ) {
    this.discoveryApi = discoveryApi;
    this.fetchApi = fetchApi ?? { fetch };
  }

  private async fetch<T>(method: string, path: string): Promise<T> {
    const baseUrl = await this.discoveryApi.getBaseUrl('catalog');
    const response = await this.fetchApi.fetch(`${baseUrl}/${path}`, {
      method,
    });

    if (!response.ok) {
      throw await ResponseError.fromResponse(response);
    }

    return response.json();
  }

  async getHealth(): Promise<IncrementalIngestionHealth> {
    return await this.fetch('GET', 'incremental/health');
  }

  async listProviders(): Promise<string[]> {
    const body: {
      success: boolean;
      providers: string[];
    } = await this.fetch('GET', 'incremental/providers');

    return body.providers;
  }

  async getProvider(name: string): Promise<IncrementalIngestionProvider> {
    return await this.fetch(
      'GET',
      `incremental/providers/${encodeURIComponent(name)}`,
    );
  }

  async getMarks(name: string): Promise<IncrementalIngestionMarks> {
    const body: MarksResponse = await this.fetch(
      'GET',
      `incremental/providers/${encodeURIComponent(name)}/marks`,
    );

    if ('records' in body) {
      return { kind: 'records', records: body.records };
    }

    if ('message' in body) {
      return { kind: 'message', message: body.message };
    }

    throw new Error('Unexpected marks response');
  }
}
