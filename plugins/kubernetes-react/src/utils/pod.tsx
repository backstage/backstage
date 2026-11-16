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

import type {
  V1PodCondition,
  V1DeploymentCondition,
} from '@kubernetes/client-node';
import { ReactNode } from 'react';
import { Text } from '@backstage/ui';
import { Status } from '@backstage/ui-devx';
import { ClientPodStatus } from '@backstage/plugin-kubernetes-common';
import { Pod } from 'kubernetes-models/v1/Pod';
import { bytesToMiB, formatMillicores } from './resources';

const ValueWithDetails = ({
  value,
  details,
}: {
  value: ReactNode;
  details?: ReactNode;
}) => (
  <div>
    <div>{value}</div>
    <Text as="p" variant="body-small" color="secondary">
      {details}
    </Text>
  </div>
);

export const containersReady = (pod: Pod): string => {
  const containerStatuses = pod.status?.containerStatuses ?? [];
  const containersReadyItem = containerStatuses.filter(cs => cs.ready).length;

  return `${containersReadyItem}/${containerStatuses.length}`;
};

export const totalRestarts = (pod: Pod): number => {
  const containerStatuses = pod.status?.containerStatuses ?? [];
  return containerStatuses?.reduce((a, b) => a + b.restartCount, 0);
};

export const containerStatuses = (pod: Pod): ReactNode => {
  const containerStatusesItem = pod.status?.containerStatuses ?? [];
  const errors = containerStatusesItem.reduce((accum, next) => {
    if (next.state === undefined) {
      return accum;
    }

    const waiting = next.state.waiting;
    const terminated = next.state.terminated;

    const renderCell = (reason: string | undefined) => (
      <ValueWithDetails
        key={`${pod.metadata?.name}-${next.name}`}
        value={
          reason === 'Completed' ? (
            <Status status="success">Container: {next.name}</Status>
          ) : (
            <Status status="danger">Container: {next.name}</Status>
          )
        }
        details={reason}
      />
    );

    if (waiting) {
      accum.push(renderCell(waiting.reason));
    }

    if (terminated) {
      accum.push(renderCell(terminated.reason));
    }

    return accum;
  }, [] as ReactNode[]);

  if (errors.length === 0) {
    return <Status status="success">OK</Status>;
  }

  return errors;
};

export const renderCondition = (
  condition: V1PodCondition | V1DeploymentCondition,
): [string, ReactNode] => {
  const status = condition.status;

  if (status === 'True') {
    return [condition.type, <Status status="success">True</Status>];
  } else if (status === 'False') {
    return [
      condition.type,
      <ValueWithDetails
        value={<Status status="danger">False</Status>}
        details={condition.message ?? ''}
      />,
    ];
  }
  return [condition.type, <Status status="aborted">Unknown</Status>];
};

// visible for testing
export const currentToDeclaredResourceToPerc = (
  current: number | string,
  resource: number | string,
): string => {
  if (Number(resource) === 0) return `0%`;

  if (typeof current === 'number' && typeof resource === 'number') {
    return `${Math.round((current / resource) * 100)}%`;
  }

  const numerator: bigint = BigInt(
    typeof current === 'number' ? Math.round(current) : Number(current),
  );
  const denominator: bigint = BigInt(
    typeof resource === 'number' ? Math.round(resource) : Number(resource),
  );

  return `${(numerator * BigInt(100)) / denominator}%`;
};

export const podStatusToCpuUtil = (podStatus: ClientPodStatus): ReactNode => {
  const cpuUtil = podStatus.cpu;

  return (
    <ValueWithDetails
      value={`requests: ${currentToDeclaredResourceToPerc(
        cpuUtil.currentUsage,
        cpuUtil.requestTotal,
      )} of ${formatMillicores(cpuUtil.requestTotal)}`}
      details={`limits: ${currentToDeclaredResourceToPerc(
        cpuUtil.currentUsage,
        cpuUtil.limitTotal,
      )} of ${formatMillicores(cpuUtil.limitTotal)}`}
    />
  );
};

export const podStatusToMemoryUtil = (
  podStatus: ClientPodStatus,
): ReactNode => {
  const memUtil = podStatus.memory;

  return (
    <ValueWithDetails
      value={`requests: ${currentToDeclaredResourceToPerc(
        memUtil.currentUsage,
        memUtil.requestTotal,
      )} of ${bytesToMiB(memUtil.requestTotal)}`}
      details={`limits: ${currentToDeclaredResourceToPerc(
        memUtil.currentUsage,
        memUtil.limitTotal,
      )} of ${bytesToMiB(memUtil.limitTotal)}`}
    />
  );
};
