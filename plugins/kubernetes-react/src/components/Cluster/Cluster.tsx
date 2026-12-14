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

import { ReactNode, useContext } from 'react';
import lodash from 'lodash';
import Accordion from '@material-ui/core/Accordion';
import AccordionDetails from '@material-ui/core/AccordionDetails';
import AccordionSummary from '@material-ui/core/AccordionSummary';
import Grid from '@material-ui/core/Grid';
import Typography from '@material-ui/core/Typography';
import {
  ClientPodStatus,
  ClusterObjects,
  GroupedResponses,
  groupResponses,
} from '@backstage/plugin-kubernetes-common';
import ExpandMoreIcon from '@material-ui/icons/ExpandMore';
import { DeploymentsAccordions } from '../DeploymentsAccordions';
import { StatefulSetsAccordions } from '../StatefulSetsAccordions';
import { IngressesAccordions } from '../IngressesAccordions';
import { ServicesAccordions } from '../ServicesAccordions';
import { ConfigmapsAccordions } from '../ConfigmapsAccordions';
import { CronJobsAccordions } from '../CronJobsAccordions';
import { CustomResources } from '../CustomResources';
import { DaemonSetsAccordions } from '../DaemonSetsAccordions';
import { PersistentVolumesAccordions } from '../PersistentVolumesAccordions';
import { PersistentVolumeClaimsAccordions } from '../PersistentVolumesClaimsAccordions';
import {
  ClusterContext,
  GroupedResponsesContext,
  PodNamesWithErrorsContext,
} from '../../hooks';

import { StatusError, StatusOK } from '@backstage/core-components';
import { PodMetricsContext } from '../../hooks/usePodMetrics';
import { DetectedErrorsContext } from '../../hooks/useMatchingErrors';
import { useTranslationRef } from '@backstage/core-plugin-api/alpha';
import { kubernetesReactTranslationRef } from '../../translation';
import { SecretsAccordions } from '../SecretsAccordions';

type ClusterSummaryProps = {
  clusterName: string;
  totalNumberOfPods: number;
  numberOfPodsWithErrors: number;
  children?: ReactNode;
};

const ClusterSummary = ({
  clusterName,
  totalNumberOfPods,
  numberOfPodsWithErrors,
}: ClusterSummaryProps) => {
  const { t } = useTranslationRef(kubernetesReactTranslationRef);
  return (
    <Grid
      container
      direction="row"
      justifyContent="space-between"
      alignItems="flex-start"
      spacing={0}
    >
      <Grid
        xs={6}
        item
        container
        direction="column"
        justifyContent="flex-start"
        alignItems="flex-start"
        spacing={0}
      >
        <Grid item xs>
          <Typography variant="body1">{clusterName}</Typography>
          <Typography color="textSecondary" variant="subtitle1">
            {t('cluster.label')}
          </Typography>
        </Grid>
      </Grid>
      <Grid
        item
        container
        xs={3}
        direction="column"
        justifyContent="flex-start"
        alignItems="flex-end"
        spacing={0}
      >
        <Grid item>
          <StatusOK>{t('cluster.pods', { count: totalNumberOfPods })}</StatusOK>
        </Grid>
        <Grid item>
          {numberOfPodsWithErrors > 0 ? (
            <StatusError>
              {t('cluster.podsWithErrors', { count: numberOfPodsWithErrors })}
            </StatusError>
          ) : (
            <StatusOK>{t('cluster.noPodsWithErrors')}</StatusOK>
          )}
        </Grid>
      </Grid>
    </Grid>
  );
};

// In the order used when resources are not grouped
const sectionComponents = {
  customResources: CustomResources,
  deployments: DeploymentsAccordions,
  daemonSets: DaemonSetsAccordions,
  statefulsets: StatefulSetsAccordions,
  ingresses: IngressesAccordions,
  services: ServicesAccordions,
  configMaps: ConfigmapsAccordions,
  secrets: SecretsAccordions,
  persistentVolumes: PersistentVolumesAccordions,
  persistentVolumeClaims: PersistentVolumeClaimsAccordions,
  cronJobs: CronJobsAccordions,
};

type ResourceSectionKey = keyof typeof sectionComponents;

const defaultSections = Object.keys(sectionComponents) as ResourceSectionKey[];

type ResourceTypeGroup =
  | 'workloads'
  | 'networking'
  | 'configuration'
  | 'storage';

const resourceTypeGroups: Array<{
  id: ResourceTypeGroup;
  sections: ResourceSectionKey[];
}> = [
  {
    id: 'workloads',
    sections: [
      'deployments',
      'daemonSets',
      'statefulsets',
      'cronJobs',
      'customResources',
    ],
  },
  { id: 'networking', sections: ['ingresses', 'services'] },
  { id: 'configuration', sections: ['configMaps', 'secrets'] },
  {
    id: 'storage',
    sections: ['persistentVolumes', 'persistentVolumeClaims'],
  },
];

const countResources = (
  groupedResponses: GroupedResponses,
  sections: ResourceSectionKey[],
) => sections.reduce((total, key) => total + groupedResponses[key].length, 0);

const ResourceResponses = ({
  groupedResponses,
  sections,
}: {
  groupedResponses: GroupedResponses;
  sections: ResourceSectionKey[];
}) => (
  <Grid container direction="column" wrap="nowrap">
    {sections
      .filter(key => groupedResponses[key].length > 0)
      .map(key => {
        const Component = sectionComponents[key];
        return (
          <Grid item key={key}>
            <Component />
          </Grid>
        );
      })}
  </Grid>
);

const ResourceGroupAccordion = ({
  title,
  subtitle,
  summary,
  children,
}: {
  title: string;
  subtitle?: string;
  summary?: ReactNode;
  children: ReactNode;
}) => (
  <Accordion TransitionProps={{ unmountOnExit: true }} variant="outlined">
    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
      <Grid
        container
        direction="row"
        justifyContent="space-between"
        alignItems="flex-start"
        spacing={0}
      >
        <Grid item xs={6}>
          <Typography variant="body1">{title}</Typography>
          {subtitle && (
            <Typography color="textSecondary" variant="subtitle1">
              {subtitle}
            </Typography>
          )}
        </Grid>
        <Grid item xs={3} container direction="column" alignItems="flex-end">
          {summary}
        </Grid>
      </Grid>
    </AccordionSummary>
    <AccordionDetails>{children}</AccordionDetails>
  </Accordion>
);

// Cluster-scoped resources have no namespace, are keyed by an empty string
// and are sorted last
const CLUSTER_SCOPED = '';

const namespaceOf = (resource: { metadata?: { namespace?: string } }) =>
  resource.metadata?.namespace ?? CLUSTER_SCOPED;

const listNamespaces = (groupedResponses: GroupedResponses) =>
  [
    ...new Set(
      Object.values(groupedResponses).flatMap((list: any[]) =>
        list.map(namespaceOf),
      ),
    ),
  ].sort((a, b) => {
    if (a === CLUSTER_SCOPED) return 1;
    if (b === CLUSTER_SCOPED) return -1;
    return a.localeCompare(b);
  });

const filterByNamespace = (
  groupedResponses: GroupedResponses,
  namespace: string,
): GroupedResponses =>
  lodash.mapValues(groupedResponses, (list: any[]) =>
    list.filter(resource => namespaceOf(resource) === namespace),
  );

const NamespaceGroups = ({
  clusterResponses,
  podsWithErrors,
}: {
  clusterResponses: GroupedResponses;
  podsWithErrors: Set<string>;
}) => {
  const { t } = useTranslationRef(kubernetesReactTranslationRef);
  const podErrorRefs = useContext(DetectedErrorsContext)
    .filter(e => e.sourceRef.kind === 'Pod')
    .map(e => e.sourceRef);
  const podErrorKeys = new Set(
    podErrorRefs.map(ref => `${ref.namespace}/${ref.name}`),
  );
  const podErrorNames = new Set(podErrorRefs.map(ref => ref.name));
  const groups = listNamespaces(clusterResponses)
    .map(namespace => ({
      namespace,
      groupedResponses: filterByNamespace(clusterResponses, namespace),
    }))
    // Keep namespaces that only have pods, so the sections add up to the
    // cluster summary
    .filter(
      ({ groupedResponses }) =>
        groupedResponses.pods.length > 0 ||
        countResources(groupedResponses, defaultSections) > 0,
    );

  return (
    <Grid container direction="column" wrap="nowrap">
      {groups.map(({ namespace, groupedResponses }) => {
        // Pods are always namespaced, so the cluster-scoped group has no pod
        // summary. Detected errors carry the pod's namespace but not its
        // cluster, so also check this cluster's pods with errors. Without a
        // detected error for the pod's name, for example when no errors are
        // provided, fall back to matching on the name alone.
        const podsInError = groupedResponses.pods.filter(pod => {
          const name = pod.metadata?.name ?? '';
          return (
            podsWithErrors.has(name) &&
            (podErrorKeys.has(`${namespace}/${name}`) ||
              !podErrorNames.has(name))
          );
        }).length;
        return (
          <Grid item key={namespace || 'cluster-scoped'}>
            <GroupedResponsesContext.Provider value={groupedResponses}>
              <ResourceGroupAccordion
                title={namespace || t('cluster.clusterScoped')}
                subtitle={namespace ? t('cluster.namespace') : undefined}
                summary={
                  namespace ? (
                    <>
                      <Grid item>
                        <StatusOK>
                          {t('cluster.pods', {
                            count: groupedResponses.pods.length,
                          })}
                        </StatusOK>
                      </Grid>
                      {podsInError > 0 && (
                        <Grid item>
                          <StatusError>
                            {t('cluster.podsWithErrors', {
                              count: podsInError,
                            })}
                          </StatusError>
                        </Grid>
                      )}
                    </>
                  ) : undefined
                }
              >
                <ResourceResponses
                  groupedResponses={groupedResponses}
                  sections={defaultSections}
                />
              </ResourceGroupAccordion>
            </GroupedResponsesContext.Provider>
          </Grid>
        );
      })}
    </Grid>
  );
};

const ResourceTypeGroups = ({
  groupedResponses,
}: {
  groupedResponses: GroupedResponses;
}) => {
  const { t } = useTranslationRef(kubernetesReactTranslationRef);
  const titles: Record<ResourceTypeGroup, string> = {
    workloads: t('cluster.resourceTypeGroups.workloads'),
    networking: t('cluster.resourceTypeGroups.networking'),
    configuration: t('cluster.resourceTypeGroups.configuration'),
    storage: t('cluster.resourceTypeGroups.storage'),
  };

  return (
    <Grid container direction="column" wrap="nowrap">
      {resourceTypeGroups.map(({ id, sections }) => {
        const count = countResources(groupedResponses, sections);
        if (count === 0) {
          return null;
        }
        return (
          <Grid item key={id}>
            <ResourceGroupAccordion
              title={titles[id]}
              summary={
                <Grid item>
                  <Typography color="textSecondary" variant="body2">
                    {t('cluster.resources', { count })}
                  </Typography>
                </Grid>
              }
            >
              <ResourceResponses
                groupedResponses={groupedResponses}
                sections={sections}
              />
            </ResourceGroupAccordion>
          </Grid>
        );
      })}
    </Grid>
  );
};

/**
 * Props for Cluster
 *
 * @public
 */
export type ClusterProps = {
  clusterObjects: ClusterObjects;
  podsWithErrors: Set<string>;
  /**
   * How to group the cluster's resources. `namespace` shows one section per
   * namespace, and `type` shows sections for workloads, networking,
   * configuration and storage. When omitted, resources are listed without
   * grouping.
   */
  groupBy?: 'namespace' | 'type';
  children?: ReactNode;
};

/**
 * Component for rendering Kubernetes resources in a cluster
 *
 * @public
 */
export const Cluster = ({
  clusterObjects,
  podsWithErrors,
  groupBy,
}: ClusterProps) => {
  const groupedResponses = groupResponses(clusterObjects.resources);

  const podMetricsMap = new Map<string, ClientPodStatus[]>();
  podMetricsMap.set(clusterObjects.cluster.name, clusterObjects.podMetrics);

  let resources: ReactNode;
  if (groupBy === 'namespace') {
    resources = (
      <NamespaceGroups
        clusterResponses={groupedResponses}
        podsWithErrors={podsWithErrors}
      />
    );
  } else if (groupBy === 'type') {
    resources = <ResourceTypeGroups groupedResponses={groupedResponses} />;
  } else {
    resources = (
      <ResourceResponses
        groupedResponses={groupedResponses}
        sections={defaultSections}
      />
    );
  }

  return (
    <ClusterContext.Provider value={clusterObjects.cluster}>
      <GroupedResponsesContext.Provider value={groupedResponses}>
        <PodMetricsContext.Provider value={podMetricsMap}>
          <PodNamesWithErrorsContext.Provider value={podsWithErrors}>
            <Accordion TransitionProps={{ unmountOnExit: true }}>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <ClusterSummary
                  clusterName={
                    clusterObjects.cluster.title || clusterObjects.cluster.name
                  }
                  totalNumberOfPods={groupedResponses.pods.length}
                  numberOfPodsWithErrors={podsWithErrors.size}
                />
              </AccordionSummary>
              <AccordionDetails>{resources}</AccordionDetails>
            </Accordion>
          </PodNamesWithErrorsContext.Provider>
        </PodMetricsContext.Provider>
      </GroupedResponsesContext.Provider>
    </ClusterContext.Provider>
  );
};
