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

import {
  createServiceFactory,
  coreServices,
} from '@backstage/backend-plugin-api';
import { diagnosticsServiceRef } from '@backstage/backend-plugin-api/alpha';

/** Logs distinct findings using the reporting plugin's logger. @alpha */
export const diagnosticsServiceFactory = createServiceFactory({
  service: diagnosticsServiceRef,
  deps: { logger: coreServices.logger, plugin: coreServices.pluginMetadata },
  factory: ({ logger, plugin }) => {
    const source = `backend.plugin.${plugin.getId()}`;
    const seen = new Set<string>();
    return {
      report({ message, ...finding }) {
        const id = JSON.stringify([finding.code, finding.key]);
        if (seen.has(id)) return;
        seen.add(id);
        try {
          logger.warn(message, {
            ...finding,
            source,
          });
        } catch {
          // A logging failure must not interrupt the caller.
        }
      },
    };
  },
});
