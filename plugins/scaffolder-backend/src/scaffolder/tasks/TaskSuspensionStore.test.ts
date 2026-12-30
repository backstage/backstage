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

import { resolvePackagePath } from '@backstage/backend-plugin-api';
import { TestDatabases } from '@backstage/backend-test-utils';
import { ConflictError, InputError, NotFoundError } from '@backstage/errors';
import { DatabaseTaskStore } from './DatabaseTaskStore';

const databases = TestDatabases.create({ ids: ['SQLITE_3', 'POSTGRES_18'] });

describe.each(databases.eachSupportedId())(
  'Task suspensions on %s',
  databaseId => {
    async function setup(recoverTasksEnabled = true) {
      const db = await databases.init(databaseId);
      const store = await DatabaseTaskStore.create({
        database: db,
        recoverTasksEnabled,
      });
      const { taskId } = await store.createTask({
        spec: {
          apiVersion: 'scaffolder.backstage.io/v1beta3',
          parameters: {},
          steps: [],
          output: {},
        },
        secrets: { token: 'test' },
      });
      const task = await store.claimTask();
      expect(task?.attempt).toBe(1);
      const wait = {
        taskId,
        attempt: 1,
        key: 'approval',
        stepId: 'review',
        resumeOn: [
          {
            id: 'decision',
            type: 'manual' as const,
            principals: ['group:default/team'],
          },
        ],
        expiresAt: Date.now() + 60000,
      };
      const response = {
        taskId,
        attempt: 1,
        key: wait.key,
        triggerId: 'decision',
        payload: { approved: true },
        resumedBy: 'user:default/reviewer',
      };
      return { db, store, taskId, wait, response };
    }

    it('refuses to park when the initial claim has cleared secrets', async () => {
      const { db, store, taskId, wait } = await setup(false);
      await expect(store.suspensions.park(wait)).rejects.toThrow(InputError);
      expect((await store.getTask(taskId)).status).toBe('processing');
      expect(await store.suspensions.get(wait)).toBeUndefined();
      expect(
        (await db('tasks').where({ id: taskId }).first()).secrets,
      ).toBeNull();
      await db.destroy();
    });

    it('blocks rollback while a task is waiting and preserves existing tasks on upgrade', async () => {
      const { db, store, taskId, wait } = await setup();
      const directory = resolvePackagePath(import.meta.url, 'migrations');
      await store.suspensions.park(wait);
      await expect(db.migrate.down({ directory })).rejects.toThrow(
        'Resume or cancel waiting tasks',
      );
      await store.cancelTask({ taskId, body: { message: 'Cancelled' } });
      await db.migrate.down({ directory });
      expect(await db.schema.hasTable('task_suspensions')).toBe(false);
      expect(await db.schema.hasColumn('tasks', 'attempt')).toBe(false);
      await db.migrate.latest({ directory });
      expect(await db('tasks').where({ id: taskId }).first()).toMatchObject({
        status: 'cancelled',
        attempt: 1,
      });
      await db.destroy();
    });

    it('accepts one response, requeues once and clears the payload on completion', async () => {
      const { db, store, taskId, wait, response } = await setup();
      await store.suspensions.park(wait);
      expect(await store.claimTask()).toBeUndefined();
      await expect(store.retryTask({ taskId })).rejects.toThrow(ConflictError);
      await expect(
        store.suspensions.resume({ ...response, triggerId: 'unknown' }),
      ).rejects.toThrow(NotFoundError);
      const results = await Promise.allSettled([
        store.suspensions.resume(response),
        store.suspensions.resume(response),
      ]);
      expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
      expect(results).toContainEqual({
        status: 'rejected',
        reason: expect.any(ConflictError),
      });
      expect(await store.suspensions.get(wait)).toMatchObject({
        outcome: 'resumed',
        payload: response.payload,
        resumedBy: response.resumedBy,
      });
      expect(await store.getLiveSuspension({ taskId })).toBeUndefined();
      expect(
        await store.getSuspension({ taskId, attempt: 1, key: 'approval' }),
      ).toMatchObject({ outcome: 'resumed' });
      expect(
        await store.getSuspension({
          taskId,
          attempt: 1,
          key: 'never-existed',
        }),
      ).toBeUndefined();
      expect(await store.claimTask()).toMatchObject({
        id: taskId,
        attempt: 1,
        secrets: { token: 'test' },
      });
      await store.completeTask({ taskId, status: 'completed', eventBody: {} });
      expect((await store.suspensions.get(wait))?.payload).toBeUndefined();
      await db.destroy();
    });

    it('rejects late responses even before the sweep and allows a new wait', async () => {
      const { db, store, taskId, wait, response } = await setup();
      await store.suspensions.park({ ...wait, expiresAt: Date.now() - 1 });
      await expect(store.suspensions.resume(response)).rejects.toThrow(
        ConflictError,
      );
      expect((await store.getTask(taskId)).status).toBe('waiting');
      await store.suspensions.expire();
      expect((await store.suspensions.get(wait))?.outcome).toBe('timed_out');
      await store.claimTask();
      await store.suspensions.park({
        ...wait,
        key: 'second',
        replaces: wait.key,
      });
      await store.suspensions.resume({ ...response, key: 'second' });
      expect((await store.getTask(taskId)).status).toBe('open');
      await db.destroy();
    });

    it('logs the parked step before the stream ends on cancellation', async () => {
      const { db, store, taskId, wait } = await setup();
      await store.suspensions.park(wait);
      await store.cancelTask({ taskId, body: { message: 'Cancelled' } });

      const { events } = await store.listEvents({ taskId });
      expect(events).toMatchObject([
        {
          type: 'log',
          body: {
            stepId: wait.stepId,
            status: 'cancelled',
            message: `Step ${wait.stepId} has been cancelled.`,
          },
        },
        { type: 'cancelled' },
        { type: 'completion' },
      ]);
      await db.destroy();
    });

    it('keeps cancelled attempts separate when retry reuses a key', async () => {
      const { db, store, taskId, wait, response } = await setup();
      await store.suspensions.park(wait);
      await store.cancelTask({ taskId, body: { message: 'Cancelled' } });
      expect((await store.getTask(taskId)).status).toBe('cancelled');
      await store.retryTask({ taskId });
      expect((await store.claimTask())?.attempt).toBe(2);
      await store.suspensions.park({ ...wait, attempt: 2 });
      await expect(store.suspensions.resume(response)).rejects.toThrow(
        ConflictError,
      );
      expect((await store.suspensions.get(wait))?.outcome).toBe('cancelled');
      expect((await store.getTask(taskId)).status).toBe('waiting');
      await store.suspensions.resume({ ...response, attempt: 2 });
      expect((await store.getTask(taskId)).status).toBe('open');
      await db.destroy();
    });

    it('returns only the current attempt live suspension when a retry parks a different key', async () => {
      const { db, store, taskId, wait, response } = await setup();
      await store.suspensions.park(wait);
      await store.cancelTask({ taskId, body: { message: 'Cancelled' } });
      await store.retryTask({ taskId });
      expect((await store.claimTask())?.attempt).toBe(2);
      await store.suspensions.park({
        ...wait,
        attempt: 2,
        key: 'second-approval',
        reason: 'approval-required',
        policyContext: { policy: 'two-person-rule' },
      });

      expect(await store.getLiveSuspension({ taskId })).toMatchObject({
        attempt: 2,
        key: 'second-approval',
        outcome: null,
        reason: 'approval-required',
        policyContext: { policy: 'two-person-rule' },
      });
      expect(
        await store.getSuspension({ taskId, attempt: 1, key: 'approval' }),
      ).toMatchObject({ attempt: 1, outcome: 'cancelled' });
      expect(
        await store.getSuspension({ taskId, attempt: 2, key: 'approval' }),
      ).toBeUndefined();
      await expect(store.suspensions.resume(response)).rejects.toThrow(
        ConflictError,
      );
      expect((await store.getTask(taskId)).status).toBe('waiting');
      await store.suspensions.resume({
        ...response,
        attempt: 2,
        key: 'second-approval',
      });
      expect((await store.getTask(taskId)).status).toBe('open');
      await db.destroy();
    });

    it('filters task lists by live suspension principal and reason', async () => {
      const { db, store, taskId, wait, response } = await setup();
      await store.suspensions.park({
        ...wait,
        reason: 'approval-required',
      });

      const { taskId: otherTaskId } = await store.createTask({
        spec: {
          apiVersion: 'scaffolder.backstage.io/v1beta3',
          parameters: {},
          steps: [],
          output: {},
        },
        secrets: { token: 'test' },
      });
      expect((await store.claimTask())?.id).toBe(otherTaskId);
      await store.suspensions.park({
        ...wait,
        taskId: otherTaskId,
        reason: 'manual-check',
        resumeOn: [
          {
            id: 'decision',
            type: 'manual' as const,
            principals: ['group:default/other'],
          },
        ],
      });

      const { taskId: plainTaskId } = await store.createTask({
        spec: {
          apiVersion: 'scaffolder.backstage.io/v1beta3',
          parameters: {},
          steps: [],
          output: {},
        },
      });

      const ids = async (permissionFilters: object) =>
        (
          await store.list({
            permissionFilters: permissionFilters as never,
          })
        ).tasks.map(task => task.id);

      await expect(
        ids({
          key: 'suspension_principal',
          values: ['GROUP:default/TEAM'],
        }),
      ).resolves.toEqual([taskId]);
      await expect(
        ids({ key: 'suspension_reason', values: ['manual-check'] }),
      ).resolves.toEqual([otherTaskId]);
      await expect(
        ids({
          not: {
            key: 'suspension_principal',
            values: ['group:default/team'],
          },
        }),
      ).resolves.toEqual(expect.arrayContaining([otherTaskId, plainTaskId]));
      await expect(
        ids({ key: 'suspension_reason', values: [] }),
      ).resolves.toEqual([]);

      await store.suspensions.resume(response);
      await expect(
        ids({
          key: 'suspension_principal',
          values: ['group:default/team'],
        }),
      ).resolves.toEqual([]);
      await db.destroy();
    });
  },
);
