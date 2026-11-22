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

import type { ESLint } from 'eslint';

/**
 * An ESLint class, along with the config format that it uses.
 */
export type ESLintClass = typeof ESLint & {
  configType: 'flat' | 'eslintrc';
};

/**
 * The `loadESLint` function from ESLint 8.57 and later, which the ESLint 8
 * type definitions don't include.
 */
export type LoadESLint = (options: { cwd: string }) => Promise<ESLintClass>;

/**
 * Loads the ESLint class to use for the given directory.
 *
 * This is the flat config class if an `eslint.config.js`, `eslint.config.mjs`
 * or `eslint.config.cjs` file is found in the directory or above it, or if
 * `ESLINT_USE_FLAT_CONFIG=true` is set, and the `.eslintrc` class otherwise or
 * if `ESLINT_USE_FLAT_CONFIG=false` is set, which is the same as the `eslint`
 * CLI of ESLint 8.57 does.
 */
export async function loadESLint(cwd: string): Promise<ESLintClass> {
  const eslint = require('eslint') as { loadESLint: LoadESLint };
  return eslint.loadESLint({ cwd });
}
