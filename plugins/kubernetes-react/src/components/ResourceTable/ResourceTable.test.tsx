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

import { renderInTestApp } from '@backstage/test-utils';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ResourceTable } from './ResourceTable';

describe('ResourceTable', () => {
  const columns = [
    {
      id: 'name',
      label: 'name',
      render: (item: { id: string }) => item.id,
      isRowHeader: true,
    },
  ];

  it('shows five rows per page', async () => {
    const data = [1, 2, 3, 4, 5, 6].map(n => ({ id: `pod-${n}` }));
    await renderInTestApp(<ResourceTable columns={columns} data={data} />);

    expect(screen.getByRole('rowheader', { name: 'pod-5' })).toBeVisible();
    expect(screen.queryByText('pod-6')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(screen.getByRole('rowheader', { name: 'pod-6' })).toBeVisible();
    expect(screen.queryByText('pod-5')).not.toBeInTheDocument();
  });

  it('shows every row when a resource is listed twice', async () => {
    const data = ['pod-1', 'pod-2', 'pod-1'].map(id => ({ id, name: id }));
    await renderInTestApp(
      <ResourceTable
        columns={[
          {
            id: 'name',
            label: 'name',
            render: (item: { id: string; name: string }) => item.name,
            isRowHeader: true,
          },
        ]}
        data={data}
      />,
    );

    expect(
      screen.getAllByRole('rowheader').map(cell => cell.textContent),
    ).toEqual(['pod-1', 'pod-2', 'pod-1']);
  });

  it('says when there is nothing to show', async () => {
    await renderInTestApp(<ResourceTable columns={columns} data={[]} />);

    expect(screen.getByText('No records to display')).toBeInTheDocument();
  });
});
