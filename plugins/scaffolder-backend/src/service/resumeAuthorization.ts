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

export type ResumeAuthorizationResult =
  | { result: 'allow' }
  | { result: 'deny'; status: 403 | 404 | 409; message: string };

import type { TaskPermissionResource } from './rules';

function normalizeRef(ref: string): string {
  return ref.trim().toLowerCase();
}

/**
 * Decides whether a caller may resume a suspended task without consuming
 * the suspension. Read access is checked first, then the caller is
 * authorized against the live suspension of the task's current attempt,
 * and only then is the requested key compared. This keeps a retry that
 * parked on a different key from pulling back a previous attempt's
 * suspension. Authorization intentionally lives outside the storage
 * layer: policy decides whether the caller may act on the task, and a
 * conditional policy decision is additionally narrowed by the principals
 * named on the specific trigger. An unconditional ALLOW is not narrowed,
 * which is the administrator and service identity path when policy grants it.
 */
export function authorizeTaskResume(options: {
  readDecision: PolicyDecision;
  resumeDecision: PolicyDecision;
  isTaskAuthorized: (
    decision: PolicyDecision,
    resource: TaskPermissionResource | undefined,
  ) => boolean;
  task: SerializedTask;
  callerRefs: string[];
  /** Live suspension of the current attempt, independent of the request key. */
  suspension: TaskSuspension | undefined;
  /**
   * The suspension named by the requested attempt and key, if any. Only
   * used to distinguish a consumed key (409) from an unknown one (404)
   * after authorization against the live suspension.
   */
  requestedSuspension?: TaskSuspension | undefined;
  attempt: number;
  key: string;
  triggerId: string;
  now?: number;
}): ResumeAuthorizationResult {
  const {
    readDecision,
    resumeDecision,
    isTaskAuthorized,
    task,
    callerRefs,
    suspension,
    requestedSuspension,
    attempt,
    key,
    triggerId,
  } = options;
  const now = options.now ?? Date.now();

  const forbidden = {
    result: 'deny',
    status: 403,
    message: 'Not allowed to resume this task',
  } as const;
  const consumedOrUnknown = (): ResumeAuthorizationResult =>
    requestedSuspension && requestedSuspension.outcome !== null
      ? {
          result: 'deny',
          status: 409,
          message: 'Suspension is no longer active',
        }
      : { result: 'deny', status: 404, message: 'Unknown suspension' };

  // Read access first, before any suspension state is revealed.
  if (
    readDecision.result === AuthorizeResult.DENY ||
    !isTaskAuthorized(readDecision, { ...task, suspension }) ||
    resumeDecision.result === AuthorizeResult.DENY
  ) {
    return forbidden;
  }

  if (!suspension) {
    // No live suspension to authorize a conditional caller against, so do
    // not reveal whether the requested key was consumed. Unconditional
    // callers get the BEP distinction: consumed in this attempt is a
    // conflict, anything else is unknown.
    return resumeDecision.result === AuthorizeResult.ALLOW
      ? consumedOrUnknown()
      : forbidden;
  }

  // Authorize against the live suspension, including suspension rules.
  if (!isTaskAuthorized(resumeDecision, { ...task, suspension })) {
    return forbidden;
  }

  const trigger = suspension.resumeOn.find(t => t.id === triggerId);
  if (resumeDecision.result === AuthorizeResult.CONDITIONAL) {
    const principals = trigger
      ? trigger.principals ?? []
      : suspension.resumeOn.flatMap(t => t.principals ?? []);
    const caller = new Set(callerRefs.map(normalizeRef));
    if (!principals.some(principal => caller.has(normalizeRef(principal)))) {
      return forbidden;
    }
  }

  // Only now compare the requested attempt and key with the live wait.
  if (suspension.attempt !== attempt || suspension.key !== key) {
    return consumedOrUnknown();
  }

  if (!trigger) {
    return { result: 'deny', status: 404, message: 'Unknown trigger' };
  }

  if (suspension.outcome !== null || suspension.expiresAt <= now) {
    return {
      result: 'deny',
      status: 409,
      message: 'Suspension is no longer active',
    };
  }

  return { result: 'allow' };
}
