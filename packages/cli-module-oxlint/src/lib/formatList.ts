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

/**
 * Lists entries for an error message: the first five rendered by `format`,
 * then "(and N more)". Long lists stay readable while still naming the
 * entries that matter.
 */
export function formatList<T>(
  items: T[],
  format: (item: T) => string,
  separator = ', ',
): string {
  const shown = items.slice(0, 5).map(format).join(separator);
  if (items.length <= 5) {
    return shown;
  }
  return `${shown} (and ${items.length - 5} more)`;
}

/** Lists names sorted, for error messages */
export function formatNameList(names: string[]): string {
  return formatList(
    names.toSorted((a, b) => a.localeCompare(b)),
    name => name,
  );
}
