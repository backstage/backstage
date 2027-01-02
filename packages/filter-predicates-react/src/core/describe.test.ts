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
import { describeFilterPredicate } from './describe';
import { FilterFieldDefinition } from './schema';

const fields: FilterFieldDefinition[] = [
  {
    path: 'kind',
    label: 'Kind',
    type: 'enum',
    values: [
      { value: 'Component', label: 'Software component' },
      { value: 'API' },
    ],
  },
  {
    path: 'spec.type',
    label: 'Type',
    type: 'string',
    values: { load: async () => ({ items: [] }) },
  },
  { path: 'metadata.tags', label: 'Tags', type: 'array' },
];

describe('describeFilterPredicate', () => {
  it.each<[unknown, string]>([
    [undefined, 'Matches everything'],
    [{ $all: [] }, 'Matches everything'],
    [{ kind: 'Component' }, 'Kind is "Software component"'],
    [{ kind: 'API' }, 'Kind is "API"'],
    [
      { 'spec.type': { $in: ['service', 'website'] } },
      'Type is any of "service", "website"',
    ],
    [{ 'spec.lifecycle': 3 }, 'spec.lifecycle is 3'],
    [{ 'metadata.name': { $exists: false } }, 'metadata.name does not exist'],
    [
      { 'metadata.name': { $hasPrefix: 'team-' } },
      'metadata.name starts with "team-"',
    ],
    [
      { 'metadata.tags': { $contains: { $any: ['java', 'go'] } } },
      'Tags includes "java", "go"',
    ],
    [
      { 'spec.ports': { $contains: { port: 80 } } },
      'spec.ports has an item matching {"port":80}',
    ],
    [
      { kind: 'API', 'spec.type': 'openapi' },
      'Kind is "API" and Type is "openapi"',
    ],
    [
      {
        $all: [
          { kind: 'Component' },
          { $any: [{ 'spec.type': 'service' }, { 'spec.type': 'website' }] },
        ],
      },
      'Kind is "Software component" and (Type is "service" or Type is "website")',
    ],
    [
      { $any: [{ $all: [{ kind: 'API' }] }, { kind: 'Component' }] },
      'Kind is "API" or Kind is "Software component"',
    ],
    [{ $not: { kind: 'API' } }, 'Kind is not "API"'],
    [
      { $not: { $any: [{ kind: 'API' }, { kind: 'Component' }] } },
      'not (Kind is "API" or Kind is "Software component")',
    ],
    [{ 'spec.type': { $regex: 'x' } }, 'matches {"spec.type":{"$regex":"x"}}'],
  ])('describes %j', (predicate, expected) => {
    expect(
      describeFilterPredicate(predicate as FilterPredicate, { fields }),
    ).toBe(expected);
  });

  it('works without a field schema', () => {
    expect(describeFilterPredicate({ kind: 'Component' })).toBe(
      'kind is "Component"',
    );
  });
});
