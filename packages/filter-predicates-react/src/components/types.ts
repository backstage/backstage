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

import { ComponentType } from 'react';
import {
  FilterEditorRuleNode,
  FilterFieldDefinition,
  FilterOperator,
} from '../core';

/**
 * The ways a filter can be edited.
 *
 * @public
 */
export type FilterPredicateEditorMode = 'simple' | 'advanced' | 'json';

/**
 * Props for a component that picks the field of a condition.
 *
 * @public
 */
export interface FilterFieldPickerProps {
  /** The condition being edited. */
  rule: FilterEditorRuleNode;
  /** The fields that can be picked. */
  fields: FilterFieldDefinition[];
  /** The accessible name of the control. */
  label: string;
  /** Whether to show the label, rather than only giving it to assistive technology. */
  showLabel: boolean;
  /** Called with the path of the picked field. */
  onChange(path: string): void;
}

/**
 * Props for a component that picks the operator of a condition.
 *
 * @public
 */
export interface FilterOperatorPickerProps {
  /** The condition being edited. */
  rule: FilterEditorRuleNode;
  /** The operators that can be picked for the condition's field. */
  operators: FilterOperator[];
  /** The accessible name of the control. */
  label: string;
  /** Whether to show the label, rather than only giving it to assistive technology. */
  showLabel: boolean;
  /** Called with the ID of the picked operator. */
  onChange(operatorId: string): void;
}

/**
 * Props for a component that edits the value of a condition.
 *
 * @public
 */
export interface FilterValueEditorProps<TValue = unknown> {
  /** The condition being edited. */
  rule: FilterEditorRuleNode;
  /** The definition of the condition's field, if it has one. */
  field?: FilterFieldDefinition;
  /** The operator the value is for. */
  operator: FilterOperator;
  /** The current value, or undefined if none is entered yet. */
  value: TValue | undefined;
  /** Called with undefined when the value is cleared. */
  onChange(value: TValue | undefined): void;
  /** The accessible name of the control. */
  label: string;
  /** Whether to show the label, rather than only giving it to assistive technology. */
  showLabel: boolean;
  /** The nesting depth of the condition, used to limit nested editors. */
  depth: number;
}

/**
 * An action offered for a condition or group, such as "Duplicate".
 *
 * @public
 */
export interface FilterNodeAction {
  /** A unique ID for the action. */
  id: string;
  /** The text shown for the action. */
  label: string;
  /** Whether the action is shown but can't be used. */
  isDisabled?: boolean;
  /** Actions with children are shown as a submenu. */
  children?: FilterNodeAction[];
  /** Called when the action is chosen. Not needed for actions with children. */
  onAction?(): void;
}

/**
 * Props for a component that shows the actions of a condition.
 *
 * @public
 */
export interface FilterRuleActionsProps {
  /** The ID of the condition or group the actions are for. */
  nodeId: string;
  /** The accessible name of the menu button, for example "Actions for condition 2". */
  label: string;
  /** The actions to show. */
  actions: FilterNodeAction[];
}

/**
 * Components that replace parts of the filter editor.
 *
 * @public
 */
export interface FilterPredicateEditorSlots {
  /** Replaces the field picker. */
  FieldPicker?: ComponentType<FilterFieldPickerProps>;
  /** Replaces the operator picker. */
  OperatorPicker?: ComponentType<FilterOperatorPickerProps>;
  /**
   * Replaces the value editor for every operator. Use `valueEditors` to
   * replace it for some operators only.
   */
  ValueEditor?: ComponentType<FilterValueEditorProps>;
  /** Value editors by operator id, for example for a custom operator. */
  valueEditors?: Record<string, ComponentType<FilterValueEditorProps<any>>>;
  /** Replaces the actions menu of conditions and groups. */
  RuleActions?: ComponentType<FilterRuleActionsProps>;
}
