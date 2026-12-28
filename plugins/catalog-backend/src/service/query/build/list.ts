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
import { DbFinalEntitiesRow } from '../../../database/tables';
import { EntityOrder } from '../../../catalog/types';
import {
  SEARCH_DOCUMENT_ALIAS,
  SEARCH_DOCUMENT_NAME_COLUMN,
} from '../documentShape';
import { EntityQueryPlan } from '../plan';
import { applyPredicates, EntityQueryContext } from './predicates';

/**
 * The list query of a `queryEntities` call, as planned: a page of rows with
 * `entity_id`, `final_entity` and, when sorted, the sort `value`, in order,
 * from the cursor position, with one extra row when fetching forward.
 */
export function buildListQuery(
  ctx: EntityQueryContext,
  plan: EntityQueryPlan,
  options: {
    sortField: EntityOrder | undefined;
    sortKey: string | undefined;
    /** The sort values of the cursor position, if any */
    orderFieldValues: (string | null)[] | undefined;
    isFetchingBackwards: boolean;
    offset: number | undefined;
    limit: number;
  },
): Knex.QueryBuilder {
  const { knex } = ctx;
  const { sortField, sortKey, isFetchingBackwards, limit } = options;

  const fetchAfterLimit = plan.list.filter === 'set';

  // The list CTE. When a sort field is specified, the search table for
  // that key drives the query via INNER JOIN so that the covering index
  // walks rows in sort order, letting LIMIT short-circuit. Entities
  // that lack the sort field are excluded — this aligns `totalItems` with
  // the set reachable through cursor pagination.
  const dbQuery = knex.with(
    'filtered',
    fetchAfterLimit
      ? ['entity_id', 'value']
      : ['entity_id', 'final_entity', ...(sortField ? ['value'] : [])],
    inner => {
      if (plan.list.driver === 'documentName') {
        const documentId = `${SEARCH_DOCUMENT_ALIAS}.entity_id`;
        inner
          .from(`search_documents as ${SEARCH_DOCUMENT_ALIAS}`)
          .whereNot(SEARCH_DOCUMENT_NAME_COLUMN, NO_VALUE)
          .select({ entity_id: documentId });
        if (!fetchAfterLimit) {
          inner
            .innerJoin('final_entities', 'final_entities.entity_id', documentId)
            .whereNotNull('final_entities.final_entity')
            .select('final_entities.final_entity');
        }
        inner.select({ value: SEARCH_DOCUMENT_NAME_COLUMN });
        applyPredicates(inner, ctx, {
          filter: plan.list.filter,
          fullText: plan.list.fullText,
          smallPage: plan.list.smallPage,
          idField: fetchAfterLimit ? documentId : 'final_entities.entity_id',
          documentsJoined: true,
        });
        return;
      }
      if (plan.list.driver === 'searchSortRows') {
        inner
          .from('search')
          .innerJoin(
            'final_entities',
            'final_entities.entity_id',
            'search.entity_id',
          )
          .where('search.key', sortKey!)
          .whereNotNull('search.value')
          .whereNotNull('final_entities.final_entity')
          .select({
            entity_id: plan.list.idColumn,
            final_entity: 'final_entities.final_entity',
            value: 'search.value',
          });
      } else {
        inner
          .from<DbFinalEntitiesRow>('final_entities')
          .whereNotNull('final_entity')
          .select({
            entity_id: 'final_entities.entity_id',
            final_entity: 'final_entities.final_entity',
          });
      }

      applyPredicates(inner, ctx, {
        filter: plan.list.filter,
        fullText: plan.list.fullText,
        smallPage: plan.list.smallPage,
        idField: 'final_entities.entity_id',
        documentsJoined: false,
      });
    },
  );

  // The list query references the CTE exactly once, allowing Postgres
  // 12+ to inline it and short-circuit on LIMIT.
  dbQuery.from('filtered').select('*');

  const isOrderingDescending = sortField?.order === 'desc';

  // Move forward (or backward) in the set to the correct cursor position
  if (options.orderFieldValues) {
    if (options.orderFieldValues.length === 2) {
      // The first will be the `sortField` value, the second the `entity_id`
      const [first, second] = options.orderFieldValues;
      const after = isFetchingBackwards !== isOrderingDescending ? '<' : '>';
      if (plan.list.cursor === 'rowComparison' && first !== null) {
        // A row comparison on the columns of the index that the ordered
        // scan follows, so that a page inside a large group of equal values
        // seeks to the cursor instead of reading the group from its start
        dbQuery.whereRaw(
          `("filtered"."value", "filtered"."entity_id") ${after} (?, ?)`,
          [first, second],
        );
      } else {
        // Redundant with the condition below, but usable as an index range,
        // so the ordered scan starts at the cursor instead of the beginning.
        if (first !== null) {
          dbQuery.andWhere('filtered.value', `${after}=`, first);
        }
        dbQuery.andWhere(function nested() {
          this.where(
            'filtered.value',
            isFetchingBackwards !== isOrderingDescending ? '<' : '>',
            first,
          )
            .orWhere('filtered.value', '=', first)
            .andWhere(
              'filtered.entity_id',
              isFetchingBackwards !== isOrderingDescending ? '<' : '>',
              second,
            );
        });
      }
    } else if (options.orderFieldValues.length === 1) {
      // This will be the `entity_id`
      const [first] = options.orderFieldValues;
      dbQuery.andWhere('entity_id', isFetchingBackwards ? '<' : '>', first);
    }
  }

  let order = sortField?.order ?? 'asc';
  if (isFetchingBackwards) {
    order = order === 'asc' ? 'desc' : 'asc';
  }
  // See `EntityQueryPlan.list.sortAfterMatching`
  const sortExpression = plan.list.sortAfterMatching
    ? knex.raw(`("filtered"."value" || '')`)
    : 'filtered.value';
  const idExpression = plan.list.idOrderAfterMatching
    ? knex.raw(`("filtered"."entity_id" || '')`)
    : 'filtered.entity_id';
  dbQuery.orderBy([
    ...(sortField ? [{ column: sortExpression, order }] : []),
    { column: idExpression, order },
  ]);

  // Apply a manually set initial offset
  if (options.offset !== undefined) {
    dbQuery.offset(options.offset);
  }
  // fetch an extra item to check if there are more items.
  dbQuery.limit(isFetchingBackwards ? limit : limit + 1);
  if (fetchAfterLimit) {
    // Documents only exist for published entities. Sort just names and IDs,
    // then restore page order after joining the payloads in the same snapshot.
    return knex
      .from(dbQuery.as('page'))
      .innerJoin('final_entities', 'final_entities.entity_id', 'page.entity_id')
      .whereNotNull('final_entities.final_entity')
      .select('page.*', 'final_entities.final_entity')
      .orderBy([
        { column: 'page.value', order },
        { column: 'page.entity_id', order },
      ]);
  }
  return dbQuery;
}
