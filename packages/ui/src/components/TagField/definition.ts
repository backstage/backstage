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

import { defineComponent } from '../../hooks/useDefinition';
import type { TagFieldOwnProps } from './types';
import styles from './TagField.module.css';

/** @public */
export const TagFieldDefinition = defineComponent<TagFieldOwnProps>()({
  styles,
  classNames: {
    root: 'bui-TagField',
    control: 'bui-TagFieldControl',
    value: 'bui-TagFieldValue',
    tagGroup: 'bui-TagFieldTagGroup',
    tagList: 'bui-TagFieldTagList',
    tag: 'bui-TagFieldTag',
    removeButton: 'bui-TagFieldRemoveButton',
    input: 'bui-TagFieldInput',
    chevron: 'bui-TagFieldChevron',
    popover: 'bui-TagFieldPopover',
    listBox: 'bui-TagFieldListBox',
    item: 'bui-TagFieldItem',
    itemIndicator: 'bui-TagFieldItemIndicator',
    empty: 'bui-TagFieldEmpty',
  },
  bg: 'consumer',
  propDefs: {
    label: {},
    secondaryLabel: {},
    description: {},
    placeholder: {},
    size: { dataAttribute: true, default: 'small' },
    value: {},
    defaultValue: {},
    onChange: {},
    options: {},
    allowsCustomValue: {},
    maxTags: {},
    validate: {},
    errorMessage: {},
    isRequired: {},
    isDisabled: {},
    className: {},
  },
});
