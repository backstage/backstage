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

import { evaluateFilterPredicate } from './evaluate';
import { getJsonValueAtPath } from './getJsonValueAtPath';
import { parseFilterPredicate } from './schema';
import { FilterPredicate } from './types';

// These cases mirror the examples in docs/filter-predicates. Keep them in sync.

const entity = {
  kind: 'Component',
  metadata: {
    name: 'backstage-frontend',
    tags: ['java', 'spring'],
    annotations: {
      'backstage.io/techdocs-ref': 'dir:.',
      'github.com/project-slug': 'backstage/backstage',
    },
  },
  spec: { type: 'service', lifecycle: 'production', owner: 'platform' },
  relations: [{ type: 'ownedBy', targetRef: 'group:default/platform' }],
};

describe('filter predicate docs examples', () => {
  it.each<[string, FilterPredicate, boolean]>([
    [
      'overview',
      {
        kind: 'Component',
        'spec.type': { $in: ['service', 'website'] },
        'metadata.tags': { $contains: 'java' },
      },
      true,
    ],
    ['field expression', { kind: 'Component', 'spec.type': 'service' }, true],
    [
      'dotted key',
      { 'metadata.annotations.backstage.io/techdocs-ref': { $exists: true } },
      true,
    ],
    [
      '$all',
      {
        $all: [
          { kind: 'Component' },
          { $any: [{ 'spec.type': 'service' }, { 'spec.type': 'website' }] },
        ],
      },
      true,
    ],
    ['$any', { $any: [{ kind: 'API' }, { 'spec.type': 'library' }] }, false],
    ['$not', { $not: { 'spec.lifecycle': 'experimental' } }, true],
    ['$exists', { 'spec.owner': { $exists: true } }, true],
    ['$in', { 'spec.type': { $in: ['service', 'website'] } }, true],
    [
      '$hasPrefix',
      {
        'metadata.annotations.github.com/project-slug': {
          $hasPrefix: 'backstage/',
        },
      },
      true,
    ],
    ['$contains value', { 'metadata.tags': { $contains: 'java' } }, true],
    [
      '$contains predicate',
      {
        relations: {
          $contains: { type: 'ownedBy', targetRef: 'group:default/platform' },
        },
      },
      true,
    ],
    [
      '$contains with $all',
      {
        $all: [
          { 'metadata.tags': { $contains: 'java' } },
          { 'metadata.tags': { $contains: 'spring' } },
        ],
      },
      true,
    ],
    ['case insensitive by default', { 'spec.type': 'Service' }, true],
    ['paths do not reach into arrays', { 'relations.type': 'ownedBy' }, false],
  ])('%s', (_name, predicate, expected) => {
    expect(parseFilterPredicate(predicate)).toEqual(predicate);
    expect(evaluateFilterPredicate(predicate, entity)).toBe(expected);
  });

  it('documents strict comparisons and unknown operators', () => {
    expect(evaluateFilterPredicate({ n: 2 }, { n: '2' })).toBe(true);
    expect(
      evaluateFilterPredicate({ n: 2 }, { n: '2' }, { coercion: 'strict' }),
    ).toBe(false);
    expect(
      evaluateFilterPredicate({ 'spec.type': 'Service' }, entity, {
        case: 'strict',
      }),
    ).toBe(false);

    const unknown = {
      'spec.type': { $regex: '^serv' },
    } as unknown as FilterPredicate;
    expect(() => parseFilterPredicate(unknown)).toThrow(/Invalid/);
    expect(evaluateFilterPredicate(unknown, entity)).toBe(false);

    expect(() =>
      evaluateFilterPredicate(
        { $any: [{ kind: 'API' }], kind: 'API' } as FilterPredicate,
        entity,
      ),
    ).toThrow(/must be the only key/);

    expect(getJsonValueAtPath(entity, 'spec.owner')).toBe('platform');
  });
});
