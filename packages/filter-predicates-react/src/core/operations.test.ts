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
import { FilterEditorGroupNode, FilterEditorTree } from './model';
import {
  addFilterGroup,
  addFilterRule,
  duplicateFilterNode,
  findFilterEditorNode,
  moveFilterNode,
  removeFilterNode,
  replaceFilterNode,
  setFilterGroupConjunction,
  setFilterRuleField,
  setFilterRuleOperator,
  setFilterRuleValue,
  toggleFilterGroupNegated,
  unwrapFilterGroup,
  wrapFilterNodeInGroup,
} from './operations';
import { createFilterOperator, defaultFilterOperators } from './operators';
import { parseFilterEditorTree } from './parse';
import { FilterFieldDefinition } from './schema';
import { serializeFilterEditorTree } from './serialize';

const out = (tree: FilterEditorTree) =>
  serializeFilterEditorTree(tree).predicate;

// root(n1, all) [ n2 kind, g n3 (any) [ n4 a, n5 b ], n6 lifecycle ]
const base = () =>
  parseFilterEditorTree({
    $all: [
      { kind: 'Component' },
      { $any: [{ 'spec.type': 'a' }, { 'spec.type': 'b' }] },
      { 'spec.lifecycle': 'production' },
    ],
  });

const fields: FilterFieldDefinition[] = [
  { path: 'kind', label: 'Kind', type: 'enum' },
  { path: 'name', label: 'Name', type: 'string' },
  { path: 'tags', label: 'Tags', type: 'array' },
];

describe('operations', () => {
  it('adds, removes and duplicates nodes', () => {
    let { tree } = addFilterRule(base(), 'n3', {
      path: 'spec.type',
      operatorId: 'is',
      value: 'c',
    });
    expect(out(tree)).toEqual({
      $all: [
        { kind: 'Component' },
        {
          $any: [
            { 'spec.type': 'a' },
            { 'spec.type': 'b' },
            { 'spec.type': 'c' },
          ],
        },
        { 'spec.lifecycle': 'production' },
      ],
    });
    expect(findFilterEditorNode(tree, 'n7')).toMatchObject({
      path: 'spec.type',
    });

    tree = addFilterRule(tree, 'n1', undefined, 0).tree;
    expect(tree.children[0]).toEqual({ kind: 'rule', id: 'n8' });

    tree = removeFilterNode(tree, 'n8').tree;
    tree = removeFilterNode(tree, 'n4').tree;
    tree = removeFilterNode(tree, 'n7').tree;
    // A group left with one condition is written as that condition.
    expect(out(tree)).toEqual({
      $all: [
        { kind: 'Component' },
        { 'spec.type': 'b' },
        { 'spec.lifecycle': 'production' },
      ],
    });

    tree = duplicateFilterNode(base(), 'n3').tree;
    const copy = tree.children[2] as FilterEditorGroupNode;
    expect(copy.id).toBe('n7');
    expect(copy.children.map(c => c.id)).toEqual(['n8', 'n9']);
    expect(duplicateFilterNode(base(), 'n2').tree.children[1].id).toBe('n7');

    const missing = base();
    expect(addFilterRule(missing, 'n2')).toEqual({
      tree: missing,
      reason: 'Group not found',
    });
    expect(removeFilterNode(missing, 'n1')).toEqual({
      tree: missing,
      reason: 'Node not found',
    });
    expect(duplicateFilterNode(missing, 'zz').reason).toBe('Node not found');
  });

  it('adds and wraps groups within the depth limit', () => {
    let { tree } = addFilterGroup(base(), 'n3', 'any', 0);
    const added = tree.children[1] as FilterEditorGroupNode;
    expect(added.children[0]).toMatchObject({
      kind: 'group',
      conjunction: 'any',
      pristine: false,
    });
    expect(out(tree)).toEqual(out(base()));

    expect(addFilterGroup(tree, 'n7').reason).toBe(
      "Groups can't be nested more than 3 deep",
    );
    expect(
      addFilterGroup(tree, 'n7', 'all', undefined, { maxDepth: 4 }).reason,
    ).toBeUndefined();
    expect(addFilterGroup(tree, 'n2').reason).toBe('Group not found');

    tree = wrapFilterNodeInGroup(base(), 'n2', 'any').tree;
    expect(out(tree)).toEqual(out(base()));
    expect(tree.children[0]).toMatchObject({
      kind: 'group',
      conjunction: 'any',
      children: [{ id: 'n2' }],
    });
    expect(wrapFilterNodeInGroup(base(), 'n4').tree).not.toBe(undefined);
    expect(
      wrapFilterNodeInGroup(base(), 'n3', 'all', { maxDepth: 2 }).reason,
    ).toBe("Groups can't be nested more than 2 deep");
    expect(wrapFilterNodeInGroup(base(), 'n1').reason).toBe('Node not found');
  });

  it('moves nodes', () => {
    let { tree } = moveFilterNode(base(), 'n6', 'n3', 0);
    expect(out(tree)).toEqual({
      $all: [
        { kind: 'Component' },
        {
          $any: [
            { 'spec.lifecycle': 'production' },
            { 'spec.type': 'a' },
            { 'spec.type': 'b' },
          ],
        },
      ],
    });
    tree = moveFilterNode(base(), 'n2', 'n1', 5).tree;
    expect(tree.children.map(c => c.id)).toEqual(['n3', 'n6', 'n2']);

    const b = base();
    expect(moveFilterNode(b, 'n3', 'n3', 0).reason).toBe(
      "A group can't be moved into itself",
    );
    expect(moveFilterNode(b, 'zz', 'n3', 0).reason).toBe('Node not found');
    expect(moveFilterNode(b, 'n2', 'n4', 0).reason).toBe('Group not found');
    const deep = addFilterGroup(b, 'n3').tree; // n7 at level 3
    expect(moveFilterNode(deep, 'n3', 'n7', 0).reason).toBe(
      "A group can't be moved into itself",
    );
    const sibling = addFilterGroup(deep, 'n1').tree; // n9 at level 2
    expect(moveFilterNode(sibling, 'n3', 'n9', 0).reason).toBe(
      "Groups can't be nested more than 3 deep",
    );
  });

  it('unwraps groups and changes group settings', () => {
    let { tree } = unwrapFilterGroup(base(), 'n3');
    expect(tree.children.map(c => c.id)).toEqual(['n2', 'n4', 'n5', 'n6']);
    expect(unwrapFilterGroup(base(), 'n1').reason).toBe('Group not found');
    const negated = toggleFilterGroupNegated(base(), 'n3').tree;
    expect(unwrapFilterGroup(negated, 'n3').reason).toBe(
      "A negated group can't be ungrouped",
    );
    expect(out(negated)).toEqual({
      $all: [
        { kind: 'Component' },
        { $not: { $any: [{ 'spec.type': 'a' }, { 'spec.type': 'b' }] } },
        { 'spec.lifecycle': 'production' },
      ],
    });

    tree = setFilterGroupConjunction(base(), 'n1', 'any').tree;
    expect(Object.keys(out(tree)!)).toEqual(['$any']);
    expect(setFilterGroupConjunction(base(), 'n2', 'any').reason).toBe(
      'Group not found',
    );
    expect(toggleFilterGroupNegated(base(), 'n2').reason).toBe(
      'Group not found',
    );

    // Object groups stay one object while they can, and use $any or $all otherwise.
    const object = parseFilterEditorTree({ a: 1, b: 2 });
    expect(
      out(
        addFilterRule(object, 'n1', { path: 'c', operatorId: 'is', value: 3 })
          .tree,
      ),
    ).toEqual({ a: 1, b: 2, c: 3 });
    expect(out(setFilterGroupConjunction(object, 'n1', 'any').tree)).toEqual({
      $any: [{ a: 1 }, { b: 2 }],
    });
    expect(
      out(
        addFilterRule(object, 'n1', { path: 'a', operatorId: 'is', value: 3 })
          .tree,
      ),
    ).toEqual({
      $all: [{ a: 1 }, { b: 2 }, { a: 3 }],
    });
    // An implicit root with several children is written as $all.
    const single = addFilterRule(parseFilterEditorTree({ a: 1 }), 'root', {
      path: 'b',
      operatorId: 'is',
      value: 2,
    }).tree;
    expect(out(single)).toEqual({ $all: [{ a: 1 }, { b: 2 }] });
  });

  it('keeps untouched parts of the tree', () => {
    const before = base();
    const after = setFilterRuleValue(before, 'n6', 'experimental').tree;
    expect(after.children[1]).toBe(before.children[1]);
    expect(after.children[2]).toMatchObject({ value: 'experimental' });
  });

  it('changes the field of a condition', () => {
    const tree = addFilterRule(parseFilterEditorTree(undefined), 'root').tree;
    let next = setFilterRuleField(tree, 'n1', 'name', { fields }).tree;
    expect(next.children[0]).toEqual({
      kind: 'rule',
      id: 'n1',
      path: 'name',
      operatorId: 'is',
      value: undefined,
    });
    next = setFilterRuleValue(next, 'n1', 'x').tree;
    // "is" still applies to an enum, so the value is kept.
    next = setFilterRuleField(next, 'n1', 'kind', { fields }).tree;
    expect(next.children[0]).toMatchObject({ operatorId: 'is', value: 'x' });
    next = setFilterRuleField(next, 'n1', 'tags', { fields }).tree;
    expect(next.children[0]).toMatchObject({
      operatorId: 'exists',
      value: undefined,
    });
    next = setFilterRuleField(next, 'n1', 'whatever').tree;
    expect(next.children[0]).toMatchObject({
      path: 'whatever',
      operatorId: 'exists',
    });
    expect(setFilterRuleField(tree, 'root', 'x').reason).toBe(
      'Condition not found',
    );
  });

  it('changes the operator of a condition, keeping values that fit', () => {
    const tree = parseFilterEditorTree({ a: 'x' });
    const op = (t: FilterEditorTree, id: string) =>
      setFilterRuleOperator(t, 'n1', id).tree;
    const value = (t: FilterEditorTree) => (t.children[0] as any).value;

    expect(value(op(tree, 'anyOf'))).toEqual(['x']);
    expect(value(op(tree, 'startsWith'))).toBe('x');
    expect(value(op(tree, 'exists'))).toBeUndefined();
    expect(value(op(tree, 'matchesItem'))).toBeUndefined();
    expect(value(op(op(tree, 'anyOf'), 'is'))).toBe('x');
    expect(
      value(
        op(setFilterRuleValue(op(tree, 'anyOf'), 'n1', ['x', 'y']).tree, 'is'),
      ),
    ).toBeUndefined();
    expect(
      value(op(setFilterRuleValue(tree, 'n1', '').tree, 'anyOf')),
    ).toBeUndefined();
    expect(value(op(op(tree, 'exists'), 'is'))).toBeUndefined();
    const empty = addFilterRule(parseFilterEditorTree(undefined), 'root', {
      path: 'a',
    }).tree;
    expect(
      value(setFilterRuleOperator(empty, 'n1', 'is', {}).tree),
    ).toBeUndefined();
    expect(setFilterRuleOperator(tree, 'n1', 'nope').reason).toBe(
      'Operator not found',
    );
  });

  it('switches single operators to their list form as values are added', () => {
    const tree = parseFilterEditorTree({ $not: { a: 'x' } });
    const rule = (t: FilterEditorTree) => t.children[0] as any;
    let next = setFilterRuleValue(tree, 'n1', ['x', 'y']).tree;
    expect(rule(next)).toMatchObject({
      operatorId: 'noneOf',
      value: ['x', 'y'],
    });
    expect(out(next)).toEqual({ $not: { a: { $in: ['x', 'y'] } } });
    // A list operator chosen by the user keeps its operator with one value
    next = setFilterRuleValue(next, 'n1', ['y']).tree;
    expect(rule(next)).toMatchObject({ operatorId: 'noneOf', value: ['y'] });
    expect(out(next)).toEqual({ $not: { a: { $in: ['y'] } } });
    expect(rule(setFilterRuleValue(tree, 'n1', ['z']).tree)).toMatchObject({
      operatorId: 'isNot',
      value: 'z',
    });

    const tags = parseFilterEditorTree({ t: { $contains: 'a' } });
    expect(rule(setFilterRuleValue(tags, 'n1', ['a']).tree)).toMatchObject({
      operatorId: 'includes',
      value: ['a'],
    });
    const off = setFilterRuleValue(tree, 'n1', ['x', 'y'], {
      autoSwitchArity: false,
    }).tree;
    expect(rule(off)).toMatchObject({ operatorId: 'isNot', value: ['x', 'y'] });
    const noOperator = addFilterRule(tree, 'root').tree;
    expect(rule({ ...noOperator, children: [noOperator.children[1]] })).toEqual(
      { kind: 'rule', id: 'n2' },
    );
    expect(
      setFilterRuleValue(noOperator, 'n2', ['a']).tree.children[1],
    ).toMatchObject({ value: ['a'] });
  });

  it('replaces a node with a new predicate', () => {
    const tree = parseFilterEditorTree({
      $all: [{ a: { $regex: 'x' } }, { b: 1 }],
    } as unknown as FilterPredicate);
    let next = replaceFilterNode(tree, 'n2', { a: { $hasPrefix: 'x' } }).tree;
    expect(next.children[0]).toEqual({
      kind: 'rule',
      id: 'n4',
      path: 'a',
      operatorId: 'startsWith',
      value: 'x',
    });
    next = replaceFilterNode(tree, 'n2', { $any: [{ c: 1 }, { d: 2 }] }).tree;
    expect(next.children[0]).toMatchObject({
      kind: 'group',
      id: 'n4',
      children: [{ id: 'n5' }, { id: 'n6' }],
    });
    expect(out(next)).toEqual({
      $all: [{ $any: [{ c: 1 }, { d: 2 }] }, { b: 1 }],
    });
    expect(replaceFilterNode(tree, 'n1', {} as FilterPredicate).reason).toBe(
      'Node not found',
    );
  });

  it('writes "includes all of" as one condition per value', () => {
    let tree = addFilterRule(parseFilterEditorTree(undefined), 'root', {
      path: 'tags',
      operatorId: 'includesAll',
      value: ['a'],
    }).tree;
    expect(out(tree)).toEqual({ tags: { $contains: 'a' } });
    tree = setFilterRuleValue(tree, 'n1', ['a', 'b']).tree;
    expect(out(tree)).toEqual({
      $all: [{ tags: { $contains: 'a' } }, { tags: { $contains: 'b' } }],
    });
  });

  it('supports custom operators', () => {
    const matches = createFilterOperator<string>({
      id: 'matches',
      label: 'matches',
      arity: 1,
      appliesTo: ['string'],
      match: v =>
        typeof v === 'object' &&
        v !== null &&
        !Array.isArray(v) &&
        typeof v.$regex === 'string'
          ? { value: v.$regex }
          : undefined,
      emit: (path, v) =>
        ({ [path]: { $regex: v } } as unknown as FilterPredicate),
    });
    const operators = [...defaultFilterOperators, matches as any];
    const tree = parseFilterEditorTree({ name: { $regex: '^a' } } as any, {
      operators,
    });
    expect(tree.children[0]).toMatchObject({
      operatorId: 'matches',
      value: '^a',
    });
    expect(serializeFilterEditorTree(tree, { operators }).predicate).toEqual({
      name: { $regex: '^a' },
    });
  });
});
