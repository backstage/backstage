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

import { ReactNode, useContext, useMemo } from 'react';
import { PodDrawer } from './PodDrawer';
import {
  containersReady,
  containerStatuses,
  podStatusToCpuUtil,
  podStatusToMemoryUtil,
  totalRestarts,
} from '../../utils/pod';
import { ClusterContext } from '../../hooks/Cluster';
import { useMatchingErrors } from '../../hooks/useMatchingErrors';
import { Pod } from 'kubernetes-models/v1/Pod';
import type { V1Pod } from '@kubernetes/client-node';
import { usePodMetrics } from '../../hooks/usePodMetrics';
import { ResourceTable, ResourceTableColumn } from '../ResourceTable';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import { kubernetesReactTranslationRef } from '../../translation';

/**
 *
 *
 * @public
 */
export const READY_COLUMNS: PodColumns = 'READY';

/**
 *
 *
 * @public
 */
export const RESOURCE_COLUMNS: PodColumns = 'RESOURCE';

/**
 *
 *
 * @public
 */
export type PodColumns = 'READY' | 'RESOURCE';

/**
 *
 *
 * @public
 */
export type PodsTablesProps = {
  pods: Pod | V1Pod[];
  extraColumns?: PodColumns[];
  children?: ReactNode;
};

type PodRow = Pod & { id: string };

const PodDrawerTrigger = ({ pod }: { pod: Pod }) => {
  const errors = useMatchingErrors({
    kind: 'Pod',
    apiVersion: 'v1',
    metadata: pod.metadata,
  });
  return (
    <PodDrawer
      podAndErrors={{
        pod: pod as any,
        cluster: useContext(ClusterContext),
        errors: errors,
      }}
    />
  );
};

const Cpu = ({ clusterName, pod }: { clusterName: string; pod: Pod }) => {
  const metrics = usePodMetrics(clusterName, pod);
  const { t } = useTranslationRef(kubernetesReactTranslationRef);

  if (!metrics) {
    return <>{t('podsTable.unknown')}</>;
  }

  return <>{podStatusToCpuUtil(metrics)}</>;
};

const Memory = ({ clusterName, pod }: { clusterName: string; pod: Pod }) => {
  const metrics = usePodMetrics(clusterName, pod);
  const { t } = useTranslationRef(kubernetesReactTranslationRef);

  if (!metrics) {
    return <>{t('podsTable.unknown')}</>;
  }

  return <>{podStatusToMemoryUtil(metrics)}</>;
};

/**
 *
 *
 * @public
 */
export const PodsTable = ({ pods, extraColumns = [] }: PodsTablesProps) => {
  const cluster = useContext(ClusterContext);
  const { t } = useTranslationRef(kubernetesReactTranslationRef);

  const showReady = extraColumns.includes(READY_COLUMNS);
  const showResources = extraColumns.includes(RESOURCE_COLUMNS);

  const columns = useMemo(() => {
    const result: ResourceTableColumn<PodRow>[] = [
      {
        id: 'name',
        label: t('podsTable.columns.name'),
        render: pod => <PodDrawerTrigger pod={pod} />,
        isRowHeader: true,
        size: 2,
      },
      {
        id: 'phase',
        label: t('podsTable.columns.phase'),
        render: pod => pod.status?.phase ?? t('podsTable.unknown'),
      },
      {
        id: 'status',
        label: t('podsTable.columns.status'),
        render: containerStatuses,
        size: 2,
      },
    ];
    if (showReady) {
      result.push(
        {
          id: 'containersReady',
          label: t('podsTable.columns.containersReady'),
          render: containersReady,
        },
        {
          id: 'totalRestarts',
          label: t('podsTable.columns.totalRestarts'),
          render: totalRestarts,
        },
      );
    }
    if (showResources) {
      result.push(
        {
          id: 'cpuUsage',
          label: t('podsTable.columns.cpuUsage'),
          render: pod => <Cpu clusterName={cluster.name} pod={pod} />,
          size: 1.5,
        },
        {
          id: 'memoryUsage',
          label: t('podsTable.columns.memoryUsage'),
          render: pod => <Memory clusterName={cluster.name} pod={pod} />,
          size: 1.5,
        },
      );
    }
    return result;
  }, [t, cluster.name, showReady, showResources]);

  const data = useMemo(
    () =>
      (pods as Pod[]).map((pod, i) => ({
        ...pod,
        id: pod.metadata?.uid ?? pod.metadata?.name ?? String(i),
      })) as PodRow[],
    [pods],
  );

  return <ResourceTable columns={columns} data={data} />;
};
