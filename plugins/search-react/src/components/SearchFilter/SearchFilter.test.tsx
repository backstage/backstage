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

import { screen, waitFor } from '@testing-library/react';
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

  it('Adds to and clears a checkbox filter that is a single string', async () => {
    await renderInTestApp(
      <TestApiProvider
        apis={[
          [searchApiRef, searchApiMock],
          [configApiRef, configApiMock],
        ]}
      >
        <SearchContextProvider
          initialState={{ ...initialState, filters: { [name]: values[0] } }}
        >
          <SearchFilter.Checkbox name={name} values={values} />
        </SearchContextProvider>
      </TestApiProvider>,
    );

    const checkbox = screen.getByRole('checkbox', { name: values[0] });
    expect(checkbox).toBeChecked();

    await userEvent.click(screen.getByRole('checkbox', { name: values[1] }));
    await waitFor(() => {
      expect(searchApiMock.query).toHaveBeenLastCalledWith(
        expect.objectContaining({ filters: { [name]: values } }),
        { signal: expect.any(AbortSignal) },
      );
    });

    await userEvent.click(checkbox);
    expect(checkbox).not.toBeChecked();

    await userEvent.click(screen.getByRole('checkbox', { name: values[1] }));
    await waitFor(() => {
      expect(searchApiMock.query).toHaveBeenLastCalledWith(
        expect.objectContaining({ filters: {} }),
        { signal: expect.any(AbortSignal) },
      );
    });
  });

  describe('Select', () => {
    it('Shows a selected value that is not among the values', async () => {
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [searchApiRef, searchApiMock],
            [configApiRef, configApiMock],
          ]}
        >
          <SearchContextProvider
            initialState={{ ...initialState, filters: { [name]: 'other' } }}
          >
            <SearchFilter.Select name={name} values={values} />
          </SearchContextProvider>
        </TestApiProvider>,
      );

      await userEvent.click(
        await screen.findByRole('button', { name: /other.*Field/ }),
      );

      expect(
        await screen.findByRole('option', { name: 'other' }),
      ).toHaveAttribute('aria-selected', 'true');
    });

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
        expect(screen.getByRole('button')).toBeEnabled();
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
      expect(screen.getByRole('option', { name: values[1] })).toHaveAttribute(
        'aria-selected',
        'false',
      );
      expect(screen.getByRole('option', { name: 'All' })).toHaveAttribute(
        'aria-selected',
        'false',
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
      expect(screen.getByRole('option', { name: values[1] })).toHaveAttribute(
        'aria-selected',
        'false',
      );
      expect(screen.getByRole('option', { name: 'All' })).toHaveAttribute(
        'aria-selected',
        'false',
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
