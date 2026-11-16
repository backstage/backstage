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

import { renderInTestApp, TestApiProvider } from '@backstage/test-utils';
import { ReactNode } from 'react';
import { screen } from '@testing-library/react';
import { kubernetesProxyApiRef } from '../../../api';
import { PodLogs } from './PodLogs';

// The log only shows the lines that fit, and jsdom has no layout
jest.mock('react-virtualized-auto-sizer', () => ({
  __esModule: true,
  default: (props: {
    children: (size: { width: number; height: number }) => ReactNode;
  }) => <>{props.children({ width: 400, height: 200 })}</>,
}));

describe('PodLogs', () => {
  const renderLogs = (getPodLogs: jest.Mock) =>
    renderInTestApp(
      <TestApiProvider apis={[[kubernetesProxyApiRef, { getPodLogs }]]}>
        <PodLogs
          containerScope={{
            podName: 'some-pod',
            podNamespace: 'default',
            containerName: 'some-container',
            cluster: { name: 'some-cluster' },
          }}
        />
      </TestApiProvider>,
    );

  it('shows why the logs could not be fetched', async () => {
    await renderLogs(jest.fn().mockRejectedValue(new Error('no access')));

    expect(await screen.findByRole('alert')).toHaveTextContent('no access');
  });

  it('says when there are no logs', async () => {
    await renderLogs(jest.fn().mockResolvedValue({ text: '' }));

    expect(await screen.findByText('No logs emitted')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the logs', async () => {
    // jsdom has no ResizeObserver
    window.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    await renderLogs(
      jest.fn().mockResolvedValue({ text: 'first line\nsecond line' }),
    );

    expect(await screen.findByText('first line')).toBeInTheDocument();
    expect(screen.getByText('second line')).toBeInTheDocument();
    expect(screen.queryByText('No logs emitted')).not.toBeInTheDocument();
  });
});
