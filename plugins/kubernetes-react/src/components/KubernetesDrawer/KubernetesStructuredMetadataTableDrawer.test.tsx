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
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { kubernetesClusterLinkFormatterApiRef } from '../../api';
import { ClusterContext } from '../../hooks';
import { KubernetesStructuredMetadataTableDrawer } from './KubernetesStructuredMetadataTableDrawer';

describe('KubernetesStructuredMetadataTableDrawer', () => {
  it('opens with a link to the dashboard, and closes', async () => {
    const formatClusterLink = jest
      .fn()
      .mockResolvedValue('https://k8s.example.com/some-object');
    await renderInTestApp(
      <TestApiProvider
        apis={[[kubernetesClusterLinkFormatterApiRef, { formatClusterLink }]]}
      >
        <ClusterContext.Provider
          value={{
            name: 'some-cluster',
            dashboardUrl: 'https://k8s.example.com',
          }}
        >
          <KubernetesStructuredMetadataTableDrawer
            object={{ metadata: { name: 'some-object' } }}
            renderObject={() => ({ replicas: 3 })}
            kind="Deployment"
          />
        </ClusterContext.Provider>
      </TestApiProvider>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'some-object' }));
    const link = await screen.findByRole('link', {
      name: /Open Kubernetes Dashboard.*Opens in a new window/,
    });
    expect(link).toHaveAttribute('href', 'https://k8s.example.com/some-object');
    expect(link).toHaveAttribute('target', '_blank');
    expect(screen.getByText('replicas')).toBeInTheDocument();
    expect(
      screen.getByRole('dialog', { name: 'some-object' }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /close/i }));
    expect(screen.queryByText('replicas')).not.toBeInTheDocument();
  });
});
