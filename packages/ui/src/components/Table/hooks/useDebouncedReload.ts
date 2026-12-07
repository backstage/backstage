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

import { useEffect, useState } from 'react';
import type { QueryState } from './types';
import { useStableCallback } from './useStableCallback';

/**
 * Triggers a debounced reload when query or pageSize changes.
 * Debouncing reduces backend load during rapid changes (e.g., typing in search).
 * Returns whether a reload for the current inputs is still queued.
 */
/** @internal */
export function useDebouncedReload<TFilter>(
  query: QueryState<TFilter>,
  pageSize: number,
  reload: () => void,
  delay: number = 200,
): boolean {
  const { sort, filter, search } = query;
  // Track the inputs used for the last reload, not the last render. Until the
  // timer fires, pagination must treat pages cached for those inputs as stale.
  const [lastReloaded, setLastReloaded] = useState(() => ({
    sort,
    filter,
    search,
    pageSize,
  }));
  // Changing pages changes the cache's reload callback. Keep the pending timer
  // across that render while still calling the latest version when it fires.
  const stableReload = useStableCallback(reload);
  const hasPendingReload =
    lastReloaded.sort !== sort ||
    lastReloaded.filter !== filter ||
    lastReloaded.search !== search ||
    lastReloaded.pageSize !== pageSize;

  useEffect(() => {
    if (!hasPendingReload) {
      return undefined;
    }
    const timer = setTimeout(() => {
      stableReload();
      setLastReloaded({ sort, filter, search, pageSize });
    }, delay);
    return () => clearTimeout(timer);
  }, [sort, filter, search, pageSize, stableReload, hasPendingReload, delay]);

  return hasPendingReload;
}
