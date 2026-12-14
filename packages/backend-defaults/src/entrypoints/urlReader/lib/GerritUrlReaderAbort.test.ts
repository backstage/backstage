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

import { registerMswTestHooks } from '@backstage/backend-test-utils';
import { ConfigReader } from '@backstage/config';
import {
  GerritIntegration,
  readGerritIntegrationConfig,
} from '@backstage/integration';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { GerritUrlReader } from './GerritUrlReader';
import type { ReadTreeResponseFactory } from './types';

// These tests live outside the main GerritUrlReader suite, which is skipped
// due to known flakiness (see GerritUrlReader.test.ts), so that AbortError
// propagation is still covered in CI.
describe('GerritUrlReader branch lookup cancellation', () => {
  const worker = setupServer();
  registerMswTestHooks(worker);

  const reader = new GerritUrlReader(
    new GerritIntegration(
      readGerritIntegrationConfig(
        new ConfigReader({
          host: 'gerrit.com',
          gitilesBaseUrl: 'https://gerrit.com/gitiles',
        }),
      ),
    ),
    {
      treeResponseFactory: {
        fromTarArchive: jest.fn(),
      } as unknown as ReadTreeResponseFactory,
    },
  );
  const url = 'https://gerrit.com/app/web/+/refs/heads/master/';
  const branchAPIUrl = 'https://gerrit.com/projects/app%2Fweb/branches/master';

  it('propagates an AbortError from the branch lookup unchanged', async () => {
    worker.use(http.get(branchAPIUrl, () => new HttpResponse('branch info')));
    const controller = new AbortController();
    controller.abort(new Error('Processing timed out after 20ms'));

    const rejection = await reader
      .readTree(url, { signal: controller.signal })
      .catch(error => error);
    expect(rejection).toMatchObject({ name: 'AbortError' });
    expect(rejection.message).not.toContain('Unable to read branch state');
  });

  it('wraps ordinary branch lookup failures with context', async () => {
    worker.use(http.get(branchAPIUrl, () => HttpResponse.error()));

    await expect(reader.readTree(url)).rejects.toThrow(
      `Unable to read branch state ${url}`,
    );
  });
});
