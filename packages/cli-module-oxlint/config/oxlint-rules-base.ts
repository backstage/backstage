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

// The base rule set mirrors `@backstage/cli/config/eslint-factory.js`, the
// ESLint factory this module replaces: its extensions
// (`eslint-config-base.js`, `eslint-config-typescript.js`,
// `eslint-config-react.js`, `plugin:jsx-a11y/recommended`,
// `plugin:@backstage/recommended`), its top-level rules, and its per-role
// additions. Deviations are limited to what native Oxlint rules can
// express, and are documented in the package README under "differences
// from the ESLint factory". The one deliberate omission is every test
// framework preset: no Jest or Vitest rules ship by default, so adopting
// either runner stays the consumer's choice and the two cannot end up in
// conflicting configuration.

const { builtinModules } = require('node:module');

/**
 * Shared vocabulary for the rule tables and the factory.
 * @public
 */
export type OxlintSeverity = 'error' | 'warn' | 'off';
/**
 * JSON-shaped values that Oxlint rule options are made of.
 * @public
 */
export type OxlintRuleValue =
  | string
  | number
  | boolean
  | null
  | OxlintRuleValue[]
  | { [key: string]: OxlintRuleValue };
/**
 * The setting for one rule: a severity, or a severity with options.
 * @public
 */
export type OxlintRuleSetting =
  | OxlintSeverity
  | [OxlintSeverity, ...OxlintRuleValue[]];
/**
 * A JavaScript plugin loaded by Oxlint from a resolvable module path.
 * @public
 */
export interface OxlintPluginReference {
  /** The name that rules of the plugin are prefixed with */
  name: string;
  /** A resolvable module path that Oxlint loads the plugin from */
  specifier: string;
}
/**
 * A configuration override scoped to a set of files.
 * @public
 */
export interface OxlintOverride {
  /** The glob patterns of files that the override applies to */
  files?: string[];
  /** Plugins that only the overridden files enable */
  plugins?: (string | OxlintPluginReference)[];
  /** Rule settings that only the overridden files use */
  rules?: Record<string, OxlintRuleSetting>;
  /** Native Oxlint configuration keys that the override passes through */
  [key: string]: unknown;
}

const FRONTEND_ROLES = new Set<string>([
  'web-library',
  'frontend',
  'frontend-plugin',
  'frontend-plugin-module',
  'frontend-dynamic-container',
]);
const BACKEND_ROLES = new Set<string>([
  'cli',
  'cli-module',
  'node-library',
  'backend',
  'backend-plugin',
  'backend-plugin-module',
]);

/**
 * Classic ESLint rules enabled by the ESLint factory's base configuration
 * (`@backstage/cli/config/eslint-config-base.js`, the extended
 * `eslint-config-carte-blanche`), minus the stylistic rules that
 * `eslint-config-prettier` disables. Deliberate substitutions:
 * `no-negated-in-lhs` is the deprecated spelling of `no-unsafe-negation`.
 * Rules with no Oxlint counterpart are omitted and listed in the package
 * README under "differences from the ESLint factory".
 */
const BASE_RULES: Record<string, OxlintRuleSetting> = {
  'block-scoped-var': 'error',
  'default-case': 'error',
  eqeqeq: 'error',
  'func-names': 'warn',
  'guard-for-in': 'error',
  'new-cap': 'error',
  'no-alert': 'error',
  'no-caller': 'error',
  'no-case-declarations': 'error',
  'no-cond-assign': ['error', 'always'],
  'no-const-assign': 'error',
  'no-constant-condition': 'error',
  'no-control-regex': 'error',
  'no-debugger': 'error',
  'no-delete-var': 'error',
  'no-dupe-keys': 'error',
  'no-duplicate-case': 'error',
  'no-else-return': 'error',
  'no-empty': 'error',
  'no-empty-character-class': 'error',
  'no-eval': 'error',
  'no-ex-assign': 'error',
  'no-extend-native': 'error',
  'no-extra-bind': 'error',
  'no-fallthrough': 'error',
  'no-func-assign': 'error',
  'no-implied-eval': 'error',
  'no-inner-declarations': 'error',
  'no-invalid-regexp': 'error',
  'no-irregular-whitespace': 'error',
  'no-iterator': 'error',
  'no-labels': 'error',
  'no-lone-blocks': 'error',
  'no-loop-func': 'error',
  'no-multi-str': 'error',
  'no-nested-ternary': 'error',
  'no-new': 'error',
  'no-new-func': 'error',
  'no-new-wrappers': 'error',
  'no-obj-calls': 'error',
  'no-param-reassign': 'error',
  'no-proto': 'error',
  'no-regex-spaces': 'error',
  'no-return-assign': 'error',
  'no-script-url': 'error',
  'no-self-compare': 'error',
  'no-sequences': 'error',
  'no-shadow-restricted-names': 'error',
  'no-sparse-arrays': 'error',
  'no-throw-literal': 'error',
  'no-unreachable': 'error',
  'no-unsafe-finally': 'error',
  'no-unsafe-negation': 'error',
  // Both rules mirror the ESLint factory, fixes included: the repository's
  // pre-commit hook has applied the ESLint `--fix` behavior for years, and
  // both sides fix only the block-scoped-safe cases.
  'use-isnan': 'error',
  'no-var': 'error',
  'no-with': 'error',
  'one-var': ['error', 'never'],
  'prefer-const': 'error',
  'prefer-template': 'error',
  radix: 'error',
  'valid-typeof': 'error',
  yoda: 'error',
};

/**
 * TypeScript-related rules from `@backstage/cli/config/eslint-config-typescript.js`
 * and the ESLint factory's top-level rules. Oxlint does not ship separate
 * variants of these classic rules for TypeScript input, so the ESLint plugin
 * variants map onto the native ones.
 */
const TYPESCRIPT_RULES: Record<string, OxlintRuleSetting> = {
  'no-array-constructor': 'error',
  'no-redeclare': 'error',
  'no-shadow': 'error',
  'no-unused-expressions': 'error',
  'no-use-before-define': ['error', { functions: false }],
  'no-useless-constructor': 'error',
  'typescript/consistent-return': 'error',
  'typescript/consistent-type-assertions': 'error',
  'typescript/dot-notation': 'error',
};

/**
 * The `no-unused-vars` rule is delegated to the TypeScript compiler for
 * TypeScript files in the ESLint factory. Here it is therefore applied
 * through an override that only matches plain JavaScript, with the same
 * options as the ESLint factory.
 */
const JS_UNUSED_VARS_OVERRIDE: OxlintOverride = {
  files: ['**/*.js', '**/*.cjs', '**/*.mjs'],
  rules: {
    'no-unused-vars': [
      'error',
      {
        args: 'after-used',
        argsIgnorePattern: '^_',
        ignoreRestSiblings: true,
        vars: 'all',
      },
    ],
  },
};

/**
 * React rules from `@backstage/cli/config/eslint-config-react.js` that have
 * Oxlint counterparts. `react/jsx-uses-react` and `react/jsx-uses-vars` are
 * no-ops under the Oxlint parser; `react/sort-comp` and
 * `react/jsx-wrap-multilines` have no counterpart (see the README).
 */
const FRONTEND_RULES: Record<string, OxlintRuleSetting> = {
  'react/exhaustive-deps': 'error',
  'react/jsx-boolean-value': 'error',
  'react/jsx-curly-brace-presence': 'error',
  'react/no-did-update-set-state': 'error',
  'react/no-multi-comp': ['error', { ignoreStateless: true }],
  'react/no-unknown-property': 'error',
  'react/rules-of-hooks': 'error',
  'react/self-closing-comp': 'error',
};

/**
 * The `jsx-a11y/recommended` preset of `eslint-plugin-jsx-a11y`, as subset
 * implemented by Oxlint's `jsx-a11y` plugin.
 */
const A11Y_RULES: Record<string, OxlintRuleSetting> = {
  'jsx-a11y/alt-text': 'error',
  'jsx-a11y/anchor-has-content': 'error',
  'jsx-a11y/anchor-is-valid': 'error',
  'jsx-a11y/aria-activedescendant-has-tabindex': 'error',
  'jsx-a11y/aria-props': 'error',
  'jsx-a11y/aria-proptypes': 'error',
  'jsx-a11y/aria-role': 'error',
  'jsx-a11y/aria-unsupported-elements': 'error',
  'jsx-a11y/autocomplete-valid': 'error',
  'jsx-a11y/click-events-have-key-events': 'error',
  'jsx-a11y/heading-has-content': 'error',
  'jsx-a11y/html-has-lang': 'error',
  'jsx-a11y/iframe-has-title': 'error',
  'jsx-a11y/img-redundant-alt': 'error',
  'jsx-a11y/interactive-supports-focus': 'error',
  'jsx-a11y/label-has-associated-control': 'error',
  'jsx-a11y/media-has-caption': 'error',
  'jsx-a11y/mouse-events-have-key-events': 'error',
  'jsx-a11y/no-access-key': 'error',
  'jsx-a11y/no-autofocus': 'error',
  'jsx-a11y/no-distracting-elements': 'error',
  'jsx-a11y/no-interactive-element-to-noninteractive-role': 'error',
  'jsx-a11y/no-noninteractive-element-interactions': 'error',
  'jsx-a11y/no-noninteractive-element-to-interactive-role': 'error',
  'jsx-a11y/no-noninteractive-tabindex': 'error',
  'jsx-a11y/no-redundant-roles': 'error',
  'jsx-a11y/no-static-element-interactions': 'error',
  'jsx-a11y/role-has-required-aria-props': 'error',
  'jsx-a11y/role-supports-aria-props': 'error',
  'jsx-a11y/scope': 'error',
  'jsx-a11y/tabindex-no-positive': 'error',
};

/**
 * Backend role rules from the ESLint factory: console programs may log, and
 * new-cap does not assume capitalized calls are constructors because the
 * backend ecosystem constructs things like `express.Router()`.
 */
const BACKEND_ROLE_RULES: Record<string, OxlintRuleSetting> = {
  'new-cap': ['error', { capIsNew: false }],
  'no-console': 'off',
};

/**
 * The `@backstage/recommended` shareable config of the ESLint plugin,
 * applied to every role.
 */
const BACKSTAGE_RECOMMENDED_RULES: Record<string, OxlintRuleSetting> = {
  'backstage/no-deprecated-bui-tokens': 'warn',
  'backstage/no-forbidden-package-imports': 'error',
  'backstage/no-mixed-plugin-imports': ['warn'],
  'backstage/no-relative-monorepo-imports': 'error',
  'backstage/no-self-package-imports': 'error',
  'backstage/no-ui-css-imports-in-non-frontend': 'error',
  'backstage/no-undeclared-imports': 'error',
};

const RESTRICTED_IMPORT_PATTERNS = [
  // Prevent imports of stories or tests
  '*.stories*',
  '*.test*',
  '**/__testUtils__/**',
  '**/__mocks__/**',
];

/**
 * Builds the `no-restricted-imports` setting for a role, mirroring the
 * restricted imports of the ESLint factory. The React default and namespace
 * import ban is a `no-restricted-syntax` warning there and the winston
 * default-import ban a `no-restricted-syntax` error; Oxlint has no selector
 * rules, so both are folded into this native rule at its shared severity.
 *
 */
function createRestrictedImports(role: string): OxlintRuleSetting {
  if (FRONTEND_ROLES.has(role)) {
    return [
      'error',
      {
        paths: [
          {
            // Importing the entire Material UI icons packages impedes build
            // Performance as the list of icons is huge.
            name: '@material-ui/icons',
            message: "Please import '@material-ui/icons/<Icon>' instead.",
          },
          {
            message: "Please import '@material-ui/icons/<Icon>' instead.",
            name: '@material-ui/icons/', // because this is possible too ._.,
          },
          {
            // https://mui.com/material-ui/guides/minimizing-bundle-size/
            name: '@mui/material',
            message: "Please import '@mui/material/...' instead.",
          },
          ...builtinModules,
          {
            importNames: ['default'],
            message:
              'React default imports are deprecated. Follow the https://backstage.io/docs/tutorials/jsx-transform-migration migration guide for details.',
            name: 'react',
          },
        ],
        patterns: [
          // https://mui.com/material-ui/guides/minimizing-bundle-size/
          '@mui/*/*/*',
          ...RESTRICTED_IMPORT_PATTERNS,
        ],
      },
    ];
  }
  if (BACKEND_ROLES.has(role)) {
    return [
      'error',
      {
        paths: [
          {
            importNames: ['default'],
            message:
              'Default import from winston is not allowed, import `* as winston` instead.',
            name: 'winston',
          },
        ],
        patterns: [...RESTRICTED_IMPORT_PATTERNS],
      },
    ];
  }
  return ['error', { paths: [], patterns: [...RESTRICTED_IMPORT_PATTERNS] }];
}

/**
 * Assembles the base rule set for a role. Mirrors how the ESLint factory
 * layers its common, TypeScript, React, accessibility, and backend rules.
 *
 */
function createRulesForRole(role: string): Record<string, OxlintRuleSetting> {
  return {
    ...BASE_RULES,
    ...TYPESCRIPT_RULES,
    ...BACKSTAGE_RECOMMENDED_RULES,
    // Backend roles may log; common and frontend libraries may not.
    ...(BACKEND_ROLES.has(role)
      ? BACKEND_ROLE_RULES
      : { 'no-console': 'error' }),
    ...(FRONTEND_ROLES.has(role) ? { ...FRONTEND_RULES, ...A11Y_RULES } : {}),
    'import/newline-after-import': 'error',
    'no-restricted-imports': createRestrictedImports(role),
  };
}

module.exports = {
  BACKEND_ROLES,
  BACKSTAGE_RECOMMENDED_RULES,
  FRONTEND_ROLES,
  JS_UNUSED_VARS_OVERRIDE,
  createRulesForRole,
};
