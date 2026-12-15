/*
 * Copyright 2026 The Backstage Authors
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
import { connectionTypes } from '@backstage/connections';
import { mockServices } from '@backstage/backend-test-utils';
import { buildConnectionsFromConfig } from '@backstage/connections/config';
import { DefaultConnectionsService } from './DefaultConnectionsService';

jest.mock('@backstage/connections/config', () => ({
  ...jest.requireActual('@backstage/connections/config'),
  buildConnectionsFromConfig: jest.fn(),
}));

// Configuration parsing is covered in connections; these fixtures exercise
// URL-based data returned by the service.
const query = { url: 'https://PUBLIC.EXAMPLE.COM:443/context/items' };
const fixture = {
  type: 'github' as const,
  title: 'Instance',
  baseUrl: 'https://public.example.com/context/',
  apiBaseUrl: 'http://internal.example.com:8080/api/',
  auth: [
    { method: 'token', title: 'General', token: 'general-secret' },
    {
      method: 'token',
      title: 'Catalog',
      token: 'catalog-secret',
      match: { plugins: ['catalog'] },
    },
  ],
};

function service() {
  return DefaultConnectionsService.create({
    config: mockServices.rootConfig(),
    logger: mockServices.logger.mock(),
  });
}

describe('URL identity service lookup', () => {
  beforeEach(() => {
    jest.mocked(buildConnectionsFromConfig).mockReturnValue([fixture]);
  });

  it('finds the instance by base URL and returns no identity metadata with or without credentials', async () => {
    const catalog = service().forPlugin('catalog');
    const connection = await catalog.find({
      type: 'github',
      query,
      authMethods: ['token'],
    });
    expect(connection).toMatchObject({
      baseUrl: fixture.baseUrl,
      apiBaseUrl: fixture.apiBaseUrl,
      auth: { method: 'token', token: 'catalog-secret' },
    });
    expect(connection).not.toHaveProperty('host');
    expect(JSON.parse(JSON.stringify(connection))).not.toHaveProperty('host');
    const info = await catalog.find({ type: 'github', query });
    expect(info).toMatchObject({
      baseUrl: fixture.baseUrl,
      apiBaseUrl: fixture.apiBaseUrl,
    });
    expect(info).not.toHaveProperty('host');
    expect(info).not.toHaveProperty('auth');
    expect(JSON.stringify(info)).not.toContain('secret');
    await expect(
      catalog.find({
        type: 'github',
        query: { url: fixture.apiBaseUrl },
        authMethods: ['token'],
      }),
    ).rejects.toThrow('Connection not found');
  });

  it('uses parsed base URL canonicalisation and scheme-sensitive ports', async () => {
    for (const [baseUrl, queryUrl] of [
      [
        'https://[0:0:0:0:0:0:0:1]:08443/site/',
        'https://[::1]:8443/site/items',
      ],
      ['http://EXAMPLE.COM:80/site/', 'http://example.com/site/items'],
      ['http://EXAMPLE.COM:443/site/', 'http://example.com:443/site/items'],
      ['https://EXAMPLE.COM:80/site/', 'https://example.com:80/site/items'],
    ]) {
      const instance = { ...fixture, baseUrl };
      jest.mocked(buildConnectionsFromConfig).mockReturnValue([instance]);
      const catalog = service().forPlugin('catalog');
      expect(
        await catalog.find({ type: 'github', query: { url: queryUrl } }),
      ).toMatchObject({ baseUrl });
      await expect(
        catalog.find({ type: 'github', query: { url: fixture.apiBaseUrl } }),
      ).rejects.toThrow('Connection not found');
    }
  });

  it('uses the returned identity value rather than reading a host field', async () => {
    const identity = jest
      .spyOn(connectionTypes.github, 'getLookupIdentity')
      .mockReturnValue({ key: 'host', value: 'identity.example.com' });
    try {
      const catalog = service().forPlugin('catalog');
      const info = await catalog.find({
        type: 'github',
        query: { url: 'https://identity.example.com/items' },
      });
      expect(info).toMatchObject({
        baseUrl: fixture.baseUrl,
        apiBaseUrl: fixture.apiBaseUrl,
      });
      expect(info).not.toHaveProperty('host');
      expect(info).not.toHaveProperty('getLookupIdentity');
      expect(identity).toHaveBeenCalledWith(
        expect.objectContaining({ baseUrl: fixture.baseUrl }),
      );
      await expect(catalog.find({ type: 'github', query })).rejects.toThrow(
        'Connection not found',
      );
    } finally {
      identity.mockRestore();
    }
  });

  it('selects same-host paths before auth selection and rejects an unconfigured environment', async () => {
    const a = { ...fixture, baseUrl: 'https://public.example.com/e/env-a/' };
    const b = {
      ...fixture,
      baseUrl: 'https://public.example.com/e/env-b/',
      auth: [{ method: 'token', title: 'B', token: 'b-secret' }],
    };
    jest.mocked(buildConnectionsFromConfig).mockReturnValue([a, b]);
    const catalog = service().forPlugin('catalog');
    for (const [baseUrl, token] of [
      [a.baseUrl, 'catalog-secret'],
      [b.baseUrl, 'b-secret'],
    ]) {
      expect(
        await catalog.find({
          type: 'github',
          query: { url: `${baseUrl}org/repo` },
          authMethods: ['token'],
        }),
      ).toMatchObject({ baseUrl, auth: { token } });
      const info = await catalog.find({
        type: 'github',
        query: { url: baseUrl },
      });
      expect(info).toMatchObject({ baseUrl });
      expect(info).not.toHaveProperty('auth');
    }
    jest.mocked(buildConnectionsFromConfig).mockReturnValue([a]);
    const single = service().forPlugin('catalog');
    for (const url of [
      b.baseUrl,
      'https://public.example.com/e/env-ab/',
      fixture.apiBaseUrl,
    ]) {
      await expect(
        single.find({
          type: 'github',
          query: { url },
          authMethods: ['token'],
        }),
      ).rejects.toThrow('Connection not found');
      await expect(
        single.find({ type: 'github', query: { url } }),
      ).rejects.toThrow('Connection not found');
    }
    jest
      .mocked(buildConnectionsFromConfig)
      .mockReturnValue([{ ...b, match: { plugins: ['scaffolder'] } }, a]);
    await expect(
      service()
        .forPlugin('catalog')
        .find({ type: 'github', query: { url: b.baseUrl } }),
    ).rejects.toThrow('Connection not found');
  });

  it('preserves plugin-scoped auth ordering and connection visibility', async () => {
    const connections = service();
    const other = await connections
      .forPlugin('scaffolder')
      .find({ type: 'github', query, authMethods: ['token'] });
    expect(other.auth.token).toBe('general-secret');
    const catalog = await connections
      .forPlugin('catalog')
      .find({ type: 'github', query, authMethods: ['token'] });
    expect(catalog.auth.token).toBe('catalog-secret');
    jest
      .mocked(buildConnectionsFromConfig)
      .mockReturnValue([{ ...fixture, match: { plugins: ['catalog'] } }]);
    const scoped = service();
    await expect(
      scoped
        .forPlugin('scaffolder')
        .find({ type: 'github', query, authMethods: ['token'] }),
    ).rejects.toThrow('Connection not found');
    expect(
      await scoped.forPlugin('catalog').find({ type: 'github', query }),
    ).not.toHaveProperty('host');
  });
});
