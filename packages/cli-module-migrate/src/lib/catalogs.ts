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

// The catalog that a `catalog:` or `catalog:<name>` range refers to. Like
// pnpm, the name is trimmed, and an empty name refers to the default catalog.
export function getCatalogName(range: string): string | undefined {
  if (!range.startsWith('catalog:')) {
    return undefined;
  }
  return range.slice('catalog:'.length).trim() || 'default';
}

/**
 * Whether `versions:bump` updates a dependency with the given range. With
 * `--catalog <name>` it only updates the references to that catalog, and
 * otherwise the version ranges and the references to the default catalog.
 */
export function isBumpedRange(
  range: string,
  catalog: string | undefined,
  hasCatalogs: boolean,
): boolean {
  const catalogName = getCatalogName(range);
  if (catalogName && !hasCatalogs) {
    return false;
  }
  return catalog
    ? catalogName === catalog
    : catalogName === undefined || catalogName === 'default';
}
