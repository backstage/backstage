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

import {
  forwardRef,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from 'react';
import {
  Button as AriaButton,
  ComboBox as AriaComboBox,
  ComboBoxValue as AriaComboBoxValue,
  Group as AriaGroup,
  Input as AriaInput,
  ListBox as AriaListBox,
  ListBoxItem as AriaListBoxItem,
  Tag as AriaTag,
  TagGroup as AriaTagGroup,
  TagList as AriaTagList,
  type Key,
} from 'react-aria-components';
import { useFilter } from 'react-aria';
import {
  RiArrowDownSLine,
  RiCheckLine,
  RiCloseCircleLine,
} from '@remixicon/react';
import { useDefinition } from '../../hooks/useDefinition';
import { isAsyncListSource } from '../../utils/selectableCollection';
import { BUIRoutingProvider } from '../../navigation/BUIRoutingProvider';
import { FieldLabel } from '../FieldLabel';
import { FieldError } from '../FieldError';
import { Popover } from '../Popover';
import { TagFieldDefinition } from './definition';
import type { TagFieldOption, TagFieldProps } from './types';

type Item = { id: string; label: string };

const toItem = (option: string | TagFieldOption): Item =>
  typeof option === 'string'
    ? { id: option, label: option }
    : { id: option.value, label: option.label ?? option.value };

/**
 * A field for picking several values, shown as removable tags. Values can be
 * picked from suggestions and, with `allowsCustomValue`, typed or pasted.
 *
 * @public
 */
export const TagField = forwardRef<HTMLDivElement, TagFieldProps>(
  (props, ref) => {
    const { ownProps, restProps, dataAttributes } = useDefinition(
      TagFieldDefinition,
      props,
    );
    const {
      classes,
      label,
      secondaryLabel,
      description,
      placeholder,
      value: valueProp,
      defaultValue,
      onChange,
      options,
      allowsCustomValue,
      maxTags,
      validate,
      errorMessage,
      isRequired,
      isDisabled,
    } = ownProps;
    const ariaLabel = restProps['aria-label'];

    useEffect(() => {
      if (!label && !ariaLabel && !restProps['aria-labelledby']) {
        console.warn(
          'TagField requires either a visible label, aria-label, or aria-labelledby for accessibility',
        );
      }
    }, [label, ariaLabel, restProps]);

    const [uncontrolledValue, setUncontrolledValue] = useState(
      defaultValue ?? [],
    );
    const value = valueProp ?? uncontrolledValue;
    const [inputValue, setInputValueState] = useState('');
    const [entryError, setEntryError] = useState<string>();
    const inputRef = useRef<HTMLInputElement>(null);
    const tagListRef = useRef<HTMLDivElement>(null);

    const asyncSource =
      options && isAsyncListSource(options) ? options : undefined;
    const staticItems = useMemo(
      () => (options && !isAsyncListSource(options) ? options.map(toItem) : []),
      [options],
    );
    const sourceItems = asyncSource
      ? asyncSource.items.map(toItem)
      : staticItems;

    // Remember labels, so tags keep them after async suggestions change.
    const labels = useRef(new Map<string, string>());
    for (const item of sourceItems) {
      labels.current.set(item.id, item.label);
    }
    const labelOf = (v: string) => labels.current.get(v) ?? v;

    // React Aria doesn't filter controlled items, so the field does.
    const { contains } = useFilter({ sensitivity: 'base' });
    const suggestions = asyncSource
      ? sourceItems
      : sourceItems.filter(item => contains(item.label, inputValue));

    const setInputValue = (next: string) => {
      setInputValueState(next);
      setEntryError(undefined);
      asyncSource?.setFilterText(next);
    };

    const commit = (next: string[]) => {
      setUncontrolledValue(next);
      onChange?.(next);
      // In multiple selection mode React Aria keeps the typed text after a
      // pick, which would make the next Enter pick the same option again.
      setInputValue('');
    };

    /** Adds values, stopping at the first one that's refused. */
    const add = (candidates: string[]) => {
      const next = [...value];
      let error: string | undefined;
      for (const raw of candidates) {
        const candidate = raw.trim();
        if (!candidate || next.includes(candidate)) {
          continue;
        }
        if (maxTags !== undefined && next.length >= maxTags) {
          error = `You can add up to ${maxTags} values`;
          break;
        }
        error = validate?.(candidate);
        if (error) {
          break;
        }
        next.push(candidate);
      }
      if (next.length !== value.length) {
        commit(next);
      }
      setEntryError(error);
    };

    const handleSelectionChange = (keys: Key[]) => {
      const next = keys.map(String);
      const added = next.filter(k => !value.includes(k));
      if (added.length > 0) {
        add(added);
      } else {
        commit(next);
      }
    };

    const removeTags = (keys: Set<Key>) => {
      const next = value.filter(v => !keys.has(v));
      commit(next);
      if (next.length === 0) {
        inputRef.current?.focus();
      }
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Backspace' && inputValue === '' && value.length > 0) {
        // Move to the last tag; Backspace again removes it.
        e.preventDefault();
        const rows =
          tagListRef.current?.querySelectorAll<HTMLElement>('[role="row"]');
        rows?.[rows.length - 1]?.focus();
        return;
      }
      const text = inputValue.trim();
      if (!allowsCustomValue || !text || (e.key !== 'Enter' && e.key !== ',')) {
        return;
      }
      const match = suggestions.find(
        item => item.label.toLocaleLowerCase() === text.toLocaleLowerCase(),
      );
      // Enter on a matching suggestion is left to the list box.
      if (match && e.key === 'Enter') {
        return;
      }
      e.preventDefault();
      add([match?.id ?? text]);
    };

    const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
      const text = e.clipboardData.getData('text');
      if (!allowsCustomValue || !/[,\n]/.test(text)) {
        return;
      }
      e.preventDefault();
      add(text.split(/[,\n]/));
    };

    const isLoading =
      asyncSource?.loadingState === 'loading' ||
      asyncSource?.loadingState === 'filtering';
    const invalidMessage = entryError ?? errorMessage;
    const fieldName = label ?? ariaLabel ?? 'values';

    let emptyText = 'No results';
    if (isLoading) {
      emptyText = 'Loading…';
    } else if (allowsCustomValue && inputValue.trim()) {
      emptyText = `Press Enter to add "${inputValue.trim()}"`;
    }

    return (
      <BUIRoutingProvider>
        <AriaComboBox<Item, 'multiple'>
          className={classes.root}
          {...dataAttributes}
          ref={ref}
          {...restProps}
          selectionMode="multiple"
          value={value}
          onChange={handleSelectionChange}
          inputValue={inputValue}
          onInputChange={setInputValue}
          items={suggestions}
          allowsCustomValue={allowsCustomValue}
          allowsEmptyCollection
          isRequired={isRequired}
          isDisabled={isDisabled}
          isInvalid={invalidMessage !== undefined}
          validationBehavior="aria"
        >
          <FieldLabel
            label={label}
            secondaryLabel={secondaryLabel || (isRequired ? 'Required' : null)}
            description={description}
            descriptionSlot="description"
          />
          <AriaGroup className={classes.control}>
            {/* Tags must render inside ComboBoxValue, or React Aria adds them to the suggestions. */}
            <AriaComboBoxValue className={classes.value}>
              {() =>
                value.length > 0 && (
                  <AriaTagGroup
                    className={classes.tagGroup}
                    aria-label={`Selected ${fieldName}`}
                    onRemove={removeTags}
                    disabledKeys={isDisabled ? value : undefined}
                  >
                    <AriaTagList ref={tagListRef} className={classes.tagList}>
                      {value.map(v => (
                        <AriaTag
                          key={v}
                          id={v}
                          textValue={labelOf(v)}
                          className={classes.tag}
                        >
                          {labelOf(v)}
                          {/* React Aria names the button from itself and its tag: "Remove java". */}
                          <AriaButton
                            slot="remove"
                            aria-label="Remove"
                            className={classes.removeButton}
                          >
                            <RiCloseCircleLine aria-hidden="true" size={16} />
                          </AriaButton>
                        </AriaTag>
                      ))}
                    </AriaTagList>
                  </AriaTagGroup>
                )
              }
            </AriaComboBoxValue>
            <AriaInput
              ref={inputRef}
              className={classes.input}
              placeholder={value.length === 0 ? placeholder : undefined}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
            />
            <AriaButton className={classes.chevron}>
              <RiArrowDownSLine aria-hidden="true" />
            </AriaButton>
          </AriaGroup>
          <FieldError>{invalidMessage}</FieldError>
          <Popover className={classes.popover} hideArrow {...dataAttributes}>
            <AriaListBox<Item>
              className={classes.listBox}
              renderEmptyState={() => (
                <div className={classes.empty}>{emptyText}</div>
              )}
            >
              {item => (
                <AriaListBoxItem
                  id={item.id}
                  textValue={item.label}
                  className={classes.item}
                >
                  <span className={classes.itemIndicator} aria-hidden="true">
                    <RiCheckLine size={16} />
                  </span>
                  {item.label}
                </AriaListBoxItem>
              )}
            </AriaListBox>
          </Popover>
        </AriaComboBox>
      </BUIRoutingProvider>
    );
  },
);

TagField.displayName = 'TagField';
