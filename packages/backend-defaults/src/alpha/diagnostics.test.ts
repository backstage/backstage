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
  mockServices,
  ServiceFactoryTester,
} from '@backstage/backend-test-utils';
import type { Diagnostic } from '@backstage/backend-plugin-api/alpha';
import { diagnosticsServiceFactory } from './diagnostics';

it('attributes findings to the service scope and deduplicates within each plugin', async () => {
  const warn = jest.fn();
  const tester = ServiceFactoryTester.from(diagnosticsServiceFactory, {
    dependencies: [mockServices.logger.mock({ warn }).factory],
  });
  const catalog = await tester.getSubject('catalog');
  const search = await tester.getSubject('search');
  const finding: Diagnostic = {
    code: 'old-config',
    impact: 'none',
    message: 'Use the new option.',
  };
  catalog.report(finding);
  catalog.report(finding);
  search.report(finding);
  expect(warn.mock.calls).toEqual(
    ['catalog', 'search'].map(id => [
      finding.message,
      {
        source: `backend.plugin.${id}`,
        code: finding.code,
        impact: finding.impact,
      },
    ]),
  );
});
