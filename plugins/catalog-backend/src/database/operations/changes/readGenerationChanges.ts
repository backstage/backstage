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

export type GenerationChange = {
  entityRef: string;
  generation: string;
  /** True if the entity was deleted. */
  deleted: boolean;
};

export type ReadGenerationChangesResult = {
  changes: GenerationChange[];
  /** The position to continue from. */
  nextGeneration: string;
  /** True if there was nothing more to read at the time of the read. */
  caughtUp: boolean;
};

/**
 * Reads a generation expression as text, since MySQL and SQLite otherwise
 * return numbers that lose precision above 2^53.
 */
export function generationAsText(knex: Knex, expression: string): Knex.Raw {
  const client = knex.client.config.client;
  let type = 'TEXT';
  if (client.includes('mysql')) {
    type = 'CHAR';
  }
  return knex.raw(`CAST(${expression} AS ${type})`);
}

/**
 * Reads the value of the generation counter, or zero if there is none.
 *
 * @remarks
 *
 * Generations are allocated in commit order, and the counter only moves when
 * an allocation commits, so every generation at or below the returned value
 * has committed and is visible to later reads.
 */
export async function readGenerationCounter(knex: Knex): Promise<string> {
  const row = await knex('catalog_generation_counter')
    .where('id', 1)
    .select({ generation: generationAsText(knex, 'generation') })
    .first();
  return row?.generation ?? '0';
}

/**
 * Reads the entities whose latest publication is above the given generation,
 * in generation order.
 *
 * @remarks
 *
 * Only the latest publication of each entity is kept, so a reader sees the
 * current state of each changed entity, not every intermediate change. A
 * result never splits a generation, so it can hold more rows than the limit.
 */
export async function readGenerationChanges(
  knex: Knex,
  options: { afterGeneration: string; limit: number },
): Promise<ReadGenerationChangesResult> {
  const { afterGeneration, limit } = options;

  // Capturing the counter first bounds the scan: everything at or below it
  // has committed, so a short read can move the position all the way to it
  const upTo = await readGenerationCounter(knex);
  if (BigInt(upTo) <= BigInt(afterGeneration)) {
    return { changes: [], nextGeneration: afterGeneration, caughtUp: true };
  }

  const select = () =>
    knex('final_entities').select({
      entityRef: 'entity_ref',
      generation: generationAsText(knex, 'generation'),
      deleted: knex.raw('CASE WHEN final_entity IS NULL THEN 1 ELSE 0 END'),
    });

  // Ordering is qualified, since the bare name would sort by the text alias.
  // Read one extra row. If it shares the last generation, read the rest of
  // that generation, since rows that share a generation commit together.
  let rows: Array<{ entityRef: string; generation: string; deleted: unknown }> =
    await select()
      .where('final_entities.generation', '>', afterGeneration)
      .where('final_entities.generation', '<=', upTo)
      .orderBy('final_entities.generation', 'asc')
      .orderBy('entity_ref', 'asc')
      .limit(limit + 1);

  const full = rows.length > limit;
  if (full) {
    const last = String(rows[limit - 1].generation);
    const tied = String(rows[limit].generation) === last;
    rows = rows.slice(0, limit);
    if (tied) {
      const seen = new Set(rows.map(row => row.entityRef));
      for (const row of await select()
        .where('final_entities.generation', '=', last)
        .orderBy('entity_ref', 'asc')) {
        if (!seen.has(row.entityRef)) {
          rows.push(row);
        }
      }
    }
  }

  return {
    changes: rows.map(row => ({
      entityRef: row.entityRef,
      generation: String(row.generation),
      deleted: Number(row.deleted) === 1,
    })),
    nextGeneration: full ? String(rows[rows.length - 1].generation) : upTo,
    caughtUp: !full,
  };
}
