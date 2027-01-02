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
import { JsonObject, JsonValue } from '@backstage/types';
import {
  FilterEditorGroupNode,
  FilterEditorNode,
  FilterEditorRuleNode,
  FilterEditorTree,
} from './model';
import { defaultFilterOperators, FilterOperator } from './operators';

/**
 * A problem that stops part of an editor tree from being written out.
 *
 * @public
 */
export interface FilterEditorError {
  /** The ID of the incomplete condition. */
  nodeId: string;
  /** Why the condition is incomplete. */
  message: string;
}

/**
 * The result of writing an editor tree back to a predicate.
 *
 * @public
 */
export interface SerializeFilterEditorTreeResult {
  /** The predicate, or undefined when the tree has no complete conditions. */
  predicate: FilterPredicate | undefined;
  /** Conditions that were left out because they're incomplete. */
  errors: FilterEditorError[];
}

/**
 * Checks whether a condition is complete, and returns the reason if it isn't.
 *
 * @public
 */
export function getFilterRuleError(
  rule: FilterEditorRuleNode,
  operators: readonly FilterOperator[] = defaultFilterOperators,
): string | undefined {
  if (!rule.path) {
    return 'Choose a field';
  }
  const operator = operators.find(o => o.id === rule.operatorId);
  if (!operator) {
    return 'Choose an operator';
  }
  const { value } = rule;
  switch (operator.arity) {
    case 1:
      return value === undefined || value === '' ? 'Enter a value' : undefined;
    case 'many':
      return Array.isArray(value) && value.length > 0
        ? undefined
        : 'Choose at least one value';
    case 'predicate':
      return value === undefined ? 'Enter a condition' : undefined;
    default:
      return undefined;
  }
}

function mergeable(items: JsonValue[]): JsonObject | undefined {
  const merged: JsonObject = {};
  for (const item of items) {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      return undefined;
    }
    const keys = Object.keys(item);
    if (
      keys.length !== 1 ||
      keys[0].startsWith('$') ||
      Object.hasOwn(merged, keys[0])
    ) {
      return undefined;
    }
    merged[keys[0]] = item[keys[0]];
  }
  return merged;
}

/**
 * Writes an editor tree back to a filter predicate.
 *
 * @remarks
 *
 * Incomplete conditions are left out and reported in `errors`. Groups that
 * haven't been edited keep the shape they had in the original predicate.
 *
 * @public
 */
export function serializeFilterEditorTree(
  tree: FilterEditorTree,
  options: { operators?: readonly FilterOperator[] } = {},
): SerializeFilterEditorTreeResult {
  const operators = options.operators ?? defaultFilterOperators;
  const errors: FilterEditorError[] = [];

  function emitGroup(
    group: FilterEditorGroupNode,
    isRoot = false,
  ): JsonValue | undefined {
    const items = group.children.flatMap(child => {
      const emitted = emitNode(child);
      return emitted === undefined ? [] : [emitted];
    });
    if (isRoot && items.length === 0) {
      return undefined;
    }
    const key = group.conjunction === 'all' ? '$all' : '$any';
    // Keep the original shape only while the group and its content are intact.
    const intact = group.pristine && items.length === group.children.length;
    let result: JsonValue | undefined;
    // Object groups stay a single object for as long as their conditions fit
    // in one, even after edits.
    const merged =
      group.source === 'object' &&
      group.conjunction === 'all' &&
      items.length > 0
        ? mergeable(items)
        : undefined;
    if (merged) {
      result = merged;
    } else if (intact && group.source === 'operator') {
      result = { [key]: items };
    } else if (items.length === 0) {
      result = undefined;
    } else if (items.length === 1) {
      result = items[0];
    } else {
      result = { [key]: items };
    }
    if (result === undefined || !group.negated) {
      return result;
    }
    return { $not: result };
  }

  function emitNode(node: FilterEditorNode): JsonValue | undefined {
    if (node.kind === 'raw') {
      return node.predicate;
    }
    if (node.kind === 'group') {
      return emitGroup(node);
    }
    const message = getFilterRuleError(node, operators);
    if (message) {
      errors.push({ nodeId: node.id, message });
      return undefined;
    }
    const operator = operators.find(o => o.id === node.operatorId)!;
    return operator.emit(node.path!, node.value) as JsonValue;
  }

  const predicate = emitGroup(tree, true) as FilterPredicate | undefined;
  return { predicate, errors };
}
