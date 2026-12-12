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

import { CLIENT_RUNTIME_FILES } from '../../../../../lib/openapi/constants';
import {
  getClientRuntimeProperties,
  getDisabledClientRuntimeFiles,
  parseClientRuntimes,
  toGeneratorAdditionalProperties,
} from '../../../../../lib/openapi/helpers';

describe('client runtimes', () => {
  describe('parseClientRuntimes', () => {
    it('defaults to no extra runtimes', () => {
      expect(parseClientRuntimes(undefined)).toEqual([]);
      expect(parseClientRuntimes('')).toEqual([]);
    });

    it('parses valid runtimes', () => {
      expect(parseClientRuntimes('frontend')).toEqual(['frontend']);
      expect(parseClientRuntimes('backend, frontend')).toEqual([
        'backend',
        'frontend',
      ]);
      expect(parseClientRuntimes('backend,backend')).toEqual(['backend']);
    });

    it('rejects unknown runtimes', () => {
      expect(() => parseClientRuntimes('frontend,mobile')).toThrow(
        "Unknown client runtime 'mobile' in --client-runtimes, expected a comma-separated list of: frontend, backend",
      );
    });
  });

  describe('selected runtimes', () => {
    it('ignores the files of every runtime by default', () => {
      expect(getDisabledClientRuntimeFiles([])).toEqual(
        Object.values(CLIENT_RUNTIME_FILES),
      );
      expect(getClientRuntimeProperties([])).toEqual({});
    });

    it('only ignores the files of runtimes that are not selected', () => {
      expect(getDisabledClientRuntimeFiles(['backend'])).toEqual([
        'apis/Api.frontend.client.ts',
      ]);
      expect(getDisabledClientRuntimeFiles(['frontend', 'backend'])).toEqual(
        [],
      );
    });

    it('only passes the mustache flags of selected runtimes', () => {
      expect(
        toGeneratorAdditionalProperties({
          defaultValue: getClientRuntimeProperties(['backend']),
        }),
      ).toBe('generateBackendClient=true');
      expect(
        toGeneratorAdditionalProperties({
          initialValue: 'foo=bar',
          defaultValue: getClientRuntimeProperties(['frontend', 'backend']),
        }),
      ).toBe('generateFrontendClient=true,generateBackendClient=true,foo=bar');
    });
  });
});
