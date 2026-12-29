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

import { CatalogClient, CatalogFrontendClient } from './generated';

describe('generated client', () => {
  it('forwards the abort signal to fetch', async () => {
    const fetch = jest.fn().mockResolvedValue(new Response('[]'));
    const client = new CatalogClient({
      discoveryApi: { getBaseUrl: async () => 'http://localhost/api/catalog' },
      fetchApi: { fetch },
    });
    const controller = new AbortController();

    await client.getLocations({}, { signal: controller.signal });
    await client.getLocations({});

    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[0][1].signal).toBe(controller.signal);
    expect(fetch.mock.calls[1][1].signal).toBeUndefined();
  });

  it('sends frontend client requests to plugin:// urls and forwards options', async () => {
    const fetch = jest.fn().mockResolvedValue(new Response('[]'));
    const client = new CatalogFrontendClient({ fetchApi: { fetch } });
    const controller = new AbortController();

    await client.getLocations({}, { signal: controller.signal });

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0][0]).toBe('plugin://catalog/locations');
    expect(fetch.mock.calls[0][1].signal).toBe(controller.signal);
    expect(fetch.mock.calls[0][1].headers).not.toHaveProperty('Authorization');
  });
});
