/*
 * Copyright 2021 The Backstage Authors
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

import { fireEvent, waitFor, screen } from '@testing-library/react';
import { EntitySearchBar } from './EntitySearchBar';
import { EntityTextFilter } from '../../filters';
import { MockEntityListContextProvider } from '@backstage/plugin-catalog-react/testUtils';
import { renderInTestApp } from '@backstage/test-utils';

describe('EntitySearchBar', () => {
  it('should display search value and execute set callback', async () => {
    const updateFilters = jest.fn();

    await renderInTestApp(
      <MockEntityListContextProvider
        value={{
          updateFilters,
          queryParameters: {
            text: 'hello',
          },
        }}
      >
        <EntitySearchBar />
      </MockEntityListContextProvider>,
    );

    const searchInput = screen.getByDisplayValue('hello');
    expect(searchInput).toBeInTheDocument();

    // The initial value is applied after the debounce delay, so wait for that
    // to happen before changing it, rather than racing against it
    await waitFor(() =>
      expect(updateFilters).toHaveBeenLastCalledWith({
        text: new EntityTextFilter('hello'),
      }),
    );

    fireEvent.change(searchInput, { target: { value: 'world' } });
    await waitFor(() =>
      expect(updateFilters).toHaveBeenLastCalledWith({
        text: new EntityTextFilter('world'),
      }),
    );

    fireEvent.change(searchInput, { target: { value: '' } });
    await waitFor(() =>
      expect(updateFilters).toHaveBeenLastCalledWith({
        text: undefined,
      }),
    );
  });
});
