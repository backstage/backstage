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
import { PersistentVolumesDrawer } from './PersistentVolumesDrawer';
import type { V1PersistentVolume } from '@kubernetes/client-node';
import { Status } from '@backstage/ui-devx';
import { ResourceTable, ResourceTableColumn } from '../ResourceTable';
import { getPersistentVolumeType } from '../../utils/persistentVolumes';

export type PersistentVolumesTableProps = {
  persistentVolumes: V1PersistentVolume[];
  children?: ReactNode;
};

const PersistentVolumeDrawerTrigger = ({
  persistentVolume,
}: {
  persistentVolume: V1PersistentVolume;
}) => {
  return <PersistentVolumesDrawer persistentVolume={persistentVolume} />;
};

const renderPhaseStatus = (persistentVolume: V1PersistentVolume) => {
  const phase = persistentVolume.status?.phase;

  if (phase === 'Bound') {
    return <Status status="success">Bound</Status>;
  }
  if (phase === 'Available') {
    return <Status status="pending">Available</Status>;
  }
  if (phase === 'Released') {
    return <Status status="pending">Released</Status>;
  }
  if (phase === 'Pending') {
    return <Status status="pending">Pending</Status>;
  }
  if (phase === 'Failed') {
    return <Status status="danger">Failed</Status>;
  }
  return <>{phase ?? 'Unknown'}</>;
};

const columns: ResourceTableColumn<V1PersistentVolume & { id: string }>[] = [
  {
    id: 'name',
    isRowHeader: true,
    label: 'name',
    render: persistentVolume => {
      return (
        <PersistentVolumeDrawerTrigger persistentVolume={persistentVolume} />
      );
    },
    size: 2,
  },
  { id: 'phase', label: 'phase', render: renderPhaseStatus, size: 1 },
  {
    id: 'status',
    label: 'status',
    render: persistentVolume => persistentVolume.status?.phase ?? 'Unknown',
    size: 1,
  },
  {
    id: 'capacity',
    label: 'capacity',
    render: persistentVolume =>
      persistentVolume.spec?.capacity?.storage ?? 'N/A',
    size: 1,
  },
  {
    id: 'type',
    label: 'type',
    render: persistentVolume => {
      const driver = persistentVolume.spec?.csi?.driver;
      return getPersistentVolumeType(driver) ?? 'N/A';
    },
    size: 1.5,
  },
  {
    id: 'claim',
    label: 'claim',
    render: persistentVolume => {
      const claim = persistentVolume.spec?.claimRef;
      if (claim?.namespace && claim?.name) {
        return `${claim.namespace}/${claim.name}`;
      }
      return 'N/A';
    },
    size: 3,
  },
];

export const PersistentVolumesTable = ({
  persistentVolumes,
}: PersistentVolumesTableProps) => {
  const data = useMemo(
    () =>
      persistentVolumes.map((persistentVolume, i) => ({
        ...persistentVolume,
        id:
          persistentVolume.metadata?.uid ??
          persistentVolume.metadata?.name ??
          String(i),
      })),
    [persistentVolumes],
  );

  return <ResourceTable columns={columns} data={data} />;
};
