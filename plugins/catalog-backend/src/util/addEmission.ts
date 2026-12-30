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

import { LoggerService } from '@backstage/backend-plugin-api';
import { stringifyEntityRef } from '@backstage/catalog-model';
import { DeferredEntity } from '@backstage/plugin-catalog-node';

/** Keep the last definition with the first non-empty key, or the last keyless one. */
export function addEmission(
  emissions: Map<string, DeferredEntity>,
  item: DeferredEntity,
  source: string,
  logger: LoggerService,
): void {
  const ref = stringifyEntityRef(item.entity);
  const key = emissions.get(ref)?.locationKey;
  if (key && key !== item.locationKey) {
    logger.warn(
      `Ignoring conflicting emission of ${ref} while ${source}; keeping the first location key ${key}`,
    );
    return;
  }
  emissions.set(ref, item.locationKey === '' ? { entity: item.entity } : item);
}
