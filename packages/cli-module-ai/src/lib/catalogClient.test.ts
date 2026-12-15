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

import { createCatalogClient } from './catalogClient';

describe('createCatalogClient', () => {
  const originalFetch = global.fetch;
  const afterEachHook1 = () => {
    global.fetch = originalFetch;
  };
  afterEach(afterEachHook1);

  it('keeps the base path of the instance, sends the token and times requests out', async () => {
    const fetchMock = jest
      .fn()
      .mockImplementation(async () => new Response('{}', { status: 200 }));
    global.fetch = fetchMock;

    for (const baseUrl of [
      'https://example.com/backstage',
      'https://example.com/backstage/',
    ]) {
      fetchMock.mockClear();
      await createCatalogClient(baseUrl, 'tok').getEntityByRef(
        'component:default/a',
      );
      const [url, init] = fetchMock.mock.calls[0];
      expect(String(url)).toMatch(
        /^https:\/\/example\.com\/backstage\/api\/catalog\/entities\/by-name\//,
      );
      expect(new Headers(init.headers).get('Authorization')).toBe('Bearer tok');
      expect(init.signal).toBeInstanceOf(AbortSignal);
    }
  });
});
