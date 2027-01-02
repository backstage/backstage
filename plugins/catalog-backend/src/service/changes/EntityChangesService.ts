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

import {
  BackstageCredentials,
  BackstageNonePrincipal,
  BackstageServicePrincipal,
  BackstageUserPrincipal,
  PermissionsService,
} from '@backstage/backend-plugin-api';
import { NotAllowedError, NotFoundError } from '@backstage/errors';
import { FilterPredicate } from '@backstage/filter-predicates';
import { catalogEntityReadPermission } from '@backstage/plugin-catalog-common/alpha';
import { EntityFilter } from '@backstage/plugin-catalog-node';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { ConditionTransformer } from '@backstage/plugin-permission-node';
import { HumanDuration } from '@backstage/types';
import { Knex } from 'knex';
import {
  EntityChangePosition,
  EntityChangeRow,
  getMaxGeneration,
  isSameEntityChangePosition,
  readEntityChanges,
} from '../../database/operations/changes/readEntityChanges';
import {
  ackEntityChangeSubscription,
  deleteEntityChangeSubscription,
  EntityChangeSubscription,
  EntityChangeSubscriptionOwner,
  getEntityChangeSubscriptionInstance,
  nackEntityChangeSubscription,
  sendEntityChangeSubscription,
  skipEntityChangeSubscription,
  touchEntityChangeSubscription,
  upsertEntityChangeSubscription,
} from '../../database/operations/changes/subscriptions';
import { entityFilterToFilterPredicate } from '../request';
import { EntityChangesFrom } from './cursor';
import {
  EntityChangeListener,
  EntityChangeWaitResult,
} from './EntityChangeListener';

/**
 * How many fully filtered windows a subscription read skips past before
 * giving up for this request.
 */
const MAX_SKIPPED_WINDOWS = 5;

export type EntityChangesReadResult =
  | {
      type: 'data';
      entityRefs: string[];
      next: EntityChangePosition;
      filtered: boolean;
    }
  | {
      type: 'block';
      next: EntityChangePosition;
      filtered: boolean;
      wait(): Promise<EntityChangeWaitResult>;
    };

export type EntityChangesSubscriptionReadResult =
  | {
      type: 'data';
      entityRefs: string[];
      ackId?: string;
      filtered: boolean;
    }
  | { type: 'block'; wait(): Promise<EntityChangeWaitResult> };

/**
 * The caller's view of the catalog: everything, or only entities that pass the
 * permission conditions.
 */
type Visibility =
  | { filtered: false }
  | {
      filtered: true;
      filter: FilterPredicate;
    };

/**
 * Serves the feed of changed entity refs, with permissions applied.
 *
 * @remarks
 *
 * Live rows are filtered through the search table. Tombstones have no
 * content left to evaluate permission conditions against, so readers whose
 * access depends on conditions aren't told about deletions. Nor are they told
 * when they lose access to an entity: later bumps of that entity are just
 * filtered out. Results say whether conditions were applied, so such readers
 * know to resync now and then.
 */
export class EntityChangesService {
  readonly #knex: Knex;
  readonly #permissions: PermissionsService;
  readonly #transformConditions: ConditionTransformer<EntityFilter>;
  readonly #listener: EntityChangeListener;
  readonly #ackTimeout: HumanDuration;
  readonly #windowSize?: number;

  constructor(options: {
    knex: Knex;
    permissions: PermissionsService;
    transformConditions: ConditionTransformer<EntityFilter>;
    listener: EntityChangeListener;
    ackTimeout?: HumanDuration;
    /** How many rows a filtered read scans at most; only for tests. */
    windowSize?: number;
  }) {
    this.#knex = options.knex;
    this.#permissions = options.permissions;
    this.#transformConditions = options.transformConditions;
    this.#listener = options.listener;
    this.#ackTimeout = options.ackTimeout ?? { seconds: 30 };
    this.#windowSize = options.windowSize;
  }

  /**
   * Reads changed refs after a position. With `block`, an empty read returns a
   * wait instead, after which the caller should read again.
   */
  async readChanges(options: {
    from: EntityChangesFrom;
    entityRefs?: string[];
    limit: number;
    block: boolean;
    credentials: BackstageCredentials;
    signal: AbortSignal;
  }): Promise<EntityChangesReadResult> {
    const { entityRefs, limit, block, credentials, signal } = options;
    const visibility = await this.#visibility(credentials);

    // Starting from the end has nothing to return yet
    const afterLast = options.from === 'end';
    let after: EntityChangePosition;
    if (options.from === 'end') {
      after = { generation: await getMaxGeneration(this.#knex) };
    } else if (options.from === 'start') {
      after = { generation: '0' };
    } else {
      after = options.from;
    }

    const read = (from: EntityChangePosition) =>
      readEntityChanges(this.#knex, {
        after: from,
        limit,
        entityRefs,
        filter: visibility.filtered ? visibility.filter : undefined,
        windowSize: this.#windowSize,
      }).then(page => ({
        next: page.next,
        entityRefs: visibleRefs(page.rows),
        caughtUp: page.caughtUp,
      }));

    const page = afterLast
      ? { next: after, entityRefs: [], caughtUp: true }
      : await read(after);

    // Only wait when caught up. A filtered read that is behind returns right
    // away, so that the caller keeps reading through the backlog.
    if (page.entityRefs.length || !block || !page.caughtUp) {
      return {
        type: 'data',
        entityRefs: page.entityRefs,
        next: page.next,
        filtered: visibility.filtered,
      };
    }

    const listener = this.#listener.setupListener({
      signal,
      // Also ready when a window was entirely filtered out without reaching
      // the end, so that the caller reads again and moves past it
      checker: () =>
        read(page.next).then(p => p.entityRefs.length > 0 || !p.caughtUp),
    });

    return {
      type: 'block',
      next: page.next,
      filtered: visibility.filtered,
      wait: () => listener.waitForUpdate(),
    };
  }

  async upsertSubscription(options: {
    subscriptionId?: string;
    /** Where a new subscription starts, by default at the end. */
    from?: EntityChangesFrom;
    entityRefs?: string[];
    credentials: BackstageCredentials;
  }): Promise<EntityChangeSubscription> {
    await this.#visibility(options.credentials);
    return upsertEntityChangeSubscription(this.#knex, {
      owner: subscriptionOwner(options.credentials),
      subscriptionId: options.subscriptionId,
      from:
        options.from === undefined || options.from === 'end'
          ? undefined
          : startPosition(options.from),
      entityRefs: options.entityRefs,
    });
  }

  /**
   * Reads a batch from a subscription. The batch must be acknowledged before
   * the subscription can move on.
   */
  async readSubscription(options: {
    subscriptionId: string;
    limit: number;
    block: boolean;
    credentials: BackstageCredentials;
    signal: AbortSignal;
  }): Promise<EntityChangesSubscriptionReadResult> {
    const { subscriptionId, limit, block, credentials, signal } = options;
    const visibility = await this.#visibility(credentials);
    const subscription = await touchEntityChangeSubscription(
      this.#knex,
      subscriptionId,
      subscriptionOwner(credentials),
    );

    const read = (from: EntityChangePosition) =>
      readEntityChanges(this.#knex, {
        after: from,
        limit,
        entityRefs: subscription.entityRefs,
        filter: visibility.filtered ? visibility.filter : undefined,
        windowSize: this.#windowSize,
      }).then(page => ({
        next: page.next,
        entityRefs: visibleRefs(page.rows),
        caughtUp: page.caughtUp,
      }));

    // Whether this request skipped as many windows as it may while still
    // behind, in which case the caller should read again rather than wait
    let behind = false;
    if (subscription.state === 'idle') {
      let position = subscription.lastAcknowledged;
      for (let i = 0; i < MAX_SKIPPED_WINDOWS; ++i) {
        const page = await read(position);
        behind = false;
        if (isSameEntityChangePosition(page.next, position)) {
          break;
        }

        if (!page.entityRefs.length) {
          // Nothing in this window is visible to the caller. Move past it
          // directly, since there is nothing to acknowledge.
          const skipped = await skipEntityChangeSubscription(this.#knex, {
            subscriptionId,
            instanceId: subscription.instanceId,
            from: position,
            to: page.next,
          });
          if (!skipped) {
            break;
          }
          position = page.next;
          behind = !page.caughtUp;
          continue;
        }

        // A caller that has gone away would never get the ack ID, which
        // leaves healthy readers waiting until the batch times out
        if (signal.aborted) {
          break;
        }
        const ackId = await sendEntityChangeSubscription(this.#knex, {
          subscriptionId,
          instanceId: subscription.instanceId,
          from: position,
          to: page.next,
          ackTimeout: this.#ackTimeout,
        });
        if (ackId && signal.aborted) {
          await nackEntityChangeSubscription(this.#knex, {
            subscriptionId,
            owner: subscriptionOwner(credentials),
            ackId,
          });
          break;
        }
        if (ackId) {
          return {
            type: 'data',
            entityRefs: page.entityRefs,
            ackId,
            filtered: visibility.filtered,
          };
        }
        // Another reader got this batch first
        break;
      }
    }

    if (!block || behind) {
      return { type: 'data', entityRefs: [], filtered: visibility.filtered };
    }

    const listener = this.#listener.setupListener({
      signal,
      subscriptionInstanceId: subscription.instanceId,
      checker: async () => {
        const current = await getEntityChangeSubscriptionInstance(
          this.#knex,
          subscription.instanceId,
        );
        if (!current) {
          // Deleted: let the caller read again and find out
          return true;
        }
        if (current.state !== 'idle') {
          // A batch that timed out is sent again by the next read
          return (
            current.ackTimeoutAt !== undefined &&
            current.ackTimeoutAt.getTime() < Date.now()
          );
        }
        const page = await read(current.lastAcknowledged);
        return page.entityRefs.length > 0 || !page.caughtUp;
      },
    });

    return { type: 'block', wait: () => listener.waitForUpdate() };
  }

  async ackSubscription(options: {
    subscriptionId: string;
    ackId: string;
    credentials: BackstageCredentials;
  }): Promise<void> {
    await this.#visibility(options.credentials);
    if (
      !(await ackEntityChangeSubscription(this.#knex, {
        subscriptionId: options.subscriptionId,
        owner: subscriptionOwner(options.credentials),
        ackId: options.ackId,
      }))
    ) {
      throw new NotFoundError(
        `Subscription ${options.subscriptionId} has no batch with that ack ID`,
      );
    }
  }

  async nackSubscription(options: {
    subscriptionId: string;
    ackId: string;
    credentials: BackstageCredentials;
  }): Promise<void> {
    await this.#visibility(options.credentials);
    if (
      !(await nackEntityChangeSubscription(this.#knex, {
        subscriptionId: options.subscriptionId,
        owner: subscriptionOwner(options.credentials),
        ackId: options.ackId,
      }))
    ) {
      throw new NotFoundError(
        `Subscription ${options.subscriptionId} has no batch with that ack ID`,
      );
    }
  }

  async deleteSubscription(options: {
    subscriptionId: string;
    credentials: BackstageCredentials;
  }): Promise<void> {
    await this.#visibility(options.credentials);
    if (
      !(await deleteEntityChangeSubscription(this.#knex, {
        subscriptionId: options.subscriptionId,
        owner: subscriptionOwner(options.credentials),
      }))
    ) {
      throw new NotFoundError(
        `Subscription ${options.subscriptionId} not found`,
      );
    }
  }

  async #visibility(credentials: BackstageCredentials): Promise<Visibility> {
    const [decision] = await this.#permissions.authorizeConditional(
      [{ permission: catalogEntityReadPermission }],
      { credentials },
    );

    if (decision.result === AuthorizeResult.DENY) {
      throw new NotAllowedError();
    }

    if (decision.result === AuthorizeResult.CONDITIONAL) {
      return {
        filtered: true,
        filter: entityFilterToFilterPredicate(
          this.#transformConditions(decision.conditions),
        ),
      };
    }

    return { filtered: false };
  }
}

function visibleRefs(rows: EntityChangeRow[]) {
  // Rows were already filtered in the query, if needed.
  return rows.map(row => row.entityRef);
}

/**
 * Subscriptions belong to the principal that created them, and their IDs are
 * scoped to it. All replicas of a service share its principal, so they can
 * share a subscription, while other callers, even with the same ID, get a
 * subscription of their own. That way a reader with other permissions can
 * never skip past changes on another consumer's behalf. Callers without an
 * identity are rejected: they would all share one owner.
 */
function subscriptionOwner(
  credentials: BackstageCredentials,
): EntityChangeSubscriptionOwner {
  const principal = credentials.principal as
    | BackstageUserPrincipal
    | BackstageServicePrincipal
    | BackstageNonePrincipal;
  let owner: EntityChangeSubscriptionOwner;
  switch (principal.type) {
    case 'user':
      owner = `user:${principal.userEntityRef}`;
      break;
    case 'service':
      owner = `service:${principal.subject}`;
      break;
    default:
      throw new NotAllowedError(
        'Subscriptions require an authenticated user or service',
      );
  }
  // The owner is part of the key, which is limited in length
  if (owner.length > 255) {
    throw new NotAllowedError(
      'Subscriptions are not supported for identities this long',
    );
  }
  return owner;
}

function startPosition(
  from: Exclude<EntityChangesFrom, 'end'>,
): EntityChangePosition {
  return from === 'start' ? { generation: '0' } : from;
}
