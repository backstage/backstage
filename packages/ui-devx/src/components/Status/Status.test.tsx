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
import { Box, BUIProvider } from '@backstage/ui';
import { Status } from './Status';

describe('Status', () => {
  it('uses the host translation for an icon-only status', () => {
    render(
      <BUIProvider
        useTranslation={() => (key, fallback) =>
          key === 'status.pending' ? 'Väntar' : fallback}
      >
        <Status status="pending" />
      </BUIProvider>,
    );
    expect(screen.getByRole('img', { name: 'Väntar' })).toBeInTheDocument();
  });

  it('exposes a visible label without announcing the icon twice', () => {
    render(
      <Box bg="success">
        <Status status="success" className="health">
          Healthy
        </Status>
      </Box>,
    );

    const status = screen.getByText('Healthy');
    expect(status).toHaveClass('bui-Status', 'health');
    expect(status).toHaveAttribute('data-status', 'success');
    expect(status).toHaveAttribute('data-on-bg', 'success');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('keeps an accessible name when a conditional label is empty', () => {
    const { rerender } = render(<Status status="pending">{false}</Status>);
    expect(screen.getByRole('img', { name: 'pending' })).toBeInTheDocument();

    const emptyLabel = '';
    rerender(
      <Status status="warning" aria-label="Degraded">
        {emptyLabel}
      </Status>,
    );
    expect(screen.getByRole('img', { name: 'Degraded' })).toBeInTheDocument();

    rerender(<Status status="pending">{[]}</Status>);
    expect(screen.getByRole('img', { name: 'pending' })).toBeInTheDocument();

    rerender(
      <Status status="pending">
        <>{[false, null, [' ']]}</>
      </Status>,
    );
    expect(screen.getByRole('img', { name: 'pending' })).toBeInTheDocument();

    rerender(
      <Status status="success">
        <>{[false, 0]}</>
      </Status>,
    );
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('names standalone icons and allows decorative icons to be hidden', () => {
    const { rerender } = render(<Status status="pending" />);
    expect(screen.getByRole('img', { name: 'pending' })).toBeInTheDocument();

    rerender(<Status status="running" aria-label="Deploying" />);
    expect(screen.getByRole('img', { name: 'Deploying' })).toHaveAttribute(
      'data-status',
      'running',
    );

    rerender(<Status status="danger" aria-hidden />);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});
