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

import { Knex } from 'knex';
import { DbRefreshStateReferencesRow } from '../../tables';

/**
 * Checks whether the given source entity currently emits the given entity.
 */
export async function isEmittedBySource(options: {
  tx: Knex | Knex.Transaction;
  sourceEntityRef: string;
  entityRef: string;
}): Promise<boolean> {
  const { tx, sourceEntityRef, entityRef } = options;

  const row = await tx<DbRefreshStateReferencesRow>('refresh_state_references')
    .select('target_entity_ref')
    .where({
      source_entity_ref: sourceEntityRef,
      target_entity_ref: entityRef,
    })
    .first();

  return Boolean(row);
}
