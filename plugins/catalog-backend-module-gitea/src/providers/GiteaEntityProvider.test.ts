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
import { mockServices } from '@backstage/backend-test-utils';
import { ConfigReader } from '@backstage/config';
import { EntityProviderConnection } from '@backstage/plugin-catalog-node';
import { GiteaEntityProvider } from './GiteaEntityProvider';
import * as nodeCrypto from 'node:crypto';
import { readGiteaConfigs } from './config';
import { getGiteaApiUrl } from './core';
import { GiteaIntegration } from '@backstage/integration';

jest.mock('./config');
jest.mock('./core');
jest.mock('node:crypto', () => ({
  ...jest.requireActual('node:crypto'),
  randomUUID: jest.fn(),
}));

describe('GiteaEntityProvider', () => {
  const logger = mockServices.logger.mock();

  const mockScheduler = {
    createScheduledTaskRunner: jest.fn(),
    triggerTask: jest.fn(),
    scheduleTask: jest.fn(),
    getScheduledTasks: jest.fn(),
    cancelTask: jest.fn(),
  };
  const mockTaskRunner = {
    run: jest.fn(),
  };

  beforeEach(() => {
    jest.resetAllMocks();
    (readGiteaConfigs as jest.Mock).mockReturnValue([
      {
        id: 'test-provider',
        host: 'gitea.example.com',
        organization: 'test-org',
        catalogPath: 'catalog-info.yaml',
        branch: 'main',
        schedule: {
          frequency: { minutes: 30 },
          timeout: { minutes: 3 },
        },
      },
    ]);
    (getGiteaApiUrl as jest.Mock).mockReturnValue(
      'https://gitea.example.com/api/v1/',
    );
    mockScheduler.createScheduledTaskRunner.mockReturnValue(mockTaskRunner);
    (nodeCrypto.randomUUID as jest.Mock).mockReturnValue('test-uuid');

    // Mock global fetch
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  describe('fromConfig', () => {
    it('should create providers from config', () => {
      const config = new ConfigReader({
        integrations: {
          gitea: [
            {
              host: 'gitea.example.com',
              token: 'test-token',
            },
          ],
        },
        catalog: {
          providers: {
            gitea: {
              'test-provider': {
                host: 'gitea.example.com',
                organization: 'test-org',
              },
            },
          },
        },
      });

      const providers = GiteaEntityProvider.fromConfig(config, {
        logger,
        scheduler: mockScheduler,
      });

      expect(providers).toHaveLength(1);
      expect(providers[0].getProviderName()).toBe(
        'gitea-provider:test-provider',
      );
    });

    it('should throw if no schedule or scheduler is provided', () => {
      const config = new ConfigReader({
        integrations: {
          gitea: [
            {
              host: 'gitea.example.com',
              token: 'test-token',
            },
          ],
        },
        catalog: {
          providers: {
            gitea: {
              'test-provider': {
                host: 'gitea.example.com',
                organization: 'test-org',
              },
            },
          },
        },
      });

      expect(() =>
        GiteaEntityProvider.fromConfig(config, {
          logger,
        } as any),
      ).toThrow('Either schedule or scheduler must be provided.');
    });

    it('should throw if no matching integration is found', () => {
      const config = new ConfigReader({
        integrations: {
          gitea: [
            {
              host: 'wrong-host.example.com',
              token: 'test-token',
            },
          ],
        },
        catalog: {
          providers: {
            gitea: {
              'test-provider': {
                host: 'gitea.example.com',
                organization: 'test-org',
              },
            },
          },
        },
      });

      expect(() =>
        GiteaEntityProvider.fromConfig(config, {
          logger,
          scheduler: mockScheduler,
        }),
      ).toThrow(
        'No Gitea integration found that matches host gitea.example.com',
      );
    });

    it('should throw if no schedule is provided in code or config', () => {
      const config = new ConfigReader({
        integrations: {
          gitea: [
            {
              host: 'gitea.example.com',
              token: 'test-token',
            },
          ],
        },
        catalog: {
          providers: {
            gitea: {
              'test-provider': {
                host: 'gitea.example.com',
                organization: 'test-org',
                schedule: undefined,
              },
            },
          },
        },
      });

      (readGiteaConfigs as jest.Mock).mockReturnValue([
        {
          id: 'test-provider',
          host: 'gitea.example.com',
          organization: 'test-org',
          catalogPath: 'catalog-info.yaml',
          branch: 'main',
          schedule: undefined,
        },
      ]);

      expect(() =>
        GiteaEntityProvider.fromConfig(config, {
          logger,
          scheduler: mockScheduler,
        }),
      ).toThrow(
        'No schedule provided neither via code nor config for Gitea-provider:test-provider.',
      );
    });
  });

  describe('getProviderName', () => {
    it('should return the correct provider name', () => {
      const config = new ConfigReader({
        integrations: {
          gitea: [
            {
              host: 'gitea.example.com',
              token: 'test-token',
            },
          ],
        },
        catalog: {
          providers: {
            gitea: {
              'test-provider': {
                host: 'gitea.example.com',
                organization: 'test-org',
              },
            },
          },
        },
      });

      const providers = GiteaEntityProvider.fromConfig(config, {
        logger,
        scheduler: mockScheduler,
      });

      expect(providers[0].getProviderName()).toBe(
        'gitea-provider:test-provider',
      );
    });
  });

  describe('connect', () => {
    let provider: GiteaEntityProvider;
    const mockConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };

    beforeEach(() => {
      const config = new ConfigReader({
        integrations: {
          gitea: [
            {
              host: 'gitea.example.com',
              token: 'test-token',
            },
          ],
        },
        catalog: {
          providers: {
            gitea: {
              'test-provider': {
                host: 'gitea.example.com',
                organization: 'test-org',
              },
            },
          },
        },
      });

      provider = GiteaEntityProvider.fromConfig(config, {
        logger,
        scheduler: mockScheduler,
      })[0];
    });

    it('should connect and schedule a refresh', async () => {
      await provider.connect(mockConnection);

      expect(mockTaskRunner.run).toHaveBeenCalledWith({
        id: 'gitea-provider:test-provider:refresh',
        fn: expect.any(Function),
      });
    });
  });

  describe('refresh', () => {
    let provider: GiteaEntityProvider;
    let integration: GiteaIntegration;
    const mockConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };

    beforeEach(() => {
      // Need to access the provider internals for refresh tests
      integration = {
        config: {
          host: 'gitea.example.com',
          token: 'test-token',
        },
      } as unknown as GiteaIntegration;

      // Direct instantiation for testing the refresh method
      provider = new (GiteaEntityProvider as any)(
        {
          id: 'test-provider',
          host: 'gitea.example.com',
          organization: 'test-org',
          catalogPath: 'catalog-info.yaml',
          branch: 'main',
        },
        integration,
        logger,
        mockTaskRunner,
      );
    });

    it('should throw if not connected', async () => {
      await expect(provider.refresh(logger)).rejects.toThrow(
        'Gitea discovery connection not initialized',
      );
    });

    it('should handle API errors gracefully', async () => {
      await provider.connect(mockConnection);

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 500,
      });

      await expect(provider.refresh(logger)).rejects.toThrow(
        'Failed to list Gitea projects for organization test-org',
      );
    });

    it('should not apply a mutation when the catalog file check fails transiently', async () => {
      await provider.connect(mockConnection);

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            name: 'repo',
            html_url: 'https://gitea.example.com/test-org/repo',
            empty: false,
            default_branch: 'main',
          },
        ],
      });
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      });
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 503,
      });

      await expect(provider.refresh(logger)).rejects.toThrow('status: 503');
      expect(mockConnection.applyMutation).not.toHaveBeenCalled();
    });

    it('should handle empty results', async () => {
      await provider.connect(mockConnection);

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      });

      await provider.refresh(logger);

      expect(mockConnection.applyMutation).toHaveBeenCalledWith({
        type: 'full',
        entities: [],
      });
    });

    it('should handle pagination and filter repos with catalog files', async () => {
      await provider.connect(mockConnection);

      // Page 1 response
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            name: 'repo1',
            html_url: 'https://gitea.example.com/test-org/repo1',
            empty: false,
          },
          {
            name: 'repo2',
            html_url: 'https://gitea.example.com/test-org/repo2',
            empty: false,
          },
          {
            name: 'empty-repo',
            html_url: 'https://gitea.example.com/test-org/empty-repo',
            empty: true,
          },
        ],
      });

      // Page 2 response
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            name: 'repo3',
            html_url: 'https://gitea.example.com/test-org/repo3',
            empty: false,
          },
        ],
      });

      // Empty page 3 to terminate pagination
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      });

      // Catalog check for repo1 - has catalog file
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
      });

      // Catalog check for repo2 - no catalog file
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
      });

      // Catalog check for repo3 - has catalog file
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
      });

      await provider.refresh(logger);

      expect(mockConnection.applyMutation).toHaveBeenCalledWith({
        type: 'full',
        entities: [
          expect.objectContaining({
            locationKey: 'gitea-provider:test-provider',
            entity: expect.anything(),
          }),
          expect.objectContaining({
            locationKey: 'gitea-provider:test-provider',
            entity: expect.anything(),
          }),
        ],
      });

      // Verify we made requests for all repos
      expect(global.fetch).toHaveBeenCalledTimes(6);
    });

    it("should use each repository's actual default branch when none is configured", async () => {
      // Provider configured with no explicit `branch`, matching the
      // production default (readGiteaConfigs no longer forces 'main').
      const providerNoBranch = new (GiteaEntityProvider as any)(
        {
          id: 'test-provider',
          host: 'gitea.example.com',
          organization: 'test-org',
          catalogPath: 'catalog-info.yaml',
        },
        integration,
        logger,
        mockTaskRunner,
      );
      await providerNoBranch.connect(mockConnection);

      // Page 1: one repo whose default branch is "master", not "main".
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            name: 'legacy-repo',
            html_url: 'https://gitea.example.com/test-org/legacy-repo',
            empty: false,
            default_branch: 'master',
          },
        ],
      });
      // Empty page 2 to terminate pagination
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      });
      // Catalog check: Gitea resolves this against the repo's real default
      // branch since no `ref` is passed - it exists on "master".
      (global.fetch as jest.Mock).mockResolvedValueOnce({ ok: true });

      await providerNoBranch.refresh(logger);

      const [{ entities }] = (mockConnection.applyMutation as jest.Mock).mock
        .calls[0];
      expect(
        entities[0].entity.metadata.annotations[
          'backstage.io/managed-by-location'
        ],
      ).toBe(
        'url:https://gitea.example.com/test-org/legacy-repo/src/branch/master/catalog-info.yaml',
      );
    });

    it('should percent-encode a default branch containing a slash', async () => {
      // A default branch like "release/v1" must not be inserted into the
      // target URL unencoded: parseGiteaUrl (packages/integration/src/gitea/core.ts)
      // splits on '/' and takes only the first segment after "/src/branch/" as
      // the ref, so an unencoded slash would silently truncate the branch to
      // "release" and shift "v1" into the catalog file path.
      const providerNoBranch = new (GiteaEntityProvider as any)(
        {
          id: 'test-provider',
          host: 'gitea.example.com',
          organization: 'test-org',
          catalogPath: 'catalog-info.yaml',
        },
        integration,
        logger,
        mockTaskRunner,
      );
      await providerNoBranch.connect(mockConnection);

      // Page 1: one repo whose default branch contains a slash.
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            name: 'release-repo',
            html_url: 'https://gitea.example.com/test-org/release-repo',
            empty: false,
            default_branch: 'release/v1',
          },
        ],
      });
      // Empty page 2 to terminate pagination
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      });
      // Catalog check: no `ref` is passed, so this still resolves against the
      // repo's real default branch regardless of how it's later encoded.
      (global.fetch as jest.Mock).mockResolvedValueOnce({ ok: true });

      await providerNoBranch.refresh(logger);

      const [{ entities }] = (mockConnection.applyMutation as jest.Mock).mock
        .calls[0];
      expect(
        entities[0].entity.metadata.annotations[
          'backstage.io/managed-by-location'
        ],
      ).toBe(
        'url:https://gitea.example.com/test-org/release-repo/src/branch/release%2Fv1/catalog-info.yaml',
      );
    });

    it('should not apply a mutation when the task is aborted', async () => {
      (logger.child as jest.Mock).mockReturnValue(logger);
      provider = new (GiteaEntityProvider as any)(
        {
          id: 'test-provider',
          host: 'gitea.example.com',
          organization: 'test-org',
          catalogPath: 'catalog-info.yaml',
          branch: 'main',
        },
        integration,
        logger,
        mockTaskRunner,
      );
      await provider.connect(mockConnection);
      const taskFn = mockTaskRunner.run.mock.calls[0][0].fn as (
        signal: AbortSignal,
      ) => Promise<void>;
      const repo = {
        name: 'repo1',
        html_url: 'https://gitea.example.com/test-org/repo1',
        empty: false,
      };

      await taskFn(AbortSignal.abort());
      expect(global.fetch).not.toHaveBeenCalled();

      const controller = new AbortController();
      (global.fetch as jest.Mock).mockImplementationOnce(async () => {
        controller.abort();
        return { ok: true, json: async () => [repo] };
      });
      await taskFn(controller.signal);
      expect(global.fetch).toHaveBeenCalledTimes(1);
      expect(mockConnection.applyMutation).not.toHaveBeenCalled();

      (global.fetch as jest.Mock)
        .mockResolvedValueOnce({ ok: true, json: async () => [repo] })
        .mockResolvedValueOnce({ ok: true, json: async () => [] })
        .mockResolvedValueOnce({ ok: true });
      await taskFn(new AbortController().signal);
      expect(mockConnection.applyMutation).toHaveBeenCalledTimes(1);
    });

    it('should handle errors when applying mutations', async () => {
      await provider.connect(mockConnection);

      // Mock repository data
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            name: 'repo1',
            html_url: 'https://gitea.example.com/test-org/repo1',
            empty: false,
          },
        ],
      });

      // Empty page 2
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      });

      // Catalog check - has catalog file
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
      });

      // Mock mutation failure
      (mockConnection.applyMutation as jest.Mock).mockRejectedValueOnce(
        new Error('Mutation failed'),
      );

      // Should not throw but log the error
      await provider.refresh(logger);

      expect(mockConnection.applyMutation).toHaveBeenCalled();
    });
  });
});
