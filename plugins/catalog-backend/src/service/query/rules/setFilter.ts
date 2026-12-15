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
 * Whether a query over the whole filtered set, such as a count or facets,
 * should match the filter as sets of entity IDs (\`filters/searchSets.ts\`)
 * rather than per row. See query battery scenarios 15-19.
 */

import { FilterPredicate } from '@backstage/filter-predicates';
import { assertObjectPredicate, isObject } from '../filters/searchTable';

function isAbsence(value: unknown): boolean {
  return isObject(value) && value.$exists === false;
}

/**
 * Whether the filter contains a disjunction or a negation after negations are
 * pushed down to the field conditions.
 */
export function needsSetFilter(
  filter: FilterPredicate,
  negated = false,
): boolean {
  assertObjectPredicate(filter);

  if ('$not' in filter) {
    return needsSetFilter(filter.$not, !negated);
  }
  if ('$any' in filter) {
    return (
      (!negated && filter.$any.length > 1) ||
      filter.$any.some(f => needsSetFilter(f, negated))
    );
  }
  if ('$all' in filter) {
    return (
      (negated && filter.$all.length > 1) ||
      filter.$all.some(f => needsSetFilter(f, negated))
    );
  }
  const values = Object.values(filter);
  return (
    (negated && values.length > 1) ||
    values.some(value => negated !== isAbsence(value))
  );
}
