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

import { KubernetesProxyPermissionResource } from '@backstage/plugin-kubernetes-node';
import { isCluster } from './rules';

const clusterResource: KubernetesProxyPermissionResource = {
  cluster: 'production',
};

const requestResource: KubernetesProxyPermissionResource = {
  kind: 'request',
  cluster: 'production',
  verb: 'get',
  action: 'read',
  resourceType: 'pods',
  namespace: 'default',
  subresource: undefined,
  apiGroup: '',
};

describe('permission rules', () => {
  describe('isCluster', () => {
    it('allows matching cluster on cluster resources', () => {
      expect(
        isCluster.apply(clusterResource, { clusters: ['production'] }),
      ).toBe(true);
    });

    it('allows matching cluster on request resources', () => {
      expect(
        isCluster.apply(requestResource, { clusters: ['production'] }),
      ).toBe(true);
    });

    it('denies case-mismatched cluster names', () => {
      expect(
        isCluster.apply(clusterResource, { clusters: ['Production'] }),
      ).toBe(false);
    });

    it('denies non-matching cluster', () => {
      expect(isCluster.apply(clusterResource, { clusters: ['staging'] })).toBe(
        false,
      );
    });

    it('allows when any cluster in list matches', () => {
      expect(
        isCluster.apply(clusterResource, {
          clusters: ['staging', 'production', 'dev'],
        }),
      ).toBe(true);
    });
  });
});
