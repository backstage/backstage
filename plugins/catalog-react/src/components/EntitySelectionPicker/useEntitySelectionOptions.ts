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

import {
  CATALOG_FILTER_EXISTS,
  EntityFilterQuery,
} from '@backstage/catalog-client';
import { Entity } from '@backstage/catalog-model';
import { useApi } from '@backstage/core-plugin-api';
import { useCallback, useEffect, useRef, useState } from 'react';
import { catalogApiRef } from '../../api';

const SEARCH_DEBOUNCE_MS = 250;
const DEFAULT_PAGE_SIZE = 25;
const SEARCH_FIELDS = [
  'metadata.name',
  'metadata.title',
  'spec.profile.displayName',
];

/**
 * Options for {@link useEntitySelectionOptions}.
 *
 * @alpha
 */
export interface UseEntitySelectionOptionsOptions {
  /** Restricts the entities that can be picked. */
  filter?: EntityFilterQuery;
  /** Free text that entity names and titles are searched for. */
  searchText: string;
  /** Whether to load anything. Turn this off while the options aren't shown. */
  enabled?: boolean;
  /** How many entities to load per page. */
  pageSize?: number;
}

/**
 * The result of {@link useEntitySelectionOptions}.
 *
 * @alpha
 */
export interface EntitySelectionOptions {
  /** The entities loaded so far, in name order. */
  entities: Entity[];
  /**
   * `loading` while the first page for the current search loads, and
   * `loadingMore` while later pages do.
   */
  loadingState: 'idle' | 'loading' | 'loadingMore' | 'error';
  error?: Error;
  /** Whether there are more entities to load. */
  hasMore: boolean;
  /**
   * Loads the next page. Only set when there is one and nothing is loading,
   * and not after loading a page failed.
   */
  loadMore?: () => void;
}

type State = {
  entities: Entity[];
  cursor?: string;
  loadingState: EntitySelectionOptions['loadingState'];
  error?: Error;
};

/**
 * Searches the catalog for entities to pick from, one page at a time.
 *
 * @remarks
 *
 * Searches are debounced, and responses to searches that have since been
 * replaced are ignored.
 *
 * @alpha
 */
export function useEntitySelectionOptions(
  options: UseEntitySelectionOptionsOptions,
): EntitySelectionOptions {
  const { filter, searchText, enabled = true } = options;
  const pageSize = options.pageSize ?? DEFAULT_PAGE_SIZE;
  const catalogApi = useApi(catalogApiRef);
  const [state, setState] = useState<State>({
    entities: [],
    loadingState: 'idle',
  });

  // Callers often pass a new but equal filter object on every render, so the
  // search only starts over when its contents change
  const filterKey = JSON.stringify(filter ?? null, (_key, value) =>
    value === CATALOG_FILTER_EXISTS ? { exists: true } : value,
  );
  const filterRef = useRef(filter);
  filterRef.current = filter;

  const term = useDebouncedValue(searchText.trim(), SEARCH_DEBOUNCE_MS);

  // Identifies the current search; responses for any other one are dropped
  const searchId = useRef(0);

  useEffect(() => {
    const id = ++searchId.current;
    if (!enabled) {
      setState({ entities: [], loadingState: 'idle' });
      return;
    }
    setState(prev => ({ ...prev, loadingState: 'loading', error: undefined }));
    catalogApi
      .queryEntities({
        filter: filterRef.current,
        fullTextFilter: term ? { term, fields: SEARCH_FIELDS } : undefined,
        orderFields: { field: 'metadata.name', order: 'asc' },
        limit: pageSize,
      })
      .then(
        response => {
          if (id === searchId.current) {
            setState({
              entities: response.items,
              cursor: response.pageInfo.nextCursor,
              loadingState: 'idle',
            });
          }
        },
        error => {
          if (id === searchId.current) {
            setState({ entities: [], loadingState: 'error', error });
          }
        },
      );
  }, [catalogApi, enabled, filterKey, term, pageSize]);

  const { cursor, loadingState } = state;
  const loadMore = useCallback(() => {
    if (!cursor) {
      return;
    }
    const id = searchId.current;
    setState(prev => ({ ...prev, loadingState: 'loadingMore' }));
    catalogApi.queryEntities({ cursor, limit: pageSize }).then(
      response => {
        if (id === searchId.current) {
          setState(prev => ({
            entities: [...prev.entities, ...response.items],
            cursor: response.pageInfo.nextCursor,
            loadingState: 'idle',
          }));
        }
      },
      error => {
        if (id === searchId.current) {
          // Keep what was loaded, and let the caller try again
          setState(prev => ({ ...prev, loadingState: 'error', error }));
        }
      },
    );
  }, [catalogApi, cursor, pageSize]);

  return {
    entities: state.entities,
    loadingState,
    error: state.error,
    hasMore: Boolean(cursor),
    // Not after a failure, which would otherwise be retried over and over
    loadMore: cursor && loadingState === 'idle' ? loadMore : undefined,
  };
}

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}
