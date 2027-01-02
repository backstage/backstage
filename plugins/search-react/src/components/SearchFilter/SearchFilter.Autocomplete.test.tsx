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

import {
  mockApis,
  renderInTestApp,
  TestApiProvider,
} from '@backstage/test-utils';
import { JsonObject } from '@backstage/types';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { searchApiRef } from '../../api';
import { SearchContextProvider, useSearch } from '../../context';
import { SearchFilter } from './SearchFilter';
import { SearchAutocompleteFilterProps } from './SearchFilter.Autocomplete';
import { configApiRef } from '@backstage/core-plugin-api';

const SearchContextFilterSpy = () => {
  const { filters } = useSearch();
  return <output>{JSON.stringify(filters)}</output>;
};

describe('SearchFilter.Autocomplete', () => {
  const configApiMock = mockApis.config({
    data: { search: { query: { pageLimit: 100 } } },
  });
  const searchApiMock = { query: jest.fn().mockResolvedValue({ results: [] }) };

  const name = 'field';
  const values = ['value1', 'value2'];

  const renderFilter = (
    props: Partial<SearchAutocompleteFilterProps> = {},
    filters: JsonObject = {},
  ) =>
    renderInTestApp(
      <TestApiProvider
        apis={[
          [searchApiRef, searchApiMock],
          [configApiRef, configApiMock],
        ]}
      >
        <SearchContextProvider initialState={{ term: '', types: [], filters }}>
          <SearchFilter.Autocomplete name={name} values={values} {...props} />
          <SearchContextFilterSpy />
        </SearchContextProvider>
      </TestApiProvider>,
    );

  const expectFilters = (filters: JsonObject) =>
    expect(screen.getByRole('status', { hidden: true })).toHaveTextContent(
      JSON.stringify(filters),
    );

  it('loads values for the input and keeps the label of the selected value', async () => {
    const loadValues = jest.fn(async (partial: string) =>
      partial === 'two'
        ? [{ value: '2', label: 'Number two' }]
        : [{ value: '1', label: 'Number one' }],
    );
    await renderFilter({ values: loadValues, valuesDebounceMs: 0 });

    await userEvent.click(screen.getByRole('button', { name: /Field/ }));
    expect(
      await screen.findByRole('option', { name: 'Number one' }),
    ).toBeInTheDocument();

    await userEvent.type(screen.getByRole('searchbox'), 'two');
    await userEvent.click(
      await screen.findByRole('option', { name: 'Number two' }),
    );

    expectFilters({ [name]: '2' });
    expect(loadValues).toHaveBeenCalledWith('two');
    expect(screen.getByRole('button', { name: /Field/ })).toHaveTextContent(
      'Number two',
    );
  });

  it('shows that values are loading', async () => {
    await renderFilter({ values: () => new Promise(() => {}) });

    const button = screen.getByRole('button', { name: /Field/ });
    expect(button).toHaveTextContent('All');
    await userEvent.click(button);

    expect(await screen.findByRole('listbox')).toBeInTheDocument();
    expect(
      screen.queryByRole('option', { name: 'All' }),
    ).not.toBeInTheDocument();
  });

  it('filters the values by the input', async () => {
    await renderFilter({ values: async () => values, valuesDebounceMs: 0 });

    await userEvent.click(screen.getByRole('button', { name: /Field/ }));
    await screen.findByRole('option', { name: values[0] });
    await userEvent.type(screen.getByRole('searchbox'), '2');

    expect(
      await screen.findByRole('option', { name: values[1] }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('option', { name: values[0] }),
    ).not.toBeInTheDocument();
  });

  it('selects and clears a single value', async () => {
    await renderFilter(
      { label: 'My field', defaultValue: values[1] },
      { unrelated: 'value' },
    );

    const button = screen.getByRole('button', { name: /My field/ });
    expect(button).toHaveTextContent(values[1]);
    expectFilters({ unrelated: 'value', [name]: values[1] });

    await userEvent.click(button);
    await userEvent.click(
      await screen.findByRole('option', { name: values[0] }),
    );
    expect(button).toHaveTextContent(values[0]);
    expectFilters({ unrelated: 'value', [name]: values[0] });

    await userEvent.click(button);
    await userEvent.click(await screen.findByRole('option', { name: 'All' }));
    expect(button).toHaveTextContent('All');
    expectFilters({ unrelated: 'value' });
  });

  it('selects and clears multiple values', async () => {
    await renderFilter(
      { multiple: true, defaultValue: [values[0]] },
      { unrelated: 'value' },
    );

    const button = screen.getByRole('button', { name: /Field/ });
    expect(button).toHaveTextContent(values[0]);

    await userEvent.click(button);
    await userEvent.type(screen.getByRole('searchbox'), 'value');
    await userEvent.click(
      await screen.findByRole('option', { name: values[1] }),
    );
    expect(screen.getByRole('searchbox')).toHaveValue('value');
    expectFilters({ unrelated: 'value', [name]: values });

    await userEvent.click(screen.getByRole('option', { name: values[0] }));
    await userEvent.click(screen.getByRole('option', { name: values[1] }));
    expectFilters({ unrelated: 'value' });

    await userEvent.click(screen.getByRole('option', { name: values[0] }));
    await userEvent.click(screen.getByRole('option', { name: values[1] }));
    expectFilters({ unrelated: 'value', [name]: values });
    await userEvent.clear(screen.getByRole('searchbox'));
    await userEvent.click(await screen.findByRole('option', { name: 'All' }));
    expectFilters({ unrelated: 'value' });
    await userEvent.keyboard('{Escape}');
    expect(button).toHaveTextContent('All');
  });

  it('shows the values from the context', async () => {
    await renderFilter({ multiple: true }, { [name]: [...values, 'other'] });

    const button = screen.getByRole('button', { name: /Field/ });
    for (const value of [...values, 'other']) {
      expect(button).toHaveTextContent(value);
    }
  });
});
