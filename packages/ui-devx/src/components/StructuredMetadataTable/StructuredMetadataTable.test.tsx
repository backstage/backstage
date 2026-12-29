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
import { StructuredMetadataTable } from '.';

describe('StructuredMetadataTable', () => {
  it('renders nested values and elements with compact rows by default', () => {
    render(
      <StructuredMetadataTable
        aria-label="Deployment"
        metadata={{
          appName: <a href="/orders">Orders</a>,
          environments: [
            { isReady: true, replicas: 0 },
            { isReady: false, owner: <strong>Payments</strong> },
          ],
          resources: { limits: { cpu: 1, memory: '1Gi' }, ports: [80, 443] },
          empty: null,
        }}
      />,
    );
    expect(screen.getByRole('table', { name: 'Deployment' })).toHaveAttribute(
      'data-dense',
      'true',
    );
    expect(screen.getByRole('rowheader', { name: 'App Name' })).toHaveAttribute(
      'scope',
      'row',
    );
    expect(screen.getByRole('link', { name: 'Orders' })).toHaveAttribute(
      'href',
      '/orders',
    );
    expect(screen.getAllByText('Is Ready')).toHaveLength(2);
    expect(screen.getByRole('img', { name: 'true' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'false' })).toBeInTheDocument();
    expect(screen.getByText('Limits')).toBeInTheDocument();
    expect(screen.getByText('1Gi')).toBeInTheDocument();
    expect(screen.getByText('80').closest('ul')).toContainElement(
      screen.getByText('443'),
    );
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('Payments')).toBeInTheDocument();
    expect(screen.getByRole('row', { name: 'Empty' })).toBeInTheDocument();
  });

  it('falls back to the tree for unsupported YAML and handles circular references', () => {
    const shared = { count: BigInt(123) };
    const metadata = { first: shared, second: shared };
    Object.assign(shared, { parent: metadata });
    render(
      <StructuredMetadataTable
        metadata={metadata}
        options={{ nestedValuesAsYaml: true }}
      />,
    );
    expect(screen.getAllByText('123')).toHaveLength(2);
    expect(screen.getAllByText('[Circular]')).toHaveLength(4);
  });

  it('formats keys recursively except within serialized YAML', () => {
    const metadata = {
      links: [{ owner: <a href="/team">Team</a> }],
      envVars: [{ appName: 'orders' }],
      '': 'Unlabelled',
    };
    const titleFormat = (key: string) => key.toUpperCase();
    const { rerender } = render(
      <StructuredMetadataTable
        metadata={metadata}
        dense={false}
        options={{ titleFormat }}
      />,
    );
    expect(screen.getByRole('table')).toHaveAttribute('data-dense', 'false');
    expect(screen.getByText('APPNAME')).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Unlabelled' })).toHaveAttribute(
      'colspan',
      '2',
    );
    rerender(
      <StructuredMetadataTable
        metadata={metadata}
        options={{ titleFormat, nestedValuesAsYaml: true }}
      />,
    );
    expect(
      screen.getByRole('rowheader', { name: 'ENVVARS' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Team' })).toHaveAttribute(
      'href',
      '/team',
    );
    expect(screen.getByText('- appName: orders')).toBeInTheDocument();
  });
});
