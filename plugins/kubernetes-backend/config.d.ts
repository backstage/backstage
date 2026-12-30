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

export interface Config {
  kubernetes?: {
    objectTypes?: Array<
      | 'pods'
      | 'services'
      | 'configmaps'
      | 'deployments'
      | 'limitranges'
      | 'resourcequotas'
      | 'replicasets'
      | 'horizontalpodautoscalers'
      | 'jobs'
      | 'cronjobs'
      | 'ingresses'
      | 'customresources'
      | 'statefulsets'
      | 'daemonsets'
    >;
    serviceLocatorMethod: {
      type: 'multiTenant' | 'singleTenant' | 'catalogRelation';
    };
    /**
     * Whether to continue returning clusters from successful locators when
     * one or more locators fail. When set to `true`, errors are logged and
     * only the clusters from successful locators are returned. Defaults to
     * `false`, which preserves the existing behaviour of failing the entire
     * request when any locator errors.
     */
    clusterLocatorContinueOnError?: boolean;
    clusterLocatorMethods: Array<
      | {
          /** @visibility frontend */
          type: 'config';
          clusters: Array<{
            /** @visibility frontend */
            url: string;
            /** @visibility frontend */
            name: string;
            /** @visibility frontend */
            title?: string;
            /** @visibility secret  */
            serviceAccountToken?: string;
            /** @visibility frontend */
            authProvider?: string;
            /**
             * IAM role ARN to assume when using AWS authentication.
             */
            assumeRole?: string;
            /**
             * External ID to supply when assuming the IAM role, if required by
             * its trust policy.
             * @visibility secret
             */
            externalId?: string;
            /** @visibility secret  */
            authMetadata?: object;
            /** @visibility frontend */
            oidcTokenProvider?: string;
            /** @visibility frontend */
            skipTLSVerify?: boolean;
            /** @visibility frontend */
            skipMetricsLookup?: boolean;
            /** @visibility secret  */
            caData?: string;
            /** @visibility secret  */
            caFile?: string;
            customResources?: Array<{
              group: string;
              apiVersion: string;
              plural: string;
            }>;
          }>;
        }
      | {
          /** @visibility frontend */
          type: 'catalog';
          /**
           * Catalog locations whose `kubernetes-cluster` Resources are trusted
           * to receive cluster credentials, matched against each entity's
           * `backstage.io/managed-by-location` annotation. An entry matches
           * exactly, or as a prefix when it ends in `/*` (or is `<type>:*`), for example
           * `url:https://github.com/my-org/infra/*`. Clusters ingested by the
           * GKE entity provider or the AWS EKS processor are always trusted.
           */
          trustedLocations?: string[];
          /**
           * Hostname patterns (for example `127.0.0.1` or `*.example.com`) for
           * which catalog cluster API server URLs may use HTTP or non-public
           * addresses. Omitted hostnames must use HTTPS and pass SSRF checks.
           * @visibility frontend
           */
          dangerouslyAllowClusterUrls?: string[];
          /**
           * When true, catalog cluster entities may set skip TLS verify via
           * annotation. Defaults to false.
           * @visibility frontend
           */
          dangerouslyAllowSkipTLSVerify?: boolean;
        }
      | {
          /** @visibility frontend */
          type: 'localKubectlProxy';
        }
      | {
          /** @visibility frontend */
          type: 'gke';
          /** @visibility frontend */
          projectId: string;
          /** @visibility frontend */
          region?: string;
          /** @visibility frontend */
          authProvider?: string;
          /** @visibility frontend */
          skipTLSVerify?: boolean;
          /** @visibility frontend */
          skipMetricsLookup?: boolean;
          /**
           * The type of endpoint to use for connecting to the cluster.
           * 'public' uses the public IP endpoint (default).
           * 'dns' uses the DNS-based control plane endpoint.
           * @visibility frontend
           */
          endpointType?: 'public' | 'dns';
        }
    >;
    customResources?: Array<{
      group: string;
      apiVersion: string;
      plural: string;
    }>;

    /**
     * (Optional) Google Service Account credentials for authentication
     * JSON string containing the service account key
     * @visibility secret
     */
    googleServiceAccountCredentials?: string;

    /**
     * (Optional) API Version Overrides
     * If set, the specified api version will be used to make requests for the corresponding object.
     * If running a legacy Kubernetes version, you may use this to override the default api versions
     * that are not supported in your cluster.
     */
    apiVersionOverrides?: {
      pods?: string;
      services?: string;
      configmaps?: string;
      deployments?: string;
      limitranges?: string;
      resourcequotas?: string;
      replicasets?: string;
      horizontalpodautoscalers?: string;
      jobs?: string;
      cronjobs?: string;
      ingresses?: string;
      customresources?: string;
      statefulsets?: string;
      daemonsets?: string;
    } & { [pluralKind: string]: string };

    /**
     * Options for the Kubernetes API proxy middleware cache.
     */
    proxy?: {
      middlewareCache?: {
        /** Maximum number of cached middleware instances. Defaults to 100. */
        maxSize?: number;
        ttl?: {
          /** Time-to-live for cached middleware in milliseconds. Defaults to 60000. */
          milliseconds?: number;
        };
      };
    };

    auth?: {
      /**
       * Environment that selects the `kubernetes.auth.providers.microsoft.<env>`
       * block. Defaults to `development`.
       */
      environment?: string;
      providers?: {
        /**
         * Backend-only Microsoft Entra Id application credentials used to
         * request cluster tokens. Can reuse the sign-in application or a
         * dedicated one.
         */
        microsoft?: {
          [authEnv: string]: {
            /**
             * Microsoft Entra Id tenant ID.
             */
            tenantId: string;
            /**
             * Microsoft Entra Id client ID.
             */
            clientId: string;
            /**
             * Microsoft Entra Id client secret.
             *
             * @visibility secret
             */
            clientSecret: string;
            /**
             * Default Microsoft Entra Id scope for cluster tokens. The
             * `kubernetes.io/microsoft-entra-id-scope` annotation overrides it.
             *
             * @visibility frontend
             */
            scope?: string;
            /**
             * Security allowlist of scope and cluster hostname pairs. It stops
             * anyone who can register a cluster in the catalog from receiving
             * a token for this application on a server they control. No token
             * is issued when unset or when no entry matches.
             */
            allowedScopes?: Array<{
              /**
               * Scope, for example `api://<app-id>/.default`.
               */
              scope: string;
              /**
               * Hostname patterns such as `*.example.com`, matched like
               * `dangerouslyAllowClusterUrls`. Port, path and scheme are ignored.
               */
              clusterUrls: string[];
            }>;
          };
        };
      };
    };
  };
  auth?: {
    providers?: {
      /**
       * Microsoft Entra Id configuration
       */
      microsoft?: {
        [authEnv: string]: {
          /**
           * Microsoft Entra Id scope for Kubernetes tokens.
           *
           * @visibility frontend
           */
          scope: string;
        };
      };
    };
  };
}
