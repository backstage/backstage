/*
 * Copyright 2022 The Backstage Authors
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
  ErrorResponseBody,
  ForwardedError,
  NotAllowedError,
  NotFoundError,
  serializeError,
} from '@backstage/errors';
import {
  ANNOTATION_KUBERNETES_AUTH_PROVIDER,
  SERVICEACCOUNT_CA_PATH,
  kubernetesProxyPermission,
  KubernetesRequestAuth,
} from '@backstage/plugin-kubernetes-common';
import {
  AuthorizeResult,
  PolicyDecision,
} from '@backstage/plugin-permission-common';
import type { Cluster } from '@kubernetes/client-node';
import { createProxyMiddleware, RequestHandler } from 'http-proxy-middleware';
import fs from 'node:fs';

import {
  AuthenticationStrategy,
  ClusterDetails,
  KubernetesClustersSupplier,
  KubernetesProxyPermissionResource,
  kubernetesProxyPermissionResourceRef,
} from '@backstage/plugin-kubernetes-node';

import {
  ProxyMiddlewareCache,
  resolveProxyMiddlewareCacheOptions,
} from './ProxyMiddlewareCache';

import type { NextFunction, Request, Response } from 'express';
import { IncomingHttpHeaders } from 'node:http';
import {
  AuditorService,
  DiscoveryService,
  HttpAuthService,
  LoggerService,
  PermissionsRegistryService,
  PermissionsService,
} from '@backstage/backend-plugin-api';
import { createConditionAuthorizer } from '@backstage/plugin-permission-node';
import { parseKubernetesPath } from '../permissions/parseKubernetesPath';
import { ProxyAuditSession } from './ProxyAuditSession';

const PROXY_PREPARED_TARGET = Symbol('kubernetesProxyPreparedTarget');

type PreparedProxyTarget = {
  proxyTarget: any;
  rewrittenPath: string;
  cluster: ClusterDetails;
};

/**
 * The header that is used to specify the cluster name.
 *
 * @public
 */
export const HEADER_KUBERNETES_CLUSTER: string = 'Backstage-Kubernetes-Cluster';

/**
 * The header that is used to specify the Authentication Authorities token.
 * e.x if using the google auth provider as your authentication authority then this field would be the google provided bearer token.
 * @public
 */
export const HEADER_KUBERNETES_AUTH: string =
  'Backstage-Kubernetes-Authorization';

/**
 * The options object expected to be passed as a parameter to KubernetesProxy.createRequestHandler().
 *
 * @public
 */
export type KubernetesProxyCreateRequestHandlerOptions = {
  permissionApi: PermissionsService;
  /**
   * Permission rules registry used to evaluate conditional `kubernetes.proxy`
   * decisions. Pass `coreServices.permissionsRegistry` from the plugin env.
   */
  permissionsRegistry: PermissionsRegistryService;
};

/**
 * Options accepted as a parameter by the KubernetesProxy
 *
 * @public
 */
export type KubernetesProxyOptions = {
  logger: LoggerService;
  clusterSupplier: KubernetesClustersSupplier;
  authStrategy: AuthenticationStrategy;
  discovery: DiscoveryService;
  httpAuth: HttpAuthService;
  auditor?: AuditorService;
  middlewareCache?: {
    ttlMs?: number;
    maxSize?: number;
  };
};

/**
 * A proxy that routes requests to the Kubernetes API.
 *
 * @public
 */
export class KubernetesProxy {
  private readonly middlewareCache: ProxyMiddlewareCache;
  private readonly logger: LoggerService;
  private readonly clusterSupplier: KubernetesClustersSupplier;
  private readonly authStrategy: AuthenticationStrategy;
  private readonly httpAuth: HttpAuthService;
  private readonly auditor?: AuditorService;

  constructor(options: KubernetesProxyOptions) {
    this.logger = options.logger;
    this.clusterSupplier = options.clusterSupplier;
    this.authStrategy = options.authStrategy;
    this.httpAuth = options.httpAuth;
    this.auditor = options.auditor;
    this.middlewareCache = new ProxyMiddlewareCache(
      resolveProxyMiddlewareCacheOptions(options.middlewareCache),
    );
  }

  public createRequestHandler(
    options: KubernetesProxyCreateRequestHandlerOptions,
  ): RequestHandler {
    const { permissionApi, permissionsRegistry } = options;
    const conditionAuthorizer = createConditionAuthorizer(
      permissionsRegistry.getPermissionRuleset(
        kubernetesProxyPermissionResourceRef,
      ),
    );

    return async (req, res, next) => {
      const clusterNameHeader =
        req.headers[HEADER_KUBERNETES_CLUSTER.toLowerCase()];
      const clusterName =
        typeof clusterNameHeader === 'string' && clusterNameHeader.length > 0
          ? clusterNameHeader
          : 'unknown';
      const path = req.path || req.url.split('?')[0] || '';

      let clientDisconnected = false;
      const onSocketClose = () => {
        clientDisconnected = true;
      };
      req.socket.once('close', onSocketClose);

      let auditSession: ProxyAuditSession | undefined;
      let finishListenerAttached = false;
      try {
        auditSession = await ProxyAuditSession.start(this.auditor, {
          req,
          clusterName,
          method: req.method,
          path,
          logger: this.logger,
        });

        finishListenerAttached = await this.authorizeAndDispatch(
          req,
          res,
          next,
          permissionApi,
          conditionAuthorizer,
          auditSession,
          onSocketClose,
          () => clientDisconnected,
        );
      } catch (error) {
        req.socket.removeListener('close', onSocketClose);
        const err = error instanceof Error ? error : new Error(String(error));
        if (auditSession && !finishListenerAttached) {
          auditSession.finalize(err);
        }
        throw error;
      }
    };
  }

  /**
   * Authorizes the request, resolves the target cluster, and dispatches
   * to either the HTTP or WebSocket proxy path. Returns `true` when
   * HTTP finish listeners have been attached.
   */
  private async authorizeAndDispatch(
    req: Request,
    res: Response,
    next: NextFunction,
    permissionApi: PermissionsService,
    conditionAuthorizer: (
      decision: PolicyDecision,
      resource: KubernetesProxyPermissionResource | undefined,
    ) => boolean,
    auditSession: ProxyAuditSession,
    onSocketClose: () => void,
    isClientDisconnected: () => boolean,
  ): Promise<boolean> {
    const denyRequest = () => {
      req.socket.removeListener('close', onSocketClose);
      auditSession.finalize(new NotAllowedError('Unauthorized'));
      res.status(403).json({
        error: serializeError(new NotAllowedError('Unauthorized')),
      });
      return false;
    };

    const credentials = await this.httpAuth.credentials(req);

    const authorizeResponse = await permissionApi.authorizeConditional(
      [{ permission: kubernetesProxyPermission }],
      { credentials },
    );

    const decision = authorizeResponse[0];

    if (decision.result === AuthorizeResult.DENY) {
      return denyRequest();
    }

    let cluster: ClusterDetails;

    if (decision.result === AuthorizeResult.CONDITIONAL) {
      const path = req.path || req.url.split('?')[0] || '';
      // Keep everything after the first '?'. Splitting on '?' drops a second
      // '?' that Kubernetes still includes in the query value (e.g.
      // watch=false?x), which would otherwise diverge from API-server semantics.
      const queryStart = req.url.indexOf('?');
      const queryString =
        queryStart >= 0 ? req.url.slice(queryStart + 1) : undefined;
      const parsed = parseKubernetesPath(path, req.method, queryString);

      // Fail closed: an unparseable path has no trustworthy attributes.
      if (!parsed) {
        return denyRequest();
      }

      const clusterNameHeader =
        req.headers[HEADER_KUBERNETES_CLUSTER.toLowerCase()];
      const requestedClusterName =
        typeof clusterNameHeader === 'string' && clusterNameHeader.length > 0
          ? clusterNameHeader
          : undefined;

      const matchesConditions = (clusterName: string) =>
        conditionAuthorizer(decision, {
          kind: 'request',
          cluster: clusterName,
          verb: parsed.verb,
          action: parsed.action,
          resourceType: parsed.resourceType,
          namespace: parsed.namespace,
        });

      // When a cluster was explicitly requested, evaluate the conditions using
      // that name before resolving it. A policy denial should remain a 403 even
      // if the supplied cluster name is invalid.
      if (requestedClusterName) {
        if (!matchesConditions(requestedClusterName)) {
          return denyRequest();
        }
        cluster = await this.getClusterForRequest(req);
      } else {
        cluster = await this.getClusterForRequest(req);
        if (!matchesConditions(cluster.name)) {
          return denyRequest();
        }
      }
    } else {
      cluster = await this.getClusterForRequest(req);
    }

    if (isClientDisconnected()) {
      auditSession.finalize(
        new Error('Client disconnected before proxy dispatch'),
      );
      return false;
    }

    const prepared = await this.prepareProxyTarget(req, cluster);
    auditSession.setResolvedClusterName(prepared.cluster.name);
    (req as any)[PROXY_PREPARED_TARGET] = prepared;
    const middleware = this.getOrCreateMiddleware(prepared.cluster);

    if (isClientDisconnected()) {
      auditSession.finalize(
        new Error('Client disconnected before proxy dispatch'),
      );
      return false;
    }

    return KubernetesProxy.dispatchToProxy(
      req,
      res,
      next,
      middleware,
      auditSession,
      onSocketClose,
    );
  }

  /**
   * Resolves the cluster, credentials, and target URL for a proxy request
   * before dispatching to the middleware. This ensures all async preparation
   * completes under the caller's try/catch, avoiding unhandled rejections
   * from http-proxy-middleware's fire-and-forget upgrade() path.
   */
  private async prepareProxyTarget(
    req: Request,
    cluster: ClusterDetails,
  ): Promise<PreparedProxyTarget> {
    const url = new URL(cluster.url);

    const { bufferFromFileOrString } = await import('@kubernetes/client-node');

    const target: any = {
      protocol: url.protocol,
      host: url.hostname,
      port: url.port,
      ca: bufferFromFileOrString(cluster.caFile, cluster.caData)?.toString(),
    };

    // The inbound Authorization header carries the user's Backstage identity
    // token, and the Cookie header carries their Backstage session in
    // deployments that use cookie-based auth. Neither is a credential for the
    // target cluster, and the proxy would otherwise forward them to it, so
    // they are removed here and only ever set again below, with cluster
    // credentials.
    delete req.headers.authorization;
    delete req.headers.cookie;

    const authHeader = req.headers[HEADER_KUBERNETES_AUTH.toLowerCase()];
    if (typeof authHeader === 'string') {
      req.headers.authorization = authHeader;
    } else {
      const authObj = KubernetesProxy.authHeadersToKubernetesRequestAuth(
        req.headers,
      );

      const credential = await this.authStrategy.getCredential(
        cluster,
        authObj,
      );

      if (credential.type === 'bearer token') {
        req.headers.authorization = `Bearer ${credential.token}`;
      } else if (credential.type === 'x509 client certificate') {
        target.key = credential.key;
        target.cert = credential.cert;
      }
    }

    const requestPath = req.originalUrl || req.url || '';
    const rewrittenPath = requestPath.replace(
      new RegExp(
        `^${(req.baseUrl || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`,
      ),
      url.pathname || '',
    );

    return { proxyTarget: target, rewrittenPath, cluster };
  }

  // We create one middleware per remote cluster and hold on to them, because
  // the secure property isn't possible to decide on a per-request basis with a
  // single middleware instance. Target resolution and path rewriting are handled
  // per-request via the PROXY_PREPARED_TARGET symbol stashed on each req by
  // prepareProxyTarget. Entries are refreshed after a TTL or when cluster details
  // change.
  private getOrCreateMiddleware(cluster: ClusterDetails): RequestHandler {
    let middleware = this.middlewareCache.get(cluster);
    if (!middleware) {
      const logger = this.logger.child({ cluster: cluster.name });
      middleware = createProxyMiddleware({
        logProvider: () => ({
          log: logger.info.bind(logger),
          debug: logger.debug.bind(logger),
          info: logger.info.bind(logger),
          warn: logger.warn.bind(logger),
          error: logger.error.bind(logger),
        }),
        // ws must be false to prevent http-proxy-middleware from auto-subscribing
        // to the server's 'upgrade' event, which would bypass Express routing and
        // skip audit event creation for WebSocket requests.
        ws: false,
        secure: !cluster.skipTLSVerify,
        changeOrigin: true,
        router: req => {
          return (req as any)[PROXY_PREPARED_TARGET]?.proxyTarget;
        },
        pathRewrite: (_path, req) => {
          return (req as any)[PROXY_PREPARED_TARGET]?.rewrittenPath ?? _path;
        },
        onError: (error, req, res) => {
          const wrappedError = new ForwardedError(
            `Cluster '${cluster.name}' request error`,
            error,
          );

          logger.error('Kubernetes proxy error', wrappedError);

          if (typeof (res as { status?: unknown }).status !== 'function') {
            return;
          }

          const body: ErrorResponseBody = {
            error: serializeError(wrappedError, {
              includeStack: process.env.NODE_ENV === 'development',
            }),
            request: { method: req.method, url: req.originalUrl },
            response: { statusCode: 500 },
          };
          res.status(500).json(body);
        },
        onProxyReqWs: ProxyAuditSession.handleWebSocketProxyReq,
      });
      this.middlewareCache.set(cluster, middleware);
    }
    return middleware;
  }

  /**
   * Branches to WebSocket upgrade or HTTP middleware dispatch and wires
   * up the appropriate audit listeners. Returns `true` when HTTP finish
   * listeners have been attached (used by the caller's catch block to
   * avoid double-finalizing).
   */
  private static dispatchToProxy(
    req: Request,
    res: Response,
    next: NextFunction,
    middleware: RequestHandler,
    auditSession: ProxyAuditSession,
    onSocketClose: () => void,
  ): boolean {
    const isWebSocketUpgrade =
      (req.header('connection') ?? '')
        .toLowerCase()
        .split(',')
        .some(t => t.trim() === 'upgrade') &&
      req.header('upgrade')?.toLowerCase() === 'websocket';

    if (isWebSocketUpgrade) {
      auditSession.prepareForWebSocketUpgrade(req, onSocketClose);

      try {
        middleware.upgrade!(req, req.socket, undefined);
      } catch (error) {
        req.socket.removeListener('close', onSocketClose);
        auditSession.finalize(
          error instanceof Error ? error : new Error(String(error)),
        );
        throw error;
      }
      return false;
    }

    // HTTP path: remove the early close listener; HTTP audit listeners
    // on the response take over from here.
    req.socket.removeListener('close', onSocketClose);
    auditSession.attachToHttpResponse(res);
    middleware(req, res, next);
    return true;
  }

  private async getClusterForRequest(req: Request): Promise<ClusterDetails> {
    const { KubeConfig } = await import('@kubernetes/client-node');

    const clusterName = req.headers[HEADER_KUBERNETES_CLUSTER.toLowerCase()];
    const clusters = await this.clusterSupplier.getClusters({
      credentials: await this.httpAuth.credentials(req),
    });

    if (!clusters || clusters.length <= 0) {
      throw new NotFoundError(`No Clusters configured`);
    }

    const hasClusterNameHeader =
      typeof clusterName === 'string' && clusterName.length > 0;

    let cluster: ClusterDetails | undefined;

    if (hasClusterNameHeader) {
      cluster = clusters.find(c => c.name === clusterName);
    } else if (clusters.length === 1) {
      cluster = clusters.at(0);
    }

    if (!cluster) {
      throw new NotFoundError(`Cluster '${clusterName}' not found`);
    }

    const authProvider =
      cluster.authMetadata[ANNOTATION_KUBERNETES_AUTH_PROVIDER];

    if (
      authProvider === 'serviceAccount' &&
      fs.existsSync(SERVICEACCOUNT_CA_PATH) &&
      !cluster.authMetadata.serviceAccountToken
    ) {
      const kc = new KubeConfig();
      kc.loadFromCluster();
      const clusterFromKubeConfig = kc.getCurrentCluster() as Cluster;

      const url = new URL(clusterFromKubeConfig.server);
      cluster.url = clusterFromKubeConfig.server;
      if (url.protocol === 'https:') {
        cluster.caFile = clusterFromKubeConfig.caFile;
      }
    }

    return cluster;
  }

  private static authHeadersToKubernetesRequestAuth(
    originalHeaders: IncomingHttpHeaders,
  ): KubernetesRequestAuth {
    return Object.keys(originalHeaders)
      .filter(header => header.startsWith('backstage-kubernetes-authorization'))
      .map(header =>
        KubernetesProxy.headerToDictionary(header, originalHeaders),
      )
      .filter(headerAsDic => Object.keys(headerAsDic).length !== 0)
      .reduce(KubernetesProxy.combineHeaders, {});
  }

  private static headerToDictionary(
    header: string,
    originalHeaders: IncomingHttpHeaders,
  ): KubernetesRequestAuth {
    const obj: KubernetesRequestAuth = {};
    const headerSplit = header.split('-');
    if (headerSplit.length >= 4) {
      const framework = headerSplit[3].toLowerCase();
      if (headerSplit.length >= 5) {
        const provider = headerSplit.slice(4).join('-').toLowerCase();
        obj[framework] = { [provider]: originalHeaders[header] };
      } else {
        obj[framework] = originalHeaders[header];
      }
    }
    return obj;
  }

  private static combineHeaders(
    authObj: any,
    header: any,
  ): KubernetesRequestAuth {
    const framework = Object.keys(header)[0];

    if (authObj[framework]) {
      authObj[framework] = {
        ...authObj[framework],
        ...header[framework],
      };
    } else {
      authObj[framework] = header[framework];
    }

    return authObj;
  }
}
