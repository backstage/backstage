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

import { FilterPredicatePrimitive } from '@backstage/filter-predicates';

/**
 * The kind of value a field holds.
 *
 * @public
 */
export type FilterFieldType =
  | 'string'
  | 'number'
  | 'boolean'
  | 'enum'
  | 'array'
  | 'object-array';

/**
 * A suggested value for a field.
 *
 * @public
 */
export interface FilterFieldValueOption {
  /** The value written into the predicate. */
  value: FilterPredicatePrimitive;
  /** The text shown for the value. Defaults to the value itself. */
  label?: string;
}

/**
 * The values to suggest for a field: a fixed list, or a loader that is
 * called as the user types.
 *
 * @public
 */
export type FilterFieldValues =
  | FilterFieldValueOption[]
  | {
      load: (options: {
        search: string;
        cursor?: string;
        signal: AbortSignal;
      }) => Promise<{ items: FilterFieldValueOption[]; cursor?: string }>;
    };

/**
 * Describes a field that conditions can be written for.
 *
 * @public
 */
export interface FilterFieldDefinition {
  /** Dot-separated path into the filtered value, for example `spec.type`. */
  path: string;
  /** The name shown for the field. */
  label: string;
  /** The kind of value at the path, which decides the operators offered. */
  type: FilterFieldType;
  /** A longer explanation of the field. The built-in pickers don't show it, but custom ones can. */
  description?: string;
  /** A heading to group the field under when picking a field. */
  group?: string;
  /** The ids of the operators to offer, in order. Defaults to all operators that apply to the type. */
  operators?: string[];
  /** Suggested values, as a list or a function that loads them as the user types. */
  values?: FilterFieldValues;
  /**
   * Whether values other than the suggested ones can be entered. Defaults to
   * true only when the field has no `values`.
   */
  allowCustomValues?: boolean;
  /** The fields of each item, for `object-array` fields. */
  itemFields?: FilterFieldDefinition[];
}

/**
 * Finds the definition of the field at a path.
 *
 * @public
 */
export function findFilterField(
  fields: readonly FilterFieldDefinition[] | undefined,
  path: string | undefined,
): FilterFieldDefinition | undefined {
  if (!fields || path === undefined) {
    return undefined;
  }
  return fields.find(f => f.path === path);
}
