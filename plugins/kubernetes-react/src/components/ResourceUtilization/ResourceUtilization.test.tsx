/*
 * Copyright 2023 The Backstage Authors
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

import { act, screen } from '@testing-library/react';
import { ResourceUtilization } from './ResourceUtilization';
import { renderInTestApp } from '@backstage/test-utils';

describe('ResourceUtilization', () => {
  it('should render utilization', async () => {
    await renderInTestApp(
      <ResourceUtilization
        title="some-title"
        usage="1000"
        total="10000"
        totalFormatted="15%"
      />,
    );

    expect(screen.getByText('some-title: 15%')).toBeInTheDocument();
    expect(screen.getByText('usage: 10%')).toBeInTheDocument();
  });

  it('no usage when compressed', async () => {
    await renderInTestApp(
      <ResourceUtilization
        compressed
        title="some-title"
        usage="1000"
        total="10000"
        totalFormatted="15%"
      />,
    );

    expect(screen.getByText('some-title: 15%')).toBeInTheDocument();
    expect(screen.queryByText('usage: 10%')).toBeNull();

    const meter = screen.getByRole('meter', { name: 'some-title: 15%' });
    expect(meter).toHaveAttribute('aria-valuenow', '10');
    act(() => meter.focus());
    expect(await screen.findByRole('tooltip')).toHaveTextContent('10%');
  });

  it('caps the meter while reporting actual usage, and handles missing capacity and invalid usage', async () => {
    await renderInTestApp(
      <>
        <ResourceUtilization
          title="CPU"
          usage={125}
          total={100}
          totalFormatted="100m"
        />
        <ResourceUtilization
          title="Memory"
          usage={10}
          total={0}
          totalFormatted="0MiB"
        />
        <ResourceUtilization
          title="Invalid"
          usage="invalid"
          total={10}
          totalFormatted="10"
        />
      </>,
    );

    expect(screen.getByText('usage: —')).toBeInTheDocument();
    const cpu = screen.getByRole('meter', { name: 'CPU: 100m' });
    expect(cpu).toHaveAttribute('aria-valuenow', '100');
    expect(cpu).toHaveAttribute('aria-valuetext', '125%');
    expect(screen.getByText('usage: 125%')).toBeInTheDocument();
    act(() => cpu.focus());
    expect(await screen.findByRole('tooltip')).toHaveTextContent('125%');
    expect(screen.getByRole('meter', { name: 'Memory: 0MiB' })).toHaveAttribute(
      'aria-valuenow',
      '0',
    );
    expect(
      screen.queryByRole('meter', { name: 'Invalid: 10' }),
    ).not.toBeInTheDocument();
  });
});
