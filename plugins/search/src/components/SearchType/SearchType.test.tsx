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

import { configApiRef } from '@backstage/core-plugin-api';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  SearchContextProvider,
  searchApiRef,
} from '@backstage/plugin-search-react';
import { SearchType } from './SearchType';
import {
  mockApis,
  renderInTestApp,
  TestApiProvider,
} from '@backstage/test-utils';

describe('SearchType', () => {
  const initialState = {
    term: '',
    filters: {},
    types: [],
  };

  const name = 'field';
  const values = ['value1', 'value2'];
  const typeValues = ['preselected'];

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

  describe('Type Filter', () => {
    it('Renders field name and values when provided as props', async () => {
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [configApiRef, configApiMock],
            [searchApiRef, searchApiMock],
          ]}
        >
          <SearchContextProvider initialState={initialState}>
            <SearchType name={name} values={values} />
          </SearchContextProvider>
        </TestApiProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText('Field')).toBeInTheDocument();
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

    it('Renders correctly based on type filter state', async () => {
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [configApiRef, configApiMock],
            [searchApiRef, searchApiMock],
          ]}
        >
          <SearchContextProvider
            initialState={{
              ...initialState,
              types: [values[0]],
            }}
          >
            <SearchType name={name} values={values} />
          </SearchContextProvider>
        </TestApiProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText('Field')).toBeInTheDocument();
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
    });

    it('Renders correctly based on type filter defaultValue', async () => {
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [configApiRef, configApiMock],
            [searchApiRef, searchApiMock],
          ]}
        >
          <SearchContextProvider initialState={initialState}>
            <SearchType name={name} values={values} defaultValue={values[0]} />
          </SearchContextProvider>
        </TestApiProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText('Field')).toBeInTheDocument();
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
    });

    it('Selecting a value sets type filter state', async () => {
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [configApiRef, configApiMock],
            [searchApiRef, searchApiMock],
          ]}
        >
          <SearchContextProvider initialState={initialState}>
            <SearchType name={name} values={values} />
          </SearchContextProvider>
        </TestApiProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText('Field')).toBeInTheDocument();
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
            types: [values[0]],
          }),
          {
            signal: expect.any(AbortSignal),
          },
        );
      });

      // The list stays open, so that several types can be picked
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    it('Selecting a value returns to the first page', async () => {
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [configApiRef, configApiMock],
            [searchApiRef, searchApiMock],
          ]}
        >
          <SearchContextProvider
            initialState={{ ...initialState, pageCursor: 'page2' }}
          >
            <SearchType name={name} values={values} />
          </SearchContextProvider>
        </TestApiProvider>,
      );

      await userEvent.click(screen.getByRole('button'));
      await userEvent.click(
        await screen.findByRole('option', { name: values[0] }),
      );

      await waitFor(() => {
        expect(searchApiMock.query).toHaveBeenLastCalledWith(
          expect.objectContaining({
            types: [values[0]],
            pageCursor: undefined,
          }),
          { signal: expect.any(AbortSignal) },
        );
      });
    });

    it('Selecting none defaults to empty state', async () => {
      await renderInTestApp(
        <TestApiProvider
          apis={[
            [configApiRef, configApiMock],
            [searchApiRef, searchApiMock],
          ]}
        >
          <SearchContextProvider
            initialState={{
              ...initialState,
              types: typeValues,
            }}
          >
            <SearchType name={name} values={values} />
          </SearchContextProvider>
        </TestApiProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText('Field')).toBeInTheDocument();
      });

      const button = screen.getByRole('button');

      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      });

      // Selected types are listed even if they aren't among the values
      expect(
        screen.getByRole('option', { name: typeValues[0] }),
      ).toHaveAttribute('aria-selected', 'true');

      await userEvent.click(screen.getByRole('option', { name: values[0] }));

      await waitFor(() => {
        expect(searchApiMock.query).toHaveBeenLastCalledWith(
          expect.objectContaining({
            types: [...typeValues, values[0]],
          }),
          {
            signal: expect.any(AbortSignal),
          },
        );
      });

      // The list stays open, so that several types can be picked
      await userEvent.click(screen.getByRole('option', { name: values[0] }));

      await waitFor(() => {
        expect(searchApiMock.query).toHaveBeenLastCalledWith(
          expect.objectContaining({
            types: typeValues,
          }),
          {
            signal: expect.any(AbortSignal),
          },
        );
      });
    });
  });
});
