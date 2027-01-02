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

import { createPermissionRule } from '@backstage/plugin-permission-node';
import { kubernetesProxyPermissionResourceRef } from '@backstage/plugin-kubernetes-node';
import { z } from 'zod/v4';

/**
 * Permission rule that checks if the request targets a specific cluster.
 *
 * @example
 * ```
 * conditions: kubernetesConditions.isCluster({ clusters: ['production'] })
 * ```
 */
export const isCluster = createPermissionRule({
  name: 'IS_CLUSTER',
  description:
    'Allow requests targeting one of the specified Kubernetes clusters (resolved target cluster name)',
  resourceRef: kubernetesProxyPermissionResourceRef,
  paramsSchema: z.object({
    clusters: z
      .array(z.string())
      .describe('List of cluster names to match at least one of'),
  }),
  apply(resource, { clusters }) {
    // Exact match — same identity rules as KubernetesProxy.getClusterForRequest.
    return clusters.some(c => c === resource.cluster);
  },
  toQuery: () => ({}),
});

/**
 * Permission rules for the Kubernetes proxy.
 * Used when registering the resource type and building condition exports.
 */
export const kubernetesProxyPermissionRules = {
  isCluster,
};
