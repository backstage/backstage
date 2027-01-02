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
import {
  AzureIntegration,
  DefaultAzureDevOpsCredentialsProvider,
  readAzureIntegrationConfig,
  ScmIntegrations,
  AzureDevOpsCredentialLike,
  AzureIntegrationConfig,
} from '@backstage/integration';
import {
  createMockDirectory,
  mockServices,
  registerMswTestHooks,
} from '@backstage/backend-test-utils';
import fs from 'fs-extra';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import path from 'node:path';
import { NotModifiedError } from '@backstage/errors';
import { AzureUrlReader } from './AzureUrlReader';
import { DefaultReadTreeResponseFactory } from './tree';

type AzureIntegrationConfigLike = Partial<
  Omit<AzureIntegrationConfig, 'credential' | 'credentials'>
> & {
  credentials?: Partial<AzureDevOpsCredentialLike>[];
};

const logger = mockServices.logger.mock();

const mockDir = createMockDirectory({ mockOsTmpDir: true });

const treeResponseFactory = DefaultReadTreeResponseFactory.create({
  config: new ConfigReader({}),
});

const urlReaderFactory = (azureIntegration: AzureIntegrationConfigLike) => {
  const credentialsProvider =
    DefaultAzureDevOpsCredentialsProvider.fromIntegrations(
      ScmIntegrations.fromConfig(
        new ConfigReader({
          integrations: {
            azure: [azureIntegration],
          },
        }),
      ),
    );
  return new AzureUrlReader(
    new AzureIntegration(
      readAzureIntegrationConfig(new ConfigReader(azureIntegration)),
    ),
    {
      treeResponseFactory,
      credentialsProvider,
    },
  );
};

describe('AzureUrlReader', () => {
  beforeEach(mockDir.clear);

  const worker = setupServer();
  registerMswTestHooks(worker);

  describe('read', () => {
    beforeEach(() => {
      worker.use(
        http.get('*', ({ request }) =>
          HttpResponse.json(
            {
              url: request.url.toString(),
              headers: Object.fromEntries(request.headers.entries()),
            },
            { status: 200 },
          ),
        ),
      );
    });

    const createConfig = (token?: string) => {
      let credentials: AzureDevOpsCredentialLike[] | undefined = undefined;
      if (token !== undefined) {
        credentials = [
          {
            personalAccessToken: token,
          },
        ];
      }
      return new ConfigReader(
        {
          integrations: {
            azure: [
              {
                host: 'dev.azure.com',
                credentials: credentials,
              },
            ],
          },
        },
        'test-config',
      );
    };

    it.each([
      {
        url: 'https://dev.azure.com/org-name/project-name/_git/repo-name?path=my-template.yaml&version=GBmaster',
        config: createConfig('my-pat'),
        response: expect.objectContaining({
          url: 'https://dev.azure.com/org-name/project-name/_apis/git/repositories/repo-name/items?api-version=6.0&path=my-template.yaml&versionDescriptor.version=master&versionDescriptor.versionType=branch',
        }),
      },
      {
        url: 'https://dev.azure.com/org-name/project-name/_git/repo-name?path=my-template.yaml',
        config: createConfig('my-pat'),
        response: expect.objectContaining({
          url: 'https://dev.azure.com/org-name/project-name/_apis/git/repositories/repo-name/items?api-version=6.0&path=my-template.yaml',
        }),
      },
      {
        url: 'https://dev.azure.com/a/b/_git/repo-name?path=my-template.yaml',
        config: createConfig('0123456789'),
        response: expect.objectContaining({
          headers: expect.objectContaining({
            authorization: 'Basic OjAxMjM0NTY3ODk=',
          }),
        }),
      },
    ])('should handle happy path %#', async ({ url, config, response }) => {
      const [{ reader }] = AzureUrlReader.factory({
        config,
        logger,
        treeResponseFactory,
      });

      const { buffer } = await reader.readUrl(url);
      const fromStream = await buffer();
      const res = await JSON.parse(fromStream.toString());
      expect(res).toEqual(response);
    });

    it.each([
      {
        url: 'https://api.com/a/b/blob/master/path/to/c.yaml',
        config: createConfig('my-pat'),
        error: 'Azure URL must point to a git repository',
      },
      {
        url: 'com/a/b/blob/master/path/to/c.yaml',
        config: createConfig('my-pat'),
        error: 'Invalid URL',
      },
      {
        url: '',
        config: createConfig(''),
        error:
          "Invalid type in config for key 'integrations.azure[0].credentials[0].personalAccessToken' in 'test-config', got empty-string, wanted string",
      },
    ])('should handle error path %#', async ({ url, config, error }) => {
      await expect(async () => {
        const [{ reader }] = AzureUrlReader.factory({
          config,
          logger,
          treeResponseFactory,
        });
        await reader.readUrl(url);
      }).rejects.toThrow(error);
    });
  });

  describe('factory', () => {
    const originalNodeEnv = process.env.NODE_ENV;

    afterEach(() => {
      (process.env as { NODE_ENV?: string }).NODE_ENV = originalNodeEnv;
      jest.clearAllMocks();
    });

    const createFactory = (host: string, credential: object) =>
      AzureUrlReader.factory({
        config: new ConfigReader({
          integrations: { azure: [{ host, credentials: [credential] }] },
        }),
        logger,
        treeResponseFactory,
      });

    it('warns about personal access tokens only for Azure DevOps Services outside of development', () => {
      jest.clearAllMocks();
      (process.env as { NODE_ENV?: string }).NODE_ENV = 'production';

      createFactory('dev.azure.com', { personalAccessToken: 'my-pat' });
      expect(logger.warn).toHaveBeenCalledTimes(1);
      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining(
          'Personal access token credentials for Azure DevOps Services (dev.azure.com) are deprecated',
        ),
      );

      createFactory('my-org.visualstudio.com', {
        personalAccessToken: 'my-pat',
      });
      expect(logger.warn).toHaveBeenCalledTimes(2);
      expect(logger.warn).toHaveBeenLastCalledWith(
        expect.stringContaining(
          'after moving this integration and its repository URLs to dev.azure.com',
        ),
      );
      expect(logger.warn).not.toHaveBeenNthCalledWith(
        1,
        expect.stringContaining('after moving'),
      );

      // Azure DevOps Server
      createFactory('azure.mycompany.com', { personalAccessToken: 'my-pat' });
      // Entra ID credentials
      createFactory('dev.azure.com', { clientId: 'system-assigned' });
      expect(logger.warn).toHaveBeenCalledTimes(2);

      (process.env as { NODE_ENV?: string }).NODE_ENV = 'development';
      createFactory('dev.azure.com', { personalAccessToken: 'my-pat' });
      expect(logger.warn).toHaveBeenCalledTimes(2);
    });
  });

  describe('rejected credentials', () => {
    it('reports rejected credentials when Azure DevOps responds with 203', async () => {
      worker.use(
        http.get(
          '*',
          () =>
            new HttpResponse('<html>Sign in</html>', {
              status: 203,
              headers: { 'Content-Type': 'text/html' },
            }),
        ),
      );
      const reader = urlReaderFactory({
        host: 'dev.azure.com',
        credentials: [{ personalAccessToken: 'expired-pat' }],
      });

      await expect(
        reader.readUrl(
          'https://dev.azure.com/org/project/_git/repo?path=catalog-info.yaml',
        ),
      ).rejects.toThrow(
        /Azure DevOps rejected the provided credentials.*not expired and is not a global token/,
      );
      await expect(
        reader.readTree('https://dev.azure.com/org/project/_git/repo'),
      ).rejects.toThrow(/Azure DevOps rejected the provided credentials/);

      // Azure DevOps Server still supports global PATs, so no global-token hint
      const serverReader = urlReaderFactory({
        host: 'azure.mycompany.com',
        credentials: [{ personalAccessToken: 'expired-pat' }],
      });
      const serverError = serverReader.readUrl(
        'https://azure.mycompany.com/org/project/_git/repo?path=catalog-info.yaml',
      );
      await expect(serverError).rejects.toThrow(
        /Azure DevOps rejected the provided credentials.*check that it has not expired\./,
      );
      await expect(serverError).rejects.not.toThrow(/global token/);

      // The archive download also rejects the credentials, after commits succeed
      worker.use(
        http.get(
          'https://dev.azure.com/org/project/_apis/git/repositories/repo/commits',
          () => HttpResponse.json({ value: [{ commitId: '123abc' }] }),
        ),
        http.get(
          'https://dev.azure.com/org/project/_apis/git/repositories/repo/items',
          () =>
            new HttpResponse('<html>Sign in</html>', {
              status: 203,
              headers: { 'Content-Type': 'text/html' },
            }),
        ),
      );
      await expect(
        reader.readTree('https://dev.azure.com/org/project/_git/repo'),
      ).rejects.toThrow(
        /Failed to read tree from .*, Azure DevOps rejected the provided credentials/,
      );
    });
  });

  describe('readTree', () => {
    const repoBuffer = fs.readFileSync(
      path.resolve(__dirname, '__fixtures__/mock-main.zip'),
    );

    const processor = urlReaderFactory({
      host: 'dev.azure.com',
      credentials: [
        {
          personalAccessToken: 'my-pat',
        },
      ],
    });

    beforeEach(() => {
      worker.use(
        http.get(
          'https://dev.azure.com/organization/project/_apis/git/repositories/repository/items',
          () =>
            new HttpResponse(new Uint8Array(repoBuffer), {
              status: 200,
              headers: { 'Content-Type': 'application/zip' },
            }),
        ),
        http.get(
          // https://docs.microsoft.com/en-us/rest/api/azure/devops/git/commits/get%20commits?view=azure-devops-rest-6.0#on-a-branch
          'https://dev.azure.com/organization/project/_apis/git/repositories/repository/commits',
          () =>
            HttpResponse.json(
              {
                count: 2,
                value: [
                  {
                    commitId: '123abc2',
                    comment: 'second commit',
                  },
                  {
                    commitId: '123abc1',
                    comment: 'first commit',
                  },
                ],
              },
              { status: 200 },
            ),
        ),
      );
    });

    it('uses the tag for both the tree etag and archive when a branch shares its name', async () => {
      const requests: URL[] = [];
      worker.use(
        http.get(
          'https://dev.azure.com/organization/project/_apis/git/repositories/repository/commits',
          ({ request }) => {
            const url = new URL(request.url);
            requests.push(url);
            return HttpResponse.json({
              value: [
                {
                  commitId:
                    url.searchParams.get(
                      'searchCriteria.itemVersion.versionType',
                    ) === 'tag'
                      ? 'tag-commit'
                      : 'branch-commit',
                },
              ],
            });
          },
        ),
        http.get(
          'https://dev.azure.com/organization/project/_apis/git/repositories/repository/items',
          ({ request }) => {
            requests.push(new URL(request.url));
            return new HttpResponse(new Uint8Array(repoBuffer), {
              status: 200,
              headers: { 'Content-Type': 'application/zip' },
            });
          },
        ),
      );

      const response = await processor.readTree(
        'https://dev.azure.com/organization/project/_git/repository?version=GTrelease',
        { etag: 'branch-commit' },
      );

      expect(response.etag).toBe('tag-commit');
      expect(requests).toHaveLength(2);
      expect(
        requests[0].searchParams.get('searchCriteria.itemVersion.version'),
      ).toBe('release');
      expect(
        requests[0].searchParams.get('searchCriteria.itemVersion.versionType'),
      ).toBe('tag');
      expect(requests[1].searchParams.get('versionDescriptor.version')).toBe(
        'release',
      );
      expect(
        requests[1].searchParams.get('versionDescriptor.versionType'),
      ).toBe('tag');
    });

    it('returns the wanted files from an archive', async () => {
      const response = await processor.readTree(
        'https://dev.azure.com/organization/project/_git/repository',
      );

      expect(response.etag).toBe('123abc2');

      const files = await response.files();

      expect(files.length).toBe(2);
      const mkDocsFile = await files[0].content();
      const indexMarkdownFile = await files[1].content();

      expect(mkDocsFile.toString()).toBe('site_name: Test\n');
      expect(indexMarkdownFile.toString()).toBe('# Test\n');
    });

    it('creates a directory with the wanted files', async () => {
      const response = await processor.readTree(
        'https://dev.azure.com/organization/project/_git/repository',
      );

      const dir = await response.dir({ targetDir: mockDir.path });

      await expect(
        fs.readFile(path.join(dir, 'mkdocs.yml'), 'utf8'),
      ).resolves.toBe('site_name: Test\n');
      await expect(
        fs.readFile(path.join(dir, 'docs', 'index.md'), 'utf8'),
      ).resolves.toBe('# Test\n');
    });

    it('throws a NotModifiedError when given a etag in options', async () => {
      const fnAzure = async () => {
        await processor.readTree(
          'https://dev.azure.com/organization/project/_git/repository',
          { etag: '123abc2' },
        );
      };

      await expect(fnAzure).rejects.toThrow(NotModifiedError);
    });

    it('should not throw a NotModifiedError when given an outdated etag in options', async () => {
      const response = await processor.readTree(
        'https://dev.azure.com/organization/project/_git/repository',
        { etag: 'outdated123abc' },
      );

      expect(response.etag).toBe('123abc2');
      const files = await response.files();

      expect(files.length).toBe(2);
      const mkDocsFile = await files[0].content();
      const indexMarkdownFile = await files[1].content();

      expect(mkDocsFile.toString()).toBe('site_name: Test\n');
      expect(indexMarkdownFile.toString()).toBe('# Test\n');
    });

    it('passes the abort signal to the commits fetch', async () => {
      const controller = new AbortController();
      const fetchSpy = jest.spyOn(global, 'fetch');

      try {
        await processor.readTree(
          'https://dev.azure.com/organization/project/_git/repository',
          { signal: controller.signal },
        );

        const commitsCall = fetchSpy.mock.calls.find(([url]) =>
          String(url).includes('/commits'),
        );
        expect(commitsCall?.[1]).toEqual(
          expect.objectContaining({ signal: controller.signal }),
        );
      } finally {
        fetchSpy.mockRestore();
      }
    });
  });

  describe('search', () => {
    const repoBuffer = fs.readFileSync(
      path.resolve(__dirname, '__fixtures__/mock-main.zip'),
    );

    const processor = urlReaderFactory({
      host: 'dev.azure.com',
      credentials: [
        {
          personalAccessToken: 'my-pat',
        },
      ],
    });

    beforeEach(() => {
      worker.use(
        http.get(
          'https://dev.azure.com/org-name/project-name/_apis/git/repositories/repo-name/items',
          () =>
            new HttpResponse(new Uint8Array(repoBuffer), {
              status: 200,
              headers: { 'Content-Type': 'application/zip' },
            }),
        ),
        http.get(
          // https://docs.microsoft.com/en-us/rest/api/azure/devops/git/commits/get%20commits?view=azure-devops-rest-6.0#on-a-branch
          'https://dev.azure.com/org-name/project-name/_apis/git/repositories/repo-name/commits',
          () =>
            HttpResponse.json(
              {
                count: 2,
                value: [
                  {
                    commitId: '123abc2',
                    comment: 'second commit',
                  },
                  {
                    commitId: '123abc1',
                    comment: 'first commit',
                  },
                ],
              },
              { status: 200 },
            ),
        ),
      );
    });

    it('works for exact urls', async () => {
      const result = await processor.search(
        'https://dev.azure.com/org-name/project-name/_git/repo-name?path=my-template.yaml&version=GBmaster',
      );
      expect(result.etag).toBe('');
      expect(result.files.length).toBe(1);
      expect(result.files[0].url).toBe(
        'https://dev.azure.com/org-name/project-name/_git/repo-name?path=my-template.yaml&version=GBmaster',
      );
    });

    it('works for the naive case', async () => {
      const result = await processor.search(
        'https://dev.azure.com/org-name/project-name/_git/repo-name?path=%2F**%2Findex.*&version=GBmaster',
      );
      expect(result.etag).toBe('123abc2');
      expect(result.files.length).toBe(1);
      expect(result.files[0].url).toBe(
        'https://dev.azure.com/org-name/project-name/_git/repo-name?path=%2Fdocs%2Findex.md&version=GBmaster',
      );
      await expect(result.files[0].content()).resolves.toEqual(
        Buffer.from('# Test\n'),
      );
    });

    it('returns correct urls for paths with special characters', async () => {
      const readTree = jest.spyOn(processor, 'readTree').mockResolvedValueOnce({
        etag: '123abc2',
        files: async () =>
          ['my docs/index.md', 'a%2Db/50% #1?/index.md'].map(filePath => ({
            path: filePath,
            content: async () => Buffer.from('# Test\n'),
          })),
        archive: jest.fn(),
        dir: jest.fn(),
      });

      const result = await processor.search(
        'https://dev.azure.com/org-name/project-name/_git/repo-name?path=%2F**%2Findex.*&version=GBmaster',
      );
      expect(
        result.files.map(file => new URL(file.url).searchParams.get('path')),
      ).toEqual(['/my docs/index.md', '/a%2Db/50% #1?/index.md']);

      readTree.mockRestore();
    });

    it('throws NotModifiedError when same etag', async () => {
      await expect(
        processor.search(
          'https://dev.azure.com/org-name/project-name/_git/repo-name?path=**/index.*&version=GBmaster',
          { etag: '123abc2' },
        ),
      ).rejects.toThrow(NotModifiedError);
    });
  });
});
