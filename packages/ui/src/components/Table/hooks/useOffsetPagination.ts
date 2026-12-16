/*
 * Copyright 2025 The Backstage Authors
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
import { useState, useCallback } from 'react';
import type { TableItem } from '../types';
import type {
  UseTableOffsetOptions,
  OffsetParams,
  QueryState,
  PaginationResult,
} from './types';
import { usePageCache } from './usePageCache';
import { useStableCallback } from './useStableCallback';
import { useDebouncedReload } from './useDebouncedReload';
import { getEffectivePageSize } from './getEffectivePageSize';

export function useOffsetPagination<T extends TableItem, TFilter>(
  options: UseTableOffsetOptions<T, TFilter>,
  query: QueryState<TFilter>,
): PaginationResult<T> & { reload: () => void } {
  const { getData: getDataProp, paginationOptions = {} } = options;
  const { initialOffset = 0 } = paginationOptions;
  const defaultPageSize = getEffectivePageSize(paginationOptions);

  const getData = useStableCallback(getDataProp);
  const { sort, filter, search } = query;

  const [pageSize, setPageSize] = useState(defaultPageSize);

  const wrappedGetData = useCallback(
    async ({
      cursor,
      signal,
    }: {
      cursor: number | undefined;
      signal: AbortSignal;
    }) => {
      const currentOffset = cursor ?? 0;

      const params: OffsetParams<TFilter> = {
        offset: currentOffset,
        pageSize,
        sort,
        filter,
        search,
        signal,
      };

      const response = await getData(params);

      const prevCursor =
        currentOffset > 0 ? Math.max(0, currentOffset - pageSize) : undefined;
      const nextCursor =
        currentOffset + pageSize < response.totalCount
          ? currentOffset + pageSize
          : undefined;

      return {
        data: response.data,
        prevCursor,
        nextCursor,
        totalCount: response.totalCount,
      };
    },
    [getData, pageSize, sort, filter, search],
  );

  const cache = usePageCache<T, number>({
    getData: wrappedGetData,
    initialCurrentCursor: Math.max(initialOffset, 0),
    resetCursor: 0,
  });

  // Disable navigation until the pending reload completes to not load stale cached pages.
  const { hasPendingReload, reloadNow } = useDebouncedReload(
    query,
    pageSize,
    cache.reload,
  );

  const onPageSizeChange = useCallback(
    (newSize: number) => setPageSize(newSize),
    [],
  );

  const onFirstPage = useCallback(() => {
    if (hasPendingReload) return;
    cache.onJumpToPage(0);
  }, [cache.onJumpToPage, hasPendingReload]);

  const onNextPage = useCallback(() => {
    if (hasPendingReload) return;
    cache.onNextPage();
  }, [cache.onNextPage, hasPendingReload]);

  const onPreviousPage = useCallback(() => {
    if (hasPendingReload) return;
    cache.onPreviousPage();
  }, [cache.onPreviousPage, hasPendingReload]);

  const onLastPage = useCallback(() => {
    if (hasPendingReload) return;
    if (cache.totalCount === undefined || cache.totalCount === 0) return;
    const lastOffset = Math.floor((cache.totalCount - 1) / pageSize) * pageSize;
    cache.onJumpToPage(lastOffset);
  }, [cache.totalCount, cache.onJumpToPage, pageSize, hasPendingReload]);

  return {
    data: cache.data,
    isPending: cache.isPending || hasPendingReload,
    error: cache.error,
    totalCount: cache.totalCount,
    offset: cache.currentCursor ?? 0,
    pageSize,
    hasNextPage: !hasPendingReload && cache.hasNextPage,
    hasPreviousPage: !hasPendingReload && cache.hasPreviousPage,
    onFirstPage,
    onNextPage,
    onPreviousPage,
    onLastPage,
    onPageSizeChange,
    reload: reloadNow,
  };
}
