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
import { connectionTypes } from '@backstage/connections';
import {
  getConnectionType,
  isConnectionType,
  matchesLookupIdentity,
} from './lookup';

describe('lookup', () => {
  describe('getConnectionType', () => {
    it('returns the github connection type for "github"', () => {
      expect(getConnectionType('github')).toBe(connectionTypes.github);
    });
  });

  describe('isConnectionType', () => {
    it('returns true for a registered connection type', () => {
      expect(isConnectionType('github')).toBe(true);
    });

    it('returns false for an unregistered connection type', () => {
      expect(isConnectionType('bitbucket')).toBe(false);
    });

    it('returns false for an empty string', () => {
      expect(isConnectionType('')).toBe(false);
    });

    it('returns false for undefined', () => {
      expect(isConnectionType(undefined)).toBe(false);
    });
  });
});

describe('base URL identity matching', () => {
  it('requires the same origin and a complete path segment, preserving encoded paths', () => {
    const identity = {
      key: 'baseUrl' as const,
      value: 'https://example.com/e/env-a/',
    };
    for (const url of [
      'https://EXAMPLE.COM:443/e/env-a',
      'https://example.com/e/env-a/',
      'https://example.com/e/env-a/api/problems?state=open#top',
    ]) {
      expect(matchesLookupIdentity(identity, { url })).toBe(true);
    }
    for (const url of [
      'https://example.com/e/env-b/api/problems',
      'https://example.com/e/env-ab/api/problems',
      'https://example.com/e/env-a%2Fapi/problems',
      'https://example.com/e/ENV-A/api/problems',
      'https://example.com/other',
      'http://example.com/e/env-a/api/problems',
      'https://example.com:8443/e/env-a/api/problems',
    ]) {
      expect(matchesLookupIdentity(identity, { url })).toBe(false);
    }
    expect(
      matchesLookupIdentity(
        { key: 'baseUrl', value: 'http://[::1]:8080/a%2Fb/' },
        { url: 'http://[0:0:0:0:0:0:0:1]:8080/a%2Fb/items' },
      ),
    ).toBe(true);
    expect(
      matchesLookupIdentity(
        { key: 'baseUrl', value: 'https://example.com/' },
        { url: 'https://example.com/anything' },
      ),
    ).toBe(true);
    for (const key of ['host', 'baseUrl'] as const) {
      expect(() =>
        matchesLookupIdentity(
          { key, value: identity.value },
          { url: 'invalid' },
        ),
      ).toThrow('Invalid url "invalid" passed to ConnectionsService.find');
    }
  });
});
