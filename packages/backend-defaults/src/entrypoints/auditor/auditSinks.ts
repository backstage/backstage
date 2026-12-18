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

import { createServiceRef } from '@backstage/backend-plugin-api';
import type { AuditorEvent } from './DefaultAuditorService';
import { forEachSinkAsync } from '../../lib/sinkFanOut';

/**
 * A destination for audit events.
 *
 * Sinks are registered as backend modules through the
 * {@link auditSinksServiceRef} service reference.
 *
 * @public
 */
export interface AuditSink {
  /**
   * Receives every audit event emitted by the auditor service. Writes are
   * awaited in parallel across sinks, so keep them fast or queue slow work
   * inside the sink.
   */
  write(event: AuditorEvent): Promise<void>;
}

/**
 * A non-singleton reference to audit sink services. Every registered sink
 * receives every audit event; a failing sink never blocks the others.
 *
 * @example
 * Adding a custom audit sink from a backend module.
 * ```ts
 * export const myAuditSinkModule = createBackendModule({
 *   pluginId: 'app',
 *   register(reg) {
 *     reg.registerService(
 *       createServiceFactory({
 *         service: auditSinksServiceRef,
 *         deps: {},
 *         async factory() {
 *           return {
 *             write: async event => {
 *               await persistEvent(event);
 *             },
 *           };
 *         },
 *       }),
 *     );
 *   },
 * });
 * ```
 *
 * @public
 */
export const auditSinksServiceRef = createServiceRef<AuditSink>({
  id: 'core.auditor.sinks',
  scope: 'root',
  multiton: true,
});

/**
 * Fans out to every sink in parallel; each sink's failure is isolated and
 * reported without rejecting or blocking the others.
 * @internal
 */
export function createFanOutAuditSink(
  sinks: AuditSink[],
  onError?: (error: Error) => void,
): AuditSink {
  return {
    write(event) {
      return forEachSinkAsync(sinks, event, 'audit event', onError);
    },
  };
}
