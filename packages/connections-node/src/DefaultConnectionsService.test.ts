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
import { mockServices } from '@backstage/backend-test-utils';
import { connectionTypes } from '@backstage/connections';
import { DefaultConnectionsService } from './DefaultConnectionsService';
import { JsonArray, JsonObject } from '@backstage/types';

const mockConnectionsConfig = (connections: JsonArray) =>
  mockServices.rootConfig({ data: { connections } });

describe('DefaultConnectionsService', () => {
  describe('forPlugin', () => {
    it('delegates selection to the type matcher after filtering by type and plugin', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'github',
            baseUrl: 'https://hidden.example.com',
            match: { plugins: ['scaffolder'] },
            auth: [{ method: 'none' }],
          },
          {
            type: 'gitlab',
            baseUrl: 'https://other.example.com',
            auth: [{ method: 'none' }],
          },
          {
            type: 'github',
            baseUrl: 'https://web.example.com/',
            auth: [{ method: 'none' }],
          },
        ]),
      });
      const match = jest
        .spyOn(connectionTypes.github, 'match')
        .mockImplementation((connections, query) => {
          expect(connections).toEqual([
            expect.objectContaining({
              type: 'github',
              baseUrl: 'https://web.example.com/',
            }),
          ]);
          return query.url === 'https://api.example.net/project'
            ? connections[0]
            : undefined;
        });
      try {
        const connections = service.forPlugin('catalog');
        const connection = await connections.find({
          type: 'github',
          query: { url: 'https://api.example.net/project' },
        });
        expect(connection.baseUrl).toBe('https://web.example.com/');
        expect(connection).not.toHaveProperty('auth');
        await expect(
          connections.find({
            type: 'github',
            query: { url: 'https://unknown.example.com' },
          }),
        ).rejects.toThrow('Connection not found for type "github"');
        expect(match).toHaveBeenCalledTimes(2);
      } finally {
        match.mockRestore();
      }
    });

    it('exposes unrestricted connections to every plugin', async () => {
      const logger = mockServices.logger.mock();
      const service = DefaultConnectionsService.create({
        logger,
        config: mockConnectionsConfig([
          {
            type: 'github',
            title: 'Public GitHub',
            baseUrl: 'https://github.com/',
            auth: [{ method: 'token', token: 'public-token' }],
          },
        ]),
      });

      const connection = await service.forPlugin('catalog').find({
        type: 'github',
        query: { url: 'https://github.com/my-org/my-repo' },
        authMethods: ['token'],
      });

      expect(connection.baseUrl).toBe('https://github.com/');
      expect(connection.auth.method).toBe('token');
      expect(connection.auth.token).toBe('public-token');
      expect(logger.debug).toHaveBeenCalledWith(
        'Finding connection of type "github" matching URL "https://github.com/my-org/my-repo"',
      );
      expect(logger.debug).toHaveBeenCalledWith(
        'Matched connection "Public GitHub" of type "github"',
      );
      expect(logger.debug).toHaveBeenCalledWith(
        'Selected connection "Public GitHub" of type "github" using auth method "token"',
      );
    });

    it('hides connections that match a different plugin', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'github',
            baseUrl: 'https://enterprise.example.com/',
            match: { plugins: ['scaffolder'] },
            auth: [
              {
                method: 'app',
                appId: 1,
                privateKey: 'pk-enterprise',
                clientId: 'client-enterprise',
                clientSecret: 'secret-enterprise',
              },
            ],
          },
        ]),
      });

      await expect(
        service.forPlugin('catalog').find({
          type: 'github',
          query: { url: 'https://enterprise.example.com/foo' },
          authMethods: ['app'],
        }),
      ).rejects.toThrow(/Connection not found/);
    });

    it('exposes connections to the plugin named in their match rule', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'github',
            baseUrl: 'https://enterprise.example.com/',
            match: { plugins: ['scaffolder'] },
            auth: [
              {
                method: 'app',
                appId: 1,
                privateKey: 'pk-enterprise',
                clientId: 'client-enterprise',
                clientSecret: 'secret-enterprise',
              },
            ],
          },
        ]),
      });

      const connection = await service.forPlugin('scaffolder').find({
        type: 'github',
        query: { url: 'https://enterprise.example.com/foo' },
        authMethods: ['app'],
      });

      expect(connection?.baseUrl).toBe('https://enterprise.example.com/');
      expect(connection?.auth.method).toBe('app');
    });

    it('narrows auth methods per plugin when auth has its own match rules', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'github',
            baseUrl: 'https://split.example.com/',
            auth: [
              {
                method: 'token',
                token: 'split-token',
                match: { plugins: ['catalog'] },
              },
              {
                method: 'app',
                appId: 2,
                privateKey: 'pk-split',
                clientId: 'client-split',
                clientSecret: 'secret-split',
                match: { plugins: ['scaffolder'] },
              },
            ],
          },
        ]),
      });

      const splitForCatalog = await service.forPlugin('catalog').find({
        type: 'github',
        query: { url: 'https://split.example.com/foo' },
        authMethods: ['token', 'app'],
      });
      const splitForScaffolder = await service.forPlugin('scaffolder').find({
        type: 'github',
        query: { url: 'https://split.example.com/foo' },
        authMethods: ['token', 'app'],
      });

      expect(splitForCatalog?.auth.method).toBe('token');
      expect(splitForScaffolder?.auth.method).toBe('app');
    });

    it('throws from find for hosts that are not configured', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'github',
            baseUrl: 'https://github.com/',
            auth: [{ method: 'token', token: 'public-token' }],
          },
        ]),
      });

      await expect(
        service.forPlugin('catalog').find({
          type: 'github',
          query: { url: 'https://missing.example.com/foo' },
          authMethods: ['token'],
        }),
      ).rejects.toThrow(/Connection not found for type "github"/);
    });
  });

  describe('auth specificity', () => {
    it('prefers a plugin-matched auth entry over an unmatched one of the same method', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'github',
            baseUrl: 'https://specific.example.com/',
            auth: [
              { method: 'token', token: 'general-token' },
              {
                method: 'token',
                token: 'catalog-token',
                match: { plugins: ['catalog'] },
              },
            ],
          },
        ]),
      });

      const connection = await service.forPlugin('catalog').find({
        type: 'github',
        query: { url: 'https://specific.example.com/foo' },
        authMethods: ['token'],
      });

      expect(connection?.auth.method).toBe('token');
      expect((connection?.auth as { token: string }).token).toBe(
        'catalog-token',
      );
    });

    it('falls back to the unmatched auth entry for a plugin without its own match', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'github',
            baseUrl: 'https://specific.example.com/',
            auth: [
              {
                method: 'token',
                token: 'catalog-token',
                match: { plugins: ['catalog'] },
              },
              { method: 'token', token: 'general-token' },
            ],
          },
        ]),
      });

      const connection = await service.forPlugin('scaffolder').find({
        type: 'github',
        query: { url: 'https://specific.example.com/foo' },
        authMethods: ['token'],
      });

      expect((connection?.auth as { token: string }).token).toBe(
        'general-token',
      );
    });

    it('should always return the first auth', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'gitlab',
            baseUrl: 'https://gitlab.com/',
            auth: [
              { method: 'token', token: 'first-token' },
              { method: 'token', token: 'second-token' },
            ],
          },
        ]),
      });

      const connection = await service.forPlugin('catalog').find({
        type: 'gitlab',
        query: { url: 'https://gitlab.com/my-org/my-repo' },
        authMethods: ['token'],
      });

      expect(connection?.auth.method).toBe('token');
      expect((connection?.auth as { token: string }).token).toBe('first-token');
    });

    it('returns the auth scoped to the requesting plugin when auths are split by plugin', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'gitlab',
            baseUrl: 'https://gitlab.com/',
            auth: [
              {
                method: 'token',
                token: 'scaffolder-token',
                match: { plugins: ['scaffolder'] },
              },
              {
                method: 'token',
                token: 'catalog-token',
                match: { plugins: ['catalog'] },
              },
            ],
          },
        ]),
      });

      const forCatalog = await service.forPlugin('catalog').find({
        type: 'gitlab',
        query: { url: 'https://gitlab.com/my-org/my-repo' },
        authMethods: ['token'],
      });
      const forScaffolder = await service.forPlugin('scaffolder').find({
        type: 'gitlab',
        query: { url: 'https://gitlab.com/my-org/my-repo' },
        authMethods: ['token'],
      });

      expect((forCatalog?.auth as { token: string }).token).toBe(
        'catalog-token',
      );
      expect((forScaffolder?.auth as { token: string }).token).toBe(
        'scaffolder-token',
      );
    });
  });

  describe('legacy integrations', () => {
    it('merges legacy and connections entries when types do not conflict', async () => {
      const logger = mockServices.logger.mock();
      const service = DefaultConnectionsService.create({
        logger,
        config: mockServices.rootConfig({
          data: {
            integrations: {
              github: [
                {
                  host: 'enterprise.example.com',
                  apiBaseUrl: 'https://enterprise.example.com/api/v3',
                  token: 'enterprise-token',
                  apps: [
                    {
                      appId: 7,
                      privateKey: 'pk',
                      clientId: 'client',
                      clientSecret: 'secret',
                    },
                  ],
                },
              ],
            },
            connections: [
              {
                type: 'gitlab',
                baseUrl: 'https://gitlab.com/',
                auth: [{ method: 'token', token: 'connections-gl-token' }],
              },
            ],
          },
        }),
      });
      const catalog = service.forPlugin('catalog');

      const gh = await catalog.find({
        type: 'github',
        query: { url: 'https://enterprise.example.com/foo' },
        authMethods: ['token', 'app'],
      });
      // matchAuth's priority chain prefers `app` over `token` when an app
      // is available.
      expect(gh?.baseUrl).toBe('https://enterprise.example.com/');
      expect(gh?.apiBaseUrl).toBe('https://enterprise.example.com/api/v3');
      expect(gh?.auth.method).toBe('app');

      const gl = await catalog.find({
        type: 'gitlab',
        query: { url: 'https://gitlab.com/foo' },
        authMethods: ['token'],
      });
      expect(gl?.baseUrl).toBe('https://gitlab.com/');
      expect((gl?.auth as { token: string }).token).toBe(
        'connections-gl-token',
      );

      expect(logger.warn).not.toHaveBeenCalled();
    });

    it('discards all legacy entries of a conflicting type and logs one warning', async () => {
      const logger = mockServices.logger.mock();
      const service = DefaultConnectionsService.create({
        logger,
        config: mockServices.rootConfig({
          data: {
            integrations: {
              github: [
                { host: 'a.example.com', token: 'a' },
                { host: 'b.example.com', token: 'b' },
                { host: 'c.example.com', token: 'c' },
              ],
            },
            connections: [
              {
                type: 'github',
                baseUrl: 'https://config.example.com/',
                auth: [{ method: 'token', token: 'config-token' }],
              },
            ],
          },
        }),
      });
      const catalog = service.forPlugin('catalog');

      for (const url of [
        'https://a.example.com/foo',
        'https://b.example.com/foo',
        'https://c.example.com/foo',
      ]) {
        await expect(
          catalog.find({
            type: 'github',
            query: { url },
            authMethods: ['token'],
          }),
        ).rejects.toThrow(/Connection not found/);
      }

      const kept = await catalog.find({
        type: 'github',
        query: { url: 'https://config.example.com/foo' },
        authMethods: ['token'],
      });
      expect(kept?.baseUrl).toBe('https://config.example.com/');
      expect((kept?.auth as { token: string }).token).toBe('config-token');

      expect(logger.warn).toHaveBeenCalledTimes(1);
      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining('github'),
      );
    });

    it('keeps the first legacy entry when multiple resolve to the same connection', async () => {
      const logger = mockServices.logger.mock();
      const service = DefaultConnectionsService.create({
        logger,
        config: mockServices.rootConfig({
          data: {
            integrations: {
              // Both entries hardcode the bitbucket.org host; legacy lookups
              // always returned the first matching entry.
              bitbucketCloud: [
                { username: 'ci-bot', appPassword: 'old-secret' },
                { clientId: 'oauth-id', clientSecret: 'oauth-secret' },
              ],
            },
          },
        }),
      });

      const connection = await service.forPlugin('catalog').find({
        type: 'bitbucket-cloud',
        query: { url: 'https://bitbucket.org/my-workspace/my-repo' },
        authMethods: ['appPassword', 'oauth'],
      });
      expect(connection?.baseUrl).toBe('https://bitbucket.org/');
      expect(connection?.auth).toMatchObject({
        method: 'appPassword',
        username: 'ci-bot',
      });
      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining('bitbucket-cloud'),
      );
    });

    it('ignores auth methods and settings from dropped duplicate legacy entries', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockServices.rootConfig({
          data: {
            integrations: {
              github: [
                {
                  host: 'ghe.example.com',
                  apiBaseUrl: 'https://ghe.example.com/api/v3',
                  token: 'first-token',
                },
                {
                  host: 'ghe.example.com',
                  apiBaseUrl: 'https://other.example.com/api/v3',
                  apps: [
                    {
                      appId: 1,
                      privateKey: 'pk',
                      clientId: 'client',
                      clientSecret: 'secret',
                    },
                  ],
                },
              ],
            },
          },
        }),
      });

      // The github matchAuth priority chain prefers apps over tokens, so the
      // second entry's app would have won the auth selection if it were not
      // dropped along with the rest of that entry.
      const connection = await service.forPlugin('catalog').find({
        type: 'github',
        query: { url: 'https://ghe.example.com/my-org/my-repo' },
        authMethods: ['token', 'app'],
      });
      expect(connection?.apiBaseUrl).toBe('https://ghe.example.com/api/v3');
      expect(connection?.auth).toMatchObject({
        method: 'token',
        token: 'first-token',
      });
    });

    it('wraps errors thrown during conversion with legacy integrations context', () => {
      expect(() =>
        DefaultConnectionsService.create({
          logger: mockServices.logger.mock(),
          config: mockServices.rootConfig({
            data: {
              integrations: {
                awsS3: [{ endpoint: 'not a url' }],
              },
            },
          }),
        }),
      ).toThrow(
        /Failed to convert legacy integrations config:[\s\S]*Invalid endpoint URL "not a url"/,
      );
    });
  });

  describe('authMethods as capability declaration', () => {
    it('returns the unauthenticated connection when authMethods includes "none"', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'github',
            baseUrl: 'https://public.example.com/',
            auth: [{ method: 'none' }],
          },
        ]),
      });

      const connection = await service.forPlugin('catalog').find({
        type: 'github',
        query: { url: 'https://public.example.com/foo' },
        authMethods: ['none'],
      });
      expect(connection?.baseUrl).toBe('https://public.example.com/');
      expect(connection?.auth.method).toBe('none');
    });

    it("returns the connection when the chosen method is in the caller's declared list", async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'github',
            baseUrl: 'https://shared.example.com/',
            auth: [
              { method: 'token', token: 'shared-token' },
              {
                method: 'app',
                appId: 3,
                privateKey: 'pk-shared',
                clientId: 'client-shared',
                clientSecret: 'secret-shared',
              },
            ],
          },
        ]),
      });

      const connection = await service.forPlugin('catalog').find({
        type: 'github',
        query: { url: 'https://shared.example.com/foo' },
        authMethods: ['token', 'app'],
      });
      // matchAuth picks `app` from shared.example.com (priority chain).
      expect(connection?.auth.method).toBe('app');
    });

    it("throws when the chosen method is not in the caller's declared list", async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'github',
            baseUrl: 'https://github.com/',
            auth: [{ method: 'token', token: 'public-token' }],
          },
        ]),
      });

      await expect(
        service.forPlugin('catalog').find({
          type: 'github',
          query: { url: 'https://github.com/foo' },
          authMethods: ['app'],
        }),
      ).rejects.toThrow(
        /Connection not found for type "github" with auth method "token"/,
      );
    });

    it('throws when plugin filtering leaves only auth that is not in the declared list', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'github',
            baseUrl: 'https://split.example.com/',
            auth: [
              {
                method: 'token',
                token: 'split-token',
                match: { plugins: ['catalog'] },
              },
              {
                method: 'app',
                appId: 2,
                privateKey: 'pk-split',
                clientId: 'client-split',
                clientSecret: 'secret-split',
                match: { plugins: ['scaffolder'] },
              },
            ],
          },
        ]),
      });

      // catalog only sees 'token' on split.example.com (app is scaffolder-only).
      // Caller declares ['app'] — capability mismatch.
      await expect(
        service.forPlugin('catalog').find({
          type: 'github',
          query: { url: 'https://split.example.com/foo' },
          authMethods: ['app'],
        }),
      ).rejects.toThrow(
        /Connection not found for type "github" with auth method "token"/,
      );
    });
  });

  describe('invalid input', () => {
    it('throws an InputError when the url cannot be parsed', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'github',
            baseUrl: 'https://github.com/',
            auth: [{ method: 'token', token: 'public-token' }],
          },
        ]),
      });

      await expect(
        service.forPlugin('catalog').find({
          type: 'github',
          query: { url: 'not a url' },
          authMethods: ['token'],
        }),
      ).rejects.toThrow(/Invalid url/);
    });
  });

  describe('aws lookup strategy', () => {
    const awsService = () =>
      DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'aws',
            roleName: 'wildcard-role',
            auth: [
              {
                method: 'account',
                accountId: '111111111111',
                roleName: 'first-role',
              },
              {
                method: 'account',
                accountId: '222222222222',
                accessKeyId: 'second-key',
                secretAccessKey: 'second-secret',
              },
              { method: 'account', mainAccount: true, profile: 'main-profile' },
            ],
          },
        ]),
      });

    it('selects the account matching an account ID or ARN', async () => {
      const connections = awsService().forPlugin('catalog');

      const byAccountId = await connections.find({
        type: 'aws',
        query: { accountId: '111111111111' },
        authMethods: ['account'],
      });
      expect(byAccountId.auth).toMatchObject({
        method: 'account',
        accountId: '111111111111',
        roleName: 'first-role',
      });

      const byArn = await connections.find({
        type: 'aws',
        query: { arn: 'arn:aws:iam::222222222222:role/some-role' },
        authMethods: ['account'],
      });
      expect(byArn.auth).toMatchObject({
        method: 'account',
        accountId: '222222222222',
        accessKeyId: 'second-key',
      });
    });

    it('falls back to the main account when no account matches', async () => {
      const connections = awsService().forPlugin('catalog');

      const unknownAccount = await connections.find({
        type: 'aws',
        query: { accountId: '999999999999' },
        authMethods: ['account'],
      });
      expect(unknownAccount.auth).toMatchObject({
        method: 'account',
        mainAccount: true,
        profile: 'main-profile',
      });
      // The connection-level roleName is returned alongside the fallback
      // entry, letting consumers assume that role in the requested account.
      expect(unknownAccount.roleName).toBe('wildcard-role');

      const noQuery = await connections.find({
        type: 'aws',
        query: {},
        authMethods: ['account'],
      });
      expect(noQuery.auth).toMatchObject({ mainAccount: true });
    });

    it('rejects invalid credential combinations in auth entries', () => {
      expect(() =>
        DefaultConnectionsService.create({
          logger: mockServices.logger.mock(),
          config: mockConnectionsConfig([
            {
              type: 'aws',
              auth: [
                {
                  method: 'account',
                  accountId: '111111111111',
                  accessKeyId: 'key-without-secret',
                },
              ],
            },
          ]),
        }),
      ).toThrow(/Invalid connection of type "aws"/);
    });

    it('rejects connections that violate cross-entry rules', () => {
      const serviceWithAuth = (auth: JsonObject[], config?: JsonObject) => () =>
        DefaultConnectionsService.create({
          logger: mockServices.logger.mock(),
          config: mockConnectionsConfig([{ type: 'aws', ...config, auth }]),
        });

      expect(
        serviceWithAuth([
          { method: 'account', mainAccount: true },
          { method: 'account', mainAccount: true, profile: 'other' },
        ]),
      ).toThrow(/Multiple auth entries are marked as mainAccount/);

      expect(
        serviceWithAuth([
          { method: 'account', accountId: '111111111111' },
          { method: 'account', accountId: '111111111111', profile: 'other' },
        ]),
      ).toThrow(/Multiple auth entries for AWS account "111111111111"/);

      expect(
        serviceWithAuth([{ method: 'account', accountId: '111111111111' }], {
          roleName: 'wildcard-role',
        }),
      ).toThrow(/requires an auth entry marked as mainAccount/);
    });

    it('passes plugin match along to cross-entry validation', () => {
      const validateSpy = jest.spyOn(connectionTypes.aws as any, 'validate');

      DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'aws',
            auth: [
              {
                method: 'account',
                mainAccount: true,
                match: { plugins: ['catalog'] },
              },
            ],
          },
        ]),
      });

      expect(validateSpy).toHaveBeenCalledWith({
        config: {},
        auth: [
          expect.objectContaining({
            method: 'account',
            mainAccount: true,
            match: { plugins: ['catalog'] },
          }),
        ],
      });
      validateSpy.mockRestore();
    });

    it('rejects multiple aws connections because aws has singleton cardinality', () => {
      expect(() =>
        DefaultConnectionsService.create({
          logger: mockServices.logger.mock(),
          config: mockConnectionsConfig([
            {
              type: 'aws',
              auth: [{ method: 'account', mainAccount: true }],
            },
            {
              type: 'aws',
              auth: [
                { method: 'account', mainAccount: true, profile: 'other' },
              ],
            },
          ]),
        }),
      ).toThrow(/singleton connection type that only allows one entry/);
    });

    it('resolves legacy top-level aws config through connections', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockServices.rootConfig({
          data: {
            aws: {
              accountDefaults: { roleName: 'backstage-role' },
              mainAccount: { profile: 'main-profile' },
              accounts: [
                { accountId: '111111111111', roleName: 'legacy-role' },
              ],
            },
          },
        }),
      });
      const connections = service.forPlugin('catalog');

      const byAccountId = await connections.find({
        type: 'aws',
        query: { accountId: '111111111111' },
        authMethods: ['account'],
      });
      expect(byAccountId.roleName).toBe('backstage-role');
      expect(byAccountId.auth).toMatchObject({
        accountId: '111111111111',
        roleName: 'legacy-role',
      });

      const fallback = await connections.find({
        type: 'aws',
        query: { accountId: '999999999999' },
        authMethods: ['account'],
      });
      expect(fallback.auth).toMatchObject({
        mainAccount: true,
        profile: 'main-profile',
      });
    });

    it('prefers explicit aws connections config over legacy aws config', async () => {
      const logger = mockServices.logger.mock();
      const service = DefaultConnectionsService.create({
        logger,
        config: mockServices.rootConfig({
          data: {
            aws: {
              mainAccount: { profile: 'legacy-profile' },
            },
            connections: [
              {
                type: 'aws',
                auth: [
                  {
                    method: 'account',
                    mainAccount: true,
                    profile: 'explicit-profile',
                  },
                ],
              },
            ],
          },
        }),
      });

      const fallback = await service.forPlugin('catalog').find({
        type: 'aws',
        query: {},
        authMethods: ['account'],
      });
      expect(fallback.auth).toMatchObject({ profile: 'explicit-profile' });
      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining(
          'defined in both legacy integrations and connections config',
        ),
      );
    });
  });

  describe('title', () => {
    it('uses the configured title when provided', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'github',
            baseUrl: 'https://github.com/',
            title: 'GitHub Production',
            auth: [{ method: 'token', token: 'my-token' }],
          },
        ]),
      });

      const connection = await service.forPlugin('catalog').find({
        type: 'github',
        query: { url: 'https://github.com/my-org/my-repo' },
        authMethods: ['token'],
      });

      expect(connection?.title).toBe('GitHub Production');
    });

    it('defaults to the provider display name for a single connection of that type', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'github',
            baseUrl: 'https://github.com/',
            auth: [{ method: 'token', token: 'my-token' }],
          },
        ]),
      });

      const connection = await service.forPlugin('catalog').find({
        type: 'github',
        query: { url: 'https://github.com/my-org/my-repo' },
        authMethods: ['token'],
      });

      expect(connection?.title).toBe('GitHub');
    });

    it('includes the host when multiple connections share a type', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'github',
            baseUrl: 'https://github.com/',
            auth: [{ method: 'token', token: 'public-token' }],
          },
          {
            type: 'github',
            baseUrl: 'https://ghe.acme.com/',
            auth: [{ method: 'token', token: 'enterprise-token' }],
          },
        ]),
      });

      const pub = await service.forPlugin('catalog').find({
        type: 'github',
        query: { url: 'https://github.com/my-org/my-repo' },
        authMethods: ['token'],
      });
      const ent = await service.forPlugin('catalog').find({
        type: 'github',
        query: { url: 'https://ghe.acme.com/my-org/my-repo' },
        authMethods: ['token'],
      });

      expect(pub?.title).toBe('GitHub (github.com)');
      expect(ent?.title).toBe('GitHub (ghe.acme.com)');
    });

    it('does not override a configured title even when multiple connections share a type', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'github',
            baseUrl: 'https://github.com/',
            title: 'Public GitHub',
            auth: [{ method: 'token', token: 'public-token' }],
          },
          {
            type: 'github',
            baseUrl: 'https://ghe.acme.com/',
            auth: [{ method: 'token', token: 'enterprise-token' }],
          },
        ]),
      });

      const pub = await service.forPlugin('catalog').find({
        type: 'github',
        query: { url: 'https://github.com/my-org/my-repo' },
        authMethods: ['token'],
      });
      const ent = await service.forPlugin('catalog').find({
        type: 'github',
        query: { url: 'https://ghe.acme.com/my-org/my-repo' },
        authMethods: ['token'],
      });

      expect(pub?.title).toBe('Public GitHub');
      expect(ent?.title).toBe('GitHub (ghe.acme.com)');
    });
  });

  describe('auth title', () => {
    it('uses the configured auth title when provided', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'github',
            baseUrl: 'https://github.com/',
            auth: [
              {
                method: 'token',
                title: 'Production Token',
                token: 'my-token',
              },
            ],
          },
        ]),
      });

      const connection = await service.forPlugin('catalog').find({
        type: 'github',
        query: { url: 'https://github.com/my-org/my-repo' },
        authMethods: ['token'],
      });

      expect(connection?.auth.title).toBe('Production Token');
    });

    it('defaults auth title from the auth method definition', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'github',
            baseUrl: 'https://github.com/',
            auth: [
              {
                method: 'token',
                token: 'my-token',
              },
            ],
          },
        ]),
      });

      const connection = await service.forPlugin('catalog').find({
        type: 'github',
        query: { url: 'https://github.com/my-org/my-repo' },
        authMethods: ['token'],
      });

      expect(connection?.auth.title).toBe('Token');
    });

    it('keeps auth title after plugin auth filtering', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'github',
            baseUrl: 'https://github.com/',
            auth: [
              {
                method: 'token',
                title: 'Catalog Token',
                token: 'catalog-token',
                match: { plugins: ['catalog'] },
              },
              {
                method: 'app',
                appId: 1,
                privateKey: 'pk',
                clientId: 'client',
                clientSecret: 'secret',
                orgs: ['other-org'],
                match: { plugins: ['other-plugin'] },
              },
            ],
          },
        ]),
      });

      const connection = await service.forPlugin('catalog').find({
        type: 'github',
        query: { url: 'https://github.com/my-org/my-repo' },
        authMethods: ['token'],
      });

      expect(connection?.auth.title).toBe('Catalog Token');
    });
  });

  describe('config validation', () => {
    it('rejects a connection with an empty auth array', () => {
      expect(() =>
        DefaultConnectionsService.create({
          logger: mockServices.logger.mock(),
          config: mockConnectionsConfig([
            {
              type: 'github',
              baseUrl: 'https://github.com/',
              auth: [],
            },
          ]),
        }),
      ).toThrow(
        /Invalid connection of type "github".*must configure at least one auth method/s,
      );
    });

    it('throws with the failing field when a connection is missing a required value', () => {
      expect(() =>
        DefaultConnectionsService.create({
          logger: mockServices.logger.mock(),
          config: mockConnectionsConfig([
            {
              type: 'github',
              baseUrl: 'https://github.com/',
              // Token auth is missing the required `token` field.
              auth: [{ method: 'token' }],
            },
          ]),
        }),
      ).toThrow(/Invalid connection of type "github".*token/s);
    });

    it('throws with the offending field when a connection has an unknown property', () => {
      expect(() =>
        DefaultConnectionsService.create({
          logger: mockServices.logger.mock(),
          config: mockConnectionsConfig([
            {
              type: 'github',
              baseUrl: 'https://github.com/',
              host2: 'github.com',
              auth: [{ method: 'token', token: 'abc' }],
            },
          ]),
        }),
      ).toThrow(
        /Invalid connection of type "github".*Unrecognized key: "host2"/s,
      );
    });
  });

  describe('find without authMethods', () => {
    it('returns connection info without auth when authMethods is omitted', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'github',
            baseUrl: 'https://github.com/',
            auth: [{ method: 'token', token: 'secret-token' }],
          },
        ]),
      });

      const info = await service.forPlugin('catalog').find({
        type: 'github',
        query: { url: 'https://github.com/my-org/my-repo' },
      });

      expect(info.type).toBe('github');
      expect(info.baseUrl).toBe('https://github.com/');
      expect(info.title).toBe('GitHub');
      expect('auth' in info).toBe(false);
    });

    it('succeeds even when the plugin has no visible auth methods', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'github',
            baseUrl: 'https://github.com/',
            auth: [
              {
                method: 'token',
                token: 'scaffolder-only',
                match: { plugins: ['scaffolder'] },
              },
            ],
          },
        ]),
      });

      const info = await service.forPlugin('catalog').find({
        type: 'github',
        query: { url: 'https://github.com/foo' },
      });

      expect(info.baseUrl).toBe('https://github.com/');
      expect('auth' in info).toBe(false);
      await expect(
        service.forPlugin('catalog').find({
          type: 'github',
          query: { url: 'https://github.com/foo' },
          authMethods: ['token'],
        }),
      ).rejects.toThrow(
        'Connection "GitHub" of type "github" has no auth method available to this plugin',
      );
    });

    it('throws NotFoundError when no connection matches', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'github',
            baseUrl: 'https://github.com/',
            auth: [{ method: 'token', token: 'abc' }],
          },
        ]),
      });

      await expect(
        service.forPlugin('catalog').find({
          type: 'github',
          query: { url: 'https://missing.example.com/foo' },
        }),
      ).rejects.toThrow(/Connection not found/);
    });

    it('still respects connection-level plugin matching', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'github',
            baseUrl: 'https://enterprise.example.com/',
            match: { plugins: ['scaffolder'] },
            auth: [{ method: 'token', token: 'enterprise-token' }],
          },
        ]),
      });

      await expect(
        service.forPlugin('catalog').find({
          type: 'github',
          query: { url: 'https://enterprise.example.com/foo' },
        }),
      ).rejects.toThrow(/Connection not found/);
    });

    it('returns config fields for aws connections without auth', async () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'aws',
            roleName: 'wildcard-role',
            auth: [{ method: 'account', mainAccount: true }],
          },
        ]),
      });

      const info = await service.forPlugin('catalog').find({
        type: 'aws',
        query: {},
      });

      expect(info.type).toBe('aws');
      expect(info.roleName).toBe('wildcard-role');
      expect('auth' in info).toBe(false);
    });
  });

  describe('cardinality', () => {
    it('allows multiple multiton connections with different identities', () => {
      const service = DefaultConnectionsService.create({
        logger: mockServices.logger.mock(),
        config: mockConnectionsConfig([
          {
            type: 'github',
            baseUrl: 'https://github.com/',
            auth: [{ method: 'token', token: 'public' }],
          },
          {
            type: 'github',
            baseUrl: 'https://ghe.acme.com/',
            auth: [{ method: 'token', token: 'enterprise' }],
          },
        ]),
      });
      expect(service).toBeDefined();
    });

    it('rejects duplicate multiton connections with the same identity', () => {
      expect(() =>
        DefaultConnectionsService.create({
          logger: mockServices.logger.mock(),
          config: mockConnectionsConfig([
            {
              type: 'github',
              baseUrl: 'https://github.com/',
              auth: [{ method: 'token', token: 'first' }],
            },
            {
              type: 'github',
              baseUrl: 'https://github.com/',
              auth: [{ method: 'token', token: 'second' }],
            },
          ]),
        }),
      ).toThrow(/Duplicate connection of type "github" for host "github.com"/);
    });

    it('rejects duplicate singleton connections', () => {
      expect(() =>
        DefaultConnectionsService.create({
          logger: mockServices.logger.mock(),
          config: mockConnectionsConfig([
            {
              type: 'aws',
              auth: [{ method: 'account', mainAccount: true }],
            },
            {
              type: 'aws',
              auth: [
                { method: 'account', mainAccount: true, profile: 'other' },
              ],
            },
          ]),
        }),
      ).toThrow(/singleton connection type that only allows one entry/);
    });
  });
});
