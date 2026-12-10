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

/// <reference types="node" />
// @ts-check

const { readFileSync } = require('node:fs');
const path = require('node:path');

const BASE_PLUGINS = [
  'eslint',
  'typescript',
  'unicorn',
  'oxc',
  'import',
  'promise',
];
// Code generators such as `backstage-repo-tools package schema openapi
// generate` rely on `--fix` to remove unused imports and separate imports from
// the code that follows. Unused import removal is a suggestion by default, so
// it is promoted to a safe fix for generated files only.
const GENERATED_FILES = ['ts', 'tsx', 'mts', 'cts'].map(
  extension => `**/src/**/generated/**/*.${extension}`,
);
// Matches the unused variable options ESLint uses for generated files.
const GENERATED_UNUSED_VARS_OPTIONS = {
  vars: 'all',
  varsIgnorePattern: '^_',
  args: 'none',
  argsIgnorePattern: '^_',
};
const FRONTEND_ROLES = new Set([
  'web-library',
  'frontend',
  'frontend-plugin',
  'frontend-plugin-module',
  'frontend-dynamic-container',
]);
const BACKEND_ROLES = new Set([
  'cli',
  'cli-module',
  'node-library',
  'backend',
  'backend-plugin',
  'backend-plugin-module',
]);
// The ESLint plugin is consumed as-is instead of a ported copy, so fixes to
// the upstream rules reach Oxlint consumers as they are released. The alias
// keeps the `backstage/<rule>` ids stable.
const BACKSTAGE_PLUGIN = {
  name: 'backstage',
  specifier: require.resolve('@backstage/eslint-plugin'),
};
// Loaded so packages can opt into `notice/notice` for the Apache license
// header without declaring the plugin themselves. Not enabled by default.
const NOTICE_PLUGIN = {
  name: 'notice',
  specifier: require.resolve('eslint-plugin-notice'),
};
const BACKSTAGE_RULES = {
  'backstage/no-forbidden-package-imports': 'error',
  'backstage/no-relative-monorepo-imports': 'error',
  'backstage/no-undeclared-imports': 'error',
  'backstage/no-mixed-plugin-imports': ['warn'],
  'backstage/no-ui-css-imports-in-non-frontend': 'error',
  'backstage/no-self-package-imports': 'error',
  'backstage/no-deprecated-bui-tokens': 'warn',
  'import/no-duplicates': 'error',
  'promise/no-return-wrap': 'error',
  // Native autofixes for these rules can change source semantics.
  'use-isnan': 'off',
  'no-var': 'off',
};
const STRICT_RULES = {
  'no-restricted-properties': [
    'error',
    {
      property: 'toLowerCase',
      message: "Use .toLocaleLowerCase('en-US') instead",
    },
    {
      property: 'toUpperCase',
      message: "Use .toLocaleUpperCase('en-US') instead",
    },
  ],
  'no-restricted-imports': [
    'error',
    {
      paths: [
        {
          name: 'react',
          importNames: ['default'],
          message: 'Use named imports from React instead',
        },
        {
          name: 'winston',
          importNames: ['default'],
          message: 'Use named imports from winston instead',
        },
      ],
    },
  ],
};

/**
 * @param {Array<string | { name: string, specifier: string }>} plugins
 * @param {Array<string | { name: string, specifier: string }>} [additional]
 */
function withPlugins(plugins, additional = []) {
  return [...new Set([...plugins, ...additional])];
}

/** @param {any} rule */
function isDisabled(rule) {
  const severity = Array.isArray(rule) ? rule[0] : rule;
  return severity === 'off' || severity === 'allow' || severity === 0;
}

/** @param {any} rule */
function asError(rule) {
  if (isDisabled(rule)) {
    return rule;
  }
  return Array.isArray(rule) ? ['error', ...rule.slice(1)] : 'error';
}

/** @param {Record<string, any>} rules */
function normalizeRules(rules) {
  return Object.fromEntries(
    Object.entries(rules).map(([name, rule]) => [name, asError(rule)]),
  );
}

/** @param {Record<string, any>} categories */
function normalizeCategories(categories) {
  return Object.fromEntries(
    Object.entries(categories).map(([name, severity]) => [
      name,
      isDisabled(severity) ? severity : 'error',
    ]),
  );
}

/**
 * Rules for generated files that follow the package's own settings: rules the
 * package turns off stay off, and `no-unused-vars` keeps the package's
 * severity and options on top of the ESLint defaults for generated files.
 *
 * @param {Record<string, any>} extraRules
 * @param {Record<string, any>} categories
 */
function createGeneratedRules(extraRules, categories) {
  /** @type {Record<string, any>} */
  const rules = {};
  const unusedVars = [
    'no-unused-vars',
    'eslint/no-unused-vars',
    'typescript/no-unused-vars',
  ]
    .map(name => extraRules[name])
    .find(setting => setting !== undefined);
  if (
    unusedVars === undefined
      ? !isDisabled(categories.correctness)
      : !isDisabled(unusedVars)
  ) {
    const [severity = categories.correctness ?? 'error', options = {}] =
      Array.isArray(unusedVars) ? unusedVars : [unusedVars];
    const objectOptions =
      typeof options === 'string' ? { vars: options } : options;
    rules['no-unused-vars'] = [
      severity,
      {
        ...GENERATED_UNUSED_VARS_OPTIONS,
        ...objectOptions,
        fix: { imports: 'safe-fix', ...objectOptions.fix },
      },
    ];
  }
  const newlineAfterImport = extraRules['import/newline-after-import'];
  if (!isDisabled(newlineAfterImport)) {
    rules['import/newline-after-import'] = newlineAfterImport ?? 'error';
  }
  return rules;
}

/**
 * @param {Array<string | { name: string, specifier: string }>} plugins
 * @param {any[]} extraOverrides
 * @param {Record<string, any>} generatedRules
 */
// No test framework plugin is added by default: the choice of Jest, Vitest,
// or another runner is the consumer's to make, via overrides.
function createOverrides(plugins, extraOverrides, generatedRules) {
  return [
    ...extraOverrides.map(override => ({
      ...override,
      ...(override.plugins
        ? { plugins: withPlugins(plugins, override.plugins) }
        : {}),
    })),
    // Last, so that package overrides that set these rules for broader globs
    // such as `src/**` don't drop the fixes generators rely on.
    ...(Object.keys(generatedRules).length
      ? [{ files: GENERATED_FILES, rules: generatedRules }]
      : []),
  ];
}

/**
 * Merges a user rule setting with a strict preset setting, keeping both sets
 * of restrictions. Rules that take a single options object are merged key by
 * key, concatenating shared array keys such as `paths`. Rules that accept a
 * variadic list of option objects are concatenated instead.
 *
 * @param {any} user - User rule setting, e.g. `['error', {paths: [...]}]`
 * @param {any} strict - Strict preset rule setting
 */
function mergeStrictRuleSetting(user, strict) {
  const userOptions = user.slice(1);
  const strictOptions = strict.slice(1);
  const singleObject =
    userOptions.length === 1 &&
    strictOptions.length === 1 &&
    userOptions.every(
      /** @param {any} option */ option => option && typeof option === 'object',
    );
  if (!singleObject) {
    return ['error', ...userOptions, ...strictOptions];
  }
  const merged = { ...userOptions[0], ...strictOptions[0] };
  for (const key of Object.keys(userOptions[0])) {
    if (
      Array.isArray(userOptions[0][key]) &&
      Array.isArray(strictOptions[0][key])
    ) {
      merged[key] = [...userOptions[0][key], ...strictOptions[0][key]];
    }
  }
  return ['error', merged];
}

/**
 * Creates the native Oxlint configuration for a common library.
 *
 * @param {string} dir - Directory containing this configuration.
 * @param {Record<string, any>} extraConfig - Native Oxlint configuration overrides.
 */
function createConfig(dir, extraConfig = {}) {
  return createConfigForRole(dir, 'common-library', extraConfig);
}

/**
 * Creates the native Oxlint configuration for a Backstage package role.
 *
 * @param {string} dir - Directory containing this configuration.
 * @param {string} role - Value of `backstage.role`.
 * @param {Record<string, any>} extraConfig - Native Oxlint configuration overrides.
 */
function createConfigForRole(dir, role, extraConfig = {}) {
  const supportedRoles = new Set([
    'common-library',
    'web-library',
    'frontend',
    'frontend-plugin',
    'frontend-plugin-module',
    'frontend-dynamic-container',
    'cli',
    'cli-module',
    'node-library',
    'backend',
    'backend-plugin',
    'backend-plugin-module',
  ]);
  if (!supportedRoles.has(role)) {
    throw new Error(`Unknown package role ${role}`);
  }

  const {
    preset = 'backstage',
    plugins: extraPlugins = [],
    jsPlugins:
      /** @type {Array<string | { name: string, specifier: string }>} */ extraJsPlugins = [],
    rules: extraRules = {},
    overrides: extraOverrides = [],
    ignorePatterns: extraIgnorePatterns = [],
    categories: extraCategories = {},
    options: extraOptions = {},
    ...extraConfigFields
  } = extraConfig;
  if (preset !== 'backstage' && preset !== 'strict') {
    throw new Error(`Unknown Oxlint preset: ${String(preset)}`);
  }
  if (preset === 'strict' && isDisabled(extraCategories.correctness)) {
    throw new Error(
      'The strict preset cannot disable the correctness category',
    );
  }
  const rolePlugins = withPlugins(BASE_PLUGINS, [
    ...(FRONTEND_ROLES.has(role) ? ['react', 'jsx-a11y'] : []),
    ...(BACKEND_ROLES.has(role) ? ['node'] : []),
    ...extraPlugins,
  ]);
  const baseRules = {
    ...BACKSTAGE_RULES,
    'oxc/no-const-enum': 'error',
    'typescript/no-explicit-any': 'warn',
    ...(FRONTEND_ROLES.has(role)
      ? {
          'react/rules-of-hooks': 'error',
          'react/jsx-key': 'error',
          'jsx-a11y/alt-text': 'error',
        }
      : {}),
    ...(BACKEND_ROLES.has(role) ? { 'node/no-path-concat': 'error' } : {}),
  };
  const rules = { ...baseRules, ...extraRules };
  const overrides = createOverrides(
    rolePlugins,
    extraOverrides,
    createGeneratedRules(extraRules, extraCategories),
  );
  if (preset === 'strict') {
    const protectedRules = new Set([
      ...Object.entries(baseRules)
        .filter(([, rule]) => !isDisabled(rule))
        .map(([rule]) => rule),
      ...Object.keys(STRICT_RULES),
    ]);
    for (const rule of protectedRules) {
      if (isDisabled(extraRules[rule])) {
        throw new Error(`The strict preset cannot disable ${rule}`);
      }
      if (
        /** @type {Array<{rules?: Record<string, any>}>} */ (
          extraOverrides
        ).some(override => isDisabled(override.rules?.[rule]))
      ) {
        throw new Error(
          `The strict preset cannot disable ${rule} in an override`,
        );
      }
    }
    for (const [name, setting] of Object.entries(STRICT_RULES)) {
      rules[name] = Array.isArray(extraRules[name])
        ? mergeStrictRuleSetting(extraRules[name], setting)
        : setting;
    }
    Object.assign(rules, normalizeRules(rules));
    for (const override of overrides) {
      if (override.rules) {
        override.rules = normalizeRules(override.rules);
      }
    }
  }

  return {
    ...extraConfigFields,
    plugins: rolePlugins,
    jsPlugins: withPlugins([BACKSTAGE_PLUGIN, NOTICE_PLUGIN], extraJsPlugins),
    categories: {
      correctness: 'error',
      ...extraCategories,
      ...(preset === 'strict' ? normalizeCategories(extraCategories) : {}),
    },
    rules,
    overrides,
    ignorePatterns: [
      '.eslintrc.*',
      '.oxlintrc.*',
      '**/dist/**',
      '**/dist-types/**',
      ...extraIgnorePatterns,
    ],
    options: {
      ...extraOptions,
      ...(preset === 'strict'
        ? {
            typeAware: true,
            typeCheck: true,
            reportUnusedDisableDirectives: 'error',
            respectEslintDisableDirectives: true,
          }
        : {}),
    },
  };
}

/**
 * Creates the native Oxlint configuration for the package in `dir`.
 *
 * @param {string} dir - Package directory containing `package.json` and config.
 * @param {Record<string, any>} extraConfig - Native Oxlint configuration overrides.
 */
function createPackageConfig(dir, extraConfig) {
  const packagePath = path.join(path.resolve(dir), 'package.json');
  const pkg = JSON.parse(readFileSync(packagePath, 'utf8'));
  if (!pkg.backstage?.role) {
    throw new Error(`Package ${pkg.name} does not have a backstage.role`);
  }
  return createConfigForRole(dir, pkg.backstage.role, extraConfig);
}

module.exports = Object.assign(createPackageConfig, {
  createConfig,
  createConfigForRole,
  createPackageConfig,
});
