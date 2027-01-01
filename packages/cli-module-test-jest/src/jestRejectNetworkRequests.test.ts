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

import http from 'node:http';
import https from 'node:https';

describe('jestRejectNetworkRequests', () => {
  const original = {
    httpAgent: http.globalAgent,
    httpsAgent: https.globalAgent,
    fetch: global.fetch,
    beforeAll: global.beforeAll,
    afterAll: global.afterAll,
  };

  afterEach(() => {
    http.globalAgent = original.httpAgent;
    https.globalAgent = original.httpsAgent;
    global.fetch = original.fetch;
    global.beforeAll = original.beforeAll;
    global.afterAll = original.afterAll;
  });

  function loadSetupFile() {
    const hooks = { beforeAll: () => {}, afterAll: () => {} };
    global.beforeAll = ((fn: () => void) => {
      hooks.beforeAll = fn;
    }) as typeof global.beforeAll;
    global.afterAll = ((fn: () => void) => {
      hooks.afterAll = fn;
    }) as typeof global.afterAll;
    jest.isolateModules(() => {
      require('../config/jestRejectNetworkRequests');
    });
    return hooks;
  }

  it('rejects network requests until the tests of the file are done', async () => {
    const hooks = loadSetupFile();

    // Jest doesn't call any hooks for files without tests to run, so nothing
    // that is shared with other test files can be replaced at this point
    expect(http.globalAgent).toBe(original.httpAgent);
    expect(https.globalAgent).toBe(original.httpsAgent);

    hooks.beforeAll();
    const message = 'Network requests are not allowed in tests';
    expect(() => http.get('http://localhost')).toThrow(message);
    expect(() => https.get('https://localhost')).toThrow(message);
    await expect(fetch('http://localhost')).rejects.toThrow(message);

    hooks.afterAll();
    expect(http.globalAgent).toBe(original.httpAgent);
    expect(https.globalAgent).toBe(original.httpsAgent);
    expect(global.fetch).toBe(original.fetch);
  });

  it('keeps agents from custom setup files', () => {
    const hooks = loadSetupFile();
    const httpAgent = new http.Agent();
    const httpsAgent = new https.Agent();
    http.globalAgent = httpAgent;
    https.globalAgent = httpsAgent;

    hooks.beforeAll();
    expect(http.globalAgent).toBe(httpAgent);
    expect(https.globalAgent).toBe(httpsAgent);
  });
});
