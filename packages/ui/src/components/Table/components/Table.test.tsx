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

import { TestRouter } from '../../../testUtils/TestRouter';
import { fireEvent, render, screen } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { BUIProvider } from '../../../provider/BUIProvider';
import { Cell } from './Cell';
import { Table } from './Table';
import { useTable } from '../hooks/useTable';
import type { OffsetParams } from '../hooks/types';
import type { ColumnConfig } from '../types';

const routerFuture = {
  v7_startTransition: true,
  v7_relativeSplatPath: true,
} as const;

function LocationStatus() {
  return <span role="status">{useLocation().pathname}</span>;
}

function RouterFixture({ children }: PropsWithChildren) {
  return (
    <TestRouter
      basename="/app"
      initialEntries={['/app/catalog/entity/docs']}
      future={routerFuture}
    >
      <BUIProvider>
        <Routes>
          <Route path="catalog/entity/docs/*" element={children} />
        </Routes>
        <LocationStatus />
      </BUIProvider>
    </TestRouter>
  );
}

const paginationItems = Array.from({ length: 45 }, (_, id) => ({
  id,
  name: `Item ${id}`,
}));
const paginationColumns: ColumnConfig<(typeof paginationItems)[number]>[] = [
  {
    id: 'name',
    label: 'Name',
    isRowHeader: true,
    cell: item => <Cell>{item.name}</Cell>,
  },
];

function PaginationFixture({
  showFirstLastButtons,
}: {
  showFirstLastButtons?: boolean;
}) {
  const { tableProps } = useTable({
    mode: 'complete',
    data: paginationItems,
    paginationOptions: { pageSize: 10, showFirstLastButtons },
  });

  return <Table columnConfig={paginationColumns} {...tableProps} />;
}

describe('Table pagination', () => {
  it('shows first and last controls only when enabled', () => {
    const { rerender } = render(<PaginationFixture />);
    expect(
      screen.queryByRole('button', { name: 'First table page' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Last table page' }),
    ).not.toBeInTheDocument();
    rerender(<PaginationFixture showFirstLastButtons />);

    const firstPage = screen.getByRole('button', { name: 'First table page' });
    const lastPage = screen.getByRole('button', { name: 'Last table page' });
    expect(firstPage).toBeDisabled();
    expect(lastPage).toBeEnabled();

    fireEvent.click(lastPage);
    expect(screen.getByText('41 - 45 of 45')).toBeInTheDocument();
    expect(firstPage).toBeEnabled();
    expect(lastPage).toBeDisabled();

    fireEvent.click(firstPage);
    expect(screen.getByText('1 - 10 of 45')).toBeInTheDocument();
  });

  it('keeps the current page available when pagination requests fail', async () => {
    const failedOffsets = new Set([0, 10, 30, 40]);
    const getData = jest.fn(
      async ({ offset, pageSize }: OffsetParams<unknown>) => {
        if (failedOffsets.delete(offset)) {
          throw new Error(`Failed to fetch rows at offset ${offset}`);
        }
        return {
          data: paginationItems.slice(offset, offset + pageSize),
          totalCount: paginationItems.length,
        };
      },
    );

    function OffsetPaginationFixture() {
      const { tableProps } = useTable({
        mode: 'offset',
        getData,
        paginationOptions: {
          pageSize: 10,
          initialOffset: 20,
          showFirstLastButtons: true,
        },
      });
      return <Table columnConfig={paginationColumns} {...tableProps} />;
    }

    render(<OffsetPaginationFixture />);
    expect(await screen.findByText('Item 20')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Previous table page' }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Failed to fetch rows at offset 10',
    );
    expect(screen.getByText('Item 20')).toBeInTheDocument();
    expect(screen.getByText('21 - 30 of 45')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Previous table page' }),
    );
    expect(await screen.findByText('Item 10')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next table page' }));
    expect(screen.getByText('21 - 30 of 45')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next table page' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Failed to fetch rows at offset 30',
    );
    expect(screen.getByText('Item 20')).toBeInTheDocument();
    expect(screen.getByText('21 - 30 of 45')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Next table page' }));
    expect(await screen.findByText('Item 30')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'First table page' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Failed to fetch rows at offset 0',
    );
    expect(screen.getByText('Item 30')).toBeInTheDocument();
    expect(screen.getByText('31 - 40 of 45')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'First table page' }));
    expect(await screen.findByText('Item 0')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Last table page' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Failed to fetch rows at offset 40',
    );
    expect(screen.getByText('Item 0')).toBeInTheDocument();
    expect(screen.getByText('1 - 10 of 45')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Last table page' }));
    expect(await screen.findByText('Item 40')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(getData).toHaveBeenCalledTimes(9);
  });
});

describe('Table rowConfig navigation', () => {
  it('passes a relative getHref result to Row as an ordinary internal action', () => {
    const onClick = jest.fn();
    render(
      <RouterFixture>
        <Table
          columnConfig={[
            {
              id: 'name',
              label: 'Name',
              isRowHeader: true,
              cell: item => <Cell>{item.name}</Cell>,
            },
          ]}
          data={[{ id: 'child', name: 'Child' }]}
          pagination={{ type: 'none' }}
          rowConfig={{
            getHref: item => item.id,
            onClick,
          }}
        />
      </RouterFixture>,
    );

    const row = screen.getByRole('row', { name: 'Child' });
    expect(row).toHaveAttribute('data-href', '/app/catalog/entity/docs/child');
    fireEvent.click(row);
    expect(screen.getByRole('status')).toHaveTextContent(
      '/catalog/entity/docs/child',
    );
    expect(onClick).toHaveBeenCalledWith({ id: 'child', name: 'Child' });
  });
});
