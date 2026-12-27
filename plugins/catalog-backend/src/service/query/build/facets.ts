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

import { FilterPredicate } from '@backstage/filter-predicates';
import { Knex } from 'knex';
import { DbSearchRow } from '../../../database/tables';
import { applyEntityFilterToQuery } from '../filters/applyEntityFilterToQuery';
import { applyDocumentFilterToQuery } from '../filters/documents';
import { applySetEntityFilterToQuery } from '../filters/searchSets';
import { needsSetFilter } from '../rules/setFilter';
import { SearchDocumentCounts } from '../rules/documentSelectivity';

/**
 * The facets query: the count of entities per original value of each facet
 * key, among the entities that match the filter.
 *
 * On PostgreSQL, a filter with `$any` or `$not` is matched as sets of entity
 * IDs, see query battery scenarios 15-19. Any other filter is applied to a
 * subquery of matching entity IDs, with the document query engine if it is
 * active.
 */
export function buildFacetsQuery(
  knex: Knex,
  options: {
    facets: string[];
    filter: FilterPredicate | undefined;
    documents: SearchDocumentCounts | undefined;
  },
): Knex.QueryBuilder<
  DbSearchRow,
  Array<{ facet: string; value: string; count: string | number }>
> {
  const { filter, documents } = options;
  const query = knex<DbSearchRow>('search')
    .whereIn(
      'search.key',
      options.facets.map(f => f.toLowerCase()),
    )
    .whereNotNull('search.original_value')
    .select({
      facet: 'search.key',
      value: 'search.original_value',
      count: knex.raw('count(*)'),
    })
    .groupBy(['search.key', 'search.original_value'])
    .orderBy(['search.key', 'search.original_value']);

  if (filter && knex.client.config.client === 'pg' && needsSetFilter(filter)) {
    const published = documents
      ? knex('search_documents')
      : knex('final_entities').whereNotNull('final_entities.final_entity');
    query.whereExists(
      published
        .select(knex.raw('1'))
        .whereRaw('?? = ??', [
          documents ? 'search_documents.entity_id' : 'final_entities.entity_id',
          'search.entity_id',
        ]),
    );
    applySetEntityFilterToQuery({
      filter,
      targetQuery: query,
      onEntityIdField: 'search.entity_id',
      knex,
    });
  } else if (filter) {
    // Build a subquery that finds matching entity IDs via
    // `final_entities`, so that the EXISTS-based filters correlate
    // against one-row-per-entity rather than the much larger search
    // table. The `whereNotNull` guard on `final_entity` excludes
    // not-yet-stitched (or future tombstoned) entities.
    const entityIdSubquery = knex('final_entities')
      .select('final_entities.entity_id')
      .whereNotNull('final_entities.final_entity');

    if (documents) {
      applyDocumentFilterToQuery({
        filter,
        targetQuery: entityIdSubquery,
        onEntityIdField: 'final_entities.entity_id',
        knex,
        counts: documents,
        joinDocuments: true,
      });
    } else {
      applyEntityFilterToQuery({
        filter,
        targetQuery: entityIdSubquery,
        onEntityIdField: 'final_entities.entity_id',
        knex,
      });
    }

    // Use INNER JOIN rather than `WHERE search.entity_id IN (...)`. The
    // results are the same but the JOIN form gives the planner more
    // freedom in join shape and ordering. On PostgreSQL with large
    // search tables, the IN form tends to materialize the full filtered
    // entity set up front and spill to temp; the JOIN form lets the
    // planner pick a much cheaper plan based on actual selectivities.
    query.innerJoin(
      entityIdSubquery.as('filtered_entities'),
      'search.entity_id',
      'filtered_entities.entity_id',
    );
  }
  return query as any;
}
