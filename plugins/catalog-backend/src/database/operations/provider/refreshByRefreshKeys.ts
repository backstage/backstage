/*
 * Copyright 2022 The Backstage Authors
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

import { Knex } from 'knex';
import { DbRefreshStateRow } from '../../tables';
import { generateTargetKey, processingSchedule } from '../../util';

/**
 * Schedule every candidate that registered any of the supplied refresh keys.
 * This lets a provider report a changed input without knowing which entities
 * depend on it. Matching candidates become due immediately, but the regular
 * processing loop does the work.
 */
export async function refreshByRefreshKeys(options: {
  tx: Knex | Knex.Transaction;
  keys: string[];
}): Promise<void> {
  const { tx, keys } = options;

  const hashedKeys = keys.map(k => generateTargetKey(k));

  await tx<DbRefreshStateRow>('refresh_state')
    .whereIn('entity_id', function selectEntityRefs(inner) {
      return inner
        .whereIn('key', hashedKeys)
        .select({
          entity_id: 'refresh_keys.entity_id',
        })
        .from('refresh_keys');
    })
    .update(processingSchedule(tx));
}
