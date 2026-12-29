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

import { render, screen } from '@testing-library/react';
import { MetadataTable } from '.';

describe('MetadataTable', () => {
  it('renders nested values and elements with original keys by default', () => {
    render(
      <MetadataTable
        aria-label="Deployment"
        data={{
          appName: <a href="/orders">Orders</a>,
          environments: [
            { isReady: true, replicas: 0 },
            { isReady: false, owner: <strong>Payments</strong> },
          ],
          resources: { limits: { cpu: 1, memory: '1Gi' }, ports: [80, 443] },
          empty: null,
          missing: undefined,
          object: {},
          list: [],
          blank: '',
        }}
      />,
    );
    const list = screen.getByLabelText('Deployment');
    expect(list.tagName).toBe('DL');
    expect(screen.getAllByRole('term')[0]).toHaveTextContent('appName');
    expect(screen.getAllByRole('definition')[0]).toHaveTextContent('Orders');
    expect(screen.getByRole('link', { name: 'Orders' })).toHaveAttribute(
      'href',
      '/orders',
    );
    expect(screen.getAllByText('isReady')).toHaveLength(2);
    expect(screen.getByRole('img', { name: 'true' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'false' })).toBeInTheDocument();
    expect(screen.getByText('limits')).toBeInTheDocument();
    expect(screen.getByText('1Gi')).toBeInTheDocument();
    expect(screen.getByText('80').closest('[role="list"]')).toContainElement(
      screen.getByText('443'),
    );
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('Payments')).toBeInTheDocument();
    for (const [label, expected] of Object.entries({
      empty: 'null',
      missing: '—',
      object: '{}',
      list: '[]',
      blank: '',
    })) {
      expect(
        screen.getByText(label).closest('dt')?.nextElementSibling?.textContent,
      ).toBe(expected);
    }
  });

  it('preserves keyed controls when values are reordered', () => {
    interface Settings {
      fields: React.ReactElement[];
    }
    const fields = [
      <input key="a" aria-label="First" />,
      <input key="b" aria-label="Second" />,
    ];
    const data: Settings = { fields };
    const { rerender } = render(<MetadataTable data={data} />);
    const first = screen.getByRole('textbox', { name: 'First' });
    first.focus();
    rerender(<MetadataTable data={{ fields: [...fields].reverse() }} />);
    expect(screen.getAllByRole('textbox')[1]).toBe(first);
    expect(first).toHaveFocus();
  });

  it('renders shared objects and stops at circular references', () => {
    const shared = { count: BigInt(123) };
    const metadata = { first: shared, second: shared };
    Object.assign(shared, { parent: metadata });
    render(<MetadataTable data={metadata} />);
    expect(screen.getAllByText('123')).toHaveLength(2);
    expect(screen.getAllByText('[Circular]')).toHaveLength(2);
  });

  it('formats keys recursively and supports custom table labels and styles', () => {
    const metadata = {
      links: [{ owner: <a href="/team">Team</a> }],
      envVars: [{ appName: 'orders' }],
      '': 'Unlabelled',
    };
    const formatKey = (key: string) => key.toUpperCase();
    render(
      <>
        <h2 id="config">Configuration</h2>
        <MetadataTable
          data={metadata}
          formatKey={formatKey}
          aria-labelledby="config"
          className="settings"
          style={{ maxWidth: 640 }}
        />
      </>,
    );
    const table = screen.getByLabelText('Configuration').parentElement;
    expect(table).toHaveClass('settings');
    expect(table).toHaveStyle({ maxWidth: '640px' });
    expect(screen.getByText('APPNAME')).toBeInTheDocument();
    expect(screen.getByText('Unlabelled').closest('dd')).toBeInTheDocument();
    expect(screen.getByText('ENVVARS').closest('dt')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Team' })).toHaveAttribute(
      'href',
      '/team',
    );
  });
});
