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

import { Entity, stringifyEntityRef } from '@backstage/catalog-model';
import { NotFoundError } from '@backstage/errors';
import { Knex } from 'knex';
import { EntityAncestryResponse } from '../../../catalog/types';
import { DbFinalEntitiesRow } from '../../tables';

/**
 * Return the published entity and its chain of published parents, starting
 * at the root ref requested by the caller. Stop at a detached child or when
 * the exact parent candidate is no longer published. Another winner at the
 * same ref may never have emitted this child.
 */
export async function getEntityAncestry(options: {
  knex: Knex;
  rootRef: string;
}): Promise<EntityAncestryResponse> {
  const { knex, rootRef } = options;
  const [rootRow] = await knex<DbFinalEntitiesRow>('final_entities')
    .where('entity_ref', rootRef)
    .whereNotNull('final_entity')
    .select({
      entityJson: 'final_entity',
      candidateId: knex.raw('COALESCE(winner_candidate_id, entity_id)'),
    });

  if (!rootRow) {
    throw new NotFoundError(`No such entity ${rootRef}`);
  }

  const rootEntity = JSON.parse(rootRow.entityJson) as Entity;
  const seenEntityRefs = new Set([stringifyEntityRef(rootEntity)]);
  const items = new Array<{ entity: Entity; parentEntityRefs: string[] }>();
  let entity = rootEntity;
  let candidateId: string = rootRow.candidateId;

  for (;;) {
    // Only expose the parent if its published body belongs to that candidate.
    const [parent] = await knex('refresh_state as child')
      .innerJoin(
        'refresh_state as parent',
        'parent.entity_id',
        'child.source_key',
      )
      .innerJoin(
        'final_entities as slot',
        'slot.entity_ref',
        'parent.entity_ref',
      )
      .where('child.entity_id', candidateId)
      .where('child.source_type', 'entity')
      .where('child.orphan', false)
      .whereNotNull('slot.final_entity')
      .whereRaw(
        'COALESCE(slot.winner_candidate_id, slot.entity_id) = parent.entity_id',
      )
      .select({
        candidateId: 'parent.entity_id',
        entityRef: 'parent.entity_ref',
        entityJson: 'slot.final_entity',
      });

    items.push({
      entity,
      parentEntityRefs: parent ? [parent.entityRef] : [],
    });
    if (!parent || seenEntityRefs.has(parent.entityRef)) {
      break;
    }
    seenEntityRefs.add(parent.entityRef);
    entity = JSON.parse(parent.entityJson);
    candidateId = parent.candidateId;
  }

  return { rootEntityRef: stringifyEntityRef(rootEntity), items };
}
