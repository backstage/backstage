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
  evaluateFilterPredicate,
  FilterPredicate,
} from '@backstage/filter-predicates';
import { JsonValue } from '@backstage/types';
import { parseFilterEditorTree } from './parse';
import { getFilterRuleError, serializeFilterEditorTree } from './serialize';
import { FilterFieldDefinition } from './schema';

const roundTrip = (p: FilterPredicate | undefined) =>
  serializeFilterEditorTree(parseFilterEditorTree(p)).predicate;

const predicates: unknown[] = [
  // Plain values
  { kind: 'Component' },
  { 'spec.lifecycle': 7 },
  { 'spec.deprecated': true },
  { kind: 'Component', 'spec.type': 'service' },
  { kind: 'API', 'spec.type': 'openapi', 'spec.lifecycle': 'production' },
  // Value matchers
  { 'spec.type': { $in: ['service', 'website'] } },
  { 'spec.type': { $in: [] } },
  { 'spec.type': { $in: ['service', 1, false] } },
  { 'metadata.annotations.backstage.io/view-url': { $exists: true } },
  { 'metadata.annotations.backstage.io/view-url': { $exists: false } },
  { 'metadata.name': { $hasPrefix: 'team-' } },
  { 'metadata.tags': { $contains: 'java' } },
  { 'metadata.tags': { $contains: { $any: ['java', 'go'] } } },
  { 'metadata.tags': { $contains: { $any: ['java'] } } },
  { 'metadata.tags': { $contains: 7 } },
  { 'spec.ports': { $contains: { name: 'http', port: 80 } } },
  { 'spec.ports': { $contains: { $all: [{ name: 'http' }] } } },
  { kind: 'Component', 'metadata.tags': { $contains: 'java' } },
  // Logical operators
  { $all: [{ kind: 'Component' }, { 'spec.type': 'service' }] },
  { $any: [{ kind: 'Component' }, { kind: 'API' }] },
  { $all: [{ kind: 'Component' }] },
  { $any: [{ kind: 'Component' }] },
  {
    $all: [
      { kind: 'Component' },
      { $any: [{ 'spec.type': 'a' }, { 'spec.type': 'b' }] },
    ],
  },
  {
    $any: [
      { $all: [{ a: 1 }, { b: 2 }] },
      { $all: [{ c: 3 }, { $any: [{ d: 4 }, { e: 5 }] }] },
    ],
  },
  {
    $all: [
      { kind: 'Component', 'spec.type': 'service' },
      { 'spec.lifecycle': 'production' },
    ],
  },
  { $all: [{ $all: [] }, { kind: 'API' }] },
  { $any: [{ $any: [] }] },
  // Negation
  { $not: { kind: 'Component' } },
  { $not: { 'spec.type': { $in: ['a', 'b'] } } },
  { $not: { $any: [{ kind: 'Component' }, { kind: 'API' }] } },
  { $not: { kind: 'Component', 'spec.type': 'service' } },
  { $not: { 'metadata.name': { $exists: true } } },
  { $not: { 'metadata.tags': { $contains: 'java' } } },
  { $not: { $not: { kind: 'Component' } } },
  { $not: { $not: { $all: [{ a: 1 }, { b: 1 }] } } },
  {
    $all: [
      { $not: { kind: 'Component' } },
      { $not: { $all: [{ a: 1 }, { b: 2 }] } },
    ],
  },
  { $not: { $custom: 1 } },
  // Unknown operators and matchers
  { $custom: { a: 1 } },
  { 'spec.type': { $regex: '^svc' } },
  { kind: 'Component', 'spec.type': { $regex: '^svc' } },
  { $all: [{ $custom: true }, { kind: 'API' }] },
  { 'spec.type': { $in: ['a'], $other: 1 } },
  { 'metadata.tags': { $contains: ['a', 'b'] } },
  // Shapes that are invalid but must be preserved
  { $all: [{}] },
  { $all: [{ kind: 'API' }], extra: 1 },
  { $any: 'nope' },
  { $all: ['x', null, [1]] },
  { 'spec.type': ['a', 'b'] },
  { 'spec.type': null },
];

describe('parse and serialize', () => {
  it.each(predicates.map(p => [JSON.stringify(p), p]))(
    'round-trips %s',
    (_, predicate) => {
      expect(roundTrip(predicate as FilterPredicate)).toEqual(predicate);
    },
  );

  it('treats empty input as an empty tree', () => {
    for (const p of [undefined, {}, { $all: [] }, { $any: [] }]) {
      const tree = parseFilterEditorTree(p as FilterPredicate);
      expect(tree.children).toEqual([]);
      expect(serializeFilterEditorTree(tree)).toEqual({
        predicate: undefined,
        errors: [],
      });
    }
  });

  it('reads predicates into editable conditions', () => {
    expect(
      parseFilterEditorTree({
        $all: [
          { kind: 'Component', 'spec.type': { $in: ['a', 'b'] } },
          { $not: { 'spec.lifecycle': 'experimental' } },
          { $not: { $any: [{ a: 1 }] } },
          { 'spec.type': { $regex: 'x' } },
        ],
      } as FilterPredicate),
    ).toEqual({
      kind: 'group',
      id: 'n1',
      conjunction: 'all',
      negated: false,
      source: 'operator',
      pristine: true,
      children: [
        {
          kind: 'group',
          id: 'n2',
          conjunction: 'all',
          negated: false,
          source: 'object',
          pristine: true,
          children: [
            {
              kind: 'rule',
              id: 'n3',
              path: 'kind',
              operatorId: 'is',
              value: 'Component',
            },
            {
              kind: 'rule',
              id: 'n4',
              path: 'spec.type',
              operatorId: 'anyOf',
              value: ['a', 'b'],
            },
          ],
        },
        {
          kind: 'rule',
          id: 'n5',
          path: 'spec.lifecycle',
          operatorId: 'isNot',
          value: 'experimental',
        },
        {
          kind: 'group',
          id: 'n6',
          conjunction: 'any',
          negated: true,
          source: 'operator',
          pristine: true,
          children: [
            { kind: 'rule', id: 'n7', path: 'a', operatorId: 'is', value: 1 },
          ],
        },
        {
          kind: 'raw',
          id: 'n8',
          path: 'spec.type',
          predicate: { 'spec.type': { $regex: 'x' } },
        },
      ],
    });
  });

  it('uses the field schema to pick operators', () => {
    const fields: FilterFieldDefinition[] = [
      { path: 'kind', label: 'Kind', type: 'enum' },
      { path: 'metadata.tags', label: 'Tags', type: 'array' },
      {
        path: 'only',
        label: 'Only',
        type: 'string',
        operators: ['startsWith', 'missing'],
      },
    ];
    const tree = parseFilterEditorTree(
      {
        kind: 'Component',
        'metadata.tags': 'java',
        only: 'x',
        other: 'y',
      },
      { fields },
    );
    expect(tree.children.map(c => [c.kind, (c as any).operatorId])).toEqual([
      ['rule', 'is'],
      ['raw', undefined],
      ['raw', undefined],
      ['rule', 'is'],
    ]);

    const strict = parseFilterEditorTree(
      { kind: 'Component', other: 'y' },
      { fields, allowUnknownFields: false },
    );
    expect(strict.children.map(c => c.kind)).toEqual(['rule', 'raw']);
    expect(serializeFilterEditorTree(strict).predicate).toEqual({
      kind: 'Component',
      other: 'y',
    });
  });

  it('gives the same results as the original predicate', () => {
    const entities: JsonValue[] = [
      {
        kind: 'Component',
        spec: { type: 'service', lifecycle: 'production' },
        metadata: { name: 'team-a', tags: ['java', 'go'] },
      },
      {
        kind: 'Component',
        spec: { type: 'website', lifecycle: 'experimental' },
        metadata: { name: 'b', tags: ['ts'] },
      },
      {
        kind: 'API',
        spec: { type: 'openapi', lifecycle: 'production' },
        metadata: { name: 'team-api' },
      },
      { kind: 'System', metadata: { name: 'sys', tags: [] } },
    ];
    // A small deterministic generator, so failures can be reproduced.
    let seed = 42;
    const random = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    const pick = <T>(items: T[]): T =>
      items[Math.floor(random() * items.length)];
    const leaf = (): FilterPredicate =>
      pick<() => FilterPredicate>([
        () => ({ kind: pick(['Component', 'API', 'component']) }),
        () => ({
          'spec.type': { $in: [pick(['service', 'website']), 'openapi'] },
        }),
        () => ({ 'spec.lifecycle': { $exists: pick([true, false]) } }),
        () => ({ 'metadata.name': { $hasPrefix: pick(['team', 'b']) } }),
        () => ({ 'metadata.tags': { $contains: pick(['java', 'ts']) } }),
        () => ({
          kind: 'Component',
          'spec.lifecycle': pick(['production', 'experimental']),
        }),
      ])();
    const generate = (depth: number): FilterPredicate => {
      const r = random();
      if (depth === 0 || r < 0.4) {
        return leaf();
      }
      const children = Array.from(
        { length: 1 + Math.floor(random() * 3) },
        () => generate(depth - 1),
      );
      if (r < 0.6) {
        return { $not: generate(depth - 1) };
      }
      return r < 0.8 ? { $all: children } : { $any: children };
    };

    for (let i = 0; i < 200; i++) {
      const predicate = generate(3);
      const result = roundTrip(predicate)!;
      for (const entity of entities) {
        expect(evaluateFilterPredicate(result, entity)).toBe(
          evaluateFilterPredicate(predicate, entity),
        );
      }
    }
  });

  it('leaves out incomplete conditions and reports them', () => {
    const tree = parseFilterEditorTree({ kind: 'Component' });
    const withIncomplete = {
      ...tree,
      pristine: false,
      children: [
        ...tree.children,
        { kind: 'rule' as const, id: 'a' },
        { kind: 'rule' as const, id: 'b', path: 'x' },
        { kind: 'rule' as const, id: 'c', path: 'x', operatorId: 'nope' },
        {
          kind: 'rule' as const,
          id: 'd',
          path: 'x',
          operatorId: 'is',
          value: '',
        },
        {
          kind: 'rule' as const,
          id: 'e',
          path: 'x',
          operatorId: 'anyOf',
          value: [],
        },
        {
          kind: 'rule' as const,
          id: 'f',
          path: 'x',
          operatorId: 'matchesItem',
        },
        { kind: 'rule' as const, id: 'g', path: 'x', operatorId: 'exists' },
      ],
    };
    expect(serializeFilterEditorTree(withIncomplete)).toEqual({
      predicate: { $all: [{ kind: 'Component' }, { x: { $exists: true } }] },
      errors: [
        { nodeId: 'a', message: 'Choose a field' },
        { nodeId: 'b', message: 'Choose an operator' },
        { nodeId: 'c', message: 'Choose an operator' },
        { nodeId: 'd', message: 'Enter a value' },
        { nodeId: 'e', message: 'Choose at least one value' },
        { nodeId: 'f', message: 'Enter a condition' },
      ],
    });
  });

  it('drops the original shape of a group when its content is incomplete', () => {
    const tree = parseFilterEditorTree({ $all: [{ a: 1 }, { b: 2 }] });
    (tree.children[1] as any).value = '';
    expect(serializeFilterEditorTree(tree).predicate).toEqual({ a: 1 });

    const nested = parseFilterEditorTree({ $any: [{ a: 1, b: 2 }, { c: 3 }] });
    const inner = nested.children[0] as any;
    inner.children[0].value = '';
    inner.children[1].value = '';
    expect(serializeFilterEditorTree(nested).predicate).toEqual({ c: 3 });

    const object = parseFilterEditorTree({ a: 1, b: 2 });
    (object.children[0] as any).operatorId = 'isNot';
    expect(serializeFilterEditorTree(object).predicate).toEqual({
      $all: [{ $not: { a: 1 } }, { b: 2 }],
    });
  });

  it('only merges object groups whose conditions fit in one object', () => {
    const tree = parseFilterEditorTree({ a: 1, b: 2 });
    tree.children[1] = { kind: 'raw', id: 'x', predicate: 'b' };
    expect(serializeFilterEditorTree(tree).predicate).toEqual({
      $all: [{ a: 1 }, 'b'],
    });
    expect(
      getFilterRuleError({
        kind: 'rule',
        id: 'r',
        path: 'a',
        operatorId: 'is',
        value: 1,
      }),
    ).toBeUndefined();
  });
});
