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

const { dirname, join, sep } = require('node:path');
const { readFileSync } = require('node:fs');
const { Legacy } = require('@eslint/eslintrc');
const { convertIgnorePatternToMinimatch } = require('@eslint/config-helpers');
const eslintrcFactory = require('./factory');

// The files that are linted, which are the same file extensions that
// `backstage-cli package lint` selects for the .eslintrc format
const SOURCE_EXTENSIONS = '{js,jsx,ts,tsx,mjs,cjs}';
const SOURCE_FILES = `**/*.${SOURCE_EXTENSIONS}`;

// What eslint-plugin-react uses for the latest version of React, which it
// assumes when it can't detect the version
const LATEST_REACT_VERSION = '999.999.999';

const REACT_CONFIG_PATH = require.resolve('./eslint-config-react');

// The rules that ./eslint-factory-base.js extends, in the same order. Plugins
// are loaded here rather than by name, so that they always come from the
// dependencies of this package.
function createBaseConfigs() {
  const jestPlugin = require('eslint-plugin-jest');
  const backstagePlugin = require('@backstage/eslint-plugin');

  return [
    { rules: require('./eslint-config-base').rules },
    {
      plugins: {
        '@typescript-eslint': require('@typescript-eslint/eslint-plugin'),
      },
      rules: require('./eslint-config-typescript').rules,
    },
    { rules: require('eslint-config-prettier').rules },
    {
      plugins: { jest: jestPlugin },
      rules: jestPlugin.configs.recommended.rules,
    },
    {
      plugins: { '@backstage': backstagePlugin },
      rules: backstagePlugin.configs.recommended.rules,
    },
    {
      plugins: {
        import: require('eslint-plugin-import'),
        'unused-imports': require('eslint-plugin-unused-imports'),
      },
    },
  ];
}

// The rules that ./eslint-config-react.js extends, followed by its own
function createReactConfigs() {
  const jsxA11yPlugin = require('eslint-plugin-jsx-a11y');

  return [
    {
      plugins: { 'jsx-a11y': jsxA11yPlugin },
      rules: jsxA11yPlugin.configs.recommended.rules,
    },
    {
      plugins: {
        react: require('eslint-plugin-react'),
        'react-hooks': require('eslint-plugin-react-hooks'),
      },
      rules: require('./eslint-config-react').rules,
    },
  ];
}

// Loads the rules of `eslint:recommended` and `eslint:all` for the ESLint that
// is running, since a config can't contain rules that ESLint doesn't have. The
// CLI runs the ESLint version of this package, while running ESLint directly
// uses the one that is installed for the package. ESLint 9 and earlier depend on
// `@eslint/js`, while ESLint 10 and later expect it to be installed alongside.
function loadEslintJs(dir) {
  const candidates = [dir, __dirname].flatMap(from => {
    try {
      const eslintDir = dirname(
        require.resolve('eslint/package.json', { paths: [from] }),
      );
      return [{ eslintDir, paths: [eslintDir, from] }];
    } catch {
      return [];
    }
  });
  // ESLint is loaded before its config, while plugins can load another version
  // of it later. The cache is in the order that the modules were loaded.
  let running;
  for (const file of Object.keys(require.cache)) {
    running = candidates.find(c => file.startsWith(c.eslintDir + sep));
    if (running) {
      break;
    }
  }
  const { eslintDir, paths } = running ?? candidates[0];
  const readVersion = path => JSON.parse(readFileSync(path, 'utf8')).version;
  const eslintVersion = readVersion(join(eslintDir, 'package.json'));
  // Another version can be found instead, since the CLI brings its own
  let foundVersion;
  try {
    foundVersion = readVersion(
      require.resolve('@eslint/js/package.json', { paths }),
    );
  } catch {
    // Reported below
  }
  const [eslintMajor] = eslintVersion.split('.');
  if (foundVersion?.split('.')[0] !== eslintMajor) {
    throw new Error(
      `The 'eslint:recommended' and 'eslint:all' configs need version ${eslintMajor} of the '@eslint/js' package, to match ESLint ${eslintVersion} in '${eslintDir}', but found ${
        foundVersion ?? 'none'
      }`,
    );
  }
  return require(require.resolve('@eslint/js', { paths }));
}

// eslint-plugin-react can't detect the React version in ESLint 10, so we
// read the version that is installed for the package instead.
function getReactVersion(dir, reactSettings) {
  try {
    const pkgPath = require.resolve('react/package.json', { paths: [dir] });
    return JSON.parse(readFileSync(pkgPath, 'utf8')).version;
  } catch {
    return reactSettings.defaultVersion ?? LATEST_REACT_VERSION;
  }
}

// Limits a pattern from the overrides of the .eslintrc factory to source
// files. Flat config lints every file that a pattern matches, so for example
// '**/__mocks__/**' would otherwise add images and JSON files.
function toSourcePatterns(pattern) {
  if (pattern.endsWith('/**')) {
    return [`${pattern}/*.${SOURCE_EXTENSIONS}`];
  }
  if (pattern.endsWith('.*')) {
    return [
      `${pattern.slice(0, -1)}${SOURCE_EXTENSIONS}`,
      `${pattern}.${SOURCE_EXTENSIONS}`,
    ];
  }
  return [pattern];
}

// Translates an override of the .eslintrc factory. A negated pattern matches
// everything else in the .eslintrc format, which is a separate config object
// with `ignores` in flat config.
function translateBaseOverride({ files, rules }) {
  const included = files.filter(pattern => !pattern.startsWith('!'));
  const excluded = files.filter(pattern => pattern.startsWith('!'));
  return [
    { files: included.flatMap(toSourcePatterns), rules },
    ...excluded.map(pattern => ({
      files: [SOURCE_FILES],
      ignores: [pattern.slice(1)],
      rules,
    })),
  ];
}

// Loads options in the .eslintrc format with the config loader of ESLint. It
// returns an array with an element for each shareable config, for the options
// themselves, and for each override, in the order that they're applied.
function loadOptions(dir, options, basePlugins) {
  // Flat config doesn't allow two different plugins with the same name, so the
  // plugins of the base configuration always come from this package. Others are
  // resolved from the package directory. When they aren't found there they're
  // resolved from the shareable config that uses them, just like
  // ./eslint-resolve-plugins.js does for the .eslintrc format.
  const basePluginPackages = new Set(
    Object.keys(basePlugins).map(name =>
      Legacy.naming.normalizePackageName(name, 'eslint-plugin'),
    ),
  );
  let declaringConfigPath;
  const resolver = {
    resolve(name, relativeTo) {
      if (basePluginPackages.has(name)) {
        return require.resolve(name);
      }
      try {
        return Legacy.ModuleResolver.resolve(name, relativeTo);
      } catch (error) {
        if (declaringConfigPath) {
          try {
            return Legacy.ModuleResolver.resolve(name, declaringConfigPath);
          } catch {
            // The plugin is reported as missing from the package directory
          }
        }
        throw error;
      }
    },
  };
  class ConfigLoader extends Legacy.ConfigArrayFactory {
    _loadPlugin(name, ctx) {
      declaringConfigPath = ctx.filePath;
      try {
        return super._loadPlugin(name, ctx);
      } finally {
        declaringConfigPath = undefined;
      }
    }
  }

  return new ConfigLoader({
    cwd: dir,
    resolvePluginsRelativeTo: dir,
    resolver,
    getEslintRecommendedConfig: () => ({
      rules: loadEslintJs(dir).configs.recommended.rules,
    }),
    getEslintAllConfig: () => ({ rules: loadEslintJs(dir).configs.all.rules }),
  }).create(options, { name: 'ESLint config options', basePath: dir });
}

// Limits a config element to source files that match its override
function getElementFiles({ criteria }) {
  return criteria
    ? [[SOURCE_FILES, filePath => criteria.test(filePath)]]
    : [SOURCE_FILES];
}

// Unwraps a plugin or parser, which has an error if it couldn't be loaded
function unwrapDependency(dependency, key) {
  if (dependency.error) {
    throw dependency.error;
  }
  return dependency[key];
}

// Translates environments into globals, and into the global return setting of
// the parser. These depend on the merged config of a file in the .eslintrc
// format, where any `globals` take precedence over environments, and where
// only scripts can have global return. The merged config is used here as well
// when overrides change the environments, so that the result is the same.
//
// Environments can also set the ECMAScript version, but that has no effect
// since the configuration always sets it explicitly.
function translateEnvs(configArray, baseEnv, findEnv) {
  const elements = [...configArray];
  const envs = new Map();
  for (const env of [baseEnv, ...elements.map(e => e.env ?? {})]) {
    for (const name of Object.keys(env)) {
      const definition = findEnv(name);
      if (!definition) {
        throw new Error(
          `Environment key "${name}" is unknown in the ESLint config options`,
        );
      }
      envs.set(name, definition);
    }
  }

  const commonEnv = Object.assign(
    { ...baseEnv },
    ...elements.filter(e => !e.criteria).map(e => e.env),
  );
  const isInOverrides = name =>
    elements.some(e => e.criteria && e.env && name in e.env);
  const getMergedConfig = filePath => {
    const { env, parserOptions } = configArray.extractConfig(filePath);
    return { env: { ...baseEnv, ...env }, parserOptions };
  };

  // Global return changes the scope analysis, for example redeclared variables
  // are not reported. Flat config only turns it off in modules for the default
  // parser, so it's set explicitly here.
  const hasGlobalReturn = filePath => {
    const { env, parserOptions } = getMergedConfig(filePath);
    return (
      parserOptions.sourceType !== 'module' &&
      (parserOptions.ecmaFeatures?.globalReturn ??
        [...envs].some(
          ([name, { parserOptions: envOptions }]) =>
            env[name] && envOptions?.ecmaFeatures?.globalReturn,
        ))
    );
  };

  return [
    ...[...envs]
      .filter(([name]) => commonEnv[name] || isInOverrides(name))
      .map(([name, { globals = {} }]) => ({
        files: isInOverrides(name)
          ? [[SOURCE_FILES, filePath => getMergedConfig(filePath).env[name]]]
          : [SOURCE_FILES],
        languageOptions: { globals },
      })),
    {
      files: [SOURCE_FILES],
      languageOptions: {
        parserOptions: { ecmaFeatures: { globalReturn: false } },
      },
    },
    {
      files: [[SOURCE_FILES, hasGlobalReturn]],
      languageOptions: {
        parserOptions: { ecmaFeatures: { globalReturn: true } },
      },
    },
  ];
}

function translateParserOptions(parserOptions) {
  // The parser prefers these from the parser options, so they're only set as
  // language options, where later config objects can change them
  const { ecmaVersion, sourceType, ...otherOptions } = parserOptions;
  // This is translated together with the environments
  const { globalReturn: _globalReturn, ...ecmaFeatures } =
    otherOptions.ecmaFeatures ?? {};
  return {
    ...(ecmaVersion && { ecmaVersion }),
    ...(sourceType && { sourceType }),
    parserOptions: { ...otherOptions, ecmaFeatures },
  };
}

// Translates everything except for environments and ignore patterns
function translateElement(element, { dir, processors, ignoreParser }) {
  const { globals, parser, parserOptions, plugins, processor } = element;
  const { noInlineConfig, reportUnusedDisableDirectives, settings } = element;
  return {
    files: getElementFiles(element),
    linterOptions: {
      ...(noInlineConfig !== undefined && { noInlineConfig }),
      ...(reportUnusedDisableDirectives !== undefined && {
        reportUnusedDisableDirectives,
      }),
    },
    languageOptions: {
      ...(globals && { globals }),
      ...(parser &&
        !ignoreParser && { parser: unwrapDependency(parser, 'definition') }),
      ...(parserOptions && translateParserOptions(parserOptions)),
    },
    ...(plugins && {
      plugins: Object.fromEntries(
        Object.entries(plugins).map(([name, plugin]) => [
          name,
          unwrapDependency(plugin, 'original'),
        ]),
      ),
    }),
    ...(processor && { processor: processors.get(processor) ?? processor }),
    settings: {
      ...settings,
      ...(settings?.react?.version === 'detect' && {
        react: {
          ...settings.react,
          version: getReactVersion(dir, settings.react),
        },
      }),
    },
    rules: element.rules ?? {},
  };
}

// In the .eslintrc format the rules of a plugin are available to all files, even
// if the plugin is only declared in an override. Plugins that have different
// copies are left out, since they can only be used by the files they're for.
function getSharedPlugins(configs) {
  const plugins = configs.flatMap(c => Object.entries(c.plugins ?? {}));
  return Object.fromEntries(
    plugins.filter(([name, plugin]) =>
      plugins.every(([n, other]) => n !== name || other === plugin),
    ),
  );
}

/**
 * Creates a configuration with the .eslintrc factory and translates it into a
 * flat config array.
 */
function createFlatConfig(dir, extraConfig, createEslintrcConfig) {
  const baseDir = dir ?? process.cwd();
  const {
    extends: extraExtends,
    plugins: extraPlugins,
    overrides: extraOverrides,
    ...otherExtraConfig
  } = extraConfig ?? {};

  const {
    extends: baseExtends,
    plugins: _plugins,
    overrides: baseOverrides,
    ignorePatterns: baseIgnorePatterns,
    ...options
  } = createEslintrcConfig(otherExtraConfig);

  // Matches the '.eslintrc.*' pattern in the .eslintrc factory
  const ignorePatterns = ['eslint.config.*', ...baseIgnorePatterns];

  const sharedConfigs = [
    ...createBaseConfigs(),
    ...(baseExtends.includes(REACT_CONFIG_PATH) ? createReactConfigs() : []),
  ];
  const basePlugins = Object.assign({}, ...sharedConfigs.map(c => c.plugins));

  const configArray = loadOptions(
    baseDir,
    {
      ...options,
      extends: extraExtends ?? [],
      plugins: extraPlugins ?? [],
      overrides: extraOverrides ?? [],
      ignorePatterns,
    },
    basePlugins,
  );
  const envConfigs = translateEnvs(
    configArray,
    { ...require('./eslint-config-base').env, 'jest/globals': true },
    name =>
      Legacy.environments.get(name) ??
      configArray.pluginEnvironments.get(name) ??
      (name === 'jest/globals' && basePlugins.jest.environments.globals),
  );

  // The options themselves are the last element that isn't an override. The
  // overrides of the base configuration go between those and the overrides in
  // the options, which take precedence just like in the .eslintrc format.
  const elements = [...configArray];
  const optionsIndex = elements.findLastIndex(e => !e.criteria);
  const optionConfigs = elements.map((element, index) =>
    translateElement(element, {
      dir: baseDir,
      processors: configArray.pluginProcessors,
      // The options always set the parser, so the ones of shareable configs
      // have no effect and don't have to be installed
      ignoreParser: index < optionsIndex,
    }),
  );

  // Shareable configs can also have ignore patterns, which the ones in the
  // options can negate, so in that case they have to be evaluated together
  const hasSharedIgnores =
    elements.filter(element => element.ignorePattern).length > 1;

  return [
    {
      ignores: hasSharedIgnores
        ? [
            filePath =>
              Boolean(configArray.extractConfig(filePath).ignores?.(filePath)),
          ]
        : [
            // The .eslintrc format ignores dotfiles by default, while flat
            // config doesn't
            '**/.*',
            ...ignorePatterns.map(convertIgnorePatternToMinimatch),
          ],
    },
    {
      files: [SOURCE_FILES],
      linterOptions: {
        // Unused disable directives are not reported with the .eslintrc
        // format, while ESLint 9 and later report them by default
        reportUnusedDisableDirectives: false,
      },
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    },
    ...envConfigs,
    ...sharedConfigs.map(config => ({ files: [SOURCE_FILES], ...config })),
    { files: [SOURCE_FILES], plugins: getSharedPlugins(optionConfigs) },
    ...optionConfigs.slice(0, optionsIndex + 1),
    ...baseOverrides.flatMap(translateBaseOverride),
    ...optionConfigs.slice(optionsIndex + 1),
  ];
}

/**
 * Creates an ESLint flat config that extends the base Backstage configuration.
 * The `extraConfig` parameter accepts the same keys as the `createConfig`
 * function of `@backstage/cli-module-eslint/config/factory`, in the .eslintrc
 * format. Plugins and shareable configs in the `plugins`, `extends` and
 * `overrides` keys are resolved from the package directory.
 *
 * The returned array can be exported directly from `eslint.config.js`, or
 * extended with additional flat config objects.
 */
function createConfig(dir, extraConfig) {
  return createFlatConfig(dir, extraConfig, options =>
    eslintrcFactory.createConfig(dir, options),
  );
}

/**
 * Creates an ESLint flat config for the given package role.
 * The `extraConfig` parameter accepts the same keys as for the `createConfig` function.
 */
function createConfigForRole(dir, role, extraConfig) {
  return createFlatConfig(dir, extraConfig, options =>
    eslintrcFactory.createConfigForRole(dir, role, options),
  );
}

/**
 * Creates an ESLint flat config for the package in the given directory.
 * The `extraConfig` parameter accepts the same keys as for the `createConfig` function.
 */
function createPackageConfig(dir, extraConfig) {
  return createFlatConfig(dir, extraConfig, options =>
    eslintrcFactory.createPackageConfig(dir, options),
  );
}

module.exports = createPackageConfig; // Alias
module.exports.createConfig = createConfig;
module.exports.createConfigForRole = createConfigForRole;
module.exports.createPackageConfig = createPackageConfig;
