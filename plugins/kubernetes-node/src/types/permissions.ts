/*
 * Copyright 2027 The Backstage Authors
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

/**
 * Cluster-only Kubernetes proxy permission resource.
 *
 * Produced by frontend `resourceRef` resolution (cluster name). Supports
 * cluster-scoped rules such as `isCluster`.
 *
 * @public
 */
export type KubernetesProxyClusterPermissionResource = {
  kind: 'cluster';
  /** The target cluster name */
  cluster: string;
};

/**
 * Resource object evaluated by Kubernetes proxy permission rules.
 *
 * This PR introduces the cluster-only variant. A later change adds a
 * `request` variant with parsed path attributes for path-based rules.
 *
 * @public
 */
export type KubernetesProxyPermissionResource =
  KubernetesProxyClusterPermissionResource;
