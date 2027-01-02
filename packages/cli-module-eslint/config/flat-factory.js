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

const { readFileSync } = require('node:fs');
const { convertIgnorePatternToMinimatch } = require('@eslint/config-helpers');
const globals = require('globals');
const eslintrcFactory = require('./factory');

// The options that both factories support. Everything else has an equivalent in
// flat config, which can be added to the returned array.
const SUPPORTED_OPTIONS = new Set([
  'ignorePatterns',
  'parserOptions',
  'rules',
  'tsRules',
  'testRules',
  'restrictedImports',
  'restrictedImportPatterns',
  'restrictedSrcImports',
  'restrictedTestImports',
  'restrictedSyntax',
  'restrictedSrcSyntax',
  'restrictedTestSyntax',
]);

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

// eslint-plugin-react can't detect the React version in ESLint 10, so we
// read the version that is installed for the package instead.
function getReactVersion(dir) {
  try {
    const pkgPath = require.resolve('react/package.json', { paths: [dir] });
    return JSON.parse(readFileSync(pkgPath, 'utf8')).version;
  } catch {
    return LATEST_REACT_VERSION;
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
function translateBaseOverride({ files, rules: eslintrcRules }) {
  const rules = replaceImportRule(eslintrcRules);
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

// The only rule that the .eslintrc factory uses from eslint-plugin-import can be
// replaced with one from ESLint, so the flat config factory doesn't need the
// plugin. ESLint has deprecated its rule and will remove it in version 11, and
// @stylistic/eslint-plugin has the same rule.
function replaceImportRule(rules) {
  const { 'import/newline-after-import': newlineAfterImport, ...otherRules } =
    rules;
  if (newlineAfterImport === undefined) {
    return rules;
  }
  const [severity] = [newlineAfterImport].flat();
  return {
    'padding-line-between-statements': [
      severity,
      { blankLine: 'always', prev: 'import', next: '*' },
      { blankLine: 'any', prev: 'import', next: 'import' },
      // Dynamic imports also match the import type
      { blankLine: 'always', prev: 'import', next: 'expression' },
      { blankLine: 'any', prev: 'expression', next: '*' },
    ],
    ...otherRules,
  };
}

/**
 * Creates a configuration with the .eslintrc factory and translates it into a
 * flat config array.
 */
function createFlatConfig(dir, extraConfig, createEslintrcConfig) {
  const unsupported = Object.keys(extraConfig ?? {}).filter(
    key => !SUPPORTED_OPTIONS.has(key),
  );
  if (unsupported.length > 0) {
    throw new Error(
      `The flat config factory doesn't support these options: ${unsupported.join(
        ', ',
      )}. Add a flat config object to the array that it returns instead, see https://backstage.io/docs/tooling/cli/build-system#flat-config`,
    );
  }

  const config = createEslintrcConfig(extraConfig ?? {});
  const { ecmaVersion, sourceType, ...parserOptions } = config.parserOptions;

  const sharedConfigs = [
    ...createBaseConfigs(),
    ...(config.extends.includes(REACT_CONFIG_PATH) ? createReactConfigs() : []),
  ];

  return [
    {
      // The .eslintrc format ignores dotfiles by default, while flat config
      // doesn't. The config file matches the '.eslintrc.*' pattern in the
      // .eslintrc factory.
      ignores: [
        '**/.*',
        ...['eslint.config.*', ...config.ignorePatterns].map(
          convertIgnorePatternToMinimatch,
        ),
      ],
    },
    {
      files: [SOURCE_FILES],
      linterOptions: {
        // Unused disable directives are not reported with the .eslintrc
        // format, while ESLint 9 and later report them by default
        reportUnusedDisableDirectives: false,
      },
      languageOptions: {
        parser: require('@typescript-eslint/parser'),
        ecmaVersion,
        sourceType,
        // The environments in ./eslint-config-base.js and ./factory.js
        globals: {
          ...globals.browser,
          ...globals.node,
          ...globals.es2015,
          ...globals.jest,
          ...config.globals,
        },
        parserOptions: {
          ...parserOptions,
          ecmaFeatures: {
            jsx: true,
            // Set by the node environment, but only used for scripts
            globalReturn: sourceType !== 'module',
            ...parserOptions.ecmaFeatures,
          },
        },
      },
      ...(config.settings?.react && {
        settings: { react: { version: getReactVersion(dir) } },
      }),
    },
    ...sharedConfigs.map(shared => ({ files: [SOURCE_FILES], ...shared })),
    { files: [SOURCE_FILES], rules: replaceImportRule(config.rules) },
    ...config.overrides.flatMap(translateBaseOverride),
  ];
}

/**
 * Creates an ESLint flat config that extends the base Backstage configuration.
 * The `extraConfig` parameter accepts `ignorePatterns`, `parserOptions`,
 * `rules`, and the additional keys of the `createConfig` function of
 * `@backstage/cli-module-eslint/config/factory`, such as `testRules` and
 * `restrictedImports`.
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
