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

import type {
  OxlintOverride,
  OxlintPluginReference,
  OxlintRuleSetting,
  OxlintRuleValue,
  OxlintSeverity,
} from './oxlint-rules-base';
// Re-exported so the API report of this entry point includes every type
// its own signatures reference. Type-only, erased at runtime.
export type {
  OxlintSeverity,
  OxlintRuleSetting,
  OxlintRuleValue,
  OxlintPluginReference,
  OxlintOverride,
} from './oxlint-rules-base';

const { readFileSync } = require('node:fs');
const path = require('node:path');
// The cross-module values arrive through CommonJS requires; the shapes
// are annotated from the shared types so the type-aware lint keeps them.
const {
  FRONTEND_ROLES,
  BACKEND_ROLES,
  JS_UNUSED_VARS_OVERRIDE,
  createRulesForRole,
}: {
  FRONTEND_ROLES: Set<string>;
  BACKEND_ROLES: Set<string>;
  JS_UNUSED_VARS_OVERRIDE: OxlintOverride;
  createRulesForRole: (role: string) => Record<string, OxlintRuleSetting>;
} = require('./oxlint-rules-base.ts');
const {
  STRICT_CATEGORIES,
  STRICT_RULES,
  createStrictExtraRules,
}: {
  STRICT_CATEGORIES: Record<string, OxlintSeverity>;
  STRICT_RULES: Record<string, [OxlintSeverity, ...OxlintRuleValue[]]>;
  createStrictExtraRules: (role: string) => Record<string, OxlintRuleSetting>;
} = require('./oxlint-rules-strict.ts');

type OxlintRuleTuple = [OxlintSeverity, ...OxlintRuleValue[]];

/**
 * Configuration accepted by every factory entry point.
 * @public
 */
export interface OxlintExtraConfig {
  /** Which rule preset to build on, `backstage` by default. */
  preset?: 'backstage' | 'strict';
  plugins?: (OxlintPluginReference | string)[];
  jsPlugins?: (OxlintPluginReference | string)[];
  rules?: Record<string, OxlintRuleSetting>;
  overrides?: OxlintOverride[];
  ignorePatterns?: string[];
  categories?: Record<string, OxlintSeverity>;
  options?: Record<string, OxlintRuleValue>;
  // Native Oxlint configuration keys the factory does not interpret are
  // passed through unchanged.
  [key: string]: unknown;
}

/**
 * The native Oxlint configuration a factory call produces.
 * @public
 */
export interface OxlintConfig {
  plugins: (OxlintPluginReference | string)[];
  jsPlugins: (OxlintPluginReference | string)[];
  categories: Record<string, OxlintSeverity>;
  rules: Record<string, OxlintRuleSetting>;
  overrides: OxlintOverride[];
  ignorePatterns: string[];
  options: Record<string, OxlintRuleValue>;
  [key: string]: unknown;
}

const BASE_PLUGINS = [
  'eslint',
  'typescript',
  'unicorn',
  'oxc',
  'import',
  'promise',
];
// Files in these directories are generator output.
const GENERATED_FILES = ['ts', 'tsx', 'mts', 'cts'].map(
  extension => `**/src/**/generated/**/*.${extension}`,
);
// Matches the unused variable options the ESLint factory uses for generated
// files.
const GENERATED_UNUSED_VARS_OPTIONS: Record<string, OxlintRuleValue> = {
  args: 'none',
  argsIgnorePattern: '^_',
  vars: 'all',
  varsIgnorePattern: '^_',
};

// The ESLint plugin is consumed as-is instead of a ported copy, so fixes
// reach Oxlint consumers as the upstream rules are released. The alias
// keeps the `backstage/<rule>` ids stable.
const BACKSTAGE_PLUGIN: OxlintPluginReference = {
  name: 'backstage',
  specifier: require.resolve('@backstage/eslint-plugin'),
};
// Loaded so packages can opt into `notice/notice` for the Apache license
// header without declaring the plugin themselves. Not enabled by default.
const NOTICE_PLUGIN: OxlintPluginReference = {
  name: 'notice',
  specifier: require.resolve('eslint-plugin-notice'),
};

type PluginEntry = OxlintPluginReference | string;

function withPlugins(plugins: PluginEntry[], additional: PluginEntry[] = []) {
  const seen = new Set<PluginEntry>(plugins);
  const result = [...plugins];
  for (const entry of additional) {
    if (!seen.has(entry)) {
      seen.add(entry);
      result.push(entry);
    }
  }
  return result;
}

function isRecord(value: unknown): value is Record<string, OxlintRuleValue> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Severity spellings that ESLint-style configurations use for "off". */
type DisabledSeverity = 'off' | 'allow' | 0;

function isDisabled(
  rule: OxlintRuleSetting | DisabledSeverity | undefined,
): boolean {
  // The value comes from configuration files that TypeScript does not
  // check, so the configured severity is re-validated here.
  const severity: unknown = Array.isArray(rule) ? rule[0] : rule;
  return severity === 'off' || severity === 'allow' || severity === 0;
}

function asError(rule: OxlintRuleSetting): OxlintRuleSetting {
  if (isDisabled(rule)) {
    return rule;
  }
  if (!Array.isArray(rule)) {
    return 'error';
  }
  const setting: OxlintRuleSetting = ['error', ...rule.slice(1)];
  return setting;
}

function normalizeRules(
  rules: Record<string, OxlintRuleSetting>,
): Record<string, OxlintRuleSetting> {
  return Object.fromEntries(
    Object.entries(rules).map(([name, rule]): [string, OxlintRuleSetting] => [
      name,
      asError(rule),
    ]),
  );
}

function normalizeCategories(
  categories: Record<string, OxlintSeverity>,
): Record<string, OxlintSeverity> {
  return Object.fromEntries(
    Object.entries(categories).map(([name, severity]) => [
      name,
      isDisabled(severity) ? severity : 'error',
    ]),
  );
}

// Code generators such as `backstage-repo-tools package schema openapi
// generate` rely on `--fix` to remove unused imports and separate imports
// from the code that follows. Unused import removal is a suggestion by
// default, so it is promoted to a safe fix for generated files only. These
// rules stay on independently of rule categories so the generators keep
// working, and package rules keep precedence over them.
function createGeneratedRules(
  extraRules: Record<string, OxlintRuleSetting>,
): Record<string, OxlintRuleSetting> {
  const rules: Record<string, OxlintRuleSetting> = {};
  const unusedVars = [
    'no-unused-vars',
    'eslint/no-unused-vars',
    'typescript/no-unused-vars',
  ]
    .map(name => extraRules[name])
    .find(setting => setting !== undefined);
  const severity = Array.isArray(unusedVars) ? unusedVars[0] : unusedVars;
  const rawOptions = Array.isArray(unusedVars) ? unusedVars[1] : undefined;
  if (!isDisabled(severity)) {
    let objectOptions: Record<string, OxlintRuleValue>;
    if (typeof rawOptions === 'string') {
      objectOptions = { vars: rawOptions };
    } else if (isRecord(rawOptions)) {
      objectOptions = rawOptions;
    } else {
      objectOptions = {};
    }
    const objectFix = isRecord(objectOptions.fix) ? objectOptions.fix : {};
    rules['no-unused-vars'] = [
      severity ?? 'error',
      {
        ...GENERATED_UNUSED_VARS_OPTIONS,
        ...objectOptions,
        fix: { imports: 'safe-fix', ...objectFix },
      },
    ];
  }
  const newlineAfterImport = extraRules['import/newline-after-import'];
  if (!isDisabled(newlineAfterImport)) {
    rules['import/newline-after-import'] = newlineAfterImport ?? 'error';
  }
  return rules;
}

// No test framework plugin is added by default: the choice of Jest, Vitest,
// or another runner is the consumer's to make, via overrides. Jest rules in
// particular would immediately conflict with a later Vitest adoption.
function createOverrides(
  plugins: PluginEntry[],
  extraOverrides: OxlintOverride[],
  generatedRules: Record<string, OxlintRuleSetting>,
): OxlintOverride[] {
  return [
    ...extraOverrides.map(
      (override): OxlintOverride => ({
        ...override,
        ...(override.plugins
          ? { plugins: withPlugins(plugins, override.plugins) }
          : {}),
      }),
    ),
    JS_UNUSED_VARS_OVERRIDE,
    // Last, so that package overrides that set these rules for broader
    // globs such as `src/**` don't drop the fixes generators rely on.
    ...(Object.keys(generatedRules).length
      ? [{ files: GENERATED_FILES, rules: generatedRules }]
      : []),
  ];
}

type Restriction = string | { name: string; importNames?: string[] };

function isRestriction(value: OxlintRuleValue): value is Restriction {
  return (
    typeof value === 'string' ||
    (isRecord(value) && typeof value.name === 'string')
  );
}

function restrictionId(restriction: Restriction): string {
  if (typeof restriction === 'string') {
    return restriction;
  }
  return `${restriction.name}:${(restriction.importNames ?? []).join(',')}`;
}

// Restriction lists can overlap between presets; keep each restriction once
// so a finding is not reported twice.
function uniqueRestrictions(restrictions: OxlintRuleValue[]): Restriction[] {
  const seen = new Set<string>();
  const result: Restriction[] = [];
  for (const entry of restrictions) {
    const restriction = isRestriction(entry) ? entry : JSON.stringify(entry);
    const id = restrictionId(restriction);
    if (!seen.has(id)) {
      seen.add(id);
      result.push(restriction);
    }
  }
  return result;
}

function stringValues(value: OxlintRuleValue | undefined): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === 'string');
}

/**
 * Identity of a `paths` restriction, following the Oxlint schema: a string
 * bans the whole module, which is the same restriction as a `{ name }`
 * object without `importNames`. Two entries for the same module therefore
 * only conflict when they also name the same imports; the remaining fields
 * (`message`, `allowImportNames`, `allowTypeImports`) belong to the entry
 * that replaces them.
 */
function pathRestrictionId(entry: OxlintRuleValue): string {
  if (typeof entry === 'string') {
    return `path:${entry}:`;
  }
  if (isRecord(entry) && typeof entry.name === 'string') {
    return `path:${entry.name}:${stringValues(entry.importNames).join(
      '\u0000',
    )}`;
  }
  return `json:${JSON.stringify(entry)}`;
}

/**
 * Identity of a `patterns` restriction: the glob group (or regex) together
 * with the imports it applies to. A string pattern is the same restriction
 * as a one-element `group`. Fields that relax or describe the restriction
 * (`message`, `allowImportNames`, `allowImportNamePattern`,
 * `allowTypeImports`, `caseSensitive`) belong to the replacing entry.
 */
function patternRestrictionId(entry: OxlintRuleValue): string {
  if (typeof entry === 'string') {
    return `pattern:group:${entry}::`;
  }
  if (isRecord(entry)) {
    let specifier: string | undefined;
    if (
      Array.isArray(entry.group) &&
      entry.group.every(item => typeof item === 'string')
    ) {
      specifier = `group:${stringValues(entry.group).join('\u0000')}`;
    } else if (typeof entry.regex === 'string') {
      specifier = `regex:${entry.regex}`;
    }
    if (specifier !== undefined) {
      return `pattern:${specifier}:${stringValues(entry.importNames).join(
        '\u0000',
      )}:${
        typeof entry.importNamePattern === 'string'
          ? entry.importNamePattern
          : ''
      }`;
    }
  }
  return `json:${JSON.stringify(entry)}`;
}

/**
 * Merges two restriction lists without mutating either: an entry from the
 * later list replaces the earlier entry with the same identity in place, so
 * non-conflicting entries keep their order and duplicates never survive.
 */
function mergeRestrictionLists(
  base: OxlintRuleValue[],
  extra: OxlintRuleValue[],
  identify: (entry: OxlintRuleValue) => string,
): OxlintRuleValue[] {
  const merged = [...base];
  const indexById = new Map<string, number>();
  merged.forEach((entry, index) => {
    const id = identify(entry);
    if (!indexById.has(id)) {
      indexById.set(id, index);
    }
  });
  for (const entry of extra) {
    const id = identify(entry);
    const existingIndex = indexById.get(id);
    if (existingIndex !== undefined) {
      merged[existingIndex] = entry;
    } else {
      indexById.set(id, merged.length);
      merged.push(entry);
    }
  }
  return merged;
}

/**
 * Merges `no-restricted-imports` settings from left to right, so later
 * settings build on earlier ones instead of replacing them. The `paths` and
 * `patterns` lists are merged entry by entry: an entry with the same
 * identity as an earlier one (see below) replaces it, other entries keep
 * their order. Unrelated option keys are carried over, with later values
 * winning. The result severity is that of the last setting; a disabled
 * setting discards everything merged before it. Inputs are not mutated.
 *
 * Path restrictions are identified by module name plus `importNames`, so
 * `{ name: 'lodash' }` and `'lodash'` are the same restriction, while
 * `{ name: 'lodash', importNames: ['map'] }` is a different one. Pattern
 * restrictions are identified by their glob group or regex plus
 * `importNames`/`importNamePattern`.
 *
 * This is the merging the factory itself applies to package
 * `no-restricted-imports` settings, exported so overrides can extend a
 * top-level setting without restating every restriction:
 *
 * ```javascript
 * const factory = require('@backstage/cli-module-oxlint/oxlint-factory');
 * const restrictedImports = [
 *   'error',
 *   { paths: [{ name: 'lodash', message: 'Use native methods' }] },
 * ];
 *
 * module.exports = factory(__dirname, {
 *   rules: { 'no-restricted-imports': restrictedImports },
 *   overrides: [
 *     {
 *       files: ['src/*.test.ts'],
 *       rules: {
 *         'no-restricted-imports': factory.mergeNoRestrictedImports(
 *           restrictedImports,
 *           [
 *             'error',
 *             {
 *               paths: [
 *                 {
 *                   name: 'lodash',
 *                   allowImportNames: ['chunk'],
 *                   message: 'Use native methods in non-test code',
 *                 },
 *               ],
 *             },
 *           ],
 *         ),
 *       },
 *     },
 *   ],
 * });
 * ```
 *
 * @param settings - Settings to merge in order; `undefined` entries are
 *   skipped.
 * @returns The merged setting. With no enabled settings, a disabled
 *   severity (`'off'`).
 * @public
 */
function mergeNoRestrictedImportsSettings(
  ...settings: (OxlintRuleSetting | undefined)[]
): OxlintRuleSetting {
  let severity: OxlintSeverity = 'off';
  let disabledSetting: OxlintRuleSetting | undefined;
  let paths: OxlintRuleValue[] = [];
  let patterns: OxlintRuleValue[] = [];
  let otherOptions: Record<string, OxlintRuleValue> = {};
  let hasOptions = false;
  for (const setting of settings) {
    if (setting === undefined) {
      continue;
    }
    if (isDisabled(setting)) {
      disabledSetting = setting;
      paths = [];
      patterns = [];
      otherOptions = {};
      hasOptions = false;
      continue;
    }
    disabledSetting = undefined;
    const tuple: [OxlintSeverity, ...OxlintRuleValue[]] = Array.isArray(setting)
      ? setting
      : [setting];
    severity = tuple[0];
    for (const option of tuple.slice(1)) {
      hasOptions = true;
      if (typeof option === 'string') {
        paths = mergeRestrictionLists(paths, [option], pathRestrictionId);
        continue;
      }
      if (!isRecord(option)) {
        continue;
      }
      if (
        typeof option.name === 'string' &&
        !('paths' in option) &&
        !('patterns' in option)
      ) {
        paths = mergeRestrictionLists(paths, [option], pathRestrictionId);
        continue;
      }
      if (Array.isArray(option.paths)) {
        paths = mergeRestrictionLists(paths, option.paths, pathRestrictionId);
      }
      if (Array.isArray(option.patterns)) {
        patterns = mergeRestrictionLists(
          patterns,
          option.patterns,
          patternRestrictionId,
        );
      }
      for (const [key, value] of Object.entries(option)) {
        if (key !== 'paths' && key !== 'patterns') {
          otherOptions[key] = value;
        } else if (!Array.isArray(value)) {
          otherOptions[key] = value;
        }
      }
    }
  }
  if (disabledSetting) {
    return disabledSetting;
  }
  if (!hasOptions) {
    return severity;
  }
  const options: Record<string, OxlintRuleValue> = { ...otherOptions };
  if (paths.length > 0) {
    options.paths = paths;
  }
  if (patterns.length > 0) {
    options.patterns = patterns;
  }
  return [severity, options];
}

/**
 * Merges a user rule setting with a strict preset setting, keeping both sets
 * of restrictions. Rules that take a single options object are merged key by
 * key, concatenating shared array keys such as `paths`. Rules that accept a
 * variadic list of option objects are concatenated instead.
 */
function mergeStrictRuleSetting(
  user: OxlintRuleTuple,
  strict: OxlintRuleTuple,
): OxlintRuleSetting {
  const userOptions = user.slice(1);
  const strictOptions = strict.slice(1);
  if (
    userOptions.length !== 1 ||
    strictOptions.length !== 1 ||
    !isRecord(userOptions[0]) ||
    !isRecord(strictOptions[0])
  ) {
    const setting: OxlintRuleSetting = [
      'error',
      ...userOptions,
      ...strictOptions,
    ];
    return setting;
  }
  const userObject = userOptions[0];
  const strictObject = strictOptions[0];
  const merged: Record<string, OxlintRuleValue> = {
    ...userObject,
    ...strictObject,
  };
  for (const key of Object.keys(userObject)) {
    if (Array.isArray(userObject[key]) && Array.isArray(strictObject[key])) {
      const entries = [...userObject[key], ...strictObject[key]];
      merged[key] =
        key === 'paths' || key === 'patterns'
          ? uniqueRestrictions(entries)
          : entries;
    }
  }
  return ['error', merged];
}

/**
 * Creates the native Oxlint configuration for a common library. Matches
 * the shape of `createConfig` in `@backstage/cli/config/eslint-factory`,
 * including its unused `dir` parameter.
 */
function buildCommonConfig(extraConfig: OxlintExtraConfig = {}): OxlintConfig {
  return buildRoleConfig('common-library', extraConfig);
}

/**
 * Creates the native Oxlint configuration for a Backstage package role.
 * Matches the shape of `createConfigForRole` in
 * `@backstage/cli/config/eslint-factory`, including its unused `dir`
 * parameter.
 */
function buildRoleConfig(
  role: string,
  extraConfig: OxlintExtraConfig = {},
): OxlintConfig {
  const supportedRoles = new Set<string>([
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
    jsPlugins: extraJsPlugins = [],
    rules: extraRules = {},
    overrides: extraOverrides = [],
    ignorePatterns: extraIgnorePatterns = [],
    categories: extraCategories = {},
    options: extraOptions = {},
    ...extraConfigFields
  }: {
    preset?: 'backstage' | 'strict';
    plugins?: (OxlintPluginReference | string)[];
    jsPlugins?: (OxlintPluginReference | string)[];
    rules?: Record<string, OxlintRuleSetting>;
    overrides?: OxlintOverride[];
    ignorePatterns?: string[];
    categories?: Record<string, OxlintSeverity>;
    options?: Record<string, OxlintRuleValue>;
  } = extraConfig;
  if (preset !== 'backstage' && preset !== 'strict') {
    throw new Error(`Unknown Oxlint preset: ${String(preset)}`);
  }
  if (preset === 'strict') {
    for (const [name, severity] of Object.entries(STRICT_CATEGORIES)) {
      if (!isDisabled(severity) && isDisabled(extraCategories[name])) {
        throw new Error(
          `The strict preset cannot disable the ${name} category`,
        );
      }
    }
  }
  const rolePlugins = withPlugins(BASE_PLUGINS, [
    ...(FRONTEND_ROLES.has(role) ? ['react', 'jsx-a11y'] : []),
    ...(BACKEND_ROLES.has(role) ? ['node'] : []),
    // The JSDoc tag-hygiene rules of the strict preset need the plugin.
    ...(preset === 'strict' ? ['jsdoc'] : []),
    ...extraPlugins,
  ]);
  const baseRules = createRulesForRole(role);
  const strictExtraRules =
    preset === 'strict' ? createStrictExtraRules(role) : undefined;
  const rules: Record<string, OxlintRuleSetting> = {
    ...baseRules,
    ...strictExtraRules,
    ...extraRules,
  };
  // Package `no-restricted-imports` settings extend the preset restrictions
  // instead of replacing them, in both presets: the role defaults come
  // first, then the strict additions, then the package's own entries, with
  // later entries replacing earlier ones for the same restriction. An
  // explicit disabling setting is left untouched here; the strict preset
  // rejects it below.
  const userRestrictedImports = extraRules['no-restricted-imports'];
  if (!isDisabled(userRestrictedImports)) {
    rules['no-restricted-imports'] = mergeNoRestrictedImportsSettings(
      baseRules['no-restricted-imports'],
      preset === 'strict' ? STRICT_RULES['no-restricted-imports'] : undefined,
      userRestrictedImports,
    );
  }
  const overrides = createOverrides(
    rolePlugins,
    extraOverrides,
    createGeneratedRules(extraRules),
  );
  if (preset === 'strict') {
    const protectedRules = new Set<string>([
      ...Object.entries(baseRules)
        .filter(([, rule]) => !isDisabled(rule))
        .map(([rule]) => rule),
      ...Object.keys(strictExtraRules ?? {}),
      ...Object.keys(STRICT_RULES),
    ]);
    for (const rule of protectedRules) {
      if (isDisabled(extraRules[rule])) {
        throw new Error(`The strict preset cannot disable ${rule}`);
      }
      if (extraOverrides.some(override => isDisabled(override.rules?.[rule]))) {
        throw new Error(
          `The strict preset cannot disable ${rule} in an override`,
        );
      }
    }
    for (const [name, setting] of Object.entries(STRICT_RULES)) {
      // `no-restricted-imports` was already merged above (role defaults,
      // strict additions, then package entries) by the same merging both
      // presets use; merge the remaining strict rules on top of the base
      // preset's setting as well, so their restrictions extend the role's
      // restrictions instead of replacing them.
      if (name === 'no-restricted-imports') {
        continue;
      }
      const currentSetting = extraRules[name] ?? baseRules[name];
      rules[name] = Array.isArray(currentSetting)
        ? mergeStrictRuleSetting(currentSetting, setting)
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
    // The base preset mirrors the ESLint factory, which enables rules
    // explicitly instead of by category. Only the strict preset turns the
    // correctness category on.
    categories: {
      correctness: 'off',
      ...extraCategories,
      ...(preset === 'strict'
        ? {
            ...STRICT_CATEGORIES,
            ...normalizeCategories(extraCategories),
          }
        : {}),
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
      // Type awareness comes from oxlint-tsgolint in every preset; the
      // strict preset additionally rejects stale disable directives.
      typeAware: true,
      typeCheck: true,
      ...extraOptions,
      ...(preset === 'strict'
        ? {
            reportUnusedDisableDirectives: 'error',
            respectEslintDisableDirectives: true,
          }
        : {}),
    },
  };
}

/**
 * Creates the native Oxlint configuration for the package in `dir`.
 */
function buildPackageConfig(
  dir: string,
  extraConfig: OxlintExtraConfig = {},
): OxlintConfig {
  const packagePath = path.join(path.resolve(dir), 'package.json');
  const pkg: unknown = JSON.parse(readFileSync(packagePath, 'utf8'));
  if (isRecord(pkg) && isRecord(pkg.backstage)) {
    const role: unknown = pkg.backstage.role;
    if (typeof role === 'string') {
      return buildRoleConfig(role, extraConfig);
    }
  }
  throw new Error(
    `Package ${
      isRecord(pkg) && typeof pkg.name === 'string' ? pkg.name : packagePath
    } does not have a backstage.role`,
  );
}

// The exported names are declared as ambient functions so that declaration
// emit captures them for the API report; `declare` statements are erased at
// runtime, and the runtime attaches the same functions through the callable
// `module.exports` below. The signatures mirror
// `@backstage/cli/config/eslint-factory`, including its `dir` parameters;
// the underscore marks the ones this factory does not read, matching the
// ESLint factory's own unused `dir`.
/**
 * Creates the native Oxlint configuration for a workspace root without a
 * `backstage.role`.
 *
 * @param _dir - Directory containing this configuration, unused.
 * @param extraConfig - Native Oxlint configuration overrides.
 * @public
 */
export declare function createConfig(
  _dir: string,
  extraConfig?: OxlintExtraConfig,
): OxlintConfig;
/**
 * Creates the native Oxlint configuration for a Backstage package role.
 *
 * @param _dir - Directory containing this configuration, unused.
 * @param role - Value of `backstage.role`.
 * @param extraConfig - Native Oxlint configuration overrides.
 * @public
 */
export declare function createConfigForRole(
  _dir: string,
  role: string,
  extraConfig?: OxlintExtraConfig,
): OxlintConfig;
/**
 * Creates the native Oxlint configuration for the package in `dir`, with
 * the role taken from the `backstage.role` in its `package.json`.
 *
 * @param dir - Package directory containing `package.json` and config.
 * @param extraConfig - Native Oxlint configuration overrides.
 * @public
 */
export declare function createPackageConfig(
  dir: string,
  extraConfig?: OxlintExtraConfig,
): OxlintConfig;

/**
 * Merges `no-restricted-imports` settings from left to right; see
 * `mergeNoRestrictedImportsSettings` for the full semantics. Exported so
 * overrides can extend a top-level setting without restating every
 * restriction.
 *
 * @public
 */
export declare function mergeNoRestrictedImports(
  ...settings: (OxlintRuleSetting | undefined)[]
): OxlintRuleSetting;

exports.createConfig = (
  _dir: string,
  extraConfig: OxlintExtraConfig = {},
): OxlintConfig => buildCommonConfig(extraConfig);
exports.mergeNoRestrictedImports = mergeNoRestrictedImportsSettings;
exports.createConfigForRole = (
  _dir: string,
  role: string,
  extraConfig: OxlintExtraConfig = {},
): OxlintConfig => buildRoleConfig(role, extraConfig);
exports.createPackageConfig = buildPackageConfig;

module.exports = Object.assign(buildPackageConfig, {
  createConfig: exports.createConfig,
  createConfigForRole: exports.createConfigForRole,
  createPackageConfig: buildPackageConfig,
  mergeNoRestrictedImports: mergeNoRestrictedImportsSettings,
});
