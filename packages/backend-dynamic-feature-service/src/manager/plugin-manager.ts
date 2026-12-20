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
import { Config } from '@backstage/config';
import { toError } from '@backstage/errors';
import {
  DynamicPluginProvider,
  BackendDynamicPlugin,
  isBackendDynamicPluginInstaller,
  DynamicPlugin,
  FrontendDynamicPlugin,
} from './types';
import { ScannedPluginPackage } from '../scanner';
import { PluginScanner } from '../scanner/plugin-scanner';
import { ModuleLoader } from '../loader';
import { CommonJSModuleLoader } from '../loader/CommonJSModuleLoader';
import path from 'node:path';
import * as url from 'node:url';
import {
  BackendFeature,
  LoggerService,
  coreServices,
  createBackendFeatureLoader,
  createServiceFactory,
  createServiceRef,
} from '@backstage/backend-plugin-api';
import { PackageRole, PackageRoles } from '@backstage/cli-node';
import { targetPaths } from '@backstage/cli-common';
import * as fs from 'node:fs';

function isPluginRole(role: PackageRole): boolean {
  return (
    role.endsWith('-plugin') ||
    role.endsWith('-plugin-module') ||
    role === ('frontend-dynamic-container' as PackageRole)
  );
}

function isWebPluginPackage(pkg: ScannedPluginPackage): boolean {
  const role = pkg.manifest.backstage.role;
  try {
    return (
      isPluginRole(role) && PackageRoles.getRoleInfo(role).platform === 'web'
    );
  } catch {
    // Packages with an unknown role cannot be web plugins.
    return false;
  }
}

function toFrontendPlugin(pkg: ScannedPluginPackage): FrontendDynamicPlugin {
  return {
    name: pkg.manifest.name,
    version: pkg.manifest.version,
    role: pkg.manifest.backstage.role,
    platform: 'web',
  };
}

function packageKey(pkg: ScannedPluginPackage): string {
  return `${pkg.manifest.name}@${pkg.manifest.version}`;
}

function backendPackageKeys(packages: ScannedPluginPackage[]): string[] {
  return packages
    .filter(p => !isWebPluginPackage(p))
    .map(packageKey)
    .sort();
}

/**
 * @public
 */
export interface DynamicPluginManagerOptions {
  config: Config;
  logger: LoggerService;
  preferAlpha?: boolean;
  moduleLoader?: ModuleLoader;
}

/**
 * @public
 */
export class DynamicPluginManager implements DynamicPluginProvider {
  static async create(
    options: DynamicPluginManagerOptions,
  ): Promise<DynamicPluginManager> {
    // The dynamic plugins root directory is configured relative to the
    // Backstage installation, while shared modules are resolved from the
    // node_modules at the root of the workspace.
    /* eslint-disable-next-line no-restricted-syntax */
    const installationRoot = targetPaths.installationRootDir;
    /* eslint-disable-next-line no-restricted-syntax */
    const workspaceRoot = targetPaths.workspaceRootDir;
    const scanner = PluginScanner.create({
      config: options.config,
      logger: options.logger,
      backstageRoot: installationRoot,
      workspaceRoot,
      preferAlpha: options.preferAlpha,
    });
    const scannedPlugins = (await scanner.scanRoot()).packages;
    await scanner.trackChanges();
    const moduleLoader =
      options.moduleLoader ||
      new CommonJSModuleLoader({ logger: options.logger });
    const manager = new DynamicPluginManager(
      options.logger,
      scannedPlugins,
      moduleLoader,
    );

    const scannedPluginManifestsPerRealPath = new Map(
      scannedPlugins.map(p => [
        fs.realpathSync(url.fileURLToPath(p.location)),
        p.manifest,
      ]),
    );

    await moduleLoader.bootstrap(
      workspaceRoot,
      [...scannedPluginManifestsPerRealPath.keys()],
      scannedPluginManifestsPerRealPath,
    );

    manager._plugins.push(...(await manager.loadPlugins()));

    // Refreshes run one at a time, so that a slow scan cannot overwrite the
    // result of a newer one.
    let pendingRefresh = Promise.resolve();
    scanner.subscribeToRootDirectoryChange(() => {
      pendingRefresh = pendingRefresh.then(async () => {
        try {
          manager._availablePackages = (await scanner.scanRoot()).packages;
          manager.refreshFrontendPlugins();
        } catch (e) {
          options.logger.error(
            'failed to refresh dynamic plugins after a rootDirectory change',
            e,
          );
        }
      });
      return pendingRefresh;
    });

    return manager;
  }

  private _plugins: DynamicPlugin[];
  private _availablePackages: ScannedPluginPackage[];

  private readonly logger: LoggerService;
  private packages: ScannedPluginPackage[];
  private readonly moduleLoader: ModuleLoader;

  private constructor(
    logger: LoggerService,
    packages: ScannedPluginPackage[],
    moduleLoader: ModuleLoader,
  ) {
    this.logger = logger;
    this.packages = packages;
    this.moduleLoader = moduleLoader;
    this._plugins = [];
    this._availablePackages = packages;
  }

  get availablePackages(): ScannedPluginPackage[] {
    return this._availablePackages;
  }

  /**
   * Swaps the frontend (web) plugins for the ones found by the last scan.
   * Backend plugins cannot be (un)loaded at runtime: changes are only logged.
   */
  private refreshFrontendPlugins(): void {
    const oldBackend = backendPackageKeys(this.packages);
    const newBackend = backendPackageKeys(this._availablePackages);
    if (oldBackend.join() !== newBackend.join()) {
      this.logger.warn(
        `dynamic backend plugin packages changed (loaded: [${oldBackend.join(
          ', ',
        )}], on disk: [${newBackend.join(
          ', ',
        )}]); restart the backend to apply`,
      );
    }

    const webPackages = this._availablePackages.filter(isWebPluginPackage);
    this.packages = [
      ...this.packages.filter(p => !isWebPluginPackage(p)),
      ...webPackages,
    ];
    this._plugins = [
      ...this._plugins.filter(p => p.platform !== 'web'),
      ...webPackages.map(toFrontendPlugin),
    ];
    this.logger.info(
      `dynamic frontend plugins refreshed: [${webPackages
        .map(packageKey)
        .join(', ')}]`,
    );
  }

  addBackendPlugin(plugin: BackendDynamicPlugin): void {
    this._plugins.push(plugin);
  }

  private async loadPlugins(): Promise<DynamicPlugin[]> {
    const loadedPlugins: DynamicPlugin[] = [];

    for (const scannedPlugin of this.packages) {
      const role = scannedPlugin.manifest.backstage.role;
      const platform = PackageRoles.getRoleInfo(role).platform;

      if (!isPluginRole(role)) {
        this.logger.info(
          `skipping dynamic plugin package '${scannedPlugin.manifest.name}' from '${scannedPlugin.location}': incompatible role '${role}'`,
        );
        continue;
      }

      switch (platform) {
        case 'node':
          loadedPlugins.push(await this.loadBackendPlugin(scannedPlugin));
          break;

        case 'web':
          // TODO(davidfestal): add required front-end plugin information here.
          loadedPlugins.push(toFrontendPlugin(scannedPlugin));
          break;

        default:
          this.logger.info(
            `skipping dynamic plugin package '${scannedPlugin.manifest.name}' from '${scannedPlugin.location}': unrelated platform '${platform}'`,
          );
      }
    }
    return loadedPlugins;
  }

  private async loadBackendPlugin(
    plugin: ScannedPluginPackage,
  ): Promise<BackendDynamicPlugin> {
    const dynamicPlugin: BackendDynamicPlugin = {
      name: plugin.manifest.name,
      version: plugin.manifest.version,
      platform: 'node',
      role: plugin.manifest.backstage.role,
    };

    let loadResult: BackendPluginEntryLoadResult;

    if (plugin.alphaManifest?.main) {
      loadResult = await tryLoadBackendPluginEntry(
        this.moduleLoader,
        new URL('alpha', `${plugin.location}/`),
        plugin.alphaManifest.main,
      );

      if (loadResult.kind === 'no-entrypoint') {
        loadResult = await tryLoadBackendPluginEntry(
          this.moduleLoader,
          plugin.location,
          plugin.manifest.main,
        );
      }
    } else {
      loadResult = await tryLoadBackendPluginEntry(
        this.moduleLoader,
        plugin.location,
        plugin.manifest.main,
      );
    }

    if (loadResult.kind === 'success') {
      dynamicPlugin.installer = loadResult.installer;
      this.logger.info(
        `loaded dynamic backend plugin '${plugin.manifest.name}' from '${loadResult.location}'`,
      );
      return dynamicPlugin;
    }

    if (loadResult.kind === 'error') {
      dynamicPlugin.failure = `${loadResult.error.name}: ${loadResult.error.message}`;
      this.logger.error(
        `an error occurred while loading dynamic backend plugin '${plugin.manifest.name}' from '${loadResult.location}'`,
        loadResult.error,
      );
      return dynamicPlugin;
    }

    dynamicPlugin.failure = `the module should either export a 'BackendFeature' or 'BackendFeatureFactory' as default export, or export a 'const dynamicPluginInstaller: BackendDynamicPluginInstaller' field as dynamic loading entrypoint.`;
    this.logger.error(
      `dynamic backend plugin '${plugin.manifest.name}' could not be loaded from '${loadResult.location}': ${dynamicPlugin.failure}`,
    );
    return dynamicPlugin;
  }

  backendPlugins(options?: {
    includeFailed?: boolean;
  }): BackendDynamicPlugin[] {
    return this.plugins(options).filter(
      (p): p is BackendDynamicPlugin => p.platform === 'node',
    );
  }

  frontendPlugins(options?: {
    includeFailed?: boolean;
  }): FrontendDynamicPlugin[] {
    return this.plugins(options).filter(
      (p): p is FrontendDynamicPlugin => p.platform === 'web',
    );
  }

  plugins(options?: { includeFailed?: boolean }): DynamicPlugin[] {
    return this._plugins.filter(p => options?.includeFailed || !p.failure);
  }

  getScannedPackage(plugin: DynamicPlugin): ScannedPluginPackage {
    const pkg = this.packages.find(
      p =>
        p.manifest.name === plugin.name &&
        p.manifest.version === plugin.version,
    );
    if (pkg === undefined) {
      throw new Error(
        `The scanned package of a dynamic plugin should always be available: ${plugin.name}/${plugin.version}`,
      );
    }
    return pkg;
  }
}

/**
 * @public
 */
export const dynamicPluginsServiceRef = createServiceRef<DynamicPluginProvider>(
  {
    id: 'core.dynamicplugins',
    scope: 'root',
  },
);

/**
 * @public
 */
export interface DynamicPluginsFactoryOptions {
  moduleLoader?(logger: LoggerService): ModuleLoader | Promise<ModuleLoader>;
}

/**
 * @public
 * @deprecated Use {@link dynamicPluginsFeatureLoader} instead, which gathers all services and features required for dynamic plugins.
 */
export const dynamicPluginsServiceFactoryWithOptions = (
  options?: DynamicPluginsFactoryOptions,
) =>
  createServiceFactory({
    service: dynamicPluginsServiceRef,
    deps: {
      config: coreServices.rootConfig,
      logger: coreServices.rootLogger,
    },
    async factory({ config, logger }) {
      return await DynamicPluginManager.create({
        config,
        logger,
        preferAlpha: true,
        moduleLoader: await options?.moduleLoader?.(logger),
      });
    },
  });

/**
 * @public
 * @deprecated Use {@link dynamicPluginsFeatureLoader} instead, which gathers all services and features required for dynamic plugins.
 */
export const dynamicPluginsServiceFactory = Object.assign(
  dynamicPluginsServiceFactoryWithOptions,
  dynamicPluginsServiceFactoryWithOptions(),
);

class DynamicPluginsEnabledFeatureDiscoveryService {
  private readonly dynamicPlugins: DynamicPluginProvider;

  constructor(dynamicPlugins: DynamicPluginProvider) {
    this.dynamicPlugins = dynamicPlugins;
  }

  async getBackendFeatures(): Promise<{ features: Array<BackendFeature> }> {
    return {
      features: this.dynamicPlugins
        .backendPlugins()
        .flatMap((plugin): BackendFeature[] => {
          if (plugin.installer?.kind === 'new') {
            const installed = plugin.installer.install();
            if (Array.isArray(installed)) {
              return installed;
            }
            return [installed];
          }
          return [];
        }),
    };
  }
}

/**
 * @public
 * @deprecated Use {@link dynamicPluginsFeatureLoader} instead, which gathers all services and features required for dynamic plugins.
 */
export const dynamicPluginsFeatureDiscoveryLoader = createBackendFeatureLoader({
  deps: {
    dynamicPlugins: dynamicPluginsServiceRef,
  },
  async loader({ dynamicPlugins }) {
    const service = new DynamicPluginsEnabledFeatureDiscoveryService(
      dynamicPlugins,
    );
    const { features } = await service.getBackendFeatures();
    return features;
  },
});

type BackendPluginEntryLoadResult =
  | {
      kind: 'success';
      location: URL;
      installer: NonNullable<BackendDynamicPlugin['installer']>;
    }
  | { kind: 'error'; location: URL; error: Error }
  | { kind: 'no-entrypoint'; location: URL };

async function tryLoadBackendPluginEntry(
  moduleLoader: ModuleLoader,
  location: URL,
  manifest: string,
): Promise<BackendPluginEntryLoadResult> {
  try {
    const packagePath = path.resolve(url.fileURLToPath(location), manifest);
    const pluginModule = await moduleLoader.load(packagePath);
    const installer = resolveInstallerFromModule(pluginModule);
    if (installer) {
      return { kind: 'success', location, installer };
    }
    return { kind: 'no-entrypoint', location };
  } catch (error) {
    return { kind: 'error', location, error: toError(error) };
  }
}

function resolveInstallerFromModule(
  pluginModule: Record<string, unknown>,
): BackendDynamicPlugin['installer'] | undefined {
  if (isBackendFeature(pluginModule.default)) {
    return {
      kind: 'new',
      install: () => pluginModule.default as BackendFeature,
    };
  }
  if (isBackendFeatureFactory(pluginModule.default)) {
    return {
      kind: 'new',
      install: pluginModule.default as () => BackendFeature,
    };
  }
  if (isBackendDynamicPluginInstaller(pluginModule.dynamicPluginInstaller)) {
    return pluginModule.dynamicPluginInstaller;
  }
  return undefined;
}

function isBackendFeature(value: unknown): value is BackendFeature {
  return (
    !!value &&
    (typeof value === 'object' || typeof value === 'function') &&
    (value as BackendFeature).$$type === '@backstage/BackendFeature'
  );
}

function isBackendFeatureFactory(
  value: unknown,
): value is () => BackendFeature {
  return (
    !!value &&
    typeof value === 'function' &&
    (value as any).$$type === '@backstage/BackendFeatureFactory'
  );
}
