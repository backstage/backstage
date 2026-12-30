/*
 * Copyright 2022 The Backstage Authors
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

import {
  createMockDirectory,
  mockServices,
  registerMswTestHooks,
} from '@backstage/backend-test-utils';
import { ConfigReader } from '@backstage/config';
import { NotModifiedError } from '@backstage/errors';
import {
  GerritIntegration,
  GerritIntegrationConfig,
  readGerritIntegrationConfig,
} from '@backstage/integration';
import { JsonObject } from '@backstage/types';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import fs from 'fs-extra';
import { createServer, globalAgent } from 'node:http';
import { AddressInfo } from 'node:net';
import path from 'node:path';
import { UrlReaderPredicateTuple } from './types';
import { DefaultReadTreeResponseFactory } from './tree';
import { GerritUrlReader, getGitilesTreeUrl } from './GerritUrlReader';
import getRawBody from 'raw-body';

const mockDir = createMockDirectory({ mockOsTmpDir: true });

const treeResponseFactory = DefaultReadTreeResponseFactory.create({
  config: new ConfigReader({}),
});

// Gerrit processor without a gitilesBaseUrl configured
const gerritProcessor = new GerritUrlReader(
  new GerritIntegration(
    readGerritIntegrationConfig(
      new ConfigReader({
        host: 'gerrit.com',
        gitilesBaseUrl: 'https://gerrit.com/gitiles',
      }),
    ),
  ),
  { treeResponseFactory },
);

// Gerrit processor with a gitilesBaseUrl configured.
// Use to test readTree with Gitiles archive download.
const gerritProcessorWithGitiles = new GerritUrlReader(
  new GerritIntegration(
    readGerritIntegrationConfig(
      new ConfigReader({
        host: 'gerrit.com',
        gitilesBaseUrl: 'https://gerrit.com/gitiles',
      }),
    ),
  ),
  { treeResponseFactory },
);

const createReader = (config: JsonObject): UrlReaderPredicateTuple[] => {
  return GerritUrlReader.factory({
    config: new ConfigReader(config),
    logger: mockServices.logger.mock(),
    treeResponseFactory,
  });
};

// TODO(Rugvip): These tests seem to be a direct or indirect cause of the TaskWorker test flakiness
//               We're not sure why at this point, but while investigating these tests are disabled
// eslint-disable-next-line jest/no-disabled-tests
describe.skip('GerritUrlReader', () => {
  const worker = setupServer();
  registerMswTestHooks(worker);

  beforeEach(() => {
    mockDir.clear();
  });

  afterAll(() => {
    jest.clearAllMocks();
  });

  describe('reader factory', () => {
    it('creates a reader.', () => {
      const readers = createReader({
        integrations: {
          gerrit: [
            {
              host: 'gerrit.com',
              gitilesBaseUrl: 'https://gerrit.com/gitiles',
            },
          ],
        },
      });
      expect(readers).toHaveLength(1);
    });

    it('should not create a default entry.', () => {
      const readers = createReader({
        integrations: {},
      });
      expect(readers).toHaveLength(0);
    });
  });

  describe('predicates without Gitiles', () => {
    const readers = createReader({
      integrations: {
        gerrit: [
          { host: 'gerrit.com', gitilesBaseUrl: 'https://gerrit.com/gitiles' },
        ],
      },
    });
    const predicate = readers[0].predicate;

    it('returns true for the configured host', () => {
      expect(predicate(new URL('https://gerrit.com/path'))).toBe(true);
    });

    it('returns false for a different host.', () => {
      expect(predicate(new URL('https://github.com/path'))).toBe(false);
    });
  });

  describe('predicates with gitilesBaseUrl set.', () => {
    const readers = createReader({
      integrations: {
        gerrit: [
          { host: 'gerrit-review.com', gitilesBaseUrl: 'https://gerrit.com' },
        ],
      },
    });
    const predicate = readers[0].predicate;

    it('returns false since gitilesBaseUrl is set to the api host.', () => {
      expect(predicate(new URL('https://gerrit-review.com/path'))).toBe(false);
    });

    it('returns false for host.', () => {
      expect(predicate(new URL('https://gerrit.com/path'))).toBe(true);
    });
  });

  describe('readUrl', () => {
    const responseBuffer = Buffer.from('Apache License');
    it('should be able to read file contents as buffer', async () => {
      worker.use(
        http.get(
          'https://gerrit.com/projects/web%2Fproject/branches/master/files/LICENSE/content',
          () => {
            return new HttpResponse(responseBuffer.toString('base64'));
          },
        ),
      );

      const result = await gerritProcessor.readUrl(
        'https://gerrit.com/web/project/+/refs/heads/master/LICENSE',
      );
      const buffer = await result.buffer();
      expect(buffer.toString()).toBe(responseBuffer.toString());
    });
    it('should be able to read file contents of a commit as buffer', async () => {
      worker.use(
        http.get(
          'https://gerrit.com/projects/web%2Fproject/commits/f775f9119c313c7ffc890d7908a45997273434d5/files/LICENSE/content',
          () => {
            return new HttpResponse(responseBuffer.toString('base64'));
          },
        ),
      );
      const result = await gerritProcessor.readUrl(
        'https://gerrit.com/web/project/+/f775f9119c313c7ffc890d7908a45997273434d5/LICENSE',
      );
      const buffer = await result.buffer();
      expect(buffer.toString()).toBe(responseBuffer.toString());
    });
    it('should be able to read file contents as stream', async () => {
      worker.use(
        http.get(
          'https://gerrit.com/projects/web%2Fproject/branches/master/files/LICENSE/content',
          () => {
            return new HttpResponse(responseBuffer.toString('base64'));
          },
        ),
      );

      const result = await gerritProcessor.readUrl(
        'https://gerrit.com/web/project/+/refs/heads/master/LICENSE',
      );
      const fromStream = await getRawBody(result.stream!());
      expect(fromStream.toString()).toBe(responseBuffer.toString());
    });

    it('should raise NotFoundError on 404.', async () => {
      worker.use(
        http.get(
          'https://gerrit.com/projects/web%2Fproject/branches/master/files/LICENSE/content',
          () => {
            return new HttpResponse('File not found.', { status: 404 });
          },
        ),
      );

      await expect(
        gerritProcessor.readUrl(
          'https://gerrit.com/web/project/+/refs/heads/master/LICENSE',
        ),
      ).rejects.toThrow(
        'File https://gerrit.com/web/project/+/refs/heads/master/LICENSE not found.',
      );
    });

    it('should throw an error on non 404 errors.', async () => {
      worker.use(
        http.get(
          'https://gerrit.com/projects/web%2Fproject/branches/master/files/LICENSE/content',
          () => {
            return new HttpResponse('Error!!!', { status: 500 });
          },
        ),
      );

      await expect(
        gerritProcessor.readUrl(
          'https://gerrit.com/web/project/+/refs/heads/master/LICENSE',
        ),
      ).rejects.toThrow(
        'https://gerrit.com/web/project/+/refs/heads/master/LICENSE' +
          ' could not be read as https://gerrit.com/projects/web%2Fproject' +
          '/branches/master/files/LICENSE/content, 500 Error!!!',
      );
    });
  });

  describe('readTree', () => {
    const branchAPIUrl =
      'https://gerrit.com/projects/app%2Fweb/branches/master';
    const branchAPIresponse = fs.readFileSync(
      path.resolve(__dirname, '__fixtures__/gerrit/branch-info-response.txt'),
    );
    const treeUrl = 'https://gerrit.com/app/web/+/refs/heads/master/';
    const treeUrlGitiles =
      'https://gerrit.com/gitiles/app/web/+/refs/heads/master/';
    const etag = '52432507a70b677b5674b019c9a46b2e9f29d0a1';
    const sha = 'f775f9119c313c7ffc890d7908a45997273434d5';
    const mkdocsContent = 'a repo fetched using git clone';
    const mdContent = 'doc';
    const repoArchiveBuffer = fs.readFileSync(
      path.resolve(__dirname, '__fixtures__/gerrit/gerrit-master.tar.gz'),
    );
    const repoArchiveDocsBuffer = fs.readFileSync(
      path.resolve(__dirname, '__fixtures__/gerrit/gerrit-master-docs.tar.gz'),
    );

    beforeEach(async () => {
      mockDir.setContent({
        'repo/mkdocs.yml': mkdocsContent,
        'repo/docs/first.md': mdContent,
      });
      const spy = jest.spyOn(fs, 'mkdtemp');
      spy.mockImplementation(() => mockDir.path);

      worker.use(
        http.get(
          'https://gerrit.com/gitiles/app/web/\\+archive/refs/heads/master.tar.gz',
          () =>
            new HttpResponse(new Uint8Array(repoArchiveBuffer), {
              status: 200,
              headers: {
                'Content-Type': 'application/x-gzip',
                'content-disposition':
                  'attachment; filename=web-refs/heads/master.tar.gz',
              },
            }),
        ),
        http.get(
          'https://gerrit.com/gitiles/app/web/\\+archive/refs/heads/master/docs.tar.gz',
          () =>
            new HttpResponse(new Uint8Array(repoArchiveDocsBuffer), {
              status: 200,
              headers: {
                'Content-Type': 'application/x-gzip',
                'content-disposition':
                  'attachment; filename=web-refs/heads/master-docs.tar.gz',
              },
            }),
        ),
        http.get(
          `https://gerrit.com/gitiles/app/web/\\+archive/${sha}.tar.gz`,
          () =>
            new HttpResponse(new Uint8Array(repoArchiveBuffer), {
              status: 200,
              headers: {
                'Content-Type': 'application/x-gzip',
                'content-disposition':
                  'attachment; filename=web-refs/heads/master.tar.gz',
              },
            }),
        ),
      );
    });

    afterEach(() => {
      jest.clearAllMocks();
    });

    it('reads the wanted files correctly using gitiles.', async () => {
      worker.use(
        http.get(branchAPIUrl, () => {
          return new HttpResponse(new Uint8Array(branchAPIresponse));
        }),
      );

      const response = await gerritProcessorWithGitiles.readTree(
        treeUrlGitiles,
      );

      expect(response.etag).toBe(etag);

      const files = await response.files();
      expect(files.length).toBe(2);

      const docsYaml = await files[0].content();
      expect(docsYaml.toString()).toBe('# Test\n');

      const mdFile = await files[1].content();
      expect(mdFile.toString()).toBe('site_name: Test\n');
    });

    it('throws NotModifiedError for matching etags.', async () => {
      worker.use(
        http.get(branchAPIUrl, () => {
          return new HttpResponse(new Uint8Array(branchAPIresponse));
        }),
      );

      await expect(gerritProcessor.readTree(treeUrl, { etag })).rejects.toThrow(
        NotModifiedError,
      );
    });

    it('throws ResponseError if branch info not found.', async () => {
      worker.use(
        http.get(branchAPIUrl, () => {
          return new HttpResponse('Not found.', { status: 404 });
        }),
      );

      await expect(
        gerritProcessor.readTree(treeUrl),
      ).rejects.toMatchInlineSnapshot(
        `[ResponseError: Request failed with 404 Not found.]`,
      );
    });

    it('should throw on failures while getting branch info.', async () => {
      worker.use(
        http.get(branchAPIUrl, () => {
          return new HttpResponse('Error', { status: 500 });
        }),
      );

      await expect(gerritProcessor.readTree(treeUrl)).rejects.toThrow(Error);
    });

    it('should returns wanted files with a subpath using gitiles', async () => {
      worker.use(
        http.get(branchAPIUrl, () => {
          return new HttpResponse(new Uint8Array(branchAPIresponse));
        }),
      );

      const response = await gerritProcessorWithGitiles.readTree(
        `${treeUrlGitiles}/docs`,
      );

      expect(response.etag).toBe(etag);

      const files = await response.files();
      expect(files.length).toBe(1);

      const mdFile = await files[0].content();
      expect(mdFile.toString()).toBe('# Test\n');
    });
    it('throws NotModifiedError for a known commit.', async () => {
      const shaTreeUrl = `https://gerrit.com/app/web/+/${sha}/`;

      await expect(
        gerritProcessor.readTree(shaTreeUrl, { etag: sha }),
      ).rejects.toThrow(NotModifiedError);
    });
    it('can fetch files for a specific sha.', async () => {
      const response = await gerritProcessorWithGitiles.readTree(
        `https://gerrit.com/gitiles/app/web/+/${sha}/`,
      );

      expect(response.etag).toBe(sha);
    });
  });

  describe('search', () => {
    const responseBuffer = Buffer.from('Apache License');
    const branchAPIUrl =
      'https://gerrit.com/projects/app%2Fweb/branches/master';
    const branchAPIresponse = fs.readFileSync(
      path.resolve(__dirname, '__fixtures__/gerrit/branch-info-response.txt'),
    );
    const searchUrl =
      'https://gerrit.com/gitiles/app/web/+/refs/heads/master/**/catalog-info.yaml';
    const etag = '52432507a70b677b5674b019c9a46b2e9f29d0a1';
    const treeRecursiveResponse = fs.readFileSync(
      path.resolve(
        __dirname,
        '__fixtures__/gerrit/tree-recursive-response.txt',
      ),
    );

    beforeEach(async () => {
      worker.use(
        http.get(
          'https://gerrit.com/projects/app%2Fweb/branches/master/files/catalog-info.yaml/content',
          () => {
            return new HttpResponse(
              Buffer.from('Backstage manifest').toString('base64'),
            );
          },
        ),
      );
      worker.use(
        http.get(
          'https://gerrit.com/gitiles/app/web/\\+/refs/heads/master/',
          ({ request }) => {
            const url = new URL(request.url);
            if (
              url.searchParams.get('format') === 'JSON' &&
              url.searchParams.has('recursive')
            ) {
              return new HttpResponse(new Uint8Array(treeRecursiveResponse), {
                status: 200,
                headers: {
                  'Content-Type': 'application/json',
                  'content-disposition': 'attachment',
                },
              });
            }

            return new HttpResponse(null, { status: 404 });
          },
        ),
      );
    });

    afterEach(() => {
      jest.clearAllMocks();
    });

    it('should return a single file when given an exact URL', async () => {
      worker.use(
        http.get(
          'https://gerrit.com/projects/web%2Fproject/branches/master/files/LICENSE/content',
          () => {
            return new HttpResponse(responseBuffer.toString('base64'));
          },
        ),
      );

      const data = await gerritProcessor.search(
        'https://gerrit.com/web/project/+/refs/heads/master/LICENSE',
      );
      expect(data.etag).toBe('');
      expect(data.files.length).toBe(1);
      expect(data.files[0].url).toBe(
        'https://gerrit.com/web/project/+/refs/heads/master/LICENSE',
      );
      expect((await data.files[0].content()).toString()).toEqual(
        'Apache License',
      );
    });

    it('should return empty list of files for not found files.', async () => {
      worker.use(
        http.get(
          'https://gerrit.com/projects/web%2Fproject/branches/master/files/LICENSE/content',
          () => {
            return new HttpResponse('File not found.', { status: 404 });
          },
        ),
      );

      const data = await gerritProcessor.search(
        'https://gerrit.com/web/project/+/refs/heads/master/LICENSE',
      );
      expect(data.etag).toBe('');
      expect(data.files.length).toBe(0);
    });

    it('reads the wanted files correctly using gitiles.', async () => {
      worker.use(
        http.get(branchAPIUrl, () => {
          return new HttpResponse(new Uint8Array(branchAPIresponse));
        }),
      );

      const response = await gerritProcessor.search(searchUrl);

      expect(response.etag).toBe(etag);

      expect(response.files.length).toBe(3);

      expect(response.files[0].url).toEqual(
        'https://gerrit.com/gitiles/app/web/+/refs/heads/master/catalog-info.yaml',
      );
      expect(response.files[1].url).toEqual(
        'https://gerrit.com/gitiles/app/web/+/refs/heads/master/microservices/petstore-api/catalog-info.yaml',
      );
      expect(response.files[2].url).toEqual(
        'https://gerrit.com/gitiles/app/web/+/refs/heads/master/microservices/petstore-consumer/catalog-info.yaml',
      );

      const docsYaml = await response.files[0].content();
      expect(docsYaml.toString()).toBe('Backstage manifest');
    });

    it('throws NotModifiedError for matching etags.', async () => {
      worker.use(
        http.get(branchAPIUrl, () => {
          return new HttpResponse(new Uint8Array(branchAPIresponse));
        }),
      );

      await expect(gerritProcessor.search(searchUrl, { etag })).rejects.toThrow(
        NotModifiedError,
      );
    });

    it('should throw on failures while getting branch info.', async () => {
      worker.use(
        http.get(branchAPIUrl, () => {
          return new HttpResponse('Error', { status: 500 });
        }),
      );

      await expect(gerritProcessor.search(searchUrl)).rejects.toThrow(Error);
    });
  });
});

describe('getGitilesTreeUrl', () => {
  const basePath = 'https://gerrit.com/gitiles/app/web/+/refs/heads/master';

  const treeUrl = (config: JsonObject) =>
    getGitilesTreeUrl(
      readGerritIntegrationConfig(
        new ConfigReader(config),
      ) as GerritIntegrationConfig,
      basePath,
    );

  it('uses the authenticated gitiles base url when a password is configured', () => {
    expect(
      treeUrl({
        host: 'gerrit.com',
        gitilesBaseUrl: 'https://gerrit.com/gitiles',
        password: 'secret',
      }),
    ).toBe(
      'https://gerrit.com/a/gitiles/app/web/+/refs/heads/master/?format=JSON&recursive',
    );
  });

  it('uses the plain gitiles base url when no password is configured', () => {
    expect(
      treeUrl({
        host: 'gerrit.com',
        gitilesBaseUrl: 'https://gerrit.com/gitiles',
      }),
    ).toBe(
      'https://gerrit.com/gitiles/app/web/+/refs/heads/master/?format=JSON&recursive',
    );
  });

  // The base path comes from URL parsing, which drops a default port and
  // lowercases the host, while the configuration is kept as written.
  it.each([
    [
      'an explicitly written default port',
      {
        host: 'gerrit.com',
        baseUrl: 'https://gerrit.com:443',
        gitilesBaseUrl: 'https://gerrit.com:443/gitiles',
        password: 'secret',
      },
      'https://gerrit.com:443/a/gitiles/app/web/+/refs/heads/master/?format=JSON&recursive',
    ],
    [
      'a differently cased host',
      {
        host: 'gerrit.com',
        baseUrl: 'https://Gerrit.com',
        gitilesBaseUrl: 'https://Gerrit.com/gitiles',
        password: 'secret',
      },
      'https://Gerrit.com/a/gitiles/app/web/+/refs/heads/master/?format=JSON&recursive',
    ],
  ])('keeps the authentication prefix for %s', (_name, config, expected) => {
    expect(treeUrl(config)).toBe(expected);
  });
});

// Runs against a real HTTP server rather than MSW, since the mocked responses
// don't hold on to any underlying connection.
describe('GerritUrlReader connections', () => {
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

    const reader = new GerritUrlReader(
      new GerritIntegration(
        readGerritIntegrationConfig(
          new ConfigReader({
            host: new URL(baseUrl).host,
            baseUrl,
            gitilesBaseUrl: `${baseUrl}/gitiles`,
          }),
        ),
      ),
      { treeResponseFactory },
    );

    // Sockets that are still busy with a request, as opposed to having been
    // closed or returned to the pool of free sockets.
    const busySocketCount = () =>
      globalAgent.sockets[globalAgent.getName({ host: '127.0.0.1', port })]
        ?.length ?? 0;

    try {
      for (let i = 0; i < 5; i++) {
        await expect(
          reader.readUrl(
            `${baseUrl}/gitiles/web/project/+/refs/heads/master/file-${i}.yaml`,
          ),
        ).rejects.toThrow('503 Service Unavailable');
      }
      // A commit SHA skips the branch lookup and goes straight to the archive.
      await expect(
        reader.readTree(
          `${baseUrl}/gitiles/web/project/+/2846e8dc327ae2f60249983b1c3b96f42f205bae/`,
        ),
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
