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

import type { EntityFacetRequest } from './EntityFacetLoader';

function canonical(value: unknown): unknown {
  // Symbols such as CATALOG_FILTER_EXISTS are dropped by JSON, so they are
  // encoded explicitly. The NUL character keeps them apart from strings.
  if (typeof value === 'symbol') {
    return `\0symbol:${value.description ?? ''}`;
  }
  if (Array.isArray(value)) {
    return value.map(canonical);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .filter(k => (value as Record<string, unknown>)[k] !== undefined)
        .sort()
        .map(k => [k, canonical((value as Record<string, unknown>)[k])]),
    );
  }
  return value;
}

/**
 * Identifies which entities a facet request covers. Requests with the same
 * scope can be loaded in one catalog call. Object key order does not matter.
 *
 * @internal
 */
export function scopeKey(request: Omit<EntityFacetRequest, 'facet'>): string {
  const { filter, query } = request;
  return JSON.stringify(canonical({ filter, query }));
}

/**
 * Identifies a facet request.
 *
 * @internal
 */
export function requestKey(request: EntityFacetRequest): string {
  const { facet, ...scope } = request;
  return `${scopeKey(scope)}\0${facet}`;
}
