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

import { act, render, screen } from '@testing-library/react';
import { DefaultProgress } from './DefaultProgress';

it('delays the indeterminate loading indicator and cancels pending timers on unmount', () => {
  jest.useFakeTimers();
  try {
    const { unmount } = render(<DefaultProgress />);
    act(() => {
      jest.advanceTimersByTime(249);
    });
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(
      screen.getByRole('progressbar', { name: 'Loading' }),
    ).not.toHaveAttribute('aria-valuenow');
    unmount();

    render(<DefaultProgress />).unmount();
    expect(jest.getTimerCount()).toBe(0);
  } finally {
    jest.useRealTimers();
  }
});
