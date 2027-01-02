/*
 * Copyright 2020 The Backstage Authors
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

import { DEFAULT_NAMESPACE, Entity } from '@backstage/catalog-model';
import { InputError } from '@backstage/errors';
import { DbSearchRow } from '../../tables';
import { NULL_SENTINEL } from './util';

// These are excluded in the generic loop, either because they do not make sense
// to index, or because they are special-case always inserted whether they are
// null or not
const SPECIAL_KEYS = [
  'attachments',
  'relations',
  'status',
  'metadata.name',
  'metadata.namespace',
  'metadata.uid',
  'metadata.etag',
];

// The maximum length allowed for search values. These columns are indexed, and
// database engines do not like to index on massive values. For example,
// postgres will balk after 8191 byte line sizes.
const MAX_KEY_LENGTH = 200;
const MAX_VALUE_LENGTH = 200;

type Kv = {
  key: string;
  value: unknown;
};

/**
 * Flattens entity leaves into dotted search paths, skipping special keys and
 * omitting array indices. Each distinct string in an array also gets a boolean
 * path (case-insensitive) so filters can require several values at once.
 *
 * @example
 * ```yaml
 * a: 1
 * b:
 *   c: null
 *   e: [f, g]
 * h:
 *  - i: 1
 *    j: k
 *  - i: 2
 *    j: l
 * ```
 *
 * Produces these key/value pairs:
 *
 * ```text
 * "a": 1
 * "b.c": null
 * "b.e": "f"
 * "b.e.f": true
 * "b.e": "g"
 * "b.e.g": true
 * "h.i": 1
 * "h.j": "k"
 * "h.i": 2
 * "h.j": "l"
 * ```
 */
export function traverse(root: unknown): Kv[] {
  const output: Kv[] = [];
  // Use a Set for O(1) case-insensitive duplicate detection of synthetic
  // boolean path keys (e.g. "metadata.tags.java"), instead of the previous
  // O(n) Array.some() linear scan which caused O(n²) overall complexity
  // and severe event loop blocking for entities with large arrays.
  const seenPathKeys = new Set<string>();

  function visit(path: string, current: unknown) {
    if (SPECIAL_KEYS.includes(path)) {
      return;
    }

    // empty or scalar
    if (
      current === undefined ||
      current === null ||
      ['string', 'number', 'boolean'].includes(typeof current)
    ) {
      output.push({ key: path, value: current });
      return;
    }

    // unknown
    if (typeof current !== 'object') {
      return;
    }

    // array
    if (Array.isArray(current)) {
      for (const item of current) {
        // NOTE(freben): The reason that these are output in two different ways,
        // is to support use cases where you want to express that MORE than one
        // tag is present in a list. Since the EntityFilters structure is a
        // record, you can't have several entries of the same key. Therefore
        // you will have to match on
        //
        // { "a.b": ["true"], "a.c": ["true"] }
        //
        // rather than
        //
        // { "a": ["b", "c"] }
        //
        // because the latter means EITHER b or c has to be present.
        visit(path, item);
        if (typeof item === 'string') {
          const pathKey = `${path}.${item}`;
          const lowerKey = pathKey.toLowerCase();
          if (!seenPathKeys.has(lowerKey)) {
            seenPathKeys.add(lowerKey);
            output.push({ key: pathKey, value: true });
          }
        }
      }
      return;
    }

    // object
    for (const [key, value] of Object.entries(current!)) {
      visit(path ? `${path}.${key}` : key, value);
    }
  }

  visit('', root);

  return output;
}

/**
 * Lowercases search keys and values for matching, retaining the original
 * spelling of indexable values. Drops overlong keys but stores missing,
 * overlong, or reserved sentinel values as null so the key remains searchable.
 */
export function mapToRows(input: Kv[], entityId: string): DbSearchRow[] {
  const result: DbSearchRow[] = [];

  for (const { key: rawKey, value: rawValue } of input) {
    const key = rawKey.toLowerCase();
    if (key.length > MAX_KEY_LENGTH) {
      continue;
    }
    if (rawValue === undefined || rawValue === null) {
      result.push({
        entity_id: entityId,
        key,
        original_value: null,
        value: null,
      });
    } else {
      const value = String(rawValue).toLowerCase();
      // A value equal to the null sentinel of the search row sync would be
      // dropped by it on PostgreSQL, leaving no row for the key at all. It is
      // indexed as null instead, like a value that is too long, so that every
      // key that the entity has keeps exactly one row.
      if (value.length <= MAX_VALUE_LENGTH && value !== NULL_SENTINEL) {
        result.push({
          entity_id: entityId,
          key,
          original_value: String(rawValue),
          value: value,
        });
      } else {
        result.push({
          entity_id: entityId,
          key,
          original_value: null,
          value: null,
        });
      }
    }
  }

  return result;
}

/**
 * Builds the complete search index for a stitched entity, including relation
 * targets and both null and default namespace entries for an omitted namespace.
 * Keeps the first occurrence of each normalized key/value pair to satisfy the
 * search table's uniqueness constraint.
 *
 * @param entityId - The final entity slot ID, which can differ from `metadata.uid`.
 * @param entity - The stitched entity to index.
 * @throws InputError if distinct search keys differ only in case.
 */
export function buildEntitySearch(
  entityId: string,
  entity: Entity,
): DbSearchRow[] {
  // Visit the base structure recursively
  const raw = traverse(entity);

  // Start with some special keys that are always present because you want to
  // be able to easily search for null specifically
  raw.push({ key: 'metadata.name', value: entity.metadata.name });
  raw.push({ key: 'metadata.namespace', value: entity.metadata.namespace });
  raw.push({ key: 'metadata.uid', value: entity.metadata.uid });

  // Namespace not specified has the default value "default", so we want to
  // match on that as well
  if (!entity.metadata.namespace) {
    raw.push({ key: 'metadata.namespace', value: DEFAULT_NAMESPACE });
  }

  // Visit relations
  for (const relation of entity.relations ?? []) {
    raw.push({
      key: `relations.${relation.type}`,
      value: relation.targetRef,
    });
  }

  // This validates that there are no keys that vary only in casing, such
  // as `spec.foo` and `spec.Foo`.
  const keys = new Set(raw.map(r => r.key));
  const lowerKeys = new Set(raw.map(r => r.key.toLowerCase()));
  if (keys.size !== lowerKeys.size) {
    const difference = [];
    for (const key of keys) {
      const lower = key.toLowerCase();
      if (!lowerKeys.delete(lower)) {
        difference.push(lower);
      }
    }
    const badKeys = `'${difference.join("', '")}'`;
    throw new InputError(
      `Entity has duplicate keys that vary only in casing, ${badKeys}`,
    );
  }

  const rows = mapToRows(raw, entityId);

  // Deduplicate by (key, value). Duplicate array values in the entity data
  // (e.g. tags: ['java', 'java']) produce identical search rows which would
  // violate the unique constraint on (entity_id, key, value).
  const seen = new Set<string>();
  return rows.filter(row => {
    const k = `${row.key}\0${row.value === null ? NULL_SENTINEL : row.value}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
