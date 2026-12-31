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

import type { ComboBoxProps as AriaComboBoxProps } from 'react-aria-components';
import type { Breakpoint } from '../../types';
import type { AsyncListSource } from '../../types/selectableCollection';

/**
 * A suggested value for a {@link TagField}.
 *
 * @public
 */
export type TagFieldOption = {
  /** The value added to the field when the option is picked. */
  value: string;
  /** The text shown for the value. Defaults to the value. */
  label?: string;
};

/** @public */
export type TagFieldOwnProps = {
  /** The visible label of the field. */
  label?: string;
  /** Text shown next to the label, such as "Optional". */
  secondaryLabel?: string;
  description?: string;
  placeholder?: string;
  size?: 'small' | 'medium' | Partial<Record<Breakpoint, 'small' | 'medium'>>;
  /** The selected values, for a controlled field. */
  value?: string[];
  /** The initially selected values, for an uncontrolled field. */
  defaultValue?: string[];
  onChange?: (value: string[]) => void;
  /**
   * The values to suggest. Pass an `AsyncListSource`, such as the result of
   * `useAsyncList`, to load suggestions as the user types.
   */
  options?: Array<string | TagFieldOption> | AsyncListSource<TagFieldOption>;
  /**
   * Whether values that aren't among the suggestions can be added, by typing
   * and pressing Enter or comma, or by pasting a list.
   */
  allowsCustomValue?: boolean;
  /** The most values that can be selected. */
  maxTags?: number;
  /**
   * Checks a value before it's added. Return an error message to refuse it.
   */
  validate?: (value: string) => string | undefined;
  /** An error to show for the field as a whole. */
  errorMessage?: string;
  isRequired?: boolean;
  isDisabled?: boolean;
  className?: string;
};

/**
 * Props for {@link TagField}.
 *
 * @public
 */
export interface TagFieldProps
  extends TagFieldOwnProps,
    Omit<
      AriaComboBoxProps<TagFieldOption & { id: string }, 'multiple'>,
      | keyof TagFieldOwnProps
      | 'children'
      | 'items'
      | 'defaultItems'
      | 'selectionMode'
      | 'inputValue'
      | 'defaultInputValue'
      | 'onInputChange'
      | 'selectedKey'
      | 'defaultSelectedKey'
      | 'onSelectionChange'
      | 'validate'
    > {}
