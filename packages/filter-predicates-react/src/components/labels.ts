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
  describeFilterPredicate,
  FilterEditorRuleNode,
  FilterFieldDefinition,
  FilterOperator,
} from '../core';

/** The label of a value, from the field's suggested values when there is one. */
export function valueLabel(
  value: unknown,
  field: FilterFieldDefinition | undefined,
): string {
  if (field && Array.isArray(field.values)) {
    const option = field.values.find(o => o.value === value);
    if (option?.label) {
      return option.label;
    }
  }
  return String(value);
}

/** Converts text from an input back to the field's kind of value. */
export function valueFromText(
  text: string,
  field: FilterFieldDefinition | undefined,
): string | number | boolean {
  if (field && Array.isArray(field.values)) {
    const option = field.values.find(o => String(o.value) === text);
    if (option) {
      return option.value;
    }
  }
  if (field?.type === 'number' && text.trim() !== '') {
    const n = Number(text);
    if (Number.isFinite(n)) {
      return n;
    }
  }
  if (field?.type === 'boolean' && (text === 'true' || text === 'false')) {
    return text === 'true';
  }
  return text;
}

/** A short description of a condition's value, such as "a, b +3 more". */
export function summarizeRuleValue(
  rule: FilterEditorRuleNode,
  operator: FilterOperator | undefined,
  field: FilterFieldDefinition | undefined,
): string {
  if (!operator || operator.arity === 0) {
    return '';
  }
  if (rule.value === undefined) {
    return '…';
  }
  if (operator.arity === 'predicate') {
    return `(${describeFilterPredicate(rule.value as FilterPredicate, {
      fields: field?.itemFields,
    })})`;
  }
  if (operator.arity === 'many' && Array.isArray(rule.value)) {
    const labels = rule.value.map(v => valueLabel(v, field));
    const shown = labels.slice(0, 2).join(', ');
    return labels.length > 2 ? `${shown} +${labels.length - 2} more` : shown;
  }
  return valueLabel(rule.value, field);
}

/** A condition as text, such as "Kind is Component". */
export function describeRule(
  rule: FilterEditorRuleNode,
  operator: FilterOperator | undefined,
  field: FilterFieldDefinition | undefined,
): string {
  if (!rule.path) {
    return 'New condition';
  }
  return [
    field?.label ?? rule.path,
    operator?.label ?? '…',
    summarizeRuleValue(rule, operator, field),
  ]
    .filter(Boolean)
    .join(' ');
}
