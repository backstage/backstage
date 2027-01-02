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

import { ReactNode, useMemo } from 'react';
import { PersistentVolumeClaimsDrawer } from './PersistentVolumeClaimsDrawer';
import type { V1PersistentVolumeClaim } from '@kubernetes/client-node';
import { Status } from '@backstage/ui-devx';
import { ResourceTable, ResourceTableColumn } from '../ResourceTable';

export type PersistentVolumeClaimsTableProps = {
  persistentVolumeClaims: V1PersistentVolumeClaim[];
  children?: ReactNode;
};

const PersistentVolumeClaimDrawerTrigger = ({
  persistentVolumeClaim,
}: {
  persistentVolumeClaim: V1PersistentVolumeClaim;
}) => {
  return (
    <PersistentVolumeClaimsDrawer
      persistentVolumeClaim={persistentVolumeClaim}
    />
  );
};

const renderPhaseStatus = (persistentVolumeClaim: V1PersistentVolumeClaim) => {
  const phase = persistentVolumeClaim.status?.phase;

  if (phase === 'Bound') {
    return <Status status="success">Bound</Status>;
  }
  if (phase === 'Pending') {
    return <Status status="pending">Pending</Status>;
  }
  if (phase === 'Lost') {
    return <Status status="danger">Lost</Status>;
  }
  return <>{phase ?? 'Unknown'}</>;
};

const columns: ResourceTableColumn<V1PersistentVolumeClaim & { id: string }>[] =
  [
    {
      id: 'name',
      isRowHeader: true,
      label: 'name',
      render: persistentVolumeClaim => {
        return (
          <PersistentVolumeClaimDrawerTrigger
            persistentVolumeClaim={persistentVolumeClaim}
          />
        );
      },
      size: 2.5,
    },
    { id: 'phase', label: 'phase', render: renderPhaseStatus, size: 1 },
    {
      id: 'status',
      label: 'status',
      render: persistentVolumeClaim =>
        persistentVolumeClaim.status?.phase ?? 'Unknown',
      size: 1,
    },
    {
      id: 'capacity',
      label: 'capacity',
      render: persistentVolumeClaim =>
        persistentVolumeClaim.status?.capacity?.storage ?? 'N/A',
      size: 1,
    },
    {
      id: 'volume',
      label: 'volume',
      render: persistentVolumeClaim =>
        persistentVolumeClaim.spec?.volumeName ?? 'N/A',
      size: 4,
    },
  ];

export const PersistentVolumeClaimsTable = ({
  persistentVolumeClaims,
}: PersistentVolumeClaimsTableProps) => {
  const data = useMemo(
    () =>
      persistentVolumeClaims.map((persistentVolumeClaim, i) => ({
        ...persistentVolumeClaim,
        id:
          persistentVolumeClaim.metadata?.uid ??
          persistentVolumeClaim.metadata?.name ??
          String(i),
      })),
    [persistentVolumeClaims],
  );

  return <ResourceTable columns={columns} data={data} />;
};
