/*
 * Copyright 2027 The Backstage Authors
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
import { processingSchedule } from '../../util';
import { deleteCandidates } from '../provider/deleteCandidates';

/**
 * Remove only the candidate identified by the UID, not other candidates for
 * its ref. Orphan its direct children rather than pruning their subtrees.
 * If the candidate is still attached, force its parent to emit again so an
 * accidental deletion can heal even when the parent's output is unchanged.
 */
export async function removeEntityByUid(
  tx: Knex.Transaction,
  uid: string,
): Promise<void> {
  // Wait for any processor replacing this candidate's relations before
  // establishing MySQL's repeatable-read snapshot.
  const candidate = await tx<DbRefreshStateRow>('refresh_state')
    .where('entity_id', uid)
    .forUpdate()
    .first('source_type', 'source_key', 'orphan');

  if (candidate?.source_type === 'entity' && !candidate.orphan) {
    await tx<DbRefreshStateRow>('refresh_state')
      .where('entity_id', candidate.source_key)
      .update({
        result_hash: 'child-was-deleted',
        ...processingSchedule(tx),
      });
  }

  await deleteCandidates(tx, [uid]);
}
