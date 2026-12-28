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

import { DbSearchDocumentRow, DbSearchRow } from '../../tables';

/**
 * The format version of `search_documents` rows. Bump it whenever the shape of
 * the document or the fixed columns changes; the background task then
 * rewrites every row in the new format, and reads wait until it has.
 */
export const SEARCH_DOCUMENT_VERSION = 1;

/**
 * The value stored in a fixed column when it cannot answer for the key on its
 * own: the key is missing, its value is too long to index, or it has several
 * values. Queries then check the document for such rows. Never an indexed
 * value, since `buildEntitySearch` indexes values equal to it as null.
 */
export const NO_VALUE = '\x01';

/** The document key that lists the keys of the document. */
export const KEYS_KEY = '?keys';

/** The fixed columns, by the search key they hold. */
export const SEARCH_DOCUMENT_COLUMNS = {
  kind: 'kind',
  'spec.type': 'spec_type',
  'metadata.namespace': 'namespace',
  'metadata.name': 'name',
} as const;

/**
 * Builds the `search_documents` row of an entity from its search rows, as
 * produced by `buildEntitySearch`. Both the stitcher and the background task
 * use this, so a row is the same whichever of them wrote it.
 */
export function buildEntityDocument(
  entityId: string,
  hash: string,
  searchRows: DbSearchRow[],
): Omit<DbSearchDocumentRow, 'doc'> & { doc: Record<string, string[]> } {
  const values = new Map<string, Set<string>>();
  for (const row of searchRows) {
    // Match UTF-8 search rows before grouping, since jsonb rejects lone surrogates.
    const key = row.key.toWellFormed();
    let set = values.get(key);
    if (!set) {
      set = new Set();
      values.set(key, set);
    }
    if (row.value !== null) {
      set.add(row.value.toWellFormed());
    }
  }

  const keys = [...values.keys()].sort();
  // Without a prototype, so that a key such as __proto__ is an own property
  // like any other, and is serialized
  const doc: Record<string, string[]> = Object.create(null);
  for (const key of keys) {
    doc[key] = [...values.get(key)!].sort();
  }
  doc[KEYS_KEY] = keys;

  // A fixed column only holds a value if the key has exactly one. Otherwise it
  // holds NO_VALUE, and queries fall back to the document for that row
  const column = (key: string) => {
    const set = values.get(key);
    return set && set.size === 1 ? [...set][0] : NO_VALUE;
  };

  return {
    entity_id: entityId,
    doc,
    doc_version: SEARCH_DOCUMENT_VERSION,
    hash,
    kind: column('kind'),
    spec_type: column('spec.type'),
    namespace: column('metadata.namespace'),
    name: column('metadata.name'),
  };
}
