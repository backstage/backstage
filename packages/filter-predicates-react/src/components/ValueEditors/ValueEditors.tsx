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

import { useMemo, useState } from 'react';
import { FilterPredicate } from '@backstage/filter-predicates';
import {
  Button,
  Combobox,
  DialogTrigger,
  NumberField,
  Popover,
  Select,
  TextField,
} from '@backstage/ui';
import { Dialog } from 'react-aria-components';
import {
  describeFilterPredicate,
  FilterFieldDefinition,
  FilterFieldValueOption,
} from '../../core';
import { useFilterPredicateEditor } from '../../hooks';
import { TagField, TagFieldOption, useAsyncList } from '../primitives';
import { FilterValueEditorProps } from '../types';
import { valueFromText, valueLabel } from '../labels';
import { useNestedEditor } from '../context';
import styles from './ValueEditors.module.css';

type Loader = Exclude<FilterFieldDefinition['values'], unknown[] | undefined>;

function staticValues(
  field: FilterFieldDefinition | undefined,
): FilterFieldValueOption[] | undefined {
  return Array.isArray(field?.values) ? field?.values : undefined;
}

function labelProps(props: { label: string; showLabel: boolean }) {
  return props.showLabel
    ? { label: props.label }
    : { 'aria-label': props.label };
}

function toTagOption(option: FilterFieldValueOption): TagFieldOption {
  return {
    value: String(option.value),
    label: option.label ?? String(option.value),
  };
}

function useLoadedOptions(loader: Loader) {
  return useAsyncList<TagFieldOption & { id: string }>({
    async load({ filterText, signal, cursor }) {
      const result = await loader.load({
        search: filterText ?? '',
        cursor,
        signal,
      });
      return {
        items: result.items.map(o => ({
          ...toTagOption(o),
          id: String(o.value),
        })),
        cursor: result.cursor,
      };
    },
  });
}

function ManyValuesEditor(props: FilterValueEditorProps) {
  const { field, value, onChange } = props;
  const values = Array.isArray(value) ? value : [];
  const common = {
    ...labelProps(props),
    size: 'small' as const,
    value: values.map(String),
    allowsCustomValue: field?.allowCustomValues ?? !field?.values,
    placeholder: values.length ? undefined : 'Add values',
    onChange: (next: string[]) =>
      onChange(
        next.length ? next.map(text => valueFromText(text, field)) : undefined,
      ),
  };
  if (field?.values && !Array.isArray(field.values)) {
    return <LoadedManyValuesEditor {...common} loader={field.values} />;
  }
  return (
    <TagField
      {...common}
      options={staticValues(field)?.map(toTagOption) ?? []}
    />
  );
}

function LoadedManyValuesEditor(
  props: Parameters<typeof TagField>[0] & { loader: Loader },
) {
  const { loader, ...rest } = props;
  const list = useLoadedOptions(loader);
  return <TagField {...rest} options={list} />;
}

function SingleValueEditor(props: FilterValueEditorProps) {
  const { field, value, onChange } = props;
  if (field?.type === 'number' && !field.values) {
    return (
      <NumberField
        {...labelProps(props)}
        size="small"
        value={typeof value === 'number' ? value : NaN}
        onChange={n => onChange(Number.isNaN(n) ? undefined : n)}
      />
    );
  }
  if (field?.type === 'boolean') {
    return (
      <Select
        {...labelProps(props)}
        size="small"
        placeholder="Choose"
        options={[
          { id: 'true', label: 'true' },
          { id: 'false', label: 'false' },
        ]}
        value={typeof value === 'boolean' ? String(value) : null}
        onChange={key => onChange(key === null ? undefined : key === 'true')}
      />
    );
  }
  if (field?.values && !Array.isArray(field.values)) {
    return <LoadedSingleValueEditor {...props} loader={field.values} />;
  }
  const options = staticValues(field);
  if (options && !field?.allowCustomValues) {
    return (
      <Combobox
        {...labelProps(props)}
        size="small"
        // Opening on focus would pop a list open on every Tab through a row.
        menuTrigger="input"
        placeholder="Choose a value"
        options={options.map(o => ({
          id: String(o.value),
          label: o.label ?? String(o.value),
        }))}
        value={value === undefined ? null : String(value)}
        onChange={key =>
          onChange(key === null ? undefined : valueFromText(String(key), field))
        }
      />
    );
  }
  return <TextValueEditor {...props} />;
}

function LoadedSingleValueEditor(
  props: FilterValueEditorProps & { loader: Loader },
) {
  const { field, value, onChange, loader } = props;
  const list = useLoadedOptions(loader);
  const options = useMemo(
    () => ({
      ...list,
      items: list.items.map(i => ({ id: i.id, label: i.label! })),
    }),
    [list],
  );
  return (
    <Combobox
      {...labelProps(props)}
      size="small"
      menuTrigger="input"
      placeholder="Choose a value"
      options={options}
      value={value === undefined ? null : String(value)}
      onChange={key =>
        onChange(key === null ? undefined : valueFromText(String(key), field))
      }
    />
  );
}

function TextValueEditor(props: FilterValueEditorProps) {
  const { field, value, onChange } = props;
  return (
    <TextField
      {...labelProps(props)}
      size="small"
      placeholder="Enter a value"
      value={value === undefined ? '' : valueLabel(value, undefined)}
      onChange={text =>
        onChange(text === '' ? undefined : valueFromText(text, field))
      }
    />
  );
}

function NestedPredicateEditor(props: {
  value: FilterPredicate | undefined;
  onChange(value: FilterPredicate | undefined): void;
  fields: FilterFieldDefinition[];
  label: string;
}) {
  const NestedEditor = useNestedEditor();
  const editor = useFilterPredicateEditor({
    value: props.value,
    onChange: props.onChange,
    fields: props.fields,
    // The item filter counts its own levels, separately from the outer one.
    maxDepth: 2,
  });
  return NestedEditor ? (
    <NestedEditor editor={editor} label={props.label} />
  ) : null;
}

function PredicateValueEditor(props: FilterValueEditorProps) {
  const { field, value, onChange, label } = props;
  const [isOpen, setOpen] = useState(false);
  const predicate = value as FilterPredicate | undefined;
  const summary =
    predicate === undefined
      ? 'Add item conditions'
      : describeFilterPredicate(predicate, { fields: field?.itemFields });
  return (
    <DialogTrigger isOpen={isOpen} onOpenChange={setOpen}>
      <Button
        size="small"
        variant="secondary"
        aria-label={`${label}: ${summary}`}
        className={styles.predicateButton}
      >
        {summary}
      </Button>
      <Popover placement="bottom start">
        <Dialog aria-label={label} className={styles.dialog}>
          <NestedPredicateEditor
            value={predicate}
            onChange={onChange}
            fields={field?.itemFields ?? []}
            label={label}
          />
        </Dialog>
      </Popover>
    </DialogTrigger>
  );
}

/**
 * The built-in editor for the value of a condition. It picks a control based
 * on the operator and the field.
 *
 * @public
 */
export function FilterValueEditor(props: FilterValueEditorProps) {
  switch (props.operator.arity) {
    case 0:
      return null;
    case 'many':
      return <ManyValuesEditor {...props} />;
    case 'predicate':
      return <PredicateValueEditor {...props} />;
    default:
      return <SingleValueEditor {...props} />;
  }
}
