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
import { ConflictError, InputError, NotFoundError } from '@backstage/errors';
import { applyDatabaseMigrations } from '../../migrations';
import { parseEntityChangeRefs } from './entityRefs';
import { EntityChangePosition } from './readEntityChanges';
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

    const random = await upsertEntityChangeSubscription(knex, {
      owner,
    });
    expect(random.subscriptionId).toMatch(/^[0-9a-f-]{36}$/);
    expect(random.lastAcknowledged).toEqual({ generation: '7' });
    expect(random.entityRefs).toBeUndefined();

    const entityRefs = parseEntityChangeRefs([
      'group:default/team',
      'user:default/me',
    ]);
    const created = await upsertEntityChangeSubscription(knex, {
      owner,
      subscriptionId: 'mirror',
      from: { generation: '0' },
      entityRefs,
    });
    expect(created).toEqual(
      expect.objectContaining({
        subscriptionId: 'mirror',
        state: 'idle',
        lastAcknowledged: { generation: '0' },
        entityRefs,
      }),
    );

    // The position is only used on creation, and the entity refs can't change
    await expect(
      upsertEntityChangeSubscription(knex, {
        owner,
        subscriptionId: 'mirror',
        entityRefs: parseEntityChangeRefs([
          'user:default/me',
          'group:default/team',
          'User:default/Me',
        ]),
      }),
    ).resolves.toEqual(
      expect.objectContaining({ lastAcknowledged: { generation: '0' } }),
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
    });
    expect(others).toEqual(
      expect.objectContaining({
        subscriptionId: 'mirror',
        lastAcknowledged: { generation: '7' },
      }),
    );
    expect(others.instanceId).not.toBe(created.instanceId);

    // Owners and IDs match exactly, also where the database ignores case or trailing
    // spaces by default
    const lower = await upsertEntityChangeSubscription(knex, {
      owner: 'service:external:alice',
      subscriptionId: 'mirror',
    });
    const upper = await upsertEntityChangeSubscription(knex, {
      owner: 'service:external:Alice',
      subscriptionId: 'mirror',
    });
    expect(upper.instanceId).not.toBe(lower.instanceId);
    const padded = await upsertEntityChangeSubscription(knex, {
      owner: 'service:external:alice ',
      subscriptionId: 'mirror',
    });
    expect(padded.instanceId).not.toBe(lower.instanceId);
    const otherCase = await upsertEntityChangeSubscription(knex, {
      owner: 'service:external:alice',
      subscriptionId: 'Mirror',
    });
    expect(otherCase.instanceId).not.toBe(lower.instanceId);

    // A subscription can start at any known position, also within a
    // generation, but not beyond the latest change
    await expect(
      upsertEntityChangeSubscription(knex, {
        owner,
        subscriptionId: 'from-cursor',
        from: { generation: '7', entityRef: 'component:default/a' },
      }),
    ).resolves.toEqual(
      expect.objectContaining({
        lastAcknowledged: { generation: '7', entityRef: 'component:default/a' },
      }),
    );
    await expect(
      upsertEntityChangeSubscription(knex, {
        owner,
        subscriptionId: 'future',
        from: { generation: '8' },
      }),
    ).rejects.toThrow(InputError);
    expect(others.entityRefs).toBeUndefined();
    expect(
      (await touchEntityChangeSubscription(knex, 'mirror', owner))
        .lastAcknowledged,
    ).toEqual({ generation: '0' });
  });

  it('hands each batch to one reader and moves on only when acknowledged', async () => {
    const knex = await databases.init(id);
    await applyDatabaseMigrations(knex);
    const { instanceId } = await upsertEntityChangeSubscription(knex, {
      owner,
      subscriptionId: 's',
      from: { generation: '0' },
    });

    const send = (from: EntityChangePosition, to: EntityChangePosition) =>
      sendEntityChangeSubscription(knex, {
        subscriptionId: 's',
        instanceId,
        from,
        to,
        ackTimeout: { minutes: 1 },
      });
    const at = (generation: string, entityRef?: string) => ({
      generation,
      ...(entityRef && { entityRef }),
    });

    // Two readers that both saw position 0: only one gets the batch
    const [first, second] = await Promise.all([
      send(at('0'), at('5')),
      send(at('0'), at('5')),
    ]);
    const ackId = first ?? second;
    expect(ackId).toBeDefined();
    expect([first, second].filter(Boolean)).toHaveLength(1);

    let subscription = await touchEntityChangeSubscription(knex, 's', owner);
    expect(subscription).toEqual(
      expect.objectContaining({
        state: 'waiting',
        ackId,
        lastAcknowledged: { generation: '0' },
      }),
    );
    expect(await send(at('0'), at('5'))).toBeUndefined();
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
    expect(subscription.lastAcknowledged).toEqual({ generation: '0' });

    const again = await send(at('0'), at('5'));
    expect(
      await ackEntityChangeSubscription(knex, {
        subscriptionId: 's',
        owner,
        ackId: again!,
      }),
    ).toBe(true);
    subscription = await touchEntityChangeSubscription(knex, 's', owner);
    expect(subscription.state).toBe('idle');
    expect(subscription.lastAcknowledged).toEqual({ generation: '5' });

    // Skipping needs the same position as was read
    expect(
      await skipEntityChangeSubscription(knex, {
        subscriptionId: 's',
        instanceId,
        from: { generation: '0' },
        to: { generation: '9' },
      }),
    ).toBe(false);
    expect(
      await skipEntityChangeSubscription(knex, {
        subscriptionId: 's',
        instanceId,
        from: { generation: '5' },
        to: { generation: '9' },
      }),
    ).toBe(true);
    expect(
      (await touchEntityChangeSubscription(knex, 's', owner)).lastAcknowledged,
    ).toEqual({ generation: '9' });

    // Positions within a generation are kept, and compared, as a whole
    const within = await send(at('9'), at('11', 'component:default/b'));
    await ackEntityChangeSubscription(knex, {
      subscriptionId: 's',
      owner,
      ackId: within!,
    });
    expect(
      (await touchEntityChangeSubscription(knex, 's', owner)).lastAcknowledged,
    ).toEqual(at('11', 'component:default/b'));
    expect(await send(at('11'), at('12'))).toBeUndefined();
    expect(
      await send(at('11', 'component:default/a'), at('12')),
    ).toBeUndefined();
    expect(
      await skipEntityChangeSubscription(knex, {
        subscriptionId: 's',
        instanceId,
        from: at('11', 'component:default/b'),
        to: at('12'),
      }),
    ).toBe(true);
    expect(
      (await touchEntityChangeSubscription(knex, 's', owner)).lastAcknowledged,
    ).toEqual(at('12'));
  });

  it('fences updates from a read of a deleted subscription', async () => {
    const knex = await databases.init(id);
    await applyDatabaseMigrations(knex);
    const old = await upsertEntityChangeSubscription(knex, {
      owner,
      subscriptionId: 's',
      from: { generation: '0' },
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
      from: { generation: '0' },
      entityRefs: ['component:default/a'],
    });
    expect(replacement.instanceId).not.toBe(old.instanceId);

    // The reader can neither skip nor claim a batch of the replacement
    const range = { from: { generation: '0' }, to: { generation: '5' } };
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
    expect(current.lastAcknowledged).toEqual({ generation: '0' });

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
        from: { generation: '0' },
      });
      instanceIds.set(subscriptionId, created.instanceId);
    }
    const timedOut = await sendEntityChangeSubscription(knex, {
      subscriptionId: 'timed-out',
      instanceId: instanceIds.get('timed-out')!,
      from: { generation: '0' },
      to: { generation: '2' },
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
      from: { generation: '0' },
      to: { generation: '2' },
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
      )?.lastAcknowledged,
    ).toEqual({ generation: '0' });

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
