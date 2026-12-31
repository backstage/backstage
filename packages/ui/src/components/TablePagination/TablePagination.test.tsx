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

import { fireEvent, render, screen } from '@testing-library/react';
import { BUIProvider } from '../../provider/BUIProvider';
import { TablePagination } from '.';

afterEach(() => {
  jest.restoreAllMocks();
});

describe('TablePagination', () => {
  it('translates the default page sizes through the host', () => {
    render(
      <BUIProvider
        useTranslation={() => (key, fallback, values) =>
          key === 'tablePagination.pageSize'
            ? `Visa ${values?.count} resultat`
            : fallback}
      >
        <TablePagination
          pageSize={10}
          hasNextPage
          hasPreviousPage={false}
          onNextPage={jest.fn()}
          onPreviousPage={jest.fn()}
        />
      </BUIProvider>,
    );
    const select = screen.getByRole('button', {
      name: /Select table page size/,
    });
    expect(select).toHaveTextContent('Visa 10 resultat');
    fireEvent.click(select);
    expect(
      screen.getByRole('option', { name: 'Visa 5 resultat' }),
    ).toBeInTheDocument();
  });

  it('formats singular defaults and preserves caller-provided labels', () => {
    const props = {
      pageSize: 1,
      totalCount: 1,
      hasNextPage: false,
      hasPreviousPage: false,
      onNextPage: jest.fn(),
      onPreviousPage: jest.fn(),
    };
    const { rerender } = render(
      <TablePagination {...props} pageSizeOptions={[1]} />,
    );
    const select = screen.getByRole('button', {
      name: /Select table page size/,
    });
    expect(select).toHaveTextContent('Show 1 result');
    expect(screen.getByText('1 item')).toBeInTheDocument();

    rerender(
      <TablePagination
        {...props}
        pageSizeOptions={[{ value: 1, label: 'Single' }]}
        getLabel={() => 'Only item'}
      />,
    );
    expect(select).toHaveTextContent('Single');
    expect(screen.getByText('Only item')).toBeInTheDocument();
  });

  it('keeps the page size select in sync with the pageSize prop', () => {
    const onPageSizeChange = jest.fn();
    const { rerender } = render(
      <TablePagination
        pageSize={10}
        offset={0}
        totalCount={25}
        hasNextPage
        hasPreviousPage={false}
        onNextPage={jest.fn()}
        onPreviousPage={jest.fn()}
        onPageSizeChange={onPageSizeChange}
      />,
    );

    const select = screen.getByRole('button', {
      name: /Select table page size/,
    });
    expect(select).toHaveTextContent('Show 10 results');

    rerender(
      <TablePagination
        pageSize={20}
        offset={0}
        totalCount={25}
        hasNextPage
        hasPreviousPage={false}
        onNextPage={jest.fn()}
        onPreviousPage={jest.fn()}
        onPageSizeChange={onPageSizeChange}
      />,
    );

    expect(select).toHaveTextContent('Show 20 results');

    fireEvent.click(select);
    fireEvent.click(screen.getByRole('option', { name: 'Show 5 results' }));
    expect(onPageSizeChange).toHaveBeenCalledWith(5);
    expect(select).toHaveTextContent('Show 20 results');
  });

  it('renders pagination without a page size select when options are empty', () => {
    render(
      <TablePagination
        pageSize={10}
        pageSizeOptions={[]}
        offset={0}
        totalCount={25}
        hasNextPage
        hasPreviousPage={false}
        onNextPage={jest.fn()}
        onPreviousPage={jest.fn()}
        onPageSizeChange={jest.fn()}
      />,
    );

    expect(screen.getByText('1 - 10 of 25')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Next table page' }),
    ).toBeEnabled();
    expect(
      screen.queryByRole('button', { name: /Select table page size/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'First table page' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Last table page' }),
    ).not.toBeInTheDocument();
  });

  it('toggles first and last controls and disables them at the boundaries', () => {
    const onFirstPage = jest.fn();
    const onLastPage = jest.fn();
    const props = {
      pageSize: 10,
      totalCount: 25,
      onFirstPage,
      onLastPage,
      onNextPage: jest.fn(),
      onPreviousPage: jest.fn(),
    };
    const { rerender } = render(
      <TablePagination
        {...props}
        offset={0}
        hasNextPage
        hasPreviousPage={false}
      />,
    );

    expect(
      screen.queryByRole('button', { name: 'First table page' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Last table page' }),
    ).not.toBeInTheDocument();

    rerender(
      <TablePagination
        {...props}
        showFirstLastButtons
        offset={0}
        hasNextPage
        hasPreviousPage={false}
      />,
    );

    const firstPage = screen.getByRole('button', { name: 'First table page' });
    const lastPage = screen.getByRole('button', { name: 'Last table page' });
    expect(firstPage).toBeDisabled();
    expect(lastPage).toBeEnabled();
    fireEvent.click(lastPage);
    expect(onLastPage).toHaveBeenCalledTimes(1);

    rerender(
      <TablePagination
        {...props}
        showFirstLastButtons
        offset={20}
        hasNextPage={false}
        hasPreviousPage
      />,
    );
    expect(firstPage).toBeEnabled();
    expect(lastPage).toBeDisabled();
    fireEvent.click(firstPage);
    expect(onFirstPage).toHaveBeenCalledTimes(1);

    rerender(
      <TablePagination
        {...props}
        showFirstLastButtons={false}
        offset={0}
        hasNextPage
        hasPreviousPage={false}
      />,
    );
    expect(
      screen.queryByRole('button', { name: 'First table page' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Last table page' }),
    ).not.toBeInTheDocument();

    rerender(
      <TablePagination
        {...props}
        showFirstLastButtons
        offset={undefined}
        hasNextPage
        hasPreviousPage={false}
        onFirstPage={undefined}
        onLastPage={undefined}
      />,
    );
    expect(
      screen.queryByRole('button', { name: 'First table page' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Last table page' }),
    ).not.toBeInTheDocument();
  });

  it('falls back to the first option when pageSize is unavailable', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    render(
      <TablePagination
        pageSize={7}
        pageSizeOptions={[10, 25, 50]}
        offset={0}
        totalCount={25}
        hasNextPage
        hasPreviousPage={false}
        onNextPage={jest.fn()}
        onPreviousPage={jest.fn()}
        onPageSizeChange={jest.fn()}
      />,
    );

    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('pageSize 7 is not in pageSizeOptions'),
    );
    expect(
      screen.getByRole('button', { name: /Select table page size/ }),
    ).toHaveTextContent('Show 10 results');
    expect(screen.getByText('1 - 10 of 25')).toBeInTheDocument();
  });
});
