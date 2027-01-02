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

import { JsonValue } from '@backstage/types';

/**
 * How the children of a group are combined.
 *
 * @public
 */
export type FilterConjunction = 'all' | 'any';

/**
 * A group of conditions in the editor tree.
 *
 * @public
 */
export interface FilterEditorGroupNode {
  /** Identifies the node as a group. */
  kind: 'group';
  /** The node's ID, unique within the tree. */
  id: string;
  /** Whether all children must match, or any one of them. */
  conjunction: FilterConjunction;
  /** Whether the group is wrapped in `$not`. */
  negated: boolean;
  /** The conditions, groups and raw nodes in the group, in order. */
  children: FilterEditorNode[];
  /**
   * Where the group came from: an explicit `$all` or `$any` operator, an
   * object with several keys, or a root that was added by the editor.
   */
  source: 'operator' | 'object' | 'implicit';
  /**
   * True until the group's own children, conjunction or negation are edited.
   * Unedited groups are written back in their original shape.
   */
  pristine: boolean;
}

/**
 * A single condition: a field, an operator and a value.
 *
 * @public
 */
export interface FilterEditorRuleNode {
  /** Identifies the node as a condition. */
  kind: 'rule';
  /** The node's ID, unique within the tree. */
  id: string;
  /** The field path, or undefined until a field is picked. */
  path?: string;
  /** The ID of the operator, or undefined until one is picked. */
  operatorId?: string;
  /** The value for the operator, or undefined if none is entered yet. */
  value?: unknown;
}

/**
 * Part of a predicate that the editor can't represent, kept as-is.
 *
 * @public
 */
export interface FilterEditorRawNode {
  /** Identifies the node as a raw predicate. */
  kind: 'raw';
  /** The node's ID, unique within the tree. */
  id: string;
  /** The path the predicate applies to, if it applies to a single path. */
  path?: string;
  /** The predicate exactly as it was given. */
  predicate: JsonValue;
}

/**
 * Any node in the editor tree.
 *
 * @public
 */
export type FilterEditorNode =
  | FilterEditorGroupNode
  | FilterEditorRuleNode
  | FilterEditorRawNode;

/**
 * The editable form of a filter predicate. The root is always a group.
 *
 * @public
 */
export type FilterEditorTree = FilterEditorGroupNode;
