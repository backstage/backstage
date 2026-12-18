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

// The strict rule additions, applied on top of the base rule set in the
// `strict` preset. The strict preset is intentionally more strict than the
// ESLint factory it replaces: it promotes everything the base preset
// enables to errors, turns several categories on, and adds the restrictions
// and curated rules below. The curation follows a single rule of thumb: a
// rule is on when it solves real bugs or the Backstage monorepo already
// follows it, and off when the monorepo does not follow it, so adopting the
// preset leaves a bounded cleanup rather than a flood. The FOLLOWED lists
// hold the second group: rules with no or only a few findings across the
// monorepo. Use native rule IDs in directives; Oxlint cannot read
// diagnostic codes here.

// @ts-check

/** @typedef {import('./oxlint-types').OxlintRuleSetting} OxlintRuleSetting */
/** @typedef {import('./oxlint-types').OxlintRuleValue} OxlintRuleValue */
/** @typedef {import('./oxlint-types').OxlintSeverity} OxlintSeverity */

const { FRONTEND_ROLES, BACKEND_ROLES } = require('./oxlint-rules-base.js');

// Correctness, suspicious and perf findings fail. Style rules only warn,
// because formatting is Prettier's job, and pedantic and nursery are
// curated below instead of turned on wholesale. Restriction warns as well:
// the category holds arbitrary target-platform bans such as
// no-async-await and no-commonjs that do not apply to this repository, so
// they must never fail the lint, but a warning keeps the remaining
// restriction rules visible.
/** @type {Record<string, OxlintSeverity>} */
const STRICT_CATEGORIES = {
  correctness: 'error',
  nursery: 'off',
  pedantic: 'off',
  perf: 'error',
  restriction: 'warn',
  style: 'warn',
  suspicious: 'error',
};

/** @type {Record<string, [OxlintSeverity, ...OxlintRuleValue[]]>} */
const STRICT_RULES = {
  'no-restricted-imports': [
    'error',
    {
      paths: [
        {
          importNames: ['default'],
          message: 'Use named imports from React instead',
          name: 'react',
        },
        {
          importNames: ['default'],
          message: 'Use named imports from winston instead',
          name: 'winston',
        },
      ],
    },
  ],
  'no-restricted-properties': [
    'error',
    {
      message: "Use .toLocaleLowerCase('en-US') instead",
      property: 'toLowerCase',
    },
    {
      message: "Use .toLocaleUpperCase('en-US') instead",
      property: 'toUpperCase',
    },
  ],
};

/**
 * Rules the strict preset enables in addition to the base rule set and the
 * restrictions above: the curated rules the base preset carried before it
 * was aligned with the ESLint factory, plus rules whose probe findings were
 * real bugs or showed the monorepo already follows them. The majority of
 * jsdoc rules are tag-hygiene checks that keep API reports and TSDoc
 * output wellformed; documenting every function is deliberately not
 * enforced.
 * @type {Record<string, OxlintRuleSetting>}
 */
const STRICT_EXTRA_RULES = {
  'import/no-duplicates': 'error',
  'oxc/no-const-enum': 'error',
  'promise/no-return-wrap': 'error',
  'typescript/no-explicit-any': 'error',
};

/** @type {Record<string, OxlintRuleSetting>} */
const STRICT_FOLLOWED_RULES = {
  'accessor-pairs': 'error',
  'array-callback-return': 'error',
  'default-case-last': 'error',
  'default-param-last': 'error',
  'func-name-matching': 'error',
  'grouped-accessor-pairs': 'error',
  'id-denylist': 'error',
  'id-match': 'error',
  'import/export': 'error',
  'import/named': 'error',
  'import/no-mutable-exports': 'error',
  'import/no-named-default': 'error',
  'jsdoc/check-access': 'error',
  'jsdoc/check-property-names': 'error',
  'jsdoc/empty-tags': 'error',
  'jsdoc/implements-on-classes': 'error',
  'jsdoc/no-bad-blocks': 'error',
  'jsdoc/no-blank-blocks': 'error',
  'jsdoc/no-defaults': 'error',
  'jsdoc/require-asterisk-prefix': 'error',
  'jsdoc/require-hyphen-before-param-description': 'error',
  'jsdoc/require-param-name': 'error',
  'jsdoc/require-property': 'error',
  'jsdoc/require-property-description': 'error',
  'jsdoc/require-property-name': 'error',
  'jsdoc/require-property-type': 'error',
  'jsdoc/require-returns-description': 'error',
  'jsdoc/require-template-description': 'error',
  'jsdoc/require-throws-description': 'error',
  'jsdoc/require-throws-type': 'error',
  'jsdoc/require-yields': 'error',
  'jsdoc/require-yields-description': 'error',
  'logical-assignment-operators': 'error',
  'max-nested-callbacks': 'error',
  'no-constructor-return': 'error',
  'no-extra-label': 'error',
  'no-label-var': 'error',
  'no-multi-assign': 'error',
  'no-object-constructor': 'error',
  'no-promise-executor-return': 'error',
  'no-prototype-builtins': 'error',
  'no-restricted-exports': 'error',
  'no-template-curly-in-string': 'error',
  'no-unreachable-loop': 'error',
  'no-useless-assignment': 'error',
  'no-useless-computed-key': 'error',
  'no-useless-return': 'error',
  'operator-assignment': 'error',
  'oxc/branches-sharing-code': 'error',
  'prefer-arrow-callback': 'error',
  'prefer-exponentiation-operator': 'error',
  'prefer-numeric-literals': 'error',
  'prefer-object-has-own': 'error',
  'prefer-regex-literals': 'error',
  'prefer-rest-params': 'error',
  'prefer-spread': 'error',
  'promise/no-nesting': 'error',
  'promise/no-return-in-finally': 'error',
  'sort-vars': 'error',
  'symbol-description': 'error',
  'typescript/adjacent-overload-signatures': 'error',
  'typescript/ban-ts-comment': 'error',
  'typescript/ban-tslint-comment': 'error',
  'typescript/class-literal-property-style': 'error',
  'typescript/consistent-generic-constructors': 'error',
  'typescript/no-empty-interface': 'error',
  'typescript/no-mixed-enums': 'error',
  'typescript/no-unnecessary-qualifier': 'error',
  'typescript/no-unsafe-function-type': 'error',
  'typescript/prefer-enum-initializers': 'error',
  'typescript/prefer-for-of': 'error',
  'typescript/prefer-function-type': 'error',
  'typescript/prefer-includes': 'error',
  'typescript/prefer-promise-reject-errors': 'error',
  'typescript/prefer-regexp-exec': 'error',
  'typescript/prefer-string-starts-ends-with': 'error',
  'typescript/prefer-ts-expect-error': 'error',
  'typescript/related-getter-setter-pairs': 'error',
  'typescript/require-await': 'error',
  'typescript/restrict-plus-operands': 'error',
  'typescript/switch-exhaustiveness-check': 'error',
  'typescript/unified-signatures': 'error',
  'unicorn/consistent-assert': 'error',
  'unicorn/consistent-date-clone': 'error',
  'unicorn/consistent-empty-array-spread': 'error',
  'unicorn/consistent-existence-index-check': 'error',
  'unicorn/consistent-template-literal-escape': 'error',
  'unicorn/custom-error-definition': 'error',
  'unicorn/empty-brace-spaces': 'error',
  'unicorn/error-message': 'error',
  'unicorn/escape-case': 'error',
  'unicorn/explicit-timer-delay': 'error',
  'unicorn/no-array-method-this-argument': 'error',
  'unicorn/no-console-spaces': 'error',
  'unicorn/no-hex-escape': 'error',
  'unicorn/no-immediate-mutation': 'error',
  'unicorn/no-instanceof-array': 'error',
  'unicorn/no-lonely-if': 'error',
  'unicorn/no-negation-in-equality-check': 'error',
  'unicorn/no-nested-ternary': 'error',
  'unicorn/no-new-buffer': 'error',
  'unicorn/no-object-as-default-parameter': 'error',
  'unicorn/no-static-only-class': 'error',
  'unicorn/no-this-assignment': 'error',
  'unicorn/no-typeof-undefined': 'error',
  'unicorn/no-unnecessary-array-flat-depth': 'error',
  'unicorn/no-unnecessary-array-splice-count': 'error',
  'unicorn/no-unnecessary-slice-end': 'error',
  'unicorn/no-unreadable-array-destructuring': 'error',
  'unicorn/no-unreadable-iife': 'error',
  'unicorn/no-useless-collection-argument': 'error',
  'unicorn/no-useless-iterator-to-array': 'error',
  'unicorn/no-useless-promise-resolve-reject': 'error',
  'unicorn/no-useless-switch-case': 'error',
  'unicorn/no-zero-fractions': 'error',
  'unicorn/number-literal-case': 'error',
  'unicorn/prefer-array-flat': 'error',
  'unicorn/prefer-array-index-of': 'error',
  'unicorn/prefer-array-some': 'error',
  'unicorn/prefer-bigint-literals': 'error',
  'unicorn/prefer-blob-reading-methods': 'error',
  'unicorn/prefer-class-fields': 'error',
  'unicorn/prefer-classlist-toggle': 'error',
  'unicorn/prefer-code-point': 'error',
  'unicorn/prefer-date-now': 'error',
  'unicorn/prefer-default-parameters': 'error',
  'unicorn/prefer-dom-node-append': 'error',
  'unicorn/prefer-dom-node-dataset': 'error',
  'unicorn/prefer-dom-node-remove': 'error',
  'unicorn/prefer-dom-node-text-content': 'error',
  'unicorn/prefer-import-meta-properties': 'error',
  'unicorn/prefer-keyboard-event-key': 'error',
  'unicorn/prefer-math-min-max': 'error',
  'unicorn/prefer-math-trunc': 'error',
  'unicorn/prefer-modern-dom-apis': 'error',
  'unicorn/prefer-native-coercion-functions': 'error',
  'unicorn/prefer-negative-index': 'error',
  'unicorn/prefer-number-coercion': 'error',
  'unicorn/prefer-object-from-entries': 'error',
  'unicorn/prefer-prototype-methods': 'error',
  'unicorn/prefer-query-selector': 'error',
  'unicorn/prefer-reflect-apply': 'error',
  'unicorn/prefer-regexp-test': 'error',
  'unicorn/prefer-response-static-json': 'error',
  'unicorn/prefer-single-call': 'error',
  'unicorn/prefer-string-trim-start-end': 'error',
  'unicorn/prefer-structured-clone': 'error',
  'unicorn/prefer-top-level-await': 'error',
  'unicorn/prefer-type-error': 'error',
  'unicorn/relative-url-style': 'error',
  'unicorn/require-array-join-separator': 'error',
  'unicorn/require-module-attributes': 'error',
  'unicorn/require-number-to-fixed-digits-argument': 'error',
  'unicorn/switch-case-break-position': 'error',
  'unicorn/throw-new-error': 'error',
  'vars-on-top': 'error',
};

/** @type {Record<string, OxlintRuleSetting>} */
const STRICT_FOLLOWED_FRONTEND_RULES = {
  'react/checked-requires-onchange-or-readonly': 'error',
  'react/display-name': 'error',
  'react/jsx-fragments': 'error',
  'react/jsx-handler-names': 'error',
  'react/jsx-no-target-blank': 'error',
  'react/jsx-pascal-case': 'error',
  'react/no-redundant-should-component-update': 'error',
  'react/no-set-state': 'error',
  'react/no-unescaped-entities': 'error',
  'react/prefer-es6-class': 'error',
  'react/require-render-return': 'error',
  'react/state-in-constructor': 'error',
};

/** @type {Record<string, OxlintRuleSetting>} */
const STRICT_FOLLOWED_BACKEND_RULES = {
  'node/callback-return': 'error',
  'node/no-mixed-requires': 'error',
};

/**
 * Assembles the additional strict rules for a role. Frontend roles also keep
 * the React key requirement and entity escaping, backend roles the Node.js
 * path concatenation check.
 * @param {string} role - Backstage package role.
 * @returns {Record<string, OxlintRuleSetting>} The strict rule additions for the role.
 */
function createStrictExtraRules(role) {
  return {
    ...STRICT_EXTRA_RULES,
    ...STRICT_FOLLOWED_RULES,
    ...(FRONTEND_ROLES.has(role)
      ? { ...STRICT_FOLLOWED_FRONTEND_RULES, 'react/jsx-key': 'error' }
      : {}),
    ...(BACKEND_ROLES.has(role)
      ? { ...STRICT_FOLLOWED_BACKEND_RULES, 'node/no-path-concat': 'error' }
      : {}),
  };
}

module.exports = {
  STRICT_CATEGORIES,
  STRICT_RULES,
  createStrictExtraRules,
};
