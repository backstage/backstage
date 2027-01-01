/*
 * Copyright 2026 The Backstage Authors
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

// Makes ESLint resolve a plugin from the config file that declares it when it
// can't find the plugin in its default location, the directory of the config
// file of the package being linted. Plugins that ESLint finds on its own load
// from the same place as before, so a package can still declare a plugin that
// the factory also uses. @rushstack/eslint-patch/modern-module-resolution does
// it the other way around, which makes ESLint fail with a conflict whenever
// the two locations have different copies of a plugin.
//
// It patches the config loader of the ESLint instance that loads the given
// config module. ESLint loads config files with import-fresh, which loads them
// again every time with the loader as their parent module, so each ESLint
// instance in a process is patched, even though Node caches this module.
module.exports = function resolvePluginsFromDeclaringConfig(configModule) {
  const loader = findConfigLoader(configModule);
  if (!loader) {
    return;
  }
  const { ConfigArrayFactory, ModuleResolver } = loader;
  if (ConfigArrayFactory.__backstageResolvePlugins) {
    return;
  }
  ConfigArrayFactory.__backstageResolvePlugins = true;

  const loadPlugin = ConfigArrayFactory.prototype._loadPlugin;
  ConfigArrayFactory.prototype._loadPlugin = function loadPluginWithFallback(
    name,
    ctx,
    ...rest
  ) {
    const resolve = ModuleResolver.resolve;
    ModuleResolver.resolve = function resolveWithFallback(
      moduleName,
      relativeToPath,
    ) {
      try {
        return resolve.call(this, moduleName, relativeToPath);
      } catch (error) {
        if (ctx.filePath && error?.code === 'MODULE_NOT_FOUND') {
          try {
            return resolve.call(this, moduleName, ctx.filePath);
          } catch {
            // ESLint reports the plugin as missing from its default location
          }
        }
        throw error;
      }
    };
    try {
      return loadPlugin.call(this, name, ctx, ...rest);
    } finally {
      ModuleResolver.resolve = resolve;
    }
  };
};

// Finds the legacy API of the @eslint/eslintrc bundle that loads the config,
// in ESLint 8, and ESLint 9 with eslintrc configs. Returns nothing when the
// config isn't loaded by ESLint's eslintrc loader, which then loads no plugins.
function findConfigLoader(configModule) {
  for (let parent = configModule.parent; parent; parent = parent.parent) {
    const legacy = parent.exports?.Legacy;
    if (legacy?.ConfigArrayFactory && legacy?.ModuleResolver) {
      return legacy;
    }
  }
  return undefined;
}
