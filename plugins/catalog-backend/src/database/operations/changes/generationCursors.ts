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
import { DbCatalogGenerationCursorsRow } from '../../tables';
import { generationAsText } from './readGenerationChanges';

/**
 * Positions of internal readers of publication generations, kept in the
 * `catalog_generation_cursors` table. Generations are only ever compared in
 * SQL, and passed through as decimal strings.
 */

/**
 * Creates the position for a reader if it doesn't exist yet, at the latest
 * generation, so that the reader starts from the latest change. Safe to call
 * from several instances at once.
 */
export async function ensureGenerationCursor(
  knex: Knex,
  name: string,
): Promise<void> {
  const insert = `INTO catalog_generation_cursors (name, generation)
    SELECT ?, generation FROM catalog_generation_counter WHERE id = 1`;
  if (knex.client.config.client.includes('mysql')) {
    await knex.raw(`INSERT IGNORE ${insert}`, [name]);
  } else {
    await knex.raw(`INSERT ${insert} ON CONFLICT (name) DO NOTHING`, [name]);
  }
}

/**
 * Reads the position of a reader, and how many times in a row it has failed,
 * or undefined if it doesn't exist.
 */
export async function readGenerationCursor(
  knex: Knex,
  name: string,
): Promise<{ generation: string; failureCount: number } | undefined> {
  const row = await knex<DbCatalogGenerationCursorsRow>(
    'catalog_generation_cursors',
  )
    .where('name', name)
    .select({
      generation: generationAsText(knex, 'generation'),
      failureCount: 'failure_count',
    })
    .first();
  return row
    ? { generation: row.generation, failureCount: Number(row.failureCount) }
    : undefined;
}

/**
 * The highest failure count that is stored, so that it can't overflow.
 */
const MAX_FAILURE_COUNT = 1000;

/**
 * Records that a reader failed to handle the changes after the given
 * position. Does nothing if the position has moved since, so that a late
 * failure doesn't count against later changes.
 */
export async function recordGenerationCursorFailure(
  knex: Knex,
  options: { name: string; at: string },
): Promise<void> {
  await knex<DbCatalogGenerationCursorsRow>('catalog_generation_cursors')
    .where('name', options.name)
    .where('generation', options.at)
    .update({
      failure_count: knex.raw(
        'CASE WHEN failure_count < ? THEN failure_count + 1 ELSE ? END',
        [MAX_FAILURE_COUNT, MAX_FAILURE_COUNT],
      ),
    });
}

/**
 * Moves the position of a reader forward, but only if it's still at the given
 * position, and clears its failures. Returns false if it wasn't, for example
 * because another run moved it first, in which case its failures are left
 * as they are.
 */
export async function advanceGenerationCursor(
  knex: Knex,
  options: { name: string; from: string; to: string },
): Promise<boolean> {
  const updated = await knex<DbCatalogGenerationCursorsRow>(
    'catalog_generation_cursors',
  )
    .where('name', options.name)
    .where('generation', options.from)
    .where('generation', '<', options.to)
    .update({
      generation: options.to,
      updated_at: knex.fn.now(),
      failure_count: 0,
    });
  return updated === 1;
}
