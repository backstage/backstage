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

import { Handler } from 'express';
import PromiseRouter from 'express-promise-router';
import {
  coreServices,
  createServiceFactory,
  HttpRequestListener,
  HttpRouterServiceAuthPolicy,
} from '@backstage/backend-plugin-api';
import { dispatchListeners } from './http/dispatchListeners';
import {
  createAuthIntegrationRouter,
  createCookieAuthRefreshMiddleware,
  createCredentialsBarrier,
  createLifecycleMiddleware,
  createWebSocketRouter,
} from './http';
import { MiddlewareFactory } from '../rootHttpRouter';
import { createRateLimitMiddleware } from './http/createRateLimitMiddleware.ts';

/**
 * HTTP route registration for plugins.
 *
 * See {@link @backstage/code-plugin-api#HttpRouterService}
 * and {@link https://backstage.io/docs/backend-system/core-services/http-router | the service docs}
 * for more information.
 *
 * @public
 */
export const httpRouterServiceFactory = createServiceFactory({
  service: coreServices.httpRouter,
  initialization: 'always',
  deps: {
    plugin: coreServices.pluginMetadata,
    config: coreServices.rootConfig,
    lifecycle: coreServices.lifecycle,
    rootHttpRouter: coreServices.rootHttpRouter,
    auth: coreServices.auth,
    httpAuth: coreServices.httpAuth,
    logger: coreServices.logger,
  },
  async factory({
    auth,
    httpAuth,
    config,
    plugin,
    rootHttpRouter,
    lifecycle,
    logger,
  }) {
    const basePath = `/api/${plugin.getId()}`;
    const router = PromiseRouter();

    // The root router matches the base path without regard to case, but
    // plugin dispatch is case-sensitive. The root router may also mount the
    // plugin at the root as its index fallback, with an empty base URL.
    router.use((req, _res, next) => {
      const matches = req.baseUrl === basePath || req.baseUrl === '';
      next(matches ? undefined : 'router');
    });

    router.use(createRateLimitMiddleware({ pluginId: plugin.getId(), config }));

    rootHttpRouter.use(basePath, router);

    const credentialsBarrier = createCredentialsBarrier({
      httpAuth,
      config,
    });

    router.use(createAuthIntegrationRouter({ auth }));
    router.use(createLifecycleMiddleware({ config, lifecycle }));
    router.use(credentialsBarrier.middleware);
    router.use(createCookieAuthRefreshMiddleware({ auth, httpAuth }));

    // Listeners from both `use` and `handle`, in registration order
    const listeners = new Array<HttpRequestListener>();
    // Consecutive `use` registrations share one router, so that an error
    // handler registered with `use` still handles errors from the handlers
    // registered before it, as it did before `handle` existed.
    let lastUseRouter: ReturnType<typeof PromiseRouter> | undefined;
    router.use((req, res, next) => {
      dispatchListeners(req, res, listeners, next, logger);
    });

    const middleware = MiddlewareFactory.create({ config, logger });
    router.use(middleware.error());

    return {
      use(handler: Handler): void {
        // Wrapping keeps the previous Express semantics, such as error
        // handlers with four parameters and promise rejection handling. The
        // request already carries Express's helpers from the root router.
        if (!lastUseRouter) {
          lastUseRouter = PromiseRouter();
          listeners.push(lastUseRouter as unknown as HttpRequestListener);
        }
        lastUseRouter.use(handler);
      },
      handle(listener: HttpRequestListener): void {
        lastUseRouter = undefined;
        listeners.push(listener);
      },
      addWebSocketHandler: createWebSocketRouter({
        auth,
        config,
        lifecycle,
        logger,
        pluginId: plugin.getId(),
        rootHttpRouter,
      }),
      addAuthPolicy(policy: HttpRouterServiceAuthPolicy): void {
        credentialsBarrier.addAuthPolicy(policy);
      },
    };
  },
});
