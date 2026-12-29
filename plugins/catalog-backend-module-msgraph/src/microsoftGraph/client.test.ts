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

import {
  ClientCertificateCredential,
  ClientSecretCredential,
  DefaultAzureCredential,
  TokenCredential,
} from '@azure/identity';
import { registerMswTestHooks } from '@backstage/backend-test-utils';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { getEventListeners } from 'node:events';
import { MicrosoftGraphClient } from './client';

jest.mock('@azure/identity', () => ({
  ...jest.requireActual('@azure/identity'),
  ClientCertificateCredential: jest.fn(),
  ClientSecretCredential: jest.fn(),
  DefaultAzureCredential: jest.fn(),
}));

describe('MicrosoftGraphClient.create', () => {
  const baseConfig = {
    id: 'default',
    target: 'https://example.com',
    authority: 'https://login.example.com',
    tenantId: 'tenant-id',
  };
  const options = {
    authorityHost: 'https://login.example.com',
    tenantId: 'tenant-id',
  };

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('uses a client secret credential when a client secret is configured', () => {
    MicrosoftGraphClient.create({
      ...baseConfig,
      clientId: 'client-id',
      clientSecret: 'secret',
    });

    expect(ClientSecretCredential).toHaveBeenCalledWith(
      'tenant-id',
      'client-id',
      'secret',
      options,
    );
    expect(ClientCertificateCredential).not.toHaveBeenCalled();
    expect(DefaultAzureCredential).not.toHaveBeenCalled();
  });

  it('uses a client certificate credential when a client certificate is configured', () => {
    MicrosoftGraphClient.create({
      ...baseConfig,
      clientId: 'client-id',
      clientCertificate: 'pem',
    });

    expect(ClientCertificateCredential).toHaveBeenCalledWith(
      'tenant-id',
      'client-id',
      { certificate: 'pem' },
      options,
    );
    expect(ClientSecretCredential).not.toHaveBeenCalled();
    expect(DefaultAzureCredential).not.toHaveBeenCalled();
  });

  it('uses a client certificate credential when a client certificate path is configured', () => {
    MicrosoftGraphClient.create({
      ...baseConfig,
      clientId: 'client-id',
      clientCertificatePath: '/path/to/cert.pem',
    });

    expect(ClientCertificateCredential).toHaveBeenCalledWith(
      'tenant-id',
      'client-id',
      { certificatePath: '/path/to/cert.pem' },
      options,
    );
    expect(ClientSecretCredential).not.toHaveBeenCalled();
    expect(DefaultAzureCredential).not.toHaveBeenCalled();
  });

  it('falls back to the default credential chain when no client credentials are configured', () => {
    MicrosoftGraphClient.create(baseConfig);

    expect(DefaultAzureCredential).toHaveBeenCalledWith(options);
    expect(ClientSecretCredential).not.toHaveBeenCalled();
    expect(ClientCertificateCredential).not.toHaveBeenCalled();
  });
});

describe('MicrosoftGraphClient', () => {
  const tokenCredential: jest.Mocked<TokenCredential> = {
    getToken: jest.fn(),
  } as any;
  let client: MicrosoftGraphClient;
  const worker = setupServer();

  registerMswTestHooks(worker);

  beforeEach(() => {
    tokenCredential.getToken.mockResolvedValue({
      token: 'ACCESS_TOKEN',
    } as any);
    client = new MicrosoftGraphClient('https://example.com', tokenCredential);
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  it('should perform raw request', async () => {
    worker.use(
      http.get('https://other.example.com/', () =>
        HttpResponse.json({ value: 'example' }),
      ),
    );

    const response = await client.requestRaw('https://other.example.com/');

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ value: 'example' });
    expect(tokenCredential.getToken).toHaveBeenCalledTimes(1);
    expect(tokenCredential.getToken).toHaveBeenCalledWith(
      'https://other.example.com/.default',
    );
  });

  it('should perform simple api request', async () => {
    worker.use(
      http.get('https://example.com/users', () =>
        HttpResponse.json({ value: 'example' }),
      ),
    );

    const response = await client.requestApi('users');

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ value: 'example' });
  });

  it('should perform api request with filter, select, expand and top', async () => {
    worker.use(
      http.get('https://example.com/users', ({ request }) =>
        HttpResponse.json({ queryString: new URL(request.url).search }),
      ),
    );

    const response = await client.requestApi('users', {
      filter: 'test eq true',
      expand: 'children',
      select: ['id', 'children'],
      top: 471,
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      queryString:
        '?%24filter=test%20eq%20true&%24select=id%2Cchildren&%24expand=children&%24top=471',
    });
  });

  it('should correctly encode filter with special characters like "&"', async () => {
    worker.use(
      http.get('https://example.com/users', ({ request }) =>
        HttpResponse.json({ queryString: new URL(request.url).search }),
      ),
    );

    const response = await client.requestApi('users', {
      filter: "department eq 'research & development'",
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      queryString:
        '?%24filter=department%20eq%20%27research%20%26%20development%27',
    });
  });

  it('should perform collection request for a single page', async () => {
    worker.use(
      http.get('https://example.com/users', () =>
        HttpResponse.json({
          value: ['first'],
        }),
      ),
    );

    const values = await collectAsyncIterable(
      client.requestCollection<string>('users'),
    );

    expect(values).toEqual(['first']);
  });

  it('should perform collection request for multiple pages', async () => {
    worker.use(
      http.get('https://example.com/users', () =>
        HttpResponse.json({
          value: ['first'],
          '@odata.nextLink': 'https://example.com/users2',
        }),
      ),
    );
    worker.use(
      http.get('https://example.com/users2', () =>
        HttpResponse.json({ value: ['second'] }),
      ),
    );

    const values = await collectAsyncIterable(
      client.requestCollection<string>('users'),
    );

    expect(values).toEqual(['first', 'second']);
  });

  it('should not retain abort listeners on a signal reused across a collection walk', async () => {
    // One page per request, so the number of requests in the walk is known.
    const pages = 20;
    worker.use(
      http.get('https://example.com/users', ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get('page') ?? 0);
        return HttpResponse.json({
          value: [`entry-${page}`],
          ...(page + 1 < pages
            ? {
                '@odata.nextLink': `https://example.com/users?page=${page + 1}`,
              }
            : {}),
        });
      }),
    );

    const controller = new AbortController();

    const values = await collectAsyncIterable(
      client.requestCollection<string>(
        'users',
        undefined,
        'basic',
        controller.signal,
      ),
    );

    expect(values).toHaveLength(pages);
    // Without a per-request dependent signal this is one listener per request,
    // held until the requests are garbage collected.
    expect(getEventListeners(controller.signal, 'abort')).toHaveLength(0);
  });

  it('should still abort a request, forwarding the original reason', async () => {
    worker.use(
      http.get('https://example.com/users', () =>
        HttpResponse.json({ value: [] }),
      ),
    );

    const controller = new AbortController();
    const reason = new Error('task cancelled');
    controller.abort(reason);

    await expect(
      client.requestApi('users', undefined, undefined, controller.signal),
    ).rejects.toBe(reason);
  });

  it.each([
    { heights: [48, 120, 500], expectedHeight: 120 },
    { heights: [500, 120, 48], expectedHeight: 120 },
    { heights: [120, 500, 48], expectedHeight: 120 },
    { heights: [500, 96, 48], expectedHeight: 96 },
  ])(
    'should select the largest photo within the limit from $heights',
    async ({ heights, expectedHeight }) => {
      worker.use(
        http.get('https://example.com/users/user-id/photos', () =>
          HttpResponse.json({
            value: heights.map(height => ({ height, id: String(height) })),
          }),
        ),
      );
      worker.use(
        http.get(
          `https://example.com/users/user-id/photos/${expectedHeight}/*`,
          () => new HttpResponse('911'),
        ),
      );

      const photo = await client.getUserPhotoWithSizeLimit('user-id', 120);

      expect(photo).toEqual('data:image/jpeg;base64,OTEx');
    },
  );

  it.each([{ heights: [] }, { heights: [240, 500] }])(
    'should omit photos when none fit the limit: $heights',
    async ({ heights }) => {
      const downloadPhoto = jest.fn(() => new HttpResponse('911'));
      worker.use(
        http.get('https://example.com/users/user-id/photos', () =>
          HttpResponse.json({
            value: heights.map(height => ({ height, id: String(height) })),
          }),
        ),
        http.get(
          'https://example.com/users/user-id/photos/:size/*',
          downloadPhoto,
        ),
      );

      await expect(
        client.getUserPhotoWithSizeLimit('user-id', 120),
      ).resolves.toBeUndefined();
      expect(downloadPhoto).not.toHaveBeenCalled();
    },
  );

  it('should not fail if user has no profile photo', async () => {
    worker.use(
      http.get(
        'https://example.com/users/user-id/photos',
        () => new HttpResponse(null, { status: 404 }),
      ),
    );

    const photo = await client.getUserPhotoWithSizeLimit('user-id', 120);

    expect(photo).toBeFalsy();
  });

  it('should load user profile photo', async () => {
    worker.use(
      http.get(
        'https://example.com/users/user-id/photo/*',
        () => new HttpResponse('911'),
      ),
    );

    const photo = await client.getUserPhoto('user-id');

    expect(photo).toEqual('data:image/jpeg;base64,OTEx');
  });

  it('should load user profile photo for size 120', async () => {
    worker.use(
      http.get(
        'https://example.com/users/user-id/photos/120/*',
        () => new HttpResponse('911'),
      ),
    );

    const photo = await client.getUserPhoto('user-id', '120');

    expect(photo).toEqual('data:image/jpeg;base64,OTEx');
  });

  it('should load users', async () => {
    worker.use(
      http.get('https://example.com/users', () =>
        HttpResponse.json({
          value: [{ surname: 'Example' }],
        }),
      ),
    );

    const values = await collectAsyncIterable(client.getUsers());

    expect(values).toEqual([{ surname: 'Example' }]);
  });

  it('should load group profile photo with max size of 120', async () => {
    worker.use(
      http.get('https://example.com/groups/group-id/photos', () =>
        HttpResponse.json({
          value: [
            {
              height: 120,
              id: 120,
            },
          ],
        }),
      ),
    );
    worker.use(
      http.get(
        'https://example.com/groups/group-id/photos/120/*',
        () => new HttpResponse('911'),
      ),
    );

    const photo = await client.getGroupPhotoWithSizeLimit('group-id', 120);

    expect(photo).toEqual('data:image/jpeg;base64,OTEx');
  });

  it('should load group profile photo', async () => {
    worker.use(
      http.get(
        'https://example.com/groups/group-id/photo/*',
        () => new HttpResponse('911'),
      ),
    );

    const photo = await client.getGroupPhoto('group-id');

    expect(photo).toEqual('data:image/jpeg;base64,OTEx');
  });

  it('should load groups', async () => {
    worker.use(
      http.get('https://example.com/groups', () =>
        HttpResponse.json({
          value: [{ displayName: 'Example' }],
        }),
      ),
    );

    const values = await collectAsyncIterable(client.getGroups());

    expect(values).toEqual([{ displayName: 'Example' }]);
  });

  it('should load group members', async () => {
    worker.use(
      http.get('https://example.com/groups/group-id/members', () =>
        HttpResponse.json({
          value: [
            { '@odata.type': '#microsoft.graph.user' },
            { '@odata.type': '#microsoft.graph.group' },
          ],
        }),
      ),
    );

    const values = await collectAsyncIterable(
      client.getGroupMembers('group-id'),
    );

    expect(values).toEqual([
      { '@odata.type': '#microsoft.graph.user' },
      { '@odata.type': '#microsoft.graph.group' },
    ]);
  });

  it('should load user group members', async () => {
    worker.use(
      http.get(
        'https://example.com/groups/group-id/members/microsoft.graph.user',
        () =>
          HttpResponse.json({
            value: [{ id: '12345' }, { id: '67890' }],
          }),
      ),
    );

    const values = await collectAsyncIterable(
      client.getGroupUserMembers('group-id'),
    );

    expect(values).toEqual([{ id: '12345' }, { id: '67890' }]);
  });

  it('should load organization', async () => {
    worker.use(
      http.get('https://example.com/organization/tenant-id', () =>
        HttpResponse.json({
          displayName: 'Example',
        }),
      ),
    );

    const organization = await client.getOrganization('tenant-id');

    expect(organization).toEqual({ displayName: 'Example' });
  });
});

async function collectAsyncIterable<T>(
  iterable: AsyncIterable<T>,
): Promise<T[]> {
  const values = [];
  for await (const value of iterable) {
    values.push(value);
  }
  return values;
}
