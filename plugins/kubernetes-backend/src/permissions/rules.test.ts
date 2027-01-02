/*
 * Copyright 2026 The Backstage Authors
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

import { KubernetesProxyRequest } from '@backstage/plugin-kubernetes-node';
import { isCluster } from './rules';

const baseRequest: KubernetesProxyRequest = {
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
    it('allows matching cluster', () => {
      expect(isCluster.apply(baseRequest, { clusters: ['production'] })).toBe(
        true,
      );
    });

    it('allows case-insensitive match', () => {
      expect(isCluster.apply(baseRequest, { clusters: ['Production'] })).toBe(
        true,
      );
    });

    it('denies non-matching cluster', () => {
      expect(isCluster.apply(baseRequest, { clusters: ['staging'] })).toBe(
        false,
      );
    });

    it('allows when any cluster in list matches', () => {
      expect(
        isCluster.apply(baseRequest, {
          clusters: ['staging', 'production', 'dev'],
        }),
      ).toBe(true);
    });
  });
});
