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
  BitbucketCloudIntegration,
  readBitbucketCloudIntegrationConfig,
} from '@backstage/integration';
import {
  createMockDirectory,
  registerMswTestHooks,
} from '@backstage/backend-test-utils';
import fs from 'fs-extra';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import path from 'node:path';
import { NotModifiedError } from '@backstage/errors';
import { BitbucketCloudUrlReader } from './BitbucketCloudUrlReader';
import { DefaultReadTreeResponseFactory } from './tree';
import getRawBody from 'raw-body';

const mockDir = createMockDirectory({ mockOsTmpDir: true });

const treeResponseFactory = DefaultReadTreeResponseFactory.create({
  config: new ConfigReader({}),
});

const reader = new BitbucketCloudUrlReader(
  new BitbucketCloudIntegration(
    readBitbucketCloudIntegrationConfig(
      new ConfigReader({
        host: 'bitbucket.org',
        apiBaseUrl: 'https://api.bitbucket.org/2.0',
        username: 'username',
        appPassword: 'password',
      }),
    ),
  ),
  { treeResponseFactory },
);

describe('BitbucketCloudUrlReader', () => {
  beforeEach(mockDir.clear);

  const worker = setupServer();
  registerMswTestHooks(worker);

  describe('readUrl', () => {
    it('should be able to readUrl via buffer without ETag', async () => {
      worker.use(
        http.get(
          'https://api.bitbucket.org/2.0/repositories/backstage-verification/test-template/src/master/template.yaml',
          ({ request }) => {
            expect(request.headers.get('If-None-Match')).toBeNull();
            return new HttpResponse('foo', {
              status: 200,
              headers: { ETag: 'etag-value' },
            });
          },
        ),
      );

      const result = await reader.readUrl(
        'https://bitbucket.org/backstage-verification/test-template/src/master/template.yaml',
      );
      const buffer = await result.buffer();
      expect(buffer.toString()).toBe('foo');
    });

    it('should be able to readUrl via stream without ETag', async () => {
      worker.use(
        http.get(
          'https://api.bitbucket.org/2.0/repositories/backstage-verification/test-template/src/master/template.yaml',
          ({ request }) => {
            expect(request.headers.get('If-None-Match')).toBeNull();
            return new HttpResponse('foo', {
              status: 200,
              headers: { ETag: 'etag-value' },
            });
          },
        ),
      );

      const result = await reader.readUrl(
        'https://bitbucket.org/backstage-verification/test-template/src/master/template.yaml',
      );
      const fromStream = await getRawBody(result.stream!());
      expect(fromStream.toString()).toBe('foo');
    });

    it('should be able to readUrl with matching ETag', async () => {
      worker.use(
        http.get(
          'https://api.bitbucket.org/2.0/repositories/backstage-verification/test-template/src/master/template.yaml',
          ({ request }) => {
            expect(request.headers.get('If-None-Match')).toBe(
              'matching-etag-value',
            );
            return new HttpResponse(null, { status: 304 });
          },
        ),
      );

      await expect(
        reader.readUrl(
          'https://bitbucket.org/backstage-verification/test-template/src/master/template.yaml',
          { etag: 'matching-etag-value' },
        ),
      ).rejects.toThrow(NotModifiedError);
    });

    it('should be able to readUrl without matching ETag', async () => {
      worker.use(
        http.get(
          'https://api.bitbucket.org/2.0/repositories/backstage-verification/test-template/src/master/template.yaml',
          ({ request }) => {
            expect(request.headers.get('If-None-Match')).toBe(
              'previous-etag-value',
            );
            return new HttpResponse('foo', {
              status: 200,
              headers: { ETag: 'new-etag-value' },
            });
          },
        ),
      );

      const result = await reader.readUrl(
        'https://bitbucket.org/backstage-verification/test-template/src/master/template.yaml',
        { etag: 'previous-etag-value' },
      );
      const buffer = await result.buffer();
      expect(buffer.toString()).toBe('foo');
      expect(result.etag).toBe('new-etag-value');
    });

    it('should be able to readUrl via buffer without If-Modified-Since', async () => {
      worker.use(
        http.get(
          'https://api.bitbucket.org/2.0/repositories/backstage-verification/test-template/src/master/template.yaml',
          ({ request }) => {
            expect(request.headers.get('If-None-Match')).toBeNull();
            return new HttpResponse('foo', {
              status: 200,
              headers: {
                ETag: 'etag-value',
                'Last-Modified': new Date('2020-01-01T00:00:00Z').toUTCString(),
              },
            });
          },
        ),
      );

      const result = await reader.readUrl(
        'https://bitbucket.org/backstage-verification/test-template/src/master/template.yaml',
      );
      const buffer = await result.buffer();
      expect(result.lastModifiedAt).toEqual(new Date('2020-01-01T00:00:00Z'));
      expect(buffer.toString()).toBe('foo');
    });

    it('should be throw not modified when If-Modified-Since returns a 304', async () => {
      worker.use(
        http.get(
          'https://api.bitbucket.org/2.0/repositories/backstage-verification/test-template/src/master/template.yaml',
          ({ request }) => {
            expect(request.headers.get('If-Modified-Since')).toBe(
              new Date('1999 12 31 23:59:59 GMT').toUTCString(),
            );
            return new HttpResponse(null, { status: 304 });
          },
        ),
      );

      await expect(
        reader.readUrl(
          'https://bitbucket.org/backstage-verification/test-template/src/master/template.yaml',
          { lastModifiedAfter: new Date('1999 12 31 23:59:59 GMT') },
        ),
      ).rejects.toThrow(NotModifiedError);
    });

    it('should be able to readUrl when If-Modified-Since is before Last-Modified', async () => {
      worker.use(
        http.get(
          'https://api.bitbucket.org/2.0/repositories/backstage-verification/test-template/src/master/template.yaml',
          ({ request }) => {
            expect(request.headers.get('If-Modified-Since')).toBe(
              new Date('1999 12 31 23:59:59 GMT').toUTCString(),
            );
            return new HttpResponse('foo', {
              status: 200,
              headers: {
                'Last-Modified': new Date('2020-01-01T00:00:00Z').toUTCString(),
              },
            });
          },
        ),
      );

      const result = await reader.readUrl(
        'https://bitbucket.org/backstage-verification/test-template/src/master/template.yaml',
        { lastModifiedAfter: new Date('1999 12 31 23:59:59 GMT') },
      );
      const buffer = await result.buffer();
      expect(buffer.toString()).toBe('foo');
      expect(result.lastModifiedAt).toEqual(new Date('2020-01-01T00:00:00Z'));
    });
  });

  describe('read', () => {
    it('rejects unknown targets', async () => {
      await expect(
        reader.readUrl('https://not.bitbucket.com/apa'),
      ).rejects.toThrow(
        'Incorrect URL: https://not.bitbucket.com/apa, Error: Invalid Bitbucket Cloud URL or file path',
      );
    });
  });

  describe('readTree', () => {
    const repoBuffer = fs.readFileSync(
      path.resolve(
        __dirname,
        '__fixtures__/bitbucket-repo-with-commit-hash.tar.gz',
      ),
    );

    beforeEach(() => {
      worker.use(
        http.get(
          'https://api.bitbucket.org/2.0/repositories/backstage/mock',
          () =>
            HttpResponse.json({
              mainbranch: {
                type: 'branch',
                name: 'master',
              },
            }),
        ),
        http.get(
          'https://bitbucket.org/backstage/mock/get/master.tar.gz',
          () =>
            new HttpResponse(new Uint8Array(repoBuffer), {
              status: 200,
              headers: {
                'Content-Type': 'application/zip',
                'content-disposition':
                  'attachment; filename=backstage-mock-12ab34cd56ef.tar.gz',
              },
            }),
        ),
        http.get(
          'https://api.bitbucket.org/2.0/repositories/backstage/mock/commits/master',
          () =>
            HttpResponse.json({
              values: [{ hash: '12ab34cd56ef78gh90ij12kl34mn56op78qr90st' }],
            }),
        ),
      );
    });

    it('returns the wanted files from an archive', async () => {
      const response = await reader.readTree(
        'https://bitbucket.org/backstage/mock/src/master',
      );

      expect(response.etag).toBe('12ab34cd56ef');

      const files = await response.files();

      expect(files.length).toBe(2);
      const mkDocsFile = await files[0].content();
      const indexMarkdownFile = await files[1].content();

      expect(indexMarkdownFile.toString()).toBe('# Test\n');
      expect(mkDocsFile.toString()).toBe('site_name: Test\n');
    });

    it('creates a directory with the wanted files', async () => {
      const response = await reader.readTree(
        'https://bitbucket.org/backstage/mock',
      );

      const dir = await response.dir({ targetDir: mockDir.path });

      await expect(
        fs.readFile(path.join(dir, 'mkdocs.yml'), 'utf8'),
      ).resolves.toBe('site_name: Test\n');
      await expect(
        fs.readFile(path.join(dir, 'docs', 'index.md'), 'utf8'),
      ).resolves.toBe('# Test\n');
    });

    it('returns the wanted files from an archive with a subpath', async () => {
      const response = await reader.readTree(
        'https://bitbucket.org/backstage/mock/src/master/docs',
      );

      expect(response.etag).toBe('12ab34cd56ef');

      const files = await response.files();

      expect(files.length).toBe(1);
      const indexMarkdownFile = await files[0].content();

      expect(indexMarkdownFile.toString()).toBe('# Test\n');
    });

    it('creates a directory with the wanted files with a subpath', async () => {
      const response = await reader.readTree(
        'https://bitbucket.org/backstage/mock/src/master/docs',
      );

      const dir = await response.dir({ targetDir: mockDir.path });

      await expect(
        fs.readFile(path.join(dir, 'index.md'), 'utf8'),
      ).resolves.toBe('# Test\n');
    });

    it('throws a NotModifiedError when given a etag in options', async () => {
      const fnBitbucket = async () => {
        await reader.readTree('https://bitbucket.org/backstage/mock', {
          etag: '12ab34cd56ef',
        });
      };

      await expect(fnBitbucket).rejects.toThrow(NotModifiedError);
    });

    it('should not throw a NotModifiedError when given an outdated etag in options', async () => {
      const response = await reader.readTree(
        'https://bitbucket.org/backstage/mock',
        { etag: 'outdatedetag123abc' },
      );

      expect(response.etag).toBe('12ab34cd56ef');
    });

    it('rejects path traversal encoded into the workspace', async () => {
      await expect(
        reader.readTree(
          'https://bitbucket.org/%252e%252e%252f%252e%252e%252fvictim/mock/browse/src',
        ),
      ).rejects.toThrow(/path traversal is not allowed/);
    });
  });

  describe('search hosted', () => {
    const repoBuffer = fs.readFileSync(
      path.resolve(
        __dirname,
        '__fixtures__/bitbucket-repo-with-commit-hash.tar.gz',
      ),
    );

    beforeEach(() => {
      worker.use(
        http.get(
          'https://api.bitbucket.org/2.0/repositories/backstage/mock',
          () =>
            HttpResponse.json({
              mainbranch: {
                type: 'branch',
                name: 'master',
              },
            }),
        ),
        http.get(
          'https://bitbucket.org/backstage/mock/get/master.tar.gz',
          () =>
            new HttpResponse(new Uint8Array(repoBuffer), {
              status: 200,
              headers: {
                'Content-Type': 'application/zip',
                'content-disposition':
                  'attachment; filename=backstage-mock-12ab34cd56ef.tar.gz',
              },
            }),
        ),
        http.get(
          'https://api.bitbucket.org/2.0/repositories/backstage/mock/commits/master',
          () =>
            HttpResponse.json({
              values: [{ hash: '12ab34cd56ef78gh90ij12kl34mn56op78qr90st' }],
            }),
        ),
      );
    });

    it('works for the naive case', async () => {
      const result = await reader.search(
        'https://bitbucket.org/backstage/mock/src/master/**/index.*',
      );
      expect(result.etag).toBe('12ab34cd56ef');
      expect(result.files.length).toBe(1);
      expect(result.files[0].url).toBe(
        'https://bitbucket.org/backstage/mock/src/master/docs/index.md',
      );
      await expect(result.files[0].content()).resolves.toEqual(
        Buffer.from('# Test\n'),
      );
    });

    it('passes the abort signal through to the tree read', async () => {
      const controller = new AbortController();
      const readTree = jest.spyOn(reader, 'readTree');
      try {
        await reader.search(
          'https://bitbucket.org/backstage/mock/src/master/**/index.*',
          { signal: controller.signal },
        );
        expect(readTree).toHaveBeenCalledWith(
          expect.any(String),
          expect.objectContaining({ signal: controller.signal }),
        );
      } finally {
        readTree.mockRestore();
      }
    });

    it('works in nested folders', async () => {
      const result = await reader.search(
        'https://bitbucket.org/backstage/mock/src/master/docs/index.*',
      );
      expect(result.etag).toBe('12ab34cd56ef');
      expect(result.files.length).toBe(1);
      expect(result.files[0].url).toBe(
        'https://bitbucket.org/backstage/mock/src/master/docs/index.md',
      );
      await expect(result.files[0].content()).resolves.toEqual(
        Buffer.from('# Test\n'),
      );
    });

    it('keeps requests on the integration host when the file path text also occurs before the url authority', async () => {
      // The tree URL must be built from the parsed URL rather than by
      // removing the file path text from the raw URL string, since that
      // would otherwise direct the archive request below at
      // other.host.invalid rather than bitbucket.org
      worker.use(
        http.get(
          'https://other.host.invalid/backstage/mock/get/master.tar.gz',
          () => new HttpResponse(null, { status: 500 }),
        ),
      );

      const result = await reader.search(
        'https://other.host.invalid*@bitbucket.org/backstage/mock/src/master/*@bitbucket.org',
      );

      expect(result.etag).toBe('12ab34cd56ef');
      expect(result.files).toHaveLength(0);
    });

    it('throws NotModifiedError when same etag', async () => {
      await expect(
        reader.search(
          'https://bitbucket.org/backstage/mock/src/master/**/index.*',
          { etag: '12ab34cd56ef' },
        ),
      ).rejects.toThrow(NotModifiedError);
    });

    it('should work for exact URLs', async () => {
      worker.use(
        http.get(
          'https://api.bitbucket.org/2.0/repositories/backstage-verification/test-template/src/master/template.yaml',
          ({ request }) => {
            expect(request.headers.get('If-None-Match')).toBeNull();
            return new HttpResponse('foo', {
              status: 200,
              headers: { ETag: 'etag-value' },
            });
          },
        ),
      );

      const result = await reader.search(
        'https://bitbucket.org/backstage-verification/test-template/src/master/template.yaml',
      );
      expect(result.etag).toBe('etag-value');
      expect(result.files.length).toBe(1);
      expect(result.files[0].url).toBe(
        'https://bitbucket.org/backstage-verification/test-template/src/master/template.yaml',
      );
      expect((await result.files[0].content()).toString()).toEqual('foo');
    });
  });
});
