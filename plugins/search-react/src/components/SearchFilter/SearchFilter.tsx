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

import { ReactElement, ChangeEvent, useRef } from 'react';
import { capitalize } from 'lodash';

import FormControl from '@material-ui/core/FormControl';
import FormControlLabel from '@material-ui/core/FormControlLabel';
import Checkbox from '@material-ui/core/Checkbox';
import FormLabel from '@material-ui/core/FormLabel';
import { makeStyles } from '@material-ui/core/styles';
import { Select, SelectedItems } from '@backstage/core-components';

import { useSearch } from '../../context';
import {
  AutocompleteFilter,
  SearchAutocompleteFilterProps,
} from './SearchFilter.Autocomplete';
import { useAsyncFilterValues, useDefaultFilterValue } from './hooks';
import { ensureFilterValueWithLabel, FilterValue } from './types';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { searchReactTranslationRef } from '../../translation';

const useStyles = makeStyles({
  label: {
    textTransform: 'capitalize',
  },
  checkboxWrapper: {
    display: 'flex',
    alignItems: 'center',
    width: '100%',
  },
  textWrapper: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
});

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
  const classes = useStyles();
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

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const {
      target: { value, checked },
    } = e;

    setFilters(prevFilters => {
      const { [name]: filter, ...others } = prevFilters;
      const rest = ((filter as string[]) || []).filter(i => i !== value);
      const items = checked ? [...rest, value] : rest;
      return items.length ? { ...others, [name]: items } : others;
    });
  };

  return (
    <FormControl
      className={className}
      disabled={loading}
      fullWidth
      data-testid="search-checkboxfilter-next"
    >
      {!!formLabel && (
        <FormLabel className={classes.label}>{formLabel}</FormLabel>
      )}
      {values.map(({ value, label }) => (
        <FormControlLabel
          key={value}
          classes={{
            root: classes.checkboxWrapper,
            label: classes.textWrapper,
          }}
          label={label}
          control={
            <Checkbox
              color="primary"
              inputProps={{ 'aria-labelledby': label }}
              value={value}
              name={label}
              onChange={handleChange}
              checked={((filters[name] as string[]) ?? []).includes(value)}
            />
          }
        />
      ))}
    </FormControl>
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
  const allOptionValue = useRef(globalThis.crypto.randomUUID());
  const allOption = {
    value: allOptionValue.current,
    label: t('searchFilter.allOptionTitle'),
  };
  const { filters, setFilters } = useSearch();

  const handleChange = (value: SelectedItems) => {
    setFilters(prevFilters => {
      const { [name]: filter, ...others } = prevFilters;
      return value !== allOptionValue.current
        ? { ...others, [name]: value as string }
        : others;
    });
  };

  const items = [allOption, ...values];

  return (
    <FormControl
      disabled={loading}
      className={className}
      variant="filled"
      fullWidth
      data-testid="search-selectfilter-next"
    >
      <Select
        label={label ?? capitalize(name)}
        selected={(filters[name] || allOptionValue.current) as string}
        onChange={handleChange}
        items={items}
      />
    </FormControl>
  );
};

const SearchFilterRoot = (props: SearchFilterWrapperProps) => {
  const { component: Element, ...elementProps } = props;
  return <Element {...elementProps} />;
};

/**
 * @public
 */
const SearchFilter: {
  (props: SearchFilterWrapperProps): JSX.Element;
  Checkbox(
    props: Omit<SearchFilterWrapperProps, 'component'> &
      SearchFilterComponentProps,
  ): JSX.Element;
  Select(
    props: Omit<SearchFilterWrapperProps, 'component'> &
      SearchFilterComponentProps,
  ): JSX.Element;
  /**
   * A control surface for a given filter field name, rendered as an autocomplete
   * textfield. A hard-coded list of values may be provided, or an async function
   * which returns values may be provided instead.
   */
  Autocomplete(props: SearchAutocompleteFilterProps): JSX.Element;
} = Object.assign(SearchFilterRoot, {
  Checkbox: (
    props: Omit<SearchFilterWrapperProps, 'component'> &
      SearchFilterComponentProps,
  ) => <SearchFilterRoot {...props} component={CheckboxFilter} />,
  Select: (
    props: Omit<SearchFilterWrapperProps, 'component'> &
      SearchFilterComponentProps,
  ) => <SearchFilterRoot {...props} component={SelectFilter} />,
  Autocomplete: (props: SearchAutocompleteFilterProps) => (
    <SearchFilterRoot {...props} component={AutocompleteFilter} />
  ),
});

export { SearchFilter };
