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

/* Preserve both the value and the namespaced types of the original export. */
/* eslint-disable @typescript-eslint/no-redeclare */

import * as frontend from '@backstage/frontend-plugin-api';

/**
 * @public
 * @deprecated Use `FeatureFlag` from `@backstage/frontend-plugin-api` instead.
 */
export type FeatureFlag = frontend.FeatureFlag;

/**
 * @public
 * @deprecated Use `FeatureFlagsApi` from `@backstage/frontend-plugin-api` instead.
 */
export type FeatureFlagsApi = frontend.FeatureFlagsApi;

/**
 * @public
 * @deprecated Use `FeatureFlagsSaveOptions` from `@backstage/frontend-plugin-api` instead.
 */
export type FeatureFlagsSaveOptions = frontend.FeatureFlagsSaveOptions;

/**
 * @public
 * @deprecated Use `FeatureFlagState` from `@backstage/frontend-plugin-api` instead.
 */
export type FeatureFlagState = frontend.FeatureFlagState;

/**
 * @public
 * @deprecated Use `FeatureFlagState` from `@backstage/frontend-plugin-api` instead.
 */
export const FeatureFlagState: typeof frontend.FeatureFlagState =
  frontend.FeatureFlagState;

/**
 * @public
 * @deprecated Use `FeatureFlagState` from `@backstage/frontend-plugin-api` instead.
 */
export namespace FeatureFlagState {
  export type None = frontend.FeatureFlagState.None;
  export type Active = frontend.FeatureFlagState.Active;
}

/**
 * @public
 * @deprecated Use `coreApis.featureFlags` from `@backstage/frontend-plugin-api` instead.
 */
export const featureFlagsApiRef: typeof frontend.featureFlagsApiRef =
  frontend.featureFlagsApiRef;
