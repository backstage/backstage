/*
 * Copyright 2020 The Backstage Authors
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
/* We want to maintain the same information as an enum, so we disable the redeclaration warning */
/* eslint-disable @typescript-eslint/no-redeclare */

import type { CoreApis } from './coreApis';
import { createApiRef } from '../system';
import type { TranslationRefTuple } from '../../translation/TranslationRef';

// Retain documentation link targets in declarations.
export type { CoreApis };

/**
 * Feature flag descriptor.
 *
 * @public
 */
export type FeatureFlag = {
  name: string;
  pluginId: string;
  /**
   * A plain text description of the feature flag. If the flag also has a
   * `descriptionTranslation`, this is the default message of that translation.
   */
  description?: string;
  /**
   * A message reference for the description of the feature flag. When present
   * it should be resolved using the translation API and shown in place of the
   * plain `description`.
   */
  descriptionTranslation?: TranslationRefTuple<undefined>;
};

/**
 * Enum representing the state of a feature flag (inactive/active).
 *
 * @public
 */
export const FeatureFlagState = {
  /**
   * Feature flag inactive (disabled).
   */
  None: 0,
  /**
   * Feature flag active (enabled).
   */
  Active: 1,
} as const;

/**
 * @public
 */
export type FeatureFlagState =
  (typeof FeatureFlagState)[keyof typeof FeatureFlagState];

/**
 * @public
 */
export namespace FeatureFlagState {
  export type None = typeof FeatureFlagState.None;
  export type Active = typeof FeatureFlagState.Active;
}

/**
 * Options to use when saving feature flags.
 *
 * @public
 */
export type FeatureFlagsSaveOptions = {
  /**
   * The new feature flag states to save.
   */
  states: Record<string, FeatureFlagState>;

  /**
   * Whether the saves states should be merged into the existing ones, or replace them.
   *
   * Defaults to false.
   */
  merge?: boolean;
};

/**
 * The feature flags API is used to toggle functionality to users across plugins and Backstage.
 *
 * @remarks
 *
 * Plugins can use this API to register feature flags that they have available
 * for users to enable/disable, and this API will centralize the current user's
 * state of which feature flags they would like to enable.
 *
 * This is ideal for Backstage plugins, as well as your own App, to trial incomplete
 * or unstable upcoming features. Although there will be a common interface for users
 * to enable and disable feature flags, this API acts as another way to enable/disable.
 *
 * @public
 */
export interface FeatureFlagsApi {
  /**
   * Registers a new feature flag. Once a feature flag has been registered it
   * can be toggled by users, and read back to enable or disable features.
   */
  registerFlag(flag: FeatureFlag): void;

  /**
   * Get a list of all registered flags.
   */
  getRegisteredFlags(): FeatureFlag[];

  /**
   * Whether the feature flag with the given name is currently activated for the user.
   */
  isActive(name: string): boolean;

  /**
   * Save the user's choice of feature flag states.
   */
  save(options: FeatureFlagsSaveOptions): void;
}

/**
 * The {@link ApiRef} of {@link FeatureFlagsApi}.
 *
 * @public
 * @deprecated Use {@link CoreApis.featureFlags | coreApis.featureFlags} instead.
 */
export const featureFlagsApiRef = createApiRef<FeatureFlagsApi>().with({
  id: 'core.featureflags',
  pluginId: 'app',
});
