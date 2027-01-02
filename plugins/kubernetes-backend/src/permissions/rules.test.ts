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
import { KubernetesProxyPermissionResource } from '@backstage/plugin-kubernetes-node';
import {
  isAction,
  isCluster,
  isNamespace,
  isResourceType,
  isVerb,
} from './rules';

const clusterResource: KubernetesProxyPermissionResource = {
  kind: 'cluster',
  cluster: 'production',
};

const requestResource: KubernetesProxyPermissionResource = {
  kind: 'request',
  cluster: 'production',
  verb: 'get',
  action: 'read',
  resourceType: 'pods',
  namespace: 'default',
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

  describe('isNamespace', () => {
    it('allows matching namespace', () => {
      expect(
        isNamespace.apply(requestResource, { namespaces: ['default'] }),
      ).toBe(true);
    });

    it('allows case-insensitive match', () => {
      expect(
        isNamespace.apply(requestResource, { namespaces: ['Default'] }),
      ).toBe(true);
    });

    it('denies non-matching namespace', () => {
      expect(
        isNamespace.apply(requestResource, { namespaces: ['kube-system'] }),
      ).toBe(false);
    });

    it('denies cluster-scoped requests (no namespace)', () => {
      const clusterScoped = { ...requestResource, namespace: undefined };
      expect(
        isNamespace.apply(clusterScoped, { namespaces: ['default'] }),
      ).toBe(false);
    });

    it('rejects cluster-only resources', () => {
      expect(() =>
        isNamespace.apply(clusterResource, { namespaces: ['default'] }),
      ).toThrow(InputError);
    });

    it('does not match Namespace status or finalize as namespaced requests', () => {
      const namespaceStatus: KubernetesProxyPermissionResource = {
        kind: 'request',
        cluster: 'production',
        verb: 'get',
        action: 'read',
        resourceType: 'namespaces',
        namespace: undefined,
      };
      expect(
        isNamespace.apply(namespaceStatus, { namespaces: ['status'] }),
      ).toBe(false);
      expect(
        isNamespace.apply(
          { ...namespaceStatus, action: 'write', verb: 'put' },
          { namespaces: ['finalize'] },
        ),
      ).toBe(false);
    });
  });

  describe('isResourceType', () => {
    it('allows matching resource type', () => {
      expect(
        isResourceType.apply(requestResource, { resourceTypes: ['pods'] }),
      ).toBe(true);
    });

    it('allows case-insensitive match', () => {
      expect(
        isResourceType.apply(requestResource, { resourceTypes: ['Pods'] }),
      ).toBe(true);
    });

    it('denies non-matching resource type', () => {
      expect(
        isResourceType.apply(requestResource, { resourceTypes: ['secrets'] }),
      ).toBe(false);
    });

    it('denies when resourceType is undefined', () => {
      const noResource = { ...requestResource, resourceType: undefined };
      expect(
        isResourceType.apply(noResource, { resourceTypes: ['pods'] }),
      ).toBe(false);
    });

    it('allows when any resource type matches', () => {
      expect(
        isResourceType.apply(requestResource, {
          resourceTypes: ['secrets', 'pods', 'deployments'],
        }),
      ).toBe(true);
    });

    it('rejects cluster-only resources', () => {
      expect(() =>
        isResourceType.apply(clusterResource, { resourceTypes: ['pods'] }),
      ).toThrow(InputError);
    });

    it('matches Namespace status and finalize as namespaces resource type', () => {
      const namespaceFinalize: KubernetesProxyPermissionResource = {
        kind: 'request',
        cluster: 'production',
        verb: 'put',
        action: 'write',
        resourceType: 'namespaces',
      };
      expect(
        isResourceType.apply(namespaceFinalize, {
          resourceTypes: ['namespaces'],
        }),
      ).toBe(true);
    });
  });

  describe('isAction', () => {
    it('allows matching action', () => {
      expect(isAction.apply(requestResource, { actions: ['read'] })).toBe(true);
    });

    it('denies non-matching action', () => {
      expect(isAction.apply(requestResource, { actions: ['write'] })).toBe(
        false,
      );
    });

    it('allows when any action matches', () => {
      expect(
        isAction.apply(requestResource, { actions: ['write', 'read'] }),
      ).toBe(true);
    });

    it('matches exec action for pod exec', () => {
      const execRequest = { ...requestResource, action: 'exec' as const };
      expect(isAction.apply(execRequest, { actions: ['exec'] })).toBe(true);
    });

    it('matches delete action', () => {
      const deleteRequest = { ...requestResource, action: 'delete' as const };
      expect(isAction.apply(deleteRequest, { actions: ['delete'] })).toBe(true);
    });

    it('classifies Namespace status updates as write', () => {
      const namespaceStatusUpdate: KubernetesProxyPermissionResource = {
        kind: 'request',
        cluster: 'production',
        verb: 'put',
        action: 'write',
        resourceType: 'namespaces',
      };
      expect(
        isAction.apply(namespaceStatusUpdate, { actions: ['write'] }),
      ).toBe(true);
      expect(isAction.apply(namespaceStatusUpdate, { actions: ['read'] })).toBe(
        false,
      );
    });

    it('rejects cluster-only resources', () => {
      expect(() =>
        isAction.apply(clusterResource, { actions: ['read'] }),
      ).toThrow(InputError);
    });
  });

  describe('isVerb', () => {
    it('allows matching verb', () => {
      expect(isVerb.apply(requestResource, { verbs: ['get'] })).toBe(true);
    });

    it('allows case-insensitive match', () => {
      expect(isVerb.apply(requestResource, { verbs: ['GET'] })).toBe(true);
    });

    it('denies non-matching verb', () => {
      expect(isVerb.apply(requestResource, { verbs: ['create'] })).toBe(false);
    });

    it('allows when any verb matches', () => {
      expect(
        isVerb.apply(requestResource, { verbs: ['list', 'get', 'watch'] }),
      ).toBe(true);
    });

    it('matches deletecollection verb', () => {
      const req = { ...requestResource, verb: 'deletecollection' };
      expect(isVerb.apply(req, { verbs: ['deletecollection'] })).toBe(true);
    });

    it('rejects cluster-only resources', () => {
      expect(() => isVerb.apply(clusterResource, { verbs: ['get'] })).toThrow(
        InputError,
      );
    });

    it('does not authorize a watch request with isVerb(list)', () => {
      const watchRequest: KubernetesProxyPermissionResource = {
        kind: 'request',
        cluster: 'production',
        verb: 'watch',
        action: 'read',
        resourceType: 'pods',
        namespace: 'default',
      };
      expect(isVerb.apply(watchRequest, { verbs: ['list'] })).toBe(false);
      expect(isVerb.apply(watchRequest, { verbs: ['watch'] })).toBe(true);
    });
  });
});
