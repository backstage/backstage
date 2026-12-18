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

import { RouteRef, SubRouteRef, ExternalRouteRef } from '../routing';
import { AnyApiFactory } from '../apis';

/**
 * Plugin extension type.
 *
 * @remarks
 *
 * See {@link https://backstage.io/docs/plugins/composability#extensions}.
 *
 * @public
 * @deprecated Use `Extension` from `@backstage/frontend-plugin-api` instead.
 */
export type Extension<T> = {
  expose(plugin: BackstagePlugin): T;
};

/**
 * Catch-all route type.
 *
 * @public
 * @deprecated The old frontend system is deprecated. See {@link https://backstage.io/docs/frontend-system/building-plugins/migrating | the migration guide}.
 */
export type AnyRoutes = { [name: string]: RouteRef | SubRouteRef };

/**
 * Catch-all type for {@link ExternalRouteRef}s.
 *
 * @public
 * @deprecated The old frontend system is deprecated. See {@link https://backstage.io/docs/frontend-system/building-plugins/migrating | the migration guide}.
 */
export type AnyExternalRoutes = { [name: string]: ExternalRouteRef };

/**
 * Plugin type.
 *
 * @public
 * @deprecated Use `FrontendPlugin` from `@backstage/frontend-plugin-api` instead.
 */
export type BackstagePlugin<
  Routes extends AnyRoutes = {},
  ExternalRoutes extends AnyExternalRoutes = {},
  _Ignored extends {} = {},
> = {
  getId(): string;
  getApis(): Iterable<AnyApiFactory>;
  /**
   * Returns all registered feature flags for this plugin.
   */
  getFeatureFlags(): Iterable<PluginFeatureFlagConfig>;
  provide<T>(extension: Extension<T>): T;
  routes: Routes;
  externalRoutes: ExternalRoutes;
};

/**
 * Plugin feature flag configuration.
 *
 * @public
 * @deprecated The old frontend system is deprecated. See {@link https://backstage.io/docs/frontend-system/building-plugins/migrating | the migration guide}.
 */
export type PluginFeatureFlagConfig = {
  /** Feature flag name */
  name: string;
  /** Feature flag description */
  description?: string;
};

/**
 * Plugin descriptor type.
 *
 * @public
 * @deprecated Use `CreateFrontendPluginOptions` from `@backstage/frontend-plugin-api` instead.
 */
export type PluginConfig<
  Routes extends AnyRoutes,
  ExternalRoutes extends AnyExternalRoutes,
> = {
  id: string;
  apis?: Iterable<AnyApiFactory>;
  routes?: Routes;
  externalRoutes?: ExternalRoutes;
  featureFlags?: PluginFeatureFlagConfig[];
};

/**
 * Interface for registering feature flags hooks.
 *
 * @public
 * @deprecated The old frontend system is deprecated. See {@link https://backstage.io/docs/frontend-system/building-plugins/migrating | the migration guide}.
 */
export type FeatureFlagsHooks = {
  register(name: string): void;
};
