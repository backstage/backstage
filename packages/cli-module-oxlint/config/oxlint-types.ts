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
  name: string;
  specifier: string;
}
/**
 * A configuration override scoped to a set of files.
 * @public
 */
export interface OxlintOverride {
  files?: string[];
  plugins?: (string | OxlintPluginReference)[];
  rules?: Record<string, OxlintRuleSetting>;
  [key: string]: unknown;
}
