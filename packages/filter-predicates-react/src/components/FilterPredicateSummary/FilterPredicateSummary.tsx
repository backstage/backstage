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

import { FilterPredicate } from '@backstage/filter-predicates';
import { Tag, TagGroup, Text } from '@backstage/ui';
import {
  describeFilterPredicate,
  FilterFieldDefinition,
  FilterOperator,
} from '../../core';

/**
 * Props for {@link FilterPredicateSummary}.
 *
 * @public
 */
export interface FilterPredicateSummaryProps {
  /** The filter to describe, or undefined for no filter. */
  value: FilterPredicate | undefined;
  /** Field definitions, used for field and value labels. */
  fields?: FilterFieldDefinition[];
  /** The operators to recognize. Defaults to the built-in operators. */
  operators?: FilterOperator[];
  /** `text` for one sentence, `chips` for one chip per top-level condition. Defaults to `text`. */
  variant?: 'text' | 'chips';
  /** The accessible name of the chips. Defaults to "Filters". */
  label?: string;
}

function topLevelParts(value: FilterPredicate): FilterPredicate[] {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    if ('$all' in value && Object.keys(value).length === 1) {
      return value.$all as FilterPredicate[];
    }
    const keys = Object.keys(value);
    if (keys.length > 1 && keys.every(k => !k.startsWith('$'))) {
      return keys.map(k => ({ [k]: (value as any)[k] } as FilterPredicate));
    }
  }
  return [value];
}

/**
 * Shows a filter as read-only text, for example "Kind is Component and Type
 * is any of service, website".
 *
 * @public
 */
export function FilterPredicateSummary(props: FilterPredicateSummaryProps) {
  const {
    value,
    fields,
    operators,
    variant = 'text',
    label = 'Filters',
  } = props;
  const options = { fields, operators };
  if (variant === 'chips' && value !== undefined) {
    const parts = topLevelParts(value);
    return (
      <TagGroup aria-label={label}>
        {parts.map((part, i) => (
          <Tag key={i} id={String(i)}>
            {describeFilterPredicate(part, options)}
          </Tag>
        ))}
      </TagGroup>
    );
  }
  return <Text>{describeFilterPredicate(value, options)}</Text>;
}
