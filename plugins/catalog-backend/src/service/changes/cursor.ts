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
import { z } from 'zod/v3';
import { EntityChangePosition } from '../../database/operations/changes/readEntityChanges';

/**
 * A cursor only holds a position. Positions are the same for every reader,
 * whatever it reads, so everything else is passed with each request.
 */
const cursorSchema = z.object({
  v: z.literal(1),
  generation: z.string().regex(/^(0|[1-9]\d*)$/),
  // Set when the position is within a generation
  entityRef: z.string().max(255).optional(),
});

/**
 * Where to read from: the start of the feed, the end of it, or a position.
 */
export type EntityChangesFrom = 'start' | 'end' | EntityChangePosition;

export function encodeEntityChangesCursor(
  position: EntityChangePosition,
): string {
  return Buffer.from(JSON.stringify({ v: 1, ...position }), 'utf8').toString(
    'base64url',
  );
}

/**
 * Parses a `from` value: `start`, `end`, or a cursor. A cursor is encoded
 * JSON, so it can't be mistaken for either keyword.
 */
export function parseEntityChangesFrom(value: string): EntityChangesFrom {
  if (value === 'start' || value === 'end') {
    return value;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
  } catch {
    throw new InputError(
      'Invalid from, expected "start", "end" or a cursor from an earlier response',
    );
  }
  const result = cursorSchema.safeParse(parsed);
  if (!result.success) {
    throw new InputError(
      'Invalid from, expected "start", "end" or a cursor from an earlier response',
    );
  }
  const { generation, entityRef } = result.data;
  return { generation, ...(entityRef !== undefined && { entityRef }) };
}
