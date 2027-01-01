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

import clsx from 'clsx';

// Keep stable selectors for theming alongside the scoped CSS module classes.
export function createClassName<T extends string>(
  classNames: Record<T, string>,
  styles: Record<string, string>,
) {
  return (slot: T, className?: string) => {
    const name = classNames[slot];
    return clsx(name, styles[name], className);
  };
}
