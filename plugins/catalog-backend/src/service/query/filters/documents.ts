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
 * Compiles filter predicates against the `search_documents` table (PostgreSQL
 * only), the document query engine. See the migration that creates the table
 * for its layout.
 *
 * PostgreSQL cannot estimate this kind of filter well: conditions on
 * different search rows are correlated in ways its statistics do not capture,
 * and its estimates for JSONB containment are unreliable in both directions.
 * So the plan decisions that depend on how many entities a condition matches
 * are made catalog-side, from exact counts that are capped and cached
 * (`SearchDocumentCounts` in `../rules/documentSelectivity.ts`):
 *
 * - A selective condition uses an operator the GIN index can answer (`@>`). A
 *   broad one uses the equivalent function (`jsonb_contains`,
 *   `jsonb_exists`), which the planner cannot drive from the index, so it is
 *   checked per row after other conditions have narrowed the candidates.
 * - A list is judged as a whole. A long list becomes a set of entity IDs
 *   computed once from the search index. A shorter selective one becomes a
 *   bitmap OR of containments, and a broad one a single per-row "contains any
 *   of" check.
 * - A filter known to match few entities is answered in two phases by the
 *   caller: its matching entity IDs first, then the list and count queries on
 *   an array of them, which PostgreSQL estimates exactly. See
 *   `isSmallDocumentResult`.
 *
 * kind, `spec.type` and `metadata.namespace` are answered from fixed columns,
 * which do have reliable statistics. A column holds `\x01` when it cannot
 * answer on its own (missing, too long, or several values), and such rows fall
 * back to the document, so the result is always the same as the search table's.
 */

import {
  FilterPredicate,
  FilterPredicateValue,
} from '@backstage/filter-predicates';
import { Knex } from 'knex';
import {
  KEYS_KEY,
  NO_VALUE,
} from '../../../database/operations/stitcher/buildEntityDocument';
import { applyFieldCondition } from './searchTable';
import { applyEntityFilterToQuery } from './applyEntityFilterToQuery';
import { searchExists } from './searchSubquery';
import {
  SEARCH_DOCUMENT_ALIAS,
  DOC,
  isObject,
  isPrimitive,
  matchableValues,
  columnFor,
} from '../documentShape';
import {
  relationLeafOf,
  SearchDocumentCounts,
  columnsOnly,
} from '../rules/documentSelectivity';

function containment(key: string, value: string) {
  // Match the UTF-8 replacement that PostgreSQL text parameters receive.
  return JSON.stringify({ [key.toWellFormed()]: [value.toWellFormed()] });
}

type Context = {
  knex: Knex;
  counts: SearchDocumentCounts;
  onEntityIdField: string;
};

function whereContains(
  q: Knex.QueryBuilder,
  ctx: Context,
  key: string,
  value: string,
) {
  const sql = ctx.counts.isSelective({ key, values: [value] })
    ? '?? @> ?::jsonb'
    : 'jsonb_contains(??, ?::jsonb)';
  q.whereRaw(sql, [DOC, containment(key, value)]);
}

function whereKeyExists(
  q: Knex.QueryBuilder,
  ctx: Context,
  key: string,
  negate: boolean,
) {
  // The selective form is a containment on the list of keys, which the GIN
  // index can answer
  const [sql, bindings] = ctx.counts.isSelective({ key })
    ? ['?? @> ?::jsonb', [DOC, containment(KEYS_KEY, key)]]
    : ['jsonb_exists(??, ?)', [DOC, key]];
  if (negate) {
    q.whereRaw(`not (${sql})`, bindings);
  } else {
    q.whereRaw(sql, bindings);
  }
}

function whereColumnIn(
  q: Knex.QueryBuilder,
  column: string,
  key: string,
  values: string[],
) {
  // Rows whose column holds NO_VALUE fall back to the document
  q.where(inner =>
    inner
      .whereRaw('?? = any(?::text[])', [column, values])
      .orWhere(fallback =>
        fallback
          .where(column, NO_VALUE)
          .whereRaw('coalesce((?? -> ?) \\?| ?::text[], false)', [
            DOC,
            key,
            values,
          ]),
      ),
  );
}

function applyLeaf(
  q: Knex.QueryBuilder,
  ctx: Context,
  key: string,
  value: FilterPredicateValue,
  forceDoc: boolean,
) {
  const column = forceDoc ? undefined : columnFor(key, value);

  // The document key that lists the keys is not entity data, so a field of
  // that name keeps the search table semantics
  if (key === KEYS_KEY || (isObject(value) && '$hasPrefix' in value)) {
    // Not answerable from the GIN index; keep the search table probe
    const sub = searchExists(ctx.knex, ctx.onEntityIdField);
    if (applyFieldCondition(sub, key, value)) {
      q.whereExists(sub);
    } else {
      q.whereNotExists(sub);
    }
    return;
  }

  if (isPrimitive(value)) {
    const [v] = matchableValues([value]);
    if (v === undefined) {
      q.whereRaw('1 = 0');
    } else if (column) {
      whereColumnIn(q, column, key, [v]);
    } else {
      whereContains(q, ctx, key, v);
    }
    return;
  }

  if (isObject(value) && '$exists' in value) {
    whereKeyExists(q, ctx, key, !value.$exists);
    return;
  }

  if (isObject(value) && '$in' in value && Array.isArray(value.$in)) {
    const values = matchableValues(value.$in);
    if (values.length === 0) {
      q.whereRaw('1 = 0');
      return;
    }
    if (column) {
      whereColumnIn(q, column, key, values);
      return;
    }
    if (values.length > ctx.counts.thresholds.longList) {
      // A set computed once costs about list length plus matches, where a
      // per-row check costs entities times list length
      q.whereIn(
        ctx.onEntityIdField,
        ctx
          .knex('search')
          .select('search.entity_id')
          .where('search.key', key)
          .whereRaw('search.value = any(?::text[])', [values]),
      );
      return;
    }
    if (ctx.counts.isSelective({ key, values })) {
      q.where(inner => {
        for (const v of values) {
          inner.orWhereRaw('?? @> ?::jsonb', [DOC, containment(key, v)]);
        }
      });
    } else {
      // coalesce: a missing key gives null, which would make a negation drop
      // the entity instead of matching it
      q.whereRaw('coalesce((?? -> ?) \\?| ?::text[], false)', [
        DOC,
        key,
        values,
      ]);
    }
    return;
  }

  if (isObject(value) && '$contains' in value) {
    const target = value.$contains;
    if (isPrimitive(target)) {
      const [v] = matchableValues([target]);
      if (v === undefined) {
        q.whereRaw('1 = 0');
      } else {
        whereContains(q, ctx, key, v);
      }
      return;
    }
    if (isObject(target) && key === 'relations') {
      const leaf = relationLeafOf(target);
      if (leaf && !leaf.values) {
        whereKeyExists(q, ctx, leaf.key, false);
        return;
      }
      if (leaf && leaf.values) {
        if (leaf.values.length === 0) {
          q.whereRaw('1 = 0');
        } else {
          applyLeaf(q, ctx, leaf.key, { $in: leaf.values }, true);
        }
        return;
      }
    }
  }

  // Anything else keeps the search table semantics, including its errors
  const sub = searchExists(ctx.knex, ctx.onEntityIdField);
  if (applyFieldCondition(sub, key, value)) {
    q.whereExists(sub);
  } else {
    q.whereNotExists(sub);
  }
}

function applyNode(
  q: Knex.QueryBuilder,
  ctx: Context,
  filter: FilterPredicate,
  forceDoc: boolean,
) {
  if (!isObject(filter)) {
    throw new Error(`Invalid filter predicate: ${JSON.stringify(filter)}`);
  }
  if ('$not' in filter) {
    q.whereNot(inner =>
      applyNode(inner, ctx, filter.$not as FilterPredicate, forceDoc),
    );
    return;
  }
  if ('$all' in filter) {
    const subs = filter.$all as FilterPredicate[];
    if (subs.length === 0) {
      q.whereRaw('1 = 1');
      return;
    }
    q.where(outer => {
      for (const sub of subs) {
        outer.andWhere(inner => applyNode(inner, ctx, sub, forceDoc));
      }
    });
    return;
  }
  if ('$any' in filter) {
    const subs = filter.$any as FilterPredicate[];
    if (subs.length === 0) {
      q.whereRaw('1 = 0');
      return;
    }
    // An OR goes entirely to the document as soon as one branch needs it, so
    // that PostgreSQL can combine all branches in one bitmap
    const force = forceDoc || !columnsOnly(filter);
    q.where(outer => {
      for (const sub of subs) {
        outer.orWhere(inner => applyNode(inner, ctx, sub, force));
      }
    });
    return;
  }
  const entries = Object.entries(filter);
  if (entries.length === 0) {
    q.whereRaw('1 = 1');
    return;
  }
  q.where(inner => {
    for (const [k, v] of entries) {
      applyLeaf(
        inner,
        ctx,
        k.toLowerCase(),
        v as FilterPredicateValue,
        forceDoc,
      );
    }
  });
}

/**
 * Applies a filter to a query using the `search_documents` table, which must
 * be joined as SEARCH_DOCUMENT_ALIAS unless `joinDocuments` is set.
 */
export function applyDocumentFilterToQuery(options: {
  filter: FilterPredicate;
  targetQuery: Knex.QueryBuilder;
  onEntityIdField: string;
  knex: Knex;
  counts: SearchDocumentCounts;
  /** Join the `search_documents` table on `onEntityIdField` first */
  joinDocuments?: boolean;
}): Knex.QueryBuilder {
  const { filter, targetQuery, onEntityIdField, knex, counts } = options;
  // Compiles the filter for the search table into SQL that is never run,
  // only so that an invalid filter fails with the same errors as there
  applyEntityFilterToQuery({
    filter,
    targetQuery: knex.queryBuilder().from('final_entities'),
    onEntityIdField,
    knex,
  }).toSQL();
  if (options.joinDocuments) {
    targetQuery.innerJoin(
      `search_documents as ${SEARCH_DOCUMENT_ALIAS}`,
      `${SEARCH_DOCUMENT_ALIAS}.entity_id`,
      onEntityIdField,
    );
  }
  applyNode(targetQuery, { knex, counts, onEntityIdField }, filter, false);
  return targetQuery;
}
