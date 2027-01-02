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
import {
  FilterConjunction,
  FilterEditorGroupNode,
  FilterEditorNode,
  FilterEditorRuleNode,
  FilterEditorTree,
} from './model';
import {
  defaultFilterOperators,
  FilterOperator,
  getFilterOperatorsForField,
} from './operators';
import { parseFilterEditorTree } from './parse';
import { FilterFieldDefinition, findFilterField } from './schema';

/**
 * Settings that editor operations depend on.
 *
 * @public
 */
export interface FilterEditorContext {
  /** The known fields, used to pick the operators offered for each path. */
  fields?: readonly FilterFieldDefinition[];
  /** The operators to use. Defaults to the built-in operators. */
  operators?: readonly FilterOperator[];
  /** The deepest level of groups allowed, counting the root. Defaults to 3. */
  maxDepth?: number;
  /**
   * Whether picking more than one value switches "is" to "is any of", and
   * "is not" to "is none of". Defaults to true.
   */
  autoSwitchArity?: boolean;
  /** Whether conditions on paths that aren't in `fields` stay editable when a predicate is read in. Defaults to true. */
  allowUnknownFields?: boolean;
}

/**
 * The result of an editor operation. When the operation isn't allowed, the
 * tree is returned unchanged with the reason.
 *
 * @public
 */
export interface FilterEditorOperationResult {
  /** The new tree, or the original tree when the operation isn't allowed. */
  tree: FilterEditorTree;
  /** Why the operation isn't allowed, or undefined when it succeeded. */
  reason?: string;
}

const DEFAULT_MAX_DEPTH = 3;

function createIdGenerator(tree: FilterEditorTree): () => string {
  let max = 0;
  const visit = (node: FilterEditorNode) => {
    const match = /^n(\d+)$/.exec(node.id);
    if (match) {
      max = Math.max(max, Number(match[1]));
    }
    if (node.kind === 'group') {
      node.children.forEach(visit);
    }
  };
  visit(tree);
  return () => `n${++max}`;
}

/**
 * Finds a node by id.
 *
 * @public
 */
export function findFilterEditorNode(
  tree: FilterEditorTree,
  id: string,
): FilterEditorNode | undefined {
  if (tree.id === id) {
    return tree;
  }
  for (const child of tree.children) {
    if (child.id === id) {
      return child;
    }
    if (child.kind === 'group') {
      const found = findFilterEditorNode(child, id);
      if (found) {
        return found;
      }
    }
  }
  return undefined;
}

/** Returns the chain of groups from the root down to the parent of a node. */
function findAncestors(
  group: FilterEditorGroupNode,
  id: string,
): FilterEditorGroupNode[] | undefined {
  for (const child of group.children) {
    if (child.id === id) {
      return [group];
    }
    if (child.kind === 'group') {
      const path = findAncestors(child, id);
      if (path) {
        return [group, ...path];
      }
    }
  }
  return undefined;
}

/** The number of group levels in a node, counting itself. */
function groupHeight(node: FilterEditorNode): number {
  if (node.kind !== 'group') {
    return 0;
  }
  return 1 + Math.max(0, ...node.children.map(groupHeight));
}

/** The level of a group, where the root is level 1. */
function groupLevel(tree: FilterEditorTree, groupId: string): number {
  return (findAncestors(tree, groupId)?.length ?? 0) + 1;
}

function mapNode(
  node: FilterEditorNode,
  id: string,
  fn: (node: FilterEditorNode) => FilterEditorNode,
): FilterEditorNode {
  if (node.id === id) {
    return fn(node);
  }
  if (node.kind !== 'group') {
    return node;
  }
  const children = node.children.map(child => mapNode(child, id, fn));
  return children.some((child, i) => child !== node.children[i])
    ? { ...node, children }
    : node;
}

function mapGroup(
  tree: FilterEditorTree,
  id: string,
  fn: (group: FilterEditorGroupNode) => FilterEditorGroupNode,
): FilterEditorTree {
  // Callers check that the id belongs to a group.
  return mapNode(tree, id, n =>
    fn(n as FilterEditorGroupNode),
  ) as FilterEditorTree;
}

function editChildren(
  tree: FilterEditorTree,
  groupId: string,
  fn: (children: FilterEditorNode[]) => FilterEditorNode[],
): FilterEditorTree {
  return mapGroup(tree, groupId, group => ({
    ...group,
    pristine: false,
    children: fn(group.children),
  }));
}

function insertAt<T>(list: T[], item: T, index?: number): T[] {
  const at = index === undefined ? list.length : clamp(index, 0, list.length);
  return [...list.slice(0, at), item, ...list.slice(at)];
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function withNewIds(
  node: FilterEditorNode,
  nextId: () => string,
): FilterEditorNode {
  if (node.kind === 'group') {
    return {
      ...node,
      id: nextId(),
      children: node.children.map(c => withNewIds(c, nextId)),
    };
  }
  return { ...node, id: nextId() };
}

function unchanged(
  tree: FilterEditorTree,
  reason: string,
): FilterEditorOperationResult {
  return { tree, reason };
}

function getGroup(tree: FilterEditorTree, id: string) {
  const node = findFilterEditorNode(tree, id);
  return node?.kind === 'group' ? node : undefined;
}

function getRule(tree: FilterEditorTree, id: string) {
  const node = findFilterEditorNode(tree, id);
  return node?.kind === 'rule' ? node : undefined;
}

/**
 * Adds a condition to a group.
 *
 * @public
 */
export function addFilterRule(
  tree: FilterEditorTree,
  groupId: string,
  rule: Partial<Omit<FilterEditorRuleNode, 'kind' | 'id'>> = {},
  index?: number,
): FilterEditorOperationResult {
  if (!getGroup(tree, groupId)) {
    return unchanged(tree, 'Group not found');
  }
  const node: FilterEditorRuleNode = {
    ...rule,
    kind: 'rule',
    id: createIdGenerator(tree)(),
  };
  return {
    tree: editChildren(tree, groupId, c => insertAt(c, node, index)),
  };
}

/**
 * Adds a group, with one empty condition, to a group.
 *
 * @public
 */
export function addFilterGroup(
  tree: FilterEditorTree,
  groupId: string,
  conjunction: FilterConjunction = 'all',
  index?: number,
  context: FilterEditorContext = {},
): FilterEditorOperationResult {
  if (!getGroup(tree, groupId)) {
    return unchanged(tree, 'Group not found');
  }
  const maxDepth = context.maxDepth ?? DEFAULT_MAX_DEPTH;
  if (groupLevel(tree, groupId) + 1 > maxDepth) {
    return unchanged(tree, `Groups can't be nested more than ${maxDepth} deep`);
  }
  const nextId = createIdGenerator(tree);
  const group: FilterEditorGroupNode = {
    kind: 'group',
    id: nextId(),
    conjunction,
    negated: false,
    source: 'operator',
    pristine: false,
    children: [{ kind: 'rule', id: nextId() }],
  };
  return {
    tree: editChildren(tree, groupId, c => insertAt(c, group, index)),
  };
}

/**
 * Removes a node.
 *
 * @public
 */
export function removeFilterNode(
  tree: FilterEditorTree,
  nodeId: string,
): FilterEditorOperationResult {
  const parent = findAncestors(tree, nodeId)?.at(-1);
  if (!parent) {
    return unchanged(tree, 'Node not found');
  }
  return {
    tree: editChildren(tree, parent.id, c => c.filter(n => n.id !== nodeId)),
  };
}

/**
 * Moves a node into a group, at an index in that group's children as they are
 * after the node is taken out.
 *
 * @public
 */
export function moveFilterNode(
  tree: FilterEditorTree,
  nodeId: string,
  targetGroupId: string,
  index: number,
  context: FilterEditorContext = {},
): FilterEditorOperationResult {
  const ancestors = findAncestors(tree, nodeId);
  const node = findFilterEditorNode(tree, nodeId);
  if (!ancestors || !node) {
    return unchanged(tree, 'Node not found');
  }
  if (!getGroup(tree, targetGroupId)) {
    return unchanged(tree, 'Group not found');
  }
  if (
    targetGroupId === nodeId ||
    (node.kind === 'group' && findFilterEditorNode(node, targetGroupId))
  ) {
    return unchanged(tree, "A group can't be moved into itself");
  }
  const maxDepth = context.maxDepth ?? DEFAULT_MAX_DEPTH;
  if (groupLevel(tree, targetGroupId) + groupHeight(node) > maxDepth) {
    return unchanged(tree, `Groups can't be nested more than ${maxDepth} deep`);
  }
  const without = editChildren(tree, ancestors.at(-1)!.id, c =>
    c.filter(n => n.id !== nodeId),
  );
  return {
    tree: editChildren(without, targetGroupId, c => insertAt(c, node, index)),
  };
}

/**
 * Puts a node in a new group of its own, in the node's place.
 *
 * @public
 */
export function wrapFilterNodeInGroup(
  tree: FilterEditorTree,
  nodeId: string,
  conjunction: FilterConjunction = 'all',
  context: FilterEditorContext = {},
): FilterEditorOperationResult {
  const parent = findAncestors(tree, nodeId)?.at(-1);
  const node = findFilterEditorNode(tree, nodeId);
  if (!parent || !node) {
    return unchanged(tree, 'Node not found');
  }
  const maxDepth = context.maxDepth ?? DEFAULT_MAX_DEPTH;
  if (groupLevel(tree, parent.id) + 1 + groupHeight(node) > maxDepth) {
    return unchanged(tree, `Groups can't be nested more than ${maxDepth} deep`);
  }
  const group: FilterEditorGroupNode = {
    kind: 'group',
    id: createIdGenerator(tree)(),
    conjunction,
    negated: false,
    source: 'operator',
    pristine: false,
    children: [node],
  };
  return {
    tree: editChildren(tree, parent.id, c =>
      c.map(n => (n.id === nodeId ? group : n)),
    ),
  };
}

/**
 * Replaces a group with its children.
 *
 * @public
 */
export function unwrapFilterGroup(
  tree: FilterEditorTree,
  groupId: string,
): FilterEditorOperationResult {
  const parent = findAncestors(tree, groupId)?.at(-1);
  const group = getGroup(tree, groupId);
  if (!parent || !group) {
    return unchanged(tree, 'Group not found');
  }
  if (group.negated) {
    return unchanged(tree, "A negated group can't be ungrouped");
  }
  return {
    tree: editChildren(tree, parent.id, c =>
      c.flatMap(n => (n.id === groupId ? group.children : [n])),
    ),
  };
}

/**
 * Inserts a copy of a node right after it.
 *
 * @public
 */
export function duplicateFilterNode(
  tree: FilterEditorTree,
  nodeId: string,
): FilterEditorOperationResult {
  const parent = findAncestors(tree, nodeId)?.at(-1);
  const node = findFilterEditorNode(tree, nodeId);
  if (!parent || !node) {
    return unchanged(tree, 'Node not found');
  }
  const copy = withNewIds(node, createIdGenerator(tree));
  return {
    tree: editChildren(tree, parent.id, c =>
      c.flatMap(n => (n.id === nodeId ? [n, copy] : [n])),
    ),
  };
}

/**
 * Changes how a group combines its children.
 *
 * @public
 */
export function setFilterGroupConjunction(
  tree: FilterEditorTree,
  groupId: string,
  conjunction: FilterConjunction,
): FilterEditorOperationResult {
  if (!getGroup(tree, groupId)) {
    return unchanged(tree, 'Group not found');
  }
  return {
    tree: mapGroup(tree, groupId, g => ({
      ...g,
      conjunction,
      pristine: false,
    })),
  };
}

/**
 * Turns negation of a group on or off.
 *
 * @public
 */
export function toggleFilterGroupNegated(
  tree: FilterEditorTree,
  groupId: string,
): FilterEditorOperationResult {
  if (!getGroup(tree, groupId)) {
    return unchanged(tree, 'Group not found');
  }
  return {
    tree: mapGroup(tree, groupId, g => ({
      ...g,
      negated: !g.negated,
      pristine: false,
    })),
  };
}

function updateRule(
  tree: FilterEditorTree,
  ruleId: string,
  fn: (rule: FilterEditorRuleNode) => FilterEditorRuleNode,
): FilterEditorOperationResult {
  if (!getRule(tree, ruleId)) {
    return unchanged(tree, 'Condition not found');
  }
  return {
    tree: mapNode(tree, ruleId, n =>
      fn(n as FilterEditorRuleNode),
    ) as FilterEditorTree,
  };
}

function convertValue(
  value: unknown,
  from: FilterOperator | undefined,
  to: FilterOperator,
): unknown {
  if (!from || to.arity === 0) {
    return undefined;
  }
  if (from.arity === to.arity) {
    return value;
  }
  if (from.arity === 1 && to.arity === 'many') {
    return value === undefined || value === '' ? undefined : [value];
  }
  if (from.arity === 'many' && to.arity === 1) {
    return Array.isArray(value) && value.length === 1 ? value[0] : undefined;
  }
  return undefined;
}

/**
 * Changes the field of a condition. The operator and value are kept when they
 * still apply to the new field, and reset otherwise.
 *
 * @public
 */
export function setFilterRuleField(
  tree: FilterEditorTree,
  ruleId: string,
  path: string,
  context: FilterEditorContext = {},
): FilterEditorOperationResult {
  const operators = context.operators ?? defaultFilterOperators;
  return updateRule(tree, ruleId, rule => {
    const allowed = getFilterOperatorsForField(
      findFilterField(context.fields, path),
      operators,
    );
    if (allowed.some(o => o.id === rule.operatorId)) {
      return { ...rule, path };
    }
    return { ...rule, path, operatorId: allowed[0]?.id, value: undefined };
  });
}

/**
 * Changes the operator of a condition, keeping the value where it fits.
 *
 * @public
 */
export function setFilterRuleOperator(
  tree: FilterEditorTree,
  ruleId: string,
  operatorId: string,
  context: FilterEditorContext = {},
): FilterEditorOperationResult {
  const operators = context.operators ?? defaultFilterOperators;
  const to = operators.find(o => o.id === operatorId);
  if (!to) {
    return unchanged(tree, 'Operator not found');
  }
  return updateRule(tree, ruleId, rule => {
    const from = operators.find(o => o.id === rule.operatorId);
    return { ...rule, operatorId, value: convertValue(rule.value, from, to) };
  });
}

/**
 * Changes the value of a condition.
 *
 * @remarks
 *
 * Unless `autoSwitchArity` is false, giving a single-value operator a list of
 * values switches it to its list form. A list operator keeps its operator
 * even with a single value, since the user picked it on purpose.
 *
 * @public
 */
export function setFilterRuleValue(
  tree: FilterEditorTree,
  ruleId: string,
  value: unknown,
  context: FilterEditorContext = {},
): FilterEditorOperationResult {
  const operators = context.operators ?? defaultFilterOperators;
  const autoSwitch = context.autoSwitchArity ?? true;
  return updateRule(tree, ruleId, rule => {
    const operator = operators.find(o => o.id === rule.operatorId);
    if (!autoSwitch || !operator || !Array.isArray(value)) {
      return { ...rule, value };
    }
    if (operator.listForm) {
      if (value.length > 1) {
        return { ...rule, operatorId: operator.listForm, value };
      }
      return { ...rule, value: value[0] };
    }
    return { ...rule, value };
  });
}

/**
 * Replaces a node with the given predicate. The predicate is made editable
 * where possible.
 *
 * @public
 */
export function replaceFilterNode(
  tree: FilterEditorTree,
  nodeId: string,
  predicate: FilterPredicate,
  context: FilterEditorContext = {},
): FilterEditorOperationResult {
  if (!findAncestors(tree, nodeId)) {
    return unchanged(tree, 'Node not found');
  }
  const parsed = parseFilterEditorTree(predicate, context);
  const replacement =
    parsed.source === 'implicit' && parsed.children.length === 1
      ? parsed.children[0]
      : parsed;
  const node = withNewIds(replacement, createIdGenerator(tree));
  return {
    tree: mapNode(tree, nodeId, () => node) as FilterEditorTree,
  };
}
