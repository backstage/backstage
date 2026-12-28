/*
 * Copyright 2021 The Backstage Authors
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
  LoggerService,
  SchedulerService,
  SchedulerServiceTaskRunner,
} from '@backstage/backend-plugin-api';
import { Config } from '@backstage/config';
import { GitLabIntegration, ScmIntegrations } from '@backstage/integration';
import { LocationSpec } from '@backstage/plugin-catalog-common';
import {
  DeferredEntity,
  EntityProvider,
  EntityProviderConnection,
  locationSpecToLocationEntity,
} from '@backstage/plugin-catalog-node';
import { EventsService } from '@backstage/plugin-events-node';
import type { WebhookPushEventSchema } from '@gitbeaker/rest';
import { randomUUID } from 'node:crypto';
import { Minimatch } from 'minimatch';
import * as path from 'node:path';
import {
  GitLabClient,
  GitLabGroup,
  GitLabProject,
  GitLabRepositoryTreeItem,
  GitlabProviderConfig,
  paginated,
  readGitlabConfigs,
} from '../lib';

const TOPIC_REPO_PUSH = 'gitlab.push';

// Commits in push events list full paths from the repository root. An
// `entityFilename` containing a directory (e.g. `.backstage/catalog-info.yaml`)
// is a path from the repository root and must match exactly, like it does in
// the full scan. A plain filename keeps matching in any directory.
function isCatalogFile(file: string, catalogFile: string): boolean {
  return catalogFile.includes('/')
    ? file === catalogFile
    : path.posix.basename(file) === catalogFile;
}

type Result = {
  scanned: number;
  matches: MatchedProjectFile[];
};

type MatchedProjectFile = {
  project: GitLabProject;
  catalogFile: string;
};

/**
 * Discovers catalog files located in your GitLab instance.
 * The provider will search your GitLab instance's projects and register catalog files matching the configured path
 * as Location entity and via following processing steps add all contained catalog entities.
 * This can be useful as an alternative to static locations or manually adding things to the catalog.
 *
 * @public
 */
// <<< EventSupportChange: implemented EventSubscriber interface
export class GitlabDiscoveryEntityProvider implements EntityProvider {
  private readonly config: GitlabProviderConfig;
  private readonly integration: GitLabIntegration;
  private readonly logger: LoggerService;
  private readonly scheduleFn: () => Promise<void>;
  private connection?: EntityProviderConnection;
  private readonly events?: EventsService;
  private readonly gitLabClient: GitLabClient;
  private readonly catalogFileMatcher: Minimatch;

  static fromConfig(
    config: Config,
    options: {
      logger: LoggerService;
      events?: EventsService;
      schedule?: SchedulerServiceTaskRunner;
      scheduler?: SchedulerService;
    },
  ): GitlabDiscoveryEntityProvider[] {
    if (!options.schedule && !options.scheduler) {
      throw new Error('Either schedule or scheduler must be provided.');
    }

    const providerConfigs = readGitlabConfigs(config);
    const integrations = ScmIntegrations.fromConfig(config).gitlab;
    const providers: GitlabDiscoveryEntityProvider[] = [];

    providerConfigs.forEach(providerConfig => {
      const integration = integrations.byHost(providerConfig.host);
      if (!integration) {
        throw new Error(
          `No gitlab integration found that matches host ${providerConfig.host}`,
        );
      }

      if (!options.schedule && !providerConfig.schedule) {
        throw new Error(
          `No schedule provided neither via code nor config for GitlabDiscoveryEntityProvider:${providerConfig.id}.`,
        );
      }

      const taskRunner =
        options.schedule ??
        options.scheduler!.createScheduledTaskRunner(providerConfig.schedule!);

      providers.push(
        new GitlabDiscoveryEntityProvider({
          ...options,
          config: providerConfig,
          integration,
          taskRunner,
        }),
      );
    });

    return providers;
  }

  /**
   * Constructs a GitlabDiscoveryEntityProvider instance.
   *
   * @param options - Configuration options including config, integration, logger, and taskRunner.
   */
  private constructor(options: {
    config: GitlabProviderConfig;
    integration: GitLabIntegration;
    logger: LoggerService;
    events?: EventsService;
    taskRunner: SchedulerServiceTaskRunner;
  }) {
    this.config = options.config;
    this.integration = options.integration;
    this.logger = options.logger.child({
      target: this.getProviderName(),
    });
    this.scheduleFn = this.createScheduleFn(options.taskRunner);
    this.events = options.events;
    this.gitLabClient = new GitLabClient({
      integration: this.integration,
      logger: this.logger,
    });
    this.catalogFileMatcher = new Minimatch(this.config.catalogFile, {
      dot: true,
      magicalBraces: true,
    });
  }

  getProviderName(): string {
    return `GitlabDiscoveryEntityProvider:${this.config.id}`;
  }

  async connect(connection: EntityProviderConnection): Promise<void> {
    this.connection = connection;
    await this.scheduleFn();

    if (this.events) {
      await this.events.subscribe({
        id: this.getProviderName(),
        topics: [TOPIC_REPO_PUSH],
        onEvent: async params => {
          if (params.topic !== TOPIC_REPO_PUSH) {
            return;
          }

          await this.onRepoPush(params.eventPayload as WebhookPushEventSchema);
        },
      });
    }
  }

  /**
   * Creates a scheduled task runner for refreshing the entity provider.
   *
   * @param taskRunner - The task runner instance.
   * @returns The scheduled function.
   */
  private createScheduleFn(
    taskRunner: SchedulerServiceTaskRunner,
  ): () => Promise<void> {
    return async () => {
      const taskId = `${this.getProviderName()}:refresh`;
      return taskRunner.run({
        id: taskId,
        fn: async signal => {
          const logger = this.logger.child({
            class: GitlabDiscoveryEntityProvider.prototype.constructor.name,
            taskId,
            taskInstanceId: randomUUID(),
          });

          try {
            await this.refreshInternal(logger, signal);
          } catch (error) {
            if (signal.aborted) {
              throw error;
            }
            logger.error(
              `${this.getProviderName()} refresh failed, ${error}`,
              error,
            );
          }
        },
      });
    };
  }

  /**
   * Performs a full scan on the GitLab instance searching for locations to be ingested
   *
   * @param logger - The logger instance for logging.
   */
  async refresh(logger: LoggerService): Promise<void> {
    return this.refreshInternal(logger);
  }

  private async refreshInternal(
    logger: LoggerService,
    signal?: AbortSignal,
  ): Promise<void> {
    if (!this.connection) {
      throw new Error(
        `Gitlab discovery connection not initialized for ${this.getProviderName()}`,
      );
    }

    // Validate that useSearch and glob patterns are not used together
    if (this.config.useSearch && this.catalogFileMatcher.hasMagic()) {
      throw new Error(
        `useSearch=true does not support glob patterns in entityFilename. ` +
          `Either set useSearch=false or use an exact filename without glob patterns. ` +
          `Current entityFilename: '${this.config.catalogFile}'`,
      );
    }

    this.logger.info(
      `Refreshing Gitlab entity discovery using ${
        this.config.useSearch ? 'search' : 'discovery'
      } mode`,
    );

    const shouldUseSearch = this.config.useSearch;

    const locations = shouldUseSearch
      ? await this.searchEntities(signal)
      : await this.getEntities(signal);

    signal?.throwIfAborted();
    await this.connection.applyMutation({
      type: 'full',
      entities: locations.map(location => ({
        locationKey: this.getProviderName(),
        entity: locationSpecToLocationEntity({ location }),
      })),
    });

    logger.info(`Processed ${locations.length} locations`);
  }

  /**
   * Determine the location on GitLab to be ingested.
   * Uses GitLab's search API to find projects matching provided configuration.
   *
   * @returns A list of location to be ingested
   */
  private async searchEntities(signal?: AbortSignal) {
    const locations: LocationSpec[] = [];
    let foundProjects = 0;

    this.logger.info(`Using gitlab search API to lookup projects`);

    const foundFiles = paginated(
      options => this.gitLabClient.listFiles(options),
      {
        group: this.config.group,
        search: `filename:${this.config.catalogFile}`,
        page: 1,
        per_page: 50,
        signal,
      },
    );

    for await (const foundFile of foundFiles) {
      signal?.throwIfAborted();
      const project = await this.gitLabClient.getProjectById(
        foundFile.project_id,
      );
      foundProjects++;

      if (
        project &&
        this.isProjectCompliant(project) &&
        this.isGroupCompliant(project.path_with_namespace)
      ) {
        locations.push(
          this.createLocationSpecFromParams(
            project.web_url,
            foundFile.ref,
            foundFile.path,
          ),
        );
      }
    }

    this.logger.info(
      `Processed ${locations.length} from ${foundProjects} found projects on API.`,
    );

    return locations;
  }

  /**
   * Determine the location on GitLab to be ingested base on configured groups and filters.
   *
   * @returns A list of location to be ingested
   */
  private async getEntities(signal?: AbortSignal) {
    let res: Result = {
      scanned: 0,
      matches: [],
    };

    const groupToProcess = new Map<string, GitLabGroup>();
    let groupFilters;

    if (this.config.groupPattern !== undefined) {
      const patterns = Array.isArray(this.config.groupPattern)
        ? this.config.groupPattern
        : [this.config.groupPattern];

      if (patterns.length === 1 && patterns[0].source === '[\\s\\S]*') {
        // if the pattern is a catch-all, we don't need to filter groups
        groupFilters = new Array<RegExp>();
      } else {
        groupFilters = patterns;
      }
    }

    if (groupFilters && groupFilters.length > 0) {
      const groups = paginated<GitLabGroup>(
        options => this.gitLabClient.listGroups(options),
        {
          page: 1,
          per_page: 50,
          signal,
        },
      );

      for await (const group of groups) {
        signal?.throwIfAborted();
        if (
          groupFilters.some(groupFilter => groupFilter.test(group.full_path)) &&
          !groupToProcess.has(group.full_path)
        ) {
          groupToProcess.set(group.full_path, group);
        }
      }

      for (const group of groupToProcess.values()) {
        const tmpRes = await this.getProjectsToProcess(group.full_path, signal);
        res.scanned += tmpRes.scanned;
        // merge both arrays safely
        for (const project of tmpRes.matches) {
          res.matches.push(project);
        }
      }
    } else {
      res = await this.getProjectsToProcess(this.config.group, signal);
    }

    const locations = this.deduplicateLocations(
      res.matches.map(match => this.createLocationSpec(match)),
    );

    this.logger.info(
      `Processed ${locations.length} from scanned ${res.scanned} projects.`,
    );

    return locations;
  }

  /**
   * Deduplicate a list of catalog locations based on their target.
   *
   * @param locations - a list of locations to be deduplicated
   * @returns a list of locations with unique targets
   */
  private deduplicateLocations(locations: LocationSpec[]): LocationSpec[] {
    const uniqueLocations = new Map<string, LocationSpec>();

    for (const location of locations) {
      uniqueLocations.set(location.target, location);
    }

    return Array.from(uniqueLocations.values());
  }

  /**
   * Retrieve a list of projects that match configuration.
   *
   * @param group - a full path of a GitLab group, can be empty
   * @returns An array of project to be processed and the number of project scanned
   */
  private async getProjectsToProcess(group: string, signal?: AbortSignal) {
    const res: Result = {
      scanned: 0,
      matches: [],
    };

    const projects = paginated<GitLabProject>(
      options => this.gitLabClient.listProjects(options),
      {
        group: group,
        page: 1,
        per_page: 50,
        signal,
        ...(!this.config.includeArchivedRepos && { archived: false }),
        ...(this.config.membership && { membership: true }),
        ...(this.config.topics && { topic: this.config.topics }),
        // The simple=true parameter reduces response size by returning fewer
        // fields, but it omits both `forked_from_project` and
        // `marked_for_deletion_on`. Drop the optimization whenever a filter
        // depends on one of those fields.
        ...(!this.config.skipForkedRepos &&
          !this.config.skipReposMarkedForDeletion && { simple: true }),
      },
    );

    for await (const project of projects) {
      signal?.throwIfAborted();
      res.scanned++;

      const matchingFiles = await this.getProjectCatalogFiles(
        project,
        this.gitLabClient,
        signal,
      );

      for (const catalogFile of matchingFiles) {
        res.matches.push({ project, catalogFile });
      }
    }

    return res;
  }

  private createLocationSpecFromParams(
    projectURL: string,
    branch: string,
    catalogFile: string,
  ): LocationSpec {
    return {
      type: 'url',
      target: this.createProjectFileUrl(
        projectURL,
        branch,
        catalogFile,
        'blob',
      ),
      presence: 'optional',
    };
  }

  private createProjectFileUrl(
    projectUrl: string,
    branch: string,
    filePath: string,
    view: 'blob' | 'tree',
  ): string {
    // Keep existing location identities for exact filenames and search results.
    const targetPath = this.catalogFileMatcher.hasMagic()
      ? filePath.split('/').map(encodeURIComponent).join('/')
      : filePath;
    return `${projectUrl}/-/${view}/${branch}/${targetPath}`;
  }

  private createLocationSpec(projectMatch: MatchedProjectFile): LocationSpec {
    const { project, catalogFile } = projectMatch;
    const project_branch =
      this.config.branch ??
      project.default_branch ??
      this.config.fallbackBranch;

    return this.createLocationSpecFromParams(
      project.web_url,
      project_branch,
      catalogFile,
    );
  }

  /**
   * Handles the "gitlab.push" event.
   *
   * @param event - The push event payload.
   */
  private async onRepoPush(event: WebhookPushEventSchema): Promise<void> {
    if (!this.connection) {
      throw new Error(
        `Gitlab discovery connection not initialized for ${this.getProviderName()}`,
      );
    }
    this.logger.info(
      `Received push event for ${event.project.path_with_namespace}`,
    );

    const project = await this.gitLabClient.getProjectById(event.project_id);

    if (!project) {
      this.logger.debug(
        `Ignoring push event for ${event.project.path_with_namespace}`,
      );

      return;
    }

    // The event payload is untrusted input. The project record fetched above is
    // the authoritative source for branch and location targets, so that a
    // forged event can only ever affect the project it claims, never retarget
    // the catalog at another location.
    const targetBranch =
      this.config.branch ??
      project.default_branch ??
      this.config.fallbackBranch;

    if (targetBranch && event.ref !== `refs/heads/${targetBranch}`) {
      this.logger.debug(
        `Skipping push event for ${event.project.path_with_namespace} targeting ${event.ref}`,
      );
      return;
    }

    // Get array of added, removed or modified files from the push event
    const added = this.getFilesMatchingConfig(event, 'added');
    const removed = this.getFilesMatchingConfig(event, 'removed');
    const modified = this.getFilesMatchingConfig(event, 'modified');

    if (added.length === 0 && removed.length === 0 && modified.length === 0) {
      return;
    }

    // The changed paths already matched the glob. A tree scan would also miss
    // a removal when the push deleted the project's last matching file.
    const shouldProcess = this.catalogFileMatcher.hasMagic()
      ? this.isProjectCompliant(project)
      : (await this.getProjectCatalogFiles(project, this.gitLabClient)).length >
        0;
    if (!shouldProcess) {
      this.logger.debug(`Skipping event ${event.project.path_with_namespace}`);
      return;
    }

    // Modified files will be scheduled to a refresh
    const addedEntities = this.createLocationSpecCommittedFiles(project, added);

    const removedEntities = this.createLocationSpecCommittedFiles(
      project,
      removed,
    );

    if (addedEntities.length > 0 || removedEntities.length > 0) {
      await this.connection.applyMutation({
        type: 'delta',
        added: this.toDeferredEntities(
          addedEntities.map(entity => entity.target),
        ),
        removed: this.toDeferredEntities(
          removedEntities.map(entity => entity.target),
        ),
      });
    }

    if (modified.length > 0) {
      // scheduling a refresh to both tree and blob (https://git-scm.com/book/en/v2/Git-Internals-Git-Objects)
      await this.connection.refresh({
        keys: [
          ...modified.map(
            filePath =>
              `url:${this.createProjectFileUrl(
                project.web_url,
                targetBranch,
                filePath,
                'tree',
              )}`,
          ),
          ...modified.map(
            filePath =>
              `url:${this.createProjectFileUrl(
                project.web_url,
                targetBranch,
                filePath,
                'blob',
              )}`,
          ),
        ],
      });
    }

    this.logger.info(
      `Processed GitLab push event from ${project.web_url}: added ${added.length} - removed ${removed.length} - modified ${modified.length}`,
    );
  }

  /**
   * Gets files matching the specified commit action using the instance's catalog file matcher.
   *
   * For glob patterns: matches full file paths against the pattern.
   * For exact filenames: matches basenames against the configured filename.
   *
   * @param event - The push event payload.
   * @param action - The action type ('added', 'removed', or 'modified').
   * @returns An array of file paths that match the configured catalog file pattern.
   */
  private getFilesMatchingConfig(
    event: WebhookPushEventSchema,
    action: 'added' | 'removed' | 'modified',
  ): string[] {
    if (!event.commits) {
      return [];
    }

    const matchingFiles = event.commits.flatMap((element: any) =>
      element[action].filter(
        (file: string) =>
          this.filePathMatches(file) && this.isSafeCommittedPath(file),
      ),
    );

    if (matchingFiles.length === 0) {
      this.logger.debug(
        `No files matching '${this.catalogFileMatcher.pattern}' found in the commits.`,
      );
    }

    return matchingFiles;
  }

  /**
   * Checks whether a committed file path from an event payload can safely be
   * interpolated into a location target or refresh key. Only plain relative
   * paths that resolve within the fetched project are accepted; traversal,
   * URL-shaped, or control-character paths are dropped. Control characters
   * are rejected because URL parsing removes some of them before resolving
   * dot segments, which can turn an otherwise plain path into a traversal.
   */
  private isSafeCommittedPath(file: string): boolean {
    if (
      !file ||
      file.startsWith('/') ||
      file.includes('\\') ||
      // Glob URLs encode these characters. Exact-file URLs still use raw paths.
      (!this.catalogFileMatcher.hasMagic() && /[%?#]/.test(file)) ||
      // eslint-disable-next-line no-control-regex
      /[\x00-\x1f\u007f]/.test(file)
    ) {
      return false;
    }

    return file
      .split('/')
      .every(
        segment => segment.length > 0 && segment !== '.' && segment !== '..',
      );
  }

  /**
   * Creates Backstage location specs for committed files.
   *
   * @param project - The GitLab project information.
   * @param addedFiles - The array of added file paths.
   * @returns An array of location specs.
   */
  private createLocationSpecCommittedFiles(
    project: GitLabProject,
    addedFiles: string[],
  ): LocationSpec[] {
    const projectBranch =
      this.config.branch ??
      project.default_branch ??
      this.config.fallbackBranch;

    // Filter added files that match the catalog file pattern
    const matchingFiles = addedFiles.filter(file => this.filePathMatches(file));

    // Create a location spec for each matching file
    return matchingFiles.map(file =>
      this.createLocationSpecFromParams(project.web_url, projectBranch, file),
    );
  }

  /**
   * Converts a target URL to a LocationSpec object.
   *
   * @param target - The target URL to be converted.
   * @returns The LocationSpec object representing the URL.
   */
  private toLocationSpec(target: string): LocationSpec {
    return {
      type: 'url',
      target: target,
      presence: 'optional',
    };
  }

  private toDeferredEntities(targets: string[]): DeferredEntity[] {
    return targets
      .map(target => {
        const location = this.toLocationSpec(target);

        return locationSpecToLocationEntity({ location });
      })
      .map(entity => {
        return {
          locationKey: this.getProviderName(),
          entity: entity,
        };
      });
  }

  private isProjectCompliant(project: GitLabProject): boolean {
    if (!this.config.projectPattern.test(project.path_with_namespace ?? '')) {
      this.logger.debug(
        `Skipping project ${project.path_with_namespace} as it does not match the project pattern ${this.config.projectPattern}.`,
      );
      return false;
    }

    if (
      this.config.group &&
      !project.path_with_namespace!.startsWith(`${this.config.group}/`)
    ) {
      this.logger.debug(
        `Skipping project ${project.path_with_namespace} as it does not match the group pattern ${this.config.group}.`,
      );
      return false;
    }

    if (
      this.config.skipForkedRepos &&
      project.hasOwnProperty('forked_from_project')
    ) {
      this.logger.debug(
        `Skipping project ${project.path_with_namespace} as it is a forked project.`,
      );
      return false;
    }

    if (
      this.config.skipReposMarkedForDeletion &&
      project.marked_for_deletion_on
    ) {
      this.logger.debug(
        `Skipping project ${project.path_with_namespace} as it is marked for deletion.`,
      );
      return false;
    }

    if (this.config.excludeRepos?.includes(project.path_with_namespace ?? '')) {
      this.logger.debug(
        `Skipping project ${project.path_with_namespace} as it is excluded.`,
      );
      return false;
    }

    return true;
  }

  private async getProjectCatalogFiles(
    project: GitLabProject,
    client: GitLabClient,
    signal?: AbortSignal,
  ): Promise<string[]> {
    if (!this.isProjectCompliant(project)) {
      return [];
    }

    const project_branch =
      this.config.branch ??
      project.default_branch ??
      this.config.fallbackBranch;

    if (!this.catalogFileMatcher.hasMagic()) {
      const hasFile = await client.hasFile(
        project.id,
        project_branch,
        this.config.catalogFile,
      );

      return hasFile ? [this.config.catalogFile] : [];
    }

    const matchingFiles: string[] = [];
    try {
      const projectFiles = paginated<GitLabRepositoryTreeItem>(
        options => client.listProjectTree(project.id, options),
        {
          page: 1,
          per_page: 100,
          ref: project_branch,
          recursive: true,
          signal,
        },
      );

      for await (const file of projectFiles) {
        signal?.throwIfAborted();
        if (file.type === 'blob' && this.catalogFileMatcher.match(file.path)) {
          matchingFiles.push(file.path);
        }
      }
    } catch (error) {
      const message = String(error);
      if (message.includes('Expected 200 but got 404')) {
        this.logger.debug(
          `Skipping project ${project.path_with_namespace} while scanning repository tree at ref '${project_branch}' due to 404 response.`,
        );
        return [];
      }

      throw error;
    }

    return matchingFiles;
  }

  private isGroupCompliant(name: string | undefined) {
    const groupRegexes = Array.isArray(this.config.groupPattern)
      ? this.config.groupPattern
      : [this.config.groupPattern];

    if (name) {
      return groupRegexes.some(reg => reg.test(name));
    }

    return false;
  }

  private filePathMatches(filePath: string): boolean {
    if (this.catalogFileMatcher.hasMagic()) {
      return this.catalogFileMatcher.match(filePath);
    }

    return isCatalogFile(filePath, this.config.catalogFile);
  }
}
