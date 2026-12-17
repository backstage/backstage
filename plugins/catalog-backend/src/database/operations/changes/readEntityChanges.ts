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

import { InputError } from '@backstage/errors';
import { FilterPredicate } from '@backstage/filter-predicates';
import { Knex } from 'knex';
import { applyEntityFilterToQuery } from '../../../service/request/applyEntityFilterToQuery';
import { DbFinalEntitiesRow } from '../../tables';
import { applyEntityChangeRefs } from './entityRefs';

export type EntityChangeRow = {
  entityRef: string;
};

/**
 * A position in the feed of changes: after the given entity ref within a
 * generation, or after the whole generation if there is no entity ref.
 *
 * @remarks
 *
 * Rows are ordered by generation and then by entity ref, which is unique, so
 * a position can fall anywhere, also within a generation.
 */
export type EntityChangePosition = {
  generation: string;
  entityRef?: string;
};

export type ReadEntityChangesResult = {
  rows: EntityChangeRow[];
  /**
   * The position to continue from. It covers every row that was scanned,
   * including rows that were filtered out, so a reader can't get stuck on rows
   * that it isn't allowed to see.
   */
  next: EntityChangePosition;
  /**
   * True if the read reached the highest generation, so that there is nothing
   * more to read right now. A filtered read can return no rows without being
   * caught up, when a whole window was filtered out.
   */
  caughtUp: boolean;
};

export function isSameEntityChangePosition(
  a: EntityChangePosition,
  b: EntityChangePosition,
): boolean {
  return a.generation === b.generation && a.entityRef === b.entityRef;
}

/**
 * Compares two generations given as canonical decimal strings, without
 * leading zeros, as they come from the database and from parsed cursors.
 */
export function compareGenerations(a: string, b: string): number {
  if (a.length !== b.length) {
    return a.length < b.length ? -1 : 1;
  }
  if (a === b) {
    return 0;
  }
  return a < b ? -1 : 1;
}

/**
 * Reads the highest published generation, or zero if there is none yet.
 *
 * @remarks
 *
 * Generations are allocated in commit order, so every generation at or below
 * the returned value has committed and is visible to later reads.
 */
export async function getMaxGeneration(knex: Knex): Promise<string> {
  const row = await knex<DbFinalEntitiesRow>('final_entities')
    .whereNotNull('generation')
    .select({ generation: generationAsText(knex, 'MAX(generation)') })
    .first();
  return row?.generation ?? '0';
}

/**
 * Throws if a position is beyond any generation that has been allocated, so
 * that a reader doesn't silently wait for positions that may be far off.
 *
 * @remarks
 *
 * The highest published generation can go down when the entity that has it
 * is deleted, so positions are checked against the allocation counter, which
 * never does.
 */
export async function assertKnownGeneration(
  knex: Knex,
  generation: string,
): Promise<void> {
  const row = await knex('catalog_generation_counter')
    .where('id', 1)
    .select({ generation: generationAsText(knex, 'generation') })
    .first();
  if (compareGenerations(generation, row?.generation ?? '0') > 0) {
    throw new InputError(
      `Position ${generation} is beyond the latest catalog change`,
    );
  }
}

/**
 * Reads a generation expression as text, since MySQL and SQLite otherwise
 * return numbers that lose precision above 2^53.
 */
export function generationAsText(
  knex: Knex,
  expression: string,
  alias?: string,
): Knex.Raw {
  const client = knex.client.config.client;
  let type = 'TEXT';
  if (client === 'pg') {
    type = 'text';
  } else if (client.includes('mysql')) {
    type = 'CHAR';
  }
  return alias
    ? knex.raw(`CAST(${expression} AS ${type}) AS ??`, [alias])
    : knex.raw(`CAST(${expression} AS ${type})`);
}

/**
 * The most rows that one read scans before filtering, when a permission
 * filter could make matches sparse.
 */
const DEFAULT_WINDOW_SIZE = 5000;

type ChangeRow = {
  entityRef: string;
  generation: string;
};

const GENERATION = 'final_entities.generation';
const ENTITY_REF = 'final_entities.entity_ref';

/**
 * Limits a query to rows after a position. The plain lower bound on the
 * generation is redundant, but lets every database use the index on
 * generation and entity ref for the range.
 */
function whereAfter(qb: Knex.QueryBuilder, position: EntityChangePosition) {
  const { generation, entityRef } = position;
  if (entityRef === undefined) {
    return qb.where(GENERATION, '>', generation);
  }
  return qb
    .where(GENERATION, '>=', generation)
    .where(inner =>
      inner
        .where(GENERATION, '>', generation)
        .orWhere(ENTITY_REF, '>', entityRef),
    );
}

/**
 * Limits a query to rows at or before a position.
 */
function whereUpTo(qb: Knex.QueryBuilder, position: EntityChangePosition) {
  const { generation, entityRef } = position;
  if (entityRef === undefined) {
    return qb.where(GENERATION, '<=', generation);
  }
  return qb
    .where(GENERATION, '<=', generation)
    .where(inner =>
      inner
        .where(GENERATION, '<', generation)
        .orWhere(ENTITY_REF, '<=', entityRef),
    );
}

/**
 * Reads the refs whose position is after the given one, ordered by
 * generation and then by entity ref.
 *
 * @remarks
 *
 * Pages hold at most `limit` rows, and can end within a generation. Rows that
 * share a generation commit together, so the rest of a generation is visible
 * to the next read, and ordering both reads the same way, in SQL, means that
 * they agree on which rows come after the position.
 *
 * When a permission filter is given, rows are filtered through the search
 * table. Tombstones have no search rows and so never pass a filter: readers
 * whose access depends on conditions are not told about deletions.
 *
 * With a filter, matches can be sparse, so a read first picks a window of at
 * most `windowSize` rows from the index, without filtering, and only looks for
 * matches within it. That bounds the work of each read; a window with no
 * matches still moves the position past it. A read limited to given entity
 * refs is instead read through the ref index.
 */
export async function readEntityChanges(
  knex: Knex,
  options: {
    after: EntityChangePosition;
    limit: number;
    entityRefs?: string[];
    filter?: FilterPredicate;
    windowSize?: number;
  },
): Promise<ReadEntityChangesResult> {
  const { after, limit, entityRefs, filter } = options;
  const windowSize = Math.max(options.windowSize ?? DEFAULT_WINDOW_SIZE, limit);

  // Capturing the maximum first bounds the scan, and lets a short page skip
  // straight to it: anything at or below it has committed, so rows that this
  // read doesn't return there have been filtered out.
  const maxGeneration = await getMaxGeneration(knex);
  const order = compareGenerations(maxGeneration, after.generation);
  if (order < 0) {
    await assertKnownGeneration(knex, after.generation);
    return { rows: [], next: after, caughtUp: true };
  }
  if (order === 0 && after.entityRef === undefined) {
    return { rows: [], next: after, caughtUp: true };
  }

  const end: EntityChangePosition = { generation: maxGeneration };
  let windowEnd = end;

  if (filter && !entityRefs?.length) {
    // The window covers about windowSize rows, read from the index alone.
    // The row after the edge tells whether anything is left beyond it; if
    // not, the window ends at the maximum. The window ends after the whole
    // generation of the edge row, since the caller may not be allowed to see
    // that row, and its ref would otherwise be disclosed in the cursor.
    const edge: ChangeRow[] = await knex<DbFinalEntitiesRow>('final_entities')
      .select({
        entityRef: ENTITY_REF,
        generation: generationAsText(knex, GENERATION),
      })
      .modify(qb => whereUpTo(whereAfter(qb, after), end))
      .orderBy(GENERATION, 'asc')
      .orderBy(ENTITY_REF, 'asc')
      .offset(windowSize - 1)
      .limit(2);
    if (edge.length === 2 && String(edge[0].generation) !== maxGeneration) {
      windowEnd = { generation: String(edge[0].generation) };
    }
  }

  let query = knex<DbFinalEntitiesRow>('final_entities')
    .select({
      entityRef: ENTITY_REF,
      generation: generationAsText(knex, GENERATION),
    })
    .modify(qb => whereUpTo(whereAfter(qb, after), windowEnd));

  // Given refs are read through the ref index; each has at most one row
  query = applyEntityChangeRefs(query, entityRefs);

  if (filter) {
    // Only live rows may pass the filter. Tombstones have no search rows,
    // so a negated condition would otherwise match them. Readers whose
    // access depends on conditions are therefore not told about deletions.
    // The filter is applied to the root query, since it can add joins.
    query = applyEntityFilterToQuery({
      filter,
      targetQuery: query.whereNotNull('final_entities.final_entity'),
      onEntityIdField: 'final_entities.entity_id',
      knex,
      // Given refs already pick the rows, so matching long lists as whole
      // sets would only add work
      matchLongInListsPerRow: Boolean(entityRefs?.length),
    });
  }

  // Qualified, since the bare name would sort by the text alias. One extra
  // row tells whether there is more to read within the window.
  let rows: ChangeRow[] = await query
    .orderBy(GENERATION, 'asc')
    .orderBy(ENTITY_REF, 'asc')
    .limit(limit + 1);

  const full = rows.length > limit;
  if (full) {
    rows = rows.slice(0, limit);
  }

  const last = rows[rows.length - 1];
  return {
    rows: rows.map(row => ({ entityRef: row.entityRef })),
    next: full
      ? { generation: String(last.generation), entityRef: last.entityRef }
      : windowEnd,
    caughtUp: !full && windowEnd === end,
  };
}
