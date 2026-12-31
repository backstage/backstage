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

import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('renders a heading with optional guidance and an accessible action', () => {
    const ref = createRef<HTMLDivElement>();
    const onClear = jest.fn();
    const { rerender } = render(
      <EmptyState
        ref={ref}
        className="results"
        mt="2"
        role="region"
        aria-label="Results"
        title="No matches"
        description={
          <>
            Try a different <strong>filter</strong>.
          </>
        }
        icon={<svg role="img" aria-label="Search" />}
        action={<button onClick={onClear}>Clear filters</button>}
      />,
    );

    expect(screen.getByRole('region', { name: 'Results' })).toBe(ref.current);
    expect(ref.current).toHaveClass('bui-EmptyState', 'results');
    expect(ref.current).not.toHaveAttribute('mt');
    expect(
      screen.getByRole('heading', { name: 'No matches', level: 2 }),
    ).toBeInTheDocument();
    expect(screen.getByRole('paragraph')).toHaveTextContent(
      'Try a different filter.',
    );
    expect(screen.getByRole('img', { hidden: true })).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(onClear).toHaveBeenCalledTimes(1);

    rerender(<EmptyState title="No components" />);
    expect(
      screen.getByRole('heading', { name: 'No components' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('paragraph')).not.toBeInTheDocument();
    expect(screen.queryByRole('img', { hidden: true })).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
