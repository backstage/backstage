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

import { ReactNode } from 'react';
import Grid from '@material-ui/core/Grid';
import Typography from '@material-ui/core/Typography';
import { Entity } from '@backstage/catalog-model';
import {
  ErrorPanel,
  ErrorReporting,
  Cluster,
  ClusterProps,
  useKubernetesObjects,
  DetectedErrorsContext,
} from '@backstage/plugin-kubernetes-react';
import {
  DetectedError,
  detectErrors,
  KUBERNETES_GROUP_BY_ANNOTATION,
} from '@backstage/plugin-kubernetes-common';
import { EmptyState, Progress } from '@backstage/core-components';
import { RequireKubernetesPermissions } from './RequireKubernetesPermissions';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import { kubernetesTranslationRef } from './alpha/translation';

const getGroupBy = (entity: Entity): ClusterProps['groupBy'] => {
  const value = entity.metadata.annotations?.[KUBERNETES_GROUP_BY_ANNOTATION];
  return value === 'namespace' || value === 'type' ? value : undefined;
};

type KubernetesContentProps = {
  entity: Entity;
  refreshIntervalMs?: number;
  children?: ReactNode;
};

export const KubernetesContent = ({
  entity,
  refreshIntervalMs,
}: KubernetesContentProps) => {
  const { kubernetesObjects, error } = useKubernetesObjects(
    entity,
    refreshIntervalMs,
  );
  const { t } = useTranslationRef(kubernetesTranslationRef);
  const groupBy = getGroupBy(entity);

  const clusters = kubernetesObjects?.items.map(item => item.cluster) ?? [];

  const clustersWithErrors =
    kubernetesObjects?.items.filter(r => r.errors.length > 0) ?? [];

  const detectedErrors =
    kubernetesObjects !== undefined
      ? detectErrors(kubernetesObjects)
      : new Map<string, DetectedError[]>();

  return (
    <RequireKubernetesPermissions>
      <DetectedErrorsContext.Provider
        value={[...detectedErrors.values()].flat()}
      >
        {kubernetesObjects === undefined && error === undefined && <Progress />}

        {/* errors retrieved from the kubernetes clusters */}
        {clustersWithErrors.length > 0 && (
          <Grid container spacing={3} direction="column">
            <Grid item>
              <ErrorPanel
                entityName={entity.metadata.name}
                clustersWithErrors={clustersWithErrors}
              />
            </Grid>
          </Grid>
        )}

        {/* other errors */}
        {error !== undefined && (
          <Grid container spacing={3} direction="column">
            <Grid item>
              <ErrorPanel
                entityName={entity.metadata.name}
                errorMessage={error}
              />
            </Grid>
          </Grid>
        )}

        {kubernetesObjects && (
          <Grid container spacing={3} direction="column">
            <Grid item>
              <ErrorReporting
                detectedErrors={detectedErrors}
                clusters={clusters}
              />
            </Grid>
            <Grid item>
              <Typography variant="h3">
                {t('kubernetesContentPage.title')}
              </Typography>
            </Grid>
            <Grid item container>
              {kubernetesObjects?.items.length <= 0 && (
                <Grid
                  container
                  justifyContent="space-around"
                  direction="row"
                  alignItems="center"
                  spacing={2}
                >
                  <Grid item xs={8}>
                    <EmptyState
                      missing="data"
                      title={t('kubernetesContentPage.emptyState.title')}
                      description={t(
                        'kubernetesContentPage.emptyState.description',
                        { entityName: entity.metadata.name },
                      )}
                    />
                  </Grid>
                </Grid>
              )}
              {kubernetesObjects?.items.length > 0 &&
                kubernetesObjects?.items.map((item, i) => {
                  const podsWithErrors = new Set<string>(
                    detectedErrors
                      .get(item.cluster.name)
                      ?.filter(de => de.sourceRef.kind === 'Pod')
                      .map(de => de.sourceRef.name),
                  );

                  return (
                    <Grid item key={i} xs={12}>
                      <Cluster
                        clusterObjects={item}
                        podsWithErrors={podsWithErrors}
                        groupBy={groupBy}
                      />
                    </Grid>
                  );
                })}
            </Grid>
          </Grid>
        )}
      </DetectedErrorsContext.Provider>
    </RequireKubernetesPermissions>
  );
};
