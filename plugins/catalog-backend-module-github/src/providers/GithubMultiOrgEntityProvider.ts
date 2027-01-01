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

import {
  ANNOTATION_LOCATION,
  ANNOTATION_ORIGIN_LOCATION,
  DEFAULT_NAMESPACE,
  Entity,
  isGroupEntity,
  isUserEntity,
  parseEntityRef,
  stringifyEntityRef,
} from '@backstage/catalog-model';
import { Config } from '@backstage/config';
import {
  DefaultGithubCredentialsProvider,
  GithubAppCredentialsMux,
  GithubCredentials,
  GithubCredentialsProvider,
  GithubIntegrationConfig,
  ScmIntegrations,
} from '@backstage/integration';
import {
  DeferredEntity,
  EntityProvider,
  EntityProviderConnection,
} from '@backstage/plugin-catalog-node';
import { EventParams, EventsService } from '@backstage/plugin-events-node';
import { Octokit } from '@octokit/core';
import {
  InstallationCreatedEvent,
  InstallationEvent,
  MembershipEvent,
  OrganizationEvent,
  OrganizationMemberAddedEvent,
  OrganizationMemberRemovedEvent,
  TeamCreatedEvent,
  TeamDeletedEvent,
  TeamEditedEvent,
  TeamEvent,
} from '@octokit/webhooks-types';
import { memoize, merge } from 'lodash';
import { randomUUID } from 'node:crypto';

import {
  assignGroupsToUsers,
  buildOrgHierarchy,
  defaultOrganizationTeamTransformer,
  defaultUserTransformer,
  getOrganizationTeams,
  assignGroupsToUser,
  getOrganizationUsers,
  GithubTeam,
  TeamTransformer,
  TransformerContext,
  UserTransformer,
  GithubPageSizes,
  DEFAULT_PAGE_SIZES,
} from '../lib';
import {
  ANNOTATION_GITHUB_TEAM_SLUG,
  ANNOTATION_GITHUB_USER_LOGIN,
} from '../lib/annotation';
import {
  createGraphqlClient,
  createRestClient,
  getOrganizationsFromUser,
  getOrganizationTeam,
  getOrganizationTeamsForUser,
  getOrganizationTeamsFromUsers,
  isGitHubEnterprise,
  isSuspended,
} from '../lib/github';
import { splitTeamSlug } from '../lib/util';
import { areGroupEntities, areUserEntities } from '../lib/guards';
import {
  CacheService,
  LoggerService,
  SchedulerServiceTaskRunner,
} from '@backstage/backend-plugin-api';

const EVENT_TOPICS = [
  'github.installation',
  'github.membership',
  'github.organization',
  'github.team',
];

/**
 * Options for {@link GithubMultiOrgEntityProvider}.
 *
 * @public
 */
export interface GithubMultiOrgEntityProviderOptions {
  /**
   * A unique, stable identifier for this provider.
   *
   * @example "production"
   */
  id: string;

  /**
   * The target that this provider should consume.
   *
   * @example "https://mycompany.github.com"
   */
  githubUrl: string;

  /**
   * The list of the GitHub orgs to consume. By default, it will consume all accessible
   * orgs on the given GitHub instance (support for GitHub App integration only).
   */
  orgs?: string[];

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
   * Use the default namespace for groups. By default, groups will be namespaced according to their GitHub org.
   *
   * @remarks
   *
   * If set to true, groups with the same name across different orgs will be considered the same group.
   */
  alwaysUseDefaultNamespace?: boolean;

  /**
   * Optionally include a user transformer for transforming from GitHub users to User Entities
   */
  userTransformer?: UserTransformer;

  /**
   * Optionally include a team transformer for transforming from GitHub teams to Group Entities.
   * By default, groups will be namespaced according to their GitHub org.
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

type CreateDeltaOperation = (entities: Entity[]) => {
  added: DeferredEntity[];
  removed: DeferredEntity[];
};

/**
 * Ingests org data (users and groups) from GitHub.
 *
 * @public
 */
export class GithubMultiOrgEntityProvider implements EntityProvider {
  private connection?: EntityProviderConnection;
  private scheduleFn?: () => Promise<void>;

  static fromConfig(
    config: Config,
    options: GithubMultiOrgEntityProviderOptions,
  ) {
    const integrations = ScmIntegrations.fromConfig(config);
    const gitHubConfig = integrations.github.byUrl(options.githubUrl)?.config;

    if (!gitHubConfig) {
      throw new Error(
        `There is no GitHub integration that matches ${options.githubUrl}. Please add a configuration entry for it under integrations.github.`,
      );
    }

    const logger = options.logger.child({
      target: options.githubUrl,
    });

    const provider = new GithubMultiOrgEntityProvider({
      id: options.id,
      gitHubConfig,
      githubCredentialsProvider:
        options.githubCredentialsProvider ||
        DefaultGithubCredentialsProvider.fromIntegrations(integrations),
      githubUrl: new URL(options.githubUrl).origin,
      logger,
      orgs: options.orgs,
      userTransformer: options.userTransformer,
      teamTransformer: options.teamTransformer,
      events: options.events,
      alwaysUseDefaultNamespace: options.alwaysUseDefaultNamespace,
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
    private readonly options: {
      events?: EventsService;
      id: string;
      gitHubConfig: GithubIntegrationConfig;
      githubCredentialsProvider: GithubCredentialsProvider;
      githubUrl: string;
      logger: LoggerService;
      orgs?: string[];
      userTransformer?: UserTransformer;
      teamTransformer?: TeamTransformer;
      alwaysUseDefaultNamespace?: boolean;
      pageSizes?: Partial<GithubPageSizes>;
      excludeSuspendedUsers?: boolean;
      fetchEmailForGithubApps?: boolean;
      cache?: CacheService;
      experimental_checkForSuspendedUsersWithRest?: boolean;
    },
  ) {}

  /** {@inheritdoc @backstage/plugin-catalog-node#EntityProvider.getProviderName} */
  getProviderName() {
    return `GithubMultiOrgEntityProvider:${this.options.id}`;
  }

  private getPageSizes(): GithubPageSizes {
    return {
      ...DEFAULT_PAGE_SIZES,
      ...this.options.pageSizes,
    };
  }

  /**
   * GraphQL client with throttling and retries, matching GithubOrgEntityProvider.
   */
  private createGraphqlClientForOrg(
    headers: GithubCredentials['headers'],
    logger: LoggerService,
    signal?: AbortSignal,
  ) {
    return createGraphqlClient({
      headers,
      baseUrl: this.options.gitHubConfig.apiBaseUrl!,
      logger,
      signal,
    });
  }

  private get useRestSuspendedCheck(): boolean {
    return (
      !!this.options.excludeSuspendedUsers &&
      !!this.options.experimental_checkForSuspendedUsersWithRest
    );
  }

  private readonly restClients = new Map<string, Octokit>();

  private getRestClient(org: string): Octokit {
    let client = this.restClients.get(org);
    if (!client) {
      client = createRestClient({
        baseUrl: this.options.gitHubConfig.apiBaseUrl,
        orgUrl: `${this.options.githubUrl}/${org}`,
        credentialsProvider: this.options.githubCredentialsProvider,
        logger: this.options.logger,
        cache: this.options.cache,
      });
      this.restClients.set(org, client);
    }
    return client;
  }

  private isGitHubEnterprise = memoize((org: string) =>
    isGitHubEnterprise(this.getRestClient(org)),
  );

  private async shouldExclude(login: string, org: string): Promise<boolean> {
    if (!this.useRestSuspendedCheck) {
      return false;
    }
    const restClient = this.getRestClient(org);
    return (
      (await this.isGitHubEnterprise(org)) &&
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

    const allUsersMap = new Map();
    const allTeams: Entity[] = [];

    const orgsToProcess = this.options.orgs?.length
      ? this.options.orgs
      : await this.getAllOrgs(this.options.gitHubConfig);

    for (const org of orgsToProcess) {
      options?.signal?.throwIfAborted();
      let credentials: GithubCredentials;
      try {
        credentials =
          await this.options.githubCredentialsProvider.getCredentials({
            url: `${this.options.githubUrl}/${org}`,
          });
      } catch (error) {
        if (isAppInstallationMissingError(error)) {
          // Log a clear warning so the user knows *why* ingestion failed,
          // then throw to abort the read and preserve existing entities.
          // Skipping an org in a full mutation would silently delete its
          // entities from the catalog.
          logMissingCredentialsWarning(logger, org);
          throw error;
        }
        throw error;
      }

      const { headers, type: tokenType } = credentials;

      // When no installation (and no fallback token) is available the request
      // would otherwise fail later with a confusing rate limit / auth error.
      // Log a clear warning and abort to preserve existing catalog entities.
      if (!headers) {
        logMissingCredentialsWarning(logger, org);
        throw new Error(
          `No GitHub credentials available for org '${org}'. ` +
            `Aborting ingestion to prevent silent deletion of existing entities. ` +
            `See https://backstage.io/docs/integrations/github/github-apps/#troubleshooting for more information.`,
        );
      }

      const client = this.createGraphqlClientForOrg(
        headers,
        logger,
        options?.signal,
      );

      logger.info(`Reading GitHub users and teams for org: ${org}`);

      const pageSizes = this.getPageSizes();

      const { users } = await getOrganizationUsers(
        client,
        org,
        tokenType,
        this.options.userTransformer,
        pageSizes,
        this.options.excludeSuspendedUsers,
        this.useRestSuspendedCheck ? this.getRestClient(org) : undefined,
        this.options.fetchEmailForGithubApps,
      );

      options?.signal?.throwIfAborted();
      const { teams } = await getOrganizationTeams(
        client,
        org,
        this.defaultMultiOrgTeamTransformer.bind(this),
        pageSizes,
      );

      // Grab current users from `allUsersMap` if they already exist in our
      // pending users so we can append to their group membership relations
      const pendingUsers = users.map(u => {
        const userRef = stringifyEntityRef(u);
        if (!allUsersMap.has(userRef)) {
          allUsersMap.set(userRef, u);
        }

        return allUsersMap.get(userRef);
      });

      if (areGroupEntities(teams)) {
        buildOrgHierarchy(teams);
        if (areUserEntities(pendingUsers)) {
          assignGroupsToUsers(pendingUsers, teams);
        }
      }

      allTeams.push(...teams);
    }

    const allUsers = Array.from(allUsersMap.values());

    const { markCommitComplete } = markReadComplete({ allUsers, allTeams });

    const allEntities = [...allUsers, ...allTeams].map(entity => ({
      locationKey: `github-multi-org-provider:${this.options.id}`,
      entity: withLocations(
        `https://${this.options.gitHubConfig.host}`,
        entity,
      ),
    }));
    allEntities.sort((a, b) => {
      const am = a.entity.metadata;
      const bm = b.entity.metadata;
      if (am.name !== bm.name) return am.name < bm.name ? -1 : 1;
      const al = am.annotations?.[ANNOTATION_LOCATION] ?? '';
      const bl = bm.annotations?.[ANNOTATION_LOCATION] ?? '';
      if (al !== bl) return al < bl ? -1 : 1;
      if (a.entity.kind !== b.entity.kind) {
        return a.entity.kind < b.entity.kind ? -1 : 1;
      }
      const ans = am.namespace ?? '';
      const bns = bm.namespace ?? '';
      if (ans !== bns) return ans < bns ? -1 : 1;
      return 0;
    });

    options?.signal?.throwIfAborted();
    await this.connection.applyMutation({
      type: 'full',
      entities: allEntities,
    });

    markCommitComplete();
  }

  private async onEvent(params: EventParams): Promise<void> {
    const { logger } = this.options;
    logger.debug(`Received event from ${params.topic}`);

    const orgs = this.options.orgs?.length
      ? this.options.orgs
      : await this.getAllOrgs(this.options.gitHubConfig);

    const eventPayload = params.eventPayload as
      | InstallationEvent
      | OrganizationEvent
      | MembershipEvent
      | TeamEvent;

    if (
      !orgs.includes(
        (eventPayload as InstallationEvent).installation?.account?.login,
      ) &&
      !orgs.includes(
        (eventPayload as OrganizationEvent | MembershipEvent | TeamEvent)
          .organization?.login,
      )
    ) {
      return;
    }

    // https://docs.github.com/webhooks-and-events/webhooks/webhook-events-and-payloads#installation
    if (
      params.topic.includes('installation') &&
      eventPayload.action === 'created'
    ) {
      // We can only respond to installation.created events to add new users/groups since a
      // installation.deleted event won't provide us info on what user/groups we should remove and
      // we can't query the uninstalled org since we will no longer have access. This will need to be
      // eventually resolved via occasional full mutation runs by calling read()
      await this.onInstallationChange(
        eventPayload as InstallationCreatedEvent,
        orgs,
      );
    }

    // https://docs.github.com/en/developers/webhooks-and-events/webhooks/webhook-events-and-payloads#organization
    if (
      params.topic.includes('organization') &&
      (eventPayload.action === 'member_added' ||
        eventPayload.action === 'member_removed')
    ) {
      await this.onMemberChangeInOrganization(eventPayload, orgs);
    }

    // https://docs.github.com/en/developers/webhooks-and-events/webhooks/webhook-events-and-payloads#team
    if (params.topic.includes('team')) {
      if (
        eventPayload.action === 'created' ||
        eventPayload.action === 'deleted'
      ) {
        await this.onTeamChangeInOrganization(
          eventPayload as TeamCreatedEvent | TeamDeletedEvent,
        );
      } else if (eventPayload.action === 'edited') {
        await this.onTeamEditedInOrganization(
          eventPayload as TeamEditedEvent,
          orgs,
        );
      }
    }

    // https://docs.github.com/en/developers/webhooks-and-events/webhooks/webhook-events-and-payloads#membership
    if (params.topic.includes('membership')) {
      await this.onMembershipChangedInTeam(
        eventPayload as MembershipEvent,
        orgs,
      );
    }

    return;
  }

  private async onInstallationChange(
    event: InstallationCreatedEvent,
    applicableOrgs: string[],
  ) {
    if (!this.connection) {
      throw new Error('Not initialized');
    }

    const org = event.installation.account.login;
    const { headers, type: tokenType } =
      await this.options.githubCredentialsProvider.getCredentials({
        url: `${this.options.githubUrl}/${org}`,
      });
    const client = this.createGraphqlClientForOrg(headers, this.options.logger);

    const pageSizes = this.getPageSizes();

    const { users } = await getOrganizationUsers(
      client,
      org,
      tokenType,
      this.options.userTransformer,
      pageSizes,
      this.options.excludeSuspendedUsers,
      this.useRestSuspendedCheck ? this.getRestClient(org) : undefined,
      this.options.fetchEmailForGithubApps,
    );

    const { teams } = await getOrganizationTeams(
      client,
      org,
      this.defaultMultiOrgTeamTransformer.bind(this),
      pageSizes,
    );

    if (users.length) {
      // Fetch group memberships of users in case they already exist and
      // have memberships in groups from other applicable orgs
      for (const userOrg of applicableOrgs) {
        const { headers: orgHeaders } =
          await this.options.githubCredentialsProvider.getCredentials({
            url: `${this.options.githubUrl}/${userOrg}`,
          });
        const orgClient = this.createGraphqlClientForOrg(
          orgHeaders,
          this.options.logger,
        );

        const { teams: userTeams } = await getOrganizationTeamsFromUsers(
          orgClient,
          userOrg,
          users.map(
            u =>
              u.metadata.annotations?.[ANNOTATION_GITHUB_USER_LOGIN] ||
              u.metadata.name,
          ),
          this.defaultMultiOrgTeamTransformer.bind(this),
          pageSizes,
        );

        if (areGroupEntities(userTeams) && areUserEntities(users)) {
          assignGroupsToUsers(users, userTeams);
        }
      }
    }

    const { added, removed } = this.createAddEntitiesOperation([
      ...users,
      ...teams,
    ]);
    await this.connection.applyMutation({
      type: 'delta',
      removed,
      added,
    });
  }

  private async onMemberChangeInOrganization(
    event: OrganizationMemberAddedEvent | OrganizationMemberRemovedEvent,
    applicableOrgs: string[],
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

    const { headers } =
      await this.options.githubCredentialsProvider.getCredentials({
        url: `${this.options.githubUrl}/${org}`,
      });
    const client = this.createGraphqlClientForOrg(headers, this.options.logger);

    const { orgs } = await getOrganizationsFromUser(client, login);
    const userApplicableOrgs = orgs.filter(o => applicableOrgs.includes(o));

    let updateMemberships: boolean;
    let createDeltaOperation: CreateDeltaOperation;
    if (event.action === 'member_removed') {
      if (userApplicableOrgs.length) {
        // If the user is still associated with another applicable org then we don't want to remove
        // them, just update the entity to remove any potential group memberships from the old org
        createDeltaOperation = this.createAddEntitiesOperation.bind(this);
        updateMemberships = true;
      } else {
        // User is no longer part of any applicable orgs so we can remove it,
        // no need to take memberships into account
        createDeltaOperation = this.createRemoveEntitiesOperation.bind(this);
        updateMemberships = false;
      }
    } else {
      // We're not sure if this user was already added as part of another applicable org
      // so grab the latest memberships (potentially from teams of other orgs) to ensure
      // we're not accidentally omitting them
      createDeltaOperation = this.createAddEntitiesOperation.bind(this);
      updateMemberships = true;
    }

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

    if (!user) {
      return;
    }

    if (updateMemberships) {
      const pageSizes = this.getPageSizes();
      for (const userOrg of userApplicableOrgs) {
        const { headers: orgHeaders } =
          await this.options.githubCredentialsProvider.getCredentials({
            url: `${this.options.githubUrl}/${userOrg}`,
          });
        const orgClient = this.createGraphqlClientForOrg(
          orgHeaders,
          this.options.logger,
        );

        const { teams } = await getOrganizationTeamsForUser(
          orgClient,
          userOrg,
          login,
          this.defaultMultiOrgTeamTransformer.bind(this),
          pageSizes,
        );

        if (isUserEntity(user) && areGroupEntities(teams)) {
          assignGroupsToUser(user, teams);
        }
      }
    }

    const { added, removed } = createDeltaOperation([user]);
    await this.connection.applyMutation({
      type: 'delta',
      removed,
      added,
    });
  }

  private async onTeamChangeInOrganization(
    event: TeamCreatedEvent | TeamDeletedEvent,
  ) {
    if (!this.connection) {
      throw new Error('Not initialized');
    }

    const org = event.organization.login;
    const { headers } =
      await this.options.githubCredentialsProvider.getCredentials({
        url: `${this.options.githubUrl}/${org}`,
      });
    const client = this.createGraphqlClientForOrg(headers, this.options.logger);

    const { name, html_url: url, description, slug } = event.team;
    const group = (await this.defaultMultiOrgTeamTransformer(
      {
        name,
        slug,
        editTeamUrl: `${url}/edit`,
        combinedSlug: `${org}/${slug}`,
        description: description ?? undefined,
        parentTeam: event.team?.parent?.slug
          ? ({ slug: event.team.parent.slug } as GithubTeam)
          : undefined,
        // entity will be removed or is new
        members: [],
      },
      {
        org,
        client,
        query: '',
      },
    )) as Entity;

    const createDeltaOperation =
      event.action === 'created'
        ? this.createAddEntitiesOperation.bind(this)
        : this.createRemoveEntitiesOperation.bind(this);
    const { added, removed } = createDeltaOperation([group]);

    await this.connection.applyMutation({
      type: 'delta',
      removed,
      added,
    });
  }

  private async onTeamEditedInOrganization(
    event: TeamEditedEvent,
    applicableOrgs: string[],
  ) {
    if (!this.connection) {
      throw new Error('Not initialized');
    }

    const org = event.organization.login;
    const { headers, type: tokenType } =
      await this.options.githubCredentialsProvider.getCredentials({
        url: `${this.options.githubUrl}/${org}`,
      });
    const client = this.createGraphqlClientForOrg(headers, this.options.logger);

    const pageSizes = this.getPageSizes();
    const teamSlug = event.team.slug;
    const { team } = await getOrganizationTeam(
      client,
      org,
      teamSlug,
      this.defaultMultiOrgTeamTransformer.bind(this),
      pageSizes,
    );

    const { users } = await getOrganizationUsers(
      client,
      org,
      tokenType,
      this.options.userTransformer,
      pageSizes,
      this.options.excludeSuspendedUsers,
      this.useRestSuspendedCheck ? this.getRestClient(org) : undefined,
      this.options.fetchEmailForGithubApps,
    );

    const usersFromChangedGroup = isGroupEntity(team)
      ? team.spec.members?.map(m =>
          stringifyEntityRef(parseEntityRef(m, { defaultKind: 'user' })),
        ) || []
      : [];
    const usersToRebuild = users.filter(u =>
      usersFromChangedGroup.includes(stringifyEntityRef(u)),
    );

    if (usersToRebuild.length) {
      // Update memberships of associated members of this group in case the group entity ref changed
      for (const userOrg of applicableOrgs) {
        const { headers: orgHeaders } =
          await this.options.githubCredentialsProvider.getCredentials({
            url: `${this.options.githubUrl}/${userOrg}`,
          });
        const orgClient = this.createGraphqlClientForOrg(
          orgHeaders,
          this.options.logger,
        );

        const { teams } = await getOrganizationTeamsFromUsers(
          orgClient,
          userOrg,
          usersToRebuild.map(
            u =>
              u.metadata.annotations?.[ANNOTATION_GITHUB_USER_LOGIN] ||
              u.metadata.name,
          ),
          this.defaultMultiOrgTeamTransformer.bind(this),
          pageSizes,
        );

        if (areGroupEntities(teams) && areUserEntities(usersToRebuild)) {
          assignGroupsToUsers(usersToRebuild, teams);
        }
      }
    }

    const oldName = event.changes.name?.from || '';
    const oldSlug = oldName.toLowerCase().replaceAll(/\s/gi, '-');
    const oldGroup = (await this.defaultMultiOrgTeamTransformer(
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
    const { removed } = this.createRemoveEntitiesOperation([oldGroup]);
    const { added } = this.createAddEntitiesOperation([
      ...usersToRebuild,
      team,
    ]);
    await this.connection.applyMutation({
      type: 'delta',
      removed,
      added,
    });
  }

  private async onMembershipChangedInTeam(
    event: MembershipEvent,
    applicableOrgs: string[],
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

    const org = event.organization.login;
    const { headers } =
      await this.options.githubCredentialsProvider.getCredentials({
        url: `${this.options.githubUrl}/${org}`,
      });
    const client = this.createGraphqlClientForOrg(headers, this.options.logger);

    const pageSizes = this.getPageSizes();
    const teamSlug = event.team.slug;
    const { team } = await getOrganizationTeam(
      client,
      org,
      teamSlug,
      this.defaultMultiOrgTeamTransformer.bind(this),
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
        const { orgs } = await getOrganizationsFromUser(client, login);
        const userApplicableOrgs = orgs.filter(o => applicableOrgs.includes(o));
        for (const userOrg of userApplicableOrgs) {
          const { headers: orgHeaders } =
            await this.options.githubCredentialsProvider.getCredentials({
              url: `${this.options.githubUrl}/${userOrg}`,
            });
          const orgClient = this.createGraphqlClientForOrg(
            orgHeaders,
            this.options.logger,
          );

          const { teams } = await getOrganizationTeamsForUser(
            orgClient,
            userOrg,
            login,
            this.defaultMultiOrgTeamTransformer.bind(this),
            pageSizes,
          );

          if (areGroupEntities(teams)) {
            assignGroupsToUser(user, teams);
          }
        }

        addedEntities.push(user);
      }
    }

    const materializedAdd = this.createAddEntitiesOperation(addedEntities);
    const materializedRemove =
      this.createRemoveEntitiesOperation(removedEntities);
    await this.connection.applyMutation({
      type: 'delta',
      removed: [...materializedAdd.removed, ...materializedRemove.removed],
      added: [...materializedAdd.added, ...materializedRemove.added],
    });
  }

  private schedule(schedule: GithubMultiOrgEntityProviderOptions['schedule']) {
    if (!schedule || schedule === 'manual') {
      return;
    }

    this.scheduleFn = async () => {
      const id = `${this.getProviderName()}:refresh`;
      await schedule.run({
        id,
        fn: async signal => {
          const logger = this.options.logger.child({
            class: GithubMultiOrgEntityProvider.prototype.constructor.name,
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

  private async defaultMultiOrgTeamTransformer(
    team: GithubTeam,
    ctx: TransformerContext,
  ): Promise<Entity | undefined> {
    if (this.options.teamTransformer) {
      return await this.options.teamTransformer(team, ctx);
    }

    const result = await defaultOrganizationTeamTransformer(team, ctx);

    if (result && result.spec) {
      if (!this.options.alwaysUseDefaultNamespace) {
        result.metadata.namespace = ctx.org.toLowerCase();
      }

      // Group `spec.members` inherits the namespace of it's group so need to explicitly specify refs here
      result.spec.members = team.members.map(
        user => `${DEFAULT_NAMESPACE}/${user.login}`,
      );
    }

    return result;
  }

  // Note: Does not support usage of PATs
  private async getAllOrgs(
    gitHubConfig: GithubIntegrationConfig,
  ): Promise<string[]> {
    const githubAppMux = new GithubAppCredentialsMux(gitHubConfig);
    const installs = await githubAppMux.getAllInstallations();

    return installs
      .map(install =>
        install.target_type === 'Organization' &&
        install.account &&
        'login' in install.account &&
        install.account.login
          ? install.account.login
          : undefined,
      )
      .filter(Boolean) as string[];
  }

  private createAddEntitiesOperation(entities: Entity[]) {
    return {
      removed: [],
      added: entities.map(entity => ({
        locationKey: `github-multi-org-provider:${this.options.id}`,
        entity: withLocations(
          `https://${this.options.gitHubConfig.host}`,
          entity,
        ),
      })),
    };
  }

  private createRemoveEntitiesOperation(entities: Entity[]) {
    return {
      added: [],
      removed: entities.map(entity => ({
        locationKey: `github-multi-org-provider:${this.options.id}`,
        entity: withLocations(
          `https://${this.options.gitHubConfig.host}`,
          entity,
        ),
      })),
    };
  }
}

// Helps wrap the timing and logging behaviors
function trackProgress(logger: LoggerService) {
  let timestamp = Date.now();
  let summary: string;

  logger.info('Reading GitHub users and groups');

  function markReadComplete(read: {
    allUsers: unknown[];
    allTeams: unknown[];
  }) {
    summary = `${read.allUsers.length} GitHub users and ${read.allTeams.length} GitHub groups`;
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

function logMissingCredentialsWarning(logger: LoggerService, org: string) {
  logger.warn(
    `No GitHub credentials available for org '${org}'. This can happen if the GitHub App isn't installed for the org and no fallback token is configured. If you do not have the Organization Owner role you may not be able to install the GitHub App. See https://backstage.io/docs/integrations/github/github-apps/#troubleshooting for more information.`,
  );
}

// Detects the error thrown by the GitHub App credentials provider when there is
// no app installation for the requested org.
function isAppInstallationMissingError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }
  const err = error as { name?: string; message?: string };
  return (
    err.name === 'NotFoundError' &&
    /no app installation found/i.test(err.message ?? '')
  );
}

// Makes sure that emitted entities have a proper location
export function withLocations(baseUrl: string, entity: Entity): Entity {
  const login =
    entity.metadata.annotations?.[ANNOTATION_GITHUB_USER_LOGIN] ||
    entity.metadata.name;

  let org = entity.metadata.namespace;
  let team = entity.metadata.name;
  const slug = entity.metadata.annotations?.[ANNOTATION_GITHUB_TEAM_SLUG];
  if (slug) {
    const [slugOrg, slugTeam] = splitTeamSlug(slug);
    org = slugOrg;
    team = slugTeam;
  }

  const location =
    entity.kind === 'Group'
      ? `url:${baseUrl}/orgs/${org}/teams/${team}`
      : `url:${baseUrl}/${login}`;
  return merge(
    {
      metadata: {
        annotations: {
          [ANNOTATION_LOCATION]: location,
          [ANNOTATION_ORIGIN_LOCATION]: location,
        },
      },
    },
    entity,
  ) as Entity;
}
