/*
 * Copyright 2020 The Backstage Authors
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

import { renderInTestApp } from '@backstage/test-utils';
import { fireEvent, screen } from '@testing-library/react';
import { Table } from './Table';

const column1 = {
  title: 'Column 1',
  field: 'col1',
};

const column2 = {
  title: 'Column 2',
  field: 'col2',
};

const minProps = {
  columns: [column1, column2],
  data: [
    {
      col1: 'first value, first row',
      col2: 'second value, first row',
    },
    {
      col1: 'first value, second row',
      col2: 'second value, second row',
    },
  ],
};

describe('<Table />', () => {
  it('renders without exploding', async () => {
    const rendered = await renderInTestApp(<Table {...minProps} />);
    expect(rendered.getByText('second value, second row')).toBeInTheDocument();
  });

  it('renders loading without exploding', async () => {
    const rendered = await renderInTestApp(<Table {...minProps} isLoading />);
    expect(rendered.getByTestId('loading-indicator')).toBeInTheDocument();
  });

  it('supports the deprecated onDoubleRowClick callback', async () => {
    const onDoubleRowClick = jest.fn();
    const rendered = await renderInTestApp(
      <Table {...minProps} onDoubleRowClick={onDoubleRowClick} />,
    );

    const row = rendered.getByText('first value, first row').closest('tr')!;
    fireEvent.click(row);
    fireEvent.click(row);

    expect(onDoubleRowClick).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ col1: 'first value, first row' }),
      expect.any(Function),
    );
  });

  it('uses the supplied page and total count for pagination controls', async () => {
    const paginationProps = {
      ...minProps,
      options: { pageSize: 1, pageSizeOptions: [] },
      totalCount: 2,
    };
    const rendered = await renderInTestApp(
      <Table {...paginationProps} page={0} />,
    );

    expect(
      rendered.getByRole('button', { name: 'Previous Page' }),
    ).toBeDisabled();
    expect(rendered.getByRole('button', { name: 'Next Page' })).toBeEnabled();

    rendered.rerender(<Table {...paginationProps} page={1} />);

    expect(
      rendered.getByRole('button', { name: 'Previous Page' }),
    ).toBeEnabled();
    expect(rendered.getByRole('button', { name: 'Next Page' })).toBeDisabled();
  });

  it('preserves the page size selector and first/last page controls', async () => {
    const onRowsPerPageChange = jest.fn();
    await renderInTestApp(
      <Table
        columns={minProps.columns}
        data={Array.from({ length: 6 }, (_, index) => ({
          col1: `Row ${index}`,
          col2: '',
        }))}
        options={{ pageSize: 2, pageSizeOptions: [2, 4] }}
        onRowsPerPageChange={onRowsPerPageChange}
      />,
    );

    expect(screen.getByText('Row 0')).toBeInTheDocument();
    expect(screen.queryByText('Row 4')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Last Page' }));
    expect(screen.getByText('Row 4')).toBeInTheDocument();
    expect(screen.queryByText('Row 0')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'First Page' }));
    expect(screen.getByText('Row 0')).toBeInTheDocument();

    fireEvent.mouseDown(screen.getByText('2 rows'));
    fireEvent.click(await screen.findByRole('option', { name: '4' }));
    expect(onRowsPerPageChange).toHaveBeenCalledWith(4);
    expect(screen.getByText('Row 3')).toBeInTheDocument();
    expect(screen.queryByText('Row 4')).not.toBeInTheDocument();
  });

  it('disables column sorting when options.sorting is false', async () => {
    const columns = minProps.columns.map(column => ({
      ...column,
      sorting: true,
    }));
    const rendered = await renderInTestApp(
      <Table {...minProps} columns={columns} options={{ sorting: false }} />,
    );

    expect(rendered.queryByTestId('mtableheader-sortlabel')).toBeNull();
  });

  describe('with style rows', () => {
    describe('with CSS Properties object', () => {
      const styledColumn2 = {
        ...column2,
        cellStyle: {
          color: 'blue',
        },
      };

      it('renders non-highlighted correctly', async () => {
        const columns = [column1, styledColumn2];

        const rendered = await renderInTestApp(
          <Table data={minProps.data} columns={columns} />,
        );
        expect(rendered.getByText('second value, first row')).toHaveStyle({
          color: 'rgb(0, 0, 255)', // blue
        });
      });

      it('renders highlighted column correctly', async () => {
        const columns = [
          column1,
          {
            ...styledColumn2,
            highlight: true,
          },
        ];

        const rendered = await renderInTestApp(
          <Table data={minProps.data} columns={columns} />,
        );
        expect(rendered.getByText('second value, first row')).toHaveStyle({
          color: 'rgb(0, 0, 255)', // blue
          'font-weight': 700,
        });
      });
    });

    describe('with CSS Properties function', () => {
      const styledColumn2 = {
        ...column2,
        cellStyle: (
          _data: any,
          rowData: any & { tableData: { id: number } },
        ) => {
          return rowData.tableData.id % 2 === 0
            ? {
                color: 'green',
              }
            : {
                color: 'red',
              };
        },
      };

      it('renders non-highlighted columns correctly', async () => {
        const columns = [column1, styledColumn2];

        const rendered = await renderInTestApp(
          <Table data={minProps.data} columns={columns} />,
        );
        expect(rendered.getByText('second value, first row')).toHaveStyle({
          color: 'rgb(0, 128, 0)', // green
        });
        expect(rendered.getByText('second value, second row')).toHaveStyle({
          color: 'rgb(255, 0, 0)', // red
        });
      });

      it('renders highlighted columns correctly', async () => {
        const columns = [
          column1,
          {
            ...styledColumn2,
            highlight: true,
          },
        ];

        const rendered = await renderInTestApp(
          <Table data={minProps.data} columns={columns} />,
        );
        expect(rendered.getByText('second value, first row')).toHaveStyle({
          color: 'rgb(0, 128, 0)', // green
          'font-weight': 700,
        });
        expect(rendered.getByText('second value, second row')).toHaveStyle({
          color: 'rgb(255, 0, 0)', // red
          'font-weight': 700,
        });
      });
    });
  });

  describe('with style headers', () => {
    describe('with CSS properties object', () => {
      it('renders styled headers', async () => {
        const columns = [
          column1,
          {
            ...column2,
            headerStyle: {
              backgroundColor: 'pink',
            },
          },
        ];

        const rendered = await renderInTestApp(
          <Table data={minProps.data} columns={columns} />,
        );

        expect(rendered.getByText(column1.title).closest('th')).not.toHaveStyle(
          {
            backgroundColor: 'rgb(255, 192, 203)', // pink
          },
        );
        expect(rendered.getByText(column2.title).closest('th')).toHaveStyle({
          backgroundColor: 'rgb(255, 192, 203)', // pink
        });
      });

      it('renders styled headers with highlight', async () => {
        const columns = [
          {
            ...column1,
            highlight: true,
          },
          {
            ...column2,
            highlight: true,
            headerStyle: {
              backgroundColor: 'pink',
            },
          },
        ];

        const rendered = await renderInTestApp(
          <Table data={minProps.data} columns={columns} />,
        );

        const column1Header = rendered.getByText(column1.title).closest('th');
        expect(column1Header?.style.backgroundColor).toBe('');
        expect(column1Header?.style.color).toBe('rgb(0, 0, 0)');
        const column2Header = rendered.getByText(column2.title).closest('th');
        expect(column2Header?.style.backgroundColor).toBe('pink');
        expect(column2Header?.style.color).toBe('rgb(0, 0, 0)');
      });
    });
  });

  it('renders with subtitle', async () => {
    const rendered = await renderInTestApp(
      <Table subtitle="subtitle" {...minProps} />,
    );
    expect(rendered.getByText('subtitle')).toBeInTheDocument();
  });

  it('renders with both title and filters without layout issues', async () => {
    const rendered = await renderInTestApp(
      <Table
        title="My Table"
        filters={[
          {
            column: column1.title,
            type: 'select',
          },
        ]}
        {...minProps}
      />,
    );
    expect(rendered.getByText('My Table')).toBeInTheDocument();
    expect(rendered.getByText('Filters (0)')).toBeInTheDocument();
  });

  it('renders custom empty component if empty', async () => {
    const rendered = await renderInTestApp(
      <Table
        subtitle="subtitle"
        emptyContent={<div>EMPTY</div>}
        columns={minProps.columns}
        data={[]}
      />,
    );
    expect(rendered.getByText('EMPTY')).toBeInTheDocument();
  });

  describe('with custom components', () => {
    const CustomRow = ({ data }: any) => {
      return (
        <tr>
          <td>customised cell {data.col1}</td>
          <td>customised cell {data.col2}</td>
        </tr>
      );
    };

    it('should not override the toolbar implementation', async () => {
      const rendered = await renderInTestApp(
        <Table
          subtitle="subtitle"
          emptyContent={<div>EMPTY</div>}
          columns={minProps.columns}
          data={minProps.data}
          filters={[
            {
              column: column1.title,
              type: 'select',
            },
          ]}
          components={{
            Row: CustomRow,
          }}
        />,
      );

      expect(rendered.getByText('Filters (0)')).toBeInTheDocument();
    });

    it('should render the provided custom row component correctly', async () => {
      const rendered = await renderInTestApp(
        <Table
          subtitle="subtitle"
          emptyContent={<div>EMPTY</div>}
          columns={minProps.columns}
          data={minProps.data}
          components={{
            Row: CustomRow,
          }}
        />,
      );

      expect(
        rendered.getByText('customised cell first value, first row'),
      ).toBeInTheDocument();
    });
  });
});
