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

import type { KubernetesProxyPermissionResource } from '@backstage/plugin-kubernetes-node';

/**
 * Resolves Kubernetes proxy permission resource refs for frontend checks.
 *
 * The resource ref encoding is the target cluster name (the same value used in
 * the `Backstage-Kubernetes-Cluster` header). Returns a cluster-only resource;
 * path-based rules are not evaluated for these refs.
 *
 * @internal
 */
export function getKubernetesProxyResources(
  resourceRefs: string[],
): Array<KubernetesProxyPermissionResource | undefined> {
  return resourceRefs.map(resourceRef => {
    if (!resourceRef) {
      return undefined;
    }
    return { kind: 'cluster', cluster: resourceRef };
  });
}
