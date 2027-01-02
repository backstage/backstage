/*
 * Copyright 2022 The Backstage Authors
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

import { useState } from 'react';
import { capitalize } from 'lodash';
import { Select } from '@backstage/ui';
import { useTranslationRef } from '@backstage/frontend-plugin-api';

import { useSearch } from '../../context';
import { searchReactTranslationRef } from '../../translation';
import { useAsyncFilterValues, useDefaultFilterValue } from './hooks';
import { ALL_KEY, fromKey, toKey, useFilterOptions } from './options';
import { SearchFilterComponentProps } from './SearchFilter';
import { ensureFilterValueWithLabel } from './types';
import styles from './SearchFilter.module.css';

/**
 * @public
 */
export type SearchAutocompleteFilterProps = SearchFilterComponentProps & {
  /**
   * @deprecated This has no effect anymore. Selected options stay in the list,
   * where they can be deselected.
   */
  filterSelectedOptions?: boolean;
  /**
   * @deprecated This has no effect anymore. The selected values are shown on a
   * single line.
   */
  limitTags?: number;
  multiple?: boolean;
};

/**
 * @public
 */
export const AutocompleteFilter = (props: SearchAutocompleteFilterProps) => {
  const {
    className,
    defaultValue,
    name,
    values: givenValues,
    valuesDebounceMs,
    label,
    multiple,
  } = props;
  const { t } = useTranslationRef(searchReactTranslationRef);
  const [inputValue, setInputValue] = useState<string>('');
  useDefaultFilterValue(name, defaultValue);
  const asyncValues =
    typeof givenValues === 'function' ? givenValues : undefined;
  const defaultValues =
    typeof givenValues === 'function'
      ? undefined
      : givenValues?.map(v => ensureFilterValueWithLabel(v));
  const { value: values = [], loading } = useAsyncFilterValues(
    asyncValues,
    inputValue,
    defaultValues,
    valuesDebounceMs,
  );
  const { filters, setFilters } = useSearch();
  const selected = [(filters[name] as string | string[]) || []].flat();
  const options = useFilterOptions(values, selected);

  const setFilter = (value: string | string[] | undefined) => {
    setFilters(prevFilters => {
      const { [name]: filter, ...others } = prevFilters;
      return value?.length ? { ...others, [name]: value } : others;
    });
  };

  const commonProps = {
    className: [styles.select, className].filter(Boolean).join(' '),
    label,
    placeholder: t('searchFilter.allOptionTitle'),
    'aria-label': label ? undefined : capitalize(name),
    // The loading state is only shown while the list is empty
    options:
      loading && !options.length
        ? []
        : [
            { id: ALL_KEY, label: t('searchFilter.allOptionTitle') },
            ...options,
          ],
    loading: loading ? ({ state: 'loading' } as const) : undefined,
    onOpenChange: (isOpen: boolean) => {
      if (!isOpen) {
        setInputValue('');
      }
    },
    search: {
      inputValue,
      onInputChange: setInputValue,
      placeholder: t('searchBar.title'),
    },
  };

  if (multiple) {
    return (
      <Select
        {...commonProps}
        selectionMode="multiple"
        value={selected.length ? selected.map(toKey) : [ALL_KEY]}
        onChange={keys => {
          const isCleared = selected.length > 0 && keys.includes(ALL_KEY);
          setFilter(
            isCleared
              ? undefined
              : keys.filter(key => key !== ALL_KEY).map(fromKey),
          );
        }}
      />
    );
  }

  return (
    <Select
      {...commonProps}
      selectionMode="single"
      value={selected.length ? toKey(selected[0]) : ALL_KEY}
      onChange={key =>
        setFilter(key === null || key === ALL_KEY ? undefined : fromKey(key))
      }
    />
  );
};
