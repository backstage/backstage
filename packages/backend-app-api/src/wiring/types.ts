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
  BackendFeature,
  ExtensionPoint,
  ServiceRef,
  ServiceFactory,
} from '@backstage/backend-plugin-api';
import { OpaqueExtensionPointFactoryMiddleware } from '@internal/backend';

/**
 * A middleware entry that reimplements a specific extension point's output.
 * The framework matches by extension point ID and passes through all
 * non-matching extension points automatically.
 *
 * @public
 */
export interface ExtensionPointFactoryMiddleware {
  $$type: '@backstage/ExtensionPointFactoryMiddleware';
}

/**
 * Creates a typed middleware entry that reimplements a specific extension point.
 * Use this helper to preserve type inference for the middleware callback.
 *
 * @public
 */
export function createExtensionPointFactoryMiddleware<T>(options: {
  extensionPoint: ExtensionPoint<T>;
  middleware: (original: T) => Promise<T>;
}): ExtensionPointFactoryMiddleware {
  return OpaqueExtensionPointFactoryMiddleware.createInstance('v1', {
    extensionPointId: options.extensionPoint.id,
    middleware: options.middleware as (original: unknown) => Promise<unknown>,
  });
}

/**
 * Options for starting a backend.
 *
 * @public
 */
export interface BackendStartOptions {
  /**
   * Whether to stop the backend and set the process exit status to 1 when
   * startup fails. The startup error is still rejected from `start()`. Defaults
   * to false.
   */
  exitOnFailure?: boolean;
}

/**
 * @public
 */
export interface Backend {
  add(feature: BackendFeature | Promise<{ default: BackendFeature }>): void;
  start(
    options?: BackendStartOptions,
  ): Promise<{ result: BackendStartupResult }>;
  stop(): Promise<void>;
}

/**
 * @public
 */
export interface CreateSpecializedBackendOptions {
  defaultServiceFactories: ServiceFactory[];
  extensionPointFactoryMiddleware?: ExtensionPointFactoryMiddleware[];

  /**
   * The globally unique identifier of this specific Backstage backend
   * instance.
   *
   * If omitted, a UUID is generated. Any provided value must not be used by
   * any other backend instance, including after this instance has stopped.
   */
  instanceId?: string;
}

/**
 * @public
 */
export type ServiceOrExtensionPoint<T = unknown> =
  | ExtensionPoint<T>
  | ServiceRef<T>;

/**
 * Result of a module startup attempt.
 * @public
 */
export interface ModuleStartupResult {
  /**
   * The time the module startup was completed.
   */
  resultAt: Date;

  /**
   * The time that the module's init function was invoked, i.e. after its
   * dependencies had been resolved. This is not defined if the module failed
   * before reaching initialization.
   */
  beginAt?: Date;

  /**
   * The ID of the module.
   */
  moduleId: string;

  /**
   * If the startup failed, this contains information about the failure.
   */
  failure?: {
    /**
     * The error that occurred during startup, if any.
     */
    error: Error;
    /**
     * Whether the failure was allowed.
     */
    allowed: boolean;
  };
}

/**
 * Result of a plugin startup attempt.
 * @public
 */
export interface PluginStartupResult {
  /**
   * The time the plugin startup was completed.
   */
  resultAt: Date;

  /**
   * The time that the plugin's init function was invoked, i.e. after its
   * dependencies had been resolved. This is not defined if the plugin failed
   * before reaching initialization, or if no init function was registered.
   */
  beginAt?: Date;

  /**
   * If the startup failed, this contains information about the failure.
   */
  failure?: {
    /**
     * The error that occurred during startup, if any.
     */
    error: Error;
    /**
     * Whether the failure was allowed.
     */
    allowed: boolean;
  };
  /**
   * The ID of the plugin.
   */
  pluginId: string;
  /**
   * Results for all modules belonging to this plugin.
   */
  modules: ModuleStartupResult[];
}

/**
 * Result of a backend startup attempt.
 * @public
 */
export interface BackendStartupResult {
  /**
   * The time the backend startup started.
   */
  beginAt: Date;
  /**
   * The time the backend startup was completed.
   */
  resultAt: Date;
  /**
   * Results for all plugins that were attempted to start.
   */
  plugins: PluginStartupResult[];
  /**
   * The outcome of the backend startup.
   */
  outcome: 'success' | 'failure';
}
