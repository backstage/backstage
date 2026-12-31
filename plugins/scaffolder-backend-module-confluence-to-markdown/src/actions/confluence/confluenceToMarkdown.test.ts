/*
 * Copyright 2023 The Backstage Authors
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

import { createConfluenceToMarkdownAction } from './confluenceToMarkdown';
import { ConfigReader } from '@backstage/config';
import { ScmIntegrations } from '@backstage/integration';
import {
  createMockDirectory,
  registerMswTestHooks,
} from '@backstage/backend-test-utils';
import type { ActionContext } from '@backstage/plugin-scaffolder-node';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { createMockActionContext } from '@backstage/plugin-scaffolder-node-test-utils';
import { UrlReaderService } from '@backstage/backend-plugin-api';

describe('confluence:transform:markdown', () => {
  const baseUrl = `https://nodomain.confluence.com`;
  const worker = setupServer();
  registerMswTestHooks(worker);

  const config = new ConfigReader({
    confluence: {
      baseUrl: baseUrl,
      auth: {
        token: 'fake_token',
      },
    },
  });

  const integrations = ScmIntegrations.fromConfig(
    new ConfigReader({
      integrations: {
        github: [{ host: 'github.com', token: 'token' }],
      },
    }),
  );

  let reader: UrlReaderService;
  let mockContext: ActionContext<{
    confluenceUrls: string[];
    repoUrl: string;
  }>;

  const mockDir = createMockDirectory();
  const workspacePath = mockDir.resolve('workspace');

  beforeEach(() => {
    // Confluence Data Center and Server have no v2 API
    worker.use(
      http.get(
        `${baseUrl}/api/v2/spaces`,
        () => new HttpResponse(null, { status: 404 }),
      ),
    );
    reader = {
      readUrl: jest.fn(),
      readTree: jest.fn().mockResolvedValue({
        dir: jest.fn(),
      }),
      search: jest.fn(),
    };
    mockContext = createMockActionContext({
      input: {
        confluenceUrls: [
          'https://nodomain.confluence.com/display/testing/mkdocs',
        ],
        repoUrl:
          'https://notreal.github.com/space/backstage/blob/main/mkdocs.yml',
      },
      workspacePath,
    });
    jest.spyOn(mockContext.logger, 'info');

    mockDir.setContent({ 'workspace/mkdocs.yml': 'File contents' });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should call confluence to markdown action successfully with results array', async () => {
    const options = {
      reader,
      integrations,
      config,
    };
    const responseBody = {
      results: [
        {
          id: '4444444',
          type: 'page',
          title: 'Testing',
          body: {
            export_view: {
              value: '<p>hello world</p>',
            },
          },
        },
      ],
    };
    const responseBodyTwo = {
      results: [
        {
          id: '4444444',
          type: 'attachment',
          title: 'testing.pdf',
          metadata: {
            mediaType: 'application/pdf',
          },
          _links: {
            download: '/download/attachments/4444444/testing.pdf',
          },
        },
      ],
    };

    worker.use(
      http.get(`${baseUrl}/rest/api/content`, () =>
        HttpResponse.json(responseBody, { status: 200, statusText: 'OK' }),
      ),
      http.get(`${baseUrl}/rest/api/content/4444444/child/attachment`, () =>
        HttpResponse.json(responseBodyTwo, { status: 200, statusText: 'OK' }),
      ),
      http.get(`${baseUrl}/download/attachments/4444444/testing.pdf`, () =>
        HttpResponse.text('hello', { status: 200, statusText: 'OK' }),
      ),
    );

    const action = createConfluenceToMarkdownAction(options);

    await action.handler(mockContext);

    expect(mockContext.logger.info).toHaveBeenCalledWith(
      `Fetching the mkdocs.yml catalog from https://notreal.github.com/space/backstage/blob/main/mkdocs.yml`,
    );
    expect(mockContext.logger.info).toHaveBeenCalledTimes(5);

    expect(mockDir.content({ path: 'workspace/docs' })).toEqual({
      img: { 'testing.pdf': Buffer.from('hello') },
      'mkdocs.md': 'hello world',
    });
  });

  it('should use the v2 API for Confluence Cloud', async () => {
    const cloudBaseUrl = 'https://nodomain.atlassian.net/wiki';
    const cloudConfig = new ConfigReader({
      confluence: { baseUrl: cloudBaseUrl, auth: { token: 'fake_token' } },
    });
    const spacesSearch = jest.fn();
    const pagesSearch = jest.fn();
    const attachment = (id: string, title: string) => ({
      id,
      status: 'current',
      title,
      mediaType: 'application/pdf',
      downloadLink: `/download/attachments/4444444/${title}?api=v2`,
      _links: { download: `/download/attachments/4444444/${title}?api=v2` },
    });
    worker.use(
      http.get(`${cloudBaseUrl}/api/v2/spaces`, ({ request }) => {
        spacesSearch(new URL(request.url).searchParams.get('keys'));
        return HttpResponse.json({ results: [{ id: '123', key: '~testing' }] });
      }),
      http.get(`${cloudBaseUrl}/api/v2/pages`, ({ request }) => {
        pagesSearch(Object.fromEntries(new URL(request.url).searchParams));
        return HttpResponse.json({ results: [{ id: '4444444' }] });
      }),
      http.get(`${cloudBaseUrl}/api/v2/pages/4444444`, ({ request }) => {
        expect(new URL(request.url).searchParams.get('body-format')).toBe(
          'export_view',
        );
        return HttpResponse.json({
          id: '4444444',
          body: { export_view: { value: '<p>hello cloud</p>' } },
        });
      }),
      http.get(
        `${cloudBaseUrl}/api/v2/pages/4444444/attachments`,
        ({ request }) =>
          new URL(request.url).searchParams.get('cursor')
            ? HttpResponse.json({
                results: [attachment('att2', 'second.pdf')],
                _links: {},
              })
            : HttpResponse.json({
                results: [attachment('att1', 'testing.pdf')],
                _links: {
                  // Next links include the context path
                  next: '/wiki/api/v2/pages/4444444/attachments?cursor=abc',
                },
              }),
      ),
      http.get(
        `${cloudBaseUrl}/rest/api/content/4444444/child/attachment/:attachmentId/download`,
        () => HttpResponse.text('hello'),
      ),
    );

    mockContext = createMockActionContext({
      input: {
        confluenceUrls: [
          `${cloudBaseUrl}/spaces/%7Etesting/pages/4444444/my+page`,
          `${cloudBaseUrl}/display/%7Etesting/other+page`,
        ],
        repoUrl:
          'https://notreal.github.com/space/backstage/blob/main/mkdocs.yml',
      },
      workspacePath,
    });

    await createConfluenceToMarkdownAction({
      reader,
      integrations,
      config: cloudConfig,
    }).handler(mockContext);

    expect(spacesSearch).toHaveBeenCalledWith('~testing');
    // The page ID from the /spaces/ URL is used without a title search
    expect(pagesSearch).toHaveBeenCalledTimes(1);
    expect(pagesSearch).toHaveBeenCalledWith({
      'space-id': '123',
      title: 'other page',
    });
    expect(mockDir.content({ path: 'workspace/docs' })).toEqual({
      img: {
        'testing.pdf': Buffer.from('hello'),
        'second.pdf': Buffer.from('hello'),
      },
      'my-page.md': 'hello cloud',
      'other-page.md': 'hello cloud',
    });
  });

  it('should call confluence to markdown action successfully with empty results array', async () => {
    const options = {
      reader,
      integrations,
      config,
    };
    const responseBody = {
      results: [
        {
          id: '4444444',
          type: 'page',
          title: 'Testing',
          body: {
            export_view: {
              value: '<p>hello world</p>',
            },
          },
        },
      ],
    };
    const responseBodyTwo = {
      results: [],
    };

    worker.use(
      http.get(`${baseUrl}/rest/api/content`, () =>
        HttpResponse.json(responseBody, { status: 200, statusText: 'OK' }),
      ),
      http.get(`${baseUrl}/rest/api/content/4444444/child/attachment`, () =>
        HttpResponse.json(responseBodyTwo, { status: 200, statusText: 'OK' }),
      ),
    );

    const action = createConfluenceToMarkdownAction(options);

    await action.handler(mockContext);

    expect(mockContext.logger.info).toHaveBeenCalledWith(
      `Fetching the mkdocs.yml catalog from https://notreal.github.com/space/backstage/blob/main/mkdocs.yml`,
    );
    expect(mockContext.logger.info).toHaveBeenCalledTimes(5);

    expect(mockDir.content({ path: 'workspace/docs' })).toEqual({
      'mkdocs.md': 'hello world',
    });
  });

  it('should reject repository file paths outside the workspace', async () => {
    const options = {
      reader,
      integrations,
      config,
    };
    const responseBody = {
      results: [
        {
          id: '4444444',
          type: 'page',
          title: 'Testing',
          body: {
            export_view: {
              value: '<p>hello world</p>',
            },
          },
        },
      ],
    };
    const responseBodyTwo = {
      results: [],
    };

    worker.use(
      http.get(`${baseUrl}/rest/api/content`, () =>
        HttpResponse.json(responseBody, { status: 200, statusText: 'OK' }),
      ),
      http.get(`${baseUrl}/rest/api/content/4444444/child/attachment`, () =>
        HttpResponse.json(responseBodyTwo, { status: 200, statusText: 'OK' }),
      ),
    );

    mockContext.input.repoUrl =
      'git@github.com:space/backstage/blob/main/../../outside/mkdocs.yml';
    const action = createConfluenceToMarkdownAction(options);

    await expect(action.handler(mockContext)).rejects.toThrow(
      'Relative path is not allowed to refer to a directory outside its parent',
    );
    expect(reader.readTree).not.toHaveBeenCalled();
  });

  it('should support repository files in nested workspace directories', async () => {
    const options = {
      reader,
      integrations,
      config,
    };
    const responseBody = {
      results: [
        {
          id: '4444444',
          type: 'page',
          title: 'Testing',
          body: {
            export_view: {
              value: '<p>hello world</p>',
            },
          },
        },
      ],
    };
    const responseBodyTwo = {
      results: [],
    };

    worker.use(
      http.get(`${baseUrl}/rest/api/content`, () =>
        HttpResponse.json(responseBody, { status: 200, statusText: 'OK' }),
      ),
      http.get(`${baseUrl}/rest/api/content/4444444/child/attachment`, () =>
        HttpResponse.json(responseBodyTwo, { status: 200, statusText: 'OK' }),
      ),
    );

    mockDir.setContent({
      'workspace/docs/mkdocs.yml': 'File contents',
    });
    mockContext.input.repoUrl =
      'git@github.com:space/backstage/blob/main/docs/mkdocs.yml';
    const action = createConfluenceToMarkdownAction(options);

    await action.handler(mockContext);

    expect(mockDir.content({ path: 'workspace/docs/docs' })).toEqual({
      'mkdocs.md': 'hello world',
    });
  });

  it('should write attachments to the validated documentation directory', async () => {
    const options = {
      reader,
      integrations,
      config,
    };
    const responseBody = {
      results: [
        {
          id: '4444444',
          type: 'page',
          title: 'Testing',
          body: {
            export_view: {
              value: '<p>hello world</p>',
            },
          },
        },
      ],
    };
    const responseBodyTwo = {
      results: [
        {
          id: '4444444',
          type: 'attachment',
          title: 'testing.pdf',
          metadata: {
            mediaType: 'application/pdf',
          },
          _links: {
            download: '/download/attachments/4444444/testing.pdf',
          },
        },
      ],
    };

    worker.use(
      http.get(`${baseUrl}/rest/api/content`, () =>
        HttpResponse.json(responseBody, { status: 200, statusText: 'OK' }),
      ),
      http.get(`${baseUrl}/rest/api/content/4444444/child/attachment`, () =>
        HttpResponse.json(responseBodyTwo, { status: 200, statusText: 'OK' }),
      ),
      http.get(`${baseUrl}/download/attachments/4444444/testing.pdf`, () =>
        HttpResponse.text('hello', { status: 200, statusText: 'OK' }),
      ),
    );

    mockDir.addContent({
      'outside/linked': {},
      'outside/docs/img': {},
      'workspace/link': ({ symlink }) =>
        symlink(mockDir.resolve('outside/linked')),
    });
    mockContext.input.repoUrl =
      'git@github.com:space/backstage/blob/main/link/../mkdocs.yml';
    const action = createConfluenceToMarkdownAction(options);

    await action.handler(mockContext);

    expect(mockDir.content({ path: 'workspace/docs' })).toEqual({
      img: { 'testing.pdf': Buffer.from('hello') },
      'mkdocs.md': 'hello world',
    });
    expect(mockDir.content({ path: 'outside/docs/img' })).toEqual({});
  });

  it('should reject attachment titles outside the image directory', async () => {
    const options = {
      reader,
      integrations,
      config,
    };
    const responseBody = {
      results: [
        {
          id: '4444444',
          type: 'page',
          title: 'Testing',
          body: {
            export_view: {
              value: '<p>hello world</p>',
            },
          },
        },
      ],
    };
    const responseBodyTwo = {
      results: [
        {
          id: '4444444',
          type: 'attachment',
          title: '../outside.pdf',
          metadata: {
            mediaType: 'application/pdf',
          },
          _links: {
            download: '/download/attachments/4444444/outside.pdf',
          },
        },
      ],
    };

    worker.use(
      http.get(`${baseUrl}/rest/api/content`, () =>
        HttpResponse.json(responseBody, { status: 200, statusText: 'OK' }),
      ),
      http.get(`${baseUrl}/rest/api/content/4444444/child/attachment`, () =>
        HttpResponse.json(responseBodyTwo, { status: 200, statusText: 'OK' }),
      ),
      http.get(`${baseUrl}/download/attachments/4444444/outside.pdf`, () =>
        HttpResponse.text('hello', { status: 200, statusText: 'OK' }),
      ),
    );

    const action = createConfluenceToMarkdownAction(options);

    await expect(action.handler(mockContext)).rejects.toThrow(
      'Relative path is not allowed to refer to a directory outside its parent',
    );
    expect(mockDir.content({ path: 'workspace/docs' })).toEqual({ img: {} });
  });

  it.each([
    [
      'repository file',
      'git@github.com:space/backstage/blob/main/docs/mkdocs.yml',
    ],
    [
      'documentation directory',
      'git@github.com:space/backstage/blob/main/mkdocs.yml',
    ],
  ])(
    'should reject an unsafe %s after repository contents are fetched',
    async (_description, repoUrl) => {
      const options = {
        reader,
        integrations,
        config,
      };
      const responseBody = {
        results: [
          {
            id: '4444444',
            type: 'page',
            title: 'Testing',
            body: {
              export_view: {
                value: '<p>hello world</p>',
              },
            },
          },
        ],
      };
      const responseBodyTwo = {
        results: [],
      };

      worker.use(
        http.get(`${baseUrl}/rest/api/content`, () =>
          HttpResponse.json(responseBody, { status: 200, statusText: 'OK' }),
        ),
        http.get(`${baseUrl}/rest/api/content/4444444/child/attachment`, () =>
          HttpResponse.json(responseBodyTwo, { status: 200, statusText: 'OK' }),
        ),
      );

      reader.readTree = jest.fn().mockResolvedValue({
        dir: jest.fn(async () => {
          mockDir.addContent({
            'outside/mkdocs.yml': 'File contents',
            'workspace/docs': ({ symlink }) =>
              symlink(mockDir.resolve('outside')),
          });
        }),
      });
      mockContext.input.repoUrl = repoUrl;
      const action = createConfluenceToMarkdownAction(options);

      await expect(action.handler(mockContext)).rejects.toThrow(
        'Relative path is not allowed to refer to a directory outside its parent',
      );
    },
  );

  it('should fail on the first fetch call with response.ok set to false', async () => {
    const options = {
      reader,
      integrations,
      config,
    };
    const responseBody = {};

    worker.use(
      http.get(`${baseUrl}/rest/api/content`, () =>
        HttpResponse.json(responseBody, { status: 401, statusText: 'nope' }),
      ),
    );

    const action = createConfluenceToMarkdownAction(options);
    await expect(async () => {
      await action.handler(mockContext);
    }).rejects.toThrow('Request failed with 401 nope');
  });

  it('should return nothing in results from the first api call and fail', async () => {
    const options = {
      reader,
      integrations,
      config,
    };
    const responseBody = {
      results: [],
    };

    worker.use(
      http.get(`${baseUrl}/rest/api/content`, () =>
        HttpResponse.json(responseBody, { status: 200, statusText: 'OK' }),
      ),
    );

    const action = createConfluenceToMarkdownAction(options);
    await expect(async () => {
      await action.handler(mockContext);
    }).rejects.toThrow(
      'Could not find document https://nodomain.confluence.com/display/testing/mkdocs. Please check your input.',
    );
  });

  it('should reject attachment titles that resolve outside the image directory', async () => {
    const options = {
      reader,
      integrations,
      config,
    };
    const responseBody = {
      results: [
        {
          id: '4444444',
          type: 'page',
          title: 'Testing',
          body: {
            export_view: {
              value: '<p>hello world</p>',
            },
          },
        },
      ],
    };
    const responseBodyTwo = {
      results: [
        {
          id: '4444444',
          type: 'attachment',
          title: '../../screenshot.png',
          metadata: {
            mediaType: 'image/png',
          },
          _links: {
            download: '/download/attachments/4444444/screenshot.png',
          },
        },
      ],
    };

    worker.use(
      http.get(`${baseUrl}/rest/api/content`, () =>
        HttpResponse.json(responseBody, { status: 200, statusText: 'OK' }),
      ),
      http.get(`${baseUrl}/rest/api/content/4444444/child/attachment`, () =>
        HttpResponse.json(responseBodyTwo, { status: 200, statusText: 'OK' }),
      ),
      http.get(`${baseUrl}/download/attachments/4444444/screenshot.png`, () =>
        HttpResponse.text('content', { status: 200, statusText: 'OK' }),
      ),
    );

    const action = createConfluenceToMarkdownAction(options);
    await expect(async () => {
      await action.handler(mockContext);
    }).rejects.toThrow(
      'Relative path is not allowed to refer to a directory outside its parent',
    );
  });

  it('should fail on the second fetch call to confluence', async () => {
    const options = {
      reader,
      integrations,
      config,
    };
    const responseBody = {
      results: [
        {
          id: '4444444',
          type: 'page',
          title: 'Testing',
          body: {
            export_view: {
              value: '<p>hello world</p>',
            },
          },
        },
      ],
    };
    const responseBodyTwo = {};

    worker.use(
      http.get(`${baseUrl}/rest/api/content`, () =>
        HttpResponse.json(responseBody, { status: 200, statusText: 'OK' }),
      ),
      http.get(`${baseUrl}/rest/api/content/4444444/child/attachment`, () =>
        HttpResponse.json(responseBodyTwo, { status: 404, statusText: 'nope' }),
      ),
    );

    const action = createConfluenceToMarkdownAction(options);
    await expect(async () => {
      await action.handler(mockContext);
    }).rejects.toThrow('Request failed with 404 nope');
  });
});
