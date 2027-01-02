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

import { useEffect } from 'react';
import { useSearch } from '@backstage/plugin-search-react';
import { Tab, TabList, Tabs, type TabsProps } from '@backstage/ui';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { searchTranslationRef } from '../../translation';
import { fromKey, toKey } from './typeKeys';

/**
 * @public
 */
export type SearchTypeTabsProps = {
  types: Array<{
    value: string;
    name: string;
  }>;
  defaultValue?: string;
};

export const SearchTypeTabs = (props: SearchTypeTabsProps) => {
  const { setPageCursor, setTypes, types } = useSearch();
  const { defaultValue, types: givenTypes } = props;
  const { t } = useTranslationRef(searchTranslationRef);

  const changeTab: TabsProps['onSelectionChange'] = key => {
    const newType = fromKey(key);
    setTypes(newType !== '' ? [newType] : []);
    setPageCursor(undefined);
  };

  // Handle any provided defaultValue
  useEffect(() => {
    if (defaultValue) {
      setTypes([defaultValue]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const definedTypes = [
    {
      value: '',
      name: t('searchType.tabs.allTitle'),
    },
    ...givenTypes,
  ];

  return (
    <Tabs selectedKey={toKey(types[0] ?? '')} onSelectionChange={changeTab}>
      <TabList aria-label="List of search types tabs">
        {definedTypes.map(type => (
          <Tab key={type.value} id={toKey(type.value)}>
            {type.name}
          </Tab>
        ))}
      </TabList>
    </Tabs>
  );
};
