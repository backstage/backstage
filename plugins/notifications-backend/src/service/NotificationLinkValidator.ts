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

import { InputError } from '@backstage/errors';
import { resolveNotificationLink } from '@backstage/plugin-notifications-node';

/**
 * Validates notification links against the frontend base URL and an optional
 * host allowlist.
 */
export class NotificationLinkValidator {
  private readonly frontendBaseUrl: string;
  private readonly allowedLinkHosts: string[] | undefined;

  constructor(frontendBaseUrl: string, allowedLinkHosts: string[] | undefined) {
    this.frontendBaseUrl = frontendBaseUrl;
    this.allowedLinkHosts = allowedLinkHosts;
  }

  validateHttpProtocol(link: string | undefined): void {
    try {
      if (link) {
        this.assertLinkResolvesToHttp(link);
      }
    } catch (error) {
      throw new InputError('Invalid link provided', error);
    }
  }

  validateAllowedLinkHosts(link: string | undefined): void {
    try {
      if (link && this.allowedLinkHosts !== undefined) {
        this.assertAllowedLinkHosts(link);
      }
    } catch (error) {
      throw new InputError('Invalid link provided', error);
    }
  }

  private assertLinkResolvesToHttp(link: string): void {
    const url = new URL(
      this.stripLeadingSlash(link),
      this.ensureTrailingSlash(this.frontendBaseUrl),
    );

    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      throw new Error('Only HTTP/HTTPS links are allowed');
    }
  }

  private assertAllowedLinkHosts(link: string): void {
    const appOrigin = new URL(this.frontendBaseUrl).origin;
    const allowedLinkHosts = this.allowedLinkHosts!;

    if (this.hasControlOrWhitespace(link) || link.includes('\\')) {
      throw new Error(
        'Link contains control characters, whitespace, or backslashes',
      );
    }

    const isAbsoluteHttp = /^https?:\/\//i.test(link);

    // Single-slash relative only. Reject protocol-relative and scheme-like first
    // path segments (`/http:…`, `/javascript:…`) that are re-resolved by
    // stripping leading slashes via resolveNotificationLink.
    const isSafeRelative =
      /^\/(?![/\\])/.test(link) &&
      !/^\/https?:\/\//i.test(link) &&
      !/^\/[^/?#]*:/.test(link);

    if (!isAbsoluteHttp && !isSafeRelative) {
      throw new Error(
        'Link must be an absolute http(s) URL or a single-slash relative path',
      );
    }

    // Email/Slack processors resolve through resolveNotificationLink. Keep the
    // allowlist check aligned with that resolution so the two cannot drift.
    const resolved = resolveNotificationLink(link, this.frontendBaseUrl);

    if (!resolved) {
      throw new Error('Link could not be resolved');
    }

    this.assertAllowedHttpUrl(
      this.resolveUrl(resolved),
      appOrigin,
      allowedLinkHosts,
    );
  }

  private hasControlOrWhitespace(link: string): boolean {
    return Array.from(link).some(char => {
      const code = char.charCodeAt(0);
      return code <= 0x1f || code === 0x7f || /\s/.test(char);
    });
  }

  private ensureTrailingSlash(s: string): string {
    return s.replace(/\/?$/, '/');
  }

  private stripLeadingSlash(s: string): string {
    return s.replace(/^\//, '');
  }

  private assertAllowedHttpUrl(
    url: URL,
    appOrigin: string,
    allowedLinkHosts: string[],
  ): void {
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      throw new Error('Only HTTP/HTTPS links are allowed');
    }

    if (url.username !== '' || url.password !== '') {
      throw new Error('Links with embedded credentials are not allowed');
    }

    if (url.origin === appOrigin) {
      return;
    }

    if (!allowedLinkHosts.includes(url.hostname.toLowerCase())) {
      throw new Error(`Link host '${url.hostname}' is not allowed`);
    }
  }

  private resolveUrl(resolved: string): URL {
    try {
      return new URL(resolved);
    } catch {
      throw new Error('Resolved link is not a valid URL');
    }
  }
}
