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
 * The shape of the `search_documents` table as compiled queries see it: its
 * alias, the fixed columns and how filter values map onto them. Shared by the
 * document filter compiler and the selectivity rules.
 */

import { FilterPredicateValue } from '@backstage/filter-predicates';
import { NO_VALUE } from '../../database/operations/stitcher/buildEntityDocument';

/** The alias of the `search_documents` table in compiled queries. */
export const SEARCH_DOCUMENT_ALIAS = 'sdoc';

export const DOC = `${SEARCH_DOCUMENT_ALIAS}.doc`;

/** The fixed columns, by the search key they answer for. */
const COLUMNS: Record<string, string> = {
  kind: `${SEARCH_DOCUMENT_ALIAS}.kind`,
  'spec.type': `${SEARCH_DOCUMENT_ALIAS}.spec_type`,
  'metadata.namespace': `${SEARCH_DOCUMENT_ALIAS}.namespace`,
};

/** The name column, used for sorting by `metadata.name`. */
export const SEARCH_DOCUMENT_NAME_COLUMN = `${SEARCH_DOCUMENT_ALIAS}.name`;

export function isObject(v: unknown): v is Record<string, any> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function isPrimitive(v: unknown): v is string | number | boolean {
  return (
    typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean'
  );
}

/**
 * The values a condition can match, lowercased like the search index. Never
 * `NO_VALUE`: `buildEntitySearch` indexes it as null, so it matches nothing.
 */
export function matchableValues(values: unknown[]): string[] {
  return values.map(v => String(v).toLowerCase()).filter(v => v !== NO_VALUE);
}

/** The column that answers a field condition, if any. */
export function columnFor(key: string, value: FilterPredicateValue) {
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
