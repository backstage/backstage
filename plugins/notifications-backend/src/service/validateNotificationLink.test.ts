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

import { resolveNotificationLink } from '@backstage/plugin-notifications-node';
import { validateNotificationLink } from './validateNotificationLink';

describe('validateNotificationLink', () => {
  const httpBase = 'http://localhost:3000';
  const httpsBase = 'https://backstage.example';
  const allowedHosts = ['example.com', 'localhost'];

  const expectValid = (options: {
    link: string;
    frontendBaseUrl: string;
    allowedLinkHosts: string[] | undefined;
  }) => {
    expect(() => validateNotificationLink(options)).not.toThrow();
  };

  const expectInvalid = (options: {
    link: string;
    frontendBaseUrl: string;
    allowedLinkHosts: string[] | undefined;
  }) => {
    expect(() => validateNotificationLink(options)).toThrow();
  };

  describe('when allowedLinkHosts is unset', () => {
    it('should accept absolute, path-relative, and query-only http(s) links', () => {
      expectValid({
        link: 'https://evil.example',
        frontendBaseUrl: httpBase,
        allowedLinkHosts: undefined,
      });
      expectValid({
        link: 'catalog/default/component/x',
        frontendBaseUrl: httpBase,
        allowedLinkHosts: undefined,
      });
      expectValid({
        link: '?tab=ci',
        frontendBaseUrl: httpBase,
        allowedLinkHosts: undefined,
      });
      expectValid({
        link: '/search?q=a b',
        frontendBaseUrl: httpBase,
        allowedLinkHosts: undefined,
      });
    });

    it('should reject non-http(s) schemes', () => {
      expectInvalid({
        // eslint-disable-next-line no-script-url
        link: 'javascript:alert(1)',
        frontendBaseUrl: httpBase,
        allowedLinkHosts: undefined,
      });
      expectInvalid({
        link: 'ftp://example.com',
        frontendBaseUrl: httpBase,
        allowedLinkHosts: undefined,
      });
    });
  });

  describe('when allowedLinkHosts is provided', () => {
    const bypassLinks = [
      ' https://evil.example',
      'ht\ttps://evil.example',
      '/https://evil.example',
      '/http://evil.example',
      '/https://example.com',
      '//evil.example/x',
      '///evil.example/x',
      '//////evil.example/x',
      '/\\evil.example/x',
      '\\\\evil.example/x',
      'https://user@evil.example',
      'https://example.com@evil.example',
      // eslint-disable-next-line no-script-url
      'javascript:alert(document.domain)',
      'ftp://example.com',
      '/http:evil.example',
      '/https:/evil.example',
      // eslint-disable-next-line no-script-url
      '/javascript:x',
      '/data:text/html,hi',
    ];

    it.each([httpBase, httpsBase])(
      'should accept allowlisted absolute and safe relative links for %s',
      frontendBaseUrl => {
        expectValid({
          link: 'https://example.com/path',
          frontendBaseUrl,
          allowedLinkHosts: allowedHosts,
        });
        expectValid({
          link: 'https://Example.COM/path',
          frontendBaseUrl,
          allowedLinkHosts: allowedHosts,
        });
        expectValid({
          link: 'http://example.com:6666/path',
          frontendBaseUrl,
          allowedLinkHosts: allowedHosts,
        });
        expectValid({
          link: '/catalog',
          frontendBaseUrl,
          allowedLinkHosts: allowedHosts,
        });
        expectValid({
          link: '/search?q=https://example.com',
          frontendBaseUrl,
          allowedLinkHosts: allowedHosts,
        });
      },
    );

    it('should accept same-origin absolute links', () => {
      expectValid({
        link: 'http://localhost:3000/catalog',
        frontendBaseUrl: httpBase,
        allowedLinkHosts: allowedHosts,
      });
      expectValid({
        link: 'https://backstage.example/catalog',
        frontendBaseUrl: httpsBase,
        allowedLinkHosts: allowedHosts,
      });
    });

    it('should accept same-origin absolute links even when the app host is not on the allowlist', () => {
      expectValid({
        link: 'http://localhost:3000/catalog',
        frontendBaseUrl: httpBase,
        allowedLinkHosts: ['example.com'],
      });
      expectValid({
        link: 'https://backstage.example/catalog',
        frontendBaseUrl: httpsBase,
        allowedLinkHosts: ['example.com'],
      });
    });

    it('should reject hosts that are not on the allowlist', () => {
      expectInvalid({
        link: 'https://evil.example/path',
        frontendBaseUrl: httpBase,
        allowedLinkHosts: allowedHosts,
      });
      expectInvalid({
        link: 'https://evil.example.com/path',
        frontendBaseUrl: httpBase,
        allowedLinkHosts: allowedHosts,
      });
      expectInvalid({
        link: 'https://example.com./path',
        frontendBaseUrl: httpBase,
        allowedLinkHosts: allowedHosts,
      });
    });

    it.each([httpBase, httpsBase])(
      'should reject ambiguous and scheme-in-path bypass forms for %s',
      frontendBaseUrl => {
        for (const link of bypassLinks) {
          expectInvalid({
            link,
            frontendBaseUrl,
            allowedLinkHosts: allowedHosts,
          });
        }
      },
    );

    it('should reject external absolute links when the allowlist is empty', () => {
      expectValid({
        link: '/catalog',
        frontendBaseUrl: httpBase,
        allowedLinkHosts: [],
      });
      expectValid({
        link: 'http://localhost:3000/catalog',
        frontendBaseUrl: httpBase,
        allowedLinkHosts: [],
      });
      expectInvalid({
        link: 'http://localhost:9999/catalog',
        frontendBaseUrl: httpBase,
        allowedLinkHosts: [],
      });
      expectInvalid({
        link: 'https://example.com/path',
        frontendBaseUrl: httpBase,
        allowedLinkHosts: [],
      });
    });

    it.each([httpBase, httpsBase])(
      'should ensure every accepted link resolves to the app origin or an allowlisted host for %s',
      frontendBaseUrl => {
        const acceptedLinks = [
          'https://example.com/path',
          'https://Example.COM/path',
          'http://example.com:6666/path',
          '/catalog',
          '/search?q=https://example.com',
          'http://localhost:3000/catalog',
          'https://backstage.example/catalog',
        ];

        const appOrigin = new URL(frontendBaseUrl).origin;
        for (const link of [...acceptedLinks, ...bypassLinks]) {
          try {
            validateNotificationLink({
              link,
              frontendBaseUrl,
              allowedLinkHosts: allowedHosts,
            });
          } catch {
            continue;
          }

          const resolved = resolveNotificationLink(link, frontendBaseUrl);
          expect(resolved).toBeDefined();
          const resolvedUrl = new URL(resolved!);
          expect(['http:', 'https:']).toContain(resolvedUrl.protocol);
          expect(
            resolvedUrl.origin === appOrigin ||
              allowedHosts.includes(resolvedUrl.hostname.toLowerCase()),
          ).toBe(true);
        }
      },
    );
  });
});
