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

/**
 * A Backstage plugin that helps represent API entities in the frontend
 *
 * @packageDocumentation
 */

import { apiDocsPlugin as _legacyPlugin } from './plugin';
import { apiDocsPlugin as _nfsPlugin } from './alpha';
import type { BackstagePlugin } from '@backstage/core-plugin-api';
import type { FrontendPlugin } from '@backstage/frontend-plugin-api';

export * from './components';
export type { ApiDocsConfig } from './config';
export { apiDocsConfigRef } from './config';
export {
  ApiExplorerPage,
  EntityApiDefinitionCard,
  EntityConsumedApisCard,
  EntityConsumingComponentsCard,
  EntityHasApisCard,
  EntityProvidedApisCard,
  EntityProvidingComponentsCard,
} from './plugin';
export { _legacyPlugin as plugin };
export { apiDocsTranslationRef } from './translation';

function createDualPlugin<
  TLegacy extends BackstagePlugin<any, any>,
  TNfs extends FrontendPlugin<any, any>,
>(legacy: TLegacy, nfs: TNfs): TLegacy & TNfs {
  const dual = nfs as TNfs & TLegacy;
  dual.getId = () => legacy.getId();
  dual.getApis = () => legacy.getApis();
  dual.getFeatureFlags = () => legacy.getFeatureFlags();
  dual.provide = ext => legacy.provide(ext);
  return dual;
}

/** @public */
export const apiDocsPlugin: BackstagePlugin<any, any> & FrontendPlugin =
  createDualPlugin(_legacyPlugin, _nfsPlugin);
