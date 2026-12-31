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

import { Option, OptionSection, Select } from '@backstage/ui';
import { FilterEditorRuleNode } from '../../core';
import { useEditorView } from '../context';
import { FilterFieldPickerProps, FilterOperatorPickerProps } from '../types';
import { FilterValueEditor } from '../ValueEditors';
import styles from './FilterRuleEditor.module.css';

function labelProps(props: { label: string; showLabel: boolean }) {
  return props.showLabel
    ? { label: props.label }
    : { 'aria-label': props.label };
}

/**
 * The built-in field picker: a searchable list of fields, grouped by
 * `group`.
 *
 * @public
 */
export function FilterFieldPicker(props: FilterFieldPickerProps) {
  const { rule, fields, onChange } = props;
  const groups = new Map<string, { id: string; label: string }[]>();
  for (const field of fields) {
    const group = field.group ?? '';
    groups.set(group, [
      ...(groups.get(group) ?? []),
      { id: field.path, label: field.label },
    ]);
  }
  // A field that's in the value but not in the list can still be shown.
  if (rule.path && !fields.some(f => f.path === rule.path)) {
    groups.set('', [
      ...(groups.get('') ?? []),
      { id: rule.path, label: rule.path },
    ]);
  }
  const options: Array<Option | OptionSection> = [...groups].flatMap(
    ([title, items]): Array<Option | OptionSection> =>
      title ? [{ title, options: items }] : items,
  );
  return (
    <Select
      {...labelProps(props)}
      size="small"
      placeholder="Choose a field"
      search={fields.length > 7 ? { placeholder: 'Search fields' } : undefined}
      options={options}
      value={rule.path ?? null}
      onChange={key => key !== null && onChange(String(key))}
      className={styles.field}
    />
  );
}

/**
 * The built-in operator picker.
 *
 * @public
 */
export function FilterOperatorPicker(props: FilterOperatorPickerProps) {
  const { rule, operators, onChange } = props;
  return (
    <Select
      {...labelProps(props)}
      size="small"
      placeholder="Choose"
      isDisabled={!rule.path}
      options={operators.map(o => ({ id: o.id, label: o.label }))}
      value={rule.operatorId ?? null}
      onChange={key => key !== null && onChange(String(key))}
      className={styles.operator}
    />
  );
}

/**
 * Props for {@link FilterRuleEditor}.
 *
 * @public
 */
export interface FilterRuleEditorProps {
  /** The condition to edit. */
  rule: FilterEditorRuleNode;
  /** `horizontal` for a row in the builder, `vertical` for a popover. */
  orientation?: 'horizontal' | 'vertical';
  /** The nesting depth of the condition. Defaults to 1. */
  depth?: number;
}

/**
 * Edits one condition: its field, operator and value. Must be rendered inside
 * a filter editor view, such as {@link FilterPredicateBuilder}.
 *
 * @public
 */
export function FilterRuleEditor(props: FilterRuleEditorProps) {
  const { rule, orientation = 'horizontal', depth = 1 } = props;
  const { editor, slots } = useEditorView();
  const showLabel = orientation === 'vertical';
  const FieldPicker = slots.FieldPicker ?? FilterFieldPicker;
  const OperatorPicker = slots.OperatorPicker ?? FilterOperatorPicker;
  const field = rule.path ? editor.getField(rule.path) : undefined;
  const operators = rule.path ? editor.getOperatorsFor(rule.path) : [];
  const operator = editor.operators.find(o => o.id === rule.operatorId);
  const ValueEditor =
    (operator && slots.valueEditors?.[operator.id]) ??
    slots.ValueEditor ??
    FilterValueEditor;

  return (
    <div className={styles.root} data-orientation={orientation}>
      <FieldPicker
        rule={rule}
        fields={editor.fields}
        label="Field"
        showLabel={showLabel}
        onChange={path => editor.ops.setField(rule.id, path)}
      />
      {/* The operator depends on the field, so it appears once one is picked. */}
      {rule.path && (
        <div className={styles.operatorPart} data-filter-part="operator">
          <OperatorPicker
            rule={rule}
            operators={operators}
            label="Operator"
            showLabel={showLabel}
            onChange={id => editor.ops.setOperator(rule.id, id)}
          />
        </div>
      )}
      {operator && (
        <div className={styles.value} data-filter-part="value">
          <ValueEditor
            rule={rule}
            field={field}
            operator={operator}
            value={rule.value}
            onChange={value => editor.ops.setValue(rule.id, value)}
            label="Value"
            showLabel={showLabel}
            depth={depth}
          />
        </div>
      )}
    </div>
  );
}
