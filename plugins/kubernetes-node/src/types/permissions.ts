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
 * Resource object evaluated by Kubernetes proxy permission rules.
 *
 * This PR introduces the cluster-only variant (`kind: 'cluster'`) used for
 * frontend `resourceRef` resolution. A later change adds a `request` variant
 * with parsed path attributes for path-based rules.
 *
 * @public
 */
export type KubernetesProxyPermissionResource = {
  kind: 'cluster';
  /** The target cluster name */
  cluster: string;
};
