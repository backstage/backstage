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
 * The selectivity rules of the document query engine: capped and cached
 * counts of filter conditions, and the decisions made from them about how a
 * filter is compiled and how its queries are shaped. See
 * `../filters/documents.ts` for why these decisions are made here rather than
 * by the planner.
 */

import {
  FilterPredicate,
  FilterPredicateValue,
} from '@backstage/filter-predicates';
import { createHash } from 'node:crypto';
import { Knex } from 'knex';
import { KEYS_KEY } from '../../../database/operations/stitcher/buildEntityDocument';
import {
  isObject,
  isPrimitive,
  matchableValues,
  columnFor,
} from '../documentShape';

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
const COUNT_RETRY_MS = 30_000;
const MAX_PROBES_PER_REQUEST = 16;

/** The most condition counts kept in memory. */
const MAX_CACHED_COUNTS = 10_000;

/**
 * A condition whose match count decides how it is compiled: a key with a list
 * of values, or the existence of a key.
 */
type Leaf = { key: string; values?: string[] };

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

/**
 * The leaf of a `relations` `$contains` target, or `undefined` for anything
 * but a well-formed one: a string `type` and an optional `targetRef`, each
 * given once, and no other keys, where `targetRef` is a string or a non-empty
 * `$in` list of strings. Callers then fall back to the search table
 * semantics, which reject malformed targets with an `InputError`.
 */
export function relationLeafOf(
  target: Record<string, unknown>,
): Leaf | undefined {
  let type: unknown;
  let ref: unknown;
  for (const [rawKey, value] of Object.entries(target)) {
    const k = rawKey.toLowerCase();
    if (k === 'type' && type === undefined) {
      type = value;
    } else if (k === 'targetref' && ref === undefined) {
      ref = value;
    } else {
      return undefined;
    }
  }
  if (typeof type !== 'string' || !type) {
    return undefined;
  }
  const key = `relations.${type.toLowerCase()}`;
  if (ref === undefined) {
    return { key };
  }
  if (typeof ref === 'string') {
    return { key, values: matchableValues([ref]) };
  }
  if (
    isObject(ref) &&
    Object.keys(ref).length === 1 &&
    Array.isArray(ref.$in) &&
    ref.$in.length > 0 &&
    ref.$in.every(v => typeof v === 'string')
  ) {
    return { key, values: matchableValues(ref.$in) };
  }
  return undefined;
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

function* leavesOf(filter: FilterPredicate): Generator<Leaf> {
  if (!isObject(filter)) {
    return;
  }
  for (const op of ['$all', '$any']) {
    if (op in filter) {
      for (const sub of (filter as any)[op] as FilterPredicate[]) {
        yield* leavesOf(sub);
      }
    }
  }
  if ('$not' in filter) {
    yield* leavesOf(filter.$not as FilterPredicate);
  }
  for (const [k, v] of Object.entries(filter)) {
    if (k.startsWith('$')) {
      continue;
    }
    const leaf = leafOf(k.toLowerCase(), v);
    if (leaf && !(leaf.values && leaf.values.length === 0)) {
      yield leaf;
    }
  }
}

/**
 * How many entities each filter condition matches, capped at
 * `selectiveMax` + 1 and cached for a while. One instance per catalog.
 *
 * The counts only steer how queries are shaped, never what they return, so
 * an expired count is still used while a fresh one is fetched in the
 * background. Only a condition without any count makes a request wait. Each
 * condition has at most one count query in flight, and expiry times are
 * spread out, so that conditions counted together, or by replicas started
 * together, are not all counted again at the same moment.
 */
export class SearchDocumentCounts {
  readonly #counts = new Map<string, { n: number; expiresAt: number }>();
  readonly #inFlight = new Map<string, Promise<void>>();
  readonly thresholds: SearchDocumentThresholds;

  constructor(thresholds?: Partial<SearchDocumentThresholds>) {
    this.thresholds = { ...DEFAULT_THRESHOLDS, ...thresholds };
  }

  /** The capped count of a leaf, or more than `selectiveMax` if unknown. */
  count(leaf: Leaf): number {
    return (
      this.#counts.get(leafId(leaf))?.n ?? this.thresholds.selectiveMax + 1
    );
  }

  isSelective(leaf: Leaf): boolean {
    return this.count(leaf) <= this.thresholds.selectiveMax;
  }

  /** Discard small estimates after prefetching more IDs than expected. */
  invalidate(filter: FilterPredicate): void {
    for (const leaf of leavesOf(filter)) {
      const id = leafId(leaf);
      const cached = this.#counts.get(id);
      if (cached && cached.n <= this.thresholds.smallResultMax) {
        this.#counts.delete(id);
        this.#inFlight.delete(id);
      }
    }
  }

  /** Wait for missing counts within budget and refresh expired ones. */
  async prime(knex: Knex, filter: FilterPredicate | undefined): Promise<void> {
    if (!filter || columnsOnly(filter)) {
      return;
    }
    const now = Date.now();
    const seen = new Set<string>();
    const waitFor = new Set<Promise<unknown>>();
    const probes: Leaf[] = [];
    let budget = MAX_PROBES_PER_REQUEST;
    let hasUnknown = false;
    for (const leaf of leavesOf(filter)) {
      const id = leafId(leaf);
      if (seen.has(id)) {
        continue;
      }
      seen.add(id);
      const cached = this.#counts.get(id);
      const inFlight = this.#inFlight.get(id);
      if (inFlight) {
        if (!cached) {
          waitFor.add(inFlight);
        }
      } else if (!cached || now >= cached.expiresAt) {
        probes.push(leaf);
        hasUnknown ||= !cached;
      } else {
        continue;
      }
      // In-flight probes share the budget across concurrent requests. Fresh
      // hits are free so the next request can advance to later conditions.
      budget -= 1;
      if (budget === 0) {
        break;
      }
    }
    if (probes.length) {
      const fetching = this.#fetch(knex, probes);
      if (hasUnknown) {
        waitFor.add(fetching);
      }
    }
    await Promise.all(waitFor);
  }

  /**
   * Counts the leaves with one bounded scan of the search index each, all in
   * one statement.
   */
  #fetch(knex: Knex, leaves: Leaf[]): Promise<void> {
    const ids = leaves.map(leafId);
    const fetching: Promise<void> = this.#query(knex, leaves)
      .catch(() => undefined)
      .then(rows => {
        for (const [i, id] of ids.entries()) {
          // An overflow may have invalidated this refresh in the meantime.
          if (this.#inFlight.get(id) !== fetching) {
            continue;
          }
          this.#inFlight.delete(id);
          // On failure keep a stale estimate, or assume broad until retry.
          const n = rows?.get(i) ?? this.count(leaves[i]);
          this.#counts.delete(id);
          this.#counts.set(id, {
            n,
            expiresAt: Date.now() + (rows ? countTtlMs() : COUNT_RETRY_MS),
          });
        }
        for (const id of this.#counts.keys()) {
          if (this.#counts.size <= MAX_CACHED_COUNTS) {
            break;
          }
          this.#counts.delete(id);
        }
      });
    for (const id of ids) {
      this.#inFlight.set(id, fetching);
    }
    return fetching;
  }

  async #query(knex: Knex, leaves: Leaf[]): Promise<Map<number, number>> {
    const parts: string[] = [];
    const bindings: Knex.Value[] = [];
    leaves.forEach((leaf, i) => {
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
    const rows = result.rows as Array<{ i: number; n: string }>;
    return new Map(rows.map(row => [Number(row.i), Number(row.n)]));
  }
}

/** A count's time to live: COUNT_TTL_MS, spread by up to a fifth either way */
function countTtlMs(): number {
  return COUNT_TTL_MS * (0.8 + 0.4 * Math.random());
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

/** Whether a filter can be answered from the fixed columns alone. */
export function columnsOnly(filter: FilterPredicate): boolean {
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
 * One unprobed branch can prevent a bitmap OR and turn a sparse query into
 * a full document scan. Match the union as a set when it exceeds the probe
 * budget, counting nested conditions too.
 */
export function isWideDisjunction(filter: FilterPredicate): boolean {
  if (!('$any' in filter)) {
    return false;
  }
  let size = 0;
  for (const _leaf of leavesOf(filter)) {
    size += 1;
    if (size > MAX_PROBES_PER_REQUEST) {
      return true;
    }
  }
  return false;
}

/**
 * Whether a sorted query of the filter should sort its matches rather than
 * walk the sort index. A wide `$any` or long `$in` reached from the root
 * through `$all` only is matched as a set of entity IDs.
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
    return isWideDisjunction(filter);
  }
  return Object.entries(filter).some(([k, v]) => {
    const key = k.toLowerCase();
    return (
      isObject(v) &&
      ('$in' in v || ('$contains' in v && isObject(v.$contains))) &&
      !columnFor(key, v) &&
      (leafOf(key, v)?.values?.length ?? 0) > counts.thresholds.longList
    );
  });
}

/**
 * Whether a filter is known to match few entities and has document
 * conditions, so that queries should collect its matches before ordering and
 * use the two-phase form. Filters answered from the fixed columns alone are
 * left to the planner, which has real statistics for them.
 */
export function isSmallDocumentResult(
  filter: FilterPredicate | undefined,
  counts: SearchDocumentCounts,
): boolean {
  if (!filter || !hasDocumentConditions(filter)) {
    return false;
  }
  return matchBound(filter, counts) <= counts.thresholds.smallResultMax;
}
