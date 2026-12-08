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
import { ClientSecretCredential } from '@azure/identity';
import {
  mockServices,
  registerMswTestHooks,
} from '@backstage/backend-test-utils';
import type { Config } from '@backstage/config';
import { ConflictError, NotFoundError } from '@backstage/errors';
import type { Client } from '@microsoft/microsoft-graph-client';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import {
  type ClientWrapper,
  MicrosoftGraphClient,
} from './MicrosoftGraphClient';

class ApiClientMock implements ClientWrapper {
  readonly get = jest.fn();
  readonly post = jest.fn();
  readonly patch = jest.fn();
  readonly delete = jest.fn();
  readonly api = jest.fn(() => this);

  async clientCall<T>(call: (client: Client) => Promise<T>): Promise<T> {
    return call(this as unknown as Client);
  }
}

jest.mock('@azure/identity');

describe('MicrosoftGraphClient', () => {
  const server = setupServer();
  registerMswTestHooks(server);

  let config: Config;
  let client: MicrosoftGraphClient;
  let apiClientMock: ApiClientMock;

  beforeEach(() => {
    config = mockServices.rootConfig({
      data: {
        events: {
          modules: {
            msgraph: {
              notificationUrl: 'http://localhost:7007/api/events/http/msgraph',
              subscriptionResources: ['users', 'groups'],
              tenantId: 'tenant',
              clientId: 'client',
              clientSecret: 'secret',
            },
          },
        },
      },
    });

    apiClientMock = new ApiClientMock();

    client = MicrosoftGraphClient.fromConfig(config, apiClientMock);
    jest.clearAllMocks();
  });

  describe('fromConfig', () => {
    it('throws if config is missing required fields', () => {
      const badConfig = mockServices.rootConfig({
        data: {},
      });
      expect(() => MicrosoftGraphClient.fromConfig(badConfig)).toThrow();
    });

    it('uses the provided client wrapper without requiring auth config', () => {
      const badConfig = mockServices.rootConfig({
        data: {},
      });
      expect(
        MicrosoftGraphClient.fromConfig(badConfig, apiClientMock),
      ).toBeInstanceOf(MicrosoftGraphClient);
    });

    it('returns a client if config is valid', () => {
      expect(MicrosoftGraphClient.fromConfig(config)).toBeInstanceOf(
        MicrosoftGraphClient,
      );
    });
  });

  describe('getSubscription', () => {
    it('calls MS Graph API with correct path', async () => {
      const fakeSub = { id: 'subid' };
      apiClientMock.get.mockResolvedValue(fakeSub);
      const result = await client.getSubscription('subid');
      expect(apiClientMock.api).toHaveBeenCalledWith('/subscriptions/subid');
      expect(apiClientMock.get).toHaveBeenCalled();
      expect(result).toBe(fakeSub);
    });

    it('throws a NotFoundError when the subscription does not exist', async () => {
      apiClientMock.get.mockRejectedValue({ statusCode: 404 });

      await expect(client.getSubscription('missing')).rejects.toBeInstanceOf(
        NotFoundError,
      );
    });

    it('throws a ConflictError when Microsoft Graph reports a conflict', async () => {
      apiClientMock.get.mockRejectedValue({ statusCode: 409 });

      await expect(client.getSubscription('subid')).rejects.toBeInstanceOf(
        ConflictError,
      );
    });
  });

  describe('listSubscriptions', () => {
    it('reuses one credential across pages and subsequent Graph calls', async () => {
      const graphClient = MicrosoftGraphClient.fromConfig(config);
      expect(ClientSecretCredential).toHaveBeenCalledTimes(1);
      expect(ClientSecretCredential).toHaveBeenCalledWith(
        'tenant',
        'client',
        'secret',
      );
      const credential = jest.mocked(ClientSecretCredential).mock.instances[0];
      jest.mocked(credential.getToken).mockResolvedValue({
        token: 'access-token',
        expiresOnTimestamp: Date.now() + 3_600_000,
      });
      const authorizationHeaders: (string | null)[] = [];
      server.use(
        http.get(
          'https://graph.microsoft.com/v1.0/subscriptions',
          ({ request }) => {
            authorizationHeaders.push(request.headers.get('authorization'));
            return HttpResponse.json({
              value: [{ id: 'a' }],
              '@odata.nextLink': 'https://graph.microsoft.com/v1.0/next',
            });
          },
        ),
        http.get('https://graph.microsoft.com/v1.0/next', ({ request }) => {
          authorizationHeaders.push(request.headers.get('authorization'));
          return HttpResponse.json({ value: [{ id: 'b' }] });
        }),
      );

      for (let refresh = 0; refresh < 2; refresh++) {
        await expect(graphClient.listSubscriptions()).resolves.toEqual([
          { id: 'a' },
          { id: 'b' },
        ]);
      }

      expect(ClientSecretCredential).toHaveBeenCalledTimes(1);
      expect(credential.getToken).toHaveBeenCalledTimes(4);
      expect(credential.getToken).toHaveBeenCalledWith(
        'https://graph.microsoft.com/.default',
      );
      expect(authorizationHeaders).toEqual(
        Array(4).fill('Bearer access-token'),
      );
    });

    it('follows paging links and returns all subscriptions', async () => {
      apiClientMock.get
        .mockResolvedValueOnce({
          value: [{ id: 'a' }],
          '@odata.nextLink': 'https://graph.microsoft.com/v1.0/next',
        })
        .mockResolvedValueOnce({ value: [{ id: 'b' }] });

      await expect(client.listSubscriptions()).resolves.toEqual([
        { id: 'a' },
        { id: 'b' },
      ]);
      expect(apiClientMock.api.mock.calls).toEqual([
        ['/subscriptions'],
        ['https://graph.microsoft.com/v1.0/next'],
      ]);
    });
  });

  describe('createActiveSubscriptionsCache', () => {
    it('shares the Graph listing and matches only active subscriptions', async () => {
      const expirationDateTime = new Date(Date.now() + 60_000).toISOString();
      jest.spyOn(client, 'listSubscriptions').mockResolvedValue([
        {
          id: 'match',
          resource: 'users',
          notificationUrl: 'https://example.com/notifications',
          changeType: 'deleted, updated',
          expirationDateTime,
        },
        {
          id: 'expired',
          resource: 'expired',
          notificationUrl: 'https://example.com/notifications',
          changeType: 'updated,deleted',
          expirationDateTime: new Date(Date.now() - 60_000).toISOString(),
        },
        {
          resource: 'missing-id',
          notificationUrl: 'https://example.com/notifications',
          changeType: 'updated,deleted',
          expirationDateTime,
        },
      ]);
      const cache = client.createActiveSubscriptionsCache();

      const [first, second] = await Promise.all([
        cache.find({
          resource: 'users',
          url: 'https://example.com/notifications',
          changeType: 'updated,deleted',
        }),
        cache.find({
          resource: 'users',
          url: 'https://example.com/notifications',
          changeType: 'updated',
        }),
      ]);

      expect(first?.id).toBe('match');
      expect(second?.id).toBe('match');
      await expect(
        cache.find({
          resource: 'expired',
          url: 'https://example.com/notifications',
          changeType: 'updated,deleted',
        }),
      ).resolves.toBeUndefined();
      await expect(
        cache.find({
          resource: 'missing-id',
          url: 'https://example.com/notifications',
          changeType: 'updated,deleted',
        }),
      ).resolves.toBeUndefined();
      expect(client.listSubscriptions).toHaveBeenCalledTimes(1);
    });

    it('does not match subscriptions with a different resource, URL, or change type', async () => {
      jest.spyOn(client, 'listSubscriptions').mockResolvedValue([
        {
          id: 'subid',
          resource: 'users',
          notificationUrl: 'https://example.com/notifications',
          changeType: 'updated',
          expirationDateTime: new Date(Date.now() + 60_000).toISOString(),
        },
      ]);
      const cache = client.createActiveSubscriptionsCache();

      await expect(
        cache.find({
          resource: 'groups',
          url: 'https://example.com/notifications',
          changeType: 'updated',
        }),
      ).resolves.toBeUndefined();
      await expect(
        cache.find({
          resource: 'users',
          url: 'https://other.example.com/notifications',
          changeType: 'updated',
        }),
      ).resolves.toBeUndefined();
      await expect(
        cache.find({
          resource: 'users',
          url: 'https://example.com/notifications',
          changeType: 'deleted',
        }),
      ).resolves.toBeUndefined();
    });
  });

  describe('createSubscription', () => {
    it('calls MS Graph API with correct params and returns subscription', async () => {
      const fakeSub = { id: 'subid', expirationDateTime: undefined };
      apiClientMock.post.mockResolvedValue(fakeSub);
      const result = await client.createSubscription({
        resource: 'users',
        validationToken: 'token',
        changeType: 'updated,deleted',
        notificationUrl: 'http://localhost:7007/api/events/http/msgraph',
        expirationDateTime: new Date('2025-01-01T00:00:00.000Z'),
      });
      expect(apiClientMock.api).toHaveBeenCalledWith('/subscriptions');
      expect(apiClientMock.post).toHaveBeenCalledWith({
        changeType: 'updated,deleted',
        notificationUrl: 'http://localhost:7007/api/events/http/msgraph',
        resource: 'users',
        expirationDateTime: '2025-01-01T00:00:00.000Z',
        clientState: 'token',
      });
      expect(result.id).toBe('subid');
      expect(result.expirationDateTime).toBeDefined();
    });
  });

  describe('renewSubscription', () => {
    it('calls MS Graph API with the subscription path and new expiration', async () => {
      const expirationDateTime = new Date('2025-02-01T00:00:00.000Z');
      apiClientMock.patch.mockResolvedValue({});

      const result = await client.renewSubscription({
        subscriptionId: 'subid',
        expirationDateTime,
      });

      expect(apiClientMock.api).toHaveBeenCalledWith('/subscriptions/subid');
      expect(apiClientMock.patch).toHaveBeenCalledWith({
        expirationDateTime: '2025-02-01T00:00:00.000Z',
      });
      expect(result).toEqual({
        id: 'subid',
        expirationDateTime: '2025-02-01T00:00:00.000Z',
      });
    });
  });

  describe('deleteSubscription', () => {
    it('calls clientCall with correct path', async () => {
      await client.deleteSubscription('subid');
      expect(apiClientMock.api).toHaveBeenCalledWith('/subscriptions/subid');
      expect(apiClientMock.delete).toHaveBeenCalled();
    });
  });
});
