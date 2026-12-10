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

// This package dogfoods the strict preset; the override shows how the test
// framework of the consumer's choice is layered on top of it.
module.exports = require('./config/oxlint-factory.ts')(__dirname, {
  preset: 'strict',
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
        // Tests synthesize Node.js objects such as child processes and
        // assert on the untyped CommonJS factory output; these assertions
        // mirror exactly what the checks run against.
        'typescript/no-unsafe-type-assertion': 'off',
        'typescript/no-unsafe-class-instance-assignment': 'off',
      },
    },
  ],
});
