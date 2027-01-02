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

import { Status } from '@backstage/ui-devx';
import { Text } from '@backstage/ui';
import { ResourceAccordion } from '../ResourceAccordion';
import { ReactNode, useContext } from 'react';
import type { V1PersistentVolume } from '@kubernetes/client-node';
import { PersistentVolumesTable } from './PersistentVolumesTable';
import { GroupedResponsesContext } from '../../hooks';

type PersistentVolumesAccordionsProps = {
  children?: ReactNode;
};

type PersistentVolumesAccordionProps = {
  persistentVolumes: V1PersistentVolume[];
  children?: ReactNode;
};

type PersistentVolumesStatusProps = {
  numberOfPersistentVolumes: number;
  numberOfBoundVolumes: number;
  numberOfFailedVolumes: number;
  children?: ReactNode;
};

const PersistentVolumesStatus = ({
  numberOfPersistentVolumes,
  numberOfBoundVolumes,
  numberOfFailedVolumes,
}: PersistentVolumesStatusProps) => {
  return (
    <>
      <Status status="success">{numberOfPersistentVolumes} volumes</Status>
      <Status status="success">{numberOfBoundVolumes} bound</Status>
      {numberOfFailedVolumes > 0 && (
        <Status status="danger">
          {numberOfFailedVolumes} volume
          {numberOfFailedVolumes > 1 ? 's' : ''} failed
        </Status>
      )}
    </>
  );
};

const PersistentVolumesAccordion = ({
  persistentVolumes,
}: PersistentVolumesAccordionProps) => {
  const boundVolumes = persistentVolumes.filter(
    pv => pv.status?.phase === 'Bound',
  );
  const failedVolumes = persistentVolumes.filter(
    pv => pv.status?.phase === 'Failed',
  );

  return (
    <ResourceAccordion
      label="PersistentVolumes"
      start={
        <Text variant="body-large" weight="bold">
          PersistentVolumes
        </Text>
      }
      status={
        <PersistentVolumesStatus
          numberOfPersistentVolumes={persistentVolumes.length}
          numberOfBoundVolumes={boundVolumes.length}
          numberOfFailedVolumes={failedVolumes.length}
        />
      }
    >
      <PersistentVolumesTable persistentVolumes={persistentVolumes} />
    </ResourceAccordion>
  );
};

export const PersistentVolumesAccordions =
  ({}: PersistentVolumesAccordionsProps) => {
    const groupedResponses = useContext(GroupedResponsesContext);

    return (
      <PersistentVolumesAccordion
        persistentVolumes={groupedResponses.persistentVolumes}
      />
    );
  };
