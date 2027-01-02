/*
 * Copyright 2023 The Backstage Authors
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
import { retryOnDeadlock } from '../../util';
import { deleteCandidates } from '../provider/deleteCandidates';

/**
 * Apply the delete policy to orphaned candidates and their attached subtrees.
 * Check and lock the orphaned roots in the deletion transaction so cleanup
 * cannot remove a candidate that its source has already reclaimed. Return
 * the total number of candidates removed, including descendants.
 */
export async function deleteOrphanedEntities(options: {
  knex: Knex.Transaction | Knex;
}): Promise<number> {
  const { knex } = options;

  async function run(tx: Knex.Transaction) {
    // Lock while checking the flag so a reattached candidate is spared.
    const ids = await tx('refresh_state')
      .whereRaw('orphan = TRUE')
      .orderBy('entity_id')
      .forUpdate()
      .pluck('entity_id');
    return deleteCandidates(tx, ids, true);
  }

  return knex.isTransaction
    ? run(knex as Knex.Transaction)
    : retryOnDeadlock(() => knex.transaction(run), knex);
}
