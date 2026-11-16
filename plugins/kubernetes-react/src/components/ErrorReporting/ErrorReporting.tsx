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
import { useMemo } from 'react';
import {
  ClusterAttributes,
  DetectedError,
  DetectedErrorsByCluster,
} from '@backstage/plugin-kubernetes-common';
import { Card, CardBody, CardHeader, Text } from '@backstage/ui';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import { kubernetesReactTranslationRef } from '../../translation';
import { ResourceTable, ResourceTableColumn } from '../ResourceTable';

/**
 *
 *
 * @public
 */
export type ErrorReportingProps = {
  detectedErrors: DetectedErrorsByCluster;
  clusters: ClusterAttributes[];
};

interface Row {
  id: string;
  cluster: ClusterAttributes;
  error: DetectedError;
}

const sortBySeverity = (a: Row, b: Row) => {
  if (a.error.severity < b.error.severity) {
    return 1;
  } else if (b.error.severity < a.error.severity) {
    return -1;
  }
  return 0;
};

/**
 *
 *
 * @public
 */
export const ErrorReporting = ({
  detectedErrors,
  clusters,
}: ErrorReportingProps) => {
  const { t } = useTranslationRef(kubernetesReactTranslationRef);
  const errors = useMemo(
    () =>
      Array.from(detectedErrors.entries())
        .flatMap(([clusterName, resourceErrors]) =>
          resourceErrors.map((error, i) => ({
            id: `${clusterName}-${i}`,
            cluster: clusters.find(c => c.name === clusterName)!,
            error,
          })),
        )
        .sort(sortBySeverity),
    [detectedErrors, clusters],
  );

  const columns = useMemo<ResourceTableColumn<Row>[]>(
    () => [
      {
        id: 'cluster',
        label: t('errorReporting.columns.cluster'),
        render: row => row.cluster.title || row.cluster.name,
        size: 1.2,
      },
      {
        id: 'namespace',
        label: t('errorReporting.columns.namespace'),
        render: row => row.error.sourceRef.namespace,
        size: 1.2,
      },
      {
        id: 'kind',
        label: t('errorReporting.columns.kind'),
        render: row => row.error.sourceRef.kind,
        size: 1.6,
      },
      {
        id: 'name',
        label: t('errorReporting.columns.name'),
        render: row => row.error.sourceRef.name,
        isRowHeader: true,
        size: 3,
      },
      {
        id: 'messages',
        label: t('errorReporting.columns.messages'),
        render: row => row.error.message,
        size: 4,
      },
    ],
    [t],
  );

  return (
    <>
      {errors.length !== 0 && (
        <Card>
          <CardHeader>
            <Text as="h2" variant="title-small" weight="bold">
              {t('errorReporting.title')}
            </Text>
          </CardHeader>
          <CardBody>
            <ResourceTable columns={columns} data={errors} />
          </CardBody>
        </Card>
      )}
    </>
  );
};
