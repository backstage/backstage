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
  coreServices,
  ServiceRef,
  ServiceFactory,
  LifecycleService,
  RootLifecycleService,
  createServiceFactory,
  ExtensionPointFactoryContext,
} from '@backstage/backend-plugin-api';
import type { ConnectionRegistration } from '@backstage/backend-plugin-api/alpha';
import {
  BackendStartOptions,
  ExtensionPointFactoryMiddleware,
  ServiceOrExtensionPoint,
} from './types';
import {
  OpaqueExtensionPointFactoryMiddleware,
  unwrapFeature,
} from '@internal/backend';
// Direct internal import to avoid duplication
// eslint-disable-next-line @backstage/no-relative-monorepo-imports
import type {
  InternalBackendFeatureLoader,
  InternalBackendRegistrations,
} from '../../../backend-plugin-api/src/wiring/types';
import { ConflictError, ForwardedError, toError } from '@backstage/errors';
import { DependencyGraph } from '../lib/DependencyGraph';
import { ServiceRegistry } from './ServiceRegistry';
import { createInitializationResultCollector } from './createInitializationResultCollector';
import { deepFreeze } from './helpers';
import type { RootInstanceMetadataServicePluginInfo } from '@backstage/backend-plugin-api';
import { BackendStartupResult } from './types';
import { BackendStartupError } from './BackendStartupError';
import { createAllowBootFailurePredicate } from './createAllowBootFailurePredicate';
import type { ConnectionsService } from '@backstage/connections';
import { connectionsServiceRef } from '@backstage/backend-plugin-api/alpha';
import { randomUUID } from 'node:crypto';
import { withDeclaredConnections } from './withDeclaredConnections';
import {
  assertObject,
  describeBackendFeature,
  throwInvalidBackendFeature,
  validateBackendFeature,
  validateBackendRegistration,
  validateBackendRegistrations,
  validateServiceRef,
  type ValidatedBackendFeature,
} from './validateBackendFeature';

export interface BackendRegisterInit {
  consumes: Set<ServiceOrExtensionPoint>;
  provides: Set<ServiceOrExtensionPoint>;
  init: {
    deps: { [name: string]: ServiceOrExtensionPoint };
    func: (deps: { [name: string]: unknown }) => Promise<void>;
  };
}

type InstalledFeatureLoader = {
  feature: InternalBackendFeatureLoader;
  source: string;
};

/**
 * A registry of backend instances, used to manage process shutdown hooks across all instances.
 */
const instanceRegistry = new (class InstanceRegistry {
  #registered = false;
  #isExiting = false;
  #instances = new Set<BackendInitializer>();

  register(instance: BackendInitializer) {
    if (!this.#registered) {
      this.#registered = true;

      process.addListener('SIGTERM', this.#exitHandler);
      process.addListener('SIGINT', this.#exitHandler);
      process.addListener('beforeExit', this.#exitHandler);
    }

    this.#instances.add(instance);
  }

  unregister(instance: BackendInitializer) {
    this.#instances.delete(instance);
  }

  #exitHandler = async () => {
    if (this.#isExiting) {
      return;
    }
    this.#isExiting = true;

    try {
      const results = await Promise.allSettled(
        Array.from(this.#instances).map(b => b.stop()),
      );
      const errors = results.flatMap(r =>
        r.status === 'rejected' ? [r.reason] : [],
      );

      if (errors.length > 0) {
        for (const error of errors) {
          console.error(error);
        }
        process.exit(1);
      } else {
        process.exit(0);
      }
    } catch (error) {
      console.error(error);
      process.exit(1);
    }
  };
})();

function callerKey(pluginId: string, moduleId?: string): string {
  return moduleId ? `${pluginId}\0${moduleId}` : pluginId;
}

function collectCallerConnectionRegistrations(
  registrations: ReturnType<InternalBackendRegistrations['getRegistrations']>,
): Map<string, ConnectionRegistration[]> {
  const byCaller = new Map<string, ConnectionRegistration[]>();

  for (const registration of registrations) {
    const declared =
      'connections' in registration && Array.isArray(registration.connections)
        ? registration.connections
        : [];
    if (declared.length === 0) continue;

    const key =
      'moduleId' in registration
        ? callerKey(registration.pluginId, registration.moduleId)
        : callerKey(registration.pluginId);

    const target =
      byCaller.get(key) ??
      (() => {
        const list: ConnectionRegistration[] = [];
        byCaller.set(key, list);
        return list;
      })();

    for (const decl of declared) {
      if (!target.some(c => c.type === decl.type)) {
        target.push({ ...decl });
      }
    }
  }

  return byCaller;
}

function createRootInstanceMetadataServiceFactory(
  registrations: ReturnType<InternalBackendRegistrations['getRegistrations']>,
  instanceId: string,
) {
  const installedPlugins: Map<string, RootInstanceMetadataServicePluginInfo> =
    new Map();
  const plugins = registrations.filter(
    registration =>
      registration.type === 'plugin' || registration.type === 'plugin-v1.1',
  );
  const modules = registrations.filter(
    registration =>
      registration.type === 'module' || registration.type === 'module-v1.1',
  );
  for (const plugin of plugins) {
    const { pluginId } = plugin;
    if (!installedPlugins.get(pluginId)) {
      installedPlugins.set(pluginId, {
        pluginId,
        modules: [],
      });
    }
  }
  for (const module of modules) {
    const { pluginId, moduleId } = module;
    const installedPlugin = installedPlugins.get(pluginId);
    if (installedPlugin) {
      (installedPlugin.modules as Array<{ moduleId: string }>).push({
        moduleId,
      });
    }
  }

  return createServiceFactory({
    service: coreServices.rootInstanceMetadata,
    deps: {},
    factory: async () => {
      const readonlyInstalledPlugins = deepFreeze([
        ...installedPlugins.values(),
      ]);
      const instanceMetadata = {
        getId: () => instanceId,
        getInstalledPlugins: () => Promise.resolve(readonlyInstalledPlugins),
      };

      return instanceMetadata;
    },
  });
}

export class BackendInitializer {
  #startPromise?: Promise<{ result: BackendStartupResult }>;
  #stopPromise?: Promise<void>;
  #registrations = new Array<{
    feature: InternalBackendRegistrations;
    source: string;
  }>();
  #allRegistrations = new Array<
    ReturnType<InternalBackendRegistrations['getRegistrations']>[number]
  >();
  #extensionPoints = new Map<
    string,
    {
      pluginId: string;
      factory: (context: ExtensionPointFactoryContext) => unknown;
    }
  >();
  #serviceRegistry: ServiceRegistry;
  #registeredFeatures = new Array<{
    feature: Promise<BackendFeature>;
    source: string;
  }>();
  #registeredFeatureLoaders = new Array<InstalledFeatureLoader>();
  #extensionPointFactoryMiddleware: ExtensionPointFactoryMiddleware[];
  #callerConnectionRegistrations = new Map<string, ConnectionRegistration[]>();

  #getConnectionRegistrations(
    pluginId: string,
    moduleId?: string,
  ): ConnectionRegistration[] {
    if (moduleId) {
      return (
        this.#callerConnectionRegistrations.get(
          callerKey(pluginId, moduleId),
        ) ?? []
      );
    }
    // Aggregate registrations from the plugin
    const result: ConnectionRegistration[] = [];
    for (const [key, registrations] of this.#callerConnectionRegistrations) {
      if (key === pluginId) {
        result.push(...registrations);
      }
    }
    return result;
  }

  #unhandledRejectionHandler?: (reason: Error) => void;
  #uncaughtExceptionHandler?: (error: Error) => void;
  readonly #instanceId: string;

  constructor(
    defaultApiFactories: ServiceFactory[],
    extensionPointFactoryMiddleware?: ExtensionPointFactoryMiddleware[],
    instanceId?: string,
  ) {
    this.#serviceRegistry = ServiceRegistry.create([...defaultApiFactories]);
    this.#extensionPointFactoryMiddleware =
      extensionPointFactoryMiddleware ?? [];
    this.#instanceId = instanceId || randomUUID();
  }

  async #getInitDeps(
    deps: { [name: string]: ServiceOrExtensionPoint },
    resultCollector: ReturnType<typeof createInitializationResultCollector>,
    pluginId: string,
    moduleId?: string,
  ) {
    const result = new Map<string, unknown>();
    const missingRefs = new Set<ServiceOrExtensionPoint>();

    for (const [name, ref] of Object.entries(deps)) {
      const ep = this.#extensionPoints.get(ref.id);
      if (ep) {
        if (ep.pluginId !== pluginId) {
          throw new Error(
            `Illegal dependency: Module '${moduleId}' for plugin '${pluginId}' attempted to depend on extension point '${ref.id}' for plugin '${ep.pluginId}'. Extension points can only be used within their plugin's scope.`,
          );
        }
        if (!moduleId) {
          throw new Error(
            `Rejected dependency on extension point ${ref.id} from outside of a module`,
          );
        }
        let epImpl = ep.factory({
          reportModuleStartupFailure: ({ error }) => {
            resultCollector.amendPluginModuleResult(pluginId, moduleId, error);
          },
        });
        for (const mw of this.#extensionPointFactoryMiddleware) {
          const internal = OpaqueExtensionPointFactoryMiddleware.toInternal(mw);
          if (internal.extensionPointId === ref.id) {
            epImpl = await internal.middleware(epImpl);
          }
        }
        result.set(name, epImpl);
      } else {
        const impl = await this.#serviceRegistry.get(
          ref as ServiceRef<unknown>,
          pluginId,
        );
        if (impl) {
          if (ref.id === connectionsServiceRef.id) {
            const registrations = this.#getConnectionRegistrations(
              pluginId,
              moduleId,
            );
            result.set(
              name,
              withDeclaredConnections(
                impl as ConnectionsService,
                registrations,
              ),
            );
          } else {
            result.set(name, impl);
          }
        } else {
          missingRefs.add(ref);
        }
      }
    }

    if (missingRefs.size > 0) {
      const missing = Array.from(missingRefs).join(', ');
      const target = moduleId
        ? `module '${moduleId}' for plugin '${pluginId}'`
        : `plugin '${pluginId}'`;
      throw new Error(
        `Service or extension point dependencies of ${target} are missing for the following ref(s): ${missing}`,
      );
    }

    return Object.fromEntries(result);
  }

  add(feature: BackendFeature | Promise<BackendFeature>) {
    if (this.#startPromise) {
      throw new Error('feature can not be added after the backend has started');
    }
    this.#registeredFeatures.push({
      feature: Promise.resolve(feature),
      source: `features[${this.#registeredFeatures.length}]`,
    });
  }

  #addFeature(feature: ValidatedBackendFeature, source: string) {
    if (feature.type === 'service') {
      this.#serviceRegistry.add(feature.feature, source);
    } else if (feature.type === 'loader') {
      this.#registeredFeatureLoaders.push({
        feature: feature.feature,
        source,
      });
    } else {
      this.#registrations.push({
        feature: feature.feature,
        source,
      });
    }
  }

  async start(
    options: BackendStartOptions = {},
  ): Promise<{ result: BackendStartupResult }> {
    if (this.#startPromise) {
      throw new Error('Backend has already started');
    }
    if (this.#stopPromise) {
      throw new Error('Backend has already stopped');
    }

    instanceRegistry.register(this);

    this.#startPromise = this.#doStart();
    try {
      return await this.#startPromise;
    } catch (error) {
      if (options.exitOnFailure) {
        process.exitCode = 1;
        try {
          await this.stop();
        } catch (stopError) {
          console.error(
            'Backend shutdown after startup failure failed',
            stopError,
          );
        }
      }
      throw error;
    }
  }

  async #doStart(): Promise<{ result: BackendStartupResult }> {
    this.#serviceRegistry.checkForCircularDeps();

    for (const { feature, source: fallbackSource } of this
      .#registeredFeatures) {
      const resolvedFeature = await feature;
      const source = describeBackendFeature(resolvedFeature) ?? fallbackSource;
      this.#addFeature(validateBackendFeature(resolvedFeature, source), source);
    }

    await this.#applyBackendFeatureLoaders(this.#registeredFeatureLoaders);

    this.#allRegistrations = this.#registrations.flatMap(
      ({ feature, source }) => validateBackendRegistrations(feature, source),
    );

    this.#serviceRegistry.add(
      createRootInstanceMetadataServiceFactory(
        this.#allRegistrations,
        this.#instanceId,
      ),
    );

    // This makes sure that any uncaught errors or unhandled rejections are
    // caught and logged, rather than terminating the process. We register these
    // as early as possible while still using the root logger service, the
    // tradeoff that if there are any unhandled errors as part of the that
    // instationation, it will cause the process to crash. If there are multiple
    // backend instances, each instance will log the error, because we can't
    // determine which instance the error came from.
    if (process.env.NODE_ENV !== 'test') {
      const rootLogger = await this.#serviceRegistry.get(
        coreServices.rootLogger,
        'root',
      );
      this.#unhandledRejectionHandler = (reason: Error) => {
        rootLogger
          ?.child({ type: 'unhandledRejection' })
          ?.error('Unhandled rejection', reason);
      };
      this.#uncaughtExceptionHandler = (error: Error) => {
        rootLogger
          ?.child({ type: 'uncaughtException' })
          ?.error('Uncaught exception', error);
      };
      process.on('unhandledRejection', this.#unhandledRejectionHandler);
      process.on('uncaughtException', this.#uncaughtExceptionHandler);
    }

    // Initialize all root scoped services
    await this.#serviceRegistry.initializeEagerServicesWithScope('root');

    const rootConfig = await this.#serviceRegistry.get(
      coreServices.rootConfig,
      'root',
    );
    const rootLogger = await this.#serviceRegistry.get(
      coreServices.rootLogger,
      'root',
    );

    const allRegistrations = this.#allRegistrations;

    this.#callerConnectionRegistrations =
      collectCallerConnectionRegistrations(allRegistrations);

    const allPluginIds = [
      ...new Set(
        allRegistrations.flatMap(r =>
          'pluginId' in r && typeof r.pluginId === 'string' ? [r.pluginId] : [],
        ),
      ),
    ];

    const resultCollector = createInitializationResultCollector({
      pluginIds: allPluginIds,
      logger: rootLogger,
      allowBootFailurePredicate: createAllowBootFailurePredicate(rootConfig),
    });

    const { pluginInits, moduleInits } = this.#enumerateRegistrations(
      allRegistrations,
      resultCollector,
    );

    // All plugins are initialized in parallel
    await Promise.all(
      [...pluginInits.keys()].map(async pluginId => {
        try {
          // Initialize all eager services
          await this.#serviceRegistry.initializeEagerServicesWithScope(
            'plugin',
            pluginId,
          );

          // Modules are initialized before plugins, so that they can provide extension to the plugin
          const modules = moduleInits.get(pluginId);
          if (modules) {
            const tree = DependencyGraph.fromIterable(
              Array.from(modules).map(([moduleId, moduleInit]) => ({
                value: { moduleId, moduleInit },
                // Relationships are reversed at this point since we're only interested in the extension points.
                // If a modules provides extension point A we want it to be initialized AFTER all modules
                // that depend on extension point A, so that they can provide their extensions.
                consumes: Array.from(moduleInit.provides).map(p => p.id),
                provides: Array.from(moduleInit.consumes).map(c => c.id),
              })),
            );
            const circular = tree.detectCircularDependency();
            if (circular) {
              throw new ConflictError(
                `Circular dependency detected for modules of plugin '${pluginId}', ${circular
                  .map(({ moduleId }) => `'${moduleId}'`)
                  .join(' -> ')}`,
              );
            }
            await tree.parallelTopologicalTraversal(
              async ({ moduleId, moduleInit }) => {
                try {
                  const moduleDeps = await this.#getInitDeps(
                    moduleInit.init.deps,
                    resultCollector,
                    pluginId,
                    moduleId,
                  );
                  resultCollector.onPluginModuleInitBegin(pluginId, moduleId);
                  await moduleInit.init.func(moduleDeps);
                  resultCollector.onPluginModuleResult(pluginId, moduleId);
                } catch (error: unknown) {
                  const err = toError(error);
                  resultCollector.onPluginModuleResult(pluginId, moduleId, err);
                }
              },
            );
          }

          // Once all modules have been initialized, we can initialize the plugin itself
          const pluginInit = pluginInits.get(pluginId);
          // We allow modules to be installed without the accompanying plugin, so the plugin may not exist
          if (pluginInit) {
            const pluginDeps = await this.#getInitDeps(
              pluginInit.init.deps,
              resultCollector,
              pluginId,
            );
            resultCollector.onPluginInitBegin(pluginId);
            await pluginInit.init.func(pluginDeps);
          }

          resultCollector.onPluginResult(pluginId);

          // Once the plugin and all modules have been initialized, we can signal that the plugin has stared up successfully
          const lifecycleService = await this.#getPluginLifecycleImpl(pluginId);
          await lifecycleService.startup();
        } catch (error: unknown) {
          const err = toError(error);
          resultCollector.onPluginResult(pluginId, err);
        }
      }),
    ).catch(error => {
      throw new ForwardedError(
        'Unexpected uncaught backend startup error',
        error,
      );
    });

    const result = resultCollector.finalize();
    if (result.outcome === 'failure') {
      throw new BackendStartupError(result);
    }

    // Once all plugins and modules have been initialized, we can signal that the backend has started up successfully
    const lifecycleService = await this.#getRootLifecycleImpl();
    await lifecycleService.startup();

    return { result };
  }

  #enumerateRegistrations(
    allRegistrations: ReturnType<
      InternalBackendRegistrations['getRegistrations']
    >,
    resultCollector: ReturnType<typeof createInitializationResultCollector>,
  ): {
    pluginInits: Map<string, BackendRegisterInit>;
    moduleInits: Map<string, Map<string, BackendRegisterInit>>;
  } {
    const pluginInits = new Map<string, BackendRegisterInit>();
    const moduleInits = new Map<string, Map<string, BackendRegisterInit>>();

    for (const r of allRegistrations) {
      const pluginId =
        'pluginId' in r && typeof r.pluginId === 'string'
          ? r.pluginId
          : undefined;
      const moduleId =
        'moduleId' in r && typeof r.moduleId === 'string'
          ? r.moduleId
          : undefined;
      const addedExtensionPointIds: string[] = [];
      try {
        validateBackendRegistration(r);

        const provides = new Set<ExtensionPoint<unknown>>();

        if (r.type === 'plugin' || r.type === 'module') {
          // Handle v1 format: Array<readonly [ExtensionPoint<unknown>, unknown]>
          for (const [extRef, extImpl] of r.extensionPoints) {
            if (this.#extensionPoints.has(extRef.id)) {
              throw new Error(
                `ExtensionPoint with ID '${extRef.id}' is already registered`,
              );
            }
            this.#extensionPoints.set(extRef.id, {
              pluginId: r.pluginId,
              factory: () => extImpl,
            });
            addedExtensionPointIds.push(extRef.id);
            provides.add(extRef);
          }
        } else if (r.type === 'plugin-v1.1' || r.type === 'module-v1.1') {
          // Handle v1.1 format: Array<ExtensionPointRegistration>
          for (const extReg of r.extensionPoints) {
            if (this.#extensionPoints.has(extReg.extensionPoint.id)) {
              throw new Error(
                `ExtensionPoint with ID '${extReg.extensionPoint.id}' is already registered`,
              );
            }
            this.#extensionPoints.set(extReg.extensionPoint.id, {
              pluginId: r.pluginId,
              factory: extReg.factory,
            });
            addedExtensionPointIds.push(extReg.extensionPoint.id);
            provides.add(extReg.extensionPoint);
          }
        }

        if (r.type === 'plugin' || r.type === 'plugin-v1.1') {
          if (pluginInits.has(r.pluginId)) {
            throw new Error(`Plugin '${r.pluginId}' is already registered`);
          }
          pluginInits.set(r.pluginId, {
            provides,
            consumes: new Set(Object.values(r.init.deps)),
            init: r.init,
          });
        } else if (r.type === 'module' || r.type === 'module-v1.1') {
          let modules = moduleInits.get(r.pluginId);
          if (!modules) {
            modules = new Map();
            moduleInits.set(r.pluginId, modules);
          }
          if (modules.has(r.moduleId)) {
            throw new Error(
              `Module '${r.moduleId}' for plugin '${r.pluginId}' is already registered`,
            );
          }
          modules.set(r.moduleId, {
            provides,
            consumes: new Set(Object.values(r.init.deps)),
            init: r.init,
          });
        } else {
          throw new Error(`Invalid registration type '${(r as any).type}'`);
        }
      } catch (error: unknown) {
        const err = toError(error);
        // Clean up partially registered extension points
        for (const id of addedExtensionPointIds) {
          this.#extensionPoints.delete(id);
        }
        if (pluginId !== undefined && moduleId !== undefined) {
          resultCollector.onPluginModuleResult(pluginId, moduleId, err);
        } else if (pluginId !== undefined) {
          pluginInits.delete(pluginId);
          moduleInits.delete(pluginId);
          resultCollector.onPluginResult(pluginId, err);
        } else {
          throw err;
        }
      }
    }

    return { pluginInits, moduleInits };
  }

  // It's fine to call .stop() multiple times, which for example can happen with manual stop + process exit
  async stop(): Promise<void> {
    if (!this.#stopPromise) {
      this.#stopPromise = this.#doStop().finally(() => {
        instanceRegistry.unregister(this);
      });
    }
    await this.#stopPromise;
  }

  async #doStop(): Promise<void> {
    if (!this.#startPromise) {
      return;
    }

    try {
      try {
        await this.#startPromise;
      } catch (error) {
        // The startup failed, but we may still want to do cleanup so we continue silently
      }

      const rootLifecycleService = await this.#getRootLifecycleImpl();

      // Root services like the health one need to immediately be notified of the shutdown
      await rootLifecycleService.beforeShutdown();

      // Get all plugins.
      const allPlugins = new Set<string>();
      for (const registration of this.#allRegistrations) {
        if (
          registration.type === 'plugin' ||
          registration.type === 'plugin-v1.1'
        ) {
          allPlugins.add(registration.pluginId);
        }
      }

      // Iterate through all plugins and run their shutdown hooks.
      await Promise.allSettled(
        [...allPlugins].map(async pluginId => {
          const lifecycleService = await this.#getPluginLifecycleImpl(pluginId);
          await lifecycleService.shutdown();
        }),
      );

      // Once all plugin shutdown hooks are done, run root shutdown hooks.
      await rootLifecycleService.shutdown();
    } finally {
      this.#removeProcessErrorHandlers();
    }
  }

  #removeProcessErrorHandlers(): void {
    if (this.#unhandledRejectionHandler) {
      process.off('unhandledRejection', this.#unhandledRejectionHandler);
      this.#unhandledRejectionHandler = undefined;
    }
    if (this.#uncaughtExceptionHandler) {
      process.off('uncaughtException', this.#uncaughtExceptionHandler);
      this.#uncaughtExceptionHandler = undefined;
    }
  }

  // Bit of a hacky way to grab the lifecycle services, potentially find a nicer way to do this
  async #getRootLifecycleImpl(): Promise<
    RootLifecycleService & {
      startup(): Promise<void>;
      beforeShutdown(): Promise<void>;
      shutdown(): Promise<void>;
    }
  > {
    const lifecycleService = await this.#serviceRegistry.get(
      coreServices.rootLifecycle,
      'root',
    );

    const service = lifecycleService as any;
    if (
      service &&
      typeof service.startup === 'function' &&
      typeof service.shutdown === 'function'
    ) {
      return service;
    }

    throw new Error('Unexpected root lifecycle service implementation');
  }

  async #getPluginLifecycleImpl(
    pluginId: string,
  ): Promise<
    LifecycleService & { startup(): Promise<void>; shutdown(): Promise<void> }
  > {
    const lifecycleService = await this.#serviceRegistry.get(
      coreServices.lifecycle,
      pluginId,
    );

    const service = lifecycleService as any;
    if (
      service &&
      typeof service.startup === 'function' &&
      typeof service.shutdown === 'function'
    ) {
      return service;
    }

    throw new Error('Unexpected plugin lifecycle service implementation');
  }

  async #applyBackendFeatureLoaders(loaders: InstalledFeatureLoader[]) {
    const servicesAddedByLoaders = new Map<string, InstalledFeatureLoader>();

    for (const installedLoader of loaders) {
      const { feature: loader, source: loaderSource } = installedLoader;
      if (loader.deps !== undefined) {
        assertObject(
          loader.deps,
          `${loaderSource}.deps`,
          'a dependency object',
        );
      }

      const deps = new Map<string, unknown>();
      const missingRefs = new Set<ServiceOrExtensionPoint>();

      for (const [name, ref] of Object.entries(loader.deps ?? {})) {
        validateServiceRef(ref, `${loaderSource}.deps.${name}`);
        if (ref.scope !== 'root') {
          throw new Error(
            `Feature loaders can only depend on root scoped services, but '${name}' is scoped to '${ref.scope}'. Offending loader is ${loader.description}`,
          );
        }
        const impl = await this.#serviceRegistry.get(
          ref as ServiceRef<unknown>,
          'root',
        );
        if (impl) {
          deps.set(name, impl);
        } else {
          missingRefs.add(ref);
        }
      }

      if (missingRefs.size > 0) {
        const missing = Array.from(missingRefs).join(', ');
        throw new Error(
          `No service available for the following ref(s): ${missing}, depended on by feature loader ${loader.description}`,
        );
      }

      let result: unknown;
      try {
        result = await loader.loader(Object.fromEntries(deps));
      } catch (error) {
        throw new ForwardedError(
          `Feature loader ${loader.description} failed`,
          error,
        );
      }
      if (!Array.isArray(result)) {
        throwInvalidBackendFeature(
          `${loaderSource} -> loader output`,
          'an array of backend features',
          result,
        );
      }

      const loadedFeatures = result.map((feature, index) => {
        const fallbackSource = `${loaderSource} -> loader output[${index}]`;
        const unwrappedFeature = unwrapFeature(
          feature as BackendFeature | { default: BackendFeature },
        );
        const description = describeBackendFeature(unwrappedFeature);
        const source = description
          ? `${description} (returned by ${loaderSource}, output[${index}])`
          : fallbackSource;
        return {
          feature: validateBackendFeature(unwrappedFeature, source),
          source,
        };
      });

      let didAddServiceFactory = false;
      const newLoaders = new Array<InstalledFeatureLoader>();

      for (const loadedFeature of loadedFeatures) {
        const { feature, source } = loadedFeature;
        if (feature.type === 'loader') {
          newLoaders.push({ feature: feature.feature, source });
        } else if (feature.type === 'service') {
          validateServiceRef(feature.feature.service, `${source}.service`);

          // This block makes sure that feature loaders do not provide duplicate
          // implementations for the same service, but at the same time allows
          // service factories provided by feature loaders to be overridden by
          // ones that are explicitly installed with backend.add(serviceFactory).
          //
          // If a factory has already been explicitly installed, the service
          // factory provided by the loader will simply be ignored.
          if (!feature.feature.service.multiton) {
            const conflictingLoader = servicesAddedByLoaders.get(
              feature.feature.service.id,
            );
            if (conflictingLoader) {
              throw new Error(
                `Duplicate service implementations provided for ${feature.feature.service.id} by both feature loader ${loader.description} and feature loader ${conflictingLoader.feature.description}`,
              );
            }

            // Check that this service wasn't already explicitly added by backend.add(serviceFactory)
            if (!this.#serviceRegistry.hasBeenAdded(feature.feature.service)) {
              didAddServiceFactory = true;
              servicesAddedByLoaders.set(
                feature.feature.service.id,
                installedLoader,
              );
              this.#addFeature(feature, source);
            }
          } else {
            this.#addFeature(feature, source);
          }
        } else {
          this.#addFeature(feature, source);
        }
      }

      // Every time we add a new service factory we need to make sure that we don't have circular dependencies
      if (didAddServiceFactory) {
        this.#serviceRegistry.checkForCircularDeps();
      }

      // Apply loaders recursively, depth-first
      if (newLoaders.length > 0) {
        await this.#applyBackendFeatureLoaders(newLoaders);
      }
    }
  }
}
