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

import { InputError } from '@backstage/errors';
import { createPermissionRule } from '@backstage/plugin-permission-node';
import {
  kubernetesProxyPermissionResourceRef,
  type KubernetesProxyPermissionResource,
} from '@backstage/plugin-kubernetes-node';
import { z } from 'zod/v4';

type KubernetesProxyRequestResource = Extract<
  KubernetesProxyPermissionResource,
  { kind: 'request' }
>;

function requireRequestResource(
  resource: KubernetesProxyPermissionResource,
  ruleName: string,
): asserts resource is KubernetesProxyRequestResource {
  if (resource.kind !== 'request') {
    throw new InputError(
      `Kubernetes proxy permission rule ${ruleName} requires a request resource; cluster-only resource refs are not supported`,
    );
  }
}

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
    // Supports both cluster-only and request resources.
    return clusters.some(c => c === resource.cluster);
  },
  toQuery: () => ({}),
});

/**
 * Permission rule that checks if the request targets a specific namespace.
 *
 * @example
 * ```
 * conditions: kubernetesConditions.isNamespace({ namespaces: ['default', 'kube-system'] })
 * ```
 */
export const isNamespace = createPermissionRule({
  name: 'IS_NAMESPACE',
  description:
    'Allow requests targeting one of the specified Kubernetes namespaces',
  resourceRef: kubernetesProxyPermissionResourceRef,
  paramsSchema: z.object({
    namespaces: z
      .array(z.string())
      .describe('List of namespace names to match at least one of'),
  }),
  apply(resource, { namespaces }) {
    requireRequestResource(resource, 'IS_NAMESPACE');
    if (!resource.namespace) {
      return false;
    }
    return namespaces.some(
      ns =>
        ns.toLocaleLowerCase('en-US') ===
        resource.namespace!.toLocaleLowerCase('en-US'),
    );
  },
  toQuery: () => ({}),
});

/**
 * Permission rule that checks the Kubernetes resource type being accessed.
 *
 * @example
 * ```
 * conditions: kubernetesConditions.isResourceType({ resourceTypes: ['secrets', 'configmaps'] })
 * ```
 */
export const isResourceType = createPermissionRule({
  name: 'IS_RESOURCE_TYPE',
  description:
    'Allow requests accessing one of the specified Kubernetes resource types',
  resourceRef: kubernetesProxyPermissionResourceRef,
  paramsSchema: z.object({
    resourceTypes: z
      .array(z.string())
      .describe(
        'List of plural resource types to match at least one of (e.g., pods, secrets, deployments)',
      ),
  }),
  apply(resource, { resourceTypes }) {
    requireRequestResource(resource, 'IS_RESOURCE_TYPE');
    if (!resource.resourceType) {
      return false;
    }
    return resourceTypes.some(
      rt =>
        rt.toLocaleLowerCase('en-US') ===
        resource.resourceType!.toLocaleLowerCase('en-US'),
    );
  },
  toQuery: () => ({}),
});

/**
 * Permission rule that checks the high-level action category (read, write, delete, exec).
 *
 * @example
 * ```
 * conditions: kubernetesConditions.isAction({ actions: ['read', 'write'] })
 * ```
 */
export const isAction = createPermissionRule({
  name: 'IS_ACTION',
  description:
    'Allow requests with one of the specified action categories (read, write, delete, exec)',
  resourceRef: kubernetesProxyPermissionResourceRef,
  paramsSchema: z.object({
    actions: z
      .array(z.enum(['read', 'write', 'delete', 'exec']))
      .describe('List of action categories to match at least one of'),
  }),
  apply(resource, { actions }) {
    requireRequestResource(resource, 'IS_ACTION');
    return actions.includes(resource.action);
  },
  toQuery: () => ({}),
});

/**
 * Permission rule that checks the Kubernetes API verb.
 *
 * @example
 * ```
 * conditions: kubernetesConditions.isVerb({ verbs: ['get', 'list', 'watch'] })
 * ```
 */
export const isVerb = createPermissionRule({
  name: 'IS_VERB',
  description:
    'Allow requests with one of the specified Kubernetes API verbs (get, list, create, update, patch, delete, watch, deletecollection, proxy)',
  resourceRef: kubernetesProxyPermissionResourceRef,
  paramsSchema: z.object({
    verbs: z
      .array(z.string())
      .describe('List of Kubernetes API verbs to match at least one of'),
  }),
  apply(resource, { verbs }) {
    requireRequestResource(resource, 'IS_VERB');
    return verbs.some(
      v =>
        v.toLocaleLowerCase('en-US') ===
        resource.verb.toLocaleLowerCase('en-US'),
    );
  },
  toQuery: () => ({}),
});

/**
 * Permission rules for the Kubernetes proxy.
 * Used when registering the resource type and building condition exports.
 */
export const kubernetesProxyPermissionRules = {
  isCluster,
  isNamespace,
  isResourceType,
  isAction,
  isVerb,
};
