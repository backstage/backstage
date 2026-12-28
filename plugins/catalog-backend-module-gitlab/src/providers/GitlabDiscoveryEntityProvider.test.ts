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
  SchedulerService,
  SchedulerServiceTaskRunner,
  SchedulerServiceTaskInvocationDefinition,
} from '@backstage/backend-plugin-api';
import {
  mockServices,
  registerMswTestHooks,
} from '@backstage/backend-test-utils';
import { ConfigReader } from '@backstage/config';
import { getGitLabFileFetchUrl } from '@backstage/integration';
import { EntityProviderConnection } from '@backstage/plugin-catalog-node';
import { DefaultEventsService } from '@backstage/plugin-events-node';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { handlers } from '../__testUtils__/handlers';
import * as mock from '../__testUtils__/mocks';
import { GitlabDiscoveryEntityProvider } from './GitlabDiscoveryEntityProvider';

const server = setupServer(...handlers);
registerMswTestHooks(server);
afterEach(() => jest.clearAllMocks());

class PersistingTaskRunner implements SchedulerServiceTaskRunner {
  private tasks: SchedulerServiceTaskInvocationDefinition[] = [];

  getTasks() {
    return this.tasks;
  }

  run(task: SchedulerServiceTaskInvocationDefinition): Promise<void> {
    this.tasks.push(task);
    return Promise.resolve(undefined);
  }
}

const logger = mockServices.logger.mock();

describe('GitlabDiscoveryEntityProvider - configuration', () => {
  it('should not instantiate providers when no config found', () => {
    const schedule = new PersistingTaskRunner();
    const config = new ConfigReader({});
    const providers = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
    });

    expect(providers).toHaveLength(0);
  });

  it('should fail without schedule nor scheduler', () => {
    const config = new ConfigReader(mock.config_single_integration);

    expect(() =>
      GitlabDiscoveryEntityProvider.fromConfig(config, {
        logger,
      }),
    ).toThrow('Either schedule or scheduler must be provided');
  });

  it('should fail with scheduler but no schedule config', () => {
    const scheduler = {
      createScheduledTaskRunner: (_: any) => jest.fn(),
    } as unknown as SchedulerService;
    const config = new ConfigReader(mock.config_no_schedule_integration);

    expect(() =>
      GitlabDiscoveryEntityProvider.fromConfig(config, {
        logger,
        scheduler,
      }),
    ).toThrow(
      'No schedule provided neither via code nor config for GitlabDiscoveryEntityProvider:test-id',
    );
  });
  it('should throw error when no matching GitLab integration config found', () => {
    const schedule = new PersistingTaskRunner();
    const config = new ConfigReader(mock.config_github_host);

    expect(() => {
      GitlabDiscoveryEntityProvider.fromConfig(config, {
        logger,
        schedule,
      });
    }).toThrow('No gitlab integration found that matches host example.com');
  });

  it('should instantiate provider with single simple discovery config', () => {
    const schedule = new PersistingTaskRunner();
    const config = new ConfigReader(mock.config_single_integration);
    const providers = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
    });

    expect(providers).toHaveLength(1);
    expect(providers[0].getProviderName()).toEqual(
      'GitlabDiscoveryEntityProvider:test-id',
    );
  });

  it('should instantiate providers when multiple discovery configs', () => {
    const schedule = new PersistingTaskRunner();
    const config = new ConfigReader(mock.config_double_integration);
    const providers = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
    });

    expect(providers).toHaveLength(2);
    expect(providers[0].getProviderName()).toEqual(
      'GitlabDiscoveryEntityProvider:test-id',
    );
    expect(providers[1].getProviderName()).toEqual(
      'GitlabDiscoveryEntityProvider:second-test',
    );
  });
});

describe('GitlabDiscoveryEntityProvider - refresh', () => {
  it('should apply full update on scheduled execution', async () => {
    const config = new ConfigReader(mock.config_no_org_integration);
    const schedule = new PersistingTaskRunner();
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
    })[0];
    expect(provider.getProviderName()).toEqual(
      'GitlabDiscoveryEntityProvider:test-id',
    );

    // Mock the GitLabClient listProjects method to verify default parameters
    const originalListProjects = (provider as any).gitLabClient.listProjects;
    const mockListProjects = jest.fn().mockImplementation(async options => {
      // Verify default parameters: archived=false and simple=true (since skipForkedRepos=false by default)
      expect(options).toMatchObject({
        group: 'group1',
        per_page: 50,
        archived: false,
        simple: true, // Should be set since skipForkedRepos defaults to false
      });
      // Call the original method to maintain test behavior
      return originalListProjects.call((provider as any).gitLabClient, options);
    });
    (provider as any).gitLabClient.listProjects = mockListProjects;

    await provider.connect(entityProviderConnection);

    const taskDef = schedule.getTasks()[0];
    expect(taskDef.id).toEqual('GitlabDiscoveryEntityProvider:test-id:refresh');
    await (taskDef.fn as () => Promise<void>)();

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledTimes(1);
    expect(entityProviderConnection.applyMutation).toHaveBeenCalledWith({
      type: 'full',
      entities: mock.expected_location_entities_default_branch.filter(
        entity =>
          !entity.entity.metadata.annotations[
            'backstage.io/managed-by-location'
          ].includes('awesome'),
      ),
    });
  });

  it('should not apply the full update when the scheduled task is aborted', async () => {
    const schedule = new PersistingTaskRunner();
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(
      new ConfigReader(mock.config_no_org_integration),
      { logger, schedule },
    )[0];
    const controller = new AbortController();
    const originalListProjects = (provider as any).gitLabClient.listProjects;
    const mockListProjects = jest.fn().mockImplementation(async options => {
      controller.abort();
      return originalListProjects.call((provider as any).gitLabClient, options);
    });
    (provider as any).gitLabClient.listProjects = mockListProjects;

    await provider.connect(entityProviderConnection);
    const fn = schedule.getTasks()[0].fn;

    await expect(fn(controller.signal)).rejects.toThrow('aborted');
    expect(mockListProjects).toHaveBeenCalledTimes(1);
    expect(entityProviderConnection.applyMutation).not.toHaveBeenCalled();

    await fn(new AbortController().signal);
    expect(entityProviderConnection.applyMutation).toHaveBeenCalledTimes(1);
  });

  it('should stop fetching repository tree pages when a scheduled scan is aborted', async () => {
    const schedule = new PersistingTaskRunner();
    const applyMutation = jest.fn();
    const provider = GitlabDiscoveryEntityProvider.fromConfig(
      new ConfigReader(mock.config_single_integration_wildcard_entity_filename),
      { logger, schedule },
    )[0];
    const controller = new AbortController();
    const reason = new Error('Scheduled refresh timed out');
    const listProjectTree = jest
      .spyOn((provider as any).gitLabClient, 'listProjectTree')
      .mockImplementation(async () => {
        controller.abort(reason);
        return {
          items: [{ type: 'blob', path: 'service/catalog-info.yaml' }],
          nextPage: 2,
        };
      });

    await provider.connect({ applyMutation, refresh: jest.fn() });
    await expect(schedule.getTasks()[0].fn(controller.signal)).rejects.toBe(
      reason,
    );
    expect(listProjectTree).toHaveBeenCalledTimes(1);
    expect(listProjectTree).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ signal: controller.signal }),
    );
    expect(applyMutation).not.toHaveBeenCalled();
  });

  it('should filter found projects based on a provided project pattern', async () => {
    const config = new ConfigReader(
      mock.config_single_integration_project_pattern,
    );
    const schedule = new PersistingTaskRunner();
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
    })[0];

    const projectPattern =
      mock.config_single_integration_project_pattern.catalog.providers.gitlab[
        'test-id'
      ].projectPattern;

    await provider.connect(entityProviderConnection);

    await provider.refresh(logger);

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledWith({
      type: 'full',
      entities: mock.expected_location_entities_default_branch.filter(
        entity =>
          entity.entity.metadata.annotations[
            'backstage.io/managed-by-location'
          ].includes(projectPattern) &&
          !entity.entity.metadata.annotations[
            'backstage.io/managed-by-location'
          ].includes('awesome'),
      ),
    });
  });

  it('should discover all wildcard matches in a project tree', async () => {
    const config = new ConfigReader(
      mock.config_single_integration_wildcard_entity_filename,
    );
    const schedule = new PersistingTaskRunner();
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
    })[0];

    await provider.connect(entityProviderConnection);
    await provider.refresh(logger);

    const mutationCalls = (entityProviderConnection.applyMutation as jest.Mock)
      .mock.calls;
    const lastCall = mutationCalls[mutationCalls.length - 1][0];
    const targets = lastCall.entities.map(
      (entity: any) => entity.entity.spec.target,
    );

    expect(targets).toContain(
      'https://example.com/group1/test-repo1/-/blob/main/catalog-info.yaml',
    );
    expect(targets).toContain(
      'https://example.com/group1/test-repo1/-/blob/main/service/catalog-info.yaml',
    );
  });

  it('should discover both yaml and yml catalog files with a glob pattern', async () => {
    const config = new ConfigReader(
      mock.config_single_integration_wildcard_entity_filename_yaml_and_yml,
    );
    const schedule = new PersistingTaskRunner();
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
    })[0];

    await provider.connect(entityProviderConnection);
    await provider.refresh(logger);

    const mutationCalls = (entityProviderConnection.applyMutation as jest.Mock)
      .mock.calls;
    const lastCall = mutationCalls[mutationCalls.length - 1][0];
    const targets = lastCall.entities.map(
      (entity: any) => entity.entity.spec.target,
    );

    expect(targets).toContain(
      'https://example.com/group1/test-repo1/-/blob/main/service/catalog-info.yaml',
    );
    expect(targets).toContain(
      'https://example.com/group1/test-repo1/-/blob/main/apps/catalog-info.yml',
    );
  });

  it.each([
    {
      mode: 'glob patterns',
      config: mock.config_single_integration_wildcard_entity_filename,
      method: 'listProjectTree',
    },
    {
      mode: 'exact filenames',
      config: mock.config_single_integration,
      method: 'hasFile',
    },
  ])(
    'should preserve the snapshot when a project scan fails using $mode',
    async ({ config, method }) => {
      const schedule = new PersistingTaskRunner();
      const applyMutation = jest.fn();
      const entityProviderConnection: EntityProviderConnection = {
        applyMutation,
        refresh: jest.fn(),
      };
      const provider = GitlabDiscoveryEntityProvider.fromConfig(
        new ConfigReader(config),
        { logger, schedule },
      )[0];

      await provider.connect(entityProviderConnection);
      await provider.refresh(logger);
      const previousMutation = applyMutation.mock.calls[0][0];
      expect(previousMutation.type).toBe('full');
      expect(previousMutation.entities.length).toBeGreaterThan(0);
      applyMutation.mockClear();

      const client = (provider as any).gitLabClient;
      const originalScan = client[method];
      const error = new TypeError('fetch failed');
      const scan = jest
        .spyOn(client, method)
        .mockImplementation(async (...args: unknown[]) => {
          if (args[0] === 2) {
            throw error;
          }
          return originalScan.apply(client, args);
        });

      await expect(provider.refresh(logger)).rejects.toThrow(error);
      expect(scan.mock.calls[0][0]).toBe(1);
      expect(scan.mock.calls.map(args => args[0])).toEqual([1, 2]);
      expect(applyMutation).not.toHaveBeenCalled();

      scan.mockRestore();
      await expect(provider.refresh(logger)).resolves.toBeUndefined();
      expect(applyMutation).toHaveBeenCalledTimes(1);
      expect(applyMutation).toHaveBeenCalledWith(previousMutation);

      applyMutation.mockClear();
      const emptyScan = jest
        .spyOn(client, method)
        .mockResolvedValue(method === 'hasFile' ? false : { items: [] });
      await provider.refresh(logger);
      expect(applyMutation).toHaveBeenCalledTimes(1);
      expect(applyMutation).toHaveBeenCalledWith({
        type: 'full',
        entities: [],
      });
      emptyScan.mockRestore();
    },
  );

  it('should not apply a mutation when a repository tree request returns 503', async () => {
    const applyMutation = jest.fn();
    const provider = GitlabDiscoveryEntityProvider.fromConfig(
      new ConfigReader(mock.config_single_integration_wildcard_entity_filename),
      { logger, schedule: new PersistingTaskRunner() },
    )[0];
    await provider.connect({ applyMutation, refresh: jest.fn() });
    await provider.refresh(logger);
    const previousMutation = applyMutation.mock.calls[0][0];
    applyMutation.mockClear();

    server.use(
      http.get(
        'https://example.com/api/v4/projects/2/repository/tree',
        () => new HttpResponse(null, { status: 503 }),
      ),
    );

    await expect(provider.refresh(logger)).rejects.toThrow(
      'Expected 200 but got 503',
    );
    expect(applyMutation).not.toHaveBeenCalled();

    server.resetHandlers();
    await provider.refresh(logger);
    expect(applyMutation).toHaveBeenCalledTimes(1);
    expect(applyMutation).toHaveBeenCalledWith(previousMutation);
  });

  it.each(['catalog-info.{yaml,yml}', '**/catalog-info.{yaml,yml}'])(
    'should discover brace pattern %s using the repository tree',
    async entityFilename => {
      const baseConfig =
        mock.config_single_integration_wildcard_entity_filename;
      const config = new ConfigReader({
        ...baseConfig,
        catalog: {
          providers: {
            gitlab: {
              'test-id': {
                ...baseConfig.catalog.providers.gitlab['test-id'],
                entityFilename,
              },
            },
          },
        },
      });
      server.use(
        http.get(
          'https://example.com/api/v4/projects/:id/repository/tree',
          () =>
            HttpResponse.json(
              [
                'catalog-info.yaml',
                'catalog-info.yml',
                'service/catalog-info.yaml',
                'README.md',
              ].map(filePath => ({
                id: filePath,
                name: filePath.split('/').pop(),
                path: filePath,
                type: 'blob',
              })),
              { headers: { 'x-next-page': '' } },
            ),
        ),
      );
      const applyMutation = jest.fn();
      const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
        logger,
        schedule: new PersistingTaskRunner(),
      })[0];
      await provider.connect({ applyMutation, refresh: jest.fn() });
      await provider.refresh(logger);

      expect(applyMutation).toHaveBeenCalledTimes(1);
      const targets = applyMutation.mock.calls[0][0].entities.map(
        (entity: any) => entity.entity.spec.target,
      );
      const baseUrl = 'https://example.com/group1/test-repo1/-/blob/main/';
      expect(targets).toContain(`${baseUrl}catalog-info.yaml`);
      expect(targets).toContain(`${baseUrl}catalog-info.yml`);
      expect(targets).not.toContain(`${baseUrl}README.md`);
      expect(targets.includes(`${baseUrl}service/catalog-info.yaml`)).toBe(
        entityFilename.startsWith('**/'),
      );
    },
  );

  it('should encode discovered file paths without losing reserved characters', async () => {
    const filePath = 'team#1/100% ready?/catalog-info.yaml';
    server.use(
      http.get('https://example.com/api/v4/projects/1/repository/tree', () =>
        HttpResponse.json([
          { id: '1', name: 'catalog-info.yaml', path: filePath, type: 'blob' },
        ]),
      ),
    );
    const applyMutation = jest.fn();
    const provider = GitlabDiscoveryEntityProvider.fromConfig(
      new ConfigReader(mock.config_single_integration_wildcard_entity_filename),
      { logger, schedule: new PersistingTaskRunner() },
    )[0];
    await provider.connect({ applyMutation, refresh: jest.fn() });
    await provider.refresh(logger);

    const targets = applyMutation.mock.calls[0][0].entities.map(
      (entity: any) => entity.entity.spec.target,
    );
    const target =
      'https://example.com/group1/test-repo1/-/blob/main/team%231/100%25%20ready%3F/catalog-info.yaml';
    expect(targets).toContain(target);
    await expect(
      getGitLabFileFetchUrl(target, {
        host: 'example.com',
        apiBaseUrl: 'https://example.com/api/v4',
        baseUrl: 'https://example.com',
      }),
    ).resolves.toBe(
      `https://example.com/api/v4/projects/group1%2Ftest-repo1/repository/files/${encodeURIComponent(
        filePath,
      )}/raw?ref=main`,
    );
  });

  it('should filter fork projects', async () => {
    const config = new ConfigReader(mock.config_single_integration_skip_forks);
    const schedule = new PersistingTaskRunner();
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
    })[0];

    await provider.connect(entityProviderConnection);

    await provider.refresh(logger);

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledWith({
      type: 'full',
      entities: mock.expected_location_entities_default_branch.filter(
        entity =>
          !entity.entity.metadata.annotations[
            'backstage.io/managed-by-location'
          ].includes('forked') &&
          !entity.entity.metadata.annotations[
            'backstage.io/managed-by-location'
          ].includes('awesome'),
      ),
    });
  });

  it('should include archived projects', async () => {
    const config = new ConfigReader(
      mock.config_single_integration_include_archived,
    );
    const schedule = new PersistingTaskRunner();
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
    })[0];

    await provider.connect(entityProviderConnection);

    await provider.refresh(logger);

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledWith({
      type: 'full',
      entities: mock.expected_location_entities_including_archived.filter(
        entity =>
          !entity.entity.metadata.annotations[
            'backstage.io/managed-by-location'
          ].includes('awesome'),
      ),
    });
  });

  it('should filter projects marked for deletion when skipReposMarkedForDeletion is true', async () => {
    const config = new ConfigReader(
      mock.config_single_integration_skip_marked_for_deletion,
    );
    const schedule = new PersistingTaskRunner();
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
    })[0];

    await provider.connect(entityProviderConnection);

    await provider.refresh(logger);

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledWith({
      type: 'full',
      entities: mock.expected_location_entities_default_branch.filter(
        entity =>
          !entity.entity.metadata.annotations[
            'backstage.io/managed-by-location'
          ].includes('pending-delete') &&
          !entity.entity.metadata.annotations[
            'backstage.io/managed-by-location'
          ].includes('awesome'),
      ),
    });
  });

  it('should filter repositories that are excluded', async () => {
    const config = new ConfigReader(
      mock.config_single_integration_exclude_repos,
    );
    const schedule = new PersistingTaskRunner();
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
    })[0];

    await provider.connect(entityProviderConnection);

    await provider.refresh(logger);

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledWith({
      type: 'full',
      entities: mock.expected_location_entities_default_branch.filter(
        entity =>
          !entity.entity.metadata.annotations[
            'backstage.io/managed-by-location'
          ].includes('test-repo1') &&
          !entity.entity.metadata.annotations[
            'backstage.io/managed-by-location'
          ].includes('awesome'),
      ),
    });
  });

  // branch and fallback branch are undefined in the config
  it('should ingest catalog from project default branch only', async () => {
    const config = new ConfigReader(mock.config_single_integration);
    const schedule = new PersistingTaskRunner();
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
    })[0];

    await provider.connect(entityProviderConnection);

    await provider.refresh(logger);

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledWith({
      type: 'full',
      entities: mock.expected_location_entities_default_branch.filter(
        entity =>
          !entity.entity.metadata.annotations[
            'backstage.io/managed-by-location'
          ].includes('awesome'),
      ),
    });
  });

  // should use search to find entities to process
  it('should find catalog from finding projects', async () => {
    const config = new ConfigReader(mock.config_single_integration_with_search);
    const schedule = new PersistingTaskRunner();
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
    })[0];

    expect((provider as any).config.useSearch).toBe(true);

    await provider.connect(entityProviderConnection);

    await provider.refresh(logger);

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledWith({
      type: 'full',
      entities: mock.expected_location_from_search_on_group_1,
    });
  });

  // branch was set in the config
  it('should ingest catalog from specific branch only', async () => {
    const config = new ConfigReader(
      mock.config_single_integration_specific_branch,
    );
    const schedule = new PersistingTaskRunner();
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
    })[0];

    await provider.connect(entityProviderConnection);

    await provider.refresh(logger);

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledWith({
      type: 'full',
      entities: mock.expected_location_entities_specific_branch.filter(
        entity =>
          !entity.entity.metadata.annotations[
            'backstage.io/managed-by-location'
          ].includes('awesome'),
      ),
    });
  });

  // fallback branch was set in the config
  it('should ingest catalog from default or fallback branch', async () => {
    const config = new ConfigReader(mock.config_fallbackBranch_branch);
    const schedule = new PersistingTaskRunner();
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
    })[0];

    await provider.connect(entityProviderConnection);

    await provider.refresh(logger);

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledWith({
      type: 'full',
      entities: mock.expected_location_entities_fallback_branch.filter(
        entity =>
          !entity.entity.metadata.annotations[
            'backstage.io/managed-by-location'
          ].includes('awesome'),
      ),
    });
  });

  it('should ignore projects outside group scope', async () => {
    const config = new ConfigReader(mock.config_single_integration_group);
    const schedule = new PersistingTaskRunner();
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
    })[0];

    const configured_group =
      mock.config_single_integration_group.catalog.providers.gitlab['test-id']
        .group;

    await provider.connect(entityProviderConnection);

    await provider.refresh(logger);

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledWith({
      type: 'full',
      entities: mock.expected_location_entities_default_branch.filter(entity =>
        entity.entity.metadata.annotations[
          'backstage.io/managed-by-location'
        ].includes(configured_group),
      ),
    });
  });

  it('should throw error when useSearch is combined with glob patterns', async () => {
    const config = new ConfigReader({
      integrations: {
        gitlab: [
          {
            host: 'gitlab.com',
            apiBaseUrl: 'https://gitlab.com/api/v4',
            token: 'token',
          },
        ],
      },
      catalog: {
        providers: {
          gitlab: {
            testProvider: {
              host: 'gitlab.com',
              entityFilename: '**/catalog-info.y?(a)ml', // glob pattern
              useSearch: true, // This combination should error
            },
          },
        },
      },
    });

    const schedule = new PersistingTaskRunner();
    const testLogger = mockServices.logger.mock();
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };

    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger: testLogger,
      schedule,
    })[0];

    await provider.connect(entityProviderConnection);

    await expect(provider.refresh(testLogger)).rejects.toThrow(
      'useSearch=true does not support glob patterns in entityFilename',
    );
  });
});
describe('GitlabDiscoveryEntityProvider - events', () => {
  it('should ignore push event if project is forked', async () => {
    const config = new ConfigReader(mock.config_single_integration_skip_forks);

    const schedule = new PersistingTaskRunner();
    const events = DefaultEventsService.create({ logger });

    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
      events,
    })[0];

    await provider.connect(entityProviderConnection);

    await events.publish(mock.push_add_event_forked);

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledTimes(0);
  });

  it(`should skip refresh and mutation when project pattern doesn't match`, async () => {
    const config = new ConfigReader(mock.config_unmatched_project_integration);
    const schedule = new PersistingTaskRunner();
    const events = DefaultEventsService.create({ logger });
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
      events,
    })[0];

    await provider.connect(entityProviderConnection);

    await events.publish(mock.push_add_event);

    expect(entityProviderConnection.refresh).toHaveBeenCalledTimes(0);
    expect(entityProviderConnection.applyMutation).toHaveBeenCalledTimes(0);
  });

  it('should ignore projects outside group scope', async () => {
    const config = new ConfigReader(mock.config_single_integration_group);
    const schedule = new PersistingTaskRunner();
    const events = DefaultEventsService.create({ logger });
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
      events,
    })[0];

    await provider.connect(entityProviderConnection);

    await events.publish(mock.push_add_event_unmatched_group);

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledTimes(0);
  });
  it('should apply delta mutations on added files from push event', async () => {
    const config = new ConfigReader(mock.config_single_integration);

    const schedule = new PersistingTaskRunner();
    const events = DefaultEventsService.create({ logger });
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
      events,
    })[0];

    await provider.connect(entityProviderConnection);

    await events.publish(mock.push_add_event);

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledTimes(1);
    expect(entityProviderConnection.applyMutation).toHaveBeenCalledWith({
      type: 'delta',
      added: mock.expected_added_location_entities,
      removed: [],
    });
  });

  it('should apply delta mutations on removed files from push event', async () => {
    const config = new ConfigReader(mock.config_single_integration);
    const schedule = new PersistingTaskRunner();
    const events = DefaultEventsService.create({ logger });
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
      events,
    })[0];

    await provider.connect(entityProviderConnection);

    await events.publish(mock.push_remove_event);

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledTimes(1);
    expect(entityProviderConnection.applyMutation).toHaveBeenCalledWith({
      type: 'delta',
      added: [],
      removed: mock.expected_removed_location_entities,
    });
  });

  it('should call refresh on added files from push event', async () => {
    const config = new ConfigReader(mock.config_single_integration);
    const schedule = new PersistingTaskRunner();
    const events = DefaultEventsService.create({ logger });
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
      events,
    })[0];

    await provider.connect(entityProviderConnection);

    const url = `https://example.com/group1/test-repo1`;

    await events.publish(mock.push_modif_event);

    expect(entityProviderConnection.refresh).toHaveBeenCalledTimes(1);
    expect(entityProviderConnection.refresh).toHaveBeenCalledWith({
      keys: [
        `url:${url}/-/tree/main/catalog-info.yaml`,
        `url:${url}/-/blob/main/catalog-info.yaml`,
      ],
    });
    expect(entityProviderConnection.applyMutation).toHaveBeenCalledTimes(0);
  });

  const pathCases = [
    ['team one/catalog-info.yaml', 'team one/catalog-info.yaml'],
    ['team one/catalog-info.y?(a)ml', 'team%20one/catalog-info.yaml'],
  ];

  it.each(pathCases)('uses push URLs for %s', async (pattern, targetPath) => {
    const config = new ConfigReader({
      ...mock.config_single_integration,
      catalog: {
        providers: {
          gitlab: {
            'test-id': {
              ...(mock.config_single_integration as any).catalog.providers
                .gitlab['test-id'],
              entityFilename: pattern,
            },
          },
        },
      },
    });
    server.use(
      http.head(
        'https://example.com/api/v4/projects/1/repository/files/team%20one%2Fcatalog-info.yaml',
        () => new HttpResponse(null, { status: 200 }),
      ),
      http.get('https://example.com/api/v4/projects/1/repository/tree', () =>
        HttpResponse.json([
          {
            id: '1',
            name: 'catalog-info.yaml',
            path: 'team one/catalog-info.yaml',
            type: 'blob',
          },
        ]),
      ),
    );
    const schedule = new PersistingTaskRunner();
    const events = DefaultEventsService.create({ logger });
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
      events,
    })[0];

    await provider.connect(entityProviderConnection);

    const basePayload = mock.push_add_event.eventPayload as Record<
      string,
      unknown
    >;
    const commit = (basePayload.commits as any[])[0];
    const url = 'https://example.com/group1/test-repo1';

    await events.publish({
      topic: 'gitlab.push',
      metadata: { 'x-gitlab-event': 'Push Hook' },
      eventPayload: {
        ...basePayload,
        commits: [
          {
            ...commit,
            added: [
              'team one/catalog-info.yaml',
              'catalog-info.yaml',
              'services/a/team one/catalog-info.yaml',
            ],
            modified: [
              'team one/catalog-info.yaml',
              'services/a/team one/catalog-info.yaml',
            ],
            removed: [],
          },
        ],
      },
    });

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledTimes(1);
    const mutation = (entityProviderConnection.applyMutation as jest.Mock).mock
      .calls[0][0];
    expect(mutation.removed).toEqual([]);
    expect(mutation.added).toHaveLength(1);
    expect(mutation.added[0].entity.spec.target).toBe(
      `${url}/-/blob/main/${targetPath}`,
    );
    expect(entityProviderConnection.refresh).toHaveBeenCalledWith({
      keys: [
        `url:${url}/-/tree/main/${targetPath}`,
        `url:${url}/-/blob/main/${targetPath}`,
      ],
    });
  });

  it('should ignore push events from non-configured branches without scanning the repository', async () => {
    const config = new ConfigReader(
      mock.config_single_integration_wildcard_entity_filename,
    );
    const schedule = new PersistingTaskRunner();
    const events = DefaultEventsService.create({ logger });
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
      events,
    })[0];
    const gitLabClient = (provider as any).gitLabClient;
    const getProjectById = jest.spyOn(gitLabClient, 'getProjectById');
    const listProjectTree = jest.spyOn(gitLabClient, 'listProjectTree');

    await provider.connect(entityProviderConnection);

    const basePayload = mock.push_remove_event.eventPayload as Record<
      string,
      unknown
    >;
    const featureBranchEvent = {
      topic: 'gitlab.push',
      metadata: { 'x-gitlab-event': 'Push Hook' },
      eventPayload: {
        ...basePayload,
        ref: 'refs/heads/feature-branch',
        ref_protected: false,
      },
    };

    await events.publish(featureBranchEvent);

    expect(getProjectById).toHaveBeenCalledTimes(1);
    expect(listProjectTree).not.toHaveBeenCalled();
    expect(entityProviderConnection.applyMutation).toHaveBeenCalledTimes(0);
    expect(entityProviderConnection.refresh).toHaveBeenCalledTimes(0);
  });

  it('should derive added locations from the fetched project rather than the event payload', async () => {
    const config = new ConfigReader(mock.config_single_integration);

    const schedule = new PersistingTaskRunner();
    const events = DefaultEventsService.create({ logger });
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
      events,
    })[0];

    await provider.connect(entityProviderConnection);

    const basePayload = mock.push_add_event.eventPayload as Record<
      string,
      unknown
    >;
    const forgedProjectEvent = {
      topic: 'gitlab.push',
      metadata: { 'x-gitlab-event': 'Push Hook' },
      eventPayload: {
        ...basePayload,
        project: {
          ...(basePayload.project as Record<string, unknown>),
          web_url: 'https://attacker.example.com/attacker-repo',
        },
      },
    };

    await events.publish(forgedProjectEvent);

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledTimes(1);
    const mutation = (entityProviderConnection.applyMutation as jest.Mock).mock
      .calls[0][0];
    expect(mutation.type).toBe('delta');
    expect(mutation.added).toEqual(mock.expected_added_location_entities);
    expect(JSON.stringify(mutation)).not.toContain('attacker');
  });

  it('should remove only locations derived from the fetched project', async () => {
    const config = new ConfigReader(mock.config_single_integration);

    const schedule = new PersistingTaskRunner();
    const events = DefaultEventsService.create({ logger });
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
      events,
    })[0];

    await provider.connect(entityProviderConnection);

    const basePayload = mock.push_remove_event.eventPayload as Record<
      string,
      unknown
    >;
    const forgedProjectEvent = {
      topic: 'gitlab.push',
      metadata: { 'x-gitlab-event': 'Push Hook' },
      eventPayload: {
        ...basePayload,
        project: {
          ...(basePayload.project as Record<string, unknown>),
          web_url: 'https://attacker.example.com/attacker-repo',
        },
      },
    };

    await events.publish(forgedProjectEvent);

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledTimes(1);
    const mutation = (entityProviderConnection.applyMutation as jest.Mock).mock
      .calls[0][0];
    expect(mutation.type).toBe('delta');
    expect(mutation.removed).toEqual(mock.expected_removed_location_entities);
    expect(JSON.stringify(mutation)).not.toContain('attacker');
  });

  it('should derive refresh keys from the fetched project rather than the event payload', async () => {
    const config = new ConfigReader(mock.config_single_integration);

    const schedule = new PersistingTaskRunner();
    const events = DefaultEventsService.create({ logger });
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
      events,
    })[0];

    await provider.connect(entityProviderConnection);

    const basePayload = mock.push_modif_event.eventPayload as Record<
      string,
      unknown
    >;
    const forgedProjectEvent = {
      topic: 'gitlab.push',
      metadata: { 'x-gitlab-event': 'Push Hook' },
      eventPayload: {
        ...basePayload,
        project: {
          ...(basePayload.project as Record<string, unknown>),
          web_url: 'https://attacker.example.com/attacker-repo',
        },
      },
    };

    await events.publish(forgedProjectEvent);

    expect(entityProviderConnection.refresh).toHaveBeenCalledTimes(1);
    const refresh = (entityProviderConnection.refresh as jest.Mock).mock
      .calls[0][0];
    expect(refresh).toEqual({
      keys: [
        'url:https://example.com/group1/test-repo1/-/tree/main/catalog-info.yaml',
        'url:https://example.com/group1/test-repo1/-/blob/main/catalog-info.yaml',
      ],
    });
    expect(entityProviderConnection.applyMutation).toHaveBeenCalledTimes(0);
  });

  it('should filter push events by the default branch of the fetched project', async () => {
    const config = new ConfigReader(mock.config_single_integration);

    const schedule = new PersistingTaskRunner();
    const events = DefaultEventsService.create({ logger });
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
      events,
    })[0];

    await provider.connect(entityProviderConnection);

    const basePayload = mock.push_add_event.eventPayload as Record<
      string,
      unknown
    >;
    const forgedBranchEvent = {
      topic: 'gitlab.push',
      metadata: { 'x-gitlab-event': 'Push Hook' },
      eventPayload: {
        ...basePayload,
        ref: 'refs/heads/attacker-branch',
        project: {
          ...(basePayload.project as Record<string, unknown>),
          default_branch: 'attacker-branch',
          web_url: 'https://attacker.example.com/attacker-repo',
        },
      },
    };

    await events.publish(forgedBranchEvent);

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledTimes(0);
    expect(entityProviderConnection.refresh).toHaveBeenCalledTimes(0);
  });

  it('should ignore committed paths that do not resolve within the project', async () => {
    const config = new ConfigReader(mock.config_single_integration);

    const schedule = new PersistingTaskRunner();
    const events = DefaultEventsService.create({ logger });
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
      events,
    })[0];

    await provider.connect(entityProviderConnection);

    const basePayload = mock.push_add_event.eventPayload as Record<
      string,
      unknown
    >;
    const traversalEvent = {
      topic: 'gitlab.push',
      metadata: { 'x-gitlab-event': 'Push Hook' },
      eventPayload: {
        ...basePayload,
        commits: [
          {
            id: 'ce53673ebe13a961a6b937411019e7c1db79741f',
            message: 'test',
            title: 'test',
            timestamp: '2024-01-24T14:16:55+00:00',
            url: 'https://example.com/group1/test-repo1/-/commit/ce53673ebe13a961a6b937411019e7c1db79741f',
            author: {
              name: 'Tom Sawyer',
              email: 'tom.sawyer@email.com',
            },
            added: [
              '../escape/catalog-info.yaml',
              '%2e%2e%2fescape/catalog-info.yaml',
              '/rooted/catalog-info.yaml',
              'folder/./catalog-info.yaml',
              'folder/../catalog-info.yaml',
              'x/.\t./catalog-info.yaml',
              'x/.\t./.\t./.\t./.\t./attacker/repo/-/blob/main/catalog-info.yaml',
              'x/.\n./catalog-info.yaml',
              'nested/catalog-info.yaml',
            ],
            modified: [],
            removed: [],
          },
        ],
      },
    };

    await events.publish(traversalEvent);

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledTimes(1);
    const mutation = (entityProviderConnection.applyMutation as jest.Mock).mock
      .calls[0][0];
    expect(
      mutation.added.map((entity: any) => entity.entity.spec.target),
    ).toEqual([
      'https://example.com/group1/test-repo1/-/blob/main/nested/catalog-info.yaml',
    ]);
  });

  it('should process matching glob additions and removals without scanning the tree', async () => {
    const listTree = jest.fn(() => HttpResponse.json([]));
    server.use(
      http.get(
        'https://example.com/api/v4/projects/1/repository/tree',
        listTree,
      ),
    );
    const config = new ConfigReader(
      mock.config_single_integration_wildcard_entity_filename,
    );
    const schedule = new PersistingTaskRunner();
    const events = DefaultEventsService.create({ logger });
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
      events,
    })[0];

    await provider.connect(entityProviderConnection);
    await events.publish(mock.push_add_event);

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledWith({
      type: 'delta',
      added: expect.arrayContaining([
        expect.objectContaining({
          entity: expect.objectContaining({
            spec: expect.objectContaining({
              target:
                'https://example.com/group1/test-repo1/-/blob/main/cool-folder-1/cool-folder-2/catalog-info.yaml',
            }),
          }),
        }),
      ]),
      removed: [],
    });

    await events.publish(mock.push_remove_event);

    expect(entityProviderConnection.applyMutation).toHaveBeenLastCalledWith({
      type: 'delta',
      added: [],
      removed: mock.expected_removed_location_entities,
    });
    expect(listTree).not.toHaveBeenCalled();
  });

  it('should ignore matching glob pushes from excluded projects without scanning the tree', async () => {
    const config = ConfigReader.fromConfigs([
      {
        context: 'base config',
        data: mock.config_single_integration_wildcard_entity_filename,
      },
      {
        context: 'excluded project',
        data: {
          catalog: {
            providers: {
              gitlab: { 'test-id': { excludeRepos: ['group1/test-repo1'] } },
            },
          },
        },
      },
    ]);
    const listTree = jest.fn(() => HttpResponse.json([]));
    server.use(
      http.get(
        'https://example.com/api/v4/projects/1/repository/tree',
        listTree,
      ),
    );
    const events = DefaultEventsService.create({ logger });
    const applyMutation = jest.fn();
    const refresh = jest.fn();
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule: new PersistingTaskRunner(),
      events,
    })[0];

    await provider.connect({ applyMutation, refresh });
    await events.publish(mock.push_add_event);

    expect(listTree).not.toHaveBeenCalled();
    expect(applyMutation).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it('should ignore projects when none of the groups regex patterns match', async () => {
    const config = new ConfigReader(mock.config_groupPatterns_only_noMatch);

    const schedule = new PersistingTaskRunner();
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
    })[0];

    await provider.connect(entityProviderConnection);

    await provider.refresh(logger);

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledWith({
      type: 'full',
      entities: [],
    });

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledTimes(1); // No entities should be applied
  });

  it('should include only the project that matches one of the group regex patterns', async () => {
    const config = new ConfigReader(mock.config_groupPatterns_only_Match1Group);

    const schedule = new PersistingTaskRunner();
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
    })[0];

    await provider.connect(entityProviderConnection);

    await provider.refresh(logger);

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledWith({
      type: 'full',
      entities: mock.expected_location_entities_default_branch.filter(
        entity =>
          entity.entity.metadata.annotations[
            'backstage.io/managed-by-location'
          ].includes('/group1/'), // Only projects in 'group2' should match
      ),
    });

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledTimes(1); // Only one matching project should be applied
  });

  it('should include projects that match multiple group regex patterns', async () => {
    const config = new ConfigReader(mock.config_groupPatterns_multiple_matches);

    const schedule = new PersistingTaskRunner();
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
    })[0];

    await provider.connect(entityProviderConnection);

    await provider.refresh(logger);

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledWith({
      type: 'full',
      entities: mock.expected_location_entities_default_branch.filter(
        entity =>
          entity.entity.metadata.annotations[
            'backstage.io/managed-by-location'
          ].includes('/group1/') ||
          entity.entity.metadata.annotations[
            'backstage.io/managed-by-location'
          ].includes('/group2/'),
      ),
    });

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledTimes(1); // Projects from both groups should be applied
  });

  it('should not create duplicate locations when multiple groupPatterns match the same group', async () => {
    const config = new ConfigReader(mock.config_groupPatterns_duplicate_match);

    const schedule = new PersistingTaskRunner();
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };
    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
    })[0];

    await provider.connect(entityProviderConnection);

    await provider.refresh(logger);

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledWith({
      type: 'full',
      entities: mock.expected_location_entities_default_branch.filter(entity =>
        entity.entity.metadata.annotations[
          'backstage.io/managed-by-location'
        ].includes('/group1/'),
      ),
    });

    expect(entityProviderConnection.applyMutation).toHaveBeenCalledTimes(1);
  });
});

describe('GitlabDiscoveryEntityProvider - simple parameter', () => {
  it('should pass simple=true when skipForkedRepos is false', async () => {
    const config = new ConfigReader({
      integrations: {
        gitlab: [
          {
            host: 'example.com',
            apiBaseUrl: 'https://example.com/api/v4',
            token: 'test-token',
          },
        ],
      },
      catalog: {
        providers: {
          gitlab: {
            'test-id': {
              host: 'example.com',
              group: 'test-group',
              skipForkedRepos: false,
            },
          },
        },
      },
    });

    const schedule = new PersistingTaskRunner();
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };

    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
    })[0];

    // Mock the GitLabClient listProjects method to verify parameters
    const mockListProjects = jest.fn().mockResolvedValue({
      items: [],
      nextPage: undefined,
    });

    (provider as any).gitLabClient.listProjects = mockListProjects;

    await provider.connect(entityProviderConnection);
    await provider.refresh(logger);

    expect(mockListProjects).toHaveBeenCalledWith({
      group: 'test-group',
      page: undefined,
      per_page: 50,
      archived: false,
      simple: true, // Should be set when skipForkedRepos is false
    });
  });

  it('should not pass simple when skipReposMarkedForDeletion is true', async () => {
    const config = new ConfigReader({
      integrations: {
        gitlab: [
          {
            host: 'example.com',
            apiBaseUrl: 'https://example.com/api/v4',
            token: 'test-token',
          },
        ],
      },
      catalog: {
        providers: {
          gitlab: {
            'test-id': {
              host: 'example.com',
              group: 'test-group',
              skipReposMarkedForDeletion: true,
            },
          },
        },
      },
    });

    const schedule = new PersistingTaskRunner();
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };

    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
    })[0];

    const mockListProjects = jest.fn().mockResolvedValue({
      items: [],
      nextPage: undefined,
    });

    (provider as any).gitLabClient.listProjects = mockListProjects;

    await provider.connect(entityProviderConnection);
    await provider.refresh(logger);

    expect(mockListProjects).toHaveBeenCalledWith(
      expect.objectContaining({
        group: 'test-group',
        per_page: 50,
        archived: false,
      }),
    );
    expect(mockListProjects.mock.calls[0][0]).not.toHaveProperty('simple');
  });

  it('should not pass simple when skipForkedRepos is true', async () => {
    const config = new ConfigReader({
      integrations: {
        gitlab: [
          {
            host: 'example.com',
            apiBaseUrl: 'https://example.com/api/v4',
            token: 'test-token',
          },
        ],
      },
      catalog: {
        providers: {
          gitlab: {
            'test-id': {
              host: 'example.com',
              group: 'test-group',
              skipForkedRepos: true,
            },
          },
        },
      },
    });

    const schedule = new PersistingTaskRunner();
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };

    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
    })[0];

    // Mock the GitLabClient listProjects method to verify parameters
    const mockListProjects = jest.fn().mockResolvedValue({
      items: [],
      nextPage: undefined,
    });

    (provider as any).gitLabClient.listProjects = mockListProjects;

    await provider.connect(entityProviderConnection);
    await provider.refresh(logger);

    expect(mockListProjects).toHaveBeenCalledWith({
      group: 'test-group',
      page: undefined,
      per_page: 50,
      archived: false,
      // simple should not be present when skipForkedRepos is true
    });
  });
});

describe('GitlabDiscoveryEntityProvider - topic parameter', () => {
  it('should pass topic (singular) when topics (plural) is configured', async () => {
    const config = new ConfigReader({
      integrations: {
        gitlab: [
          {
            host: 'example.com',
            apiBaseUrl: 'https://example.com/api/v4',
            token: 'test-token',
          },
        ],
      },
      catalog: {
        providers: {
          gitlab: {
            'test-id': {
              host: 'example.com',
              group: 'test-group',
              topics: ['topic1', 'topic2'],
            },
          },
        },
      },
    });

    const schedule = new PersistingTaskRunner();
    const entityProviderConnection: EntityProviderConnection = {
      applyMutation: jest.fn(),
      refresh: jest.fn(),
    };

    const provider = GitlabDiscoveryEntityProvider.fromConfig(config, {
      logger,
      schedule,
    })[0];

    // Mock the GitLabClient listProjects method to verify parameters
    const mockListProjects = jest.fn().mockResolvedValue({
      items: [],
      nextPage: undefined,
    });

    (provider as any).gitLabClient.listProjects = mockListProjects;

    await provider.connect(entityProviderConnection);
    await provider.refresh(logger);

    expect(mockListProjects).toHaveBeenCalledWith({
      group: 'test-group',
      page: undefined,
      per_page: 50,
      archived: false,
      topic: 'topic1,topic2', // Correct singular 'topic' parameter
      simple: true,
    });
    // Verify the old incorrect 'topics' key is NOT present
    expect(mockListProjects).not.toHaveBeenCalledWith(
      expect.objectContaining({
        topics: expect.anything(),
      }),
    );
  });
});
