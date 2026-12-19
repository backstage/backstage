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

import { Linter, Rule, RuleTester as ESLintRuleTester } from 'eslint';

type FlatTestCase<T> = Omit<T, 'parser' | 'parserOptions' | 'globals'> & {
  languageOptions?: Linter.FlatConfig['languageOptions'];
};

interface FlatRuleTester {
  run(
    name: string,
    rule: Rule.RuleModule,
    tests: {
      valid: FlatTestCase<ESLintRuleTester.ValidTestCase>[];
      invalid: FlatTestCase<ESLintRuleTester.InvalidTestCase>[];
    },
  ): void;
}

const eslintMajor = Number(Linter.version.split('.')[0]);

/**
 * The flat config rule tester, which works the same on ESLint 8.57 and later.
 *
 * ESLint 8 ships it as `FlatRuleTester` from `eslint/use-at-your-own-risk`
 * and exports the eslintrc tester as `RuleTester`. ESLint 9 and later export
 * the flat config tester as `RuleTester` and no longer have `FlatRuleTester`.
 */
export const RuleTester: new (config?: Linter.FlatConfig) => FlatRuleTester =
  eslintMajor < 9
    ? require('eslint/use-at-your-own-risk').FlatRuleTester
    : ESLintRuleTester;
