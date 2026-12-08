/*
 * Copyright 2022 The Backstage Authors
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

import { act, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import userEvent from '@testing-library/user-event';

import { configApiRef } from '@backstage/core-plugin-api';

import { SearchContextProvider } from '../../context';
import { SearchFilter } from './SearchFilter';
import {
  mockApis,
  renderInTestApp,
  TestApiProvider,
} from '@backstage/test-utils';
import { searchApiRef } from '../../api';

describe('SearchFilter', () => {
  const initialState = {
    term: '',
    filters: {},
    types: [],
  };

  const label = 'Field';
  const name = 'field';
  const values = ['value1', 'value2'];
  const filters = { unrelated: 'unrelated' };

  const configApiMock = mockApis.config({
    data: {
      search: {
        query: {
          pagelimit: 10,
        },
      },
    },
  });

  const searchApiMock = { query: jest.fn().mockResolvedValue({ results: [] }) };

  afterAll(() => {
    jest.resetAllMocks();
  });

  // Renders a filter whose values prop the test can replace later, as when
  // the values come from a hook that loads them.
  let setChangingValues: (values: string[]) => void = () => {};
  function ChangingValues(props: {
    filter: typeof SearchFilter.Checkbox;
    initial: string[];
  }) {
    const [current, setCurrent] = useState(props.initial);
    setChangingValues = setCurrent;
    const Filter = props.filter;
    return (
      <TestApiProvider
        apis={[
          [searchApiRef, searchApiMock],
          [configApiRef, configApiMock],
        ]}
      >
        <SearchContextProvider initialState={initialState}>
          <Filter label={label} name={name} values={current} />
        </SearchContextProvider>
      </TestApiProvider>
    );
  }

  it('Check that element was rendered and received props', async () => {
    const CustomFilter = (props: { name: string }) => <h6>{props.name}</h6>;

    await renderInTestApp(
      <SearchFilter name={name} component={CustomFilter} />,
    );

    expect(screen.getByRole('heading', { name })).toBeInTheDocument();
  });

  describe('Checkbox', () => {
    it('Renders field name and values when provided as props', async () => {
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [searchApiRef, searchApiMock],
            [configApiRef, configApiMock],
          ]}
        >
          <SearchContextProvider initialState={initialState}>
            <SearchFilter.Checkbox label={label} name={name} values={values} />
          </SearchContextProvider>
        </TestApiProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText(label)).toBeInTheDocument();
      });

      expect(
        screen.getByRole('checkbox', { name: values[0] }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('checkbox', { name: values[1] }),
      ).toBeInTheDocument();
    });

    it('Renders values provided after the first render', async () => {
      await renderInTestApp(
        <ChangingValues filter={SearchFilter.Checkbox} initial={[]} />,
      );
      expect(screen.queryAllByRole('checkbox')).toHaveLength(0);

      act(() => setChangingValues(['value1', 'value2']));
      expect(
        await screen.findByRole('checkbox', { name: 'value1' }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('checkbox', { name: 'value2' }),
      ).toBeInTheDocument();

      act(() => setChangingValues(['value3']));
      expect(
        await screen.findByRole('checkbox', { name: 'value3' }),
      ).toBeInTheDocument();
      expect(screen.queryByRole('checkbox', { name: 'value1' })).toBeNull();

      act(() => setChangingValues([]));
      await waitFor(() =>
        expect(screen.queryAllByRole('checkbox')).toHaveLength(0),
      );
    });

    it('Renders correctly based on filter state', async () => {
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [searchApiRef, searchApiMock],
            [configApiRef, configApiMock],
          ]}
        >
          <SearchContextProvider
            initialState={{
              ...initialState,
              filters: {
                [name]: [values[1]],
              },
            }}
          >
            <SearchFilter.Checkbox label={label} name={name} values={values} />
          </SearchContextProvider>
        </TestApiProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText(label)).toBeInTheDocument();
      });

      expect(
        screen.getByRole('checkbox', { name: values[0] }),
      ).not.toBeChecked();
      expect(screen.getByRole('checkbox', { name: values[1] })).toBeChecked();
    });

    it('Renders correctly based on defaultValue', async () => {
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [searchApiRef, searchApiMock],
            [configApiRef, configApiMock],
          ]}
        >
          <SearchContextProvider initialState={initialState}>
            <SearchFilter.Checkbox
              label={label}
              name={name}
              values={values}
              defaultValue={[values[0]]}
            />
          </SearchContextProvider>
        </TestApiProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText(label)).toBeInTheDocument();
      });

      expect(screen.getByRole('checkbox', { name: values[0] })).toBeChecked();
      expect(
        screen.getByRole('checkbox', { name: values[1] }),
      ).not.toBeChecked();
    });

    it('Checking / unchecking a value sets filter state', async () => {
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [searchApiRef, searchApiMock],
            [configApiRef, configApiMock],
          ]}
        >
          <SearchContextProvider initialState={initialState}>
            <SearchFilter.Checkbox label={label} name={name} values={values} />
          </SearchContextProvider>
        </TestApiProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText(label)).toBeInTheDocument();
      });

      const checkBox = screen.getByRole('checkbox', { name: values[0] });

      // Check the box.
      await userEvent.click(checkBox);
      await waitFor(() => {
        expect(searchApiMock.query).toHaveBeenLastCalledWith(
          expect.objectContaining({ filters: { field: [values[0]] } }),
          { signal: expect.any(Object) },
        );
      });

      // Uncheck the box.
      await userEvent.click(checkBox);
      await waitFor(() => {
        expect(searchApiMock.query).toHaveBeenLastCalledWith(
          expect.objectContaining({ filters: {} }),
          { signal: expect.any(Object) },
        );
      });
    });

    it('Checking / unchecking a value maintains unrelated filter state', async () => {
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [searchApiRef, searchApiMock],
            [configApiRef, configApiMock],
          ]}
        >
          <SearchContextProvider initialState={{ ...initialState, filters }}>
            <SearchFilter.Checkbox label={label} name={name} values={values} />
          </SearchContextProvider>
        </TestApiProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText(label)).toBeInTheDocument();
      });

      const checkBox = screen.getByRole('checkbox', { name: values[0] });

      // Check the box.
      await userEvent.click(checkBox);
      await waitFor(() => {
        expect(searchApiMock.query).toHaveBeenLastCalledWith(
          expect.objectContaining({
            filters: { ...filters, field: [values[0]] },
          }),
          { signal: expect.any(Object) },
        );
      });

      // Uncheck the box.
      await userEvent.click(checkBox);
      await waitFor(() => {
        expect(searchApiMock.query).toHaveBeenLastCalledWith(
          expect.objectContaining({ filters }),
          { signal: expect.any(Object) },
        );
      });
    });
  });

  describe('Select', () => {
    it('Renders field name and values when provided as props', async () => {
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [searchApiRef, searchApiMock],
            [configApiRef, configApiMock],
          ]}
        >
          <SearchContextProvider initialState={initialState}>
            <SearchFilter.Select label={label} name={name} values={values} />
          </SearchContextProvider>
        </TestApiProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText(label)).toBeInTheDocument();
      });

      await userEvent.click(screen.getByRole('button'));

      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      });

      expect(
        screen.getByRole('option', { name: values[0] }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('option', { name: values[1] }),
      ).toBeInTheDocument();
    });

    it('Renders values provided after the first render', async () => {
      await renderInTestApp(
        <ChangingValues filter={SearchFilter.Select} initial={['value1']} />,
      );

      act(() => setChangingValues(['value2', 'value3']));
      await userEvent.click(await screen.findByRole('button'));
      expect(
        await screen.findByRole('option', { name: 'value2' }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('option', { name: 'value3' }),
      ).toBeInTheDocument();
      expect(screen.queryByRole('option', { name: 'value1' })).toBeNull();
    });

    it('Renders values when provided asynchronously', async () => {
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [searchApiRef, searchApiMock],
            [configApiRef, configApiMock],
          ]}
        >
          <SearchContextProvider initialState={initialState}>
            <SearchFilter.Select
              label={label}
              name={name}
              values={async () => values}
            />
          </SearchContextProvider>
        </TestApiProvider>,
      );

      await waitFor(() => {
        expect(screen.getByRole('button')).toBeInTheDocument();
        expect(
          screen.getByRole('button').getAttribute('aria-disabled'),
        ).not.toBe('true');
      });

      await userEvent.click(screen.getByRole('button'));

      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      });

      await waitFor(() => {
        expect(
          screen.getByRole('option', { name: values[0] }),
        ).toBeInTheDocument();
        expect(
          screen.getByRole('option', { name: values[1] }),
        ).toBeInTheDocument();
      });
    });

    it('Renders correctly based on filter state', async () => {
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [searchApiRef, searchApiMock],
            [configApiRef, configApiMock],
          ]}
        >
          <SearchContextProvider
            initialState={{
              ...initialState,
              filters: {
                [name]: values[0],
              },
            }}
          >
            <SearchFilter.Select label={label} name={name} values={values} />
          </SearchContextProvider>
        </TestApiProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText(label)).toBeInTheDocument();
      });

      await userEvent.click(screen.getByRole('button'));

      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      });

      expect(screen.getByRole('option', { name: values[0] })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(
        screen.getByRole('option', { name: values[1] }),
      ).not.toHaveAttribute('aria-selected');
      expect(screen.getByRole('option', { name: 'All' })).not.toHaveAttribute(
        'aria-selected',
      );
    });

    it('Renders correctly based on defaultValue', async () => {
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [searchApiRef, searchApiMock],
            [configApiRef, configApiMock],
          ]}
        >
          <SearchContextProvider initialState={initialState}>
            <SearchFilter.Select
              name={name}
              label={label}
              values={values}
              defaultValue={values[0]}
            />
          </SearchContextProvider>
        </TestApiProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText(label)).toBeInTheDocument();
      });

      await userEvent.click(screen.getByRole('button'));

      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      });

      expect(screen.getByRole('option', { name: values[0] })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      expect(
        screen.getByRole('option', { name: values[1] }),
      ).not.toHaveAttribute('aria-selected');
      expect(screen.getByRole('option', { name: 'All' })).not.toHaveAttribute(
        'aria-selected',
      );
    });

    it('Selecting a value sets filter state', async () => {
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [searchApiRef, searchApiMock],
            [configApiRef, configApiMock],
          ]}
        >
          <SearchContextProvider initialState={initialState}>
            <SearchFilter.Select label={label} name={name} values={values} />
          </SearchContextProvider>
        </TestApiProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText(label)).toBeInTheDocument();
      });

      const button = screen.getByRole('button');

      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      });

      await userEvent.click(screen.getByRole('option', { name: values[0] }));

      await waitFor(() => {
        expect(searchApiMock.query).toHaveBeenLastCalledWith(
          expect.objectContaining({
            filters: { [name]: values[0] },
          }),
          { signal: expect.any(AbortSignal) },
        );
      });

      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      });

      await userEvent.click(screen.getByRole('option', { name: 'All' }));

      await waitFor(() => {
        expect(searchApiMock.query).toHaveBeenLastCalledWith(
          expect.objectContaining({
            filters: {},
          }),
          { signal: expect.any(AbortSignal) },
        );
      });
    });

    it('Selecting a value maintains unrelated filter state', async () => {
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [searchApiRef, searchApiMock],
            [configApiRef, configApiMock],
          ]}
        >
          <SearchContextProvider
            initialState={{
              ...initialState,
              filters,
            }}
          >
            <SearchFilter.Select label={label} name={name} values={values} />
          </SearchContextProvider>
        </TestApiProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText(label)).toBeInTheDocument();
      });

      const button = screen.getByRole('button');

      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      });

      await userEvent.click(screen.getByRole('option', { name: values[0] }));

      await waitFor(() => {
        expect(searchApiMock.query).toHaveBeenLastCalledWith(
          expect.objectContaining({
            filters: { ...filters, [name]: values[0] },
          }),
          { signal: expect.any(AbortSignal) },
        );
      });

      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      });

      await userEvent.click(screen.getByRole('option', { name: 'All' }));

      await waitFor(() => {
        expect(searchApiMock.query).toHaveBeenLastCalledWith(
          expect.objectContaining({ filters }),
          { signal: expect.any(AbortSignal) },
        );
      });
    });
  });
});
