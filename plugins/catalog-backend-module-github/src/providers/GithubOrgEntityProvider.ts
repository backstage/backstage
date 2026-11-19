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
  CacheService,
  LoggerService,
  SchedulerServiceTaskRunner,
} from '@backstage/backend-plugin-api';
import { Entity, isGroupEntity, isUserEntity } from '@backstage/catalog-model';
import { Config } from '@backstage/config';
import {
  DefaultGithubCredentialsProvider,
  GithubCredentialsProvider,
  GithubIntegrationConfig,
  ScmIntegrations,
  SingleInstanceGithubCredentialsProvider,
} from '@backstage/integration';
import {
  EntityProvider,
  EntityProviderConnection,
} from '@backstage/plugin-catalog-node';
import { EventParams, EventsService } from '@backstage/plugin-events-node';
import { Octokit } from '@octokit/core';
import { graphql } from '@octokit/graphql';
import {
  MembershipEvent,
  OrganizationEvent,
  OrganizationMemberAddedEvent,
  OrganizationMemberRemovedEvent,
  TeamEditedEvent,
  TeamEvent,
} from '@octokit/webhooks-types';
import { randomUUID } from 'node:crypto';
import {
  defaultOrganizationTeamTransformer,
  defaultUserTransformer,
  TeamTransformer,
  UserTransformer,
} from '../lib/defaultTransformers';
import {
  createAddEntitiesOperation,
  createGraphqlClient,
  createRemoveEntitiesOperation,
  createRestClient,
  DEFAULT_PAGE_SIZES,
  DeferredEntitiesBuilder,
  getOrganizationTeam,
  getOrganizationTeams,
  getOrganizationTeamsForUser,
  getOrganizationTeamsFromUsers,
  getOrganizationUsers,
  GithubPageSizes,
  GithubTeam,
  isGitHubEnterprise,
  isSuspended,
} from '../lib/github';
import { areGroupEntities, areUserEntities } from '../lib/guards';
import {
  assignGroupsToUser,
  assignGroupsToUsers,
  buildOrgHierarchy,
} from '../lib/org';
import { parseGithubOrgUrl } from '../lib/util';
import { withLocations } from '../lib/withLocations';
import { memoize } from 'lodash';

const EVENT_TOPICS = [
  'github.membership',
  'github.organization',
  'github.team',
];

/**
 * Options for {@link GithubOrgEntityProvider}.
 *
 * @public
 */
export interface GithubOrgEntityProviderOptions {
  /**
   * A unique, stable identifier for this provider.
   *
   * @example "production"
   */
  id: string;

  /**
   * The target that this provider should consume.
   *
   * @example "https://github.com/backstage"
   */
  orgUrl: string;

  /**
   * Passing the optional EventsService enables event-based delta updates.
   */
  events?: EventsService;

  /**
   * The refresh schedule to use.
   *
   * @defaultValue "manual"
   * @remarks
   *
   * If you pass in 'manual', you are responsible for calling the `read` method
   * manually at some interval.
   *
   * But more commonly you will pass in the result of
   * {@link @backstage/backend-plugin-api#SchedulerService.createScheduledTaskRunner}
   * to enable automatic scheduling of tasks.
   */
  schedule?: 'manual' | SchedulerServiceTaskRunner;

  /**
   * The logger to use.
   */
  logger: LoggerService;

  /**
   * Optionally supply a custom credentials provider, replacing the default one.
   */
  githubCredentialsProvider?: GithubCredentialsProvider;

  /**
   * Optionally include a user transformer for transforming from GitHub users to User Entities
   */
  userTransformer?: UserTransformer;

  /**
   * Optionally include a team transformer for transforming from GitHub teams to Group Entities
   */
  teamTransformer?: TeamTransformer;

  /**
   * Optionally configure page sizes for GitHub GraphQL API queries.
   * Reduce these values if hitting RESOURCE_LIMITS_EXCEEDED errors.
   */
  pageSizes?: Partial<GithubPageSizes>;

  /**
   * Optionally exclude suspended users when querying organization users.
   * @defaultValue false
   * @remarks
   * Only for GitHub Enterprise instances. Will error if used against GitHub.com API.
   */
  excludeSuspendedUsers?: boolean;

  /**
   * Optional cache service used for conditional HTTP request caching when
   * checking suspended users via the REST API.
   */
  cache?: CacheService;

  /**
   * When set to true alongside `excludeSuspendedUsers`, use the GitHub REST API
   * to check for suspended users instead of the GraphQL `suspendedAt` field.
   * REST responses are cached using conditional HTTP requests to minimize rate
   * limit usage.
   * @defaultValue false
   */
  experimental_checkForSuspendedUsersWithRest?: boolean;

  /**
   * Request the public email field from the GitHub GraphQL API even when
   * using a GitHub App for authentication. By default, the public email
   * field is only requested when using a personal access token.
   * @defaultValue false
   */
  fetchEmailForGithubApps?: boolean;
}

/**
 * Ingests org data (users and groups) from GitHub.
 *
 * @public
 */
export class GithubOrgEntityProvider implements EntityProvider {
  private readonly credentialsProvider: GithubCredentialsProvider;
  private cachedRestClient?: Octokit;
  private connection?: EntityProviderConnection;
  private scheduleFn?: () => Promise<void>;

  static fromConfig(config: Config, options: GithubOrgEntityProviderOptions) {
    const integrations = ScmIntegrations.fromConfig(config);
    const gitHubConfig = integrations.github.byUrl(options.orgUrl)?.config;

    if (!gitHubConfig) {
      throw new Error(
        `There is no GitHub Org provider that matches ${options.orgUrl}. Please add a configuration for an integration.`,
      );
    }

    const logger = options.logger.child({
      target: options.orgUrl,
    });

    const provider = new GithubOrgEntityProvider({
      id: options.id,
      orgUrl: options.orgUrl,
      logger,
      gitHubConfig,
      githubCredentialsProvider:
        options.githubCredentialsProvider ||
        DefaultGithubCredentialsProvider.fromIntegrations(integrations),
      userTransformer: options.userTransformer,
      teamTransformer: options.teamTransformer,
      events: options.events,
      pageSizes: options.pageSizes,
      excludeSuspendedUsers: options.excludeSuspendedUsers,
      fetchEmailForGithubApps: options.fetchEmailForGithubApps,
      cache: options.cache,
      experimental_checkForSuspendedUsersWithRest:
        options.experimental_checkForSuspendedUsersWithRest,
    });

    provider.schedule(options.schedule);

    return provider;
  }

  constructor(
    private options: {
      events?: EventsService;
      id: string;
      orgUrl: string;
      gitHubConfig: GithubIntegrationConfig;
      logger: LoggerService;
      githubCredentialsProvider?: GithubCredentialsProvider;
      userTransformer?: UserTransformer;
      teamTransformer?: TeamTransformer;
      pageSizes?: Partial<GithubPageSizes>;
      excludeSuspendedUsers?: boolean;
      fetchEmailForGithubApps?: boolean;
      cache?: CacheService;
      experimental_checkForSuspendedUsersWithRest?: boolean;
    },
  ) {
    this.credentialsProvider =
      options.githubCredentialsProvider ||
      SingleInstanceGithubCredentialsProvider.create(this.options.gitHubConfig);
  }

  /** {@inheritdoc @backstage/plugin-catalog-node#EntityProvider.getProviderName} */
  getProviderName() {
    return `GithubOrgEntityProvider:${this.options.id}`;
  }

  private getPageSizes(): GithubPageSizes {
    return {
      ...DEFAULT_PAGE_SIZES,
      ...this.options.pageSizes,
    };
  }

  private get useRestSuspendedCheck(): boolean {
    return (
      !!this.options.excludeSuspendedUsers &&
      !!this.options.experimental_checkForSuspendedUsersWithRest
    );
  }

  private isGitHubEnterprise = memoize(() =>
    isGitHubEnterprise(this.getRestClient()),
  );

  private getRestClient(): Octokit {
    if (!this.cachedRestClient) {
      this.cachedRestClient = createRestClient({
        baseUrl: this.options.gitHubConfig.apiBaseUrl,
        orgUrl: this.options.orgUrl,
        credentialsProvider: this.credentialsProvider,
        logger: this.options.logger,
        cache: this.options.cache,
      });
    }
    return this.cachedRestClient;
  }

  private async shouldExclude(login: string, org: string): Promise<boolean> {
    if (!this.useRestSuspendedCheck) {
      return false;
    }
    const restClient = this.getRestClient();
    return (
      (await this.isGitHubEnterprise()) &&
      (await isSuspended(login, restClient, { org }))
    );
  }

  /** {@inheritdoc @backstage/plugin-catalog-node#EntityProvider.connect} */
  async connect(connection: EntityProviderConnection) {
    this.connection = connection;
    await this.options.events?.subscribe({
      id: this.getProviderName(),
      topics: EVENT_TOPICS,
      onEvent: params => this.onEvent(params),
    });
    await this.scheduleFn?.();
  }

  /**
   * Runs one single complete ingestion. This is only necessary if you use
   * manual scheduling.
   */
  async read(options?: { logger?: LoggerService }) {
    return this.readInternal(options);
  }

  private async readInternal(options?: {
    logger?: LoggerService;
    signal?: AbortSignal;
  }) {
    if (!this.connection) {
      throw new Error('Not initialized');
    }

    const logger = options?.logger ?? this.options.logger;
    const { markReadComplete } = trackProgress(logger);

    const { headers, type: tokenType } =
      await this.credentialsProvider.getCredentials({
        url: this.options.orgUrl,
      });

    const client = createGraphqlClient({
      headers,
      baseUrl: this.options.gitHubConfig.apiBaseUrl!,
      logger,
      signal: options?.signal,
    });

    const { org } = parseGithubOrgUrl(this.options.orgUrl);
    const pageSizes = this.getPageSizes();

    options?.signal?.throwIfAborted();
    const { users } = await getOrganizationUsers(
      client,
      org,
      tokenType,
      this.options.userTransformer,
      pageSizes,
      this.options.excludeSuspendedUsers,
      this.useRestSuspendedCheck ? this.getRestClient() : undefined,
      this.options.fetchEmailForGithubApps,
    );
    options?.signal?.throwIfAborted();
    const { teams } = await getOrganizationTeams(
      client,
      org,
      this.options.teamTransformer,
      pageSizes,
    );

    if (areGroupEntities(teams)) {
      buildOrgHierarchy(teams);
      if (areUserEntities(users)) {
        assignGroupsToUsers(users, teams);
      }
    }

    const { markCommitComplete } = markReadComplete({ users, teams });

    options?.signal?.throwIfAborted();
    await this.connection.applyMutation({
      type: 'full',
      entities: [...users, ...teams].map(entity => ({
        locationKey: `github-org-provider:${this.options.id}`,
        entity: withLocations(
          `https://${this.options.gitHubConfig.host}`,
          org,
          entity,
        ),
      })),
    });

    markCommitComplete();
  }

  private async onEvent(params: EventParams): Promise<void> {
    const { logger } = this.options;
    logger.debug(`Received event from ${params.topic}`);

    const addEntitiesOperation = createAddEntitiesOperation(
      this.options.id,
      this.options.gitHubConfig.host,
    );
    const removeEntitiesOperation = createRemoveEntitiesOperation(
      this.options.id,
      this.options.gitHubConfig.host,
    );

    // handle change users in the org
    // https://docs.github.com/en/developers/webhooks-and-events/webhooks/webhook-events-and-payloads#organization
    if (params.topic.includes('organization')) {
      const orgEvent = params.eventPayload as OrganizationEvent;

      if (
        orgEvent.action === 'member_added' ||
        orgEvent.action === 'member_removed'
      ) {
        const createDeltaOperation =
          orgEvent.action === 'member_added'
            ? addEntitiesOperation
            : removeEntitiesOperation;
        await this.onMemberChangeInOrganization(orgEvent, createDeltaOperation);
      }
    }

    // handle change teams in the org
    // https://docs.github.com/en/developers/webhooks-and-events/webhooks/webhook-events-and-payloads#team
    if (params.topic.includes('team')) {
      const teamEvent = params.eventPayload as TeamEvent;
      if (teamEvent.action === 'created' || teamEvent.action === 'deleted') {
        const createDeltaOperation =
          teamEvent.action === 'created'
            ? addEntitiesOperation
            : removeEntitiesOperation;
        await this.onTeamChangeInOrganization(teamEvent, createDeltaOperation);
      } else if (teamEvent.action === 'edited') {
        await this.onTeamEditedInOrganization(
          teamEvent,
          addEntitiesOperation,
          removeEntitiesOperation,
        );
      }
    }

    // handle change membership in the org
    // https://docs.github.com/en/developers/webhooks-and-events/webhooks/webhook-events-and-payloads#membership
    if (params.topic.includes('membership')) {
      const membershipEvent = params.eventPayload as MembershipEvent;
      await this.onMembershipChangedInOrganization(
        membershipEvent,
        addEntitiesOperation,
        removeEntitiesOperation,
      );
    }

    return;
  }

  private async onTeamEditedInOrganization(
    event: TeamEditedEvent,
    addEntitiesOperation: DeferredEntitiesBuilder,
    removeEntitiesOperation: DeferredEntitiesBuilder,
  ) {
    if (!this.connection) {
      throw new Error('Not initialized');
    }

    const teamSlug = event.team.slug;
    const { headers, type: tokenType } =
      await this.credentialsProvider.getCredentials({
        url: this.options.orgUrl,
      });
    const client = graphql.defaults({
      baseUrl: this.options.gitHubConfig.apiBaseUrl,
      headers,
    });

    const { org } = parseGithubOrgUrl(this.options.orgUrl);
    const pageSizes = this.getPageSizes();
    const { team } = await getOrganizationTeam(
      client,
      org,
      teamSlug,
      this.options.teamTransformer,
    );

    const { users } = await getOrganizationUsers(
      client,
      org,
      tokenType,
      this.options.userTransformer,
      pageSizes,
      this.options.excludeSuspendedUsers,
      this.useRestSuspendedCheck ? this.getRestClient() : undefined,
      this.options.fetchEmailForGithubApps,
    );

    if (!isGroupEntity(team)) {
      return;
    }

    const usersFromChangedGroup = team.spec.members || [];
    const usersToRebuild = users.filter(u =>
      usersFromChangedGroup.includes(u.metadata.name),
    );

    const { teams } = await getOrganizationTeamsFromUsers(
      client,
      org,
      usersToRebuild.map(u => u.metadata.name),
      this.options.teamTransformer,
      pageSizes,
    );

    if (areGroupEntities(teams)) {
      buildOrgHierarchy(teams);
      if (areUserEntities(usersToRebuild)) {
        assignGroupsToUsers(usersToRebuild, teams);
      }
    }

    const teamTransformer =
      this.options.teamTransformer || defaultOrganizationTeamTransformer;

    const oldName = event.changes.name?.from || '';
    const oldSlug = oldName.toLowerCase().replaceAll(/\s/gi, '-');
    const oldGroup = (await teamTransformer(
      {
        name: event.changes.name?.from,
        slug: oldSlug,
        combinedSlug: `${org}/${oldSlug}`,
        description: event.changes.description?.from,
        parentTeam: event.team?.parent?.slug
          ? ({ slug: event.team.parent.slug } as GithubTeam)
          : undefined,
        // entity will be removed
        members: [],
      },
      {
        org,
        client,
        query: '',
      },
    )) as Entity;

    // Remove the old group entity in case the entity ref is now different
    const { removed } = removeEntitiesOperation(org, [oldGroup]);
    const { added } = addEntitiesOperation(org, [...usersToRebuild, team]);
    await this.connection.applyMutation({
      type: 'delta',
      removed,
      added,
    });
  }

  private async onMembershipChangedInOrganization(
    event: MembershipEvent,
    addEntitiesOperation: DeferredEntitiesBuilder,
    removeEntitiesOperation: DeferredEntitiesBuilder,
  ) {
    if (!this.connection) {
      throw new Error('Not initialized');
    }

    // The docs are saying I will receive the slug for the removed event,
    // but the types don't reflect that,
    // so I will just check to be sure the slug is there
    // https://docs.github.com/en/developers/webhooks-and-events/webhooks/webhook-events-and-payloads#membership
    if (!('slug' in event.team)) {
      return;
    }

    const teamSlug = event.team.slug;
    const { headers } = await this.credentialsProvider.getCredentials({
      url: this.options.orgUrl,
    });
    const client = graphql.defaults({
      baseUrl: this.options.gitHubConfig.apiBaseUrl,
      headers,
    });

    const { org } = parseGithubOrgUrl(this.options.orgUrl);
    const pageSizes = this.getPageSizes();
    const { team } = await getOrganizationTeam(
      client,
      org,
      teamSlug,
      this.options.teamTransformer,
      pageSizes,
    );

    const userTransformer =
      this.options.userTransformer || defaultUserTransformer;
    const { name, avatar_url: avatarUrl, email, login, node_id } = event.member;
    const user = await userTransformer(
      {
        name,
        avatarUrl,
        login,
        email: email ?? undefined,
        id: node_id,
      },
      {
        org,
        client,
        query: '',
      },
    );

    const addedEntities: Entity[] = [team];
    const removedEntities: Entity[] = [];

    if (user && isUserEntity(user)) {
      if (await this.shouldExclude(login, org)) {
        removedEntities.push(user);
      } else {
        const teamTransformer =
          this.options.teamTransformer || defaultOrganizationTeamTransformer;
        const { teams } = await getOrganizationTeamsForUser(
          client,
          org,
          login,
          teamTransformer,
          pageSizes,
        );

        if (areGroupEntities(teams)) {
          assignGroupsToUser(user, teams);
        }

        addedEntities.push(user);
      }
    }

    const materializedAddOperation = addEntitiesOperation(org, addedEntities);
    const materializedRemoveOperation = removeEntitiesOperation(
      org,
      removedEntities,
    );

    await this.connection.applyMutation({
      type: 'delta',
      removed: [
        ...materializedAddOperation.removed,
        ...materializedRemoveOperation.removed,
      ],
      added: [
        ...materializedAddOperation.added,
        ...materializedRemoveOperation.added,
      ],
    });
  }

  private async onTeamChangeInOrganization(
    event: TeamEvent,
    createDeltaOperation: DeferredEntitiesBuilder,
  ) {
    if (!this.connection) {
      throw new Error('Not initialized');
    }

    const organizationTeamTransformer =
      this.options.teamTransformer || defaultOrganizationTeamTransformer;
    const { name, html_url: url, description, slug } = event.team;
    const org = event.organization.login;
    const { headers } = await this.credentialsProvider.getCredentials({
      url: this.options.orgUrl,
    });
    const client = graphql.defaults({
      baseUrl: this.options.gitHubConfig.apiBaseUrl,
      headers,
    });

    const group = (await organizationTeamTransformer(
      {
        name,
        slug,
        editTeamUrl: `${url}/edit`,
        combinedSlug: `${org}/${slug}`,
        description: description || undefined,
        parentTeam: event.team?.parent?.slug
          ? ({ slug: event.team.parent.slug } as GithubTeam)
          : undefined,
        // entity will be removed
        members: [],
      },
      {
        org,
        client,
        query: '',
      },
    )) as Entity;

    const { added, removed } = createDeltaOperation(org, [group]);

    await this.connection.applyMutation({
      type: 'delta',
      removed,
      added,
    });
  }

  private async onMemberChangeInOrganization(
    event: OrganizationMemberAddedEvent | OrganizationMemberRemovedEvent,
    createDeltaOperation: DeferredEntitiesBuilder,
  ) {
    if (!this.connection) {
      throw new Error('Not initialized');
    }

    const userTransformer =
      this.options.userTransformer || defaultUserTransformer;
    const {
      name,
      avatar_url: avatarUrl,
      email,
      login,
      node_id,
    } = event.membership.user;
    const org = event.organization.login;

    if (
      event.action === 'member_added' &&
      (await this.shouldExclude(login, org))
    ) {
      return;
    }

    const { headers } = await this.credentialsProvider.getCredentials({
      url: this.options.orgUrl,
    });
    const client = graphql.defaults({
      baseUrl: this.options.gitHubConfig.apiBaseUrl,
      headers,
    });

    const user = (await userTransformer(
      {
        name,
        avatarUrl,
        login,
        email: email || undefined,
        id: node_id,
        // we don't have this information in the event, so the refresh will handle that for us
        organizationVerifiedDomainEmails: [],
      },
      {
        org,
        client,
        query: '',
      },
    )) as Entity;

    const { added, removed } = createDeltaOperation(org, [user]);
    await this.connection.applyMutation({
      type: 'delta',
      removed,
      added,
    });
  }

  private schedule(schedule: GithubOrgEntityProviderOptions['schedule']) {
    if (!schedule || schedule === 'manual') {
      return;
    }

    this.scheduleFn = async () => {
      const id = `${this.getProviderName()}:refresh`;
      await schedule.run({
        id,
        fn: async signal => {
          const logger = this.options.logger.child({
            class: GithubOrgEntityProvider.prototype.constructor.name,
            taskId: id,
            taskInstanceId: randomUUID(),
          });

          try {
            await this.readInternal({ logger, signal });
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
}

// Helps wrap the timing and logging behaviors
function trackProgress(logger: LoggerService) {
  let timestamp = Date.now();
  let summary: string;

  logger.info('Reading GitHub users and teams');

  function markReadComplete(read: { users: unknown[]; teams: unknown[] }) {
    summary = `${read.users.length} GitHub users and ${read.teams.length} GitHub teams`;
    const readDuration = ((Date.now() - timestamp) / 1000).toFixed(1);
    timestamp = Date.now();
    logger.info(`Read ${summary} in ${readDuration} seconds. Committing...`);
    return { markCommitComplete };
  }

  function markCommitComplete() {
    const commitDuration = ((Date.now() - timestamp) / 1000).toFixed(1);
    logger.info(`Committed ${summary} in ${commitDuration} seconds.`);
  }

  return { markReadComplete };
}
