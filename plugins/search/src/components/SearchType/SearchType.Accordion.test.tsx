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

import { ReactNode } from 'react';
import {
  mockApis,
  renderInTestApp,
  TestApiProvider,
} from '@backstage/test-utils';
import { act, waitFor } from '@testing-library/react';
import user from '@testing-library/user-event';
import {
  searchApiRef,
  SearchContextProvider,
} from '@backstage/plugin-search-react';
import { SearchType } from './SearchType';
import { configApiRef } from '@backstage/core-plugin-api';

const mockTypes = jest.fn((): string[] => []);
const mockFilters = { foo: 'bar' };
const setTypesMock = jest.fn();
const setPageCursorMock = jest.fn();

jest.mock('@backstage/plugin-search-react', () => ({
  ...jest.requireActual('@backstage/plugin-search-react'),
  useSearch: () => ({
    types: mockTypes(),
    setTypes: (types: any) => setTypesMock(types),
    pageCursor: '',
    setPageCursor: (pageCursor: any) => setPageCursorMock(pageCursor),
    term: 'abc',
    filters: mockFilters,
  }),
}));

describe('SearchType.Accordion', () => {
  const configApiMock = mockApis.config({
    data: {
      search: {
        query: {
          pagelimit: 10,
        },
      },
    },
  });

  const searchApiMock = { query: jest.fn() };

  const expectedLabel = 'Expected Label';
  const expectedType = {
    value: 'expected-type',
    name: 'Expected Type',
    icon: <></>,
  };

  beforeEach(() => {
    mockTypes.mockReturnValue([]);
    searchApiMock.query.mockResolvedValue({
      results: [],
      numberOfResults: 1234,
    });
  });

  const Wrapper = ({ children }: { children: ReactNode }) => {
    return (
      <TestApiProvider
        apis={[
          [searchApiRef, searchApiMock],
          [configApiRef, configApiMock],
        ]}
      >
        <SearchContextProvider>{children}</SearchContextProvider>
      </TestApiProvider>
    );
  };

  it('should render as expected', async () => {
    const { getByText } = await renderInTestApp(
      <Wrapper>
        <SearchType.Accordion name={expectedLabel} types={[expectedType]} />
      </Wrapper>,
    );

    // The given label should be rendered.
    expect(getByText(expectedLabel)).toBeInTheDocument();

    // "Collapse" is visible by default (element is not collapsed)
    expect(getByText('Collapse')).toBeInTheDocument();

    // The default "all" type should be rendered.
    expect(getByText('All')).toBeInTheDocument();

    // The given type is also visible
    expect(getByText(expectedType.name)).toBeInTheDocument();

    await act(() => Promise.resolve());
  });

  it('should set entire types array when a type is selected', async () => {
    const { getByText } = await renderInTestApp(
      <Wrapper>
        <SearchType.Accordion name={expectedLabel} types={[expectedType]} />
      </Wrapper>,
    );

    await user.click(getByText(expectedType.name));

    expect(setTypesMock).toHaveBeenCalledWith([expectedType.value]);
  });

  it('should reset types array when all is selected', async () => {
    mockTypes.mockReturnValue([expectedType.value]);
    const { getByText } = await renderInTestApp(
      <Wrapper>
        <SearchType.Accordion
          name={expectedLabel}
          defaultValue={expectedType.value}
          types={[expectedType]}
        />
      </Wrapper>,
    );

    await user.click(getByText('All'));

    expect(setTypesMock).toHaveBeenCalledWith([]);
  });

  it('should narrow the search when the first of several types is selected', async () => {
    mockTypes.mockReturnValue([expectedType.value, 'unknown']);
    setTypesMock.mockClear();
    setPageCursorMock.mockClear();
    const { getByText } = await renderInTestApp(
      <Wrapper>
        <SearchType.Accordion name={expectedLabel} types={[expectedType]} />
      </Wrapper>,
    );

    await user.click(getByText(expectedType.name));

    expect(setTypesMock).toHaveBeenCalledWith([expectedType.value]);
    expect(setPageCursorMock).toHaveBeenCalledWith(undefined);
  });

  it('should show the value of an unknown type when collapsed', async () => {
    mockTypes.mockReturnValue(['unknown']);
    const { getByRole } = await renderInTestApp(
      <Wrapper>
        <SearchType.Accordion name={expectedLabel} types={[expectedType]} />
      </Wrapper>,
    );

    await user.click(getByRole('button', { name: 'Collapse' }));

    expect(getByRole('button', { name: 'unknown' })).toBeInTheDocument();
  });

  it('should reset page cursor when a new type is selected', async () => {
    const { getByText } = await renderInTestApp(
      <Wrapper>
        <SearchType.Accordion name={expectedLabel} types={[expectedType]} />
      </Wrapper>,
    );

    await user.click(getByText(expectedType.name));

    expect(setPageCursorMock).toHaveBeenCalledWith(undefined);
  });

  it('should show result counts if enabled', async () => {
    const { getAllByText } = await renderInTestApp(
      <Wrapper>
        <SearchType.Accordion
          name={expectedLabel}
          showCounts
          types={[expectedType]}
        />
      </Wrapper>,
    );

    expect(searchApiMock.query).toHaveBeenCalledWith(
      {
        term: 'abc',
        types: [],
        filters: { foo: 'bar' },
        pageLimit: 0,
      },
      {
        signal: expect.any(AbortSignal),
      },
    );
    expect(searchApiMock.query).toHaveBeenCalledWith(
      {
        term: 'abc',
        types: [expectedType.value],
        filters: {},
        pageLimit: 0,
      },
      {
        signal: expect.any(AbortSignal),
      },
    );
    await waitFor(() => {
      const countLabels = getAllByText('1234 results');
      expect(countLabels.length).toEqual(2);
      expect(countLabels[0]).toBeInTheDocument();
    });
  });
});
