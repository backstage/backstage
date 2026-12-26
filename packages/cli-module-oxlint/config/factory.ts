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

const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');
const { parse: parseJsonc } = require('jsonc-parser');

/**
 * The Oxlint configuration file names that the factory and the CLI
 * discover, in the order that Oxlint 1.97 discovers them: the legacy
 * `.oxlintrc` names with plain JavaScript or JSON(C) content, then the
 * `oxlint.config` TypeScript or JavaScript form. Each name is loaded when
 * the config is passed explicitly with `-c`, which is how `package lint`
 * runs a package. A directory that holds more than one of them is
 * ambiguous.
 *
 * @public
 */
export declare const CONFIG_NAMES: string[];

const CONFIG_NAMES_IMPL: string[] = [
  '.oxlintrc.js',
  '.oxlintrc.cjs',
  '.oxlintrc.json',
  '.oxlintrc.jsonc',
  'oxlint.config.js',
  'oxlint.config.cjs',
  'oxlint.config.ts',
  'oxlint.config.mts',
];

/**
 * The subset of {@link CONFIG_NAMES} that a root-level Oxlint process
 * discovers on its own when it walks into a package directory: the JSON
 * and TypeScript names. The plain JavaScript names are only read when the
 * config is passed explicitly with `-c`, so a package that keeps its
 * config in one of those cannot join a root-level run.
 *
 * @public
 */
export declare const NESTED_CONFIG_NAMES: string[];

const NESTED_CONFIG_NAMES_IMPL: string[] = [
  '.oxlintrc.json',
  '.oxlintrc.jsonc',
  'oxlint.config.ts',
  'oxlint.config.mts',
];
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
  /** Oxlint plugins to add to the preset's own set */
  plugins?: (OxlintPluginReference | string)[];
  /** JavaScript plugins to add, such as the Backstage rules */
  jsPlugins?: (OxlintPluginReference | string)[];
  /** Rules to merge on top of the preset's own rules */
  rules?: Record<string, OxlintRuleSetting>;
  /** Rule overrides for file sets, merged on top of the preset's own */
  overrides?: OxlintOverride[];
  /** Glob patterns of files that Oxlint must not lint */
  ignorePatterns?: string[];
  /** Severities per rule category, merged on top of the preset's own */
  categories?: Record<string, OxlintSeverity>;
  /** Native Oxlint options, merged on top of the preset's own */
  options?: Record<string, OxlintRuleValue>;
  /** Native Oxlint configuration keys the factory does not interpret */
  [key: string]: unknown;
}

/**
 * The native Oxlint configuration a factory call produces.
 * @public
 */
export interface OxlintConfig {
  /** The Oxlint plugins that the configuration enables */
  plugins: (OxlintPluginReference | string)[];
  /** The JavaScript plugins that the configuration enables */
  jsPlugins: (OxlintPluginReference | string)[];
  /** The severity per rule category */
  categories: Record<string, OxlintSeverity>;
  /** The enabled rules and their settings */
  rules: Record<string, OxlintRuleSetting>;
  /** Rule overrides for file sets */
  overrides: OxlintOverride[];
  /** Glob patterns of files that Oxlint must not lint */
  ignorePatterns: string[];
  /** Native Oxlint options, such as the type-aware switches */
  options: Record<string, OxlintRuleValue>;
  /** Native Oxlint configuration keys the factory passes through */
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
/**
 * The options that only the root config may carry, with the value type each
 * one accepts in the nested-mode marker. One list drives the nested-mode
 * write, the marker validation and the double-specification check.
 * `respectEslintDisableDirectives` has no command line flag, so root-level
 * runs cannot pass it on.
 *
 * @public
 */
export declare const ROOT_ONLY_OPTIONS: (readonly [
  string,
  'boolean' | 'number' | 'string or boolean',
])[];

const ROOT_ONLY_OPTIONS_IMPL: (readonly [
  string,
  'boolean' | 'number' | 'string or boolean',
])[] = [
  ['typeAware', 'boolean'],
  ['typeCheck', 'boolean'],
  ['maxWarnings', 'number'],
  ['denyWarnings', 'boolean'],
  ['reportUnusedDisableDirectives', 'string or boolean'],
  ['respectEslintDisableDirectives', 'boolean'],
];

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
    // Builds a config that is safe to discover as a nested config by a
    // root-level Oxlint process: the type-aware options move out of
    // `options` and into `settings`, from where the CLI reads them and
    // passes them as command line flags instead.
    nested = false,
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
    nested?: boolean;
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
      // Merge on top of the base preset's setting as well, so the strict
      // restrictions extend the role's restrictions instead of replacing
      // them.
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

  // Type awareness comes from oxlint-tsgolint in every preset; the strict
  // preset additionally rejects stale disable directives. The strict
  // extras are set here so that nested mode carries them into the marker
  const options = {
    typeAware: true,
    typeCheck: true,
    ...extraOptions,
    ...(preset === 'strict'
      ? {
          reportUnusedDisableDirectives: 'error',
          respectEslintDisableDirectives: true,
        }
      : {}),
  };
  const config: OxlintConfig = {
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
    options,
  };
  if (!nested) {
    config.options = options;
    return config;
  }
  // The type-aware options are root-only in a nested config; the CLI reads
  // them from the marker and passes them as flags to the root process.
  // `settings.backstage.lintOptions` is the marker that a config was built
  // in nested mode: it tells a root-level run which flags to pass, and it
  // survives next to any other settings the config carries
  const { settings } = extraConfigFields as { settings?: unknown };
  // Oxlint rejects the root-only options in a nested config, so they move
  // into the marker, one generic copy driven by the option list.
  // `respectEslintDisableDirectives` has no command line flag, so a
  // root-level run of a strict-preset package loses the honoring of
  // disable directives; package-local runs keep them through the config.
  const nestedOptions: Record<string, OxlintRuleValue> = { ...options };
  const optionsRecord = options as Record<string, unknown>;
  const lintOptions: Record<string, unknown> = { version: 1 };
  for (const [name, expected] of ROOT_ONLY_OPTIONS_IMPL) {
    // The type flags are always present; the optional ones only when set
    const value = optionsRecord[name];
    if (value !== undefined || name === 'typeAware' || name === 'typeCheck') {
      lintOptions[name] = expected === 'boolean' ? Boolean(value) : value;
    }
    delete nestedOptions[name];
  }
  const nestedSettings: Record<string, unknown> = isRecord(settings)
    ? settings
    : {};
  const nestedBackstage: Record<string, unknown> = isRecord(
    nestedSettings.backstage,
  )
    ? nestedSettings.backstage
    : {};
  return {
    ...config,
    options: nestedOptions,
    settings: {
      ...nestedSettings,
      backstage: {
        ...nestedBackstage,
        lintOptions,
      },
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

/**
 * Loads an Oxlint configuration file and returns its config object.
 *
 * @param file - Path to the configuration file.
 */
function loadConfigFile(file: string): unknown {
  if (file.endsWith('.json') || file.endsWith('.jsonc')) {
    // Oxlint natively accepts JSONC in these files, so the comments and
    // trailing commas go through the same parser it uses
    const errors: { error: number; offset: number; length: number }[] = [];
    const config = parseJsonc(readFileSync(file, 'utf8'), errors, {
      // The extras that JSONC allows, matching what Oxlint itself accepts
      allowTrailingComma: true,
    });
    if (errors.length > 0) {
      throw new Error(`Oxlint config file ${file} is not valid JSONC`);
    }
    return config;
  }
  if (file.endsWith('.js') || file.endsWith('.cjs')) {
    delete require.cache[require.resolve(file)];
    return require(file);
  }
  // TypeScript configs load through Node's native type stripping, which the
  // supported Node versions provide for `require()` as well. The default
  // export is the documented shape; named exports beside it are fine. A
  // module without a default export is a broken config and fails loudly,
  // instead of silently resolving as a legacy config.
  const loaded: unknown = require(file);
  if (isRecord(loaded) && 'default' in loaded) {
    return loaded.default;
  }
  throw new Error(
    `The Oxlint config file ${file} has no default export. Build it with the config factory, like the documented oxlint.config.mts wrapper.`,
  );
}

/**
 * The lint options that a root-level Oxlint process must pass as command
 * line flags for a package, because a nested config cannot carry them
 * itself.
 *
 * @public
 */
export interface PackageLintOptions {
  /** Run the type-aware rules, passing `--type-aware` to Oxlint */
  typeAware: boolean;
  /** Run type checking, passing `--type-check` to Oxlint */
  typeCheck: boolean;
  /**
   * Fail when the config produces more than this number of warnings.
   * `-1` means no limit.
   */
  maxWarnings?: number;
  /** Treat warnings as errors, passing `--deny-warnings` to Oxlint */
  denyWarnings?: boolean;
  /**
   * Report stale disable directives, as a severity passed to
   * `--report-unused-disable-directives-severity`, or a boolean for
   * `--report-unused-disable-directives`.
   */
  reportUnusedDisableDirectives?: string | boolean;
  /** Recorded by the factory, but no CLI flag exists to pass it on */
  respectEslintDisableDirectives?: boolean;
  /** False when the config declares the root-only options inline */
  nestedSafe: boolean;
}

/**
 * Resolves the lint options that a root-level Oxlint process must pass as
 * command line flags for the package in `startDir`.
 *
 * Walks up from `startDir` looking for the package's Oxlint configuration
 * file, stopping at `options.rootDir` when given (the repository root), and
 * loads it. The type-aware settings are read from `options` (a package-local
 * run) or from the `settings.backstage.lintOptions` marker that the factory
 * writes in nested mode. The config is only nested-safe when that marker is
 * present: a config without it declares its root-only options inline, or is
 * not built by the factory at all, and cannot be discovered per file by a
 * root-level process. Returns `undefined` when the directory has no Oxlint
 * configuration.
 *
 * @param startDir - Directory of the package to resolve options for.
 * @param options - Directory to stop the walk at.
 * @public
 */
export declare function resolvePackageLintOptions(
  startDir: string,
  options?: { rootDir?: string },
): Promise<PackageLintOptions | undefined>;

/**
 * Finds the nearest Oxlint configuration file at or above `startDir`,
 * stopping at `options.rootDir` when given. Throws when a directory holds
 * more than one config file. Returns `undefined` when there is none.
 *
 * @param startDir - Directory to start searching from.
 * @public
 */
export declare function findOxlintConfig(
  startDir: string,
  options?: { rootDir?: string },
): string | undefined;

function configNamesIn(dir: string): string[] {
  return CONFIG_NAMES_IMPL.filter(name => existsSync(path.join(dir, name)));
}

function findOxlintConfigImpl(
  startDir: string,
  options: { rootDir?: string } = {},
): string | undefined {
  const { rootDir } = options;
  let dir = path.resolve(startDir);
  for (;;) {
    const matches = configNamesIn(dir);
    if (matches.length > 1) {
      throw new Error(
        `Multiple Oxlint config files found in ${dir}: ${matches.join(', ')}`,
      );
    }
    if (matches.length === 1) {
      return path.join(dir, matches[0]);
    }
    if (
      (rootDir !== undefined && dir === rootDir) ||
      dir === path.dirname(dir)
    ) {
      return undefined;
    }
    dir = path.dirname(dir);
  }
}
exports.findOxlintConfig = findOxlintConfigImpl;

/**
 * Reads the lint options that a root-level Oxlint process must pass as
 * command line flags from one configuration file.
 *
 * The type-aware settings are read from `options` (a package-local run) or
 * from the `settings.backstage.lintOptions` marker that the factory writes
 * in nested mode. The config is only nested-safe when that marker is
 * present: a config without it declares its root-only options inline, or is
 * not built by the factory at all, and cannot be discovered per file by a
 * root-level process.
 *
 * @param file - Path to the Oxlint configuration file.
 * @public
 */
export declare function lintOptionsFromConfigFile(
  file: string,
): Promise<PackageLintOptions>;

async function lintOptionsFromConfigFileImpl(
  file: string,
): Promise<PackageLintOptions> {
  const config = await loadConfigFile(file);
  if (!config || typeof config !== 'object') {
    throw new Error(
      `Oxlint config file ${file} did not produce a configuration object`,
    );
  }
  const configOptions =
    (config as { options?: Record<string, unknown> }).options ?? {};
  const lintOptions = (
    config as {
      settings?: { backstage?: { lintOptions?: Record<string, unknown> } };
    }
  ).settings?.backstage?.lintOptions;
  if (
    (config as { extends?: unknown }).extends !== undefined &&
    lintOptions !== undefined
  ) {
    // A factory-nested config that also extends another one mixes two
    // config sources, the exact double specification that nested mode
    // exists to prevent
    throw new Error(
      `The Oxlint config file ${file} uses \`extends\` alongside the \`settings.backstage.lintOptions\` marker. Call the factory with \`nested: true\` in the config file of each package instead of extending a shared nested config.`,
    );
  }
  if (lintOptions !== undefined) {
    if (
      typeof lintOptions !== 'object' ||
      lintOptions === null ||
      lintOptions.version !== 1
    ) {
      throw new Error(
        `Invalid \`settings.backstage.lintOptions\` in ${file}: expected a version 1 marker from the factory's nested mode`,
      );
    }
    for (const [name, expected] of ROOT_ONLY_OPTIONS_IMPL) {
      const value = lintOptions[name];
      if (value === undefined) {
        continue;
      }
      let isExpected: boolean;
      if (expected === 'boolean') {
        isExpected = typeof value === 'boolean';
      } else if (expected === 'number') {
        isExpected = typeof value === 'number';
      } else {
        isExpected = typeof value === 'string' || typeof value === 'boolean';
      }
      if (!isExpected) {
        throw new Error(
          `Invalid \`${name}\` in \`settings.backstage.lintOptions\` in ${file}: expected ${expected}`,
        );
      }
    }
    // A root-only option outside the marker would be a double
    // specification, the exact thing nested mode exists to prevent
    for (const [name] of ROOT_ONLY_OPTIONS_IMPL) {
      if (configOptions[name] !== undefined) {
        throw new Error(
          `The \`${name}\` option is declared both inline and in \`settings.backstage.lintOptions\` in ${file}; remove the inline option`,
        );
      }
    }
  }
  // A config is nested-safe only when the factory's nested-mode marker is
  // present; the absence of the root-only options alone does not prove it
  const result: PackageLintOptions = {
    nestedSafe:
      lintOptions !== undefined &&
      (config as { extends?: unknown }).extends === undefined,
    typeAware: Boolean(configOptions.typeAware ?? lintOptions?.typeAware),
    typeCheck: Boolean(configOptions.typeCheck ?? lintOptions?.typeCheck),
  };
  const extras: Record<string, unknown> = {};
  for (const [name, expected] of ROOT_ONLY_OPTIONS_IMPL) {
    if (name === 'typeAware' || name === 'typeCheck') {
      continue;
    }
    const value = lintOptions?.[name] ?? configOptions[name];
    if (value === undefined) {
      continue;
    }
    extras[name] = expected === 'boolean' ? Boolean(value) : value;
  }
  return { ...result, ...extras };
}
exports.lintOptionsFromConfigFile = lintOptionsFromConfigFileImpl;

async function resolvePackageLintOptionsImpl(
  startDir: string,
  options: { rootDir?: string } = {},
): Promise<PackageLintOptions | undefined> {
  const file = findOxlintConfigImpl(startDir, options);
  if (!file) {
    return undefined;
  }
  return lintOptionsFromConfigFileImpl(file);
}

exports.resolvePackageLintOptions = resolvePackageLintOptionsImpl;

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

exports.createConfig = (
  _dir: string,
  extraConfig: OxlintExtraConfig = {},
): OxlintConfig => buildCommonConfig(extraConfig);
exports.createConfigForRole = (
  _dir: string,
  role: string,
  extraConfig: OxlintExtraConfig = {},
): OxlintConfig => buildRoleConfig(role, extraConfig);
exports.createPackageConfig = buildPackageConfig;

exports.CONFIG_NAMES = CONFIG_NAMES_IMPL;
exports.NESTED_CONFIG_NAMES = NESTED_CONFIG_NAMES_IMPL;
module.exports = Object.assign(buildPackageConfig, {
  CONFIG_NAMES: CONFIG_NAMES_IMPL,
  NESTED_CONFIG_NAMES: NESTED_CONFIG_NAMES_IMPL,
  ROOT_ONLY_OPTIONS: ROOT_ONLY_OPTIONS_IMPL,
  createConfig: exports.createConfig,
  createConfigForRole: exports.createConfigForRole,
  createPackageConfig: buildPackageConfig,
  findOxlintConfig: findOxlintConfigImpl,
  lintOptionsFromConfigFile: lintOptionsFromConfigFileImpl,
  resolvePackageLintOptions: resolvePackageLintOptionsImpl,
});
