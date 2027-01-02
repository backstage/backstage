/*
 * Copyright 2024 The Backstage Authors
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

import express from 'express';
import request from 'supertest';
import knex, { Knex } from 'knex';
import { UnprocessedEntitiesModule } from './UnprocessedEntitiesModule';
import {
  AuthorizeResult,
  type PermissionEvaluator,
} from '@backstage/plugin-permission-common';
import { mockCredentials, mockServices } from '@backstage/backend-test-utils';

describe('UnprocessedEntitiesModule', () => {
  let db: Knex;
  let app: express.Express;
  let mockPermissions: jest.Mocked<PermissionEvaluator>;

  beforeEach(async () => {
    db = knex({
      client: 'better-sqlite3',
      connection: { filename: ':memory:' },
      useNullAsDefault: true,
    });

    await db.schema.createTable('refresh_state', table => {
      table.string('entity_id').primary();
      table.string('entity_ref');
      table.text('unprocessed_entity');
      table.text('unprocessed_hash').nullable();
      table.text('processed_entity').nullable();
      table.text('result_hash').nullable();
      table.text('cache').nullable();
      table.text('errors').nullable();
      table.text('location_key').nullable();
      table.string('next_update_at');
      table.string('last_discovery_at');
    });

    await db.schema.createTable('final_entities', table => {
      table.string('entity_id').primary();
      table.string('entity_ref').unique();
      table.text('final_entity').nullable();
      table.string('deleted_at').nullable();
      table.string('winner_candidate_id').nullable();
    });

    const now = new Date().toISOString();

    await db('refresh_state').insert({
      entity_id: 'pending-entity',
      entity_ref: 'component:default/pending',
      unprocessed_entity: JSON.stringify({
        apiVersion: 'backstage.io/v1alpha1',
        kind: 'Component',
        metadata: { name: 'pending' },
        spec: { owner: 'group:default/team-a', type: 'service' },
      }),
      next_update_at: now,
      last_discovery_at: now,
    });

    await db('refresh_state').insert({
      entity_id: 'failed-entity',
      entity_ref: 'component:default/failed',
      unprocessed_entity: JSON.stringify({
        apiVersion: 'backstage.io/v1alpha1',
        kind: 'Component',
        metadata: { name: 'failed' },
        spec: { owner: 'group:default/team-a', type: 'service' },
      }),
      errors: JSON.stringify([{ message: 'something broke' }]),
      next_update_at: now,
      last_discovery_at: now,
    });

    // Re-created after a deletion: its final row is the old tombstone, with
    // a different ID. It is pending, not failed.
    await db('refresh_state').insert({
      entity_id: 'recreated-entity',
      entity_ref: 'component:default/recreated',
      unprocessed_entity: JSON.stringify({
        apiVersion: 'backstage.io/v1alpha1',
        kind: 'Component',
        metadata: { name: 'recreated' },
        spec: { owner: 'group:default/team-a', type: 'service' },
      }),
      next_update_at: now,
      last_discovery_at: now,
    });

    // Re-created over an empty row from before tombstones, which has no
    // deletion time. It is pending too.
    await db('refresh_state').insert({
      entity_id: 'recreated-legacy-entity',
      entity_ref: 'component:default/recreated-legacy',
      unprocessed_entity: JSON.stringify({
        apiVersion: 'backstage.io/v1alpha1',
        kind: 'Component',
        metadata: { name: 'recreated-legacy' },
        spec: { owner: 'group:default/team-a', type: 'service' },
      }),
      next_update_at: now,
      last_discovery_at: now,
    });

    // Re-created while its deleted predecessor's body is still published. It
    // is pending until its own body replaces that one.
    await db('refresh_state').insert({
      entity_id: 'recreated-stale-entity',
      entity_ref: 'component:default/recreated-stale',
      unprocessed_entity: JSON.stringify({
        apiVersion: 'backstage.io/v1alpha1',
        kind: 'Component',
        metadata: { name: 'recreated-stale' },
        spec: { owner: 'group:default/team-a', type: 'service' },
      }),
      next_update_at: now,
      last_discovery_at: now,
    });

    // Re-created and already published into the old slot. It is neither
    // pending nor failed.
    await db('refresh_state').insert({
      entity_id: 'revived-entity',
      entity_ref: 'component:default/revived',
      unprocessed_entity: JSON.stringify({
        apiVersion: 'backstage.io/v1alpha1',
        kind: 'Component',
        metadata: { name: 'revived' },
        spec: { owner: 'group:default/team-a', type: 'service' },
      }),
      next_update_at: now,
      last_discovery_at: now,
    });

    await db('final_entities').insert([
      {
        entity_id: 'stale-slot',
        entity_ref: 'component:default/recreated-stale',
        final_entity: '{}',
      },
      {
        entity_id: 'revived-slot',
        entity_ref: 'component:default/revived',
        final_entity: '{}',
        winner_candidate_id: 'revived-entity',
      },
      {
        entity_id: 'legacy-slot',
        entity_ref: 'component:default/recreated-legacy',
        final_entity: null,
      },
      {
        entity_id: 'failed-entity',
        entity_ref: 'component:default/failed',
        final_entity: null,
      },
      {
        entity_id: 'old-slot',
        entity_ref: 'component:default/recreated',
        final_entity: null,
        deleted_at: now,
      },
      // A tombstone with no candidate is neither pending nor failed.
      {
        entity_id: 'deleted-slot',
        entity_ref: 'component:default/deleted',
        final_entity: null,
        deleted_at: now,
      },
    ]);

    mockPermissions = {
      authorize: jest.fn(),
      authorizeConditional: jest.fn(),
    };

    app = express();
    const router = express.Router();
    app.use(router);

    const module = UnprocessedEntitiesModule.create({
      database: db,
      router: { use: handler => router.use(handler) },
      permissions: mockPermissions,
      httpAuth: mockServices.httpAuth(),
    });
    module.registerRoutes();

    app.use(
      (
        err: Error & { statusCode?: number },
        _req: express.Request,
        res: express.Response,
        _next: express.NextFunction,
      ) => {
        const status =
          err.statusCode ?? (err.name === 'NotAllowedError' ? 403 : 500);
        res
          .status(status)
          .json({ error: { name: err.name, message: err.message } });
      },
    );
  });

  afterEach(async () => {
    await db.destroy();
  });

  async function migrateCandidates() {
    await db.schema.alterTable('refresh_state', table => {
      table.renameColumn('unprocessed_hash', 'unprocessed_entity_hash');
      table.string('source_key').defaultTo('internal');
    });
  }

  it.each(['pending', 'failed'])(
    'keeps the %s response stable across migration',
    async reason => {
      mockPermissions.authorize.mockResolvedValue([
        { result: AuthorizeResult.ALLOW },
      ]);
      await db.schema.alterTable('refresh_state', table => {
        table.integer('processing_revision').defaultTo(1);
      });
      await db('refresh_state').update({ unprocessed_hash: 'hash' });
      const get = () =>
        request(app)
          .get(`/entities/unprocessed/${reason}`)
          .auth(mockCredentials.user.token(), { type: 'bearer' })
          .expect(200);

      const before = await get();
      await migrateCandidates();
      const after = await get();
      expect(after.body).toEqual(before.body);
      expect(after.body.entities).toContainEqual({
        entity_id: `${reason}-entity`,
        entity_ref: `component:default/${reason}`,
        unprocessed_entity: expect.objectContaining({
          metadata: { name: reason },
        }),
        unprocessed_hash: 'hash',
        processed_entity: null,
        result_hash: null,
        cache: null,
        errors: reason === 'failed' ? [{ message: 'something broke' }] : null,
        location_key: null,
        next_update_at: expect.any(String),
        last_discovery_at: expect.any(String),
      });
    },
  );

  it('reuses positive schema detection across reads and deletes', async () => {
    mockPermissions.authorize.mockResolvedValue([
      { result: AuthorizeResult.ALLOW },
    ]);
    await migrateCandidates();
    const probes: string[] = [];
    db.on('query', ({ sql }) => {
      if (/pragma table_info/i.test(sql)) {
        probes.push(sql);
      }
    });

    await request(app)
      .get('/entities/unprocessed/pending')
      .auth(mockCredentials.user.token(), { type: 'bearer' })
      .expect(200);
    expect(probes).toContainEqual(expect.stringContaining('refresh_state'));
    probes.length = 0;

    await request(app)
      .get('/entities/unprocessed/failed')
      .auth(mockCredentials.user.token(), { type: 'bearer' })
      .expect(200);
    await request(app)
      .delete('/entities/unprocessed/delete/failed-entity')
      .auth(mockCredentials.user.token(), { type: 'bearer' })
      .expect(403);
    expect(probes).toEqual([]);
  });

  it('does not report a sibling of a published candidate as pending', async () => {
    mockPermissions.authorize.mockResolvedValue([
      { result: AuthorizeResult.ALLOW },
    ]);
    await migrateCandidates();
    await db('refresh_state').insert({
      entity_id: 'revived-slot',
      entity_ref: 'component:default/revived',
      unprocessed_entity: '{}',
    });
    const response = await request(app)
      .get('/entities/unprocessed/pending')
      .auth(mockCredentials.user.token(), { type: 'bearer' })
      .expect(200);
    const ids = response.body.entities.map(
      (e: { entity_id: string }) => e.entity_id,
    );
    expect(ids).not.toContain('revived-slot');
    expect(ids).toContain('recreated-stale-entity');
  });

  describe('GET /entities/unprocessed/pending', () => {
    it('returns pending entities when authorized', async () => {
      mockPermissions.authorize.mockResolvedValue([
        { result: AuthorizeResult.ALLOW },
      ]);

      const response = await request(app)
        .get('/entities/unprocessed/pending')
        .auth(mockCredentials.user.token(), { type: 'bearer' });

      expect(response.status).toBe(200);
      expect(response.body.type).toBe('pending');
      expect(
        response.body.entities
          .map((e: { entity_ref: string }) => e.entity_ref)
          .sort(),
      ).toEqual([
        'component:default/pending',
        'component:default/recreated',
        'component:default/recreated-legacy',
        'component:default/recreated-stale',
      ]);
      expect(
        response.body.entities
          .map((e: { entity_id: string }) => e.entity_id)
          .sort(),
      ).toEqual([
        'pending-entity',
        'recreated-entity',
        'recreated-legacy-entity',
        'recreated-stale-entity',
      ]);
      // Columns from the joined final entity must not leak into the result.
      for (const entity of response.body.entities) {
        expect(entity).not.toHaveProperty('final_entity');
      }
      expect(mockPermissions.authorize).toHaveBeenCalledTimes(1);
    });

    it('returns 403 when not authorized', async () => {
      mockPermissions.authorize.mockResolvedValue([
        { result: AuthorizeResult.DENY },
      ]);

      const response = await request(app)
        .get('/entities/unprocessed/pending')
        .auth(mockCredentials.user.token(), { type: 'bearer' });

      expect(response.status).toBe(403);
      expect(mockPermissions.authorize).toHaveBeenCalledTimes(1);
    });
  });

  describe('GET /entities/unprocessed/failed', () => {
    it('returns failed entities when authorized', async () => {
      mockPermissions.authorize.mockResolvedValue([
        { result: AuthorizeResult.ALLOW },
      ]);

      const response = await request(app)
        .get('/entities/unprocessed/failed')
        .auth(mockCredentials.user.token(), { type: 'bearer' });

      expect(response.status).toBe(200);
      expect(response.body.type).toBe('failed');
      expect(response.body.entities).toHaveLength(1);
      expect(response.body.entities[0]).toEqual(
        expect.objectContaining({
          entity_id: 'failed-entity',
          entity_ref: 'component:default/failed',
        }),
      );
      expect(response.body.entities[0]).not.toHaveProperty('final_entity');
      expect(mockPermissions.authorize).toHaveBeenCalledTimes(1);
    });

    it('returns 403 when not authorized', async () => {
      mockPermissions.authorize.mockResolvedValue([
        { result: AuthorizeResult.DENY },
      ]);

      const response = await request(app)
        .get('/entities/unprocessed/failed')
        .auth(mockCredentials.user.token(), { type: 'bearer' });

      expect(response.status).toBe(403);
      expect(mockPermissions.authorize).toHaveBeenCalledTimes(1);
    });
  });

  it('works before the catalog has added the tombstone columns', async () => {
    mockPermissions.authorize.mockResolvedValue([
      { result: AuthorizeResult.ALLOW },
    ]);
    await db.schema.alterTable('final_entities', table => {
      table.dropColumn('deleted_at');
      table.dropColumn('winner_candidate_id');
    });
    await db('final_entities')
      .whereIn('entity_id', ['old-slot', 'deleted-slot', 'revived-slot'])
      .delete();

    const pending = await request(app)
      .get('/entities/unprocessed/pending')
      .auth(mockCredentials.user.token(), { type: 'bearer' });
    expect(pending.status).toBe(200);
    expect(
      pending.body.entities
        .map((e: { entity_ref: string }) => e.entity_ref)
        .sort(),
    ).toEqual([
      'component:default/pending',
      'component:default/recreated',
      'component:default/recreated-legacy',
      'component:default/recreated-stale',
      'component:default/revived',
    ]);

    const failed = await request(app)
      .get('/entities/unprocessed/failed')
      .auth(mockCredentials.user.token(), { type: 'bearer' });
    expect(failed.status).toBe(200);
    expect(
      failed.body.entities.map((e: { entity_id: string }) => e.entity_id),
    ).toEqual(['failed-entity']);
  });

  describe('DELETE /entities/unprocessed/delete/:entity_id', () => {
    it('rejects direct deletion after migration even when authorized', async () => {
      mockPermissions.authorize.mockResolvedValue([
        { result: AuthorizeResult.ALLOW },
      ]);
      await migrateCandidates();
      const response = await request(app)
        .delete('/entities/unprocessed/delete/failed-entity')
        .auth(mockCredentials.user.token(), { type: 'bearer' })
        .expect(403);
      expect(response.body.error.message).toMatch(/direct deletion/i);
      expect(
        await db('refresh_state').where({ entity_id: 'failed-entity' }).first(),
      ).toBeDefined();
    });

    it('deletes entity when authorized', async () => {
      mockPermissions.authorize.mockResolvedValue([
        { result: AuthorizeResult.ALLOW },
      ]);

      const response = await request(app)
        .delete('/entities/unprocessed/delete/failed-entity')
        .auth(mockCredentials.user.token(), { type: 'bearer' });

      expect(response.status).toBe(204);
      expect(mockPermissions.authorize).toHaveBeenCalledTimes(1);

      const remaining = await db('refresh_state')
        .where({ entity_id: 'failed-entity' })
        .select();
      expect(remaining).toHaveLength(0);
    });

    it('returns 403 when not authorized', async () => {
      mockPermissions.authorize.mockResolvedValue([
        { result: AuthorizeResult.DENY },
      ]);

      const response = await request(app)
        .delete('/entities/unprocessed/delete/failed-entity')
        .auth(mockCredentials.user.token(), { type: 'bearer' });

      expect(response.status).toBe(403);
      expect(mockPermissions.authorize).toHaveBeenCalledTimes(1);
    });
  });
});
