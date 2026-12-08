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

import { ApiBlueprint } from '@backstage/frontend-plugin-api';
import {
  type DiagnosticsApi,
  type Diagnostic,
} from '@backstage/frontend-plugin-api/alpha';
import { createExtensionTester } from '@backstage/frontend-test-utils';
import { appPlugin } from './plugin';

it('logs once per source, code and key without exposing live plugin objects', () => {
  const factory = createExtensionTester(
    appPlugin.getExtension('api:app/diagnostics'),
  ).get(ApiBlueprint.dataRefs.factory);
  const api = factory.factory({}) as DiagnosticsApi;
  const finding: Diagnostic = {
    code: 'legacy',
    impact: 'none',
    message: 'Deprecated option',
  };
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    api.report({ ...finding, plugin: appPlugin });
    api.report({
      ...finding,
      source: 'frontend.plugin.app',
      message: 'Updated wording',
    });
    api.report({
      ...finding,
      plugin: appPlugin,
      source: 'frontend.framework.wiring',
      key: 'test',
    });
    expect(warn.mock.calls).toEqual([
      [
        finding.message,
        {
          code: 'legacy',
          impact: 'none',
          source: 'frontend.plugin.app',
        },
      ],
      [
        finding.message,
        {
          code: 'legacy',
          impact: 'none',
          source: 'frontend.framework.wiring',
          key: 'test',
        },
      ],
    ]);
  } finally {
    warn.mockRestore();
  }
});
