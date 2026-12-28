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
import {
  SEARCH_DOCUMENT_ALIAS,
  SEARCH_DOCUMENT_NAME_COLUMN,
} from '../documentShape';
import {
  ROW_CHECK_COUNTS,
  SearchDocumentCounts,
} from '../rules/documentSelectivity';
import { FilterForm, FullTextForm } from '../plan';

/** What the queries of one `queryEntities` call are built from. */
export type EntityQueryContext = {
  knex: Knex;
  /** The request filter combined with the permission filter, if any */
  filter: FilterPredicate | undefined;
  /** The counts of the document query engine, if it is active */
  documents: SearchDocumentCounts | undefined;
  /** The entity IDs found by the first phase, if the plan has two */
  matchingIds: string[] | undefined;
  /** The full text filter, if there is one */
  fullText: { term: string; fields: string[] } | undefined;
};

/**
 * The first of two phases, see `EntityQueryPlan.prefetchIds`: the IDs of the
 * entities that match the filter, or undefined if there are more than the
 * small result that the plan expected. The counts are capped and cached, so
 * a filter can match more entities than they said, and the caller then plans
 * again without this phase instead of sending a huge array.
 */
export async function fetchMatchingIds(
  knex: Knex,
  filter: FilterPredicate,
  documents: SearchDocumentCounts,
): Promise<string[] | undefined> {
  const max = documents.thresholds.smallResultMax;
  // `search_documents` alone, without `final_entities`: a document exists only
  // for a published entity, and the second phase checks the IDs against
  // `final_entities` again. With a join, the planner would choose its kind
  // from the same estimate, and join the whole table.
  const idQuery = knex({ [SEARCH_DOCUMENT_ALIAS]: 'search_documents' }).select(
    `${SEARCH_DOCUMENT_ALIAS}.entity_id`,
  );
  applyDocumentFilterToQuery({
    filter,
    targetQuery: idQuery,
    onEntityIdField: `${SEARCH_DOCUMENT_ALIAS}.entity_id`,
    knex,
    counts: documents,
    joinDocuments: false,
  });
  // The limit stays outside of a materialized CTE, so that the planner plans
  // the filter for all of its matches. A limit on the query itself lets it
  // expect to stop early: with its fixed estimate for containments, several
  // of them joined by OR seem to match tens of thousands of rows, and a
  // sequential scan that stops after a few percent of the table looks cheap,
  // while it reads the whole table for a small result. A CTE scan still
  // stops reading at the limit.
  const limited = knex
    .withMaterialized('matching', idQuery)
    .select('entity_id')
    .from('matching')
    .limit(max + 1);
  const ids = (await limited).map(
    (row: { entity_id: string }) => row.entity_id,
  );
  return ids.length > max ? undefined : ids;
}

/**
 * Applies the filter and the full text filter to the list CTE or the count
 * query, in the forms that the plan chose for it.
 */
export function applyPredicates(
  q: Knex.QueryBuilder,
  ctx: EntityQueryContext,
  options: {
    filter: FilterForm;
    fullText: FullTextForm;
    smallPage: boolean;
    /** The entity ID column of the target query */
    idField: string;
    /** Whether `search_documents` is already joined in the target query */
    documentsJoined: boolean;
  },
) {
  const { knex, filter, fullText } = ctx;
  const { idField } = options;
  if (filter) {
    if (options.filter === 'rowCheck') {
      // A check per row, so that the ID array still drives the plan
      q.whereRaw('?? = any(?::text[])', [idField, ctx.matchingIds!]);
      applyDocumentFilterToQuery({
        filter,
        targetQuery: q,
        onEntityIdField: idField,
        knex,
        counts: ROW_CHECK_COUNTS,
        joinDocuments: !options.documentsJoined,
      });
    } else if (options.filter === 'documents') {
      applyDocumentFilterToQuery({
        filter,
        targetQuery: q,
        onEntityIdField: idField,
        knex,
        counts: ctx.documents!,
        joinDocuments: !options.documentsJoined,
      });
    } else {
      const filterOptions = {
        filter,
        targetQuery: q,
        onEntityIdField: idField,
        knex,
        smallPage: options.smallPage,
      };
      if (options.filter === 'set') {
        applySetEntityFilterToQuery(filterOptions);
      } else {
        applyEntityFilterToQuery(filterOptions);
      }
    }
  }

  if (fullText) {
    const escaped = fullText.term
      .toLowerCase()
      .replace(/[%_\\]/g, c => `\\${c}`);
    const match = knex.raw('?? like ? escape ?', [
      options.fullText === 'nameColumn'
        ? SEARCH_DOCUMENT_NAME_COLUMN
        : 'search.value',
      `%${escaped}%`,
      '\\',
    ]);
    if (options.fullText === 'nameColumn' || options.fullText === 'sortRow') {
      q.andWhere(match);
    } else {
      const matchQuery = knex<DbSearchRow>('search')
        .select('search.entity_id')
        .whereIn(
          'search.key',
          fullText.fields.map(field => field.toLowerCase()),
        )
        .andWhere(match);
      q.andWhere(idField, 'in', matchQuery);
    }
  }
}
