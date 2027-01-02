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
import { performance } from 'node:perf_hooks';
import { setImmediate } from 'node:timers/promises';

export const PREPARATION_TIME_SLICE_MS = 3;

/** Keep the last definition with the first non-empty key, or the last keyless one. */
export async function normalizeEmissions(
  items: readonly DeferredEntity[],
  source: string,
  logger: LoggerService,
): Promise<ReadonlyMap<string, DeferredEntity>> {
  const emissions = new Map<string, DeferredEntity>();
  let start = performance.now();
  let count = 0;
  for (const item of items) {
    const ref = stringifyEntityRef(item.entity);
    const key = emissions.get(ref)?.locationKey;
    if (key && key !== item.locationKey) {
      logger.warn(
        `Ignoring conflicting emission of ${ref} while ${source}; keeping the first location key ${key}`,
      );
    } else {
      emissions.set(ref, item);
    }
    if (
      ++count % 256 === 0 &&
      performance.now() - start >= PREPARATION_TIME_SLICE_MS
    ) {
      await setImmediate();
      start = performance.now();
    }
  }
  return emissions;
}
