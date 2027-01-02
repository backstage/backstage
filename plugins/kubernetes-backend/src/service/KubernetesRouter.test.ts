/*
 * Copyright 2020 The Backstage Authors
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

import {
  ANNOTATION_KUBERNETES_AUTH_PROVIDER,
  ANNOTATION_KUBERNETES_AWS_ASSUME_ROLE,
  ANNOTATION_KUBERNETES_AWS_EXTERNAL_ID,
  ANNOTATION_KUBERNETES_DASHBOARD_URL,
  ANNOTATION_KUBERNETES_OIDC_TOKEN_PROVIDER,
  KubernetesRequestAuth,
} from '@backstage/plugin-kubernetes-common';
import request from 'supertest';
import {
  ClusterDetails,
  KubernetesFetcher,
  KubernetesServiceLocator,
  KubernetesCredential,
  kubernetesRouterExtensionPoint,
} from '@backstage/plugin-kubernetes-node';
import {
  HEADER_KUBERNETES_CLUSTER,
  HEADER_KUBERNETES_AUTH,
} from './KubernetesProxy';
import { setupServer } from 'msw/node';
import {
  mockCredentials,
  mockServices,
  registerMswTestHooks,
  startTestBackend,
} from '@backstage/backend-test-utils';
import { http, HttpResponse, passthrough } from 'msw';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import {
  coreServices,
  createBackendModule,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import {
  AuthMetadata,
  KubernetesObjectsProvider,
  kubernetesAuthStrategyExtensionPoint,
  kubernetesClusterSupplierExtensionPoint,
  kubernetesObjectsProviderExtensionPoint,
  kubernetesFetcherExtensionPoint,
  kubernetesServiceLocatorExtensionPoint,
} from '@backstage/plugin-kubernetes-node';
import { ExtendedHttpServer } from '@backstage/backend-defaults/rootHttpRouter';
import { once } from 'node:events';
import { AddressInfo } from 'node:net';
import { WebSocket, WebSocketServer } from 'ws';

jest.mock('@backstage/catalog-client', () => ({
  CatalogClient: jest.fn().mockReturnValue({
    getEntityByRef: jest.fn(),
  }),
}));

describe('API integration tests', () => {
  let app: ExtendedHttpServer;
  let objectsProviderMock: jest.Mocked<KubernetesObjectsProvider>;
  let auditor: ReturnType<typeof mockServices.auditor.mock>;
  let auditEvent: { success: jest.Mock; fail: jest.Mock };

  const setupAuditorMock = () => {
    auditor = mockServices.auditor.mock();
    auditEvent = {
      success: jest.fn().mockResolvedValue(undefined),
      fail: jest.fn().mockResolvedValue(undefined),
    };
    auditor.createEvent.mockResolvedValue(auditEvent);
  };

  const happyK8SResult = {
    items: [{ clusterOne: { pods: [{ metadata: { name: 'pod1' } }] } }],
  };
  const minimalValidConfigService = mockServices.rootConfig.factory({
    data: {
      kubernetes: {
        serviceLocatorMethod: { type: 'multiTenant' },
        clusterLocatorMethods: [],
      },
    },
  });
  const withClusters = (clusters: ClusterDetails[]) =>
    createBackendModule({
      pluginId: 'kubernetes',
      moduleId: 'testClusterSupplier',
      register(env) {
        env.registerInit({
          deps: { extension: kubernetesClusterSupplierExtensionPoint },
          async init({ extension }) {
            extension.addClusterSupplier({
              getClusters: jest.fn().mockResolvedValue(clusters),
            });
          },
        });
      },
    });
  const startPermissionDeniedTestServer = async () => {
    setupAuditorMock();
    const { server } = await startTestBackend({
      features: [
        minimalValidConfigService,
        auditor.factory,
        mockServices.permissions.factory({ result: AuthorizeResult.DENY }),
        import('..'),
      ],
    });
    return server;
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    setupAuditorMock();

    objectsProviderMock = {
      getKubernetesObjectsByEntity: jest.fn().mockResolvedValue(happyK8SResult),
      getCustomResourcesByEntity: jest.fn().mockResolvedValue(happyK8SResult),
    };

    const { CatalogClient } = jest.requireMock('@backstage/catalog-client');
    (CatalogClient as jest.Mock).mockReturnValue({
      getEntityByRef: jest.fn().mockImplementation(async (entityRef: any) => {
        if (entityRef.name === 'noentity') {
          return undefined;
        }
        return {
          kind: entityRef.kind,
          metadata: {
            name: entityRef.name,
            namespace: entityRef.namespace,
          },
        };
      }),
    });
    const { server } = await startTestBackend({
      features: [
        minimalValidConfigService,
        auditor.factory,
        import('..'),
        import('@backstage/plugin-permission-backend'),
        import('@backstage/plugin-permission-backend-module-allow-all-policy'),
        createBackendModule({
          pluginId: 'kubernetes',
          moduleId: 'testObjectsProvider',
          register(env) {
            env.registerInit({
              deps: { extension: kubernetesObjectsProviderExtensionPoint },
              async init({ extension }) {
                extension.addObjectsProvider(objectsProviderMock);
              },
            });
          },
        }),
        withClusters([
          {
            name: 'some-cluster',
            url: 'https://localhost:1234',
            authMetadata: {
              [ANNOTATION_KUBERNETES_AUTH_PROVIDER]: 'serviceAccount',
            },
          },
          {
            name: 'some-other-cluster',
            url: 'https://localhost:1235',
            authMetadata: {
              [ANNOTATION_KUBERNETES_AUTH_PROVIDER]: 'oidc',
              [ANNOTATION_KUBERNETES_OIDC_TOKEN_PROVIDER]: 'google',
            },
          },
        ]),
      ],
    });

    app = server;
  });

  afterEach(() => {
    app.stop();
  });

  describe('get /clusters', () => {
    it('happy path: lists clusters', async () => {
      const response = await request(app).get('/api/kubernetes/clusters');

      expect(response.status).toEqual(200);
      expect(response.body).toStrictEqual({
        items: [
          {
            name: 'some-cluster',
            authProvider: 'serviceAccount',
          },
          {
            name: 'some-other-cluster',
            authProvider: 'oidc',
            oidcTokenProvider: 'google',
          },
        ],
      });
      expect(auditor.createEvent).toHaveBeenCalledWith({
        eventId: 'cluster-fetch',
        request: expect.anything(),
        meta: { queryType: 'list' },
      });
      expect(auditEvent.success).toHaveBeenCalled();
      expect(auditEvent.fail).not.toHaveBeenCalled();
    });

    it('happy path: lists clusters with custom AuthStrategy and custom auth metadata', async () => {
      const { server } = await startTestBackend({
        features: [
          minimalValidConfigService,
          import('..'),
          createBackendModule({
            pluginId: 'kubernetes',
            moduleId: 'testObjectsProvider',
            register(env) {
              env.registerInit({
                deps: { extension: kubernetesObjectsProviderExtensionPoint },
                async init({ extension }) {
                  extension.addObjectsProvider(objectsProviderMock);
                },
              });
            },
          }),
          withClusters([
            {
              name: 'some-cluster',
              url: 'https://localhost:1234',
              authMetadata: {
                [ANNOTATION_KUBERNETES_AUTH_PROVIDER]: 'customAuth',
                [ANNOTATION_KUBERNETES_DASHBOARD_URL]:
                  'https://127.0.0.1:8443/dashboard',
                [ANNOTATION_KUBERNETES_AWS_EXTERNAL_ID]: '12650152165654',
                [ANNOTATION_KUBERNETES_AWS_ASSUME_ROLE]: 'my_aws_role',
              },
            },
          ]),
          createBackendModule({
            pluginId: 'kubernetes',
            moduleId: 'testAuthStrategy',
            register(env) {
              env.registerInit({
                deps: { extension: kubernetesAuthStrategyExtensionPoint },
                async init({ extension }) {
                  extension.addAuthStrategy('customAuth', {
                    getCredential: jest
                      .fn<
                        Promise<KubernetesCredential>,
                        [ClusterDetails, KubernetesRequestAuth]
                      >()
                      .mockImplementation(async (_, requestAuth) => ({
                        type: 'bearer token',
                        token: requestAuth.custom as string,
                      })),
                    validateCluster: jest.fn().mockReturnValue([]),
                    presentAuthMetadata: (
                      authMetadata: AuthMetadata,
                    ): AuthMetadata => {
                      const authMetadataFilter = Object.entries(authMetadata)
                        .filter(([key, _value]) => {
                          return [
                            ANNOTATION_KUBERNETES_DASHBOARD_URL,
                            ANNOTATION_KUBERNETES_AWS_ASSUME_ROLE,
                          ].includes(key);
                        })
                        .reduce(
                          (
                            accumulator: AuthMetadata,
                            currentValue: [string, string],
                          ) => {
                            accumulator[currentValue[0]] = currentValue[1];
                            return accumulator;
                          },
                          {},
                        );

                      return authMetadataFilter;
                    },
                  });
                },
              });
            },
          }),
        ],
      });
      app = server;

      const response = await request(app).get('/api/kubernetes/clusters');

      expect(response.status).toEqual(200);
      expect(response.body).toStrictEqual({
        items: [
          {
            name: 'some-cluster',
            authProvider: 'customAuth',
            auth: {
              'kubernetes.io/aws-assume-role': 'my_aws_role',
              'kubernetes.io/dashboard-url': 'https://127.0.0.1:8443/dashboard',
            },
          },
        ],
      });
    });

    it('surfaces cluster title', async () => {
      const { server } = await startTestBackend({
        features: [
          minimalValidConfigService,
          import('..'),
          withClusters([
            {
              name: 'cluster-name',
              title: 'cluster-title',
              url: 'url',
              authMetadata: {
                [ANNOTATION_KUBERNETES_AUTH_PROVIDER]: 'serviceAccount',
              },
            },
          ]),
        ],
      });
      app = server;

      const response = await request(app).get('/api/kubernetes/clusters');

      expect(response.body).toEqual({
        items: [expect.objectContaining({ title: 'cluster-title' })],
      });
    });

    it('returns 403 response when permission blocks endpoint', async () => {
      app = await startPermissionDeniedTestServer();
      const response = await request(app).get('/api/kubernetes/clusters');
      expect(response.status).toEqual(403);
      expect(auditor.createEvent).toHaveBeenCalledWith({
        eventId: 'cluster-fetch',
        request: expect.anything(),
        meta: { queryType: 'list' },
      });
      expect(auditEvent.fail).toHaveBeenCalled();
      expect(auditEvent.success).not.toHaveBeenCalled();
    });

    it('returns 200 when audit success emission rejects', async () => {
      auditEvent.success.mockRejectedValueOnce(
        new Error('cluster audit failed'),
      );

      const response = await request(app).get('/api/kubernetes/clusters');

      expect(response.status).toEqual(200);
      expect(auditEvent.success).toHaveBeenCalled();
      expect(auditEvent.fail).not.toHaveBeenCalled();
    });
  });

  describe('post /services/:serviceId', () => {
    it('happy path: lists kubernetes objects without auth in request body', async () => {
      const response = await request(app).post(
        '/api/kubernetes/services/test-service',
      );
      expect(response.status).toEqual(200);
      expect(response.body).toEqual(happyK8SResult);
      expect(auditor.createEvent).toHaveBeenCalledWith({
        eventId: 'resource-fetch',
        request: expect.anything(),
        meta: {
          queryType: 'services',
          entityRef: undefined,
          serviceId: 'test-service',
        },
      });
      expect(auditEvent.success).toHaveBeenCalled();
      expect(auditEvent.fail).not.toHaveBeenCalled();
    });

    it('happy path: lists kubernetes objects with auth in request body', async () => {
      const response = await request(app)
        .post('/api/kubernetes/services/test-service')
        .send({ auth: { google: 'google_token_123' } })
        .set('Content-Type', 'application/json');
      expect(response.status).toEqual(200);
      expect(response.body).toEqual(happyK8SResult);
    });

    it('includes entityRef in audit metadata when entity is present', async () => {
      const response = await request(app)
        .post('/api/kubernetes/services/test-service')
        .send({
          entity: {
            kind: 'Component',
            metadata: { name: 'my-service', namespace: 'default' },
          },
        })
        .set('Content-Type', 'application/json');

      expect(response.status).toEqual(200);
      expect(auditor.createEvent).toHaveBeenCalledWith({
        eventId: 'resource-fetch',
        request: expect.anything(),
        meta: {
          queryType: 'services',
          entityRef: 'component:default/my-service',
          serviceId: 'test-service',
        },
      });
    });

    it('internal error: lists kubernetes objects', async () => {
      objectsProviderMock.getKubernetesObjectsByEntity.mockRejectedValue(
        Error('some internal error'),
      );

      const response = await request(app).post(
        '/api/kubernetes/services/test-service',
      );

      expect(response.status).toEqual(500);
      expect(response.body).toEqual({ error: 'some internal error' });
      expect(auditEvent.fail).toHaveBeenCalledWith({
        error: expect.objectContaining({ message: 'some internal error' }),
      });
      expect(auditEvent.success).not.toHaveBeenCalled();
    });

    it('custom service locator', async () => {
      const someCluster = {
        name: 'some-cluster',
        url: 'https://localhost:1234',
        authMetadata: {
          [ANNOTATION_KUBERNETES_AUTH_PROVIDER]: 'serviceAccount',
          serviceAccountToken: 'placeholder-token',
        },
      };
      const clusters: ClusterDetails[] = [
        someCluster,
        {
          name: 'some-other-cluster',
          url: 'https://localhost:1235',
          authMetadata: { [ANNOTATION_KUBERNETES_AUTH_PROVIDER]: 'google' },
        },
      ];

      const pod = { metadata: { name: 'pod1' } };

      const mockServiceLocator: jest.Mocked<KubernetesServiceLocator> = {
        getClustersByEntity: jest.fn().mockResolvedValue({
          clusters: [someCluster],
        }),
      };

      const mockFetcher: jest.Mocked<KubernetesFetcher> = {
        fetchPodMetricsByNamespaces: jest
          .fn()
          .mockResolvedValue({ errors: [], responses: [] }),
        fetchObjectsForService: jest.fn().mockResolvedValue({
          errors: [],
          responses: [{ type: 'pods', resources: [pod] }],
        }),
      };

      const { server } = await startTestBackend({
        features: [
          minimalValidConfigService,
          import('..'),
          withClusters(clusters),
          createBackendModule({
            pluginId: 'kubernetes',
            moduleId: 'testFetcher',
            register(env) {
              env.registerInit({
                deps: { extension: kubernetesFetcherExtensionPoint },
                async init({ extension }) {
                  extension.addFetcher(mockFetcher);
                },
              });
            },
          }),
          createBackendModule({
            pluginId: 'kubernetes',
            moduleId: 'testServiceLocator',
            register(env) {
              env.registerInit({
                deps: { extension: kubernetesServiceLocatorExtensionPoint },
                async init({ extension }) {
                  extension.addServiceLocator(mockServiceLocator);
                },
              });
            },
          }),
        ],
      });
      app = server;

      const response = await request(app)
        .post('/api/kubernetes/services/test-service')
        .send({
          entity: {
            kind: 'Component',
            metadata: { name: 'thing', namespace: 'default' },
          },
        });

      expect(response.body).toEqual({
        items: [
          {
            cluster: { name: someCluster.name },
            errors: [],
            podMetrics: [],
            resources: [{ type: 'pods', resources: [pod] }],
          },
        ],
      });
      expect(response.status).toEqual(200);
    });

    it('reads auth data for custom strategy', async () => {
      const mockFetcher = {
        fetchPodMetricsByNamespaces: jest
          .fn()
          .mockResolvedValue({ errors: [], responses: [] }),
        fetchObjectsForService: jest.fn().mockResolvedValue({
          errors: [],
          responses: [
            { type: 'pods', resources: [{ metadata: { name: 'pod1' } }] },
          ],
        }),
        watchResource: jest.fn(),
      };

      const { server } = await startTestBackend({
        features: [
          minimalValidConfigService,
          import('..'),
          withClusters([
            {
              name: 'custom-cluster',
              url: 'http://my.cluster.url',
              authMetadata: {
                [ANNOTATION_KUBERNETES_AUTH_PROVIDER]: 'custom',
              },
            },
          ]),
          createBackendModule({
            pluginId: 'kubernetes',
            moduleId: 'testAuthStrategy',
            register(env) {
              env.registerInit({
                deps: { extension: kubernetesAuthStrategyExtensionPoint },
                async init({ extension }) {
                  extension.addAuthStrategy('custom', {
                    getCredential: jest
                      .fn<
                        Promise<KubernetesCredential>,
                        [ClusterDetails, KubernetesRequestAuth]
                      >()
                      .mockImplementation(async (_, requestAuth) => ({
                        type: 'bearer token',
                        token: requestAuth.custom as string,
                      })),
                    validateCluster: jest.fn().mockReturnValue([]),
                    presentAuthMetadata: jest.fn().mockReturnValue({}),
                  });
                },
              });
            },
          }),
          createBackendModule({
            pluginId: 'kubernetes',
            moduleId: 'testFetcher',
            register(env) {
              env.registerInit({
                deps: { extension: kubernetesFetcherExtensionPoint },
                async init({ extension }) {
                  extension.addFetcher(mockFetcher);
                },
              });
            },
          }),
        ],
      });

      app = server;

      await request(app)
        .post('/api/kubernetes/services/test-service')
        .send({
          entity: {
            kind: 'Component',
            metadata: { name: 'thing', namespace: 'default' },
          },
          auth: { custom: 'custom-token' },
        });

      expect(mockFetcher.fetchObjectsForService).toHaveBeenCalledWith(
        expect.objectContaining({
          credential: { type: 'bearer token', token: 'custom-token' },
        }),
      );
    });

    it('returns 403 response when permission blocks endpoint', async () => {
      app = await startPermissionDeniedTestServer();
      const response = await request(app).post(
        '/api/kubernetes/services/test-service',
      );
      expect(response.status).toEqual(403);
      expect(auditor.createEvent).toHaveBeenCalledWith({
        eventId: 'resource-fetch',
        request: expect.anything(),
        meta: {
          queryType: 'services',
          entityRef: undefined,
          serviceId: 'test-service',
        },
      });
      expect(auditEvent.fail).toHaveBeenCalled();
      expect(auditEvent.success).not.toHaveBeenCalled();
    });

    it('returns 200 when audit success emission rejects', async () => {
      auditEvent.success.mockRejectedValueOnce(
        new Error('services audit failed'),
      );

      const response = await request(app).post(
        '/api/kubernetes/services/test-service',
      );

      expect(response.status).toEqual(200);
      expect(response.body).toEqual(happyK8SResult);
      expect(auditEvent.success).toHaveBeenCalled();
      expect(auditEvent.fail).not.toHaveBeenCalled();
    });

    it('rejects entities not found in catalog', async () => {
      const response = await request(app)
        .post('/api/kubernetes/services/test-service')
        .send({
          entity: {
            kind: 'Component',
            metadata: { name: 'noentity', namespace: 'default' },
          },
        })
        .set('Content-Type', 'application/json');

      expect(response.status).toEqual(403);
      expect(auditEvent.fail).toHaveBeenCalled();
      expect(auditEvent.success).not.toHaveBeenCalled();
    });
  });

  describe('/proxy', () => {
    const worker = setupServer();
    registerMswTestHooks(worker);

    beforeEach(() => {
      worker.use(
        http.post(
          'https://localhost:1234/api/v1/namespaces',
          async ({ request: mswRequest }) => {
            if (!mswRequest.headers.get('Authorization')) {
              return new HttpResponse(null, { status: 401 });
            }
            const body = await mswRequest.arrayBuffer();
            return new HttpResponse(body, {
              headers: {
                'content-type': mswRequest.headers.get('content-type') ?? '',
              },
            });
          },
        ),
      );
    });

    it('forwards request body to k8s', async () => {
      const namespaceManifest = {
        kind: 'Namespace',
        apiVersion: 'v1',
        metadata: { name: 'new-ns' },
      };

      const proxyEndpointRequest = request(app)
        .post('/api/kubernetes/proxy/api/v1/namespaces')
        .set(HEADER_KUBERNETES_CLUSTER, 'some-cluster')
        .set(HEADER_KUBERNETES_AUTH, 'randomtoken')
        .send(namespaceManifest);
      worker.use(http.all(proxyEndpointRequest.url, () => passthrough()));
      const response = await proxyEndpointRequest;

      expect(response.body).toStrictEqual(namespaceManifest);
      expect(auditor.createEvent).toHaveBeenCalledWith({
        eventId: 'cluster-fetch',
        severityLevel: 'medium',
        request: expect.anything(),
        meta: {
          queryType: 'proxy',
          clusterName: 'some-cluster',
          method: 'POST',
          path: '/api/v1/namespaces',
        },
      });
      expect(auditEvent.success).toHaveBeenCalled();
      expect(auditEvent.fail).not.toHaveBeenCalled();
    });

    it('supports yaml content type', async () => {
      const yamlManifest = `---
kind: Namespace
apiVersion: v1
metadata:
  name: new-ns
`;

      const proxyEndpointRequest = request(app)
        .post('/api/kubernetes/proxy/api/v1/namespaces')
        .set(HEADER_KUBERNETES_CLUSTER, 'some-cluster')
        .set(HEADER_KUBERNETES_AUTH, 'randomtoken')
        .set('content-type', 'application/yaml')
        .send(yamlManifest);

      worker.use(http.all(proxyEndpointRequest.url, () => passthrough()));

      const response = await proxyEndpointRequest;
      expect(response.text).toEqual(yamlManifest);
    });

    it('returns 403 response when permission blocks endpoint', async () => {
      app = await startPermissionDeniedTestServer();

      const proxyEndpointRequest = request(app)
        .post('/api/kubernetes/proxy/api/v1/namespaces')
        .set(HEADER_KUBERNETES_CLUSTER, 'some-cluster')
        .set(HEADER_KUBERNETES_AUTH, 'randomtoken')
        .send({
          kind: 'Namespace',
          apiVersion: 'v1',
          metadata: { name: 'new-ns' },
        });

      worker.use(http.all(proxyEndpointRequest.url, () => passthrough()));

      const response = await proxyEndpointRequest;

      expect(response.status).toEqual(403);
      expect(auditor.createEvent).toHaveBeenCalledWith({
        eventId: 'cluster-fetch',
        severityLevel: 'medium',
        request: expect.anything(),
        meta: {
          queryType: 'proxy',
          clusterName: 'some-cluster',
          method: 'POST',
          path: '/api/v1/namespaces',
        },
      });
      expect(auditEvent.fail).toHaveBeenCalled();
      expect(auditEvent.success).not.toHaveBeenCalled();
    });

    it('permits custom client-side auth strategy', async () => {
      worker.use(
        http.get(
          'http://my.cluster.url/api/v1/namespaces',
          ({ request: mswRequest }) => {
            if (mswRequest.headers.get('Authorization') !== 'custom-token') {
              return new HttpResponse(null, { status: 401 });
            }
            return HttpResponse.json({ items: [] });
          },
        ),
      );

      const { server } = await startTestBackend({
        features: [
          minimalValidConfigService,
          import('..'),
          withClusters([
            {
              name: 'custom-cluster',
              url: 'http://my.cluster.url',
              authMetadata: { [ANNOTATION_KUBERNETES_AUTH_PROVIDER]: 'custom' },
            },
          ]),
          createBackendModule({
            pluginId: 'kubernetes',
            moduleId: 'testAuthStrategy',
            register(env) {
              env.registerInit({
                deps: { extension: kubernetesAuthStrategyExtensionPoint },
                async init({ extension }) {
                  extension.addAuthStrategy('custom', {
                    getCredential: jest
                      .fn<
                        Promise<KubernetesCredential>,
                        [ClusterDetails, KubernetesRequestAuth]
                      >()
                      .mockResolvedValue({ type: 'anonymous' }),
                    validateCluster: jest.fn().mockReturnValue([]),
                    presentAuthMetadata: jest.fn().mockReturnValue({}),
                  });
                },
              });
            },
          }),
        ],
      });

      const proxyEndpointRequest = request(server)
        .get('/api/kubernetes/proxy/api/v1/namespaces')
        .set(HEADER_KUBERNETES_CLUSTER, 'custom-cluster')
        .set(HEADER_KUBERNETES_AUTH, 'custom-token');
      worker.use(http.all(proxyEndpointRequest.url, () => passthrough()));
      const response = await proxyEndpointRequest;

      expect(response.body).toStrictEqual({ items: [] });
    });

    it('reads custom auth metadata from config', async () => {
      const authStrategy = {
        getCredential: jest.fn().mockResolvedValue({ type: 'anonymous' }),
        validateCluster: jest.fn().mockReturnValue([]),
        presentAuthMetadata: jest.fn().mockReturnValue({}),
      };
      worker.use(
        http.get('http://my.cluster/api', () => HttpResponse.json({})),
      );
      const { server } = await startTestBackend({
        features: [
          mockServices.rootConfig.factory({
            data: {
              kubernetes: {
                serviceLocatorMethod: { type: 'multiTenant' },
                clusterLocatorMethods: [
                  {
                    type: 'config',
                    clusters: [
                      {
                        name: 'cluster',
                        url: 'http://my.cluster',
                        authProvider: 'custom',
                        authMetadata: { 'custom-key': 'custom-value' },
                      },
                    ],
                  },
                ],
              },
            },
          }),
          import('..'),
          createBackendModule({
            pluginId: 'kubernetes',
            moduleId: 'testAuthStrategy',
            register(env) {
              env.registerInit({
                deps: { extension: kubernetesAuthStrategyExtensionPoint },
                async init({ extension }) {
                  extension.addAuthStrategy('custom', authStrategy);
                },
              });
            },
          }),
        ],
      });
      app = server;

      const proxyEndpointRequest = request(app).get(
        '/api/kubernetes/proxy/api',
      );
      worker.use(http.all(proxyEndpointRequest.url, () => passthrough()));
      const response = await proxyEndpointRequest;

      expect(response.body).toStrictEqual({});
      expect(authStrategy.getCredential).toHaveBeenCalledWith(
        expect.objectContaining({
          authMetadata: expect.objectContaining({
            'custom-key': 'custom-value',
          }),
        }),
        expect.anything(),
      );
    });
  });

  it('proxies WebSocket upgrades when another plugin has a WebSocket route', async () => {
    const upstream = new WebSocketServer({ host: '127.0.0.1', port: 0 });
    upstream.on('connection', socket => {
      socket.on('message', data => socket.send(`echo: ${data}`));
    });
    await once(upstream, 'listening');
    const { server } = await startTestBackend({
      features: [
        minimalValidConfigService,
        import('..'),
        withClusters([
          {
            name: 'ws-cluster',
            url: `http://127.0.0.1:${(upstream.address() as AddressInfo).port}`,
            authMetadata: { [ANNOTATION_KUBERNETES_AUTH_PROVIDER]: 'custom' },
          },
        ]),
        createBackendModule({
          pluginId: 'kubernetes',
          moduleId: 'testAuthStrategy',
          register(env) {
            env.registerInit({
              deps: { extension: kubernetesAuthStrategyExtensionPoint },
              async init({ extension }) {
                extension.addAuthStrategy('custom', {
                  getCredential: jest
                    .fn()
                    .mockResolvedValue({ type: 'anonymous' }),
                  validateCluster: jest.fn().mockReturnValue([]),
                  presentAuthMetadata: jest.fn().mockReturnValue({}),
                });
              },
            });
          },
        }),
        // Like the signals plugin, registers a WebSocket route of its own
        createBackendPlugin({
          pluginId: 'websockets',
          register(env) {
            env.registerInit({
              deps: { httpRouter: coreServices.httpRouter },
              async init({ httpRouter }) {
                httpRouter.addWebSocketHandler({
                  path: '/',
                  handler: ({ socket }) => {
                    socket.destroy();
                  },
                });
              },
            });
          },
        }),
      ],
    });
    const client = new WebSocket(
      `ws://127.0.0.1:${server.port()}/api/kubernetes/proxy/api/v1/namespaces/default/pods/pod/exec`,
      { headers: { [HEADER_KUBERNETES_CLUSTER]: 'ws-cluster' } },
    );
    try {
      await once(client, 'open');
      const message = once(client, 'message');
      client.send('ls');
      expect(String((await message)[0])).toBe('echo: ls');
    } finally {
      client.terminate();
      for (const socket of upstream.clients) {
        socket.terminate();
      }
      upstream.close();
    }
  });

  it('forbids custom auth strategies with dashes', () => {
    const throwError = () =>
      startTestBackend({
        features: [
          mockServices.rootConfig.factory({
            data: {
              kubernetes: {
                serviceLocatorMethod: { type: 'multiTenant' },
                clusterLocatorMethods: [
                  {
                    type: 'config',
                    clusters: [],
                  },
                ],
              },
            },
          }),
          import('..'),
          createBackendModule({
            pluginId: 'kubernetes',
            moduleId: 'testAuthStrategy',
            register(env) {
              env.registerInit({
                deps: { extension: kubernetesAuthStrategyExtensionPoint },
                async init({ extension }) {
                  extension.addAuthStrategy('custom-strategy', {
                    getCredential: jest
                      .fn<
                        Promise<KubernetesCredential>,
                        [ClusterDetails, KubernetesRequestAuth]
                      >()
                      .mockResolvedValue({ type: 'anonymous' }),
                    validateCluster: jest.fn().mockReturnValue([]),
                    presentAuthMetadata: jest.fn().mockReturnValue({}),
                  });
                },
              });
            },
          }),
        ],
      });
    return expect(throwError).rejects.toThrow(
      'Strategy name can not include dashes',
    );
  });

  it('serves permission integration endpoint', async () => {
    const response = await request(app)
      .get('/api/kubernetes/.well-known/backstage/permissions/metadata')
      .set('authorization', mockCredentials.service.header());

    expect(response.status).toEqual(200);
    expect(response.body.permissions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: 'resource',
          name: 'kubernetes.proxy',
          attributes: {},
          resourceType: 'kubernetes-proxy-request',
        }),
        expect.objectContaining({
          type: 'basic',
          name: 'kubernetes.resources.read',
          attributes: { action: 'read' },
        }),
        expect.objectContaining({
          type: 'basic',
          name: 'kubernetes.clusters.read',
          attributes: { action: 'read' },
        }),
      ]),
    );
    expect(response.body.rules).toEqual([
      expect.objectContaining({
        name: 'IS_CLUSTER',
        resourceType: 'kubernetes-proxy-request',
      }),
      expect.objectContaining({
        name: 'IS_NAMESPACE',
        resourceType: 'kubernetes-proxy-request',
      }),
      expect.objectContaining({
        name: 'IS_RESOURCE_TYPE',
        resourceType: 'kubernetes-proxy-request',
      }),
      expect.objectContaining({
        name: 'IS_ACTION',
        resourceType: 'kubernetes-proxy-request',
      }),
      expect.objectContaining({
        name: 'IS_VERB',
        resourceType: 'kubernetes-proxy-request',
      }),
    ]);
  });

  it('fails when an unsupported serviceLocator type is specified', () => {
    return expect(() =>
      startTestBackend({
        features: [
          mockServices.rootConfig.factory({
            data: {
              kubernetes: {
                serviceLocatorMethod: { type: 'unsupported' },
                clusterLocatorMethods: [{ type: 'config', clusters: [] }],
              },
            },
          }),
          import('..'),
        ],
      }),
    ).rejects.toThrow(
      'Unsupported kubernetes.serviceLocatorMethod "unsupported"',
    );
  });

  it('custom router', async () => {
    const { server } = await startTestBackend({
      features: [
        minimalValidConfigService,
        import('..'),
        createBackendModule({
          pluginId: 'kubernetes',
          moduleId: 'testRouter',
          register(env) {
            env.registerInit({
              deps: { extension: kubernetesRouterExtensionPoint },
              async init({ extension }) {
                extension.addRouter(({ getDefault }) => {
                  const router = getDefault();

                  router.get('/test', (_req, res) => {
                    res.json({ status: 'ok' });
                  });

                  return router;
                });
              },
            });
          },
        }),
      ],
    });
    app = server;

    const response = await request(app).get('/api/kubernetes/test');

    expect(response.body).toEqual({ status: 'ok' });
    expect(response.status).toEqual(200);
  });
});
