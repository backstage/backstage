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
import { NotificationLinkValidator } from './NotificationLinkValidator';

describe('NotificationLinkValidator', () => {
  const httpBase = 'http://localhost:3000';
  const httpsBase = 'https://backstage.example';
  const allowedHosts = ['example.com', 'localhost'];

  const expectHttpValid = (
    frontendBaseUrl: string,
    link: string | undefined,
  ) => {
    expect(() =>
      new NotificationLinkValidator(
        frontendBaseUrl,
        undefined,
      ).validateHttpProtocol(link),
    ).not.toThrow();
  };

  const expectHttpInvalid = (frontendBaseUrl: string, link: string) => {
    expect(() =>
      new NotificationLinkValidator(
        frontendBaseUrl,
        undefined,
      ).validateHttpProtocol(link),
    ).toThrow();
  };

  const expectAllowlistValid = (
    frontendBaseUrl: string,
    allowedLinkHosts: string[] | undefined,
    link: string | undefined,
  ) => {
    expect(() =>
      new NotificationLinkValidator(
        frontendBaseUrl,
        allowedLinkHosts,
      ).validateAllowedLinkHosts(link),
    ).not.toThrow();
  };

  const expectAllowlistInvalid = (
    frontendBaseUrl: string,
    allowedLinkHosts: string[] | undefined,
    link: string,
  ) => {
    expect(() =>
      new NotificationLinkValidator(
        frontendBaseUrl,
        allowedLinkHosts,
      ).validateAllowedLinkHosts(link),
    ).toThrow();
  };

  describe('validateHttpProtocol', () => {
    it('should no-op for undefined or empty links', () => {
      expectHttpValid(httpBase, undefined);
      expectHttpValid(httpBase, '');
    });

    it('should accept absolute, path-relative, and query-only http(s) links', () => {
      expectHttpValid(httpBase, 'https://evil.example');
      expectHttpValid(httpBase, 'catalog/default/component/x');
      expectHttpValid(httpBase, '?tab=ci');
      expectHttpValid(httpBase, '/search?q=a b');
    });

    it('should reject non-http(s) schemes', () => {
      expectHttpInvalid(
        httpBase,
        // eslint-disable-next-line no-script-url
        'javascript:alert(1)',
      );
      expectHttpInvalid(httpBase, 'ftp://example.com');
    });
  });

  describe('validateAllowedLinkHosts', () => {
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

    it('should no-op when allowedLinkHosts is unset', () => {
      expectAllowlistValid(httpBase, undefined, undefined);
      expectAllowlistValid(httpBase, undefined, '');
      expectAllowlistValid(httpBase, undefined, 'https://evil.example');
      expectAllowlistValid(
        httpBase,
        undefined,
        // eslint-disable-next-line no-script-url
        'javascript:alert(1)',
      );
    });

    it('should no-op for undefined or empty links when allowlist is set', () => {
      expectAllowlistValid(httpBase, allowedHosts, undefined);
      expectAllowlistValid(httpBase, allowedHosts, '');
    });

    it.each([httpBase, httpsBase])(
      'should accept allowlisted absolute and safe relative links for %s',
      frontendBaseUrl => {
        expectAllowlistValid(
          frontendBaseUrl,
          allowedHosts,
          'https://example.com/path',
        );
        expectAllowlistValid(
          frontendBaseUrl,
          allowedHosts,
          'https://Example.COM/path',
        );
        expectAllowlistValid(
          frontendBaseUrl,
          allowedHosts,
          'http://example.com:6666/path',
        );
        expectAllowlistValid(frontendBaseUrl, allowedHosts, '/catalog');
        expectAllowlistValid(
          frontendBaseUrl,
          allowedHosts,
          '/search?q=https://example.com',
        );
      },
    );

    it('should accept same-origin absolute links', () => {
      expectAllowlistValid(
        httpBase,
        allowedHosts,
        'http://localhost:3000/catalog',
      );
      expectAllowlistValid(
        httpsBase,
        allowedHosts,
        'https://backstage.example/catalog',
      );
    });

    it('should accept same-origin absolute links even when the app host is not on the allowlist', () => {
      expectAllowlistValid(
        httpBase,
        ['example.com'],
        'http://localhost:3000/catalog',
      );
      expectAllowlistValid(
        httpsBase,
        ['example.com'],
        'https://backstage.example/catalog',
      );
    });

    it('should accept punycode IDN hosts from the allowlist', () => {
      expectAllowlistValid(
        httpBase,
        ['xn--e1aybc.example'],
        'https://xn--e1aybc.example/path',
      );
      // URL parsing normalizes "тест" to xn--e1aybc.
      expectAllowlistValid(
        httpBase,
        ['xn--e1aybc.example'],
        'https://тест.example/path',
      );
      expectAllowlistInvalid(
        httpBase,
        ['xn--e1aybc.example'],
        'https://example.com/path',
      );
    });

    it('should reject hosts that are not on the allowlist', () => {
      expectAllowlistInvalid(
        httpBase,
        allowedHosts,
        'https://evil.example/path',
      );
      expectAllowlistInvalid(
        httpBase,
        allowedHosts,
        'https://evil.example.com/path',
      );
      expectAllowlistInvalid(
        httpBase,
        allowedHosts,
        'https://example.com./path',
      );
    });

    it('should reject absolute links with embedded credentials', () => {
      expectAllowlistInvalid(
        httpBase,
        allowedHosts,
        'https://attacker@example.com/path',
      );
      expectAllowlistInvalid(
        httpBase,
        allowedHosts,
        'https://user:pass@example.com/path',
      );
      expectAllowlistInvalid(
        httpBase,
        allowedHosts,
        'http://attacker@localhost:3000/catalog',
      );
      expectAllowlistInvalid(
        httpsBase,
        allowedHosts,
        'https://attacker@backstage.example/catalog',
      );
    });

    it.each([httpBase, httpsBase])(
      'should reject ambiguous and scheme-in-path bypass forms for %s',
      frontendBaseUrl => {
        for (const link of bypassLinks) {
          expectAllowlistInvalid(frontendBaseUrl, allowedHosts, link);
        }
      },
    );

    it('should reject external absolute links when the allowlist is empty', () => {
      expectAllowlistValid(httpBase, [], '/catalog');
      expectAllowlistValid(httpBase, [], 'http://localhost:3000/catalog');
      expectAllowlistInvalid(httpBase, [], 'http://localhost:9999/catalog');
      expectAllowlistInvalid(httpBase, [], 'https://example.com/path');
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
        const validator = new NotificationLinkValidator(
          frontendBaseUrl,
          allowedHosts,
        );
        for (const link of [...acceptedLinks, ...bypassLinks]) {
          try {
            validator.validateAllowedLinkHosts(link);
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
