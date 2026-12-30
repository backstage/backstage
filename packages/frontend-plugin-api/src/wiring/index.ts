/*
 * Copyright 2023 The Backstage Authors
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

export { coreExtensionData } from './coreExtensionData';
export { createExtension } from './createExtension';
export { type ExtensionDefinitionLiterals } from './ExtensionDefinitionLiterals';
export {
  type ExtensionDefinition,
  type ExtensionDefinitionAttachTo,
  type ExtensionDefinitionParameters,
  type CreateExtensionOptions,
  type OverridableExtensionDefinition,
} from './createExtension';
export {
  createExtensionInput,
  type ExtensionInput,
} from './createExtensionInput';
export {
  createExtensionDataRef,
  type ExtensionDataRef,
  type ExtensionDataValue,
  type ConfigurableExtensionDataRef,
} from './createExtensionDataRef';
export {
  createFrontendPlugin,
  type CreateFrontendPluginOptions,
  type FrontendPlugin,
  type OverridableFrontendPlugin,
  type FrontendPluginInfo,
  type FrontendPluginInfoOptions,
  type FrontendPluginLiterals,
  type RouteRefIdMismatch,
  type ValidateRouteRefIds,
} from './createFrontendPlugin';
export {
  createFrontendModule,
  type FrontendModule,
  type CreateFrontendModuleOptions,
} from './createFrontendModule';
export {
  createFrontendFeatureLoader,
  type FrontendFeatureLoader,
  type CreateFrontendFeatureLoaderOptions,
} from './createFrontendFeatureLoader';
export { type Extension } from './resolveExtensionDefinition';
export {
  type ExtensionDataContainer,
  type FeatureFlagConfig,
  type FrontendFeature,
} from './types';
export {
  type CreateExtensionBlueprintOptions,
  type ExtensionBlueprint,
  type ExtensionBlueprintParameters,
  type ExtensionBlueprintParams,
  type ExtensionBlueprintDefineParams,
  type MakeWithOverridesParamsLiterals,
  type OriginalFactoryLiterals,
  createExtensionBlueprint,
  createExtensionBlueprintParams,
} from './createExtensionBlueprint';
