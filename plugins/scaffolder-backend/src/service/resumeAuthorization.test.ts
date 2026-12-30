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

import { AuthorizeResult } from '@backstage/plugin-permission-common';
import type { PolicyDecision } from '@backstage/plugin-permission-common';
import type {
  SerializedTask,
  TaskSuspension,
} from '@backstage/plugin-scaffolder-node';
import { authorizeTaskResume } from './resumeAuthorization';

const allow: PolicyDecision = { result: AuthorizeResult.ALLOW };
const deny: PolicyDecision = { result: AuthorizeResult.DENY };
const conditional: PolicyDecision = {
  result: AuthorizeResult.CONDITIONAL,
  pluginId: 'scaffolder',
  resourceType: 'scaffolder-task',
  conditions: {
    rule: 'IS_TASK_OWNER',
    resourceType: 'scaffolder-task',
    params: { createdBy: ['user:default/requester'] },
  },
};

const task = {
  id: 'task-1',
  spec: {
    apiVersion: 'scaffolder.backstage.io/v1beta3',
    steps: [],
    parameters: {},
    output: {},
  },
  status: 'waiting',
  createdAt: '',
  createdBy: 'user:default/requester',
} as unknown as SerializedTask;

const suspension = (
  overrides: Partial<TaskSuspension> = {},
): TaskSuspension => ({
  taskId: 'task-1',
  attempt: 2,
  key: 'approval',
  stepId: 'approve',
  resumeOn: [
    {
      id: 'approve',
      type: 'manual',
      principals: ['user:default/approver', 'group:default/platform'],
    },
  ],
  expiresAt: 2_000,
  outcome: null,
  triggerId: null,
  resumedBy: null,
  ...overrides,
});

function authorize(
  overrides: Partial<Parameters<typeof authorizeTaskResume>[0]> = {},
) {
  return authorizeTaskResume({
    readDecision: allow,
    resumeDecision: conditional,
    isTaskAuthorized: decision => decision.result !== AuthorizeResult.DENY,
    task,
    callerRefs: ['user:default/approver'],
    suspension: suspension(),
    attempt: 2,
    key: 'approval',
    triggerId: 'approve',
    now: 1_000,
    ...overrides,
  });
}

describe('authorizeTaskResume', () => {
  it('allows conditional principal and group matches', () => {
    expect(authorize()).toEqual({ result: 'allow' });
    expect(
      authorize({
        callerRefs: ['user:default/other', 'group:default/platform'],
      }),
    ).toEqual({ result: 'allow' });
  });

  it('denies conditional mismatch and empty principals without consuming', () => {
    expect(authorize({ callerRefs: ['user:default/other'] })).toMatchObject({
      status: 403,
    });
    expect(
      authorize({
        suspension: suspension({
          resumeOn: [{ id: 'approve', type: 'manual', principals: [] }],
        }),
      }),
    ).toMatchObject({ status: 403 });
  });

  it('does not narrow unconditional allow for administrators or services', () => {
    expect(
      authorize({
        resumeDecision: allow,
        callerRefs: ['service:backstage'],
        suspension: suspension({
          resumeOn: [{ id: 'approve', type: 'manual', principals: [] }],
        }),
      }),
    ).toEqual({ result: 'allow' });
  });

  it('requires both read and resume policy authorization', () => {
    expect(authorize({ readDecision: deny })).toMatchObject({ status: 403 });
    expect(authorize({ resumeDecision: deny })).toMatchObject({ status: 403 });
    expect(
      authorize({
        isTaskAuthorized: decision => decision === allow,
      }),
    ).toMatchObject({ status: 403 });
  });

  it('does not leak unknown suspensions to conditional callers', () => {
    expect(authorize({ suspension: undefined })).toMatchObject({ status: 403 });
    expect(
      authorize({ suspension: undefined, resumeDecision: allow }),
    ).toMatchObject({ status: 404 });
    expect(
      authorize({
        suspension: undefined,
        resumeDecision: allow,
        requestedSuspension: suspension({ outcome: 'resumed' }),
      }),
    ).toMatchObject({ status: 409 });
  });

  it('authorizes the live suspension before comparing the requested key', () => {
    // Retry parked on a different key in a later attempt: the previous
    // attempt's consumed key is a conflict, an unknown key is not found,
    // and a caller who is not a principal of the live wait still gets 403.
    const live = suspension({ attempt: 3, key: 'second-approval' });
    expect(
      authorize({
        suspension: live,
        requestedSuspension: suspension({ outcome: 'cancelled' }),
      }),
    ).toMatchObject({ status: 409 });
    expect(authorize({ suspension: live })).toMatchObject({ status: 404 });
    expect(
      authorize({
        suspension: live,
        callerRefs: ['user:default/other'],
        requestedSuspension: suspension({ outcome: 'cancelled' }),
      }),
    ).toMatchObject({ status: 403 });
  });

  it('passes the live suspension to conditional policy checks', () => {
    const seen: unknown[] = [];
    expect(
      authorize({
        isTaskAuthorized: (_decision, resource) => {
          seen.push(resource);
          return true;
        },
      }),
    ).toEqual({ result: 'allow' });
    expect(seen).toContainEqual(
      expect.objectContaining({
        id: 'task-1',
        suspension: expect.objectContaining({ key: 'approval' }),
      }),
    );
  });

  it('returns conflict for wrong attempt, expiry, and consumed waits', () => {
    expect(
      authorize({
        attempt: 1,
        requestedSuspension: suspension({ attempt: 1, outcome: 'resumed' }),
      }),
    ).toMatchObject({ status: 409 });
    expect(
      authorize({ suspension: suspension({ expiresAt: 1_000 }) }),
    ).toMatchObject({ status: 409 });
    expect(
      authorize({ suspension: suspension({ outcome: 'resumed' }) }),
    ).toMatchObject({ status: 409 });
  });

  it('returns not found for an unknown trigger only after authorization', () => {
    expect(authorize({ triggerId: 'missing' })).toMatchObject({ status: 404 });
    expect(
      authorize({
        triggerId: 'missing',
        callerRefs: ['user:default/other'],
      }),
    ).toMatchObject({ status: 403 });
  });
});
