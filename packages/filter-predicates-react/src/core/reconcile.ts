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

import { FilterEditorNode, FilterEditorTree } from './model';

/**
 * Gives the nodes of a freshly parsed tree the ids of the nodes in the same
 * position in a previous tree, so that the user interface keeps focus and
 * state for parts that didn't change.
 *
 * @remarks
 *
 * Nodes match when they are of the same kind at the same position. Nodes
 * without a match get new ids that don't clash with any reused id.
 *
 * @public
 */
export function reconcileFilterEditorIds(
  next: FilterEditorTree,
  previous: FilterEditorTree,
): FilterEditorTree {
  let max = 0;
  const track = (id: string) => {
    const match = /^n(\d+)$/.exec(id);
    if (match) {
      max = Math.max(max, Number(match[1]));
    }
  };
  const visit = (node: FilterEditorNode) => {
    track(node.id);
    if (node.kind === 'group') {
      node.children.forEach(visit);
    }
  };
  visit(previous);

  const unmatched: FilterEditorNode[] = [];
  const reuse = (
    node: FilterEditorNode,
    old: FilterEditorNode | undefined,
  ): FilterEditorNode => {
    const matched = old !== undefined && old.kind === node.kind;
    const result = { ...node, id: matched ? old.id : '' };
    if (!matched) {
      unmatched.push(result);
    }
    if (result.kind === 'group') {
      const oldChildren = matched && old.kind === 'group' ? old.children : [];
      result.children = result.children.map((c, i) => reuse(c, oldChildren[i]));
    }
    return result;
  };
  const tree = reuse(next, previous) as FilterEditorTree;
  for (const node of unmatched) {
    node.id = `n${++max}`;
  }
  return tree;
}
