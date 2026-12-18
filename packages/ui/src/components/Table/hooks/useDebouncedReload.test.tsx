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

import { act, renderHook } from '@testing-library/react';
import { useDebouncedReload } from './useDebouncedReload';

afterEach(() => {
  jest.useRealTimers();
});

describe('useDebouncedReload', () => {
  it('keeps a pending reload when its callback changes', () => {
    // Changing the reload callback must preserve the existing debounce timer.
    // When that timer expires, it should call the latest reload callback.
    jest.useFakeTimers();
    const originalReload = jest.fn();
    const latestReload = jest.fn();
    const { result, rerender } = renderHook(
      ({ search, reload }: { search: string; reload: () => void }) =>
        useDebouncedReload(
          {
            sort: null,
            filter: undefined,
            search,
            setSort: jest.fn(),
            setFilter: jest.fn(),
            setSearch: jest.fn(),
          },
          10,
          reload,
        ),
      { initialProps: { search: '', reload: originalReload } },
    );

    rerender({ search: 'updated', reload: originalReload });
    expect(result.current.hasPendingReload).toBe(true);
    rerender({ search: 'updated', reload: latestReload });

    act(() => jest.advanceTimersByTime(200));
    expect(originalReload).not.toHaveBeenCalled();
    expect(latestReload).toHaveBeenCalledTimes(1);
    expect(result.current.hasPendingReload).toBe(false);
  });
});
