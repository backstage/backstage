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
import { ModuleLoader } from './types';
import { LoggerService } from '@backstage/backend-plugin-api';
import { isChildPath } from '@backstage/cli-common';
import fs from 'node:fs';
import path from 'node:path';
import { ScannedPluginManifest } from '../scanner';

/**
 * @public
 */
export type CommonJSModuleLoaderOptions = {
  logger: LoggerService;
  dynamicPluginPackageNameSuffixes?: String[];
  customResolveDynamicPackage?: (
    logger: LoggerService,
    searchedPackageName: string,
    scannedPluginManifests: Map<string, ScannedPluginManifest>,
  ) => string | undefined;
};

/**
 * @public
 */
export class CommonJSModuleLoader implements ModuleLoader {
  private module: any;
  public readonly options: CommonJSModuleLoaderOptions;

  constructor(options: CommonJSModuleLoaderOptions) {
    this.options = options;
    this.module = require('node:module');
  }

  async bootstrap(
    backstageRoot: string,
    dynamicPluginsPaths: string[],
    scannedPluginManifests: Map<string, ScannedPluginManifest>,
  ): Promise<void> {
    const backstageRootNodeModulesPath = path.join(
      backstageRoot,
      'node_modules',
    );
    const dynamicNodeModulesPaths = [
      ...dynamicPluginsPaths.map(p => path.resolve(p, 'node_modules')),
    ];
    const oldNodeModulePaths = this.module._nodeModulePaths;
    // After the node_modules lookup chain, Node.js searches its global
    // folders, which start with the NODE_PATH entries. Dynamic plugins outside
    // of the Backstage root reach the root node_modules through NODE_PATH.
    const globalPaths: string[] = (this.module.globalPaths ?? []).map(
      (p: string) => path.resolve(p),
    );
    // Some package managers, for example pnpm with the isolated linker, do not
    // link every package into the root node_modules. The modules that a
    // dynamic plugin shares with the host are then only visible from the
    // backend package, or from this package.
    const hostNodeModulesPaths = getHostNodeModulesPaths(
      backstageRoot,
      oldNodeModulePaths,
    );
    // The paths that were searched before the host was added, for each list
    // of search paths returned below
    const previousSearchPaths = new WeakMap<string[], string[]>();
    this.module._nodeModulePaths = (from: string): string[] => {
      const result: string[] = oldNodeModulePaths(from);
      if (!dynamicPluginsPaths.some(p => from.startsWith(p))) {
        return result;
      }
      const filtered = result.filter(nodeModulePath => {
        return (
          nodeModulePath === backstageRootNodeModulesPath ||
          dynamicNodeModulesPaths.some(p => nodeModulePath.startsWith(p))
        );
      });
      // The host comes after everything that was searched before, so that a
      // module that was found before is still found in the same place. Node.js
      // appends its global folders again after these paths, so a module that
      // is missing everywhere is looked for in them twice.
      const searchPaths = Array.from(
        new Set([
          ...filtered,
          ...globalPaths,
          backstageRootNodeModulesPath,
          ...hostNodeModulesPaths,
        ]),
      );
      previousSearchPaths.set(searchPaths, filtered);
      this.options.logger.debug(
        `Overriding node_modules search path for dynamic plugin ${from} to: ${searchPaths}`,
      );
      return searchPaths;
    };

    // The whole piece of code below is a way to accommodate the limitations of
    // the current `resolvePackagePath` implementation, which cannot be provided
    // some custom locations where it should find the assets of some given packages.
    //
    // Since the packages for dynamic plugins are not located in the main backstage
    // monorepo structure, and since dynamic plugins could also be repackaged
    // (typically renamed with a `-dynamic` suffix), for now we have to customize
    // module file name resolution here to support these use-cases.
    //
    // This might not be necessary anymore according to future enhancements to the
    // `resolvePackagePath` feature.
    const oldResolveFileName = this.module._resolveFilename;
    const hostDirs = [...getHostDirs(backstageRoot), module.path];
    const resolveWithHostFallback = (
      request: string,
      mod: NodeModule,
      isMain: boolean,
      options: any,
    ): string => {
      if (
        !process.versions.pnp ||
        !dynamicPluginsPaths.some(p => mod?.filename?.startsWith(p))
      ) {
        return oldResolveFileName(request, mod, isMain, options);
      }
      // Yarn Plug'n'Play doesn't know the dependencies of dynamic plugins, so
      // they use the regular Node.js resolution. The host has no node_modules
      // to search, so its modules are resolved as if the host required them.
      try {
        return oldResolveFileName(request, mod, isMain, {
          ...options,
          plugnplay: false,
        });
      } catch (error) {
        // Relative paths and private `#` imports belong to the plugin, and an
        // error with another code means that it has the package itself. A
        // bundled `@backstage/backend-plugin-api` without the host in its
        // search paths looks for dynamic plugins first, see below. Absolute
        // paths can point into the archives of Plug'n'Play.
        if (
          (error as NodeJS.ErrnoException).code !== 'MODULE_NOT_FOUND' ||
          /^(?:#|\.{1,2}(?:[/\\]|$))/.test(request) ||
          (!options?.paths && !previousSearchPaths.has(mod.paths))
        ) {
          throw error;
        }
        try {
          return oldResolveFileName(request, mod, isMain, {
            ...options,
            paths:
              options?.paths?.flatMap((from: string) =>
                dynamicPluginsPaths.some(p => from.startsWith(p))
                  ? hostDirs
                  : from,
              ) ?? hostDirs,
          });
        } catch (hostError) {
          throw (hostError as NodeJS.ErrnoException).code === 'MODULE_NOT_FOUND'
            ? error
            : hostError;
        }
      }
    };
    this.module._resolveFilename = (
      request: string,
      mod: NodeModule,
      _: boolean,
      options: any,
    ): any => {
      // Is this a `resolvePackagePath` call from `@backstage/backend-plugin-api`?
      // This covers both the host application's copy and a bundled copy living
      // inside a dynamic plugin's own node_modules.
      // The regex matches mod.path against the various ways the package can be resolved on disk
      // (with optional subdirectory such as /src or /dist after the package name):
      //   - .../node_modules/@backstage/backend-plugin-api[/...]  (npm-installed)
      //   - .../<plugin>/node_modules/@backstage/backend-plugin-api[/...]  (bundled)
      //   - .../packages/backend-plugin-api[/...]  (symlinked workspace in monorepo)
      const resolvingPackageJsonViaResolvePackagePath =
        request?.endsWith('/package.json') &&
        /[/\\](?:@backstage|packages)[/\\]backend-plugin-api(?:[/\\]|$)/.test(
          mod?.path ?? '',
        );

      // A bundled copy of `@backstage/backend-plugin-api` in a dynamic plugin
      // searches the host last, after the dynamic plugin packages below, so
      // that it finds the same package as before the host was added. This
      // covers calls without explicit paths, which is how
      // `resolvePackagePath` resolves.
      const previousPaths =
        resolvingPackageJsonViaResolvePackagePath && !options?.paths
          ? mod?.paths && previousSearchPaths.get(mod.paths)
          : undefined;

      let errorToThrow: any;
      try {
        if (previousPaths) {
          const searchPaths = mod.paths;
          mod.paths = previousPaths;
          try {
            return resolveWithHostFallback(request, mod, _, options);
          } finally {
            mod.paths = searchPaths;
          }
        }
        return resolveWithHostFallback(request, mod, _, options);
      } catch (e) {
        errorToThrow = e;
        this.options.logger.debug(
          `Could not resolve '${request}' inside the Core backstage backend application`,
          e instanceof Error ? e : undefined,
        );
      }

      if (!resolvingPackageJsonViaResolvePackagePath) {
        throw errorToThrow;
      }

      this.options.logger.info(
        `Resolving '${request}' in the dynamic backend plugins`,
      );
      const searchedPackageName = request.replace(/\/package.json$/, '');

      // First search for a dynamic plugin package matching the expected package name,
      // taking in account accepted dynamic plugin package name suffixes
      // (suffix accepted by default is '-dynamic').
      const searchedPackageNamesWithSuffixes = (
        this.options.dynamicPluginPackageNameSuffixes ?? ['-dynamic']
      ).map(s => `${searchedPackageName}${s}`);
      for (const [realPath, pkg] of scannedPluginManifests.entries()) {
        if (
          [searchedPackageName, ...searchedPackageNamesWithSuffixes].includes(
            pkg.name,
          )
        ) {
          const resolvedPath = path.resolve(realPath, 'package.json');
          this.options.logger.info(`Resolved '${request}' at ${resolvedPath}`);
          return resolvedPath;
        }
      }

      // If a custom resolution is provided, use it.
      // This allows accommodating alternate ways to package dynamic plugins:
      // static plugin package wrapped inside a distinct dynamic plugin package for example.
      if (this.options.customResolveDynamicPackage) {
        const resolvedPath = this.options.customResolveDynamicPackage(
          this.options.logger,
          searchedPackageName,
          scannedPluginManifests,
        );
        if (resolvedPath) {
          return resolvedPath;
        }
      }

      // Last, the host
      if (previousPaths) {
        try {
          const resolvedPath = resolveWithHostFallback(
            request,
            mod,
            _,
            options,
          );
          this.options.logger.info(
            `Resolved '${request}' at ${resolvedPath} in the host backend`,
          );
          return resolvedPath;
        } catch {
          // The error from the first attempt is the one to report
        }
      }
      throw errorToThrow;
    };
  }

  async load(packagePath: string): Promise<any> {
    // Yarn Plug'n'Play needs to know which module the plugin is required from
    return await this.module.prototype.require.call(module, packagePath);
  }
}

/**
 * Returns the node_modules directories that the host backend resolves modules
 * from, limited to those within the Backstage root. These are the lookup
 * chains of the backend package, found through the entry point of the process
 * and the working directory, and of this package, which reaches the packages
 * that a package manager keeps out of the root node_modules. An entry point in
 * an installed package, such as a process manager that starts the backend, is
 * not the backend package, so its lookup chain is not used. The hidden
 * directories that pnpm hoists packages into come last.
 */
function getHostNodeModulesPaths(
  backstageRoot: string,
  nodeModulePaths: (from: string) => string[],
): string[] {
  const paths = new Set([
    ...getHostDirs(backstageRoot).flatMap(dir => nodeModulePaths(dir)),
    // The lookup chain of this module
    ...(module.paths ?? []),
  ]);
  const isWithinRoot = (p: string) => {
    // Real paths cannot be resolved for directories that cannot be read
    try {
      return isChildPath(backstageRoot, p);
    } catch {
      return false;
    }
  };
  const hostPaths = Array.from(paths).filter(isWithinRoot);
  // pnpm links the packages that it hoists into a hidden
  // node_modules/.pnpm/node_modules directory, which Node.js only searches
  // from packages in the virtual store. Under the global virtual store of
  // pnpm, that store is outside of the Backstage root, so the packages that
  // the backend only gets indirectly are found nowhere else within the root.
  // These directories come last, so that a module that the lookup chains
  // find is found in the same place.
  const hiddenHoistPaths = [
    path.join(backstageRoot, 'node_modules'),
    ...hostPaths,
  ]
    .map(p => path.join(p, '.pnpm', 'node_modules'))
    .filter(p => fs.existsSync(p) && isWithinRoot(p));
  return Array.from(new Set([...hostPaths, ...hiddenHoistPaths]));
}

// The directories of the backend package, found through the entry point of the
// process and the working directory
function getHostDirs(backstageRoot: string): string[] {
  const dirs = new Array<string>();
  // The main module is not set when the entry point is an ES module, so the
  // script path is also used
  for (const startPath of [
    require.main?.filename,
    process.argv[1],
    process.cwd(),
  ]) {
    const dir = startPath && getDirectory(path.resolve(startPath));
    if (dir && !isInInstalledPackage(backstageRoot, dir)) {
      dirs.push(dir);
    }
  }
  return dirs;
}

// The given directory, or the directory of the given file. Paths that do not
// exist or cannot be read are skipped, since the host is only a fallback.
function getDirectory(p: string): string | undefined {
  try {
    const stats = fs.statSync(p, { throwIfNoEntry: false });
    if (!stats) {
      return undefined;
    }
    return stats.isDirectory() ? p : path.dirname(p);
  } catch {
    return undefined;
  }
}

// Whether the directory is inside a node_modules directory of the Backstage
// root, or cannot be read. Workspace packages, such as the backend package,
// are never inside node_modules.
function isInInstalledPackage(backstageRoot: string, dir: string): boolean {
  try {
    const relativeDir = path.relative(
      fs.realpathSync(backstageRoot),
      fs.realpathSync(dir),
    );
    return relativeDir.split(path.sep).includes('node_modules');
  } catch {
    return true;
  }
}
