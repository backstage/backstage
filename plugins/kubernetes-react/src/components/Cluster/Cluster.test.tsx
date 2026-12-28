/*
 * Copyright 2021 The Backstage Authors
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

import { fireEvent, screen } from '@testing-library/react';
import { renderInTestApp } from '@backstage/test-utils';
import { Cluster } from './Cluster';
import { DetectedErrorsContext } from '../../hooks/useMatchingErrors';

jest.mock('../../hooks');
import * as oneDeployment from '../../__fixtures__/1-deployments.json';

describe('Cluster', () => {
  it('render 1 cluster', async () => {
    await renderInTestApp(
      <Cluster
        {...({
          clusterObjects: {
            cluster: {
              name: 'cluster-1',
            },
            resources: [
              {
                type: 'deployments',
                resources: oneDeployment.deployments,
              },
              {
                type: 'replicasets',
                resources: oneDeployment.replicaSets,
              },
              {
                type: 'pods',
                resources: oneDeployment.pods,
              },
            ],
            podMetrics: [],
            errors: [],
          },
          podsWithErrors: new Set<string>(),
        } as any)}
      />,
    );

    expect(screen.getByText('cluster-1')).toBeInTheDocument();
    expect(screen.getByText('10 pods')).toBeInTheDocument();
  });

  it('renders title', async () => {
    await renderInTestApp(
      <Cluster
        {...({
          clusterObjects: {
            cluster: {
              name: 'cluster-1',
              title: 'Cluster Number One',
            },
            resources: [],
            podMetrics: [],
            errors: [],
          },
          podsWithErrors: new Set<string>(),
        } as any)}
      />,
    );

    expect(screen.getByText('Cluster Number One')).toBeInTheDocument();
  });

  const multiNamespaceObjects = {
    cluster: {
      name: 'cluster-1',
    },
    resources: [
      {
        type: 'deployments',
        resources: [
          { metadata: { name: 'api-1', namespace: 'team-b' } },
          { metadata: { name: 'api-2', namespace: 'team-a' } },
        ],
      },
      {
        type: 'pods',
        resources: [
          { metadata: { name: 'api-1', namespace: 'team-b' } },
          { metadata: { name: 'api-2', namespace: 'team-b' } },
          { metadata: { name: 'web-1', namespace: 'team-a' } },
          // Same name as the failing pod in team-b, but healthy
          { metadata: { name: 'api-2', namespace: 'team-a' } },
          // A namespace with nothing but a pod
          { metadata: { name: 'migrate-1', namespace: 'batch' } },
        ],
      },
      {
        type: 'configmaps',
        resources: [{ metadata: { name: 'config-1', namespace: 'team-a' } }],
      },
      {
        type: 'persistentvolumes',
        resources: [{ metadata: { name: 'pv-1' } }],
      },
    ],
    podMetrics: [],
    errors: [],
  };

  it('groups resources by namespace', async () => {
    const podError = (name: string, namespace: string) => ({
      type: 'containers-not-ready',
      severity: 6,
      message: 'container not ready',
      sourceRef: { name, namespace, kind: 'Pod', apiGroup: 'v1' },
      occurrenceCount: 1,
    });
    await renderInTestApp(
      <DetectedErrorsContext.Provider
        value={
          [podError('api-2', 'team-b'), podError('migrate-1', 'batch')] as any
        }
      >
        <Cluster
          {...({
            clusterObjects: multiNamespaceObjects,
            podsWithErrors: new Set<string>(['api-2', 'migrate-1']),
            groupBy: 'namespace',
          } as any)}
        />
      </DetectedErrorsContext.Provider>,
    );

    // The cluster accordion only mounts its content once expanded
    fireEvent.click(screen.getByText('cluster-1'));
    expect(await screen.findByText('team-a')).toBeInTheDocument();

    // Namespaces are sorted, with cluster-scoped resources last. batch only
    // has a pod, but still gets a section.
    const namespaces = screen
      .getAllByText(/^(batch|team-a|team-b|Cluster-scoped)$/)
      .map(e => e.textContent);
    expect(namespaces).toEqual(['batch', 'team-a', 'team-b', 'Cluster-scoped']);
    expect(screen.getAllByText('Namespace')).toHaveLength(3);

    // Cluster summary
    expect(screen.getByText('5 pods')).toBeInTheDocument();
    expect(screen.getByText('2 pods with errors')).toBeInTheDocument();
    // Namespace summaries: batch, then team-a and team-b
    expect(screen.getByText('1 pod')).toBeInTheDocument();
    expect(screen.getAllByText('2 pods')).toHaveLength(2);
    // batch and team-b only: the healthy api-2 in team-a is not counted
    expect(screen.getAllByText('1 pod with errors')).toHaveLength(2);

    expect(screen.queryByText('Workloads')).not.toBeInTheDocument();
  });

  it('counts pods with errors by name when no detected errors are provided', async () => {
    await renderInTestApp(
      <Cluster
        {...({
          clusterObjects: multiNamespaceObjects,
          podsWithErrors: new Set<string>(['migrate-1']),
          groupBy: 'namespace',
        } as any)}
      />,
    );

    fireEvent.click(screen.getByText('cluster-1'));
    expect(await screen.findByText('batch')).toBeInTheDocument();

    // Once for the cluster and once for batch
    expect(screen.getAllByText('1 pod with errors')).toHaveLength(2);
  });

  it('groups resources by type', async () => {
    await renderInTestApp(
      <Cluster
        {...({
          clusterObjects: multiNamespaceObjects,
          podsWithErrors: new Set<string>(),
          groupBy: 'type',
        } as any)}
      />,
    );

    fireEvent.click(screen.getByText('cluster-1'));
    expect(await screen.findByText('Workloads')).toBeInTheDocument();

    expect(screen.getByText('Configuration')).toBeInTheDocument();
    expect(screen.getByText('Storage')).toBeInTheDocument();
    // Groups without resources are hidden
    expect(screen.queryByText('Networking')).not.toBeInTheDocument();

    expect(screen.getByText('2 resources')).toBeInTheDocument();
    expect(screen.getAllByText('1 resource')).toHaveLength(2);
    expect(screen.queryByText('Namespace')).not.toBeInTheDocument();
  });
});
