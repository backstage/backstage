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
  FilterEditorTree,
} from './model';
import {
  defaultFilterOperators,
  FilterOperator,
  getFilterOperatorsForField,
} from './operators';
import { FilterFieldDefinition, findFilterField } from './schema';

/**
 * Options for reading a predicate into an editor tree.
 *
 * @public
 */
export interface ParseFilterEditorTreeOptions {
  /** The known fields. See `allowUnknownFields` for paths that aren't listed. */
  fields?: readonly FilterFieldDefinition[];
  /** The operators to recognize. Defaults to the built-in operators. */
  operators?: readonly FilterOperator[];
  /**
   * Whether conditions on paths that aren't in `fields` become editable
   * conditions. When false, they're kept as-is but can't be edited. Defaults
   * to true.
   */
  allowUnknownFields?: boolean;
}

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Reads a filter predicate into an editor tree.
 *
 * @public
 */
export function parseFilterEditorTree(
  predicate: FilterPredicate | undefined,
  options: ParseFilterEditorTreeOptions = {},
): FilterEditorTree {
  const operators = options.operators ?? defaultFilterOperators;
  const allowUnknownFields = options.allowUnknownFields ?? true;
  let counter = 0;
  const nextId = () => `n${++counter}`;

  function parsePathValue(path: string, value: JsonValue): FilterEditorNode {
    const field = findFilterField(options.fields, path);
    if (field || allowUnknownFields) {
      for (const operator of getFilterOperatorsForField(field, operators)) {
        const match = operator.match?.(value, field);
        if (match) {
          return {
            kind: 'rule',
            id: nextId(),
            path,
            operatorId: operator.id,
            value: match.value,
          };
        }
      }
    }
    return { kind: 'raw', id: nextId(), path, predicate: { [path]: value } };
  }

  function parseNegation(inner: JsonValue): FilterEditorNode | undefined {
    const node = parseNode(inner);
    if (node.kind === 'rule') {
      const field = findFilterField(options.fields, node.path);
      const negated = getFilterOperatorsForField(field, operators).find(
        o => o.negates === node.operatorId,
      );
      return negated && { ...node, operatorId: negated.id };
    }
    if (node.kind === 'group' && !node.negated) {
      return { ...node, negated: true };
    }
    return undefined;
  }

  function parseNode(input: JsonValue): FilterEditorNode {
    const raw = (): FilterEditorNode => ({
      kind: 'raw',
      id: nextId(),
      predicate: input,
    });
    if (!isObject(input)) {
      return raw();
    }
    const keys = Object.keys(input);
    if (keys.length === 0) {
      return raw();
    }
    if (keys.length === 1) {
      const [key] = keys;
      const value = input[key]!;
      if ((key === '$all' || key === '$any') && Array.isArray(value)) {
        return {
          kind: 'group',
          id: nextId(),
          conjunction: key === '$all' ? 'all' : 'any',
          negated: false,
          source: 'operator',
          pristine: true,
          children: value.map(parseNode),
        };
      }
      if (key === '$not') {
        return parseNegation(value) ?? raw();
      }
    }
    if (keys.some(key => key.startsWith('$'))) {
      return raw();
    }
    if (keys.length === 1) {
      return parsePathValue(keys[0], input[keys[0]]!);
    }
    return {
      kind: 'group',
      id: nextId(),
      conjunction: 'all',
      negated: false,
      source: 'object',
      pristine: true,
      children: keys.map(key => parsePathValue(key, input[key]!)),
    };
  }

  const implicitRoot = (
    children: FilterEditorNode[],
  ): FilterEditorGroupNode => ({
    kind: 'group',
    id: 'root',
    conjunction: 'all',
    negated: false,
    source: 'implicit',
    pristine: true,
    children,
  });

  if (
    predicate === undefined ||
    (isObject(predicate) && !Object.keys(predicate).length)
  ) {
    return implicitRoot([]);
  }
  const node = parseNode(predicate as JsonValue);
  if (node.kind === 'group' && !node.negated) {
    return node;
  }
  return implicitRoot([node]);
}
