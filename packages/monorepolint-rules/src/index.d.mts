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

import type { RuleEntry, RuleModule } from '@monorepolint/config';

/** The recommended rules for a Backstage workspace. */
export function recommended(options: {
  /** Enable additional metadata checks for workspaces that publish packages. */
  publish: boolean;
}): RuleModule[];

type RuleFactory = (entry: RuleEntry<void>) => RuleModule;

/** Check that packages declaring Backstage metadata have a recognized role. */
export const packageRole: RuleFactory;
/** Synchronize exports, typesVersions and publishConfig. */
export const packageExports: RuleFactory;
/** Set the default sideEffects flag for web and common packages. */
export const sideEffects: RuleFactory;
/** Migrate ESLint factory paths. */
export const eslintFactoryPath: RuleFactory;
/** Set the repository directory relative to the workspace root. */
export const repository: RuleFactory;
/** Link plugins and modules. Requires includeWorkspaceRoot: true. */
export const pluginMetadata: RuleFactory;
/** Validate backstage.peerModules declarations. */
export const peerModules: RuleFactory;
