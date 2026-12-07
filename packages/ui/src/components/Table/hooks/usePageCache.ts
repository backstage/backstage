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

import { useState, useCallback, useRef, useEffect, useReducer } from 'react';

const FIRST_PAGE_CURSOR = Symbol('firstPage');

type CursorType = string | number;

type InternalCursor<TCursor extends CursorType> =
  | TCursor
  | typeof FIRST_PAGE_CURSOR;

interface PageEntry<T, TCursor extends CursorType> {
  data: T[] | undefined;
  nextCursor: InternalCursor<TCursor> | undefined;
  prevCursor: InternalCursor<TCursor> | undefined;
}

interface GetDataResult<T, TCursor extends CursorType> {
  data: T[];
  nextCursor?: TCursor;
  prevCursor?: TCursor;
  totalCount?: number;
}

/** @internal */
export interface UsePageCacheOptions<T, TCursor extends CursorType = string> {
  getData: (params: {
    cursor: TCursor | undefined;
    signal: AbortSignal;
  }) => Promise<GetDataResult<T, TCursor>>;
  initialCurrentCursor?: TCursor;
  /** Cursor used for the first page when resetting the cache. */
  resetCursor?: TCursor;
}

/** @internal */
export interface UsePageCacheResult<T, TCursor extends CursorType = string> {
  isPending: boolean;
  error: Error | undefined;
  data: T[] | undefined;
  totalCount: number | undefined;
  currentCursor: TCursor | undefined;
  hasPreviousPage: boolean;
  onPreviousPage: () => void;
  hasNextPage: boolean;
  onNextPage: () => void;
  onJumpToPage: (cursor: TCursor | undefined) => void;
  reload: (options?: { keepCurrentCursor?: boolean }) => void;
}

type Direction = 'mount' | 'reset' | 'refresh' | 'next' | 'prev' | 'jump';

class PageCacheStore<T, TCursor extends CursorType> {
  private cache = new Map<InternalCursor<TCursor>, PageEntry<T, TCursor>>();

  get(cursor: InternalCursor<TCursor>): PageEntry<T, TCursor> | undefined {
    return this.cache.get(cursor);
  }

  getOrCreate(cursor: InternalCursor<TCursor>): PageEntry<T, TCursor> {
    const existing = this.cache.get(cursor);
    if (existing) {
      return existing;
    }
    const entry: PageEntry<T, TCursor> = {
      data: undefined,
      nextCursor: undefined,
      prevCursor: undefined,
    };
    this.cache.set(cursor, entry);
    return entry;
  }

  clear() {
    this.cache.clear();
  }

  getTargetCursor(
    direction: Direction,
    currentCursor: InternalCursor<TCursor>,
    initialCurrentCursor: TCursor | undefined,
    resetCursor: TCursor | undefined,
    jumpCursor?: TCursor,
  ): InternalCursor<TCursor> | undefined {
    if (direction === 'mount') {
      return toInternalCursor(initialCurrentCursor);
    }
    if (direction === 'reset') {
      return toInternalCursor(resetCursor);
    }
    if (direction === 'refresh') {
      return currentCursor;
    }
    if (direction === 'jump') {
      return toInternalCursor(jumpCursor);
    }
    const currentEntry = this.cache.get(currentCursor);

    if (!currentEntry) {
      return;
    }

    return direction === 'next'
      ? currentEntry.nextCursor
      : currentEntry.prevCursor;
  }

  linkEntryToSource(
    entry: PageEntry<T, TCursor>,
    direction: Direction,
    currentCursor: InternalCursor<TCursor>,
  ) {
    if (direction === 'next') {
      entry.prevCursor = currentCursor;
    } else if (direction === 'prev') {
      entry.nextCursor = currentCursor;
    }
  }
}

function toInternalCursor<TCursor extends CursorType>(
  cursor: TCursor | undefined,
): InternalCursor<TCursor> {
  return cursor === undefined ? FIRST_PAGE_CURSOR : cursor;
}

function toExternalCursor<TCursor extends CursorType>(
  cursor: InternalCursor<TCursor>,
): TCursor | undefined {
  return cursor === FIRST_PAGE_CURSOR ? undefined : cursor;
}

/** @internal */
export function usePageCache<T, TCursor extends CursorType = string>(
  options: UsePageCacheOptions<T, TCursor>,
): UsePageCacheResult<T, TCursor> {
  const { getData, initialCurrentCursor, resetCursor } = options;

  const [currentCursor, setCurrentCursor] = useState<InternalCursor<TCursor>>(
    () => toInternalCursor(initialCurrentCursor),
  );

  const cacheStore = useRef(new PageCacheStore<T, TCursor>()).current;

  const [isPending, setIsPending] = useState(true);
  const [error, setError] = useState<Error | undefined>(undefined);
  const [totalCount, setTotalCount] = useState<number | undefined>(undefined);
  const [, notifyCacheUpdate] = useReducer(version => version + 1, 0);

  const abortControllerRef = useRef<AbortController | null>(null);

  const currentPage = cacheStore.get(currentCursor);
  const data = currentPage?.data;
  const hasNextPage = currentPage?.nextCursor !== undefined;
  const hasPreviousPage = currentPage?.prevCursor !== undefined;

  const goToPage = useCallback(
    async (direction: Direction, jumpCursor?: TCursor) => {
      const sourceCursor = currentCursor;
      const targetCursor = cacheStore.getTargetCursor(
        direction,
        sourceCursor,
        initialCurrentCursor,
        resetCursor,
        jumpCursor,
      );

      if (targetCursor === undefined) {
        return;
      }

      const existingEntry = cacheStore.get(targetCursor);
      if (existingEntry?.data !== undefined) {
        setCurrentCursor(targetCursor);
        setError(undefined);
        return;
      }

      const entry = cacheStore.getOrCreate(targetCursor);
      cacheStore.linkEntryToSource(entry, direction, sourceCursor);
      setCurrentCursor(targetCursor);

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      setIsPending(true);
      setError(undefined);

      try {
        const result = await getData({
          cursor: toExternalCursor(targetCursor),
          signal: abortController.signal,
        });

        if (abortController.signal.aborted) {
          return;
        }

        entry.data = result.data;

        if (entry.nextCursor === undefined && result.nextCursor !== undefined) {
          entry.nextCursor = result.nextCursor;
        }
        if (entry.prevCursor === undefined && result.prevCursor !== undefined) {
          entry.prevCursor = result.prevCursor;
        }

        if (result.totalCount !== undefined) {
          setTotalCount(result.totalCount);
        }

        notifyCacheUpdate();
        setIsPending(false);
      } catch (err) {
        if (abortController.signal.aborted) {
          return;
        }

        // Keep the last loaded page available when navigation fails.
        if (cacheStore.get(sourceCursor)?.data !== undefined) {
          setCurrentCursor(sourceCursor);
        }
        setError(err instanceof Error ? err : new Error(String(err)));
        setIsPending(false);
      }
    },
    [getData, initialCurrentCursor, resetCursor, currentCursor, cacheStore],
  );

  useEffect(() => {
    goToPage('mount');

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const onNextPage = useCallback(() => {
    if (isPending) return;
    const page = cacheStore.get(currentCursor);
    if (page?.nextCursor === undefined) return;
    goToPage('next');
  }, [isPending, currentCursor, goToPage, cacheStore]);

  const onPreviousPage = useCallback(() => {
    if (isPending) return;
    const page = cacheStore.get(currentCursor);
    if (page?.prevCursor === undefined) return;
    goToPage('prev');
  }, [isPending, currentCursor, goToPage, cacheStore]);

  const onJumpToPage = useCallback(
    (cursor: TCursor | undefined) => {
      if (isPending || toInternalCursor(cursor) === currentCursor) return;
      goToPage('jump', cursor);
    },
    [isPending, currentCursor, goToPage],
  );

  const reload = useCallback(
    (reloadOptions?: { keepCurrentCursor?: boolean }) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      cacheStore.clear();

      goToPage(reloadOptions?.keepCurrentCursor ? 'refresh' : 'reset');
    },
    [goToPage, cacheStore],
  );

  return {
    isPending,
    error,
    data,
    totalCount,
    currentCursor: toExternalCursor(currentCursor),
    hasPreviousPage,
    onPreviousPage,
    hasNextPage,
    onNextPage,
    onJumpToPage,
    reload,
  };
}
