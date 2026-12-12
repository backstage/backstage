/*
 * Copyright 2020 The Backstage Authors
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

import { BitbucketServerIntegration } from './bitbucketServer';
import {
  basicIntegrations,
  defaultScmResolveUrl,
  isValidHost,
} from './helpers';

describe('basicIntegrations', () => {
  describe('byUrl', () => {
    it('handles hosts without a port', () => {
      const integration = new BitbucketServerIntegration({
        host: 'host.com',
        apiBaseUrl: 'a',
      });
      const integrations = basicIntegrations<BitbucketServerIntegration>(
        [integration],
        i => i.config.host,
      );
      expect(integrations.byUrl('https://host.com/a')).toBe(integration);
      expect(integrations.byUrl('https://host.com:8080/a')).toBeUndefined();
    });
    it('handles hosts with a port', () => {
      const integration = new BitbucketServerIntegration({
        host: 'host.com:8080',
        apiBaseUrl: 'a',
      });
      const integrations = basicIntegrations<BitbucketServerIntegration>(
        [integration],
        i => i.config.host,
      );
      expect(integrations.byUrl('https://host.com:8080/a')).toBe(integration);
      expect(integrations.byUrl('https://host.com/a')).toBeUndefined();
    });
  });
});

describe('isValidHost', () => {
  it.each([
    ['example.com', true],
    ['foo', true],
    ['foo:1', true],
    ['foo:10000', true],
    ['foo.bar', true],
    ['foo.bar.baz', true],
    ['1.2.3.4', true],
    ['[::]', true],
    ['[::1]', true],
    ['[1:2:3:4:5:6:7:8]', true],
    ['1.2.3.4.5.6.7.8', false],
    ['https://example.com', false],
    ['foo:100000', false],
    ['FOO', false],
    ['Foo', false],
    ['foo/bar', false],
    ['//foo', false],
    ['foo:bar', false],
    ['foo?', false],
    ['foo?bar', false],
    ['foo#', false],
    ['foo#bar', false],
    ['::', false],
    ['::1', false],
    ['1:2:3:4:5:6:7:8', false],
    ['???????', false],
    ['€&()=)&(', false],
    ['höst', false],
    ['πœπœﬁπœ', false],
  ])('Should check whether %s is a valid host', (str, expected) => {
    expect(isValidHost(str)).toBe(expected);
  });
});

describe('defaultScmResolveUrl', () => {
  it('works for relative paths and retains query params', () => {
    expect(
      defaultScmResolveUrl({
        url: './b.yaml',
        base: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/',
      }),
    ).toBe(
      'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/b.yaml',
    );

    expect(
      defaultScmResolveUrl({
        url: './b.yaml',
        base: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/subfolder',
      }),
    ).toBe(
      'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/b.yaml',
    );

    expect(
      defaultScmResolveUrl({
        url: './b.yaml',
        base: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/a.yaml',
      }),
    ).toBe(
      'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/b.yaml',
    );

    expect(
      defaultScmResolveUrl({
        url: './b.yaml',
        base: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/a.yaml?at=master',
      }),
    ).toBe(
      'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/b.yaml?at=master',
    );

    expect(
      defaultScmResolveUrl({
        url: 'b.yaml',
        base: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/',
      }),
    ).toBe(
      'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/b.yaml',
    );

    expect(
      defaultScmResolveUrl({
        url: 'b.yaml',
        base: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/subfolder',
      }),
    ).toBe(
      'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/b.yaml',
    );

    expect(
      defaultScmResolveUrl({
        url: 'b.yaml',
        base: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/a.yaml',
      }),
    ).toBe(
      'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/b.yaml',
    );
  });

  it('works for the root path', () => {
    expect(
      defaultScmResolveUrl({
        url: '/',
        base: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder',
      }),
    ).toBe(
      'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/',
    );

    expect(
      defaultScmResolveUrl({
        url: '/',
        base: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/',
      }),
    ).toBe(
      'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/',
    );

    expect(
      defaultScmResolveUrl({
        url: '/',
        base: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/a.yaml',
      }),
    ).toBe(
      'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/',
    );

    expect(
      defaultScmResolveUrl({
        url: '/',
        base: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/a.yaml?at=master',
      }),
    ).toBe(
      'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/?at=master',
    );
  });

  it('works for object storage bases with delimiters in object names', () => {
    // The owner and name components hold object names for these providers,
    // and they never reach request URLs through link resolution
    expect(
      defaultScmResolveUrl({
        url: '/other.yaml',
        base: 'https://bucket.s3.us-east-1.amazonaws.com/a%23b/catalog-info.yaml',
      }),
    ).toBe(
      'https://bucket.s3.us-east-1.amazonaws.com/a%23b/catalog-info.yaml/other.yaml',
    );

    expect(
      defaultScmResolveUrl({
        url: '/d.yaml',
        base: 'https://storage.cloud.google.com/bucket/c%23.yaml',
      }),
    ).toBe('https://storage.cloud.google.com/bucket/c%23.yaml/d.yaml');
  });

  it('works for files in the repo root', () => {
    expect(
      defaultScmResolveUrl({
        url: '/b.yaml',
        base: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder',
      }),
    ).toBe(
      'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/b.yaml',
    );

    expect(
      defaultScmResolveUrl({
        url: '/b.yaml',
        base: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/',
      }),
    ).toBe(
      'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/b.yaml',
    );

    expect(
      defaultScmResolveUrl({
        url: '/b.yaml',
        base: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/a.yaml',
      }),
    ).toBe(
      'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/b.yaml',
    );

    expect(
      defaultScmResolveUrl({
        url: '/b.yaml',
        base: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/a.yaml?at=master',
      }),
    ).toBe(
      'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/b.yaml?at=master',
    );
  });

  it('works for root-relative paths when base contains percent-encoded characters', () => {
    expect(
      defaultScmResolveUrl({
        url: '/catalog-info.yaml',
        base: 'https://gitlab.com/owner/repo/-/blob/main/docs/my%20file.md',
      }),
    ).toBe('https://gitlab.com/owner/repo/-/blob/main/catalog-info.yaml');

    expect(
      defaultScmResolveUrl({
        url: '/catalog-info.yaml',
        base: 'https://github.com/owner/repo/blob/main/docs/a%20b%20c%20d.md',
      }),
    ).toBe('https://github.com/owner/repo/blob/main/catalog-info.yaml');

    expect(
      defaultScmResolveUrl({
        url: '/catalog-info.yaml',
        base: 'https://gitlab.com/my%20group/repo/-/blob/main/docs/my%23file.md',
      }),
    ).toBe('https://gitlab.com/my%20group/repo/-/blob/main/catalog-info.yaml');

    expect(
      defaultScmResolveUrl({
        url: '/catalog-info.yaml',
        base: 'https://github.com/owner/repo/blob/main/caf%C3%A9/README.md',
      }),
    ).toBe('https://github.com/owner/repo/blob/main/catalog-info.yaml');

    expect(
      defaultScmResolveUrl({
        url: '/catalog-info.yaml',
        base: 'https://gitlab.com/owner/repo/-/blob/main/my%20folder/',
      }),
    ).toBe('https://gitlab.com/owner/repo/-/blob/main/catalog-info.yaml');

    expect(
      defaultScmResolveUrl({
        url: '/catalog-info.yaml',
        base: 'https://gitlab.com/my%20group/repo/-/blob/main',
      }),
    ).toBe('https://gitlab.com/my%20group/repo/-/blob/main/catalog-info.yaml');

    expect(
      defaultScmResolveUrl({
        url: '/catalog-info.yaml',
        base: 'https://github.com/owner/my%20repo/',
      }),
    ).toBe('https://github.com/owner/my%20repo/catalog-info.yaml');
  });

  it('works for absolute paths and retains query params', () => {
    expect(
      defaultScmResolveUrl({
        url: '/other/b.yaml',
        base: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/a.yaml',
      }),
    ).toBe(
      'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/other/b.yaml',
    );

    expect(
      defaultScmResolveUrl({
        url: '/other/b.yaml',
        base: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder',
      }),
    ).toBe(
      'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/other/b.yaml',
    );

    expect(
      defaultScmResolveUrl({
        url: '/other/b.yaml',
        base: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/',
      }),
    ).toBe(
      'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/other/b.yaml',
    );

    expect(
      defaultScmResolveUrl({
        url: '/other/b.yaml',
        base: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/a.yaml?at=master',
      }),
    ).toBe(
      'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/other/b.yaml?at=master',
    );
  });

  it('works in various situations with line numbers', () => {
    expect(
      defaultScmResolveUrl({
        url: './b.yaml',
        base: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/a.yaml?at=master',
        lineNumber: 11,
      }),
    ).toBe(
      'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/b.yaml?at=master#L11',
    );

    expect(
      defaultScmResolveUrl({
        url: 'b.yaml',
        base: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/a.yaml',
        lineNumber: 12,
      }),
    ).toBe(
      'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/b.yaml#L12',
    );

    expect(
      defaultScmResolveUrl({
        url: '/other/b.yaml',
        base: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/a.yaml',
        lineNumber: 13,
      }),
    ).toBe(
      'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/other/b.yaml#L13',
    );

    expect(
      defaultScmResolveUrl({
        url: '/other/b.yaml',
        base: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/a.yaml?at=master',
        lineNumber: 14,
      }),
    ).toBe(
      'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/other/b.yaml?at=master#L14',
    );
  });

  it('works for full urls and throws away query params', () => {
    expect(
      defaultScmResolveUrl({
        url: 'https://b.com/b.yaml',
        base: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/folder/a.yaml?at=master',
      }),
    ).toBe('https://b.com/b.yaml');
  });
});
