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

import { ConflictError, NotFoundError } from '@backstage/errors';
import { durationToMilliseconds, HumanDuration } from '@backstage/types';
import { Knex } from 'knex';
import lodashChunk from 'lodash/chunk';
import { randomUUID } from 'node:crypto';
import { DbEntityChangeSubscriptionsRow } from '../../tables';
import {
  assertKnownGeneration,
  EntityChangePosition,
  generationAsText,
  getMaxGeneration,
} from './readEntityChanges';

const TABLE = 'entity_change_subscriptions';

/** How often, at most, a subscription's activity time is written. */
const ACTIVITY_RESOLUTION_MS = 60_000;

type SubscriptionRow = Omit<
  DbEntityChangeSubscriptionsRow,
  'last_sent_generation' | 'last_sent_entity_ref'
>;

/**
 * Identifies the principal that created a subscription. Only the same
 * principal can use it, so that, for example, replicas of one service share a
 * subscription, while other callers can neither claim its batches nor skip
 * past changes on its behalf.
 */
export type EntityChangeSubscriptionOwner = string;

export type EntityChangeSubscription = {
  subscriptionId: string;
  /**
   * Identifies this instance of the subscription. Updates based on an earlier
   * read are fenced on it, so that they can't apply to a subscription that was
   * deleted and created again with the same ID in the meantime.
   */
  instanceId: string;
  createdAt: Date;
  activeAt: Date;
  state: 'idle' | 'waiting';
  ackId?: string;
  /** When a batch that has been sent is released to be sent again. */
  ackTimeoutAt?: Date;
  /** The acknowledged position, which reads continue from. */
  lastAcknowledged: EntityChangePosition;
  /** The entity refs that reads are limited to, if any. */
  entityRefs?: string[];
};

/**
 * Creates a subscription, or marks an existing one as active.
 *
 * @remarks
 *
 * Subscription IDs are scoped to their owner, so different owners can use
 * the same ID without affecting each other. The position and entity refs are
 * set when the subscription is created and can't be changed later. Asking for
 * different entity refs is a conflict, so that a consumer whose configuration
 * changed doesn't silently follow the old ones.
 */
export async function upsertEntityChangeSubscription(
  knex: Knex,
  options: {
    owner: EntityChangeSubscriptionOwner;
    subscriptionId?: string;
    /** Where a new subscription starts, by default at the end. */
    from?: EntityChangePosition;
    entityRefs?: string[];
  },
): Promise<EntityChangeSubscription> {
  const subscriptionId = options.subscriptionId ?? randomUUID();
  const entityRefs = options.entityRefs?.length
    ? JSON.stringify(options.entityRefs)
    : null;

  // Touching an existing row first avoids reading the maximum generation,
  // which only matters on creation
  let existing = await touch(knex, subscriptionId, options.owner);
  if (!existing) {
    let position: EntityChangePosition;
    if (options.from) {
      await assertKnownGeneration(knex, options.from.generation);
      position = options.from;
    } else {
      position = { generation: await getMaxGeneration(knex) };
    }
    await knex<DbEntityChangeSubscriptionsRow>(TABLE)
      .insert({
        subscription_id: subscriptionId,
        instance_id: randomUUID(),
        owner: options.owner,
        created_at: new Date(),
        active_at: new Date(),
        state: 'idle',
        last_sent_generation: position.generation,
        last_sent_entity_ref: position.entityRef ?? null,
        last_acknowledged_generation: position.generation,
        last_acknowledged_entity_ref: position.entityRef ?? null,
        entity_refs: entityRefs,
      })
      .onConflict(['owner', 'subscription_id'])
      .ignore();
    // Another reader may have created it concurrently, in which case its
    // settings are the ones that apply
    existing = await get(knex, subscriptionId, options.owner);
    if (!existing) {
      throw new NotFoundError(`Subscription ${subscriptionId} not found`);
    }
  }

  if (existing.entity_refs !== entityRefs) {
    throw new ConflictError(
      `Subscription ${subscriptionId} already exists with different entity refs`,
    );
  }

  return toSubscription(existing);
}

/**
 * Reads an instance of a subscription without marking it as active. Returns
 * undefined if it was deleted, even if another one with the same ID has been
 * created since.
 */
export async function getEntityChangeSubscriptionInstance(
  knex: Knex,
  instanceId: string,
): Promise<EntityChangeSubscription | undefined> {
  const row = await select(knex)
    .where('instance_id', instanceId)
    .first<SubscriptionRow | undefined>();
  return row ? toSubscription(row) : undefined;
}

/**
 * Reads a token for the state of each given subscription instance, in one
 * batch. The token changes whenever a batch is sent, acknowledged or
 * released, so a waiter can tell that it may be able to read again. Deleted
 * instances are left out.
 */
export async function getEntityChangeSubscriptionStates(
  knex: Knex,
  instanceIds: string[],
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  for (const chunk of lodashChunk(instanceIds, 500)) {
    const rows: Array<
      Pick<
        DbEntityChangeSubscriptionsRow,
        | 'instance_id'
        | 'state'
        | 'ack_id'
        | 'ack_timeout_at'
        | 'last_acknowledged_generation'
        | 'last_acknowledged_entity_ref'
      >
    > = await knex<DbEntityChangeSubscriptionsRow>(TABLE)
      .whereIn('instance_id', chunk)
      .select(
        'instance_id',
        'state',
        'ack_id',
        'ack_timeout_at',
        'last_acknowledged_entity_ref',
        generationAsText(
          knex,
          'last_acknowledged_generation',
          'last_acknowledged_generation',
        ),
      );
    const now = Date.now();
    for (const row of rows) {
      // A batch that times out changes the state, since the next read sends
      // it again
      const expired =
        row.ack_timeout_at !== null &&
        toDate(row.ack_timeout_at).getTime() < now;
      result.set(
        row.instance_id,
        `${row.state}:${row.ack_id ?? ''}:${expired}:${
          row.last_acknowledged_generation
        }:${row.last_acknowledged_entity_ref ?? ''}`,
      );
    }
  }
  return result;
}

/**
 * Reads a subscription and marks it as active. Throws if it doesn't exist, or
 * belongs to another owner.
 *
 * @remarks
 *
 * A batch whose acknowledgement deadline has passed is released first, so
 * that redelivery doesn't depend on when the janitor last ran.
 */
export async function touchEntityChangeSubscription(
  knex: Knex,
  subscriptionId: string,
  owner: EntityChangeSubscriptionOwner,
): Promise<EntityChangeSubscription> {
  await knex<DbEntityChangeSubscriptionsRow>(TABLE)
    .where('subscription_id', subscriptionId)
    .where('owner', owner)
    .where('state', 'waiting')
    .where('ack_timeout_at', '<', new Date())
    .update({ state: 'idle', ack_id: null, ack_timeout_at: null });

  const row = await touch(knex, subscriptionId, owner);
  if (!row) {
    throw new NotFoundError(`Subscription ${subscriptionId} not found`);
  }
  return toSubscription(row);
}

/**
 * Moves an idle subscription forward without sending anything, because every
 * row in the scanned window was filtered out. Returns false if another reader
 * got there first.
 */
export async function skipEntityChangeSubscription(
  knex: Knex,
  options: {
    subscriptionId: string;
    instanceId: string;
    from: EntityChangePosition;
    to: EntityChangePosition;
  },
): Promise<boolean> {
  const count = await knex<DbEntityChangeSubscriptionsRow>(TABLE)
    .where('subscription_id', options.subscriptionId)
    .where('instance_id', options.instanceId)
    .where('state', 'idle')
    .modify(qb => whereAcknowledgedAt(qb, options.from))
    .update({
      last_sent_generation: options.to.generation,
      last_sent_entity_ref: options.to.entityRef ?? null,
      last_acknowledged_generation: options.to.generation,
      last_acknowledged_entity_ref: options.to.entityRef ?? null,
    });
  return count === 1;
}

/**
 * Hands out a batch: marks an idle subscription as waiting for an
 * acknowledgement. The compare-and-set on the position ensures that two
 * concurrent readers never get the same batch. Returns the ack ID, or
 * undefined if another reader got there first.
 */
export async function sendEntityChangeSubscription(
  knex: Knex,
  options: {
    subscriptionId: string;
    instanceId: string;
    from: EntityChangePosition;
    to: EntityChangePosition;
    ackTimeout: HumanDuration;
  },
): Promise<string | undefined> {
  const ackId = randomUUID();
  const count = await knex<DbEntityChangeSubscriptionsRow>(TABLE)
    .where('subscription_id', options.subscriptionId)
    .where('instance_id', options.instanceId)
    .where('state', 'idle')
    .modify(qb => whereAcknowledgedAt(qb, options.from))
    .update({
      state: 'waiting',
      ack_id: ackId,
      ack_timeout_at: new Date(
        Date.now() + durationToMilliseconds(options.ackTimeout),
      ),
      last_sent_generation: options.to.generation,
      last_sent_entity_ref: options.to.entityRef ?? null,
    });
  return count === 1 ? ackId : undefined;
}

/**
 * Acknowledges the batch that was last sent, moving the position past it.
 * Returns false if the ack ID doesn't match, or the batch is past its
 * deadline, whether or not it has been released yet.
 */
export async function ackEntityChangeSubscription(
  knex: Knex,
  options: {
    subscriptionId: string;
    owner: EntityChangeSubscriptionOwner;
    ackId: string;
  },
): Promise<boolean> {
  const count = await knex<DbEntityChangeSubscriptionsRow>(TABLE)
    .where('subscription_id', options.subscriptionId)
    .where('owner', options.owner)
    .where('state', 'waiting')
    .where('ack_id', options.ackId)
    // A batch past its deadline may already be on its way to another reader,
    // even if it hasn't been released yet
    .where('ack_timeout_at', '>=', new Date())
    .update({
      state: 'idle',
      ack_id: null,
      ack_timeout_at: null,
      last_acknowledged_generation: knex.ref('last_sent_generation'),
      last_acknowledged_entity_ref: knex.ref('last_sent_entity_ref'),
    });
  return count === 1;
}

/**
 * Releases the batch that was last sent without moving the position, so that
 * it can be read again right away.
 */
export async function nackEntityChangeSubscription(
  knex: Knex,
  options: {
    subscriptionId: string;
    owner: EntityChangeSubscriptionOwner;
    ackId: string;
  },
): Promise<boolean> {
  const count = await knex<DbEntityChangeSubscriptionsRow>(TABLE)
    .where('subscription_id', options.subscriptionId)
    .where('owner', options.owner)
    .where('state', 'waiting')
    .where('ack_id', options.ackId)
    .update({ state: 'idle', ack_id: null, ack_timeout_at: null });
  return count === 1;
}

/**
 * Deletes a subscription. Returns false if it doesn't exist, or belongs to
 * another owner.
 */
export async function deleteEntityChangeSubscription(
  knex: Knex,
  options: {
    subscriptionId: string;
    owner: EntityChangeSubscriptionOwner;
  },
): Promise<boolean> {
  const count = await knex<DbEntityChangeSubscriptionsRow>(TABLE)
    .where('subscription_id', options.subscriptionId)
    .where('owner', options.owner)
    .delete();
  return count === 1;
}

/**
 * Releases batches whose acknowledgement deadline has passed, and deletes
 * subscriptions that haven't been used for a while.
 */
export async function cleanUpEntityChangeSubscriptions(
  knex: Knex,
  options: { retentionAfterInactive: HumanDuration },
): Promise<void> {
  await knex<DbEntityChangeSubscriptionsRow>(TABLE)
    .where('state', 'waiting')
    .where('ack_timeout_at', '<', new Date())
    .update({ state: 'idle', ack_id: null, ack_timeout_at: null });

  await knex<DbEntityChangeSubscriptionsRow>(TABLE)
    .where('state', 'idle')
    .where(
      'active_at',
      '<',
      new Date(
        Date.now() - durationToMilliseconds(options.retentionAfterInactive),
      ),
    )
    .delete();
}

/**
 * Limits an update to a subscription whose acknowledged position is the given
 * one, as a compare-and-set.
 */
function whereAcknowledgedAt(
  qb: Knex.QueryBuilder,
  position: EntityChangePosition,
) {
  qb.where('last_acknowledged_generation', position.generation);
  return position.entityRef === undefined
    ? qb.whereNull('last_acknowledged_entity_ref')
    : qb.where('last_acknowledged_entity_ref', position.entityRef);
}

// Timestamps are written and compared as application time throughout, since
// SQLite stores bound dates differently from its own CURRENT_TIMESTAMP.
async function touch(
  knex: Knex,
  subscriptionId: string,
  owner: EntityChangeSubscriptionOwner,
): Promise<SubscriptionRow | undefined> {
  // Activity only decides when unused subscriptions expire, after days, so
  // it is written at most once a minute, to spare the row a write on every
  // poll. The condition is part of the update, so it stays a single atomic
  // statement. The count can't tell whether the subscription exists, since
  // the row may be recent enough, and MySQL reports unchanged rows as
  // unaffected; the read below does that.
  const now = Date.now();
  await knex<DbEntityChangeSubscriptionsRow>(TABLE)
    .where('subscription_id', subscriptionId)
    .where('owner', owner)
    .where('active_at', '<', new Date(now - ACTIVITY_RESOLUTION_MS))
    .update({ active_at: new Date(now) });
  return get(knex, subscriptionId, owner);
}

async function get(
  knex: Knex,
  subscriptionId: string,
  owner: EntityChangeSubscriptionOwner,
): Promise<SubscriptionRow | undefined> {
  return select(knex)
    .where('subscription_id', subscriptionId)
    .where('owner', owner)
    .first<SubscriptionRow | undefined>();
}

function select(knex: Knex) {
  return knex<DbEntityChangeSubscriptionsRow>(TABLE).select(
    'subscription_id',
    'instance_id',
    'owner',
    'created_at',
    'active_at',
    'state',
    'ack_id',
    'ack_timeout_at',
    'entity_refs',
    'last_acknowledged_entity_ref',
    generationAsText(
      knex,
      'last_acknowledged_generation',
      'last_acknowledged_generation',
    ),
  );
}

function toSubscription(row: SubscriptionRow): EntityChangeSubscription {
  return {
    subscriptionId: row.subscription_id,
    instanceId: row.instance_id,
    createdAt: toDate(row.created_at),
    activeAt: toDate(row.active_at),
    state: row.state,
    ...(row.ack_id && { ackId: row.ack_id }),
    ...(row.ack_timeout_at && { ackTimeoutAt: toDate(row.ack_timeout_at) }),
    lastAcknowledged: {
      generation: String(row.last_acknowledged_generation),
      ...(row.last_acknowledged_entity_ref !== null && {
        entityRef: row.last_acknowledged_entity_ref,
      }),
    },
    ...(row.entity_refs && { entityRefs: JSON.parse(row.entity_refs) }),
  };
}

// SQLite returns the stored dates as milliseconds
function toDate(value: string | number | Date): Date {
  return value instanceof Date ? value : new Date(value);
}
