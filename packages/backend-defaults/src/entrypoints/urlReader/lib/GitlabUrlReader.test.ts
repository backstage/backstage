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
  createMockDirectory,
  mockServices,
  registerMswTestHooks,
} from '@backstage/backend-test-utils';
import fs from 'fs-extra';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import path from 'node:path';
import { GitlabUrlReader } from './GitlabUrlReader';
import { DefaultReadTreeResponseFactory } from './tree';
import { NotFoundError, NotModifiedError } from '@backstage/errors';
import {
  GitLabIntegration,
  readGitLabIntegrationConfig,
} from '@backstage/integration';
import { UrlReaderServiceReadUrlResponse } from '@backstage/backend-plugin-api';

const logger = mockServices.logger.mock();

const mockDir = createMockDirectory({ mockOsTmpDir: true });

const treeResponseFactory = DefaultReadTreeResponseFactory.create({
  config: new ConfigReader({}),
});

const gitlabProcessor = new GitlabUrlReader(
  new GitLabIntegration(
    readGitLabIntegrationConfig(
      new ConfigReader({
        host: 'gitlab.com',
        apiBaseUrl: 'https://gitlab.com/api/v4',
        baseUrl: 'https://gitlab.com',
        token: 'gl-dummy-token',
      }),
    ),
  ),
  { treeResponseFactory },
);

const hostedGitlabProcessor = new GitlabUrlReader(
  new GitLabIntegration(
    readGitLabIntegrationConfig(
      new ConfigReader({
        host: 'gitlab.mycompany.com',
        apiBaseUrl: 'https://gitlab.mycompany.com/api/v4',
        baseUrl: 'https://gitlab.mycompany.com',
        token: 'gl-dummy-token',
      }),
    ),
  ),
  { treeResponseFactory },
);

const relativePathGitlabIntegration = new GitLabIntegration(
  readGitLabIntegrationConfig(
    new ConfigReader({
      host: 'gitlab.mycompany.com',
      apiBaseUrl: 'https://gitlab.mycompany.com/gitlab/api/v4',
      baseUrl: 'https://gitlab.mycompany.com/gitlab',
      token: 'gl-dummy-token',
    }),
  ),
);

const relativePathGitlabProcessor = new GitlabUrlReader(
  relativePathGitlabIntegration,
  { treeResponseFactory },
);

describe('GitlabUrlReader', () => {
  beforeEach(mockDir.clear);

  const worker = setupServer();
  registerMswTestHooks(worker);

  describe('read', () => {
    beforeEach(() => {
      worker.use(
        http.get('*', ({ request }) =>
          HttpResponse.json({
            url: request.url.toString(),
            headers: Object.fromEntries(request.headers.entries()),
          }),
        ),
      );
    });

    const createConfig = (token?: string) =>
      new ConfigReader(
        {
          integrations: { gitlab: [{ host: 'gitlab.com', token }] },
        },
        'test-config',
      );

    it.each([
      // Scoped routes
      {
        url: 'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/my/path/to/file.yaml',
        config: createConfig(),
        response: expect.objectContaining({
          url: 'https://gitlab.com/api/v4/projects/groupA%2Fteams%2FteamA%2FsubgroupA%2FrepoA/repository/files/my%2Fpath%2Fto%2Ffile.yaml/raw?ref=branch',
        }),
      },
      {
        url: 'https://gitlab.example.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/my/path/to/file.yaml',
        config: createConfig('0123456789'),
        response: expect.objectContaining({
          url: 'https://gitlab.example.com/api/v4/projects/groupA%2Fteams%2FteamA%2FsubgroupA%2FrepoA/repository/files/my%2Fpath%2Fto%2Ffile.yaml/raw?ref=branch',
          headers: expect.objectContaining({
            authorization: 'Bearer 0123456789',
          }),
        }),
      },
      {
        url: 'https://gitlab.com/groupA/teams/teamA/repoA/-/blob/branch/my/path/to/file.yaml', // Repo not in subgroup
        config: createConfig(),
        response: expect.objectContaining({
          url: 'https://gitlab.com/api/v4/projects/groupA%2Fteams%2FteamA%2FrepoA/repository/files/my%2Fpath%2Fto%2Ffile.yaml/raw?ref=branch',
        }),
      },

      // The GitLab discovery provider knows the branch and escapes its slash.
      {
        url: 'https://gitlab.com/groupA/teams/teamA/repoA/-/blob/feature%2F1234/catalog-info.yaml',
        config: createConfig(),
        response: expect.objectContaining({
          url: 'https://gitlab.com/api/v4/projects/groupA%2Fteams%2FteamA%2FrepoA/repository/files/catalog-info.yaml/raw?ref=feature%2F1234',
        }),
      },

      // Unscoped route
      {
        url: 'https://gitlab.example.com/a/b/blob/master/c.yaml',
        config: createConfig(),
        response: expect.objectContaining({
          url: 'https://gitlab.example.com/api/v4/projects/a%2Fb/repository/files/c.yaml/raw?ref=master',
        }),
      },
    ])('should handle happy path %#', async ({ url, config, response }) => {
      const [{ reader }] = GitlabUrlReader.factory({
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
        url: '',
        config: createConfig(''),
        error:
          "Invalid type in config for key 'integrations.gitlab[0].token' in 'test-config', got empty-string, wanted string",
      },
    ])('should handle error path %#', async ({ url, config, error }) => {
      await expect(async () => {
        const [{ reader }] = GitlabUrlReader.factory({
          config,
          logger,
          treeResponseFactory,
        });
        await reader.readUrl(url);
      }).rejects.toThrow(error);
    });
  });

  describe('readUrl', () => {
    const [{ reader }] = GitlabUrlReader.factory({
      config: new ConfigReader({}),
      logger,
      treeResponseFactory,
    });

    it('should throw NotModified on HTTP 304 from etag', async () => {
      worker.use(
        http.get('*', ({ request }) => {
          expect(request.headers.get('If-None-Match')).toBe('999');
          return new HttpResponse(null, { status: 304 });
        }),
      );

      await expect(
        reader.readUrl!(
          'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/my/path/to/file.yaml',
          {
            etag: '999',
          },
        ),
      ).rejects.toThrow(NotModifiedError);
    });

    it('should throw NotModified on HTTP 304 from lastModifiedAt', async () => {
      worker.use(
        http.get('*', ({ request }) => {
          expect(request.headers.get('If-Modified-Since')).toBe(
            new Date('2019 12 31 23:59:59 GMT').toUTCString(),
          );
          return new HttpResponse(null, { status: 304 });
        }),
      );

      await expect(
        reader.readUrl!(
          'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/my/path/to/file.yaml',
          {
            lastModifiedAfter: new Date('2019 12 31 23:59:59 GMT'),
          },
        ),
      ).rejects.toThrow(NotModifiedError);
    });

    it('should return etag and last-modified in response', async () => {
      worker.use(
        http.get('*', () => {
          return new HttpResponse('foo', {
            status: 200,
            headers: {
              ETag: '999',
              'Last-Modified': new Date('2020 01 01 00:0:00 GMT').toUTCString(),
            },
          });
        }),
      );

      const result = await reader.readUrl!(
        'https://gitlab.com/groupA/teams/teamA/subgroupA/repoA/-/blob/branch/my/path/to/file.yaml',
      );
      expect(result.etag).toBe('999');
      expect(result.lastModifiedAt).toEqual(new Date('2020 01 01 00:0:00 GMT'));
      const content = await result.buffer();
      expect(content.toString()).toBe('foo');
    });

    it('should return the file when using a user token', async () => {
      worker.use(
        http.get('*', () => {
          return new HttpResponse('foo');
        }),
      );
      const result = await reader.readUrl(
        'https://gitlab.com/user/project/-/blob/branch/my/path/to/file.yaml',
        { token: 'gl-user-token' },
      );
      const content = await result.buffer();
      expect(content.toString()).toBe('foo');
    });
  });

  describe('readTree', () => {
    const archiveBuffer = fs.readFileSync(
      path.resolve(__dirname, '__fixtures__/gitlab-archive.tar.gz'),
    );

    let projectGitlabApiResponse: any;
    let commitsGitlabApiResponse: any;
    let specificPathCommitsGitlabApiResponse: any;

    beforeEach(() => {
      projectGitlabApiResponse = {
        id: 11111111,
        default_branch: 'main',
      };

      commitsGitlabApiResponse = [
        {
          id: 'sha123abc',
        },
      ];

      specificPathCommitsGitlabApiResponse = [
        {
          id: 'sha456def',
        },
      ];

      const projectNames = ['backstage%2Fmock', 'user%2Fproject'];
      projectNames.forEach(projectName => {
        worker.use(
          http.get(
            `https://gitlab.com/api/v4/projects/${projectName}/repository/archive`,
            () =>
              new HttpResponse(new Uint8Array(archiveBuffer), {
                status: 200,
                headers: {
                  'Content-Type': 'application/zip',
                  'content-disposition':
                    'attachment; filename="mock-main-sha123abc.zip"',
                },
              }),
          ),
          http.get(`https://gitlab.com/api/v4/projects/${projectName}`, () =>
            HttpResponse.json(projectGitlabApiResponse, {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            }),
          ),
          http.get(
            `https://gitlab.com/api/v4/projects/${projectName}/repository/commits`,
            ({ request }) => {
              const refName = new URL(request.url).searchParams.get('ref_name');
              if (refName === 'main') {
                const filepath = new URL(request.url).searchParams.get('path');
                if (filepath === 'testFilepath') {
                  return HttpResponse.json(
                    specificPathCommitsGitlabApiResponse,
                    {
                      status: 200,
                      headers: { 'Content-Type': 'application/json' },
                    },
                  );
                }
                return HttpResponse.json(commitsGitlabApiResponse, {
                  status: 200,
                  headers: { 'Content-Type': 'application/json' },
                });
              }
              if (refName === 'branchDoesNotExist') {
                return new HttpResponse(null, { status: 404 });
              }
              return new HttpResponse(null);
            },
          ),
          http.get(
            `https://gitlab.mycompany.com/api/v4/projects/${projectName}`,
            () =>
              HttpResponse.json(projectGitlabApiResponse, {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
              }),
          ),
          http.get(
            `https://gitlab.mycompany.com/api/v4/projects/${projectName}/repository/commits`,
            ({ request }) => {
              const refName = new URL(request.url).searchParams.get('ref_name');
              if (refName === 'main') {
                const filepath = new URL(request.url).searchParams.get('path');
                if (filepath === 'testFilepath') {
                  return HttpResponse.json(
                    specificPathCommitsGitlabApiResponse,
                    {
                      status: 200,
                      headers: { 'Content-Type': 'application/json' },
                    },
                  );
                }
                return HttpResponse.json(commitsGitlabApiResponse, {
                  status: 200,
                  headers: { 'Content-Type': 'application/json' },
                });
              }
              return new HttpResponse(null);
            },
          ),
          http.get(
            `https://gitlab.mycompany.com/api/v4/projects/${projectName}/repository/archive`,
            () =>
              new HttpResponse(new Uint8Array(archiveBuffer), {
                status: 200,
                headers: {
                  'Content-Type': 'application/zip',
                  'content-disposition':
                    'attachment; filename="mock-main-sha123abc.zip"',
                },
              }),
          ),
        );
      });
    });

    it('returns the wanted files from an archive', async () => {
      const response = await gitlabProcessor.readTree(
        'https://gitlab.com/backstage/mock/tree/main',
      );

      const files = await response.files();
      expect(files.length).toBe(2);

      const indexMarkdownFile = await files[0].content();
      const mkDocsFile = await files[1].content();

      expect(mkDocsFile.toString()).toBe('site_name: Test\n');
      expect(indexMarkdownFile.toString()).toBe('# Test\n');
    });

    it('reads tree and blob locations with an encoded slash in the branch', async () => {
      const requests: string[] = [];
      worker.use(
        http.get(
          'https://gitlab.com/api/v4/projects/backstage%2Fmock/repository/commits',
          ({ request }) => {
            const params = new URL(request.url).searchParams;
            requests.push(
              `commits:${params.get('ref_name')}:${params.get('path')}`,
            );
            return HttpResponse.json([{ id: 'sha123abc' }]);
          },
        ),
        http.get(
          'https://gitlab.com/api/v4/projects/backstage%2Fmock/repository/archive',
          ({ request }) => {
            const params = new URL(request.url).searchParams;
            requests.push(`archive:${params.get('sha')}:${params.get('path')}`);
            return new HttpResponse(new Uint8Array(archiveBuffer), {
              headers: {
                'content-disposition':
                  'attachment; filename="mock-main-sha123abc.zip"',
              },
            });
          },
        ),
      );
      for (const kind of ['tree', 'blob']) {
        const result = await gitlabProcessor.readTree(
          `https://gitlab.com/backstage/mock/-/${kind}/feature%2F1234/docs`,
        );
        expect((await result.files()).map(file => file.path)).toEqual([
          'index.md',
        ]);
      }
      const root = await gitlabProcessor.readTree(
        'https://gitlab.com/backstage/mock/-/tree/feature%2F1234/',
      );
      expect((await root.files()).map(file => file.path)).toEqual([
        'docs/index.md',
        'mkdocs.yml',
      ]);
      expect(requests).toEqual([
        'commits:feature/1234:docs',
        'archive:feature/1234:docs',
        'commits:feature/1234:docs',
        'archive:feature/1234:docs',
        'commits:feature/1234:null',
        'archive:feature/1234:null',
      ]);
    });

    it('creates a directory with the wanted files', async () => {
      const response = await gitlabProcessor.readTree(
        'https://gitlab.com/backstage/mock',
      );

      const dir = await response.dir({ targetDir: mockDir.path });

      await expect(
        fs.readFile(path.join(dir, 'mkdocs.yml'), 'utf8'),
      ).resolves.toBe('site_name: Test\n');
      await expect(
        fs.readFile(path.join(dir, 'docs', 'index.md'), 'utf8'),
      ).resolves.toBe('# Test\n');
    });

    it('returns the wanted files from hosted gitlab', async () => {
      worker.use(
        http.get(
          'https://gitlab.mycompany.com/backstage/mock/-/archive/main.tar.gz',
          () =>
            new HttpResponse(new Uint8Array(archiveBuffer), {
              status: 200,
              headers: {
                'Content-Type': 'application/zip',
                'content-disposition':
                  'attachment; filename="mock-main-sha123abc.zip"',
              },
            }),
        ),
      );

      const response = await hostedGitlabProcessor.readTree(
        'https://gitlab.mycompany.com/backstage/mock/tree/main/docs',
      );

      const files = await response.files();

      expect(files.length).toBe(1);
      const indexMarkdownFile = await files[0].content();

      expect(indexMarkdownFile.toString()).toBe('# Test\n');
    });

    it('returns the wanted files from an archive with a subpath', async () => {
      const response = await gitlabProcessor.readTree(
        'https://gitlab.com/backstage/mock/tree/main/docs',
      );

      const files = await response.files();

      expect(files.length).toBe(1);
      const indexMarkdownFile = await files[0].content();

      expect(indexMarkdownFile.toString()).toBe('# Test\n');
    });

    it('creates a directory with the wanted files with subpath', async () => {
      const response = await gitlabProcessor.readTree(
        'https://gitlab.com/backstage/mock/tree/main/docs',
      );

      const dir = await response.dir({ targetDir: mockDir.path });

      await expect(
        fs.readFile(path.join(dir, 'index.md'), 'utf8'),
      ).resolves.toBe('# Test\n');
    });

    it('throws a NotModifiedError when given a etag in options matching last commit', async () => {
      const fnGitlab = async () => {
        await gitlabProcessor.readTree('https://gitlab.com/backstage/mock', {
          etag: 'sha123abc',
        });
      };

      const fnHostedGitlab = async () => {
        await hostedGitlabProcessor.readTree(
          'https://gitlab.mycompany.com/backstage/mock',
          {
            etag: 'sha123abc',
          },
        );
      };

      await expect(fnGitlab).rejects.toThrow(NotModifiedError);
      await expect(fnHostedGitlab).rejects.toThrow(NotModifiedError);
    });

    it('throws a NotModifiedError when given a etag in options matching last commit affecting specified filepath', async () => {
      const fnGitlab = async () => {
        await gitlabProcessor.readTree(
          'https://gitlab.com/backstage/mock/blob/main/testFilepath',
          {
            etag: 'sha456def',
          },
        );
      };

      const fnHostedGitlab = async () => {
        await hostedGitlabProcessor.readTree(
          'https://gitlab.mycompany.com/backstage/mock/blob/main/testFilepath',
          {
            etag: 'sha456def',
          },
        );
      };

      await expect(fnGitlab).rejects.toThrow(NotModifiedError);
      await expect(fnHostedGitlab).rejects.toThrow(NotModifiedError);
    });

    it('should not throw error when given an outdated etag in options', async () => {
      const response = await gitlabProcessor.readTree(
        'https://gitlab.com/backstage/mock/tree/main',
        {
          etag: 'outdatedsha123abc',
        },
      );
      expect((await response.files()).length).toBe(2);
    });

    it('should detect the default branch', async () => {
      const response = await gitlabProcessor.readTree(
        'https://gitlab.com/backstage/mock',
      );
      expect((await response.files()).length).toBe(2);
    });

    it('should throw error on missing branch', async () => {
      const fnGitlab = async () => {
        await gitlabProcessor.readTree(
          'https://gitlab.com/backstage/mock/tree/branchDoesNotExist',
        );
      };
      await expect(fnGitlab).rejects.toThrow(NotFoundError);
    });

    it('should gracefully handle no matching commits', async () => {
      commitsGitlabApiResponse = [];

      const response = await gitlabProcessor.readTree(
        'https://gitlab.com/backstage/mock/tree/main',
      );

      const files = await response.files();
      expect(files.length).toBe(2);

      const indexMarkdownFile = await files[0].content();
      const mkDocsFile = await files[1].content();

      expect(mkDocsFile.toString()).toBe('site_name: Test\n');
      expect(indexMarkdownFile.toString()).toBe('# Test\n');
    });

    it('should return the file when using a user token', async () => {
      const response = await gitlabProcessor.readTree(
        'https://gitlab.com/user/project/tree/main',
        { token: 'gl-user-token' },
      );

      const files = await response.files();
      expect(files.length).toBe(2);
    });
  });

  describe('search', () => {
    const archiveBuffer = fs.readFileSync(
      path.resolve(__dirname, '__fixtures__/gitlab-archive.tar.gz'),
    );

    const archiveSubPathBuffer = fs.readFileSync(
      path.resolve(__dirname, '__fixtures__/gitlab-subpath-archive.tar.gz'),
    );

    const projectGitlabApiResponse = {
      id: 11111111,
      default_branch: 'main',
    };

    const commitsGitlabApiResponse = [
      {
        id: 'sha123abc',
      },
    ];
    const commitsOfSubPathGitlabApiResponse = [
      {
        id: 'sha456abc',
      },
    ];

    beforeEach(() => {
      worker.use(
        http.get(
          'https://gitlab.com/api/v4/projects/backstage%2Fmock/repository/archive',
          ({ request }) => {
            const filepath = new URL(request.url).searchParams.get('path');
            let filename = 'mock-main-sha123abc.zip';
            let body = archiveBuffer;
            if (filepath === 'docs') {
              filename = 'gitlab-subpath-archive.tar.gz';
              body = archiveSubPathBuffer;
            }
            return new HttpResponse(new Uint8Array(body), {
              status: 200,
              headers: {
                'Content-Type': 'application/zip',
                'content-disposition': `attachment; filename="${filename}"`,
              },
            });
          },
        ),
        http.get('https://gitlab.com/api/v4/projects/backstage%2Fmock', () =>
          HttpResponse.json(projectGitlabApiResponse, {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        ),
        http.get(
          'https://gitlab.com/api/v4/projects/backstage%2Fmock/repository/commits',
          ({ request }) => {
            const refName = new URL(request.url).searchParams.get('ref_name');
            if (refName === 'main') {
              const filepath = new URL(request.url).searchParams.get('path');
              if (filepath === 'docs') {
                return HttpResponse.json(commitsOfSubPathGitlabApiResponse, {
                  status: 200,
                  headers: { 'Content-Type': 'application/json' },
                });
              }
              return HttpResponse.json(commitsGitlabApiResponse, {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
              });
            }
            return new HttpResponse(null);
          },
        ),
      );
    });

    it('searches a glob on a branch with an encoded slash', async () => {
      const refs: string[] = [];
      worker.use(
        http.get(
          'https://gitlab.com/api/v4/projects/backstage%2Fmock/repository/commits',
          ({ request }) => {
            const params = new URL(request.url).searchParams;
            refs.push(`${params.get('ref_name')}:${params.get('path')}`);
            return HttpResponse.json(commitsOfSubPathGitlabApiResponse);
          },
        ),
      );
      const result = await gitlabProcessor.search(
        'https://gitlab.com/backstage/mock/-/tree/feature%2F1234/docs/**/index.*',
      );
      expect(refs).toEqual(['feature/1234:docs']);
      expect(result.files).toHaveLength(1);
      expect(result.files[0].url).toBe(
        'https://gitlab.com/backstage/mock/-/tree/feature%2F1234/docs/index.md',
      );
      expect((await result.files[0].content()).toString()).toBe(
        '# Test Subpath\n',
      );
    });

    it.each(['docs%2F..%2F..%2Fother', 'docs%2F..%2F..%2F..%2F..%2Fother'])(
      'rejects traversal in a decoded path: %s',
      async encodedPath => {
        const refs: string[] = [];
        worker.use(
          http.get(
            'https://gitlab.com/api/v4/projects/backstage%2Fmock/repository/commits',
            ({ request }) => {
              refs.push(
                new URL(request.url).searchParams.get('ref_name') ?? '',
              );
              return HttpResponse.json(commitsOfSubPathGitlabApiResponse);
            },
          ),
        );

        await expect(
          gitlabProcessor.search(
            `https://gitlab.com/backstage/mock/-/tree/feature%2F1234/${encodedPath}/**/*.md`,
          ),
        ).rejects.toThrow('Invalid GitLab search path');
        expect(refs).toEqual([]);
      },
    );

    it('keeps percent-encoded dot segments inside the requested path', async () => {
      const paths: string[] = [];
      worker.use(
        http.get(
          'https://gitlab.com/api/v4/projects/backstage%2Fmock/repository/commits',
          ({ request }) => {
            const params = new URL(request.url).searchParams;
            paths.push(`${params.get('ref_name')}:${params.get('path')}`);
            return HttpResponse.json(commitsOfSubPathGitlabApiResponse);
          },
        ),
      );

      await gitlabProcessor.search(
        'https://gitlab.com/backstage/mock/-/tree/feature%2F1234/docs%2F%252e%252e%2Fother/**/*.md',
      );
      expect(paths).toEqual(['feature/1234:docs/%2e%2e/other']);
    });

    it('searches an encoded directory on a slash-containing branch', async () => {
      const paths: string[] = [];
      worker.use(
        http.get(
          'https://gitlab.com/api/v4/projects/backstage%2Fmock/repository/commits',
          ({ request }) => {
            const params = new URL(request.url).searchParams;
            paths.push(`${params.get('ref_name')}:${params.get('path')}`);
            return HttpResponse.json(commitsOfSubPathGitlabApiResponse);
          },
        ),
      );
      const result = await gitlabProcessor.search(
        'https://gitlab.com/backstage/mock/-/tree/feature%2F1234/do%63s/**/*.md',
      );
      expect(paths).toEqual(['feature/1234:docs']);
      expect(result.files.map(file => file.url)).toEqual([
        'https://gitlab.com/backstage/mock/-/tree/feature%2F1234/docs/index.md',
      ]);
    });

    it('works when there are multiple globs', async () => {
      const result = await gitlabProcessor.search(
        'https://gitlab.com/backstage/mock/tree/main/**/docs/**/index.*',
      );
      expect(result.etag).toBe('sha123abc');
      expect(result.files.length).toBe(1);
      expect(result.files[0].url).toBe(
        'https://gitlab.com/backstage/mock/tree/main/docs/index.md',
      );
    });

    it('works for the naive case', async () => {
      const result = await gitlabProcessor.search(
        'https://gitlab.com/backstage/mock/tree/main/**/index.*',
      );
      expect(result.etag).toBe('sha123abc');
      expect(result.files.length).toBe(1);
      expect(result.files[0].url).toBe(
        'https://gitlab.com/backstage/mock/tree/main/docs/index.md',
      );
      await expect(result.files[0].content()).resolves.toEqual(
        Buffer.from('# Test\n'),
      );
    });

    it('load only relevant path', async () => {
      const result = await gitlabProcessor.search(
        'https://gitlab.com/backstage/mock/tree/main/docs/**/index.*',
      );

      expect(result.etag).toBe('sha456abc');
      expect(result.files.length).toBe(1);
      expect(result.files[0].url).toBe(
        'https://gitlab.com/backstage/mock/tree/main/docs/index.md',
      );
      await expect(result.files[0].content()).resolves.toEqual(
        Buffer.from('# Test Subpath\n'),
      );
    });

    it('throws NotModifiedError when same etag', async () => {
      await expect(
        gitlabProcessor.search(
          'https://gitlab.com/backstage/mock/tree/main/**/index.*',
          { etag: 'sha123abc' },
        ),
      ).rejects.toThrow(NotModifiedError);
    });

    it('returns a single file for exact urls', async () => {
      gitlabProcessor.readUrl = jest.fn().mockResolvedValue({
        buffer: async () => Buffer.from('content'),
        etag: 'etag',
      } as UrlReaderServiceReadUrlResponse);
      const data = await gitlabProcessor.search(
        'https://github.com/backstage/mock/tree/main/o',
      );
      expect(gitlabProcessor.readUrl).toHaveBeenCalledTimes(1);
      expect(data.etag).toBe('etag');
      expect(data.files.length).toBe(1);
      expect(data.files[0].url).toBe(
        'https://github.com/backstage/mock/tree/main/o',
      );
      expect((await data.files[0].content()).toString()).toEqual('content');
    });
  });

  describe('getGitlabFetchUrl', () => {
    it('should fall back to getGitLabFileFetchUrl for blob urls', async () => {
      await expect(
        (gitlabProcessor as any).getGitlabFetchUrl(
          'https://gitlab.com/group/subgroup/project/-/blob/branch/my/path/to/file.yaml',
        ),
      ).resolves.toEqual(
        'https://gitlab.com/api/v4/projects/group%2Fsubgroup%2Fproject/repository/files/my%2Fpath%2Fto%2Ffile.yaml/raw?ref=branch',
      );
    });
    it('should work for job artifact urls', async () => {
      await expect(
        (gitlabProcessor as any).getGitlabFetchUrl(
          'https://gitlab.com/group/subgroup/project/-/jobs/artifacts/branch/raw/my/path/to/file.yaml?job=myJob',
        ),
      ).resolves.toEqual(
        'https://gitlab.com/api/v4/projects/group%2Fsubgroup%2Fproject/jobs/artifacts/branch/raw/my/path/to/file.yaml?job=myJob',
      );
    });
    it('should fail on unfamiliar or non-Gitlab urls', async () => {
      await expect(
        (gitlabProcessor as any).getGitlabFetchUrl(
          'https://gitlab.com/some/random/endpoint',
        ),
      ).rejects.toThrow(
        'Failed extracting project path from /some/random/endpoint. Url path must include /blob/.',
      );
    });
    it('should resolve the project path using a user token', async () => {
      await expect(
        (gitlabProcessor as any).getGitlabFetchUrl(
          'https://gitlab.com/user/project/-/blob/branch/my/path/to/file.yaml',
          'gl-user-token',
        ),
      ).resolves.toEqual(
        'https://gitlab.com/api/v4/projects/user%2Fproject/repository/files/my%2Fpath%2Fto%2Ffile.yaml/raw?ref=branch',
      );
    });
  });

  describe('getGitlabArtifactFetchUrl', () => {
    it('should reject urls that are not for the job artifacts API', () => {
      expect(() =>
        (gitlabProcessor as any).getGitlabArtifactFetchUrl(
          new URL('https://gitlab.com/some/url'),
        ),
      ).toThrow('Unable to process url as an GitLab artifact');
    });
    it('should work for job artifact urls', async () => {
      await expect(
        (gitlabProcessor as any).getGitlabArtifactFetchUrl(
          new URL(
            'https://gitlab.com/group/subgroup/project/-/jobs/artifacts/branch/raw/my/path/to/file.yaml?job=myJob',
          ),
        ),
      ).resolves.toEqual(
        new URL(
          'https://gitlab.com/api/v4/projects/group%2Fsubgroup%2Fproject/jobs/artifacts/branch/raw/my/path/to/file.yaml?job=myJob',
        ),
      );
    });
    it('should work for job artifact urls with any project path', async () => {
      await expect(
        (gitlabProcessor as any).getGitlabArtifactFetchUrl(
          new URL(
            'https://gitlab.com/groupA/subgroup/project/-/jobs/artifacts/branch/raw/my/path/to/file.yaml?job=myJob',
          ),
        ),
      ).resolves.toEqual(
        new URL(
          'https://gitlab.com/api/v4/projects/groupA%2Fsubgroup%2Fproject/jobs/artifacts/branch/raw/my/path/to/file.yaml?job=myJob',
        ),
      );
    });
    it('should resolve the project path using a user token', async () => {
      await expect(
        (gitlabProcessor as any).getGitlabArtifactFetchUrl(
          new URL(
            'https://gitlab.com/user/project/-/jobs/artifacts/branch/raw/my/path/to/file.yaml?job=myJob',
          ),
          'gl-user-token',
        ),
      ).resolves.toEqual(
        new URL(
          'https://gitlab.com/api/v4/projects/user%2Fproject/jobs/artifacts/branch/raw/my/path/to/file.yaml?job=myJob',
        ),
      );
    });
  });

  describe('with a configured relative path', () => {
    const archiveBuffer = fs.readFileSync(
      path.resolve(__dirname, '__fixtures__/gitlab-archive.tar.gz'),
    );

    afterEach(() => jest.restoreAllMocks());

    it('reads blob URLs with the configured segment in the project path', async () => {
      worker.use(
        http.get(
          'https://gitlab.mycompany.com/gitlab/api/v4/projects/group%2Fgitlab-project/repository/files/file.yaml/raw',
          ({ request }) => {
            expect(request.headers.get('authorization')).toBe(
              'Bearer gl-dummy-token',
            );
            return new HttpResponse('content');
          },
        ),
      );

      const response = await relativePathGitlabProcessor.readUrl(
        'https://gitlab.mycompany.com/gitlab/group/gitlab-project/-/blob/main/file.yaml',
      );

      await expect(response.buffer()).resolves.toEqual(Buffer.from('content'));
    });

    it('reads tree URLs with the configured segment in the project path', async () => {
      const projectPath = 'group%2Fgitlab-project';
      worker.use(
        http.get(
          `https://gitlab.mycompany.com/gitlab/api/v4/projects/${projectPath}`,
          () => HttpResponse.json({ default_branch: 'main' }),
        ),
        http.get(
          `https://gitlab.mycompany.com/gitlab/api/v4/projects/${projectPath}/repository/commits`,
          () => HttpResponse.json([{ id: 'sha123abc' }]),
        ),
        http.get(
          `https://gitlab.mycompany.com/gitlab/api/v4/projects/${projectPath}/repository/archive`,
          () =>
            new HttpResponse(new Uint8Array(archiveBuffer), {
              status: 200,
              headers: {
                'Content-Type': 'application/zip',
                'content-disposition':
                  'attachment; filename="mock-main-sha123abc.zip"',
              },
            }),
        ),
      );

      const response = await relativePathGitlabProcessor.readTree(
        'https://gitlab.mycompany.com/gitlab/group/gitlab-project/tree/main',
      );

      await expect(response.files()).resolves.toHaveLength(2);
    });

    it('reads an encoded slash branch on a GitLab installation with a relative path', async () => {
      const projectPath = 'group%2Fgitlab-project';
      const refs: string[] = [];
      worker.use(
        http.get(
          `https://gitlab.mycompany.com/gitlab/api/v4/projects/${projectPath}`,
          () => HttpResponse.json({ default_branch: 'main' }),
        ),
        http.get(
          `https://gitlab.mycompany.com/gitlab/api/v4/projects/${projectPath}/repository/commits`,
          ({ request }) => {
            const params = new URL(request.url).searchParams;
            refs.push(`${params.get('ref_name')}:${params.get('path')}`);
            return HttpResponse.json([{ id: 'sha123abc' }]);
          },
        ),
        http.get(
          `https://gitlab.mycompany.com/gitlab/api/v4/projects/${projectPath}/repository/archive`,
          ({ request }) => {
            const params = new URL(request.url).searchParams;
            refs.push(`${params.get('sha')}:${params.get('path')}`);
            return new HttpResponse(new Uint8Array(archiveBuffer), {
              headers: {
                'content-disposition':
                  'attachment; filename="mock-main-sha123abc.zip"',
              },
            });
          },
        ),
      );
      const result = await relativePathGitlabProcessor.readTree(
        'https://gitlab.mycompany.com/gitlab/group/gitlab-project/-/tree/feature%2F1234/docs',
      );
      expect((await result.files()).map(file => file.path)).toEqual([
        'index.md',
      ]);
      expect(refs).toEqual(['feature/1234:docs', 'feature/1234:docs']);
    });

    it('reads artifact URLs with the configured segment in the project path', async () => {
      worker.use(
        http.get(
          'https://gitlab.mycompany.com/gitlab/api/v4/projects/group%2Fgitlab-project/jobs/artifacts/main/raw/file.yaml',
          ({ request }) => {
            expect(request.headers.get('authorization')).toBe(
              'Bearer gl-dummy-token',
            );
            return new HttpResponse('artifact');
          },
        ),
      );

      const response = await relativePathGitlabProcessor.readUrl(
        'https://gitlab.mycompany.com/gitlab/group/gitlab-project/-/jobs/artifacts/main/raw/file.yaml?job=build',
      );

      await expect(response.buffer()).resolves.toEqual(Buffer.from('artifact'));
    });

    it.each([
      [
        'blob URL with the configured segment in the middle',
        () =>
          relativePathGitlabProcessor.readUrl(
            'https://gitlab.mycompany.com/group/gitlab/project/-/blob/main/file.yaml',
          ),
      ],
      [
        'tree URL with the configured segment in the middle',
        () =>
          relativePathGitlabProcessor.readTree(
            'https://gitlab.mycompany.com/group/gitlab/project/tree/main',
          ),
      ],
      [
        'artifact URL with a lookalike prefix',
        () =>
          relativePathGitlabProcessor.readUrl(
            'https://gitlab.mycompany.com/gitlabsecret/group/project/-/jobs/artifacts/main/raw/file.yaml?job=build',
          ),
      ],
    ])('rejects %s before fetching', async (_, read) => {
      const fetchSpy = jest.spyOn(relativePathGitlabIntegration, 'fetch');

      await expect(read()).rejects.toThrow(
        'Url path must start with /gitlab/.',
      );
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  });
});
