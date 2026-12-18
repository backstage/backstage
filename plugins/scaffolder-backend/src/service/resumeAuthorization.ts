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

function normalizeRef(ref: string): string {
  return ref.trim().toLowerCase();
}

/**
 * Decides whether a caller may resume a suspended task without consuming
 * the suspension. Authorization intentionally lives outside the storage
 * layer: policy decides whether the caller may act on the task, and a
 * conditional policy decision is additionally narrowed by the principals
 * named on the suspension trigger. An unconditional ALLOW is not narrowed,
 * which is the administrator and service identity path when policy grants it.
 */
export function authorizeTaskResume(options: {
  readDecision: PolicyDecision;
  resumeDecision: PolicyDecision;
  isTaskAuthorized: (
    decision: PolicyDecision,
    resource: SerializedTask | undefined,
  ) => boolean;
  task: SerializedTask;
  callerRefs: string[];
  suspension: TaskSuspension | undefined;
  attempt: number;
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
    attempt,
    triggerId,
  } = options;
  const now = options.now ?? Date.now();

  const forbidden = {
    result: 'deny',
    status: 403,
    message: 'Not allowed to resume this task',
  } as const;

  if (
    readDecision.result === AuthorizeResult.DENY ||
    !isTaskAuthorized(readDecision, task) ||
    resumeDecision.result === AuthorizeResult.DENY ||
    !isTaskAuthorized(resumeDecision, task)
  ) {
    return forbidden;
  }

  if (!suspension) {
    // Do not reveal whether a suspension key exists to a caller whose
    // conditional authorization cannot be checked against trigger principals.
    return resumeDecision.result === AuthorizeResult.ALLOW
      ? { result: 'deny', status: 404, message: 'Unknown suspension' }
      : forbidden;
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

  if (!trigger) {
    return { result: 'deny', status: 404, message: 'Unknown trigger' };
  }

  if (
    suspension.attempt !== attempt ||
    suspension.outcome !== null ||
    suspension.expiresAt <= now
  ) {
    return {
      result: 'deny',
      status: 409,
      message: 'Suspension is no longer active',
    };
  }

  return { result: 'allow' };
}
