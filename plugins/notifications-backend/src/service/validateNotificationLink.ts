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

export function validateNotificationLink(options: {
  link: string;
  frontendBaseUrl: string;
  allowedLinkHosts: string[] | undefined;
}): void {
  const { link, frontendBaseUrl, allowedLinkHosts } = options;
  const appOrigin = new URL(frontendBaseUrl).origin;

  // Default (allowlist unset): keep master-compatible resolution so existing
  // callers can use path-relative links, query-only links, etc.
  if (allowedLinkHosts === undefined) {
    const url = new URL(
      stripLeadingSlash(link),
      ensureTrailingSlash(frontendBaseUrl),
    );
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      throw new Error('Only HTTP/HTTPS links are allowed');
    }
    return;
  }

  if (hasControlOrWhitespace(link) || link.includes('\\')) {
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

  const url = isAbsoluteHttp
    ? new URL(link)
    : new URL(link, ensureTrailingSlash(frontendBaseUrl));

  assertAllowedHttpUrl(url, appOrigin, allowedLinkHosts);

  // Email/Slack processors resolve through resolveNotificationLink. Keep the
  // allowlist check aligned with that resolution so the two cannot drift.
  const resolved = resolveNotificationLink(link, frontendBaseUrl);
  if (!resolved) {
    throw new Error('Link could not be resolved');
  }

  assertAllowedHttpUrl(resolveUrl(resolved), appOrigin, allowedLinkHosts);
}

function hasControlOrWhitespace(link: string): boolean {
  return Array.from(link).some(char => {
    const code = char.charCodeAt(0);
    return code <= 0x1f || code === 0x7f || /\s/.test(char);
  });
}

function ensureTrailingSlash(s: string): string {
  return s.replace(/\/?$/, '/');
}

function stripLeadingSlash(s: string): string {
  return s.replace(/^\//, '');
}

function assertAllowedHttpUrl(
  url: URL,
  appOrigin: string,
  allowedLinkHosts: string[],
): void {
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error('Only HTTP/HTTPS links are allowed');
  }

  if (url.origin === appOrigin) {
    return;
  }

  if (!allowedLinkHosts.includes(url.hostname.toLowerCase())) {
    throw new Error(`Link host '${url.hostname}' is not allowed`);
  }
}

function resolveUrl(resolved: string): URL {
  try {
    return new URL(resolved);
  } catch {
    throw new Error('Resolved link is not a valid URL');
  }
}
