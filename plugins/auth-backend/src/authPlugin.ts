/*
 * Copyright 2023 The Backstage Authors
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
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { createExpressHandler } from '@backstage/backend-adapter-express-v4';
import {
  authOwnershipResolutionExtensionPoint,
  AuthOwnershipResolver,
  AuthProviderFactory,
  authProvidersExtensionPoint,
} from '@backstage/plugin-auth-node';
import {
  UserTokenClaimsProvider,
  userTokenClaimsExtensionPoint,
} from '@backstage/plugin-auth-node/alpha';
import { actionsRegistryServiceRef } from '@backstage/backend-plugin-api/alpha';
import { catalogServiceRef } from '@backstage/plugin-catalog-node';
import { createAuthActions } from './actions';
import { AuthDatabase } from './database/AuthDatabase';
import { UserInfoDatabase } from './database/UserInfoDatabase';
import { createRouter } from './service/router';
import { OfflineAccessService } from './service/OfflineAccessService';

/**
 * Auth plugin
 *
 * @public
 */
export const authPlugin = createBackendPlugin({
  pluginId: 'auth',
  register(reg) {
    const providers = new Map<string, AuthProviderFactory>();
    let ownershipResolver: AuthOwnershipResolver | undefined = undefined;
    const userTokenClaimsProviders = new Array<UserTokenClaimsProvider>();

    reg.registerExtensionPoint(authProvidersExtensionPoint, {
      registerProvider({ providerId, factory }) {
        if (providers.has(providerId)) {
          throw new Error(
            `Auth provider '${providerId}' was already registered`,
          );
        }
        providers.set(providerId, factory);
      },
    });

    reg.registerExtensionPoint(authOwnershipResolutionExtensionPoint, {
      setAuthOwnershipResolver(resolver) {
        if (ownershipResolver) {
          throw new Error('Auth ownership resolver is already set');
        }
        ownershipResolver = resolver;
      },
    });

    reg.registerExtensionPoint(userTokenClaimsExtensionPoint, {
      addUserTokenClaimsProvider(provider) {
        userTokenClaimsProviders.push(provider);
      },
    });

    reg.registerInit({
      deps: {
        httpRouter: coreServices.httpRouter,
        logger: coreServices.logger,
        config: coreServices.rootConfig,
        database: coreServices.database,
        discovery: coreServices.discovery,
        auth: coreServices.auth,
        httpAuth: coreServices.httpAuth,
        auditor: coreServices.auditor,
        lifecycle: coreServices.lifecycle,
        catalog: catalogServiceRef,
        actionsRegistry: actionsRegistryServiceRef,
        userInfo: coreServices.userInfo,
      },
      async init({
        httpRouter,
        logger,
        config,
        database,
        discovery,
        auth,
        httpAuth,
        auditor,
        lifecycle,
        catalog,
        actionsRegistry,
        userInfo,
      }) {
        const authDb = AuthDatabase.create(database);
        const userInfoDb = await UserInfoDatabase.create({
          database: authDb,
        });

        const refreshTokensEnabled = config.getOptionalBoolean(
          'auth.experimentalRefreshToken.enabled',
        );

        const offlineAccess = refreshTokensEnabled
          ? await OfflineAccessService.create({
              config,
              database,
              logger,
              lifecycle,
              catalog,
              auth,
              userInfo: userInfoDb,
              ownershipResolver,
            })
          : undefined;

        const router = await createRouter({
          logger,
          config,
          database: authDb,
          discovery,
          auth,
          catalog,
          providerFactories: Object.fromEntries(providers),
          ownershipResolver,
          httpAuth,
          auditor,
          userInfo: userInfoDb,
          offlineAccess,
          userTokenClaimsProviders,
        });
        httpRouter.addAuthPolicy({
          path: '/',
          allow: 'unauthenticated',
        });
        httpRouter.handle(createExpressHandler(router));

        createAuthActions({ auth, catalog, userInfo, actionsRegistry });
      },
    });
  },
});
