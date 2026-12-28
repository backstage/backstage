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

import { canonicalUrlTarget, hasPathTraversal } from './canonicalUrl';

describe('canonicalUrlTarget', () => {
  it('strips userinfo and normalizes host casing', () => {
    expect(
      canonicalUrlTarget(
        'https://user:pass@GITHUB.COM/Backstage/Backstage/blob/main/catalog-info.yaml',
      ),
    ).toBe(
      'https://github.com/Backstage/Backstage/blob/main/catalog-info.yaml',
    );
  });

  it('collapses dot segments and normalizes encoded slashes and dots', () => {
    expect(
      canonicalUrlTarget(
        'https://github.com/org/repo/a/../b/./%2e%2e/c%2ffile%5cpath.yaml',
      ),
    ).toBe('https://github.com/org/repo/c/file/path.yaml');

    expect(
      canonicalUrlTarget('https://github.com/org/repo/a/b/../c/./file.yaml'),
    ).toBe('https://github.com/org/repo/a/c/file.yaml');
  });

  it('decodes valid percent-encoded segments while preserving invalid UTF-8 escapes', () => {
    expect(
      canonicalUrlTarget(
        'https://github.com/org/my%20repo/caf%E9/file%20name.yaml?ref=main%20branch#sec%201',
      ),
    ).toBe(
      'https://github.com/org/my repo/caf%E9/file name.yaml?ref=main branch#sec 1',
    );
  });

  it('returns undefined for invalid URLs', () => {
    expect(canonicalUrlTarget('not a url')).toBeUndefined();
    expect(canonicalUrlTarget('')).toBeUndefined();
    expect(canonicalUrlTarget('/relative/path.yaml')).toBeUndefined();
  });
});

describe('hasPathTraversal', () => {
  it.each([
    [
      'literal uncollapsed dot segments',
      'https://github.com/org/repo/a/../../secret.yaml',
    ],
    ['literal single-dot segment', 'https://github.com/org/repo/./secret.yaml'],
    ['trailing double-dot segment', 'https://github.com/org/repo/..'],
    [
      'percent-encoded dot segments',
      'https://github.com/org/%2e%2e/secret.yaml',
    ],
    [
      'multi-encoded dot and slash segments',
      'https://github.com/org/%252e%252e%252fsecret.yaml',
    ],
    [
      'triple-encoded dot segments',
      'https://github.com/org/%25252e%25252e%25252fsecret.yaml',
    ],
    ['backslash traversal', 'https://github.com/org/..%5csecret.yaml'],
    ['raw backslash traversal', 'https://github.com/org\\..\\secret.yaml'],
    [
      'multi-encoded traversal alongside invalid UTF-8 escape in separate segment',
      'https://github.com/x%E9/%252e%252e%252fsecret.yaml',
    ],
    [
      'multi-encoded traversal adjacent to invalid UTF-8 escape in same segment',
      'https://github.com/x%E9%252f%252e%252e%252fsecret.yaml',
    ],
    [
      'Azure path query parameter traversal',
      'https://dev.azure.com/org/proj/_git/repo?path=%2F..%2Fsecret.yaml&version=GBmain',
    ],
    [
      'Azure scopePath query parameter traversal',
      'https://dev.azure.com/org/proj/_git/repo?scopePath=%2F%2e%2e%2Fsecret.yaml&version=GBmain',
    ],
    [
      'repeated Azure path query parameter (HPP) traversal',
      'https://dev.azure.com/org/proj/_git/repo?path=%2Fok.yaml&path=%2F..%2Fsecret.yaml&version=GBmain',
    ],
    [
      'repeated Azure scopePath query parameter (HPP) traversal',
      'https://dev.azure.com/org/proj/_git/repo?scopePath=%2Fok&scopePath=%2F%252e%252e%2Fsecret.yaml&version=GBmain',
    ],
  ])('detects %s', (_label, url) => {
    expect(hasPathTraversal(url)).toBe(true);
  });

  it.each([
    [
      'encoded slash and invalid UTF-8 with double dots inside filename',
      'https://github.com/org/repo/blob/feature%2Fx/caf%E9/v1..2.yaml',
    ],
    [
      'dotfile segment',
      'https://github.com/org/repo/blob/main/.backstage/catalog-info.yaml',
    ],
    [
      'legitimate Azure path and scopePath query parameters',
      'https://dev.azure.com/org/proj/_git/repo?path=%2Fdocs%2Fv1..2.yaml&scopePath=%2Fdocs&version=GBmain',
    ],
  ])('allows %s', (_label, url) => {
    expect(hasPathTraversal(url)).toBe(false);
  });
});
