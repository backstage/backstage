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

// This package dogfoods the strict preset in nested mode, so the
// repository-wide runs lint it from the root process. An `oxlint.config.mts`
// wrapper, not a `.oxlintrc.js` one: a root-level process only discovers
// the JSON and TypeScript config names on its own. The factory is CommonJS
// whose `module.exports` is the function itself, so the wrapper reaches it
// through `createRequire`; the annotation keeps the call type-checked, and
// the override shows how the test framework of the consumer's choice is
// layered on top of the preset.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const createPackageConfig: (
  dir: string,
  options?: Record<string, unknown>,
) => unknown = require('@backstage/cli-module-oxlint/factory');

export default createPackageConfig(import.meta.dirname, {
  preset: 'strict',
  nested: true,
  // The wrapper is not linted by its own preset: the Backstage rules load
  // the ESLint machinery for every linted file, which the config wrapper
  // must not pull in. A `.oxlintrc.js` name was skipped as a dotfile; the
  // discovered TypeScript name is not, so it is excluded here
  ignorePatterns: ['oxlint.config.mts'],
  rules: {
    // The repository writes continued comment sentences in lowercase, and
    // the rule's fix capitalizes and reflows every comment line it touches
    // during `--fix`, which mangles multi-line comments.
    'capitalized-comments': 'off',
  },
  overrides: [
    {
      files: ['**/*.test.*', '**/__tests__/**'],
      plugins: ['jest'],
      rules: {
        'jest/no-focused-tests': 'error',
      },
    },
  ],
});
