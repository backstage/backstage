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

import { PermissionsService } from '@backstage/backend-plugin-api';
import {
  mockCredentials,
  mockServices,
  TestDatabases,
} from '@backstage/backend-test-utils';
import { NotAllowedError, NotFoundError } from '@backstage/errors';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import { createConditionTransformer } from '@backstage/plugin-permission-node';
import { HumanDuration } from '@backstage/types';
import { Knex } from 'knex';
import { applyDatabaseMigrations } from '../../database/migrations';
import { EntityChangePosition } from '../../database/operations/changes/readEntityChanges';
import { permissionRules } from '../../permissions/rules';
import { EntityChangeListener } from './EntityChangeListener';
import { EntityChangesService } from './EntityChangesService';

jest.setTimeout(60_000);
const databases = TestDatabases.create();

const credentials = mockCredentials.user();
const rules = Object.values(permissionRules);

const allow = [{ result: AuthorizeResult.ALLOW }];
const deny = [{ result: AuthorizeResult.DENY }];
const onlyComponents = [
  {
    result: AuthorizeResult.CONDITIONAL,
    pluginId: 'catalog',
    resourceType: 'catalog-entity',
    conditions: {
      rule: 'IS_ENTITY_KIND',
      resourceType: 'catalog-entity',
      params: { kinds: ['component'] },
    },
  },
];

async function publish(
  knex: Knex,
  ref: string,
  generation: number,
  options?: { deleted?: boolean },
) {
  const kind = ref.split(':')[0];
  const id = `id-${ref}`;
  const body = JSON.stringify({
    apiVersion: 'backstage.io/v1alpha1',
    kind,
    metadata: { name: ref.split('/')[1] },
  });
  // Like the stitcher, publish the row and its search rows together, so that
  // a concurrent reader never sees one without the other
  await knex.transaction(async tx => {
    // Final rows need a candidate until tombstones drop that foreign key
    await tx('refresh_state').insert({
      entity_id: id,
      entity_ref: ref,
      unprocessed_entity: '{}',
      errors: '[]',
      next_update_at: tx.fn.now(),
      last_discovery_at: tx.fn.now(),
    });
    await tx('final_entities').insert({
      entity_id: id,
      entity_ref: ref,
      hash: 'h',
      final_entity: options?.deleted ? null : body,
      generation,
    });
    if (!options?.deleted) {
      await tx('search').insert({
        entity_id: id,
        key: 'kind',
        value: kind,
        original_value: kind,
      });
    }
  });
  // PostgreSQL's commit-time trigger allocates its own generation for the
  // inserted body, so set the wanted one afterwards
  await knex('final_entities').where('entity_id', id).update({ generation });
}

function setup(
  knex: Knex,
  blockDuration: HumanDuration = { seconds: 5 },
  windowSize?: number,
  ackTimeout?: HumanDuration,
) {
  const authorizeConditional = jest.fn().mockResolvedValue(allow);
  const permissions = {
    ...mockServices.permissions(),
    authorizeConditional,
  } as unknown as PermissionsService;
  const listener = new EntityChangeListener({
    knex,
    logger: mockServices.logger.mock(),
    lifecycle: mockServices.lifecycle.mock(),
    pollInterval: { milliseconds: 50 },
    blockDuration,
  });
  const service = new EntityChangesService({
    knex,
    permissions,
    transformConditions: createConditionTransformer(rules),
    listener,
    windowSize,
    ackTimeout,
  });
  return { service, listener, authorizeConditional };
}

describe.each(databases.eachSupportedId())('EntityChangesService, %p', id => {
  let knex: Knex;
  let listener: EntityChangeListener | undefined;

  beforeEach(async () => {
    knex = await databases.init(id);
    await applyDatabaseMigrations(knex);
  });

  afterEach(() => {
    listener?.stop();
  });

  it('applies permissions to live rows and tombstones', async () => {
    const setupResult = setup(knex);
    listener = setupResult.listener;
    const { service, authorizeConditional } = setupResult;
    await publish(knex, 'component:default/a', 1);
    await publish(knex, 'user:default/u', 2);
    await publish(knex, 'component:default/gone', 3, { deleted: true });
    await publish(knex, 'user:default/gone', 4, { deleted: true });

    const read = () =>
      service.readChanges({
        from: 'start',
        limit: 100,
        block: false,
        credentials,
        signal: new AbortController().signal,
      });

    await expect(read()).resolves.toEqual({
      type: 'data',
      entityRefs: [
        'component:default/a',
        'user:default/u',
        'component:default/gone',
        'user:default/gone',
      ],
      next: { generation: '4' },
      filtered: false,
    });

    // Tombstones can't be evaluated against conditions, so conditional
    // readers only see live rows, but still advance past everything
    authorizeConditional.mockResolvedValue(onlyComponents);
    await expect(read()).resolves.toEqual({
      type: 'data',
      entityRefs: ['component:default/a'],
      next: { generation: '4' },
      filtered: true,
    });

    authorizeConditional.mockResolvedValue(deny);
    await expect(read()).rejects.toThrow(NotAllowedError);
    await expect(service.upsertSubscription({ credentials })).rejects.toThrow(
      NotAllowedError,
    );
  });

  it('starts from the end and waits for new changes', async () => {
    const setupResult = setup(knex);
    listener = setupResult.listener;
    const { service } = setupResult;
    await publish(knex, 'component:default/a', 1);

    const result = await service.readChanges({
      from: 'end',
      entityRefs: ['component:default/b'],
      limit: 100,
      block: true,
      credentials,
      signal: new AbortController().signal,
    });
    expect(result).toEqual(
      expect.objectContaining({ type: 'block', next: { generation: '1' } }),
    );
    if (result.type !== 'block') {
      throw new Error('expected a wait');
    }

    const wait = result.wait();
    await publish(knex, 'user:default/not-asked-for', 2);
    await publish(knex, 'component:default/b', 3);
    listener.notify();
    await expect(wait).resolves.toBe('ready');

    await expect(
      service.readChanges({
        from: result.next,
        entityRefs: ['component:default/b'],
        limit: 100,
        block: true,
        credentials,
        signal: new AbortController().signal,
      }),
    ).resolves.toEqual({
      type: 'data',
      entityRefs: ['component:default/b'],
      next: { generation: '3' },
      filtered: false,
    });
  });

  it('does not wake a filtered reader for changes it cannot see', async () => {
    const setupResult = setup(knex, { milliseconds: 500 });
    listener = setupResult.listener;
    const { service, authorizeConditional } = setupResult;
    authorizeConditional.mockResolvedValue(onlyComponents);

    const result = await service.readChanges({
      from: 'end',
      limit: 100,
      block: true,
      credentials,
      signal: new AbortController().signal,
    });
    if (result.type !== 'block') {
      throw new Error('expected a wait');
    }
    const wait = result.wait();
    await publish(knex, 'user:default/hidden', 1);
    listener.notify();
    await expect(wait).resolves.toBe('timeout');

    // An aborted request stops waiting right away
    const controller = new AbortController();
    const aborted = await service.readChanges({
      from: { generation: '1' },
      limit: 100,
      block: true,
      credentials,
      signal: controller.signal,
    });
    if (aborted.type !== 'block') {
      throw new Error('expected a wait');
    }
    const abortedWait = aborted.wait();
    controller.abort();
    await expect(abortedWait).resolves.toBe('aborted');
  });

  it('wakes a filtered reader when hidden changes fill a whole window', async () => {
    const setupResult = setup(knex, { seconds: 5 }, 2);
    listener = setupResult.listener;
    const { service, authorizeConditional } = setupResult;
    authorizeConditional.mockResolvedValue(onlyComponents);
    const read = (from: EntityChangePosition | 'end') =>
      service.readChanges({
        from,
        limit: 1,
        block: true,
        credentials,
        signal: new AbortController().signal,
      });

    const result = await read('end');
    if (result.type !== 'block') {
      throw new Error('expected a wait');
    }
    const wait = result.wait();
    await publish(knex, 'user:default/hidden-1', 1);
    await publish(knex, 'user:default/hidden-2', 2);
    await publish(knex, 'user:default/hidden-3', 3);
    await publish(knex, 'component:default/visible', 4);
    listener.notify();
    await expect(wait).resolves.toBe('ready');

    // Reading again moves past the hidden window right away, without waiting
    // The position doesn't disclose the hidden refs
    const hidden = { generation: '2' };
    await expect(read({ generation: '0' })).resolves.toEqual({
      type: 'data',
      entityRefs: [],
      next: hidden,
      filtered: true,
    });
    await expect(read(hidden)).resolves.toEqual({
      type: 'data',
      entityRefs: ['component:default/visible'],
      next: { generation: '4' },
      filtered: true,
    });
  });

  it('wakes a blocked subscription reader when another reader releases a batch', async () => {
    const setupResult = setup(knex, { seconds: 3 });
    listener = setupResult.listener;
    const { service } = setupResult;
    await publish(knex, 'component:default/a', 1);
    await service.upsertSubscription({
      subscriptionId: 'shared',
      from: 'start',
      credentials,
    });
    const read = (block: boolean) =>
      service.readSubscription({
        subscriptionId: 'shared',
        limit: 100,
        block,
        credentials,
        signal: new AbortController().signal,
      });

    // One replica holds the batch, so another has to wait
    const held = await read(false);
    if (held.type !== 'data' || !held.ackId) {
      throw new Error('expected a batch');
    }
    const blocked = await read(true);
    if (blocked.type !== 'block') {
      throw new Error('expected a wait');
    }
    const wait = blocked.wait();
    await new Promise(resolve => setTimeout(resolve, 200));

    // Nothing new is published; releasing the batch is enough to wake it
    const started = Date.now();
    await service.nackSubscription({
      subscriptionId: 'shared',
      ackId: held.ackId,
      credentials,
    });
    await expect(wait).resolves.toBe('ready');
    expect(Date.now() - started).toBeLessThan(2000);
    await expect(read(false)).resolves.toEqual(
      expect.objectContaining({ entityRefs: ['component:default/a'] }),
    );
  });

  it('wakes a blocked subscription reader when a held batch times out', async () => {
    const setupResult = setup(knex, { seconds: 5 }, undefined, {
      milliseconds: 500,
    });
    listener = setupResult.listener;
    const { service } = setupResult;
    await publish(knex, 'component:default/a', 1);
    await service.upsertSubscription({
      subscriptionId: 'shared',
      from: 'start',
      credentials,
    });
    const read = (block: boolean) =>
      service.readSubscription({
        subscriptionId: 'shared',
        limit: 100,
        block,
        credentials,
        signal: new AbortController().signal,
      });

    // A replica takes the batch and never acknowledges it
    const held = await read(false);
    if (held.type !== 'data' || !held.ackId) {
      throw new Error('expected a batch');
    }
    const blocked = await read(true);
    if (blocked.type !== 'block') {
      throw new Error('expected a wait');
    }

    // The waiting reader wakes once the batch times out, well before its
    // own block duration ends
    const started = Date.now();
    await expect(blocked.wait()).resolves.toBe('ready');
    expect(Date.now() - started).toBeLessThan(3000);
    await expect(read(false)).resolves.toEqual(
      expect.objectContaining({ entityRefs: ['component:default/a'] }),
    );
  });

  it('keeps subscriptions with the same ID apart for different callers', async () => {
    const setupResult = setup(knex);
    listener = setupResult.listener;
    const { service, authorizeConditional } = setupResult;
    await publish(knex, 'user:default/u1', 1);
    await publish(knex, 'component:default/a', 2);
    const indexer = mockCredentials.service('plugin:indexer');
    const read = (caller: typeof credentials | typeof indexer) =>
      service.readSubscription({
        subscriptionId: 'mirror',
        limit: 1,
        block: false,
        credentials: caller,
        signal: new AbortController().signal,
      });

    await service.upsertSubscription({
      subscriptionId: 'mirror',
      from: 'start',
      credentials: indexer,
    });

    // Another caller doesn't see the service's subscription
    await expect(read(credentials)).rejects.toThrow(NotFoundError);

    // With its own subscription of the same ID and narrower permissions, it
    // skips the users it can't see, without moving the service's position
    await service.upsertSubscription({
      subscriptionId: 'mirror',
      from: 'start',
      credentials,
    });
    authorizeConditional.mockResolvedValue(onlyComponents);
    await expect(read(credentials)).resolves.toEqual(
      expect.objectContaining({ entityRefs: ['component:default/a'] }),
    );
    authorizeConditional.mockResolvedValue(allow);
    await expect(read(indexer)).resolves.toEqual(
      expect.objectContaining({ entityRefs: ['user:default/u1'] }),
    );
  });

  it('delivers subscription batches, and skips windows the reader cannot see', async () => {
    const setupResult = setup(knex);
    listener = setupResult.listener;
    const { service, authorizeConditional } = setupResult;
    await publish(knex, 'user:default/u1', 1);
    await publish(knex, 'user:default/u2', 2);
    await publish(knex, 'component:default/a', 3);

    const subscription = await service.upsertSubscription({
      subscriptionId: 'mirror',
      from: 'start',
      credentials,
    });
    expect(subscription.lastAcknowledged).toEqual({ generation: '0' });

    const read = (block = false) =>
      service.readSubscription({
        subscriptionId: 'mirror',
        limit: 1,
        block,
        credentials,
        signal: new AbortController().signal,
      });

    // The user rows are invisible to this reader and get skipped without
    // needing an acknowledgement
    authorizeConditional.mockResolvedValue(onlyComponents);
    const batch = await read();
    expect(batch).toEqual({
      type: 'data',
      entityRefs: ['component:default/a'],
      ackId: expect.any(String),
      filtered: true,
    });

    // Unacknowledged, so nothing more can be read
    await expect(read()).resolves.toEqual({
      type: 'data',
      entityRefs: [],
      filtered: true,
    });

    if (batch.type !== 'data' || !batch.ackId) {
      throw new Error('expected a batch');
    }
    await service.ackSubscription({
      subscriptionId: 'mirror',
      ackId: batch.ackId,
      credentials,
    });
    await expect(
      service.ackSubscription({
        subscriptionId: 'mirror',
        ackId: batch.ackId,
        credentials,
      }),
    ).rejects.toThrow('no batch with that ack ID');

    const blocked = await read(true);
    if (blocked.type !== 'block') {
      throw new Error('expected a wait');
    }
    const wait = blocked.wait();
    await publish(knex, 'component:default/b', 4);
    listener.notify();
    await expect(wait).resolves.toBe('ready');

    const next = await read();
    expect(next).toEqual(
      expect.objectContaining({ entityRefs: ['component:default/b'] }),
    );
    if (next.type !== 'data' || !next.ackId) {
      throw new Error('expected a batch');
    }
    await service.nackSubscription({
      subscriptionId: 'mirror',
      ackId: next.ackId,
      credentials,
    });

    // A caller that has already gone away doesn't take the batch
    const gone = new AbortController();
    gone.abort();
    await expect(
      service.readSubscription({
        subscriptionId: 'mirror',
        limit: 1,
        block: false,
        credentials,
        signal: gone.signal,
      }),
    ).resolves.toEqual({ type: 'data', entityRefs: [], filtered: true });
    await expect(read()).resolves.toEqual(
      expect.objectContaining({ entityRefs: ['component:default/b'] }),
    );

    // Callers without an identity would all share one owner
    const none = mockCredentials.none();
    await expect(
      service.upsertSubscription({ subscriptionId: 'anon', credentials: none }),
    ).rejects.toThrow('authenticated');
    await expect(
      service.readSubscription({
        subscriptionId: 'mirror',
        limit: 1,
        block: false,
        credentials: none,
        signal: new AbortController().signal,
      }),
    ).rejects.toThrow('authenticated');
  });
});
