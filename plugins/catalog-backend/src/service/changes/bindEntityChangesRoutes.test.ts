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

import { MiddlewareFactory } from '@backstage/backend-defaults/rootHttpRouter';
import { wrapServer } from '@backstage/backend-openapi-test-utils';
import { mockServices, TestDatabases } from '@backstage/backend-test-utils';
import { ConfigReader } from '@backstage/config';
import { createConditionTransformer } from '@backstage/plugin-permission-node';
import express from 'express';
import { Knex } from 'knex';
import { Server } from 'node:http';
import request from 'supertest';
import { applyDatabaseMigrations } from '../../database/migrations';
import { permissionRules } from '../../permissions/rules';
import { createRouter } from '../createRouter';
import { EntityChangeListener } from './EntityChangeListener';
import { EntityChangesService } from './EntityChangesService';

jest.setTimeout(60_000);
const databases = TestDatabases.create({ ids: ['SQLITE_3'] });

async function publish(knex: Knex, ref: string, generation: number) {
  // Final rows need a candidate until tombstones drop that foreign key
  await knex('refresh_state').insert({
    entity_id: `id-${ref}`,
    entity_ref: ref,
    unprocessed_entity: '{}',
    errors: '[]',
    next_update_at: knex.fn.now(),
    last_discovery_at: knex.fn.now(),
  });
  await knex('final_entities').insert({
    entity_id: `id-${ref}`,
    entity_ref: ref,
    hash: 'h',
    final_entity: '{}',
    generation,
  });
  // Keep the allocation counter in step, as publishing does
  await knex('catalog_generation_counter')
    .where('id', 1)
    .where('generation', '<', generation)
    .update({ generation });
}

describe('entity change routes', () => {
  let knex: Knex;
  let listener: EntityChangeListener;
  let app: express.Express | Server;
  let auditor: ReturnType<typeof mockServices.auditor.mock>;

  beforeEach(async () => {
    knex = await databases.init('SQLITE_3');
    await applyDatabaseMigrations(knex);
    const rules = Object.values(permissionRules);
    auditor = mockServices.auditor.mock();
    listener = new EntityChangeListener({
      knex,
      logger: mockServices.logger.mock(),
      lifecycle: mockServices.lifecycle.mock(),
      pollInterval: { milliseconds: 50 },
      blockDuration: { seconds: 5 },
    });
    const router = await createRouter({
      entitiesCatalog: {} as any,
      locationService: {} as any,
      orchestrator: {} as any,
      refreshService: {} as any,
      locationAnalyzer: {} as any,
      logger: mockServices.logger.mock(),
      config: new ConfigReader(undefined),
      auth: mockServices.auth(),
      httpAuth: mockServices.httpAuth(),
      permissionsService: mockServices.permissions(),
      auditor,
      entityChanges: new EntityChangesService({
        knex,
        permissions: mockServices.permissions(),
        transformConditions: createConditionTransformer(rules),
        listener,
      }),
    });
    router.use(
      MiddlewareFactory.create({
        logger: mockServices.logger.mock(),
        config: mockServices.rootConfig(),
      }).error(),
    );
    app = await wrapServer(express().use(router));
  });

  afterEach(() => {
    listener.stop();
  });

  it('reads changes with cursors and long polling', async () => {
    await publish(knex, 'component:default/a', 1);
    await publish(knex, 'user:default/u', 2);
    const read = (body: object) =>
      request(app).post('/entities/changes').send(body);

    // A from is required, and must be a keyword or a cursor
    await read({}).expect(400);
    await read({ from: 'nope' }).expect(400);
    await read({ from: 'start', entityRefs: ['no-kind'] }).expect(400);
    await read({ from: 'start', limit: 1001 }).expect(400);
    await read({
      from: 'start',
      entityRefs: Array.from({ length: 101 }, (_, i) => `user:default/u${i}`),
    }).expect(400);
    const cursorFor = (position: object) =>
      Buffer.from(JSON.stringify({ v: 1, ...position })).toString('base64url');
    await read({ from: cursorFor({ generation: 'x' }) }).expect(400);
    await read({ from: cursorFor({ generation: '1000' }) }).expect(400);

    const first = await read({
      from: 'start',
      entityRefs: ['Component:default/a', 'user:u'],
      limit: 1,
    }).expect(200);
    expect(first.body.items).toEqual([{ entityRef: 'component:default/a' }]);
    expect(first.header['cache-control']).toBe('no-store');

    // A cursor is only a position, and stays small. The other parameters
    // are passed with every request, and can change between them.
    const { cursor } = first.body.pageInfo;
    expect(cursor.length).toBeLessThan(100);
    const second = await read({
      from: cursor,
      entityRefs: ['component:default/a', 'user:default/u'],
    }).expect(200);
    expect(second.body.items).toEqual([{ entityRef: 'user:default/u' }]);
    const everything = await read({ from: cursor }).expect(200);
    expect(everything.body.items).toEqual([{ entityRef: 'user:default/u' }]);

    // Starting at the end returns no items, just a cursor
    const last = await read({
      from: 'end',
      entityRefs: ['component:default/b'],
    }).expect(200);
    expect(last.body.items).toEqual([]);

    // A blocking read answers 202, and ends the body with a cursor to read
    // again from once something new may have arrived
    const blocked = read({
      from: last.body.pageInfo.cursor,
      entityRefs: ['component:default/b'],
      block: true,
    }).then(res => res);
    await new Promise(resolve => setTimeout(resolve, 200));
    await publish(knex, 'component:default/b', 3);
    listener.notify();
    const response = await blocked;
    expect(response.status).toBe(202);
    const afterWait = await read({
      from: JSON.parse(response.text).pageInfo.cursor,
      entityRefs: ['component:default/b'],
    }).expect(200);
    expect(afterWait.body.items).toEqual([
      { entityRef: 'component:default/b' },
    ]);

    // A page can end within a generation, and the cursor picks up the rest
    await publish(knex, 'component:default/c', 4);
    await publish(knex, 'component:default/d', 4);
    const within = await read({ from: 'start', limit: 4 }).expect(200);
    expect(within.body.items).toEqual([
      { entityRef: 'component:default/a' },
      { entityRef: 'user:default/u' },
      { entityRef: 'component:default/b' },
      { entityRef: 'component:default/c' },
    ]);
    const rest = await read({ from: within.body.pageInfo.cursor }).expect(200);
    expect(rest.body.items).toEqual([{ entityRef: 'component:default/d' }]);
  });

  it('manages subscriptions', async () => {
    await publish(knex, 'component:default/a', 1);

    const created = await request(app)
      .post('/entities/changes/subscriptions')
      .send({
        subscriptionId: 's',
        from: 'start',
        entityRefs: ['Component:default/A'],
      })
      .expect(200);
    expect(created.body.subscription).toEqual({
      subscriptionId: 's',
      createdAt: expect.any(String),
      lastActiveAt: expect.any(String),
      entityRefs: ['component:default/a'],
    });

    await request(app)
      .post('/entities/changes/subscriptions')
      .send({ subscriptionId: 's', entityRefs: ['user:default/u'] })
      .expect(409);
    await request(app)
      .post('/entities/changes/subscriptions/missing/read')
      .send({})
      .expect(404);

    const batch = await request(app)
      .post('/entities/changes/subscriptions/s/read')
      .send({})
      .expect(200);
    expect(batch.body).toEqual({
      items: [{ entityRef: 'component:default/a' }],
      ackId: expect.any(String),
    });

    await request(app)
      .post('/entities/changes/subscriptions/s/ack/wrong')
      .expect(404);
    await request(app)
      .post(`/entities/changes/subscriptions/s/ack/${batch.body.ackId}`)
      .expect(204);

    const empty = await request(app)
      .post('/entities/changes/subscriptions/s/read')
      .send({})
      .expect(200);
    expect(empty.body).toEqual({ items: [] });

    // Empty IDs, unknown starts and positions beyond the latest change are
    // rejected
    await request(app)
      .post('/entities/changes/subscriptions')
      .send({ subscriptionId: '' })
      .expect(400);
    await request(app)
      .post('/entities/changes/subscriptions')
      .send({ subscriptionId: 'nope', from: 'nope' })
      .expect(400);
    const future = Buffer.from(
      JSON.stringify({ v: 1, generation: '1000' }),
    ).toString('base64url');
    await request(app)
      .post('/entities/changes/subscriptions')
      .send({ subscriptionId: 'future', from: future })
      .expect(400);

    // A subscription can start from a cursor of the plain feed
    const end = await request(app)
      .post('/entities/changes')
      .send({ from: 'end' })
      .expect(200);
    await publish(knex, 'user:default/later', 2);
    await request(app)
      .post('/entities/changes/subscriptions')
      .send({ subscriptionId: 'later', from: end.body.pageInfo.cursor })
      .expect(200);
    const later = await request(app)
      .post('/entities/changes/subscriptions/later/read')
      .send({ limit: 10 })
      .expect(200);
    expect(later.body.items).toEqual([{ entityRef: 'user:default/later' }]);

    // The audit event records the generated ID of an unnamed subscription
    auditor.createEvent.mockClear();
    const unnamed = await request(app)
      .post('/entities/changes/subscriptions')
      .send({})
      .expect(200);
    const unnamedEvent = await auditor.createEvent.mock.results[0].value;
    expect(unnamed.body.subscription.subscriptionId).toEqual(
      expect.any(String),
    );
    expect(unnamedEvent.success).toHaveBeenCalledWith({
      meta: { subscriptionId: unnamed.body.subscription.subscriptionId },
    });

    await request(app).delete('/entities/changes/subscriptions/s').expect(204);
    expect(auditor.createEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        eventId: 'entity-changes-subscription',
        severityLevel: 'medium',
        meta: { actionType: 'delete', subscriptionId: 's' },
      }),
    );
    await request(app).delete('/entities/changes/subscriptions/s').expect(404);
    await request(app)
      .post('/entities/changes/subscriptions/s/read')
      .send({})
      .expect(404);
  });
});
