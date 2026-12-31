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

import { useRef } from 'react';
import { FilterValueWithLabel } from './types';

// The prefix keeps the keys apart from the "All" option, and also gives empty
// values a key, which React Aria requires
const PREFIX = 'value:';

export const ALL_KEY = 'all';

export const toKey = (value: string) => `${PREFIX}${value}`;

export const fromKey = (key: string | number) =>
  String(key).slice(PREFIX.length);

/**
 * Returns the options for the given values. Selected values that aren't among
 * them, for example because they are still loading or don't match the current
 * input, are added with their last known label.
 */
export const useFilterOptions = (
  values: FilterValueWithLabel[],
  selected: string[],
) => {
  const labels = useRef(new Map<string, string>());
  const options = new Map<string, string>();

  for (const { value, label } of values) {
    labels.current.set(value, label);
    options.set(value, label);
  }
  for (const value of selected) {
    if (!options.has(value)) {
      options.set(value, labels.current.get(value) ?? value);
    }
  }

  return Array.from(options, ([value, label]) => ({ id: toKey(value), label }));
};
