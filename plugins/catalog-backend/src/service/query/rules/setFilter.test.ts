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

import { FilterPredicate } from '@backstage/filter-predicates';
import { needsSetFilter } from './setFilter';

describe('needsSetFilter', () => {
  it.each<[FilterPredicate]>([
    [{}],
    [{ kind: 'component', 'spec.type': { $in: ['service', 'website'] } }],
    [{ $all: [{ kind: 'component' }, { 'spec.type': 'service' }] }],
    [{ $any: [{ kind: 'component' }] }],
    [{ $not: { $not: { kind: 'component' } } }],
    [{ $not: { a: { $exists: false } } }],
  ])('is false for %j', filter => {
    expect(needsSetFilter(filter)).toBe(false);
  });

  it.each<[FilterPredicate]>([
    [{ $any: [{ kind: 'component' }, { kind: 'api' }] }],
    [{ $all: [{ kind: 'component' }, { $any: [{ a: 'b' }, { c: 'd' }] }] }],
    [{ $not: { kind: 'component' } }],
    [{ a: { $exists: false } }],
    [{ $all: [{ kind: 'component' }, { $not: { 'spec.type': 'service' } }] }],
    [{ $not: { $any: [{ kind: 'component' }, { kind: 'api' }] } }],
    [{ $not: { $all: [{ kind: 'component' }, { 'spec.type': 'service' }] } }],
    [
      {
        $not: { $all: [{ a: { $exists: false } }, { b: { $exists: false } }] },
      },
    ],
    [{ $not: { a: { $exists: false }, b: { $exists: false } } }],
  ])('is true for %j', filter => {
    expect(needsSetFilter(filter)).toBe(true);
  });
});
