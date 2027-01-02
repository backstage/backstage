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

import { parseKubernetesPath } from './parseKubernetesPath';

describe('parseKubernetesPath', () => {
  describe('core API paths', () => {
    it('parses a namespace-scoped GET of a single pod', () => {
      const result = parseKubernetesPath(
        '/api/v1/namespaces/default/pods/my-pod',
        'GET',
      );
      expect(result).toEqual({
        verb: 'get',
        action: 'read',
        resourceType: 'pods',
        namespace: 'default',
      });
    });

    it('parses a namespace-scoped list of pods', () => {
      const result = parseKubernetesPath(
        '/api/v1/namespaces/kube-system/pods',
        'GET',
      );
      expect(result).toEqual({
        verb: 'list',
        action: 'read',
        resourceType: 'pods',
        namespace: 'kube-system',
      });
    });

    it('parses a cluster-scoped list of namespaces', () => {
      const result = parseKubernetesPath('/api/v1/namespaces', 'GET');
      expect(result).toEqual({
        verb: 'list',
        action: 'read',
        resourceType: 'namespaces',
        namespace: undefined,
      });
    });

    it('parses a cluster-scoped GET of a single namespace', () => {
      const result = parseKubernetesPath('/api/v1/namespaces/default', 'GET');
      expect(result).toEqual({
        verb: 'get',
        action: 'read',
        resourceType: 'namespaces',
        namespace: undefined,
      });
    });

    it('parses pod exec subresource as exec action', () => {
      const result = parseKubernetesPath(
        '/api/v1/namespaces/default/pods/my-pod/exec',
        'POST',
      );
      expect(result).toEqual({
        verb: 'create',
        action: 'exec',
        resourceType: 'pods',
        namespace: 'default',
      });
    });

    it('parses pod attach subresource as exec action', () => {
      const result = parseKubernetesPath(
        '/api/v1/namespaces/default/pods/my-pod/attach',
        'POST',
      );
      expect(result).toEqual({
        verb: 'create',
        action: 'exec',
        resourceType: 'pods',
        namespace: 'default',
      });
    });

    it('parses pod portforward as exec action', () => {
      const result = parseKubernetesPath(
        '/api/v1/namespaces/default/pods/my-pod/portforward',
        'POST',
      );
      expect(result).toEqual({
        verb: 'create',
        action: 'exec',
        resourceType: 'pods',
        namespace: 'default',
      });
    });

    it('parses pod log subresource as read action regardless of method', () => {
      const result = parseKubernetesPath(
        '/api/v1/namespaces/default/pods/my-pod/log',
        'GET',
      );
      expect(result).toEqual({
        verb: 'get',
        action: 'read',
        resourceType: 'pods',
        namespace: 'default',
      });
    });

    it('parses DELETE of a pod', () => {
      const result = parseKubernetesPath(
        '/api/v1/namespaces/default/pods/my-pod',
        'DELETE',
      );
      expect(result).toEqual({
        verb: 'delete',
        action: 'delete',
        resourceType: 'pods',
        namespace: 'default',
      });
    });

    it('parses a collection DELETE (deletecollection)', () => {
      const result = parseKubernetesPath(
        '/api/v1/namespaces/default/pods',
        'DELETE',
      );
      expect(result).toEqual({
        verb: 'deletecollection',
        action: 'delete',
        resourceType: 'pods',
        namespace: 'default',
      });
    });

    it('parses a POST (create)', () => {
      const result = parseKubernetesPath(
        '/api/v1/namespaces/default/pods',
        'POST',
      );
      expect(result).toEqual({
        verb: 'create',
        action: 'write',
        resourceType: 'pods',
        namespace: 'default',
      });
    });

    it('parses a PUT (update)', () => {
      const result = parseKubernetesPath(
        '/api/v1/namespaces/default/pods/my-pod',
        'PUT',
      );
      expect(result).toEqual({
        verb: 'update',
        action: 'write',
        resourceType: 'pods',
        namespace: 'default',
      });
    });

    it('parses a PATCH', () => {
      const result = parseKubernetesPath(
        '/api/v1/namespaces/default/pods/my-pod',
        'PATCH',
      );
      expect(result).toEqual({
        verb: 'patch',
        action: 'write',
        resourceType: 'pods',
        namespace: 'default',
      });
    });

    it('parses secrets access', () => {
      const result = parseKubernetesPath(
        '/api/v1/namespaces/default/secrets/my-secret',
        'GET',
      );
      expect(result).toEqual({
        verb: 'get',
        action: 'read',
        resourceType: 'secrets',
        namespace: 'default',
      });
    });

    it.each([
      '/api/v1/namespaces/default/pods/my-pod/proxy',
      '/api/v1/namespaces/default/services/my-service/proxy',
      '/api/v1/nodes/my-node/proxy',
    ])('classifies proxy subresource %s as exec', path => {
      expect(parseKubernetesPath(path, 'GET')?.action).toBe('exec');
    });
  });

  describe('status subresource classification', () => {
    it('classifies GET .../status as read', () => {
      expect(
        parseKubernetesPath(
          '/apis/apps/v1/namespaces/default/deployments/my-deploy/status',
          'GET',
        ),
      ).toEqual({
        verb: 'get',
        action: 'read',
        resourceType: 'deployments',
        namespace: 'default',
      });
    });

    it('classifies PUT .../status as write', () => {
      expect(
        parseKubernetesPath(
          '/apis/apps/v1/namespaces/default/deployments/my-deploy/status',
          'PUT',
        ),
      ).toEqual({
        verb: 'update',
        action: 'write',
        resourceType: 'deployments',
        namespace: 'default',
      });
    });

    it('classifies PATCH .../status as write', () => {
      expect(
        parseKubernetesPath(
          '/apis/apps/v1/namespaces/default/deployments/my-deploy/status',
          'PATCH',
        ),
      ).toEqual({
        verb: 'patch',
        action: 'write',
        resourceType: 'deployments',
        namespace: 'default',
      });
    });
  });

  describe('Namespace object subresources', () => {
    it('parses /namespaces/{name}/status as a Namespace status subresource', () => {
      expect(
        parseKubernetesPath('/api/v1/namespaces/default/status', 'GET'),
      ).toEqual({
        verb: 'get',
        action: 'read',
        resourceType: 'namespaces',
        namespace: undefined,
      });
    });

    it('parses /namespaces/{name}/finalize as a Namespace finalize subresource', () => {
      expect(
        parseKubernetesPath('/api/v1/namespaces/default/finalize', 'PUT'),
      ).toEqual({
        verb: 'update',
        action: 'write',
        resourceType: 'namespaces',
        namespace: undefined,
      });
    });

    it('classifies PATCH /namespaces/{name}/status as write', () => {
      expect(
        parseKubernetesPath('/api/v1/namespaces/default/status', 'PATCH'),
      ).toEqual({
        verb: 'patch',
        action: 'write',
        resourceType: 'namespaces',
        namespace: undefined,
      });
    });
  });

  describe('watch query semantics', () => {
    it.each(['watch=true', 'watch=1', 'watch=yes', 'watch=', 'watch'])(
      'treats %s as a watch request',
      query => {
        expect(
          parseKubernetesPath('/api/v1/namespaces/default/pods', 'GET', query),
        ).toEqual({
          verb: 'watch',
          action: 'read',
          resourceType: 'pods',
          namespace: 'default',
        });
      },
    );

    it.each(['watch=false', 'watch=0'])(
      'treats %s as a non-watch list request',
      query => {
        expect(
          parseKubernetesPath('/api/v1/namespaces/default/pods', 'GET', query)
            ?.verb,
        ).toBe('list');
      },
    );

    it('uses the first watch parameter value when repeated', () => {
      expect(
        parseKubernetesPath(
          '/api/v1/namespaces/default/pods',
          'GET',
          'watch=false&watch=true',
        )?.verb,
      ).toBe('list');
      expect(
        parseKubernetesPath(
          '/api/v1/namespaces/default/pods',
          'GET',
          'watch=true&watch=false',
        )?.verb,
      ).toBe('watch');
    });

    it('treats a second ? inside the query value as part of the watch value', () => {
      // Kubernetes keeps everything after the first '?'; watch=false?x is not false/0.
      expect(
        parseKubernetesPath(
          '/api/v1/namespaces/default/pods',
          'GET',
          'watch=false?x',
        ),
      ).toEqual({
        verb: 'watch',
        action: 'read',
        resourceType: 'pods',
        namespace: 'default',
      });
    });

    it('does not convert named resource GETs with ?watch= to watch', () => {
      // Kubernetes only upgrades unnamed collection GETs; named gets stay get.
      expect(
        parseKubernetesPath(
          '/api/v1/namespaces/default/secrets/admin',
          'GET',
          'watch=true',
        ),
      ).toEqual({
        verb: 'get',
        action: 'read',
        resourceType: 'secrets',
        namespace: 'default',
      });
    });

    it.each(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'])(
      'parses legacy watch paths as watches for HTTP %s',
      method => {
        expect(
          parseKubernetesPath('/api/v1/watch/namespaces/prod/secrets', method),
        ).toEqual({
          verb: 'watch',
          action: 'read',
          resourceType: 'secrets',
          namespace: 'prod',
        });
      },
    );
  });

  describe('legacy proxy path-prefix verb', () => {
    it.each([
      '/api/v1/proxy/namespaces/default/services/foo',
      '/api/v1/proxy/nodes/worker-1',
      '/apis/apps/v1/proxy/namespaces/default/deployments/web',
    ])('classifies %s as verb proxy / action exec', path => {
      expect(parseKubernetesPath(path, 'GET')).toEqual(
        expect.objectContaining({
          verb: 'proxy',
          action: 'exec',
        }),
      );
    });

    it('parses namespaced resource attributes after the proxy prefix', () => {
      expect(
        parseKubernetesPath(
          '/api/v1/proxy/namespaces/default/services/foo',
          'GET',
        ),
      ).toEqual({
        verb: 'proxy',
        action: 'exec',
        resourceType: 'services',
        namespace: 'default',
      });
    });

    it('keeps proxy-prefix routes as exec even when the path ends in /log', () => {
      // Kubernetes proxy-prefix routes have no subresource; trailing segments
      // are part of the proxied target path.
      expect(
        parseKubernetesPath(
          '/api/v1/proxy/namespaces/default/services/foo/log',
          'GET',
        ),
      ).toEqual({
        verb: 'proxy',
        action: 'exec',
        resourceType: 'services',
        namespace: 'default',
      });
    });
  });

  describe('unsupported methods', () => {
    it.each(['OPTIONS', 'TRACE', 'CONNECT', 'FOO'])(
      'fails closed for HTTP method %s on ordinary paths',
      method => {
        expect(
          parseKubernetesPath('/api/v1/namespaces/default/pods', method),
        ).toBeUndefined();
      },
    );

    it.each(['OPTIONS', 'TRACE', 'CONNECT'])(
      'fails closed for HTTP method %s on special-prefix paths',
      method => {
        expect(
          parseKubernetesPath(
            '/api/v1/proxy/namespaces/default/services/foo',
            method,
          ),
        ).toBeUndefined();
        expect(
          parseKubernetesPath('/api/v1/watch/namespaces/default/pods', method),
        ).toBeUndefined();
      },
    );
  });

  describe('path decoding and rejection', () => {
    it('decodes percent-encoded namespace and resource segments', () => {
      expect(
        parseKubernetesPath('/api/v1/namespaces/pr%6Fd/secret%73', 'GET'),
      ).toEqual({
        verb: 'list',
        action: 'read',
        resourceType: 'secrets',
        namespace: 'prod',
      });
    });

    it.each([
      '/api/v1/namespaces/prod/secret%2fs',
      '/api/v1/namespaces/prod/secret%252fs',
      '/api/v1/namespaces/prod/../secrets',
      '/api/v1/namespaces//prod/secrets',
      '/api/v1/namespaces/prod/secret%ZZ',
    ])('rejects ambiguous path %s', path => {
      expect(parseKubernetesPath(path, 'GET')).toBeUndefined();
    });
  });

  describe('API group paths', () => {
    it('parses a deployment in apps group', () => {
      const result = parseKubernetesPath(
        '/apis/apps/v1/namespaces/default/deployments/my-deploy',
        'GET',
      );
      expect(result).toEqual({
        verb: 'get',
        action: 'read',
        resourceType: 'deployments',
        namespace: 'default',
      });
    });

    it('parses cluster-scoped custom resource', () => {
      const result = parseKubernetesPath(
        '/apis/rbac.authorization.k8s.io/v1/clusterroles/admin',
        'GET',
      );
      expect(result).toEqual({
        verb: 'get',
        action: 'read',
        resourceType: 'clusterroles',
        namespace: undefined,
      });
    });

    it('parses a CRD list', () => {
      const result = parseKubernetesPath(
        '/apis/tekton.dev/v1beta1/namespaces/ci/pipelineruns',
        'GET',
      );
      expect(result).toEqual({
        verb: 'list',
        action: 'read',
        resourceType: 'pipelineruns',
        namespace: 'ci',
      });
    });
  });

  describe('non-resource paths', () => {
    it.each([
      '/healthz',
      '/version',
      '/openapi/v2',
      '/',
      '/api/v1',
      '/apis/apps',
    ])('returns undefined for %s', path => {
      expect(parseKubernetesPath(path, 'GET')).toBeUndefined();
    });
  });
});
