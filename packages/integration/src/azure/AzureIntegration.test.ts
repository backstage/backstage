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

import { ConfigReader } from '@backstage/config';
import { AzureIntegration } from './AzureIntegration';

describe('AzureIntegration', () => {
  it('has a working factory', () => {
    const integrations = AzureIntegration.factory({
      config: new ConfigReader({
        integrations: {
          azure: [
            {
              host: 'h.com',
              credentials: [{ personalAccessToken: 'token' }],
            },
          ],
        },
      }),
    });
    expect(integrations.list().length).toBe(2); // including default
    expect(integrations.list()[0].config.host).toBe('h.com');
    expect(integrations.list()[1].config.host).toBe('dev.azure.com');
  });

  it('returns the basics', () => {
    const integration = new AzureIntegration({ host: 'h.com' } as any);
    expect(integration.type).toBe('azure');
    expect(integration.title).toBe('h.com');
  });

  describe('resolveUrl', () => {
    it('works for valid urls', () => {
      const integration = new AzureIntegration({
        host: 'dev.azure.com',
      } as any);

      expect(
        integration.resolveUrl({
          url: '../a.yaml',
          base: 'https://dev.azure.com/organization/project/_git/repository?path=%2Ffolder%2Fcatalog-info.yaml',
        }),
      ).toBe(
        'https://dev.azure.com/organization/project/_git/repository?path=%2Fa.yaml',
      );

      expect(
        integration.resolveUrl({
          url: '/a.yaml',
          base: 'https://internal.com/organization/project/_git/repository?path=%2Ffolder%2Fcatalog-info.yaml',
          lineNumber: 14,
        }),
      ).toBe(
        'https://internal.com/organization/project/_git/repository?path=%2Fa.yaml&line=14&lineEnd=15&lineStartColumn=1&lineEndColumn=1',
      );

      expect(
        integration.resolveUrl({
          url: './a.yaml',
          base: 'https://dev.azure.com/organization/_git/project',
        }),
      ).toBe('https://dev.azure.com/organization/_git/project?path=%2Fa.yaml');

      expect(
        integration.resolveUrl({
          url: 'https://dev.azure.com/organization/_git/project?path=%2Fa.yaml',
          base: 'https://dev.azure.com/organization/_git/project',
        }),
      ).toBe('https://dev.azure.com/organization/_git/project?path=%2Fa.yaml');

      expect(
        integration.resolveUrl({
          url: 'https://dev.azure.com/other-organization/_git/other-project?path=%2Fa.yaml',
          base: 'https://dev.azure.com/organization/_git/project',
        }),
      ).toBe(
        'https://dev.azure.com/other-organization/_git/other-project?path=%2Fa.yaml',
      );

      expect(
        integration.resolveUrl({
          url: './a.yaml',
          base: 'http://not-azure.com/organization/_git/project',
        }),
      ).toBe('http://not-azure.com/organization/_git/project?path=%2Fa.yaml');

      expect(
        integration.resolveUrl({
          url: 'https://absolute.com/path',
          base: 'https://dev.azure.com/organization/project/_git/repository?path=%2Fcatalog-info.yaml',
        }),
      ).toBe('https://absolute.com/path');
    });

    it.each([
      // Spaces and other special characters in the base path
      ['./a.yaml', '/my docs/catalog-info.yaml', '/my docs/a.yaml'],
      ['../a.yaml', '/café/50%25 #1?/catalog-info.yaml', '/café/a.yaml'],
      ['./a.yaml', '/50%25 #1?/catalog-info.yaml', '/50%25 #1?/a.yaml'],
      ['/a.yaml', '/my docs/catalog-info.yaml', '/a.yaml'],
      // Special characters in the URL to resolve, encoded or not
      ['./my file.yaml', '/docs/catalog-info.yaml', '/docs/my file.yaml'],
      ['./my%20file.yaml', '/docs/catalog-info.yaml', '/docs/my file.yaml'],
      ['/a%23b/%C3%A9.yaml', '/catalog-info.yaml', '/a#b/é.yaml'],
      ['./100%.yaml', '/docs/catalog-info.yaml', '/docs/100%.yaml'],
      // Escapes that aren't valid UTF-8 are kept
      ['./50%ca.yaml', '/my docs/catalog-info.yaml', '/my docs/50%ca.yaml'],
      [
        './50%ca report.yaml',
        '/my docs/catalog-info.yaml',
        '/my docs/50%ca report.yaml',
      ],
      ['./%C3%A9%ca%20b.yaml', '/catalog-info.yaml', '/é%ca b.yaml'],
    ])(
      'resolves %s against the path %s without double encoding',
      (url, basePath, expectedPath) => {
        const integration = new AzureIntegration({
          host: 'dev.azure.com',
        } as any);
        const repoUrl =
          'https://dev.azure.com/organization/project/_git/repository';

        const resolved = new URL(
          integration.resolveUrl({
            url,
            base: `${repoUrl}?path=${encodeURIComponent(
              basePath,
            )}&version=GBmain`,
          }),
        );

        expect(resolved.origin + resolved.pathname).toBe(repoUrl);
        expect(resolved.searchParams.get('path')).toBe(expectedPath);
        expect(resolved.searchParams.get('version')).toBe('GBmain');
      },
    );

    it('falls back to regular URL resolution if not in a repo', () => {
      const integration = new AzureIntegration({
        host: 'dev.azure.com',
      } as any);

      expect(
        integration.resolveUrl({
          url: './test',
          base: 'https://dev.azure.com/organization/project/_git',
        }),
      ).toBe('https://dev.azure.com/organization/project/test');
    });
  });

  it('resolves edit URLs for repository files', () => {
    const integration = new AzureIntegration({ host: 'h.com' } as any);

    expect(
      integration.resolveEditUrl(
        'https://dev.azure.com/organization/project/_git/repository?path=%2Fcatalog-info.yaml',
      ),
    ).toBe(
      'https://dev.azure.com/organization/project/_git/repository?path=%2Fcatalog-info.yaml&_a=edit',
    );

    expect(
      integration.resolveEditUrl(
        'https://dev.azure.com/organization/project/_git/repository?path=%2Fcatalog-info.yaml&version=GBmain&_a=contents',
      ),
    ).toBe(
      'https://dev.azure.com/organization/project/_git/repository?path=%2Fcatalog-info.yaml&version=GBmain&_a=edit',
    );
  });

  it('keeps non-file and non-repository edit URLs unchanged', () => {
    const integration = new AzureIntegration({ host: 'h.com' } as any);

    expect(
      integration.resolveEditUrl(
        'https://dev.azure.com/organization/project/_git/repository',
      ),
    ).toBe('https://dev.azure.com/organization/project/_git/repository');

    expect(
      integration.resolveEditUrl(
        'https://dev.azure.com/organization/project/_git/repository?path=%2F&version=GBmain&_a=contents',
      ),
    ).toBe(
      'https://dev.azure.com/organization/project/_git/repository?path=%2F&version=GBmain&_a=contents',
    );

    expect(
      integration.resolveEditUrl('https://dev.azure.com/organization/project'),
    ).toBe('https://dev.azure.com/organization/project');
  });
});
