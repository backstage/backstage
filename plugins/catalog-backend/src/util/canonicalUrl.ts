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

/**
 * Canonical form used when matching URL targets against catalog and placeholder
 * rules. The URL is first resolved, collapsing dot segments — including
 * percent-encoded ones like %2e%2e — the same way URL readers resolve the
 * target when fetching it. The canonical string is then rebuilt from the parsed
 * URL parts, without any userinfo, so no component can splice a forged path
 * into the matched string. Within the path, remaining percent-encoded
 * characters are decoded once so matching sees the same human-readable form
 * that configured patterns are written in, and encoded dot and path-separator
 * characters are materialized so that any dot segment a reader or host could
 * resolve is visible to the matcher as real path structure.
 */
export function canonicalUrlTarget(url: string): string | undefined {
  try {
    const parsed = new URL(url);
    const canonicalPath = decodePathSegments(parsed.pathname)
      .replace(/%2e/gi, '.')
      .replace(/%2f/gi, '/')
      .replace(/%5c|\\/gi, '/');
    return `${parsed.protocol}//${parsed.host}${canonicalPath}${decodeOrKeep(
      parsed.search,
    )}${decodeOrKeep(parsed.hash)}`;
  } catch {
    return undefined;
  }
}

/**
 * Detects literal, raw uncollapsed, percent-encoded, or multi-encoded path
 * traversal segments (`.` or `..`) in a URL's raw path, parsed pathname, or
 * any Azure DevOps `path` or `scopePath` query parameter.
 */
export function hasPathTraversal(url: string): boolean {
  // Check raw uncollapsed path segments before new URL() collapses dot segments
  const schemeEnd = url.indexOf('://');
  if (schemeEnd !== -1) {
    const afterScheme = url.slice(schemeEnd + 3);
    const pathStart = afterScheme.search(/[/?#\\]/);
    if (
      pathStart !== -1 &&
      (afterScheme[pathStart] === '/' || afterScheme[pathStart] === '\\')
    ) {
      const rawPath = afterScheme.slice(pathStart).split(/[?#]/)[0];
      if (containsDotSegment(rawPath)) {
        return true;
      }
    }
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return containsDotSegment(url);
  }

  if (containsDotSegment(parsed.pathname)) {
    return true;
  }

  for (const paramName of ['path', 'scopePath']) {
    for (const queryPath of parsed.searchParams.getAll(paramName)) {
      if (containsDotSegment(queryPath)) {
        return true;
      }
    }
  }

  return false;
}

export function containsDotSegment(rawPath: string): boolean {
  let current = rawPath;
  for (let i = 0; i < 10; i++) {
    const segments = current.split(/\/|\\|%2f|%5c/i);
    const nextSegments = segments.map(segment => {
      const decoded = segment.replace(
        /(?:%[0-9a-fA-F]{2})+/g,
        decodeComponentOrKeep,
      );
      return decoded.replace(/%2e/gi, '.');
    });
    for (const seg of nextSegments) {
      const parts = seg.split(/[/\\]/);
      if (parts.some(part => part === '.' || part === '..')) {
        return true;
      }
    }
    const next = nextSegments.join('/');
    if (next === current) {
      break;
    }
    current = next;
  }
  return false;
}

export function decodeComponentOrKeep(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value.replace(/%[0-9a-fA-F]{2}/g, escape => {
      try {
        return decodeURIComponent(escape);
      } catch {
        return escape;
      }
    });
  }
}

function decodeOrKeep(value: string): string {
  try {
    return decodeURI(value);
  } catch {
    return value;
  }
}

export function decodePathSegments(pathname: string): string {
  return pathname
    .split(/\/|%2f|%5c/i)
    .map(decodeOrKeep)
    .join('/');
}
