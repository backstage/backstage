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
 * Action categories for Kubernetes proxy operations.
 * @public
 */
export type KubernetesAction = 'read' | 'write' | 'delete' | 'exec';

/**
 * Resource object evaluated by Kubernetes proxy permission rules.
 *
 * Discriminated by `kind`:
 * - `cluster` — frontend resourceRef resolution (cluster name only)
 * - `request` — backend proxy authorization with parsed path attributes
 *
 * @public
 */
export type KubernetesProxyPermissionResource =
  | {
      kind: 'cluster';
      /** The target cluster name */
      cluster: string;
    }
  | {
      kind: 'request';
      /** The target cluster name */
      cluster: string;
      /** The Kubernetes API verb (get, list, create, update, patch, delete, watch, deletecollection, proxy) */
      verb: string;
      /** The high-level action category (read, write, delete, exec) */
      action: KubernetesAction;
      /** The plural resource type (e.g., pods, secrets, deployments) */
      resourceType?: string;
      /** The namespace, if the request is namespace-scoped */
      namespace?: string;
    };
