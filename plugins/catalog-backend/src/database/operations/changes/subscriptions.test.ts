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

import { TestDatabases } from '@backstage/backend-test-utils';
import { ConflictError, NotFoundError } from '@backstage/errors';
import { applyDatabaseMigrations } from '../../migrations';
import { parseEntityChangeRefs } from './entityRefs';
import {
  ackEntityChangeSubscription,
  deleteEntityChangeSubscription,
  getEntityChangeSubscriptionInstance,
  cleanUpEntityChangeSubscriptions,
  nackEntityChangeSubscription,
  sendEntityChangeSubscription,
  skipEntityChangeSubscription,
  touchEntityChangeSubscription,
  upsertEntityChangeSubscription,
} from './subscriptions';

jest.setTimeout(60_000);
const databases = TestDatabases.create();
const owner = 'service:plugin:test';

describe.each(databases.eachSupportedId())('subscriptions, %p', id => {
  it('creates subscriptions once, with a fixed position and entity refs', async () => {
    const knex = await databases.init(id);
    await applyDatabaseMigrations(knex);
    // Final rows need a candidate until tombstones drop that foreign key
    await knex('refresh_state').insert({
      entity_id: 'a',
      entity_ref: 'component:default/a',
      unprocessed_entity: '{}',
      errors: '[]',
      next_update_at: knex.fn.now(),
      last_discovery_at: knex.fn.now(),
    });
    await knex('final_entities').insert({
      entity_id: 'a',
      entity_ref: 'component:default/a',
      hash: 'h',
      final_entity: '{}',
      generation: 7,
    });
    // Replace the generation that PostgreSQL's commit-time trigger allocated
    await knex('final_entities')
      .where('entity_id', 'a')
      .update({ generation: 7 });
    await knex('catalog_generation_counter')
      .where('id', 1)
      .update({ generation: 7 });

    const random = await upsertEntityChangeSubscription(knex, { owner });
    expect(random.subscriptionId).toMatch(/^[0-9a-f-]{36}$/);
    expect(random.lastAcknowledgedGeneration).toBe('7');
    expect(random.entityRefs).toBeUndefined();

    const entityRefs = parseEntityChangeRefs([
      'group:default/team',
      'user:default/me',
    ]);
    const created = await upsertEntityChangeSubscription(knex, {
      owner,
      subscriptionId: 'mirror',
      afterGeneration: '3',
      entityRefs,
    });
    expect(created).toEqual(
      expect.objectContaining({
        subscriptionId: 'mirror',
        state: 'idle',
        lastAcknowledgedGeneration: '3',
        entityRefs,
      }),
    );

    // The position is only used on creation, and the entity refs can't change
    await expect(
      upsertEntityChangeSubscription(knex, {
        owner,
        subscriptionId: 'mirror',
        afterGeneration: 'last',
        entityRefs: parseEntityChangeRefs([
          'user:default/me',
          'group:default/team',
          'User:default/Me',
        ]),
      }),
    ).resolves.toEqual(
      expect.objectContaining({ lastAcknowledgedGeneration: '3' }),
    );
    await expect(
      upsertEntityChangeSubscription(knex, {
        owner,
        subscriptionId: 'mirror',
        entityRefs: parseEntityChangeRefs(['user:default/me']),
      }),
    ).rejects.toThrow(ConflictError);
    await expect(
      upsertEntityChangeSubscription(knex, { owner, subscriptionId: 'mirror' }),
    ).rejects.toThrow(ConflictError);

    await expect(
      touchEntityChangeSubscription(knex, 'missing', owner),
    ).rejects.toThrow(NotFoundError);

    // IDs are scoped to the owner: another owner using the same ID gets a
    // separate subscription, with its own position and settings
    const others = await upsertEntityChangeSubscription(knex, {
      owner: 'user:default/other',
      subscriptionId: 'mirror',
      afterGeneration: '0',
    });
    expect(others).toEqual(
      expect.objectContaining({
        subscriptionId: 'mirror',
        lastAcknowledgedGeneration: '0',
      }),
    );
    expect(others.instanceId).not.toBe(created.instanceId);
    expect(others.entityRefs).toBeUndefined();
    expect(
      (await touchEntityChangeSubscription(knex, 'mirror', owner))
        .lastAcknowledgedGeneration,
    ).toBe('3');
  });

  it('hands each batch to one reader and moves on only when acknowledged', async () => {
    const knex = await databases.init(id);
    await applyDatabaseMigrations(knex);
    const { instanceId } = await upsertEntityChangeSubscription(knex, {
      owner,
      subscriptionId: 's',
      afterGeneration: '0',
    });

    const send = (fromGeneration: string, toGeneration: string) =>
      sendEntityChangeSubscription(knex, {
        subscriptionId: 's',
        instanceId,
        fromGeneration,
        toGeneration,
        ackTimeout: { minutes: 1 },
      });

    // Two readers that both saw position 0: only one gets the batch
    const [first, second] = await Promise.all([send('0', '5'), send('0', '5')]);
    const ackId = first ?? second;
    expect(ackId).toBeDefined();
    expect([first, second].filter(Boolean)).toHaveLength(1);

    let subscription = await touchEntityChangeSubscription(knex, 's', owner);
    expect(subscription).toEqual(
      expect.objectContaining({
        state: 'waiting',
        ackId,
        lastAcknowledgedGeneration: '0',
      }),
    );
    expect(await send('0', '5')).toBeUndefined();
    expect(
      await ackEntityChangeSubscription(knex, {
        subscriptionId: 's',
        owner: 'user:default/other',
        ackId: ackId!,
      }),
    ).toBe(false);

    // A nack releases the batch without moving the position
    expect(
      await nackEntityChangeSubscription(knex, {
        subscriptionId: 's',
        owner,
        ackId: ackId!,
      }),
    ).toBe(true);
    expect(
      await ackEntityChangeSubscription(knex, {
        subscriptionId: 's',
        owner,
        ackId: ackId!,
      }),
    ).toBe(false);
    subscription = await touchEntityChangeSubscription(knex, 's', owner);
    expect(subscription.state).toBe('idle');
    expect(subscription.lastAcknowledgedGeneration).toBe('0');

    const again = await send('0', '5');
    expect(
      await ackEntityChangeSubscription(knex, {
        subscriptionId: 's',
        owner,
        ackId: again!,
      }),
    ).toBe(true);
    subscription = await touchEntityChangeSubscription(knex, 's', owner);
    expect(subscription.state).toBe('idle');
    expect(subscription.lastAcknowledgedGeneration).toBe('5');

    // Skipping needs the same position as was read
    expect(
      await skipEntityChangeSubscription(knex, {
        subscriptionId: 's',
        instanceId,
        fromGeneration: '0',
        toGeneration: '9',
      }),
    ).toBe(false);
    expect(
      await skipEntityChangeSubscription(knex, {
        subscriptionId: 's',
        instanceId,
        fromGeneration: '5',
        toGeneration: '9',
      }),
    ).toBe(true);
    expect(
      (await touchEntityChangeSubscription(knex, 's', owner))
        .lastAcknowledgedGeneration,
    ).toBe('9');
  });

  it('fences updates from a read of a deleted subscription', async () => {
    const knex = await databases.init(id);
    await applyDatabaseMigrations(knex);
    const old = await upsertEntityChangeSubscription(knex, {
      owner,
      subscriptionId: 's',
      afterGeneration: '0',
    });

    // A reader read the old instance, which was then deleted and created
    // again at the same position, with different entity refs
    expect(
      await deleteEntityChangeSubscription(knex, {
        subscriptionId: 's',
        owner: 'user:default/other',
      }),
    ).toBe(false);
    expect(
      await deleteEntityChangeSubscription(knex, {
        subscriptionId: 's',
        owner,
      }),
    ).toBe(true);
    const replacement = await upsertEntityChangeSubscription(knex, {
      owner,
      subscriptionId: 's',
      afterGeneration: '0',
      entityRefs: ['component:default/a'],
    });
    expect(replacement.instanceId).not.toBe(old.instanceId);

    // The reader can neither skip nor claim a batch of the replacement
    const range = { fromGeneration: '0', toGeneration: '5' };
    expect(
      await skipEntityChangeSubscription(knex, {
        subscriptionId: 's',
        instanceId: old.instanceId,
        ...range,
      }),
    ).toBe(false);
    expect(
      await sendEntityChangeSubscription(knex, {
        subscriptionId: 's',
        instanceId: old.instanceId,
        ackTimeout: { minutes: 1 },
        ...range,
      }),
    ).toBeUndefined();
    const current = await touchEntityChangeSubscription(knex, 's', owner);
    expect(current.state).toBe('idle');
    expect(current.lastAcknowledgedGeneration).toBe('0');

    // While the current instance can
    expect(
      await skipEntityChangeSubscription(knex, {
        subscriptionId: 's',
        instanceId: replacement.instanceId,
        ...range,
      }),
    ).toBe(true);
  });

  it('writes activity at most once a minute', async () => {
    const knex = await databases.init(id);
    await applyDatabaseMigrations(knex);
    await upsertEntityChangeSubscription(knex, { owner, subscriptionId: 's' });
    const setActive = (msAgo: number) =>
      knex('entity_change_subscriptions')
        .where('subscription_id', 's')
        .update({ active_at: new Date(Date.now() - msAgo) });

    // Recent activity is left as it is
    await setActive(30_000);
    const recent = await touchEntityChangeSubscription(knex, 's', owner);
    expect(Date.now() - recent.activeAt.getTime()).toBeGreaterThan(20_000);

    // Older activity is brought up to date
    await setActive(120_000);
    const stale = await touchEntityChangeSubscription(knex, 's', owner);
    expect(Date.now() - stale.activeAt.getTime()).toBeLessThan(20_000);
  });

  it('releases timed out batches and deletes unused subscriptions', async () => {
    const knex = await databases.init(id);
    await applyDatabaseMigrations(knex);
    const instanceIds = new Map<string, string>();
    for (const subscriptionId of ['timed-out', 'unused', 'kept']) {
      const created = await upsertEntityChangeSubscription(knex, {
        owner,
        subscriptionId,
        afterGeneration: '0',
      });
      instanceIds.set(subscriptionId, created.instanceId);
    }
    const timedOut = await sendEntityChangeSubscription(knex, {
      subscriptionId: 'timed-out',
      instanceId: instanceIds.get('timed-out')!,
      fromGeneration: '0',
      toGeneration: '2',
      ackTimeout: { seconds: 0 },
    });
    expect(timedOut).toBeDefined();
    await knex('entity_change_subscriptions')
      .where('subscription_id', 'unused')
      .update({ active_at: new Date(Date.now() - 31 * 24 * 3600 * 1000) });

    // MySQL stores whole seconds, so move the deadlines into the past
    const expire = () =>
      knex('entity_change_subscriptions')
        .where('state', 'waiting')
        .update({ ack_timeout_at: new Date(Date.now() - 60_000) });

    // Reading a subscription releases its own timed out batch right away
    await expire();
    expect(
      (await touchEntityChangeSubscription(knex, 'timed-out', owner)).state,
    ).toBe('idle');
    expect(
      await ackEntityChangeSubscription(knex, {
        subscriptionId: 'timed-out',
        owner,
        ackId: timedOut!,
      }),
    ).toBe(false);

    const kept = await sendEntityChangeSubscription(knex, {
      subscriptionId: 'kept',
      instanceId: instanceIds.get('kept')!,
      fromGeneration: '0',
      toGeneration: '2',
      ackTimeout: { seconds: 0 },
    });
    await expire();

    // A batch past its deadline can't be acknowledged, even before anything
    // has released it, and the position stays where it was
    expect(
      await ackEntityChangeSubscription(knex, {
        subscriptionId: 'kept',
        owner,
        ackId: kept!,
      }),
    ).toBe(false);
    expect(
      (
        await getEntityChangeSubscriptionInstance(
          knex,
          instanceIds.get('kept')!,
        )
      )?.lastAcknowledgedGeneration,
    ).toBe('0');

    await cleanUpEntityChangeSubscriptions(knex, {
      retentionAfterInactive: { days: 30 },
    });

    const rows = await knex('entity_change_subscriptions')
      .select('subscription_id', 'state')
      .orderBy('subscription_id');
    expect(rows).toEqual([
      { subscription_id: 'kept', state: 'idle' },
      { subscription_id: 'timed-out', state: 'idle' },
    ]);
  });
});
