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

import { cloneElement, useEffect, useRef, useState, JSX } from 'react';
import { useApi } from '@backstage/core-plugin-api';
import { searchApiRef, useSearch } from '@backstage/plugin-search-react';
import {
  Accordion,
  AccordionPanel,
  AccordionTrigger,
  Flex,
  List,
  ListRow,
  Text,
  type ListProps,
} from '@backstage/ui';
import { RiStackLine } from '@remixicon/react';
import useAsync from 'react-use/esm/useAsync';
import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { searchTranslationRef } from '../../translation';
import { fromKey, toKey } from './typeKeys';
import styles from './SearchType.Accordion.module.css';

/**
 * @public
 */
export type SearchTypeAccordionProps = {
  name: string;
  types: Array<{
    value: string;
    name: string;
    icon: JSX.Element;
  }>;
  defaultValue?: string;
  showCounts?: boolean;
};

export const SearchTypeAccordion = (props: SearchTypeAccordionProps) => {
  const { filters, setPageCursor, setTypes, term, types } = useSearch();
  const searchApi = useApi(searchApiRef);
  const [expanded, setExpanded] = useState(true);
  const { defaultValue, name, showCounts, types: givenTypes } = props;
  const { t } = useTranslationRef(searchTranslationRef);
  const abortControllerRef = useRef<AbortController | null>(null);

  const selected = types[0] || '';
  const handleSelectionChange: ListProps<object>['onSelectionChange'] =
    selection => {
      // The selection is empty when the selected type is pressed again
      const [key = toKey(selected)] = selection;
      const type = fromKey(key);
      setTypes(type !== '' ? [type] : []);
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
      name: t('searchType.accordion.allTitle'),
      icon: <RiStackLine />,
    },
    ...givenTypes,
  ];

  const { value: resultCounts } = useAsync(async () => {
    if (!showCounts) {
      return {};
    }
    // Here we cancel the previous requests before making a new one
    // All requests are made with a new AbortController signal
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    const counts = await Promise.all(
      definedTypes
        .map(type => type.value)
        .map(async type => {
          const { numberOfResults } = await searchApi.query(
            {
              term,
              types: type ? [type] : [],
              filters:
                types.includes(type) || (!types.length && !type) ? filters : {},
              pageLimit: 0,
            },
            { signal: controller.signal },
          );

          return [
            type,
            numberOfResults !== undefined
              ? t('searchType.accordion.numberOfResults', {
                  number:
                    numberOfResults >= 10000 ? `>10000` : `${numberOfResults}`,
                })
              : ' -- ',
          ];
        }),
    );

    return Object.fromEntries(counts);
  }, [filters, showCounts, term, types]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return (
    <Flex direction="column" gap="2">
      <Text as="h2" variant="body-medium">
        {name}
      </Text>
      <Accordion isExpanded={expanded} onExpandedChange={setExpanded}>
        <AccordionTrigger
          title={
            expanded
              ? t('searchType.accordion.collapse')
              : definedTypes.find(type => type.value === selected)?.name ??
                selected
          }
        />
        <AccordionPanel>
          <List
            aria-label="filter by type"
            selectionMode="single"
            selectionBehavior="toggle"
            escapeKeyBehavior="none"
            selectedKeys={[toKey(selected)]}
            onSelectionChange={handleSelectionChange}
          >
            {definedTypes.map(type => (
              <ListRow
                key={type.value}
                id={toKey(type.value)}
                textValue={type.name}
                icon={cloneElement(type.icon, { className: styles.icon })}
                description={resultCounts?.[type.value]}
              >
                {type.name}
              </ListRow>
            ))}
          </List>
        </AccordionPanel>
      </Accordion>
    </Flex>
  );
};
