/*
 * Copyright 2021 The Backstage Authors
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
import { Select } from '@backstage/ui';
import useEffectOnce from 'react-use/esm/useEffectOnce';
import {
  SearchTypeAccordion,
  SearchTypeAccordionProps,
} from './SearchType.Accordion';
import { SearchTypeTabs, SearchTypeTabsProps } from './SearchType.Tabs';
import { useSearch } from '@backstage/plugin-search-react';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { searchTranslationRef } from '../../translation';
import styles from './SearchType.module.css';

/**
 * Props for {@link SearchType}.
 *
 * @public
 */
export type SearchTypeProps = {
  className?: string;
  name: string;
  values?: string[];
  defaultValue?: string[] | string | null;
};

/**
 * @public
 */
const SearchType = Object.assign(
  (props: SearchTypeProps) => {
    const { className, defaultValue, name, values = [] } = props;
    const { types, setPageCursor, setTypes } = useSearch();
    const { t } = useTranslationRef(searchTranslationRef);

    useEffectOnce(() => {
      if (!types.length) {
        if (defaultValue && Array.isArray(defaultValue)) {
          setTypes(defaultValue);
        } else if (defaultValue) {
          setTypes([defaultValue]);
        }
      }
    });

    // Keep selected types that aren't in the given values
    const options = [...new Set([...values, ...types])].map(value => ({
      id: value,
      label: value,
    }));

    return (
      <Select
        className={[styles.select, className].filter(Boolean).join(' ')}
        label={name.replace(/(^|\s)\S/g, c => c.toLocaleUpperCase('en-US'))}
        placeholder={t('searchType.allResults')}
        selectionMode="multiple"
        options={options}
        value={types}
        onChange={value => {
          setTypes(value.map(String));
          setPageCursor(undefined);
        }}
      />
    );
  },
  {
    /**
     * A control surface for the search query's "types" property, displayed as a
     * single-select collapsible accordion suitable for use in faceted search UIs.
     * @public
     */
    Accordion: (props: SearchTypeAccordionProps) => {
      return <SearchTypeAccordion {...props} />;
    },
    /**
     * A control surface for the search query's "types" property, displayed as a
     * tabs suitable for use in faceted search UIs.
     * @public
     */
    Tabs: (props: SearchTypeTabsProps) => {
      return <SearchTypeTabs {...props} />;
    },
  },
);

export { SearchType };
export type { SearchTypeAccordionProps, SearchTypeTabsProps };
