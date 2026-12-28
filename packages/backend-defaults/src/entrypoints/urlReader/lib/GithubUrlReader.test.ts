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
  GithubCredentialsProvider,
  GithubIntegration,
  readGithubIntegrationConfig,
} from '@backstage/integration';
import {
  createMockDirectory,
  mockServices,
  registerMswTestHooks,
} from '@backstage/backend-test-utils';
import fs from 'fs-extra';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { createServer, globalAgent } from 'node:http';
import { AddressInfo } from 'node:net';
import path from 'node:path';
import { NotFoundError, NotModifiedError } from '@backstage/errors';
import {
  GhBlobResponse,
  GhCombinedCommitStatusResponse,
  GhRepoResponse,
  GhTreeResponse,
  GithubUrlReader,
} from './GithubUrlReader';
import { DefaultReadTreeResponseFactory } from './tree';
import { UrlReaderServiceReadUrlResponse } from '@backstage/backend-plugin-api';

const mockDir = createMockDirectory({ mockOsTmpDir: true });

const treeResponseFactory = DefaultReadTreeResponseFactory.create({
  config: new ConfigReader({}),
});

const mockCredentialsProvider = {
  getCredentials: jest.fn().mockResolvedValue({ headers: {} }),
} satisfies GithubCredentialsProvider;

const githubProcessor = new GithubUrlReader(
  new GithubIntegration(
    readGithubIntegrationConfig(
      new ConfigReader({
        host: 'github.com',
        apiBaseUrl: 'https://api.github.com',
      }),
    ),
  ),
  { treeResponseFactory, credentialsProvider: mockCredentialsProvider },
);

const gheProcessor = new GithubUrlReader(
  new GithubIntegration(
    readGithubIntegrationConfig(
      new ConfigReader({
        host: 'ghe.github.com',
        apiBaseUrl: 'https://ghe.github.com/api/v3',
      }),
    ),
  ),
  { treeResponseFactory, credentialsProvider: mockCredentialsProvider },
);

function createReaderWithFetch(request: typeof fetch) {
  const [entry] = GithubUrlReader.createFactory({ fetch: request })({
    config: new ConfigReader({}),
    logger: mockServices.logger.mock(),
    treeResponseFactory,
  });
  return entry.reader;
}

describe('GithubUrlReader', () => {
  const worker = setupServer();
  registerMswTestHooks(worker);

  beforeEach(mockDir.clear);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('implementation', () => {
    it('reads native responses and preserves conditional requests and abort signals', async () => {
      const signal = new AbortController().signal;
      const cancel = jest.fn();
      const request = jest
        .fn()
        .mockResolvedValueOnce(
          new Response('file', { headers: { etag: 'v1' } }),
        )
        .mockResolvedValueOnce(new Response(null, { status: 304 }))
        .mockResolvedValueOnce(
          new Response(new ReadableStream({ cancel }), { status: 404 }),
        );
      const reader = createReaderWithFetch(request);
      const url = 'https://github.com/backstage/mock/blob/main/file';
      const file = await reader.readUrl(url, { signal });
      expect(request).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ signal }),
      );
      await expect(file.buffer()).resolves.toEqual(Buffer.from('file'));
      expect(file.etag).toBe('v1');
      await expect(reader.readUrl(url, { etag: file.etag })).rejects.toThrow(
        NotModifiedError,
      );
      expect(request.mock.calls[1][1].headers['If-None-Match']).toBe('v1');
      await expect(reader.readUrl(url)).rejects.toThrow(NotFoundError);
      expect(cancel).toHaveBeenCalled();
    });

    it('handles a fetch wrapper that uses a separate copy of node-fetch', async () => {
      const request = jest.fn();
      jest.isolateModules(() => {
        const { Response: OtherResponse } =
          jest.requireActual<typeof import('node-fetch')>('node-fetch');
        request
          .mockResolvedValueOnce(new OtherResponse('file'))
          .mockResolvedValueOnce(new OtherResponse('missing', { status: 404 }));
      });
      const reader = createReaderWithFetch(request);
      const url = 'https://github.com/backstage/mock/blob/main/file';
      const file = await reader.readUrl(url);
      await expect(file.buffer()).resolves.toEqual(Buffer.from('file'));
      await expect(reader.readUrl(url)).rejects.toThrow(NotFoundError);
    });

    it('rejects unknown targets', async () => {
      await expect(
        githubProcessor.readUrl('https://not.github.com/apa'),
      ).rejects.toThrow(
        'Incorrect URL: https://not.github.com/apa, Error: Invalid GitHub URL or file path',
      );
    });

    it('passes the abort signal to repository metadata requests', async () => {
      const controller = new AbortController();
      const fetchJson = jest
        .spyOn(githubProcessor as any, 'fetchJson')
        .mockImplementation(async (url: unknown) => {
          if (String(url).includes('/commits/')) {
            return {
              sha: 'the-sha',
              repository: {
                archive_url:
                  'https://api.github.com/repos/a/b/{archive_format}{/ref}',
                trees_url: 'https://api.github.com/repos/a/b/git/trees/{sha}',
              },
            };
          }
          return { default_branch: 'main' };
        });

      try {
        await (githubProcessor as any).getRepoDetails(
          'https://github.com/a/b/catalog-info.yaml',
          { signal: controller.signal },
        );

        expect(fetchJson).toHaveBeenCalledTimes(2);
        for (const [, init] of fetchJson.mock.calls) {
          expect((init as { signal?: AbortSignal }).signal).toBe(
            controller.signal,
          );
        }
      } finally {
        fetchJson.mockRestore();
      }
    });
  });

  /*
   * read
   */

  describe('read', () => {
    it('should use the headers from the credentials provider to the fetch request when doing read', async () => {
      expect.assertions(2);

      const mockHeaders = {
        Authorization: 'bearer blah',
        otherheader: 'something',
      };

      mockCredentialsProvider.getCredentials.mockResolvedValue({
        headers: mockHeaders,
      });

      worker.use(
        http.get(
          'https://ghe.github.com/api/v3/repos/backstage/mock/contents/main',
          ({ request }) => {
            expect(request.headers.get('authorization')).toBe(
              mockHeaders.Authorization,
            );
            expect(request.headers.get('otherheader')).toBe(
              mockHeaders.otherheader,
            );
            return new HttpResponse('foo', {
              status: 200,
              headers: { 'Content-Type': 'application/x-gzip' },
            });
          },
        ),
      );

      await gheProcessor.readUrl(
        'https://github.com/backstage/mock/tree/blob/main',
      );
    });
  });

  /*
   * readUrl
   */
  describe('readUrl', () => {
    it('should use the headers from the credentials provider to the fetch request when doing readUrl', async () => {
      expect.assertions(2);

      const mockHeaders = {
        Authorization: 'bearer blah',
        otherheader: 'something',
      };

      mockCredentialsProvider.getCredentials.mockResolvedValue({
        headers: mockHeaders,
      });

      worker.use(
        http.get(
          'https://ghe.github.com/api/v3/repos/backstage/mock/contents/main',
          ({ request }) => {
            expect(request.headers.get('authorization')).toBe(
              mockHeaders.Authorization,
            );
            expect(request.headers.get('otherheader')).toBe(
              mockHeaders.otherheader,
            );
            return new HttpResponse('foo', {
              status: 200,
              headers: { 'Content-Type': 'application/x-gzip' },
            });
          },
        ),
      );

      await gheProcessor.readUrl(
        'https://github.com/backstage/mock/tree/blob/main',
      );
    });

    it('should throw NotModified if GitHub responds with 304', async () => {
      expect.assertions(4);

      const mockHeaders = {
        Authorization: 'bearer blah',
        otherheader: 'something',
      };

      mockCredentialsProvider.getCredentials.mockResolvedValue({
        headers: mockHeaders,
      });

      worker.use(
        http.get(
          'https://ghe.github.com/api/v3/repos/backstage/mock/contents/main',
          ({ request }) => {
            expect(request.headers.get('authorization')).toBe(
              mockHeaders.Authorization,
            );
            expect(request.headers.get('otherheader')).toBe(
              mockHeaders.otherheader,
            );
            expect(request.headers.get('if-none-match')).toBe('foo');
            return new HttpResponse('foo', {
              status: 304,
              headers: { 'Content-Type': 'application/x-gzip' },
            });
          },
        ),
      );

      await expect(
        gheProcessor.readUrl(
          'https://github.com/backstage/mock/tree/blob/main',
          { etag: 'foo' },
        ),
      ).rejects.toThrow(NotModifiedError);
    });

    it('should throw Error with ratelimit exceeded if GitHub responds with 403 and rate limit is exceeded', async () => {
      expect.assertions(1);

      worker.use(
        http.get(
          'https://ghe.github.com/api/v3/repos/backstage/mock/contents/main',
          () => {
            return new HttpResponse(
              '{"message": "API rate limit exceeded for xxx.xxx.xxx.xxx..."}',
              { status: 403, headers: { 'X-RateLimit-Remaining': '0' } },
            );
          },
        ),
      );

      await expect(
        gheProcessor.readUrl(
          'https://github.com/backstage/mock/tree/blob/main',
          { etag: 'foo' },
        ),
      ).rejects.toThrow(/rate limit exceeded/);
    });

    it('should return etag and last-modified from the response', async () => {
      mockCredentialsProvider.getCredentials.mockResolvedValue({
        headers: {
          Authorization: 'bearer blah',
        },
      });

      worker.use(
        http.get(
          'https://ghe.github.com/api/v3/repos/backstage/mock/contents/main',
          () => {
            return new HttpResponse('bar', {
              status: 200,
              headers: {
                Etag: 'foo',
                'Last-Modified': new Date('2021-01-01T00:00:00Z').toUTCString(),
              },
            });
          },
        ),
      );

      const response = await gheProcessor.readUrl(
        'https://github.com/backstage/mock/tree/blob/main',
      );
      expect(response.etag).toBe('foo');
      expect(response.lastModifiedAt).toEqual(new Date('2021-01-01T00:00:00Z'));
    });

    it('should override the token if its provided', async () => {
      expect.assertions(1);

      mockCredentialsProvider.getCredentials.mockResolvedValue({
        headers: {
          Authorization: 'bearer blah',
        },
      });

      worker.use(
        http.get(
          'https://ghe.github.com/api/v3/repos/backstage/mock/contents/main',
          ({ request }) => {
            expect(request.headers.get('authorization')).toBe(
              'Bearer overridentoken',
            );
            return new HttpResponse(null);
          },
        ),
      );

      await gheProcessor.readUrl(
        'https://github.com/backstage/mock/tree/blob/main',
        { token: 'overridentoken' },
      );
    });
  });

  /*
   * readTree
   */

  describe('readTree', () => {
    const repoBuffer = fs.readFileSync(
      path.resolve(__dirname, '__fixtures__/backstage-mock-etag123.tar.gz'),
    );

    const reposGithubApiResponse = {
      id: 123,
      full_name: 'backstage/mock',
      default_branch: 'main',
      branches_url:
        'https://api.github.com/repos/backstage/mock/branches{/branch}',
      archive_url:
        'https://api.github.com/repos/backstage/mock/{archive_format}{/ref}',
    } as Partial<GhRepoResponse>;

    const reposGheApiResponse = {
      id: 123,
      full_name: 'backstage/mock',
      default_branch: 'main',
      branches_url:
        'https://ghe.github.com/api/v3/repos/backstage/mock/branches{/branch}',
      archive_url:
        'https://ghe.github.com/api/v3/repos/backstage/mock/{archive_format}{/ref}',
    } as Partial<GhRepoResponse>;

    const commitStatusGithubResponse = {
      sha: 'etag123abc',
      repository: reposGithubApiResponse,
    } as Partial<GhCombinedCommitStatusResponse>;

    const commitStatusGheResponse = {
      sha: 'etag123abc',
      repository: reposGheApiResponse,
    } as Partial<GhCombinedCommitStatusResponse>;

    beforeEach(() => {
      worker.use(
        http.get('https://api.github.com/repos/backstage/mock', () =>
          HttpResponse.json(reposGithubApiResponse, {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        ),
        http.get(
          'https://api.github.com/repos/backstage/mock/commits/main/status',
          ({ request }) => {
            if (new URL(request.url).searchParams.get('per_page') === '0') {
              return HttpResponse.json(commitStatusGithubResponse, {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
              });
            }

            return new HttpResponse(null, { status: 500 });
          },
        ),
        http.get(
          'https://api.github.com/repos/backstage/mock/tarball/etag123abc',
          () =>
            new HttpResponse(new Uint8Array(repoBuffer), {
              status: 200,
              headers: {
                'Content-Type': 'application/x-gzip',
                'content-disposition':
                  'attachment; filename=backstage-mock-etag123.tar.gz',
              },
            }),
        ),
        http.get(
          'https://api.github.com/repos/backstage/mock/commits/branchDoesNotExist/status',
          () => new HttpResponse(null, { status: 404 }),
        ),
        http.get(
          'https://ghe.github.com/api/v3/repos/backstage/mock/tarball/etag123abc',
          () =>
            new HttpResponse(new Uint8Array(repoBuffer), {
              status: 200,
              headers: {
                'Content-Type': 'application/x-gzip',
                'content-disposition':
                  'attachment; filename=backstage-mock-etag123.tar.gz',
              },
            }),
        ),
        http.get('https://ghe.github.com/api/v3/repos/backstage/mock', () =>
          HttpResponse.json(reposGheApiResponse, {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        ),
        http.get(
          'https://ghe.github.com/api/v3/repos/backstage/mock/commits/main/status',
          ({ request }) => {
            if (new URL(request.url).searchParams.get('per_page') === '0') {
              return HttpResponse.json(commitStatusGheResponse, {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
              });
            }

            return new HttpResponse(null, { status: 500 });
          },
        ),
      );
    });

    it.each(['default', 'injected'])(
      'returns the wanted files from an archive with %s fetch',
      async kind => {
        const reader =
          kind === 'default' ? githubProcessor : createReaderWithFetch(fetch);
        const response = await reader.readTree(
          'https://github.com/backstage/mock/tree/main',
        );

        expect(response.etag).toBe('etag123abc');

        const files = await response.files();

        expect(files.length).toBe(2);
        const mkDocsFile = await files[0].content();
        const indexMarkdownFile = await files[1].content();

        expect(mkDocsFile.toString()).toBe('site_name: Test\n');
        expect(indexMarkdownFile.toString()).toBe('# Test\n');
      },
    );

    it('rejects repository URLs whose repository path contains encoded traversal', async () => {
      // The encoded repository path decodes to `backstage/../mock`, which
      // URL normalization would resolve to a different repository. The
      // request must be rejected before any credentialed API request is made.
      const retargeted = jest.fn();
      worker.use(
        http.get(
          'https://api.github.com/repos/mock/commits/main/status',
          () => {
            retargeted();
            return HttpResponse.json(commitStatusGithubResponse, {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            });
          },
        ),
      );

      await expect(
        githubProcessor.readTree(
          'https://github.com/backstage/..%2Fmock/tree/main',
        ),
      ).rejects.toThrow('path traversal');

      expect(retargeted).not.toHaveBeenCalled();
    });

    it('creates a directory with the wanted files', async () => {
      const response = await githubProcessor.readTree(
        'https://github.com/backstage/mock',
      );

      const dir = await response.dir({ targetDir: mockDir.path });

      await expect(
        fs.readFile(path.join(dir, 'mkdocs.yml'), 'utf8'),
      ).resolves.toBe('site_name: Test\n');
      await expect(
        fs.readFile(path.join(dir, 'docs', 'index.md'), 'utf8'),
      ).resolves.toBe('# Test\n');
    });

    it('should use the headers from the credentials provider to the fetch request', async () => {
      expect.assertions(2);

      const mockHeaders = {
        Authorization: 'bearer blah',
        otherheader: 'something',
      };

      mockCredentialsProvider.getCredentials.mockResolvedValue({
        headers: mockHeaders,
      });

      worker.use(
        http.get(
          'https://ghe.github.com/api/v3/repos/backstage/mock/tarball/etag123abc',
          ({ request }) => {
            expect(request.headers.get('authorization')).toBe(
              mockHeaders.Authorization,
            );
            expect(request.headers.get('otherheader')).toBe(
              mockHeaders.otherheader,
            );
            return new HttpResponse(new Uint8Array(repoBuffer), {
              status: 200,
              headers: {
                'Content-Type': 'application/x-gzip',
                'content-disposition':
                  'attachment; filename=backstage-mock-etag123.tar.gz',
              },
            });
          },
        ),
      );

      await gheProcessor.readTree(
        'https://ghe.github.com/backstage/mock/tree/main',
      );
    });

    it('should override the token when provided', async () => {
      expect.assertions(2);

      const mockHeaders = {
        Authorization: 'bearer blah',
      };

      mockCredentialsProvider.getCredentials.mockResolvedValue({
        headers: mockHeaders,
      });

      worker.use(
        http.get(
          'https://ghe.github.com/api/v3/repos/backstage/mock/commits/main/status',
          ({ request }) => {
            expect(request.headers.get('authorization')).toBe(
              'Bearer overridentoken',
            );

            return HttpResponse.json(commitStatusGheResponse, {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            });
          },
        ),
        http.get(
          'https://ghe.github.com/api/v3/repos/backstage/mock/tarball/etag123abc',
          ({ request }) => {
            expect(request.headers.get('authorization')).toBe(
              'Bearer overridentoken',
            );

            return new HttpResponse(new Uint8Array(repoBuffer), {
              status: 200,
              headers: {
                'Content-Type': 'application/x-gzip',
                'content-disposition':
                  'attachment; filename=backstage-mock-etag123.tar.gz',
              },
            });
          },
        ),
      );

      await gheProcessor.readTree(
        'https://ghe.github.com/backstage/mock/tree/main',
        { token: 'overridentoken' },
      );
    });

    it('includes the subdomain in the github url', async () => {
      const response = await gheProcessor.readTree(
        'https://ghe.github.com/backstage/mock/tree/main/docs',
      );

      const files = await response.files();

      expect(files.length).toBe(1);
      const indexMarkdownFile = await files[0].content();

      expect(indexMarkdownFile.toString()).toBe('# Test\n');
    });

    it('returns the wanted files from an archive with a subpath', async () => {
      const response = await githubProcessor.readTree(
        'https://github.com/backstage/mock/tree/main/docs',
      );

      const files = await response.files();

      expect(files.length).toBe(1);
      const indexMarkdownFile = await files[0].content();

      expect(indexMarkdownFile.toString()).toBe('# Test\n');
    });

    it('creates a directory with the wanted files with subpath', async () => {
      const response = await githubProcessor.readTree(
        'https://github.com/backstage/mock/tree/main/docs',
      );

      const dir = await response.dir({ targetDir: mockDir.path });

      await expect(
        fs.readFile(path.join(dir, 'index.md'), 'utf8'),
      ).resolves.toBe('# Test\n');
    });

    it('throws a NotModifiedError when given a etag in options', async () => {
      const fnGithub = async () => {
        await githubProcessor.readTree('https://github.com/backstage/mock', {
          etag: 'etag123abc',
        });
      };

      const fnGhe = async () => {
        await gheProcessor.readTree(
          'https://ghe.github.com/backstage/mock/tree/main/docs',
          {
            etag: 'etag123abc',
          },
        );
      };

      await expect(fnGithub).rejects.toThrow(NotModifiedError);
      await expect(fnGhe).rejects.toThrow(NotModifiedError);
    });

    it('should not throw error when given an outdated etag in options', async () => {
      const response = await githubProcessor.readTree(
        'https://github.com/backstage/mock/tree/main',
        {
          etag: 'outdatedetag123abc',
        },
      );
      expect((await response.files()).length).toBe(2);
    });

    it('should detect the default branch', async () => {
      const response = await githubProcessor.readTree(
        'https://github.com/backstage/mock',
      );
      expect((await response.files()).length).toBe(2);
    });

    it('should throw error on missing branch', async () => {
      const fnGithub = async () => {
        await githubProcessor.readTree(
          'https://github.com/backstage/mock/tree/branchDoesNotExist',
        );
      };
      await expect(fnGithub).rejects.toThrow(NotFoundError);
    });

    it('should throw error when apiBaseUrl is missing', () => {
      expect(() => {
        /* eslint-disable no-new */
        new GithubUrlReader(
          new GithubIntegration(
            readGithubIntegrationConfig(
              new ConfigReader({
                host: 'ghe.mycompany.net',
              }),
            ),
          ),
          {
            treeResponseFactory,
            credentialsProvider: mockCredentialsProvider,
          },
        );
      }).toThrow('must configure an explicit apiBaseUrl');
    });
  });

  /*
   * search
   */

  describe('search', () => {
    const repoBuffer = fs.readFileSync(
      path.resolve(__dirname, '__fixtures__/backstage-mock-etag123.tar.gz'),
    );

    const githubTreeContents: GhTreeResponse['tree'] = [
      {
        path: 'mkdocs.yml',
        type: 'blob',
        url: 'https://api.github.com/repos/backstage/mock/git/blobs/1',
      },
      {
        path: 'docs',
        type: 'tree',
        url: 'https://api.github.com/repos/backstage/mock/git/trees/2',
      },
      {
        path: 'docs/index.md',
        type: 'blob',
        url: 'https://api.github.com/repos/backstage/mock/git/blobs/3',
      },
    ];

    const gheTreeContents: GhTreeResponse['tree'] = [
      {
        path: 'mkdocs.yml',
        type: 'blob',
        url: 'https://ghe.github.com/api/v3/repos/backstage/mock/git/blobs/1',
      },
      {
        path: 'docs',
        type: 'tree',
        url: 'https://ghe.github.com/api/v3/repos/backstage/mock/git/trees/2',
      },
      {
        path: 'docs/index.md',
        type: 'blob',
        url: 'https://ghe.github.com/api/v3/repos/backstage/mock/git/blobs/3',
      },
    ];

    const gheCommitsResponse = {
      sha: 'etag123abc',
      repository: {
        id: 123,
        full_name: 'backstage/mock',
        default_branch: 'main',
        branches_url:
          'https://ghe.github.com/api/v3/repos/backstage/mock/branches{/branch}',
        archive_url:
          'https://ghe.github.com/api/v3/repos/backstage/mock/{archive_format}{/ref}',
        trees_url:
          'https://ghe.github.com/api/v3/repos/backstage/mock/git/trees{/sha}',
      },
    } as Partial<GhCombinedCommitStatusResponse>;

    // Tarballs
    beforeEach(() => {
      worker.use(
        http.get(
          'https://api.github.com/repos/backstage/mock/tarball/etag123abc',
          () =>
            new HttpResponse(new Uint8Array(repoBuffer), {
              status: 200,
              headers: {
                'Content-Type': 'application/x-gzip',
                'content-disposition':
                  'attachment; filename=backstage-mock-etag123.tar.gz',
              },
            }),
        ),
        http.get(
          'https://ghe.github.com/api/v3/repos/backstage/mock/tarball/etag123abc',
          () =>
            new HttpResponse(new Uint8Array(repoBuffer), {
              status: 200,
              headers: {
                'Content-Type': 'application/x-gzip',
                'content-disposition':
                  'attachment; filename=backstage-mock-etag123.tar.gz',
              },
            }),
        ),
      );
    });

    // Repo details
    beforeEach(() => {
      const githubResponse = {
        id: 123,
        full_name: 'backstage/mock',
        default_branch: 'main',
        branches_url:
          'https://api.github.com/repos/backstage/mock/branches{/branch}',
        archive_url:
          'https://api.github.com/repos/backstage/mock/{archive_format}{/ref}',
        trees_url:
          'https://api.github.com/repos/backstage/mock/git/trees{/sha}',
      } as Partial<GhRepoResponse>;

      const gheResponse = {
        id: 123,
        full_name: 'backstage/mock',
        default_branch: 'main',
        branches_url:
          'https://ghe.github.com/api/v3/repos/backstage/mock/branches{/branch}',
        archive_url:
          'https://ghe.github.com/api/v3/repos/backstage/mock/{archive_format}{/ref}',
        trees_url:
          'https://ghe.github.com/api/v3/repos/backstage/mock/git/trees{/sha}',
      } as Partial<GhRepoResponse>;

      worker.use(
        http.get('https://api.github.com/repos/backstage/mock', () =>
          HttpResponse.json(githubResponse, {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        ),
        http.get('https://ghe.github.com/api/v3/repos/backstage/mock', () =>
          HttpResponse.json(gheResponse, {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        ),
      );
    });

    // commit status for branch details
    beforeEach(() => {
      const githubResponse = {
        sha: 'etag123abc',
        repository: {
          id: 123,
          full_name: 'backstage/mock',
          default_branch: 'main',
          branches_url:
            'https://api.github.com/repos/backstage/mock/branches{/branch}',
          archive_url:
            'https://api.github.com/repos/backstage/mock/{archive_format}{/ref}',
          trees_url:
            'https://api.github.com/repos/backstage/mock/git/trees{/sha}',
        },
      } as Partial<GhCombinedCommitStatusResponse>;

      worker.use(
        http.get(
          'https://api.github.com/repos/backstage/mock/commits/main/status',
          ({ request }) => {
            if (new URL(request.url).searchParams.get('per_page') === '0') {
              return HttpResponse.json(githubResponse, {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
              });
            }

            return new HttpResponse(null, { status: 500 });
          },
        ),
        http.get(
          'https://ghe.github.com/api/v3/repos/backstage/mock/commits/main/status',
          ({ request }) => {
            if (new URL(request.url).searchParams.get('per_page') === '0') {
              return HttpResponse.json(gheCommitsResponse, {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
              });
            }

            return new HttpResponse(null, { status: 500 });
          },
        ),
        http.get(
          'https://api.github.com/repos/backstage/mock/commits/branchDoesNotExist/status',
          () => new HttpResponse(null, { status: 404 }),
        ),
      );
    });

    // Blobs
    beforeEach(() => {
      const blob1Response = {
        content: Buffer.from('site_name: Test\n').toString('base64'),
      } as Partial<GhBlobResponse>;

      const blob3Response = {
        content: Buffer.from('# Test\n').toString('base64'),
      } as Partial<GhBlobResponse>;

      worker.use(
        http.get(
          'https://api.github.com/repos/backstage/mock/git/blobs/1',
          () =>
            HttpResponse.json(blob1Response, {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            }),
        ),
        http.get(
          'https://api.github.com/repos/backstage/mock/git/blobs/3',
          () =>
            HttpResponse.json(blob3Response, {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            }),
        ),
        http.get(
          'https://ghe.github.com/api/v3/repos/backstage/mock/git/blobs/1',
          () =>
            HttpResponse.json(blob1Response, {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            }),
        ),
        http.get(
          'https://ghe.github.com/api/v3/repos/backstage/mock/git/blobs/3',
          () =>
            HttpResponse.json(blob3Response, {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            }),
        ),
      );
    });

    async function runTests(reader: GithubUrlReader, baseUrl: string) {
      const r1 = await reader.search(
        `${baseUrl}/backstage/mock/tree/main/**/*`,
      );
      expect(r1.etag).toBe('etag123abc');
      expect(r1.files.length).toBe(2);

      const r2 = await reader.search(
        `${baseUrl}/backstage/mock/tree/main/**/*`,
        { etag: 'somethingElse' },
      );
      expect(r2.etag).toBe('etag123abc');
      expect(r2.files.length).toBe(2);

      const r4 = await reader.search(
        `${baseUrl}/backstage/mock/tree/main/*docs*`,
      );
      expect(r4.files.length).toBe(1);
      expect(r4.files[0].url).toBe(
        `${baseUrl}/backstage/mock/tree/main/mkdocs.yml`,
      );
      await expect(r4.files[0].content()).resolves.toEqual(
        Buffer.from('site_name: Test\n'),
      );

      const r5 = await reader.search(
        `${baseUrl}/backstage/mock/tree/main/*/index.*`,
      );
      expect(r5.files.length).toBe(1);
      expect(r5.files[0].url).toBe(
        `${baseUrl}/backstage/mock/tree/main/docs/index.md`,
      );
      await expect(r5.files[0].content()).resolves.toEqual(
        Buffer.from('# Test\n'),
      );

      const r6 = await reader.search(
        `${baseUrl}/backstage/mock/tree/main/{M,m}kdocs.yml`,
      );
      expect(r6.files.length).toBe(1);
      expect(r6.files[0].url).toBe(
        `${baseUrl}/backstage/mock/tree/main/mkdocs.yml`,
      );
      await expect(r6.files[0].content()).resolves.toEqual(
        Buffer.from('site_name: Test\n'),
      );
    }

    it('succeeds on github when going via repo listing', async () => {
      worker.use(
        http.get(
          'https://api.github.com/repos/backstage/mock/git/trees/etag123abc',
          () =>
            HttpResponse.json(
              {
                truncated: false,
                tree: githubTreeContents,
              } as Partial<GhTreeResponse>,
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
        ),
      );
      await runTests(githubProcessor, 'https://github.com');

      const requests: string[] = [];
      const reader = createReaderWithFetch((input, init) => {
        requests.push(
          new URL(input instanceof Request ? input.url : input).pathname,
        );
        return fetch(input, init);
      });
      const matches = await reader.search(
        'https://github.com/backstage/mock/tree/main/**/*',
      );
      expect(requests).toEqual([
        '/repos/backstage/mock/commits/main/status',
        '/repos/backstage/mock/git/trees/etag123abc',
      ]);
      await matches.files[0].content();
      expect(requests.at(-1)).toBe('/repos/backstage/mock/git/blobs/1');
    });

    // eslint-disable-next-line jest/expect-expect
    it('succeeds on github when going via readTree', async () => {
      worker.use(
        http.get(
          'https://api.github.com/repos/backstage/mock/git/trees/etag123abc',
          () =>
            HttpResponse.json(
              {
                truncated: true,
                tree: [],
              } as Partial<GhTreeResponse>,
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
        ),
      );
      await runTests(githubProcessor, 'https://github.com');
    });

    // eslint-disable-next-line jest/expect-expect
    it('succeeds on ghe when going via repo listing', async () => {
      worker.use(
        http.get(
          'https://ghe.github.com/api/v3/repos/backstage/mock/git/trees/etag123abc',
          () =>
            HttpResponse.json(
              {
                truncated: false,
                tree: gheTreeContents,
              } as Partial<GhTreeResponse>,
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
        ),
      );
      await runTests(gheProcessor, 'https://ghe.github.com');
    });

    it('passes through a token for the search request', async () => {
      expect.assertions(2);

      worker.use(
        http.get(
          'https://ghe.github.com/api/v3/repos/backstage/mock/commits/main/status',
          ({ request }) => {
            expect(request.headers.get('authorization')).toBe(
              'Bearer overridentoken',
            );

            return HttpResponse.json(gheCommitsResponse, {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            });
          },
        ),
        http.get(
          'https://ghe.github.com/api/v3/repos/backstage/mock/git/trees/etag123abc',
          ({ request }) => {
            expect(request.headers.get('authorization')).toBe(
              'Bearer overridentoken',
            );
            return HttpResponse.json(
              {
                truncated: true,
                tree: [],
              } as Partial<GhTreeResponse>,
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            );
          },
        ),
      );

      await gheProcessor.search(
        `https://ghe.github.com/backstage/mock/tree/main/**/*`,
        { token: 'overridentoken' },
      );
    });

    // eslint-disable-next-line jest/expect-expect
    it('succeeds on ghe when going via readTree', async () => {
      worker.use(
        http.get(
          'https://ghe.github.com/api/v3/repos/backstage/mock/git/trees/etag123abc',
          () =>
            HttpResponse.json(
              {
                truncated: true,
                tree: [],
              } as Partial<GhTreeResponse>,
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
        ),
      );
      await runTests(gheProcessor, 'https://ghe.github.com');
    });

    it('uses readUrl when searching for an exact file', async () => {
      githubProcessor.readUrl = jest.fn().mockResolvedValue({
        buffer: async () => Buffer.from('content'),
        etag: 'etag',
      } as UrlReaderServiceReadUrlResponse);
      const data = await githubProcessor.search(
        'https://github.com/backstage/mock/tree/main/o',
      );
      expect(githubProcessor.readUrl).toHaveBeenCalledTimes(1);
      expect(data.etag).toBe('etag');
      expect(data.files.length).toBe(1);
      expect(data.files[0].url).toBe(
        'https://github.com/backstage/mock/tree/main/o',
      );
      expect((await data.files[0].content()).toString()).toEqual('content');
    });

    it('throws NotModifiedError when same etag', async () => {
      await expect(
        githubProcessor.search(
          'https://githib.com/backstage/mock/tree/main/**/*',
          { etag: 'etag123abc' },
        ),
      ).rejects.toThrow(NotModifiedError);
    });

    it('throws NotFoundError when missing branch', async () => {
      await expect(
        githubProcessor.search(
          'https://githib.com/backstage/mock/tree/branchDoesNotExist/**/*',
        ),
      ).rejects.toThrow(NotFoundError);
    });
  });
});

// Runs against a real HTTP server rather than MSW, since the mocked responses
// don't hold on to any underlying connection.
describe('GithubUrlReader connections', () => {
  it('should release the connection when a request fails with a large response body', async () => {
    const server = createServer((_req, res) => {
      res.writeHead(503, { 'content-type': 'text/html' });
      // Must be larger than the socket and stream buffers combined, since a
      // smaller body completes without being read and never shows the leak.
      res.end(Buffer.alloc(1_000_000, 'x'));
    });
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address() as AddressInfo;
    const baseUrl = `http://127.0.0.1:${port}`;

    const reader = new GithubUrlReader(
      new GithubIntegration(
        readGithubIntegrationConfig(
          new ConfigReader({
            host: new URL(baseUrl).host,
            apiBaseUrl: `${baseUrl}/api/v3`,
          }),
        ),
      ),
      { treeResponseFactory, credentialsProvider: mockCredentialsProvider },
    );

    // Sockets that are still busy with a request, as opposed to having been
    // closed or returned to the pool of free sockets.
    const busySocketCount = () =>
      globalAgent.sockets[globalAgent.getName({ host: '127.0.0.1', port })]
        ?.length ?? 0;

    try {
      for (let i = 0; i < 5; i++) {
        await expect(
          reader.readUrl(`${baseUrl}/backstage/mock/blob/main/file-${i}.yaml`),
        ).rejects.toThrow('503 Service Unavailable');
      }
      await expect(
        reader.readTree(`${baseUrl}/backstage/mock/tree/main`),
      ).rejects.toThrow('503 Service Unavailable');
      await expect(
        reader.search(`${baseUrl}/backstage/mock/blob/main/**/*.yaml`),
      ).rejects.toThrow('503 Service Unavailable');

      for (let i = 0; i < 100 && busySocketCount() > 0; i++) {
        await new Promise(resolve => setTimeout(resolve, 20));
      }
      expect(busySocketCount()).toBe(0);
    } finally {
      server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
    }
  });
});
