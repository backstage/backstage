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

/**
 * Plans the queries of one `queryEntities` call: every decision about the
 * shape of its list and count queries is made here, from the request, the
 * database and the document engine's counts, and nothing else. The builders
 * then carry out the plan without deciding anything themselves.
 *
 * See the query battery in `src/tests/performance/query-battery` for the
 * measurements behind these rules.
 */

import { FilterPredicate } from '@backstage/filter-predicates';
import { sortsAfterMatching } from './rules/longInLists';
import { needsSetFilter } from './rules/setFilter';
import {
  isSmallDocumentResult,
  SearchDocumentCounts,
  sortsDocumentsAfterMatching,
} from './rules/documentSelectivity';

/**
 * A page of up to this many entities is a small page: it can stop early, so
 * long lists that are not direct conditions of the filter are cheaper to
 * probe per row there. See `rules/longInLists.ts`.
 */
export const SMALL_PAGE_LIMIT = 100;

// Search keys that every entity has exactly one search row for, because the
// stitcher always writes them (see `buildEntitySearch`) in the same
// transaction as the final entity. The value of that row is null only when
// it is too long to index, so an entity lacks a value for such a sort field
// exactly when it has a null row for it. The count checks for that rare null
// row instead of probing every match for a value. `metadata.namespace` is not
// one of them, since an entity without a namespace gets both a null row and a
// row for the default namespace.
export const SINGLE_ROW_SORT_KEYS = new Set([
  'kind',
  'metadata.name',
  'metadata.uid',
]);

/**
 * How a query applies the filter:
 *
 * - `search`: per-row conditions on the search table, see
 *   `filters/searchTable.ts`
 * - `set`: sets of entity IDs combined with union, intersect and except, for
 *   the whole filtered set of a count, see `filters/searchSets.ts`
 * - `documents`: conditions on `search_documents`, see `filters/documents.ts`
 * - `rowCheck`: the IDs found by the first phase, with the whole filter
 *   checked again per row on `search_documents`, in case an entity changed in
 *   between
 */
export type FilterForm = 'search' | 'set' | 'documents' | 'rowCheck';

/**
 * How a query applies the full text filter:
 *
 * - `nameColumn`: a LIKE on the name column of `search_documents`, which
 *   already drives the query
 * - `sortRow`: a LIKE on the search row of the sort field, which already
 *   drives the query
 * - `matchSubquery`: the IDs of entities with a matching search row
 */
export type FullTextForm = 'nameColumn' | 'sortRow' | 'matchSubquery';

export type EntityQueryPlan = {
  /** Whether the document query engine answers the filter */
  engine: 'search' | 'documents';
  /**
   * Whether the matching entity IDs are fetched first, and the list and
   * count queries run on an array of them, which PostgreSQL estimates
   * exactly by its length. For filters known to match few entities.
   */
  prefetchIds: boolean;
  list: {
    /**
     * The table that drives the list:
     *
     * - `entities`: `final_entities`, for an unsorted list
     * - `searchSortRows`: the search rows of the sort field, so that their
     *   covering index walks rows in sort order and the limit can stop early
     * - `documentName`: the name column of `search_documents`, the same for a
     *   sort on `metadata.name` with the document engine
     */
    driver: 'entities' | 'searchSortRows' | 'documentName';
    /** With `searchSortRows`, the ID column of the list */
    idColumn: 'final_entities.entity_id' | 'search.entity_id';
    filter: FilterForm;
    fullText: FullTextForm;
    /** Whether a long list not directly under the root is probed per row */
    smallPage: boolean;
    /**
     * Whether the matches are sorted rather than read in the order of an
     * index, by ordering on an expression that no index provides.
     */
    sortAfterMatching: boolean;
    /** The same for the entity ID order of an unsorted list */
    idOrderAfterMatching: boolean;
    /**
     * How the cursor of a sorted list seeks to its position: `rowComparison`
     * compares (value, id) as a row, which the ordered index scan can seek
     * to; `expanded` uses the equivalent conditions, with a redundant range
     * on the value. A null sort value always uses `expanded`.
     */
    cursor: 'rowComparison' | 'expanded';
  };
  count: {
    /**
     * The table that is counted: `search_documents` holds a row per published
     * entity with a document, `final_entities` one per published entity.
     */
    source: 'entities' | 'documents';
    filter: FilterForm;
    fullText: FullTextForm;
    /**
     * How a sorted count is restricted to the entities that the list can
     * reach, those with a value of the sort field:
     *
     * - `none`: the list is not sorted
     * - `documentName`: the name column is not `\x01`
     * - `noNullRow`: no null search row of a single-row key
     * - `valueRowExists`: a search row with a value exists
     */
    sortKeyCondition: 'none' | 'documentName' | 'noNullRow' | 'valueRowExists';
  };
};

export function planEntityQuery(options: {
  /** The request filter combined with the permission filter, if any */
  filter: FilterPredicate | undefined;
  /** The lowercase key of the sort field, if any */
  sortKey: string | undefined;
  /** The fields of the full text filter, if there is one */
  fullTextFields: string[] | undefined;
  limit: number;
  isPostgres: boolean;
  /** The counts of the document query engine, if it is active */
  documents: SearchDocumentCounts | undefined;
  /**
   * False when the first phase found more entities than expected, so that
   * the plan does without it
   */
  prefetchAllowed?: boolean;
}): EntityQueryPlan {
  const { filter, sortKey, fullTextFields, limit, isPostgres, documents } =
    options;
  const prefetchAllowed = options.prefetchAllowed ?? true;
  const sorted = sortKey !== undefined;
  const useSetFilter = !!filter && isPostgres && needsSetFilter(filter);
  const smallPage = limit <= SMALL_PAGE_LIMIT;

  // A filter known to match few entities is answered in two phases
  const prefetchIds =
    prefetchAllowed &&
    !!documents &&
    !!filter &&
    isSmallDocumentResult(filter, documents);

  // With the document engine and a sort on `metadata.name`, the name column
  // of `search_documents` drives the list instead of the search table
  const documentsDriveName = !!documents && sortKey === 'metadata.name';

  const listFilter = filterForm({ prefetchIds, set: false, documents });

  // Queries over the whole filtered set use the set form for `$any` and `$not`,
  // see query battery scenarios 15-19. The document engine has its own form
  // for those, except for the count.
  const setFilterCount = useSetFilter && !prefetchIds;
  const countFilter = filterForm({
    prefetchIds,
    set: setFilterCount,
    documents,
  });

  // A list restricted to entities with a document, by a filter or by the
  // name sort, is counted the same way, since an entity can lack one for a
  // while after another writer published it. The set-based count does not
  // check for a document, which would double its cost, so it can include
  // such entities until they have one again.
  const countFromDocuments =
    !!documents && !setFilterCount && (!!filter || documentsDriveName);

  const fullTextOnSortKey =
    !!fullTextFields &&
    fullTextFields.length === 1 &&
    fullTextFields[0] === sortKey;

  let sortKeyCondition: EntityQueryPlan['count']['sortKeyCondition'] = 'none';
  if (countFromDocuments && documentsDriveName) {
    sortKeyCondition = 'documentName';
  } else if (sorted && SINGLE_ROW_SORT_KEYS.has(sortKey)) {
    sortKeyCondition = 'noNullRow';
  } else if (sorted) {
    sortKeyCondition = 'valueRowExists';
  }

  // With a sort field, a list that is matched as a set of entity IDs is
  // sorted after matching, see `sortsAfterMatching`. With the document
  // engine, the same for its own sets, and a filter known to match few
  // entities is sorted after matching too, see `sortsDocumentsAfterMatching`
  // and `isSmallDocumentResult`.
  const sortAfterMatching =
    sorted &&
    isPostgres &&
    !!filter &&
    (documents
      ? prefetchIds || sortsDocumentsAfterMatching(filter, documents)
      : sortsAfterMatching(filter, { smallPage }));

  let driver: EntityQueryPlan['list']['driver'] = 'entities';
  if (documentsDriveName) {
    driver = 'documentName';
  } else if (sorted) {
    driver = 'searchSortRows';
  }

  let listFullText: FullTextForm = 'matchSubquery';
  if (documentsDriveName && fullTextOnSortKey) {
    listFullText = 'nameColumn';
  } else if (sorted && fullTextOnSortKey) {
    listFullText = 'sortRow';
  }

  return {
    engine: documents ? 'documents' : 'search',
    prefetchIds,
    list: {
      driver,
      // With the document engine, the ID of the search row, so that the
      // row-comparison cursor matches the search index
      idColumn: documents ? 'search.entity_id' : 'final_entities.entity_id',
      filter: listFilter,
      fullText: listFullText,
      smallPage,
      sortAfterMatching,
      // The same for an unsorted page, which would otherwise walk the
      // primary key and check every row
      idOrderAfterMatching: !sorted && prefetchIds,
      cursor: documents ? 'rowComparison' : 'expanded',
    },
    count: {
      source: countFromDocuments ? 'documents' : 'entities',
      filter: countFilter,
      fullText:
        documentsDriveName && countFromDocuments && fullTextOnSortKey
          ? 'nameColumn'
          : 'matchSubquery',
      sortKeyCondition,
    },
  };
}

function filterForm(options: {
  prefetchIds: boolean;
  set: boolean;
  documents: SearchDocumentCounts | undefined;
}): FilterForm {
  if (options.prefetchIds) {
    return 'rowCheck';
  }
  if (options.set) {
    return 'set';
  }
  return options.documents ? 'documents' : 'search';
}
