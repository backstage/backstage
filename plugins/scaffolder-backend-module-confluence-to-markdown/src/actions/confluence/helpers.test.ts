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
import { createMockDirectory } from '@backstage/backend-test-utils';
import { ConfigReader } from '@backstage/config';
import { Readable } from 'node:stream';
import {
  createConfluenceVariables,
  getAndWriteAttachments,
  getAuthorizationHeaderValue,
  getConfluenceConfig,
} from './helpers';

describe('createConfluenceVariables', () => {
  it('should return values for Confluence Url', () => {
    const url = 'https://confluence.example.com/display/SPACEKEY/Page+Title';
    const { spacekey, title, titleWithSpaces, pageId } =
      createConfluenceVariables(url);

    expect(pageId).toBeUndefined();
    expect(spacekey).toEqual('SPACEKEY');
    expect(title).toEqual('Page+Title');
    expect(titleWithSpaces).toEqual('Page Title');
  });

  it('should return values for Confluence Url with prefix', () => {
    const url =
      'https://confluence.example.com/prefix/display/PREFIXSPACEKEY/Prefix+Page+Title';
    const { spacekey, title, titleWithSpaces } = createConfluenceVariables(url);

    expect(spacekey).toEqual('PREFIXSPACEKEY');
    expect(title).toEqual('Prefix+Page+Title');
    expect(titleWithSpaces).toEqual('Prefix Page Title');
  });

  it('should return values for Confluence Cloud Url', () => {
    const url =
      'https://example.atlassian.net/wiki/spaces/CLOUDSPACEKEY/pages/1234567/Cloud+Page+Title';

    const { spacekey, title, titleWithSpaces, pageId } =
      createConfluenceVariables(url);

    expect(pageId).toEqual('1234567');
    expect(spacekey).toEqual('CLOUDSPACEKEY');
    expect(title).toEqual('Cloud+Page+Title');
    expect(titleWithSpaces).toEqual('Cloud Page Title');
  });

  it('should return values for Confluence Url using spaces (non-cloud)', () => {
    const url =
      'https://confluence.example.com/spaces/SPACEKEY/pages/1234567/Confluence+Page+Title';

    const { spacekey, title, titleWithSpaces } = createConfluenceVariables(url);

    expect(spacekey).toEqual('SPACEKEY');
    expect(title).toEqual('Confluence+Page+Title');
    expect(titleWithSpaces).toEqual('Confluence Page Title');
  });
});

describe('getConfluenceConfig', () => {
  it('should return validate bearer Confluence config', async () => {
    const config = new ConfigReader({
      confluence: {
        baseUrl: 'https://example.atlassian.net',
        auth: {
          type: 'bearer',
          token: 'fake_token',
        },
      },
    });

    const validated = getConfluenceConfig(config);

    expect(validated).toEqual({
      baseUrl: 'https://example.atlassian.net',
      auth: 'bearer',
      token: 'fake_token',
      email: undefined,
      username: undefined,
      password: undefined,
    });
  });

  it('should return validate basic Confluence config', async () => {
    const config = new ConfigReader({
      confluence: {
        baseUrl: 'https://example.atlassian.net',
        auth: {
          type: 'basic',
          token: 'fake_token',
          email: 'example@example.atlassian.net',
        },
      },
    });

    const validated = getConfluenceConfig(config);

    expect(validated).toEqual({
      baseUrl: 'https://example.atlassian.net',
      auth: 'basic',
      token: 'fake_token',
      email: 'example@example.atlassian.net',
      username: undefined,
      password: undefined,
    });
  });

  it('should return validate userpass Confluence config', async () => {
    const config = new ConfigReader({
      confluence: {
        baseUrl: 'https://example.atlassian.net',
        auth: {
          type: 'userpass',
          username: 'fake_user',
          password: 'fake_password',
        },
      },
    });

    const validated = getConfluenceConfig(config);

    expect(validated).toEqual({
      baseUrl: 'https://example.atlassian.net',
      auth: 'userpass',
      token: undefined,
      email: undefined,
      username: 'fake_user',
      password: 'fake_password',
    });
  });
});

describe('getAuthorizationHeaderValue', () => {
  it('should return bearer auth header value', async () => {
    const config = {
      baseUrl: 'https://example.atlassian.net',
      auth: 'bearer',
      token: 'fake_token',
    };

    const authHeaderValue = getAuthorizationHeaderValue(config);

    expect(authHeaderValue).toEqual('Bearer fake_token');
  });

  it('should return basic auth header value', async () => {
    const config = {
      baseUrl: 'https://example.atlassian.net',
      auth: 'basic',
      token: 'fake_token',
      email: 'example@example.atlassian.net',
    };

    const authHeaderValue = getAuthorizationHeaderValue(config);

    // Note: this is fake and just the encoded result
    expect(authHeaderValue).toEqual(
      'Basic ZXhhbXBsZUBleGFtcGxlLmF0bGFzc2lhbi5uZXQ6ZmFrZV90b2tlbg==',
    );
  });

  it('should return userpass auth header value', async () => {
    const config = {
      baseUrl: 'https://example.atlassian.net',
      auth: 'userpass',
      username: 'fake_user',
      password: 'fake_password',
    };

    const authHeaderValue = getAuthorizationHeaderValue(config);

    // Note: this is fake and just the encoded result
    expect(authHeaderValue).toEqual('Basic ZmFrZV91c2VyOmZha2VfcGFzc3dvcmQ=');
  });
});

describe('getAndWriteAttachments', () => {
  const config = {
    baseUrl: 'https://confluence.example.com',
    auth: 'bearer',
    token: 'token',
  };
  const attachments = {
    results: [
      {
        id: '1',
        type: 'attachment',
        status: 'current',
        title: 'my image.png',
        metadata: { mediaType: 'image/png' },
        _links: {
          webui: '',
          download: '/download/my-image.png',
          thumbnail: '',
          self: '',
        },
      },
    ],
  };
  const mockDir = createMockDirectory();

  beforeEach(() => {
    mockDir.setContent({ img: {} });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('writes the attachment to disk', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(new Response('image data', { status: 200 }));

    const result = await getAndWriteAttachments(
      attachments,
      mockDir.path,
      config,
    );

    expect(result).toEqual([['my%20image.png', 'my-image.png']]);
    expect(mockDir.content({ shouldReadAsText: true })).toEqual({
      img: { 'my-image.png': 'image data' },
    });
  });

  it('rejects instead of hanging when the download fails midway', async () => {
    const body = new Readable({
      read() {
        this.push('partial');
        this.destroy(new Error('connection lost'));
      },
    });
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      body: Readable.toWeb(body),
    } as unknown as Response);

    await expect(
      getAndWriteAttachments(attachments, mockDir.path, config),
    ).rejects.toThrow('connection lost');
  });
});
