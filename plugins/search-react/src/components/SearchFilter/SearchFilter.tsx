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

import { ReactElement } from 'react';
import { capitalize } from 'lodash';
import { Checkbox, CheckboxGroup, Select } from '@backstage/ui';

import { useSearch } from '../../context';
import {
  AutocompleteFilter,
  SearchAutocompleteFilterProps,
} from './SearchFilter.Autocomplete';
import { useAsyncFilterValues, useDefaultFilterValue } from './hooks';
import { ALL_KEY, fromKey, toKey, useFilterOptions } from './options';
import { ensureFilterValueWithLabel, FilterValue } from './types';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { searchReactTranslationRef } from '../../translation';
import styles from './SearchFilter.module.css';

/**
 * @public
 */
export type SearchFilterComponentProps = {
  className?: string;
  name: string;
  label?: string;
  /**
   * Either an array of values directly, or an async function to return a list
   * of values to be used in the filter. In the autocomplete filter, the last
   * input value is provided as an input to allow values to be filtered. This
   * function is debounced and values cached.
   */
  values?: FilterValue[] | ((partial: string) => Promise<FilterValue[]>);
  defaultValue?: string[] | string | null;
  /**
   * Debounce time in milliseconds, used when values is an async callback.
   * Defaults to 250ms.
   */
  valuesDebounceMs?: number;
};

/**
 * @public
 */
export type SearchFilterWrapperProps = SearchFilterComponentProps & {
  component: (props: SearchFilterComponentProps) => ReactElement;
  debug?: boolean;
};

/**
 * @public
 */
export const CheckboxFilter = (props: SearchFilterComponentProps) => {
  const {
    className,
    defaultValue,
    label: formLabel,
    name,
    values: givenValues = [],
    valuesDebounceMs,
  } = props;
  const { filters, setFilters } = useSearch();
  useDefaultFilterValue(name, defaultValue);
  const asyncValues =
    typeof givenValues === 'function' ? givenValues : undefined;
  const defaultValues =
    typeof givenValues === 'function'
      ? undefined
      : givenValues.map(v => ensureFilterValueWithLabel(v));
  const { value: values = [], loading } = useAsyncFilterValues(
    asyncValues,
    '',
    defaultValues,
    valuesDebounceMs,
  );

  const handleChange = (items: string[]) => {
    setFilters(prevFilters => {
      const { [name]: filter, ...others } = prevFilters;
      return items.length ? { ...others, [name]: items } : others;
    });
  };

  return (
    <CheckboxGroup
      className={className}
      label={formLabel?.replace(/(^|\s)\S/g, c => c.toLocaleUpperCase('en-US'))}
      aria-label={formLabel ? undefined : capitalize(name)}
      isDisabled={loading}
      value={[(filters[name] as string | string[]) || []].flat()}
      onChange={handleChange}
      data-testid="search-checkboxfilter-next"
    >
      {values.map(({ value, label }) => (
        <Checkbox key={value} value={value}>
          {label}
        </Checkbox>
      ))}
    </CheckboxGroup>
  );
};

/**
 * @public
 */
export const SelectFilter = (props: SearchFilterComponentProps) => {
  const {
    className,
    defaultValue,
    label,
    name,
    values: givenValues,
    valuesDebounceMs,
  } = props;
  const { t } = useTranslationRef(searchReactTranslationRef);
  useDefaultFilterValue(name, defaultValue);
  const asyncValues =
    typeof givenValues === 'function' ? givenValues : undefined;
  const defaultValues =
    typeof givenValues === 'function'
      ? undefined
      : givenValues?.map(v => ensureFilterValueWithLabel(v));
  const { value: values = [], loading } = useAsyncFilterValues(
    asyncValues,
    '',
    defaultValues,
    valuesDebounceMs,
  );
  const { filters, setFilters } = useSearch();
  const selected = [(filters[name] as string | string[]) || []].flat()[0];
  const options = useFilterOptions(
    values,
    selected === undefined ? [] : [selected],
  );

  return (
    <Select
      className={[styles.select, className].filter(Boolean).join(' ')}
      selectionMode="single"
      label={label ?? capitalize(name)}
      isDisabled={loading}
      options={[
        { id: ALL_KEY, label: t('searchFilter.allOptionTitle') },
        ...options,
      ]}
      value={selected === undefined ? ALL_KEY : toKey(selected)}
      onChange={key => {
        setFilters(prevFilters => {
          const { [name]: filter, ...others } = prevFilters;
          return key === null || key === ALL_KEY
            ? others
            : { ...others, [name]: fromKey(key) };
        });
      }}
      data-testid="search-selectfilter-next"
    />
  );
};

/**
 * @public
 */
const SearchFilter = Object.assign(
  (props: SearchFilterWrapperProps) => {
    const { component: Element, ...elementProps } = props;
    return <Element {...elementProps} />;
  },
  {
    Checkbox: (
      props: Omit<SearchFilterWrapperProps, 'component'> &
        SearchFilterComponentProps,
    ) => <SearchFilter {...props} component={CheckboxFilter} />,
    Select: (
      props: Omit<SearchFilterWrapperProps, 'component'> &
        SearchFilterComponentProps,
    ) => <SearchFilter {...props} component={SelectFilter} />,
    /**
     * A control surface for a given filter field name, rendered as a select
     * with a search field. A hard-coded list of values may be provided, or an async function
     * which returns values may be provided instead.
     *
     * @public
     */
    Autocomplete: (props: SearchAutocompleteFilterProps) => (
      <SearchFilter {...props} component={AutocompleteFilter} />
    ),
  },
);

export { SearchFilter };
