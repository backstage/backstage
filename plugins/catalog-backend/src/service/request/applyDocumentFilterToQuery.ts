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
 * Compiles filter predicates against the search_documents table (PostgreSQL
 * only), the document query engine. See the migration that creates the table
 * for its layout.
 *
 * PostgreSQL cannot estimate this kind of filter well: conditions on
 * different search rows are correlated in ways its statistics do not capture,
 * and its estimates for JSONB containment are unreliable in both directions.
 * So the plan decisions that depend on how many entities a condition matches
 * are made here, from exact counts that are capped and cached
 * (`SearchDocumentCounts`):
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
 *   `searchDocumentPhaseBound`.
 *
 * kind, spec.type and metadata.namespace are answered from fixed columns,
 * which do have reliable statistics. A column holds `\x01` when it cannot
 * answer on its own (missing, too long, or several values), and such rows fall
 * back to the document, so the result is always the same as the search table's.
 */

import {
  FilterPredicate,
  FilterPredicateValue,
} from '@backstage/filter-predicates';
import { createHash } from 'node:crypto';
import { Knex } from 'knex';
import {
  KEYS_KEY,
  NO_VALUE,
} from '../../database/operations/stitcher/buildEntityDocument';
import { applyFieldCondition } from './applyPredicateEntityFilterToQuery';
import { applyEntityFilterToQuery } from './applyEntityFilterToQuery';
import { searchExists } from './searchSubquery';

/** The alias of the search_documents table in compiled queries. */
export const SEARCH_DOCUMENT_ALIAS = 'sdoc';

const DOC = `${SEARCH_DOCUMENT_ALIAS}.doc`;

/** The fixed columns, by the search key they answer for. */
const COLUMNS: Record<string, string> = {
  kind: `${SEARCH_DOCUMENT_ALIAS}.kind`,
  'spec.type': `${SEARCH_DOCUMENT_ALIAS}.spec_type`,
  'metadata.namespace': `${SEARCH_DOCUMENT_ALIAS}.namespace`,
};

/** The name column, used for sorting by metadata.name. */
export const SEARCH_DOCUMENT_NAME_COLUMN = `${SEARCH_DOCUMENT_ALIAS}.name`;

/** The thresholds that decide how conditions are compiled. */
export type SearchDocumentThresholds = {
  /**
   * Conditions matching more entities than this are broad: checked per row
   * rather than driven from the GIN index.
   */
  selectiveMax: number;
  /**
   * Filters known to match at most this many entities collect their matches
   * before ordering, and are answered in two phases.
   */
  smallResultMax: number;
  /** Lists longer than this are matched as a set of entity IDs computed once. */
  longList: number;
};

const DEFAULT_THRESHOLDS: SearchDocumentThresholds = {
  selectiveMax: 50_000,
  smallResultMax: 5_000,
  longList: 50,
};

const COUNT_TTL_MS = 10 * 60 * 1000;

/** The most condition counts kept in memory. */
const MAX_CACHED_COUNTS = 10_000;

/**
 * A condition whose match count decides how it is compiled: a key with a list
 * of values, or the existence of a key.
 */
type Leaf = { key: string; values?: string[] };

function isObject(v: unknown): v is Record<string, any> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isPrimitive(v: unknown): v is string | number | boolean {
  return (
    typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean'
  );
}

function leafId(leaf: Leaf): string {
  if (!leaf.values) {
    return `${leaf.key}\u0000?`;
  }
  const joined = [...leaf.values].sort().join('\u0001');
  const tail =
    joined.length > 200
      ? createHash('sha1').update(joined).digest('hex')
      : joined;
  return `${leaf.key}\u0000=${tail}`;
}

function relationLeafOf(target: Record<string, unknown>): Leaf | undefined {
  const type = String(
    Object.entries(target).find(([k]) => k.toLowerCase() === 'type')?.[1],
  ).toLowerCase();
  const ref = Object.entries(target).find(
    ([k]) => k.toLowerCase() === 'targetref',
  )?.[1];
  const key = `relations.${type}`;
  if (ref === undefined) {
    return { key };
  }
  if (typeof ref === 'string') {
    return { key, values: matchableValues([ref]) };
  }
  if (isObject(ref) && Array.isArray(ref.$in)) {
    return { key, values: matchableValues(ref.$in) };
  }
  return undefined;
}

/**
 * The values a condition can match, lowercased like the search index. Never
 * NO_VALUE: buildEntitySearch indexes it as null, so it matches nothing.
 */
function matchableValues(values: unknown[]): string[] {
  return values.map(v => String(v).toLowerCase()).filter(v => v !== NO_VALUE);
}

/** The leaf of a field condition, if it has one. */
function leafOf(key: string, value: unknown): Leaf | undefined {
  if (key === KEYS_KEY) {
    return undefined;
  }
  if (isPrimitive(value)) {
    return { key, values: matchableValues([value]) };
  }
  if (isObject(value) && '$exists' in value) {
    return { key };
  }
  if (isObject(value) && '$in' in value && Array.isArray(value.$in)) {
    return { key, values: matchableValues(value.$in) };
  }
  if (isObject(value) && '$contains' in value) {
    const target = value.$contains;
    if (isPrimitive(target)) {
      return { key, values: matchableValues([target]) };
    }
    if (isObject(target) && key === 'relations') {
      return relationLeafOf(target);
    }
  }
  return undefined;
}

function collectLeaves(filter: FilterPredicate, out: Leaf[]) {
  if (!isObject(filter)) {
    return;
  }
  for (const op of ['$all', '$any']) {
    if (op in filter) {
      for (const sub of (filter as any)[op] as FilterPredicate[]) {
        collectLeaves(sub, out);
      }
    }
  }
  if ('$not' in filter) {
    collectLeaves(filter.$not as FilterPredicate, out);
  }
  for (const [k, v] of Object.entries(filter)) {
    if (k.startsWith('$')) {
      continue;
    }
    const leaf = leafOf(k.toLowerCase(), v);
    if (leaf && !(leaf.values && leaf.values.length === 0)) {
      out.push(leaf);
    }
  }
}

/**
 * How many entities each filter condition matches, capped at
 * selectiveMax + 1 and cached for a while. One instance per catalog.
 */
export class SearchDocumentCounts {
  readonly #counts = new Map<string, { n: number; at: number }>();
  readonly thresholds: SearchDocumentThresholds;

  constructor(thresholds?: Partial<SearchDocumentThresholds>) {
    this.thresholds = { ...DEFAULT_THRESHOLDS, ...thresholds };
  }

  /** The capped count of a leaf, or more than selectiveMax if unknown. */
  count(leaf: Leaf): number {
    return (
      this.#counts.get(leafId(leaf))?.n ?? this.thresholds.selectiveMax + 1
    );
  }

  isSelective(leaf: Leaf): boolean {
    return this.count(leaf) <= this.thresholds.selectiveMax;
  }

  /**
   * Looks up the counts of all conditions of the filter that are not cached,
   * with one bounded scan of the search index per condition, all in one
   * statement.
   */
  async prime(knex: Knex, filter: FilterPredicate | undefined): Promise<void> {
    if (!filter) {
      return;
    }
    const leaves: Leaf[] = [];
    collectLeaves(filter, leaves);
    const now = Date.now();
    const seen = new Set<string>();
    const missing = leaves.filter(leaf => {
      const id = leafId(leaf);
      if (seen.has(id)) {
        return false;
      }
      seen.add(id);
      const cached = this.#counts.get(id);
      return !cached || now - cached.at > COUNT_TTL_MS;
    });
    if (missing.length === 0) {
      return;
    }
    const parts: string[] = [];
    const bindings: Knex.Value[] = [];
    missing.forEach((leaf, i) => {
      if (leaf.values) {
        parts.push(
          'select ? as i, (select count(*) from (select 1 from search where key = ? and value = any(?::text[]) limit ?) x) as n',
        );
        bindings.push(
          i,
          leaf.key,
          leaf.values,
          this.thresholds.selectiveMax + 1,
        );
      } else {
        parts.push(
          'select ? as i, (select count(*) from (select 1 from search where key = ? limit ?) x) as n',
        );
        bindings.push(i, leaf.key, this.thresholds.selectiveMax + 1);
      }
    });
    const result = await knex.raw(parts.join(' union all '), bindings);
    for (const row of result.rows as Array<{ i: number; n: string }>) {
      const id = leafId(missing[Number(row.i)]);
      // Re-inserted, so that the map stays in the order of lookup
      this.#counts.delete(id);
      this.#counts.set(id, { n: Number(row.n), at: Date.now() });
    }
    // Conditions such as the claims of permission filters vary by user, so
    // the oldest entries are dropped beyond a fixed size
    for (const id of this.#counts.keys()) {
      if (this.#counts.size <= MAX_CACHED_COUNTS) {
        break;
      }
      this.#counts.delete(id);
    }
  }
}

/**
 * Counts that call no condition selective, so that every condition compiles
 * to a check on the row at hand, which no index answers. For re-checking a
 * filter on rows that are already known, such as a list of IDs.
 */
export const ROW_CHECK_COUNTS = new SearchDocumentCounts({
  selectiveMax: -1,
  longList: Infinity,
});

/** The column that answers a field condition, if any. */
function columnFor(key: string, value: FilterPredicateValue) {
  const column = Object.prototype.hasOwnProperty.call(COLUMNS, key)
    ? COLUMNS[key]
    : undefined;
  if (!column) {
    return undefined;
  }
  if (isPrimitive(value) || (isObject(value) && '$in' in value)) {
    return column;
  }
  return undefined;
}

/** Whether a filter can be answered from the fixed columns alone. */
function columnsOnly(filter: FilterPredicate): boolean {
  if (!isObject(filter)) {
    return false;
  }
  if ('$all' in filter) {
    return (filter.$all as FilterPredicate[]).every(columnsOnly);
  }
  if ('$any' in filter) {
    return (filter.$any as FilterPredicate[]).every(columnsOnly);
  }
  if ('$not' in filter) {
    return columnsOnly(filter.$not as FilterPredicate);
  }
  return Object.entries(filter).every(
    ([k, v]) =>
      columnFor(k.toLowerCase(), v as FilterPredicateValue) !== undefined,
  );
}

/**
 * Whether a filter has conditions that are answered from the document rather
 * than the fixed columns or the search table.
 */
function hasDocumentConditions(
  filter: FilterPredicate,
  forceDoc = false,
): boolean {
  if (!isObject(filter)) {
    return false;
  }
  if ('$all' in filter) {
    return (filter.$all as FilterPredicate[]).some(f =>
      hasDocumentConditions(f, forceDoc),
    );
  }
  if ('$any' in filter) {
    const force = forceDoc || !columnsOnly(filter);
    return (filter.$any as FilterPredicate[]).some(f =>
      hasDocumentConditions(f, force),
    );
  }
  if ('$not' in filter) {
    return hasDocumentConditions(filter.$not as FilterPredicate, forceDoc);
  }
  return Object.entries(filter).some(([k, v]) => {
    if (isObject(v) && '$hasPrefix' in v) {
      return false;
    }
    return forceDoc || !columnFor(k.toLowerCase(), v as FilterPredicateValue);
  });
}

function containment(key: string, value: string) {
  return JSON.stringify({ [key]: [value] });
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
    ? ['?? @> ?::jsonb', [DOC, JSON.stringify({ [KEYS_KEY]: [key] })]]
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
 * Applies a filter to a query using the search_documents table, which must
 * be joined as SEARCH_DOCUMENT_ALIAS unless `joinDocuments` is set.
 */
export function applyDocumentFilterToQuery(options: {
  filter: FilterPredicate;
  targetQuery: Knex.QueryBuilder;
  onEntityIdField: string;
  knex: Knex;
  counts: SearchDocumentCounts;
  /** Join the search_documents table on `onEntityIdField` first */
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

/**
 * An upper bound on how many entities a filter matches, from the cached
 * counts: the smallest bound for an AND, the sum for an OR, and unknown
 * (Infinity) for a NOT or a condition without a count.
 */
function matchBound(
  filter: FilterPredicate,
  counts: SearchDocumentCounts,
): number {
  if (!isObject(filter)) {
    return Infinity;
  }
  if ('$all' in filter) {
    const subs = filter.$all as FilterPredicate[];
    return subs.length
      ? Math.min(...subs.map(f => matchBound(f, counts)))
      : Infinity;
  }
  if ('$any' in filter) {
    return (filter.$any as FilterPredicate[]).reduce(
      (sum, f) => sum + matchBound(f, counts),
      0,
    );
  }
  if ('$not' in filter) {
    return Infinity;
  }
  let bound = Infinity;
  for (const [k, v] of Object.entries(filter)) {
    // The count of a key bounds the entities that have it, not those that
    // lack it
    if (isObject(v) && '$exists' in v && !v.$exists) {
      continue;
    }
    const leaf = leafOf(k.toLowerCase(), v);
    if (!leaf) {
      continue;
    }
    if (leaf.values && leaf.values.length === 0) {
      return 0;
    }
    const n = counts.count(leaf);
    if (n <= counts.thresholds.selectiveMax) {
      bound = Math.min(bound, n);
    }
  }
  return bound;
}

/**
 * Whether a filter is known to match few entities and has document
 * conditions, so that queries should collect its matches before ordering and
 * use the two-phase form. Filters answered from the fixed columns alone are
 * left to the planner, which has real statistics for them.
 */
/**
 * Whether a sorted query of the filter should sort its matches rather than
 * walk the sort index, because a long `$in` list that is a direct condition
 * of the filter, reached from the root through `$all` only, is matched as a
 * set of entity IDs. The same as `sortsAfterMatching` of the search table
 * engine, for the lists that this engine matches as sets.
 */
export function sortsDocumentsAfterMatching(
  filter: FilterPredicate | undefined,
  counts: SearchDocumentCounts,
): boolean {
  if (!isObject(filter)) {
    return false;
  }
  if ('$all' in filter) {
    return (filter.$all as FilterPredicate[]).some(f =>
      sortsDocumentsAfterMatching(f, counts),
    );
  }
  if ('$any' in filter || '$not' in filter) {
    return false;
  }
  return Object.entries(filter).some(([k, v]) => {
    const key = k.toLowerCase();
    return (
      isObject(v) &&
      '$in' in v &&
      Array.isArray(v.$in) &&
      key !== KEYS_KEY &&
      !columnFor(key, v) &&
      matchableValues(v.$in).length > counts.thresholds.longList
    );
  });
}

export function isSmallDocumentResult(
  filter: FilterPredicate | undefined,
  counts: SearchDocumentCounts,
): boolean {
  if (!filter || !hasDocumentConditions(filter)) {
    return false;
  }
  return matchBound(filter, counts) <= counts.thresholds.smallResultMax;
}
