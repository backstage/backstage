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
import { CatalogIncrementalIngestionClient } from './api';
import { mockApis, registerMswTestHooks } from '@backstage/frontend-test-utils';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

describe('CatalogIncrementalIngestionClient', () => {
  const server = setupServer();
  registerMswTestHooks(server);

  let catalogIncrementalIngestionClient: CatalogIncrementalIngestionClient;

  beforeEach(() => {
    catalogIncrementalIngestionClient = new CatalogIncrementalIngestionClient(
      mockApis.discovery(),
      { fetch },
    );
  });

  describe('getHealth', () => {
    it('returns healthy when the health route reports no duplicates', async () => {
      server.use(
        http.get('http://example.com/api/catalog/incremental/health', () =>
          HttpResponse.json({ healthy: true }),
        ),
      );

      const response = await catalogIncrementalIngestionClient.getHealth();
      expect(response.healthy).toBe(true);
    });

    it('returns the duplicate provider names when health is false', async () => {
      server.use(
        http.get('http://example.com/api/catalog/incremental/health', () =>
          HttpResponse.json({
            healthy: false,
            duplicateIngestions: ['provider-a'],
          }),
        ),
      );

      const response = catalogIncrementalIngestionClient.getHealth();
      await expect(response).resolves.toEqual({
        healthy: false,
        duplicateIngestions: ['provider-a'],
      });
    });

    it('throws when the health route responds with 500', async () => {
      server.use(
        http.get('http://example.com/api/catalog/incremental/health', () =>
          HttpResponse.json(
            { error: { name: 'Error', message: 'boom' } },
            { status: 500, statusText: 'Internal Server Error' },
          ),
        ),
      );

      const response = catalogIncrementalIngestionClient.getHealth();
      await expect(response).rejects.toThrow(
        'Request failed with 500 Internal Server Error',
      );
    });
  });

  describe('listProviders', () => {
    it('returns the provider names from the providers route', async () => {
      server.use(
        http.get('http://example.com/api/catalog/incremental/providers', () =>
          HttpResponse.json({
            success: true,
            providers: ['provider-a', 'provider-b'],
          }),
        ),
      );

      const response = await catalogIncrementalIngestionClient.listProviders();
      expect(response).toStrictEqual(['provider-a', 'provider-b']);
    });

    it('returns an empty list when the providers route has no providers', async () => {
      server.use(
        http.get('http://example.com/api/catalog/incremental/providers', () =>
          HttpResponse.json({
            success: true,
            providers: [],
          }),
        ),
      );

      const response = await catalogIncrementalIngestionClient.listProviders();
      expect(response).toStrictEqual([]);
    });
  });

  describe('getProvider', () => {
    it('returns the provider status and last error', async () => {
      server.use(
        http.get(
          `http://example.com/api/catalog/incremental/providers/some-name`,
          () =>
            HttpResponse.json({
              success: true,
              status: { current_action: 'some-action', next_action_at: 'soon' },
              last_error: null,
            }),
        ),
      );

      const response =
        catalogIncrementalIngestionClient.getProvider('some-name');
      await expect(response).resolves.toEqual({
        success: true,
        status: {
          current_action: 'some-action',
          next_action_at: 'soon',
        },
        last_error: null,
      });
    });

    it('encodes a provider name in the provider request URL', async () => {
      server.use(
        http.get(
          `http://example.com/api/catalog/incremental/providers/provider%2Fa%20b`,
          () =>
            HttpResponse.json({
              success: true,
              status: { current_action: 'some-action', next_action_at: 'soon' },
              last_error: null,
            }),
        ),
      );

      const response =
        catalogIncrementalIngestionClient.getProvider('provider/a b');
      await expect(response).resolves.toEqual({
        success: true,
        status: {
          current_action: 'some-action',
          next_action_at: 'soon',
        },
        last_error: null,
      });
    });

    it('throws when the provider route responds with 404', async () => {
      server.use(
        http.get(
          `http://example.com/api/catalog/incremental/providers/missing`,
          () =>
            HttpResponse.json(
              { success: false, last_error: "Provider 'missing' not found" },
              { status: 404, statusText: 'Not Found' },
            ),
        ),
      );

      const response = catalogIncrementalIngestionClient.getProvider('missing');
      await expect(response).rejects.toThrow(
        'Request failed with 404 Not Found',
      );
    });
  });

  describe('getMarks', () => {
    it('returns ingestion marks for a provider', async () => {
      server.use(
        http.get(
          `http://example.com/api/catalog/incremental/providers/some-name-records/marks`,
          () =>
            HttpResponse.json({
              success: true,
              records: [
                {
                  id: '1',
                  sequence: 1,
                  ingestion_id: '1',
                  cursor: 'some-cursor',
                  created_at: 'now',
                },
              ],
            }),
        ),
      );

      const response =
        catalogIncrementalIngestionClient.getMarks('some-name-records');
      await expect(response).resolves.toEqual({
        kind: 'records',
        records: [
          {
            id: '1',
            sequence: 1,
            ingestion_id: '1',
            cursor: 'some-cursor',
            created_at: 'now',
          },
        ],
      });
    });

    it('returns the restarting message when the marks route has no records', async () => {
      server.use(
        http.get(
          `http://example.com/api/catalog/incremental/providers/some-name-message/marks`,
          () =>
            HttpResponse.json({
              success: true,
              message: 'No records yet (provider is restarting)',
            }),
        ),
      );

      const response =
        catalogIncrementalIngestionClient.getMarks('some-name-message');
      await expect(response).resolves.toEqual({
        kind: 'message',
        message: 'No records yet (provider is restarting)',
      });
    });

    it('throws when the marks body has neither records nor a message', async () => {
      server.use(
        http.get(
          `http://example.com/api/catalog/incremental/providers/some-wrong/marks`,
          () =>
            HttpResponse.json({
              kind: 'nothing',
            }),
        ),
      );

      await expect(
        catalogIncrementalIngestionClient.getMarks('some-wrong'),
      ).rejects.toThrow('Unexpected marks response');
    });
  });
});
