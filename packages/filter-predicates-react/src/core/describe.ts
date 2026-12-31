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
import { FilterEditorNode } from './model';
import { defaultFilterOperators, FilterOperator } from './operators';
import { parseFilterEditorTree } from './parse';
import { FilterFieldDefinition, findFilterField } from './schema';

/**
 * Options for describing a predicate.
 *
 * @public
 */
export interface DescribeFilterPredicateOptions {
  /** Field definitions, used for field and value labels. */
  fields?: readonly FilterFieldDefinition[];
  /** The operators to recognize. Defaults to the built-in operators. */
  operators?: readonly FilterOperator[];
}

function formatValue(value: unknown, field?: FilterFieldDefinition): string {
  if (Array.isArray(value)) {
    return value.map(v => formatValue(v, field)).join(', ');
  }
  if (typeof value === 'string') {
    const values = Array.isArray(field?.values) ? field!.values : [];
    const label = values.find(v => v.value === value)?.label;
    return `"${label ?? value}"`;
  }
  return JSON.stringify(value);
}

/**
 * Describes a filter predicate in plain English, for example
 * `Kind is "Component" and Type is any of "service", "website"`.
 *
 * @public
 */
export function describeFilterPredicate(
  predicate: FilterPredicate | undefined,
  options: DescribeFilterPredicateOptions = {},
): string {
  const operators = options.operators ?? defaultFilterOperators;
  const tree = parseFilterEditorTree(predicate, options);

  function describe(node: FilterEditorNode, nested: boolean): string {
    if (node.kind === 'raw') {
      return `matches ${JSON.stringify(node.predicate)}`;
    }
    if (node.kind === 'rule') {
      const field = findFilterField(options.fields, node.path);
      const operator = operators.find(o => o.id === node.operatorId)!;
      const subject = field?.label ?? node.path;
      const value =
        operator.arity === 0 ? '' : ` ${formatValue(node.value, field)}`;
      return `${subject} ${operator.label}${value}`;
    }
    const joiner = node.conjunction === 'all' ? ' and ' : ' or ';
    const parts = node.children.map(c => describe(c, true));
    const text = parts.join(joiner);
    if (node.negated) {
      return `not (${text})`;
    }
    return nested && parts.length > 1 ? `(${text})` : text;
  }

  if (tree.children.length === 0) {
    return 'Matches everything';
  }
  return describe(tree, false);
}
