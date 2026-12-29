/*
 * Copyright 2022 The Backstage Authors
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

import {
  AuthService,
  BackstageCredentials,
  LoggerService,
} from '@backstage/backend-plugin-api';
import { Config } from '@backstage/config';
import {
  ClusterDetails,
  KubernetesClustersSupplier,
} from '@backstage/plugin-kubernetes-node';
import { CATALOG_FILTER_EXISTS } from '@backstage/catalog-client';
import {
  ANNOTATION_LOCATION,
  stringifyEntityRef,
} from '@backstage/catalog-model';
import {
  ANNOTATION_KUBERNETES_API_SERVER,
  ANNOTATION_KUBERNETES_API_SERVER_CA,
  ANNOTATION_KUBERNETES_AUTH_PROVIDER,
  ANNOTATION_KUBERNETES_SKIP_METRICS_LOOKUP,
  ANNOTATION_KUBERNETES_SKIP_TLS_VERIFY,
  ANNOTATION_KUBERNETES_DASHBOARD_URL,
  ANNOTATION_KUBERNETES_DASHBOARD_APP,
  ANNOTATION_KUBERNETES_DASHBOARD_PARAMETERS,
} from '@backstage/plugin-kubernetes-common';
import { JsonObject } from '@backstage/types';
import { CatalogService } from '@backstage/plugin-catalog-node';
import { filterCatalogClusterAuthMetadata } from './catalogClusterAuthMetadata';
import { isTrustedCatalogClusterLocation } from './catalogClusterLocation';
import {
  CatalogClusterLocatorOptions,
  readCatalogClusterLocatorOptions,
} from './CatalogClusterLocatorOptions';
import { validateClusterApiServerUrl } from './validateClusterApiServerUrl';

function isObject(obj: unknown): obj is JsonObject {
  return typeof obj === 'object' && obj !== null && !Array.isArray(obj);
}

export class CatalogClusterLocator implements KubernetesClustersSupplier {
  private catalogService: CatalogService;
  private auth: AuthService;
  private readonly options: CatalogClusterLocatorOptions;
  private readonly logger: LoggerService;

  constructor(
    catalogService: CatalogService,
    auth: AuthService,
    options: CatalogClusterLocatorOptions,
    logger: LoggerService,
  ) {
    this.catalogService = catalogService;
    this.auth = auth;
    this.options = options;
    this.logger = logger;
  }

  static fromConfig(
    catalogApi: CatalogService,
    auth: AuthService,
    clusterLocatorConfig: Config,
    logger: LoggerService,
  ): CatalogClusterLocator {
    return new CatalogClusterLocator(
      catalogApi,
      auth,
      readCatalogClusterLocatorOptions(clusterLocatorConfig),
      logger,
    );
  }

  async getClusters(options?: {
    credentials: BackstageCredentials;
  }): Promise<ClusterDetails[]> {
    const apiServerKey = `metadata.annotations.${ANNOTATION_KUBERNETES_API_SERVER}`;
    const apiServerCaKey = `metadata.annotations.${ANNOTATION_KUBERNETES_API_SERVER_CA}`;
    const authProviderKey = `metadata.annotations.${ANNOTATION_KUBERNETES_AUTH_PROVIDER}`;

    const filter: Record<string, symbol | string> = {
      kind: 'Resource',
      'spec.type': 'kubernetes-cluster',
      [apiServerKey]: CATALOG_FILTER_EXISTS,
      [apiServerCaKey]: CATALOG_FILTER_EXISTS,
      [authProviderKey]: CATALOG_FILTER_EXISTS,
    };

    const clusters = await this.catalogService.getEntities(
      {
        filter: [filter],
      },
      {
        credentials:
          options?.credentials ?? (await this.auth.getNoneCredentials()),
      },
    );

    const clusterDetails: ClusterDetails[] = [];
    for (const entity of clusters.items) {
      const details = await this.toClusterDetails(entity);
      if (details) {
        clusterDetails.push(details);
      }
    }
    return clusterDetails;
  }

  private async toClusterDetails(
    entity: Awaited<ReturnType<CatalogService['getEntities']>>['items'][number],
  ): Promise<ClusterDetails | undefined> {
    const name = entity.metadata.name;
    const annotations = entity.metadata.annotations;
    if (!annotations) {
      this.logger.warn(
        `Ignoring kubernetes-cluster Resource "${name}" without annotations`,
      );
      return undefined;
    }

    const location = annotations[ANNOTATION_LOCATION];
    if (
      !isTrustedCatalogClusterLocation(location, this.options.trustedLocations)
    ) {
      this.logger.warn(
        `Ignoring kubernetes-cluster Resource "${name}": its location "${location}" is not listed in trustedLocations on the catalog cluster locator`,
      );
      return undefined;
    }

    const authProvider = annotations[ANNOTATION_KUBERNETES_AUTH_PROVIDER];
    if (authProvider === 'serviceAccount') {
      this.logger.warn(
        `Ignoring kubernetes-cluster Resource "${name}": catalog cluster locator does not support the serviceAccount auth provider`,
      );
      return undefined;
    }

    const apiServerUrl = annotations[ANNOTATION_KUBERNETES_API_SERVER];
    try {
      await validateClusterApiServerUrl(apiServerUrl, this.options);
    } catch (error) {
      this.logger.warn(
        `Ignoring kubernetes-cluster Resource "${name}": ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return undefined;
    }

    const allowSkipTlsVerify =
      this.options.dangerouslyAllowSkipTLSVerify ?? false;
    const skipTLSVerify =
      allowSkipTlsVerify &&
      annotations[ANNOTATION_KUBERNETES_SKIP_TLS_VERIFY] === 'true';

    const clusterDetails: ClusterDetails = {
      name,
      title: entity.metadata.title,
      entityRef: stringifyEntityRef(entity),
      url: apiServerUrl,
      authMetadata: filterCatalogClusterAuthMetadata(annotations),
      caData: annotations[ANNOTATION_KUBERNETES_API_SERVER_CA],
      skipMetricsLookup:
        annotations[ANNOTATION_KUBERNETES_SKIP_METRICS_LOOKUP] === 'true',
      skipTLSVerify,
      dashboardUrl: annotations[ANNOTATION_KUBERNETES_DASHBOARD_URL],
      dashboardApp: annotations[ANNOTATION_KUBERNETES_DASHBOARD_APP],
      dashboardParameters: this.getDashboardParameters(annotations),
    };

    return clusterDetails;
  }

  private getDashboardParameters(
    annotations: Record<string, string>,
  ): JsonObject | undefined {
    const dashboardParamsString =
      annotations[ANNOTATION_KUBERNETES_DASHBOARD_PARAMETERS];
    if (dashboardParamsString) {
      try {
        const dashboardParams = JSON.parse(dashboardParamsString);
        return isObject(dashboardParams) ? dashboardParams : undefined;
      } catch {
        return undefined;
      }
    }
    return undefined;
  }
}
