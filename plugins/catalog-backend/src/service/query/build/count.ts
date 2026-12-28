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
import { NO_VALUE } from '../../../database/operations/stitcher/buildEntityDocument';
import {
  SEARCH_DOCUMENT_ALIAS,
  SEARCH_DOCUMENT_NAME_COLUMN,
} from '../documentShape';
import { EntityQueryPlan } from '../plan';
import { applyPredicates, EntityQueryContext } from './predicates';

/**
 * The count query of a `queryEntities` call, as planned. It runs concurrently
 * with the list, so that the list's CTE stays referenced once and can be
 * inlined.
 */
export function buildCountQuery(
  ctx: EntityQueryContext,
  plan: EntityQueryPlan,
  sortKey: string | undefined,
): Knex.QueryBuilder {
  const { knex } = ctx;
  const countFromDocuments = plan.count.source === 'documents';
  const countId = countFromDocuments
    ? `${SEARCH_DOCUMENT_ALIAS}.entity_id`
    : 'final_entities.entity_id';
  const countQuery = countFromDocuments
    ? knex(`search_documents as ${SEARCH_DOCUMENT_ALIAS}`).count('*', {
        as: 'count',
      })
    : knex('final_entities')
        .whereNotNull('final_entities.final_entity')
        .count('*', { as: 'count' });

  if (plan.count.sortKeyCondition === 'documentName') {
    countQuery.whereNot(SEARCH_DOCUMENT_NAME_COLUMN, NO_VALUE);
  } else if (plan.count.sortKeyCondition === 'noNullRow') {
    countQuery.whereNotExists(
      knex('search')
        .select(knex.raw(1))
        .whereRaw(`search.entity_id = ${countId}`)
        .where('search.key', sortKey!)
        .whereNull('search.value'),
    );
  } else if (plan.count.sortKeyCondition === 'valueRowExists') {
    countQuery.whereExists(
      knex('search')
        .select(knex.raw(1))
        .whereRaw(`search.entity_id = ${countId}`)
        .where('search.key', sortKey!)
        .whereNotNull('search.value'),
    );
  }

  applyPredicates(countQuery, ctx, {
    filter: plan.count.filter,
    fullText: plan.count.fullText,
    smallPage: false,
    idField: countId,
    documentsJoined: countFromDocuments,
  });
  return countQuery;
}
