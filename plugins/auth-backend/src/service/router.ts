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

import express from 'express';
import Router from 'express-promise-router';
import cookieParser from 'cookie-parser';
import {
  AuditorService,
  AuthService,
  DiscoveryService,
  HttpAuthService,
  LifecycleService,
  LoggerService,
  RootConfigService,
} from '@backstage/backend-plugin-api';
import { AuthOwnershipResolver } from '@backstage/plugin-auth-node';
import { UserTokenClaimsProvider } from '@backstage/plugin-auth-node/alpha';
import { CatalogService } from '@backstage/plugin-catalog-node';
import { InputError, NotFoundError } from '@backstage/errors';
import { parseEntityRef, stringifyEntityRef } from '@backstage/catalog-model';
import { KeyStores } from '../identity/KeyStores';
import { TokenFactory } from '../identity/TokenFactory';
import { UserInfoDatabase } from '../database/UserInfoDatabase';
import session from 'express-session';
import passport from 'passport';
import { AuthDatabase } from '../database/AuthDatabase';
import { readBackstageTokenExpiration } from './readTokenExpiration';
import { KnexSessionStore } from './KnexSessionStore';
import { TokenIssuer } from '../identity/types';
import { StaticTokenIssuer } from '../identity/StaticTokenIssuer';
import { StaticKeyStore } from '../identity/StaticKeyStore';
import { bindProviderRouters, ProviderFactories } from '../providers/router';
import { OidcRouter } from './OidcRouter';
import { OidcDatabase } from '../database/OidcDatabase';
import { OfflineAccessService } from './OfflineAccessService';
import { z } from 'zod/v4';
import { fromZodError } from 'zod-validation-error/v4';

const revokeOfflineSessionsRequestSchema = z.object({
  userEntityRef: z
    .string()
    .min(1)
    .transform((ref, ctx) => {
      try {
        const entityRef = parseEntityRef(ref, { defaultKind: 'user' });
        if (entityRef.kind.toLowerCase() === 'user') {
          return stringifyEntityRef(entityRef);
        }
        ctx.addIssue({
          code: 'custom',
          message: 'Must refer to a user entity',
        });
      } catch (error) {
        ctx.addIssue({ code: 'custom', message: String(error) });
      }
      return z.NEVER;
    }),
});

interface RouterOptions {
  logger: LoggerService;
  database: AuthDatabase;
  config: RootConfigService;
  discovery: DiscoveryService;
  auth: AuthService;
  tokenFactoryAlgorithm?: string;
  providerFactories?: ProviderFactories;
  catalog: CatalogService;
  ownershipResolver?: AuthOwnershipResolver;
  httpAuth: HttpAuthService;
  auditor?: AuditorService;
  userInfo: UserInfoDatabase;
  offlineAccess?: OfflineAccessService;
  userTokenClaimsProviders?: UserTokenClaimsProvider[];
  lifecycle?: LifecycleService;
}

export async function createRouter(
  options: RouterOptions,
): Promise<express.Router> {
  const {
    logger,
    config,
    discovery,
    database,
    tokenFactoryAlgorithm,
    providerFactories = {},
    httpAuth,
    auditor,
    userInfo,
    offlineAccess,
    userTokenClaimsProviders,
  } = options;

  const router = Router();

  const appUrl = config.getString('app.baseUrl');
  const authUrl = await discovery.getExternalBaseUrl('auth');
  const backstageTokenExpiration = readBackstageTokenExpiration(config);

  const keyStore = await KeyStores.fromConfig(config, {
    logger,
    database,
  });

  const omitClaimsFromToken =
    config.getOptionalBoolean('auth.omitIdentityTokenOwnershipClaim') ?? true
      ? ['ent']
      : [];

  const includeIssuerInProof =
    config.getOptionalBoolean('auth.experimentalUserIdentityProofIssuer') ??
    false;

  let tokenIssuer: TokenIssuer;
  if (keyStore instanceof StaticKeyStore) {
    tokenIssuer = new StaticTokenIssuer(
      {
        logger: logger.child({ component: 'token-factory' }),
        discovery,
        sessionExpirationSeconds: backstageTokenExpiration,
        omitClaimsFromToken,
        includeIssuerInProof,
        claimsProviders: userTokenClaimsProviders,
      },
      keyStore as StaticKeyStore,
    );
  } else {
    tokenIssuer = new TokenFactory({
      discovery,
      keyStore,
      keyDurationSeconds: backstageTokenExpiration,
      logger: logger.child({ component: 'token-factory' }),
      algorithm:
        tokenFactoryAlgorithm ??
        config.getOptionalString('auth.identityTokenAlgorithm'),
      omitClaimsFromToken,
      includeIssuerInProof,
      claimsProviders: userTokenClaimsProviders,
    });
  }

  const secret = config.getOptionalString('auth.session.secret');
  if (secret) {
    const sessionStore = new KnexSessionStore({
      knex: await database.get(),
      logger,
    });
    options.lifecycle?.addShutdownHook(() => sessionStore.close());
    router.use(cookieParser(secret));
    const enforceCookieSSL = authUrl.startsWith('https');
    router.use(
      session({
        secret,
        saveUninitialized: false,
        resave: false,
        cookie: { secure: enforceCookieSSL ? 'auto' : false },
        store: sessionStore,
      }),
    );
    router.use(passport.initialize());
    router.use(passport.session());
  } else {
    router.use(cookieParser());
  }

  router.use(express.urlencoded({ extended: false }));
  router.use(express.json());

  bindProviderRouters(router, {
    providers: providerFactories,
    appUrl,
    baseUrl: authUrl,
    tokenIssuer,
    ...options,
    auth: options.auth,
    userInfo,
  });

  const oidc = await OidcDatabase.create({ database });

  const cleanupIntervalMs = 60 * 60 * 1000;
  const cleanupInterval = setInterval(async () => {
    try {
      const deleted = await oidc.cleanupExpiredAuthorizationSessions();
      if (deleted > 0) {
        logger.info(`Cleaned up ${deleted} expired authorization sessions`);
      }
    } catch (error) {
      logger.error('Failed to cleanup expired authorization sessions', error);
    }
  }, cleanupIntervalMs);
  cleanupInterval.unref();

  options.lifecycle?.addShutdownHook(() => {
    clearInterval(cleanupInterval);
  });

  const oidcRouter = OidcRouter.create({
    auth: options.auth,
    tokenIssuer,
    discovery,
    appUrl,
    userInfo,
    oidc,
    logger,
    httpAuth,
    config,
    offlineAccess: options.offlineAccess,
  });

  router.use(oidcRouter.getRouter());

  if (offlineAccess) {
    // Revokes all offline sessions (refresh tokens) of a user, for example
    // when an administrator needs to sign a user out of all their clients.
    // Only callable by other backend services, which are responsible for
    // their own authorization of the request.
    router.post('/v1/offline-sessions/revoke', async (req, res) => {
      await httpAuth.credentials(req, { allow: ['service'] });

      const parseResult = revokeOfflineSessionsRequestSchema.safeParse(
        req.body ?? {},
      );
      if (!parseResult.success) {
        throw new InputError(fromZodError(parseResult.error).message);
      }
      const { userEntityRef } = parseResult.data;

      const auditorEvent = await auditor?.createEvent({
        eventId: 'offline-sessions-revoke',
        severityLevel: 'high',
        request: req,
        meta: { userEntityRef },
      });

      try {
        const revokedCount =
          await offlineAccess.revokeRefreshTokensByUserEntityRef(userEntityRef);
        await auditorEvent?.success({ meta: { revokedCount } });
        res.json({ revokedCount });
      } catch (error) {
        await auditorEvent?.fail({ error });
        throw error;
      }
    });
  }

  // Gives a more helpful error message than a plain 404
  router.use('/:provider/', req => {
    const { provider } = req.params;
    throw new NotFoundError(`Unknown auth provider '${provider}'`);
  });

  return router;
}
