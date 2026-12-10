/*
 * Copyright 2025 The Backstage Authors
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
import { JsonValue } from '@backstage/types';
import {
  AnyFilterPredicate,
  FilterPredicate,
  FilterPredicateValue,
} from './types';
import { getJsonValueAtPath } from './getJsonValueAtPath';

/**
 * Options for evaluating filter predicates.
 *
 * @public
 */
export interface EvaluateFilterPredicateOptions {
  /**
   * How to compare strings. The default, `ignore`, compares strings without
   * regard to letter case. Use `strict` to require an exact match, for example
   * when matching identifiers that are case sensitive.
   *
   * This applies to plain values as well as the `$in` and `$hasPrefix`
   * matchers.
   */
  case?: 'ignore' | 'strict';
  /**
   * How to compare values of different types. The default, `string`, compares
   * a number with any other value by their string forms, so that `2` matches
   * `"2"`. Use `strict` to only match values of the same type.
   */
  coercion?: 'string' | 'strict';
}

/**
 * Evaluate a filter predicate against a value.
 *
 * @public
 */
export function evaluateFilterPredicate(
  predicate: AnyFilterPredicate,
  value: unknown,
  options?: EvaluateFilterPredicateOptions,
): boolean {
  if (
    typeof predicate !== 'object' ||
    predicate === null ||
    Array.isArray(predicate)
  ) {
    return valuesAreEqual(value, predicate, options);
  }

  if ('$all' in predicate) {
    if (Object.keys(predicate).length !== 1) {
      throw new InputError(
        'Operator $all must be the only key in the predicate, wrap in $all to combine with other conditions',
      );
    }
    return predicate.$all.every(f =>
      evaluateFilterPredicate(f, value, options),
    );
  }
  if ('$any' in predicate) {
    if (Object.keys(predicate).length !== 1) {
      throw new InputError(
        'Operator $any must be the only key in the predicate, wrap in $all to combine with other conditions',
      );
    }
    return predicate.$any.some(f => evaluateFilterPredicate(f, value, options));
  }
  if ('$not' in predicate) {
    if (Object.keys(predicate).length !== 1) {
      throw new InputError(
        'Operator $not must be the only key in the predicate, wrap in $all to combine with other conditions',
      );
    }
    return !evaluateFilterPredicate(predicate.$not, value, options);
  }

  for (const filterKey in predicate) {
    if (!Object.hasOwn(predicate, filterKey)) {
      continue;
    }
    if (filterKey.startsWith('$')) {
      return false;
    }
    if (
      !evaluateFilterPredicateValue(
        predicate[filterKey],
        getJsonValueAtPath(value as JsonValue, filterKey),
        options,
      )
    ) {
      return false;
    }
  }

  return true;
}

/**
 * Convert a filter predicate to a filter function.
 *
 * @public
 */
export function filterPredicateToFilterFunction<T = unknown>(
  predicate: FilterPredicate,
  options?: EvaluateFilterPredicateOptions,
): (value: T) => boolean {
  return value => evaluateFilterPredicate(predicate, value, options);
}

/**
 * Evaluate a single value against a filter predicate value.
 *
 * @internal
 */
function evaluateFilterPredicateValue(
  filter: FilterPredicateValue,
  value: unknown,
  options?: EvaluateFilterPredicateOptions,
): boolean {
  if (typeof filter !== 'object' || filter === null || Array.isArray(filter)) {
    return valuesAreEqual(value, filter, options);
  }

  if ('$contains' in filter) {
    if (!Array.isArray(value)) {
      return false;
    }
    return value.some(v =>
      evaluateFilterPredicate(filter.$contains, v, options),
    );
  }
  if ('$in' in filter) {
    return filter.$in.some(search => valuesAreEqual(value, search, options));
  }
  if ('$exists' in filter) {
    if (filter.$exists === true) {
      return value !== undefined;
    }
    return value === undefined;
  }
  if ('$hasPrefix' in filter) {
    if (typeof value !== 'string') {
      return false;
    }
    if (options?.case === 'strict') {
      return value.startsWith(filter.$hasPrefix);
    }
    return value.toUpperCase().startsWith(filter.$hasPrefix.toUpperCase());
  }

  return false;
}

function valuesAreEqual(
  a: unknown,
  b: unknown,
  options?: EvaluateFilterPredicateOptions,
): boolean {
  if (a === null || b === null) {
    return false;
  }
  if (a === b) {
    return true;
  }
  if (typeof a === 'string' && typeof b === 'string') {
    if (options?.case === 'strict') {
      return false;
    }
    return a.toUpperCase() === b.toUpperCase();
  }
  if (typeof a === 'number' || typeof b === 'number') {
    if (options?.coercion === 'strict') {
      return false;
    }
    return String(a) === String(b);
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return (
      a.length === b.length &&
      a.every((v, i) => valuesAreEqual(v, b[i], options))
    );
  }
  return false;
}
