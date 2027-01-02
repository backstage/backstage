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

import { RESOURCE_TYPE_KUBERNETES_PROXY } from '@backstage/plugin-kubernetes-common';
import { createPermissionResourceRef } from '@backstage/plugin-permission-node';
import { KubernetesProxyPermissionResource } from './types/permissions';

/**
 * Permission resource ref for Kubernetes proxy requests.
 * Used by the permission integration to evaluate conditions against
 * proxy permission resources (cluster-only or parsed request).
 *
 * @public
 */
export const kubernetesProxyPermissionResourceRef = createPermissionResourceRef<
  KubernetesProxyPermissionResource,
  {}
>().with({
  pluginId: 'kubernetes',
  resourceType: RESOURCE_TYPE_KUBERNETES_PROXY,
});
