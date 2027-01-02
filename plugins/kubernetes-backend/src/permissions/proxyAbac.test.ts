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

import {
  AuthorizeResult,
  PermissionCondition,
  PermissionCriteria,
} from '@backstage/plugin-permission-common';
import { NotAllowedError, serializeError } from '@backstage/errors';
import { ANNOTATION_KUBERNETES_AUTH_PROVIDER } from '@backstage/plugin-kubernetes-common';
import express, { NextFunction, Request, Response } from 'express';
import Router from 'express-promise-router';
import { http, HttpResponse, passthrough } from 'msw';
import { setupServer } from 'msw/node';
import request from 'supertest';

import {
  mockServices,
  registerMswTestHooks,
} from '@backstage/backend-test-utils';
import {
  HEADER_KUBERNETES_CLUSTER,
  KubernetesProxy,
} from '../service/KubernetesProxy';
import {
  ClusterDetails,
  KubernetesClustersSupplier,
  AuthenticationStrategy,
} from '@backstage/plugin-kubernetes-node';
import { BackstageCredentials } from '@backstage/backend-plugin-api';
import { isCluster, kubernetesProxyPermissionRules } from './rules';

function createLoggerMock() {
  const logger = {
    child: jest.fn(),
    debug: jest.fn(),
    error: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
  };
  logger.child.mockReturnValue(logger);
  return logger;
}

describe('Kubernetes Proxy ABAC enforcement', () => {
  const worker = setupServer();
  registerMswTestHooks(worker);

  let proxy: KubernetesProxy;
  let authStrategy: jest.Mocked<AuthenticationStrategy>;
  let permissionApi: {
    authorizeConditional: jest.Mock;
  };
  let auditor: ReturnType<typeof mockServices.auditor.mock>;
  let auditEvent: { success: jest.Mock; fail: jest.Mock };

  const clusterSupplier: jest.Mocked<KubernetesClustersSupplier> = {
    getClusters: jest.fn<
      Promise<ClusterDetails[]>,
      [{ credentials: BackstageCredentials }]
    >(),
  };

  const permissionsRegistry = {
    getPermissionRuleset: jest.fn(),
  };

  beforeEach(() => {
    jest.resetAllMocks();

    permissionsRegistry.getPermissionRuleset.mockReturnValue({
      getRuleByName: (name: string) => {
        const rule = Object.values(kubernetesProxyPermissionRules).find(
          r => r.name === name,
        );
        if (!rule) {
          throw new Error(`Unexpected permission rule: ${name}`);
        }
        return rule;
      },
    });

    auditor = mockServices.auditor.mock();
    auditEvent = {
      success: jest.fn().mockResolvedValue(undefined),
      fail: jest.fn().mockResolvedValue(undefined),
    };
    auditor.createEvent.mockResolvedValue(auditEvent);

    authStrategy = {
      getCredential: jest.fn().mockResolvedValue({
        type: 'bearer token',
        token: 'test-token',
      }),
      validateCluster: jest.fn(),
      presentAuthMetadata: jest.fn(),
    };

    proxy = new KubernetesProxy({
      logger: createLoggerMock(),
      clusterSupplier,
      authStrategy,
      discovery: {} as any,
      httpAuth: { credentials: jest.fn().mockResolvedValue({}) } as any,
      auditor,
    });

    permissionApi = {
      authorizeConditional: jest.fn(),
    };

    clusterSupplier.getClusters.mockResolvedValue([
      {
        name: 'production',
        url: 'https://k8s.example.com',
        authMetadata: {
          [ANNOTATION_KUBERNETES_AUTH_PROVIDER]: 'serviceAccount',
        },
      },
    ] as ClusterDetails[]);

    worker.use(
      http.get('https://k8s.example.com/*', () =>
        HttpResponse.json({ kind: 'Pod', metadata: {} }),
      ),
    );
  });

  function buildApp() {
    const app = express().use(
      Router()
        .use(
          '/proxy',
          proxy.createRequestHandler({
            permissionApi: permissionApi as any,
            permissionsRegistry: permissionsRegistry as any,
          }),
        )
        .use(
          (err: Error, _req: Request, res: Response, _next: NextFunction) => {
            if (err instanceof NotAllowedError) {
              res.status(403).json({ error: serializeError(err) });
              return;
            }
            throw err;
          },
        ),
    );
    return app;
  }

  function sendProxyRequest(
    app: express.Application,
    path: string,
    headers?: Record<string, string>,
  ) {
    const requestPromise = request(app).get(path);
    if (headers) {
      for (const [headerName, headerValue] of Object.entries(headers)) {
        requestPromise.set(headerName, headerValue);
      }
    }
    worker.use(
      http.all(/^http:\/\/127\.0\.0\.1:\d+\/proxy\//, () => passthrough()),
    );
    return requestPromise;
  }

  function makeConditionalDecision(
    conditions: PermissionCriteria<PermissionCondition>,
  ) {
    return {
      result: AuthorizeResult.CONDITIONAL,
      pluginId: 'kubernetes',
      resourceType: 'kubernetes-proxy-request',
      conditions,
    } as any;
  }

  it('allows single-cluster requests without cluster header when policy matches resolved cluster', async () => {
    permissionApi.authorizeConditional.mockResolvedValue([
      makeConditionalDecision({
        rule: 'IS_CLUSTER',
        resourceType: 'kubernetes-proxy-request',
        params: { clusters: ['production'] },
      }),
    ]);

    const app = buildApp();

    const response = await sendProxyRequest(
      app,
      '/proxy/api/v1/namespaces/default/pods',
    );

    expect(response.status).not.toBe(403);
  });

  it('denies a single-cluster request without a cluster header when the resolved cluster does not match', async () => {
    permissionApi.authorizeConditional.mockResolvedValue([
      makeConditionalDecision({
        rule: 'IS_CLUSTER',
        resourceType: 'kubernetes-proxy-request',
        params: { clusters: ['staging'] },
      }),
    ]);

    const app = buildApp();

    const response = await sendProxyRequest(
      app,
      '/proxy/api/v1/namespaces/default/pods',
    );

    expect(response.status).toBe(403);
  });

  it('returns 403 for a denied cluster before resolving an invalid cluster', async () => {
    permissionApi.authorizeConditional.mockResolvedValue([
      makeConditionalDecision({
        rule: 'IS_CLUSTER',
        resourceType: 'kubernetes-proxy-request',
        params: { clusters: ['production'] },
      }),
    ]);

    const app = buildApp();
    const response = await sendProxyRequest(
      app,
      '/proxy/api/v1/namespaces/default/pods',
      { [HEADER_KUBERNETES_CLUSTER]: 'not-configured' },
    );

    expect(response.status).toBe(403);
    expect(clusterSupplier.getClusters).not.toHaveBeenCalled();
  });

  it('allows access to a cluster when the policy names that cluster', async () => {
    permissionApi.authorizeConditional.mockResolvedValue([
      makeConditionalDecision({
        rule: 'IS_CLUSTER',
        resourceType: 'kubernetes-proxy-request',
        params: { clusters: ['production'] },
      }),
    ]);

    const app = buildApp();

    const response = await sendProxyRequest(
      app,
      '/proxy/api/v1/namespaces/default/pods',
      { [HEADER_KUBERNETES_CLUSTER]: 'production' },
    );

    expect(response.status).not.toBe(403);
  });

  it('denies access to a cluster that the policy does not name', async () => {
    permissionApi.authorizeConditional.mockResolvedValue([
      makeConditionalDecision({
        rule: 'IS_CLUSTER',
        resourceType: 'kubernetes-proxy-request',
        params: { clusters: ['staging'] },
      }),
    ]);

    const app = buildApp();

    const response = await sendProxyRequest(
      app,
      '/proxy/api/v1/namespaces/default/pods',
      { [HEADER_KUBERNETES_CLUSTER]: 'production' },
    );

    expect(response.status).toBe(403);
  });

  it('allows definitive ALLOW decisions without evaluating conditions', async () => {
    permissionApi.authorizeConditional.mockResolvedValue([
      { result: AuthorizeResult.ALLOW },
    ]);

    const app = buildApp();

    const response = await sendProxyRequest(
      app,
      '/proxy/api/v1/namespaces/default/pods',
      { [HEADER_KUBERNETES_CLUSTER]: 'production' },
    );

    expect(response.status).not.toBe(403);
  });

  it('denies on definitive DENY decisions', async () => {
    permissionApi.authorizeConditional.mockResolvedValue([
      { result: AuthorizeResult.DENY },
    ]);

    const app = buildApp();

    const response = await sendProxyRequest(
      app,
      '/proxy/api/v1/namespaces/default/pods',
      { [HEADER_KUBERNETES_CLUSTER]: 'production' },
    );

    expect(response.status).toBe(403);
  });

  it('evaluates cluster conditions with parsed path attributes', async () => {
    const apply = jest.spyOn(isCluster, 'apply');
    permissionApi.authorizeConditional.mockResolvedValue([
      makeConditionalDecision({
        rule: 'IS_CLUSTER',
        resourceType: 'kubernetes-proxy-request',
        params: { clusters: ['production'] },
      }),
    ]);

    try {
      const app = buildApp();
      const response = await sendProxyRequest(
        app,
        '/proxy/api/v1/namespaces/default/pods/my-pod',
        { [HEADER_KUBERNETES_CLUSTER]: 'production' },
      );

      expect(response.status).not.toBe(403);
      expect(apply).toHaveBeenCalledWith(
        {
          kind: 'request',
          cluster: 'production',
          verb: 'get',
          action: 'read',
          resourceType: 'pods',
          namespace: 'default',
        },
        { clusters: ['production'] },
      );
    } finally {
      apply.mockRestore();
    }
  });

  it('decodes percent-encoded path segments before evaluating conditions', async () => {
    const apply = jest.spyOn(isCluster, 'apply');
    permissionApi.authorizeConditional.mockResolvedValue([
      makeConditionalDecision({
        rule: 'IS_CLUSTER',
        resourceType: 'kubernetes-proxy-request',
        params: { clusters: ['production'] },
      }),
    ]);

    try {
      const app = buildApp();
      const response = await sendProxyRequest(
        app,
        '/proxy/api/v1/namespaces/pr%6Fd/secret%73',
        { [HEADER_KUBERNETES_CLUSTER]: 'production' },
      );

      expect(response.status).not.toBe(403);
      expect(apply).toHaveBeenCalledWith(
        expect.objectContaining({
          kind: 'request',
          cluster: 'production',
          verb: 'list',
          action: 'read',
          resourceType: 'secrets',
          namespace: 'prod',
        }),
        { clusters: ['production'] },
      );
    } finally {
      apply.mockRestore();
    }
  });

  it('passes watch query parameters through to parsed path attributes', async () => {
    const apply = jest.spyOn(isCluster, 'apply');
    permissionApi.authorizeConditional.mockResolvedValue([
      makeConditionalDecision({
        rule: 'IS_CLUSTER',
        resourceType: 'kubernetes-proxy-request',
        params: { clusters: ['production'] },
      }),
    ]);

    try {
      const app = buildApp();
      const watched = await sendProxyRequest(
        app,
        '/proxy/api/v1/namespaces/default/pods?watch=true',
        { [HEADER_KUBERNETES_CLUSTER]: 'production' },
      );
      const listed = await sendProxyRequest(
        app,
        '/proxy/api/v1/namespaces/default/pods?watch=false',
        { [HEADER_KUBERNETES_CLUSTER]: 'production' },
      );

      expect(watched.status).not.toBe(403);
      expect(listed.status).not.toBe(403);
      expect(apply).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ verb: 'watch', action: 'read' }),
        { clusters: ['production'] },
      );
      expect(apply).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({ verb: 'list', action: 'read' }),
        { clusters: ['production'] },
      );
    } finally {
      apply.mockRestore();
    }
  });

  it('classifies a pod proxy subresource as exec when evaluating conditions', async () => {
    const apply = jest.spyOn(isCluster, 'apply');
    permissionApi.authorizeConditional.mockResolvedValue([
      makeConditionalDecision({
        rule: 'IS_CLUSTER',
        resourceType: 'kubernetes-proxy-request',
        params: { clusters: ['production'] },
      }),
    ]);

    try {
      const app = buildApp();
      const response = await sendProxyRequest(
        app,
        '/proxy/api/v1/namespaces/default/pods/my-pod/proxy',
        { [HEADER_KUBERNETES_CLUSTER]: 'production' },
      );

      expect(response.status).not.toBe(403);
      expect(apply).toHaveBeenCalledWith(
        expect.objectContaining({
          kind: 'request',
          verb: 'get',
          action: 'exec',
          resourceType: 'pods',
          namespace: 'default',
        }),
        { clusters: ['production'] },
      );
    } finally {
      apply.mockRestore();
    }
  });

  it.each([
    '/proxy/api/v1/namespaces/prod/secret%2fs',
    '/proxy/api/v1/namespaces/prod/secret%252fs',
    '/proxy/api/v1/namespaces/prod/../secrets',
    '/proxy/api/v1/namespaces//prod/secrets',
    '/proxy/api/v1/namespaces/prod/secret%ZZ',
    '/proxy/healthz',
    '/proxy/version',
    '/proxy/openapi/v2',
    '/proxy/api/v1',
    '/proxy/apis/apps',
  ])(
    'denies unparseable path %s before evaluating a matching cluster policy',
    async requestPath => {
      const apply = jest.spyOn(isCluster, 'apply');
      permissionApi.authorizeConditional.mockResolvedValue([
        makeConditionalDecision({
          rule: 'IS_CLUSTER',
          resourceType: 'kubernetes-proxy-request',
          params: { clusters: ['production'] },
        }),
      ]);

      try {
        const app = buildApp();
        const response = await sendProxyRequest(app, requestPath, {
          [HEADER_KUBERNETES_CLUSTER]: 'production',
        });

        expect(response.status).toBe(403);
        expect(response.body.error.name).toBe('NotAllowedError');
        expect(response.body.error.message).toBe('Unauthorized');
        expect(apply).not.toHaveBeenCalled();
        expect(clusterSupplier.getClusters).not.toHaveBeenCalled();
      } finally {
        apply.mockRestore();
      }
    },
  );

  it('allows an ambiguous path when the decision is ALLOW', async () => {
    permissionApi.authorizeConditional.mockResolvedValue([
      { result: AuthorizeResult.ALLOW },
    ]);

    const app = buildApp();
    const response = await sendProxyRequest(
      app,
      '/proxy/api/v1/namespaces/prod/secret%2fs',
      { [HEADER_KUBERNETES_CLUSTER]: 'production' },
    );

    expect(response.status).not.toBe(403);
  });

  it('treats watch=false?x as watch, matching Kubernetes query semantics', async () => {
    const apply = jest.spyOn(isCluster, 'apply');
    permissionApi.authorizeConditional.mockResolvedValue([
      makeConditionalDecision({
        rule: 'IS_CLUSTER',
        resourceType: 'kubernetes-proxy-request',
        params: { clusters: ['production'] },
      }),
    ]);

    try {
      const app = buildApp();
      const response = await sendProxyRequest(
        app,
        '/proxy/api/v1/namespaces/default/pods?watch=false?x',
        { [HEADER_KUBERNETES_CLUSTER]: 'production' },
      );

      expect(response.status).not.toBe(403);
      expect(apply).toHaveBeenCalledWith(
        expect.objectContaining({ verb: 'watch', action: 'read' }),
        { clusters: ['production'] },
      );
    } finally {
      apply.mockRestore();
    }
  });

  it('classifies legacy /proxy/... path-prefix routes as exec', async () => {
    const apply = jest.spyOn(isCluster, 'apply');
    permissionApi.authorizeConditional.mockResolvedValue([
      makeConditionalDecision({
        rule: 'IS_CLUSTER',
        resourceType: 'kubernetes-proxy-request',
        params: { clusters: ['production'] },
      }),
    ]);

    try {
      const app = buildApp();
      const response = await sendProxyRequest(
        app,
        '/proxy/api/v1/proxy/namespaces/default/services/foo',
        { [HEADER_KUBERNETES_CLUSTER]: 'production' },
      );

      expect(response.status).not.toBe(403);
      expect(apply).toHaveBeenCalledWith(
        expect.objectContaining({
          verb: 'proxy',
          action: 'exec',
          resourceType: 'services',
          namespace: 'default',
        }),
        { clusters: ['production'] },
      );
    } finally {
      apply.mockRestore();
    }
  });

  it('does not leak cluster details on denied requests', async () => {
    permissionApi.authorizeConditional.mockResolvedValue([
      { result: AuthorizeResult.DENY },
    ]);

    const app = buildApp();

    const response = await sendProxyRequest(
      app,
      '/proxy/api/v1/namespaces/default/secrets/admin-creds',
      { [HEADER_KUBERNETES_CLUSTER]: 'production' },
    );

    expect(response.status).toBe(403);
    expect(response.body.error.name).toBe('NotAllowedError');
    expect(response.body.error.message).toBe('Unauthorized');
    expect(JSON.stringify(response.body)).not.toContain('k8s.example.com');
    expect(JSON.stringify(response.body)).not.toContain('production');
  });
});
