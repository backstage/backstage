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

import { useCallback, useMemo, useRef, useState } from 'react';
import { FilterPredicate } from '@backstage/filter-predicates';
import {
  addFilterGroup,
  addFilterRule,
  defaultFilterOperators,
  duplicateFilterNode,
  FilterConjunction,
  FilterEditorContext,
  FilterEditorError,
  FilterEditorOperationResult,
  FilterEditorRuleNode,
  FilterEditorTree,
  FilterFieldDefinition,
  FilterOperator,
  findFilterField,
  getFilterOperatorsForField,
  moveFilterNode,
  parseFilterEditorTree,
  reconcileFilterEditorIds,
  removeFilterNode,
  replaceFilterNode,
  serializeFilterEditorTree,
  setFilterGroupConjunction,
  setFilterRuleField,
  setFilterRuleOperator,
  setFilterRuleValue,
  toggleFilterGroupNegated,
  unwrapFilterGroup,
  wrapFilterNodeInGroup,
} from '../core';

/**
 * Options for {@link useFilterPredicateEditor}.
 *
 * @public
 */
export interface UseFilterPredicateEditorOptions {
  /** The current filter, or undefined for no filter. */
  value: FilterPredicate | undefined;
  /** Called with the new filter, or undefined when it has no complete conditions. */
  onChange: (value: FilterPredicate | undefined) => void;
  /** The fields that conditions can use. */
  fields: FilterFieldDefinition[];
  /** Defaults to `defaultFilterOperators`. */
  operators?: FilterOperator[];
  /** The deepest level of groups allowed, counting the root. Defaults to 3. */
  maxDepth?: number;
  /** Defaults to true. */
  allowUnknownFields?: boolean;
  /**
   * Whether picking more than one value switches a single-value operator to
   * its list form, such as "is" to "is any of". Defaults to true.
   */
  autoSwitchArity?: boolean;
  /**
   * `instant` calls `onChange` after every change. `manual` keeps changes
   * until `apply` is called. Defaults to `instant`.
   */
  applyMode?: 'instant' | 'manual';
}

/**
 * Editor operations bound to the editor's state. Each returns the reason when
 * the change isn't allowed, and undefined otherwise.
 *
 * @public
 */
export interface FilterPredicateEditorOperations {
  /** Adds a condition to a group, at the end unless an index is given. */
  addRule(
    groupId: string,
    rule?: Partial<Omit<FilterEditorRuleNode, 'kind' | 'id'>>,
    index?: number,
  ): string | undefined;
  /** Adds a nested group to a group, at the end unless an index is given. Defaults to `all`. */
  addGroup(
    groupId: string,
    conjunction?: FilterConjunction,
    index?: number,
  ): string | undefined;
  /** Removes a condition or group. */
  remove(nodeId: string): string | undefined;
  /** Moves a node into a group, at an index counted after the node is taken out. */
  move(
    nodeId: string,
    targetGroupId: string,
    index: number,
  ): string | undefined;
  /** Puts a node in a new group of its own, in the node's place. Defaults to `all`. */
  wrapInGroup(
    nodeId: string,
    conjunction?: FilterConjunction,
  ): string | undefined;
  /** Replaces a group with its children. */
  unwrapGroup(groupId: string): string | undefined;
  /** Inserts a copy of a node right after it. */
  duplicate(nodeId: string): string | undefined;
  /** Sets whether a group matches all or any of its children. */
  setConjunction(
    groupId: string,
    conjunction: FilterConjunction,
  ): string | undefined;
  /** Wraps a group in `$not`, or removes the `$not`. */
  toggleNegated(groupId: string): string | undefined;
  /** Changes the field of a condition. Resets the operator and value if the operator doesn't apply to the new field. */
  setField(ruleId: string, path: string): string | undefined;
  /** Changes the operator of a condition, keeping the value where it fits. */
  setOperator(ruleId: string, operatorId: string): string | undefined;
  /** Changes the value of a condition. */
  setValue(ruleId: string, value: unknown): string | undefined;
  /** Replaces a node with a predicate, made editable where possible. */
  replace(nodeId: string, predicate: FilterPredicate): string | undefined;
}

/**
 * The state and actions returned by {@link useFilterPredicateEditor}.
 *
 * @public
 */
export interface FilterPredicateEditorState {
  /** The editor tree. */
  tree: FilterEditorTree;
  /** The value the tree currently produces, including changes that haven't been applied. */
  predicate: FilterPredicate | undefined;
  /** The fields that conditions can use. */
  fields: FilterFieldDefinition[];
  /** The operators in use. */
  operators: FilterOperator[];
  /** The deepest level of groups allowed, counting the root. */
  maxDepth: number;
  /** Conditions that are incomplete and left out of the value. */
  errors: FilterEditorError[];
  /** Operations that change the tree. */
  ops: FilterPredicateEditorOperations;
  /** In manual mode, whether there are changes that haven't been applied. */
  isDirty: boolean;
  /** In manual mode, calls `onChange` with the pending changes. */
  apply(): void;
  /** In manual mode, discards pending changes. In instant mode, clears the filter. */
  reset(): void;
  /** Returns the definition of a field, or undefined for an unknown path. */
  getField(path: string): FilterFieldDefinition | undefined;
  /** Returns the operators offered for a path, in order. */
  getOperatorsFor(path: string): FilterOperator[];
}

const key = (predicate: FilterPredicate | undefined) =>
  predicate === undefined ? '' : JSON.stringify(predicate);

/**
 * Holds the editable state of a filter predicate, for building a custom
 * editor user interface.
 *
 * @remarks
 *
 * The hook is controlled: `value` is the source of truth. Changes made
 * through `ops` are reported through `onChange`, right away or when `apply` is
 * called depending on `applyMode`. Incomplete conditions are kept in the tree
 * but left out of the value.
 *
 * @public
 */
export function useFilterPredicateEditor(
  options: UseFilterPredicateEditorOptions,
): FilterPredicateEditorState {
  const {
    value,
    fields,
    operators = defaultFilterOperators,
    maxDepth,
    allowUnknownFields,
    autoSwitchArity,
    applyMode = 'instant',
  } = options;

  const context = useMemo<FilterEditorContext>(
    () => ({
      fields,
      operators,
      maxDepth,
      allowUnknownFields,
      autoSwitchArity,
    }),
    [fields, operators, maxDepth, allowUnknownFields, autoSwitchArity],
  );

  const onChangeRef = useRef(options.onChange);
  onChangeRef.current = options.onChange;

  const [tree, setTree] = useState(() => parseFilterEditorTree(value, context));
  const [valueKey, setValueKey] = useState(() => key(value));
  // Kept in step with the state so that several operations in one event
  // build on each other.
  const treeRef = useRef(tree);

  const serialize = useCallback(
    (t: FilterEditorTree) => serializeFilterEditorTree(t, { operators }),
    [operators],
  );

  // Re-read the tree when the value changes from outside. A value that the
  // tree already produces, such as one this hook just emitted, is left alone.
  const incomingKey = key(value);
  let currentTree = tree;
  if (incomingKey !== valueKey) {
    if (incomingKey !== key(serialize(tree).predicate)) {
      currentTree = reconcileFilterEditorIds(
        parseFilterEditorTree(value, context),
        tree,
      );
      setTree(currentTree);
    }
    setValueKey(incomingKey);
  }
  treeRef.current = currentTree;

  const { predicate, errors } = useMemo(
    () => serialize(currentTree),
    [serialize, currentTree],
  );

  const commit = useCallback(
    (next: FilterEditorTree) => {
      const before = key(serialize(treeRef.current).predicate);
      treeRef.current = next;
      setTree(next);
      if (applyMode === 'instant') {
        const result = serialize(next).predicate;
        if (key(result) !== before) {
          onChangeRef.current(result);
        }
      }
    },
    [applyMode, serialize],
  );

  const ops = useMemo<FilterPredicateEditorOperations>(() => {
    const run = (
      fn: (t: FilterEditorTree) => FilterEditorOperationResult,
    ): string | undefined => {
      const result = fn(treeRef.current);
      if (result.reason) {
        return result.reason;
      }
      commit(result.tree);
      return undefined;
    };
    return {
      addRule: (groupId, rule, index) =>
        run(t => addFilterRule(t, groupId, rule, index)),
      addGroup: (groupId, conjunction, index) =>
        run(t => addFilterGroup(t, groupId, conjunction, index, context)),
      remove: nodeId => run(t => removeFilterNode(t, nodeId)),
      move: (nodeId, targetGroupId, index) =>
        run(t => moveFilterNode(t, nodeId, targetGroupId, index, context)),
      wrapInGroup: (nodeId, conjunction) =>
        run(t => wrapFilterNodeInGroup(t, nodeId, conjunction, context)),
      unwrapGroup: groupId => run(t => unwrapFilterGroup(t, groupId)),
      duplicate: nodeId => run(t => duplicateFilterNode(t, nodeId)),
      setConjunction: (groupId, conjunction) =>
        run(t => setFilterGroupConjunction(t, groupId, conjunction)),
      toggleNegated: groupId => run(t => toggleFilterGroupNegated(t, groupId)),
      setField: (ruleId, path) =>
        run(t => setFilterRuleField(t, ruleId, path, context)),
      setOperator: (ruleId, operatorId) =>
        run(t => setFilterRuleOperator(t, ruleId, operatorId, context)),
      setValue: (ruleId, v) =>
        run(t => setFilterRuleValue(t, ruleId, v, context)),
      replace: (nodeId, p) =>
        run(t => replaceFilterNode(t, nodeId, p, context)),
    };
  }, [commit, context]);

  const apply = useCallback(() => {
    if (applyMode === 'manual') {
      onChangeRef.current(serialize(treeRef.current).predicate);
    }
  }, [applyMode, serialize]);

  const reset = useCallback(() => {
    if (applyMode === 'manual') {
      const next = reconcileFilterEditorIds(
        parseFilterEditorTree(value, context),
        treeRef.current,
      );
      treeRef.current = next;
      setTree(next);
    } else {
      commit(parseFilterEditorTree(undefined, context));
    }
  }, [applyMode, commit, context, value]);

  const getField = useCallback(
    (path: string) => findFilterField(fields, path),
    [fields],
  );
  const getOperatorsFor = useCallback(
    (path: string) =>
      getFilterOperatorsForField(findFilterField(fields, path), operators),
    [fields, operators],
  );

  return {
    tree: currentTree,
    predicate,
    fields,
    operators,
    maxDepth: maxDepth ?? 3,
    errors,
    ops,
    isDirty: applyMode === 'manual' && key(predicate) !== incomingKey,
    apply,
    reset,
    getField,
    getOperatorsFor,
  };
}
