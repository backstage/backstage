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
import { ConflictError, NotFoundError } from '@backstage/errors';
import { DatabaseTaskStore } from './DatabaseTaskStore';

const databases = TestDatabases.create({ ids: ['SQLITE_3', 'POSTGRES_18'] });

describe.each(databases.eachSupportedId())(
  'Task suspensions on %s',
  databaseId => {
    async function setup() {
      const db = await databases.init(databaseId);
      const store = await DatabaseTaskStore.create({
        database: db,
        recoverTasksEnabled: true,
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
      expect(await store.claimTask()).toMatchObject({ id: taskId, attempt: 1 });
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
  },
);
