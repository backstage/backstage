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

import {
  FilterPredicate,
  FilterPredicatePrimitive,
} from '@backstage/filter-predicates';
import { JsonValue } from '@backstage/types';
import { FilterFieldDefinition, FilterFieldType } from './schema';

/**
 * An operator that can be picked for a condition, such as "is" or
 * "is any of".
 *
 * @public
 */
export interface FilterOperator<TValue = unknown> {
  /** A unique ID for the operator, such as `in` or `hasPrefix`. */
  id: string;
  /** A short phrase that reads after the field label, for example "is any of". */
  label: string;
  /**
   * How many values the operator takes: none, one, a list, or a nested
   * predicate.
   */
  arity: 0 | 1 | 'many' | 'predicate';
  /** The field types the operator is offered for by default. */
  appliesTo: FilterFieldType[];
  /**
   * Recognises the operator in the value of a single path. Returns undefined
   * when the value isn't written with this operator.
   */
  match?(
    value: JsonValue,
    field?: FilterFieldDefinition,
  ): { value: TValue } | undefined;
  /** Builds the predicate for a condition. */
  emit(path: string, value: TValue): FilterPredicate;
  /**
   * The id of the operator that this one negates. A `$not` around a condition
   * that uses that operator is read as this operator.
   */
  negates?: string;
  /**
   * The id of the list form of this single-value operator. The editor can
   * switch between the two as values are added and removed.
   */
  listForm?: string;
}

/**
 * Creates a filter operator. This is an identity function that helps with
 * type inference.
 *
 * @public
 */
export function createFilterOperator<TValue>(
  operator: FilterOperator<TValue>,
): FilterOperator<TValue> {
  return operator;
}

/** Builds `{ [path]: value }`, which TypeScript can't type from a computed key. */
function atPath(path: string, value: unknown): FilterPredicate {
  return { [path]: value } as FilterPredicate;
}

function isPrimitive(value: unknown): value is FilterPredicatePrimitive {
  return (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  );
}

function isPrimitiveArray(value: unknown): value is FilterPredicatePrimitive[] {
  return Array.isArray(value) && value.every(isPrimitive);
}

function singleKey(value: JsonValue, key: string): JsonValue | undefined {
  if (
    typeof value !== 'object' ||
    value === null ||
    Array.isArray(value) ||
    Object.keys(value).length !== 1 ||
    !Object.hasOwn(value, key)
  ) {
    return undefined;
  }
  return value[key];
}

const scalarTypes: FilterFieldType[] = ['string', 'number', 'enum'];
const allTypes: FilterFieldType[] = [
  'string',
  'number',
  'boolean',
  'enum',
  'array',
  'object-array',
];

const is = createFilterOperator<FilterPredicatePrimitive>({
  id: 'is',
  label: 'is',
  arity: 1,
  appliesTo: [...scalarTypes, 'boolean'],
  listForm: 'anyOf',
  match: value => (isPrimitive(value) ? { value } : undefined),
  emit: (path, value) => atPath(path, value),
});

const isNot = createFilterOperator<FilterPredicatePrimitive>({
  id: 'isNot',
  label: 'is not',
  arity: 1,
  appliesTo: scalarTypes,
  negates: 'is',
  listForm: 'noneOf',
  emit: (path, value) => ({ $not: atPath(path, value) }),
});

const anyOf = createFilterOperator<FilterPredicatePrimitive[]>({
  id: 'anyOf',
  label: 'is any of',
  arity: 'many',
  appliesTo: scalarTypes,
  match: value => {
    const list = singleKey(value, '$in');
    // An empty list is kept as-is, since the editor treats it as incomplete.
    return isPrimitiveArray(list) && list.length > 0
      ? { value: list }
      : undefined;
  },
  emit: (path, value) => atPath(path, { $in: value }),
});

const noneOf = createFilterOperator<FilterPredicatePrimitive[]>({
  id: 'noneOf',
  label: 'is none of',
  arity: 'many',
  appliesTo: scalarTypes,
  negates: 'anyOf',
  emit: (path, value) => ({ $not: atPath(path, { $in: value }) }),
});

const exists = createFilterOperator<undefined>({
  id: 'exists',
  label: 'exists',
  arity: 0,
  appliesTo: allTypes,
  match: value =>
    singleKey(value, '$exists') === true ? { value: undefined } : undefined,
  emit: path => atPath(path, { $exists: true }),
});

const notExists = createFilterOperator<undefined>({
  id: 'notExists',
  label: 'does not exist',
  arity: 0,
  appliesTo: allTypes,
  match: value =>
    singleKey(value, '$exists') === false ? { value: undefined } : undefined,
  emit: path => atPath(path, { $exists: false }),
});

const startsWith = createFilterOperator<string>({
  id: 'startsWith',
  label: 'starts with',
  arity: 1,
  appliesTo: ['string'],
  match: value => {
    const prefix = singleKey(value, '$hasPrefix');
    return typeof prefix === 'string' ? { value: prefix } : undefined;
  },
  emit: (path, value) => atPath(path, { $hasPrefix: value }),
});

const includes = createFilterOperator<FilterPredicatePrimitive[]>({
  id: 'includes',
  label: 'includes',
  arity: 'many',
  appliesTo: ['array'],
  match: value => {
    const item = singleKey(value, '$contains');
    if (item === undefined) {
      return undefined;
    }
    if (isPrimitive(item)) {
      return { value: [item] };
    }
    const anyItems = singleKey(item, '$any');
    if (isPrimitiveArray(anyItems) && anyItems.length > 1) {
      return { value: anyItems };
    }
    return undefined;
  },
  emit: (path, value) =>
    atPath(path, {
      $contains: value.length === 1 ? value[0] : { $any: value },
    }),
});

const includesAll = createFilterOperator<FilterPredicatePrimitive[]>({
  id: 'includesAll',
  label: 'includes all of',
  arity: 'many',
  appliesTo: ['array'],
  emit: (path, value) =>
    value.length === 1
      ? atPath(path, { $contains: value[0] })
      : { $all: value.map(item => atPath(path, { $contains: item })) },
});

const matchesItem = createFilterOperator<JsonValue>({
  id: 'matchesItem',
  label: 'has an item matching',
  arity: 'predicate',
  appliesTo: ['object-array'],
  match: value => {
    const item = singleKey(value, '$contains');
    return typeof item === 'object' && item !== null && !Array.isArray(item)
      ? { value: item }
      : undefined;
  },
  emit: (path, value) => atPath(path, { $contains: value }),
});

/**
 * The operators that the editor offers by default.
 *
 * @remarks
 *
 * When reading a predicate, operators are tried in this order and the first
 * one that recognises a value is used.
 *
 * @public
 */
export const defaultFilterOperators: FilterOperator[] = [
  is,
  isNot,
  anyOf,
  noneOf,
  exists,
  notExists,
  startsWith,
  includes,
  includesAll,
  matchesItem,
] as FilterOperator[];

/**
 * Returns the operators to offer for a field, in order.
 *
 * @public
 */
export function getFilterOperatorsForField(
  field: FilterFieldDefinition | undefined,
  operators: readonly FilterOperator[],
): FilterOperator[] {
  if (!field) {
    return [...operators];
  }
  if (field.operators) {
    return field.operators.flatMap(id => {
      const operator = operators.find(o => o.id === id);
      return operator ? [operator] : [];
    });
  }
  return operators.filter(o => o.appliesTo.includes(field.type));
}
