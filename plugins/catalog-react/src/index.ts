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
 * A frontend library that helps other Backstage plugins interact with the catalog
 *
 * @packageDocumentation
 */

export type { CatalogApi } from '@backstage/catalog-client';
export { CATALOG_FILTER_EXISTS } from '@backstage/catalog-client';
export { catalogApiRef } from './api';
export * from './apis';
export * from './components';
export { EntityCardBlueprint } from './alpha/blueprints/EntityCardBlueprint';
export { EntityContentBlueprint } from './alpha/blueprints/EntityContentBlueprint';
export {
  EntityContentLayoutBlueprint,
  type EntityContentLayoutProps,
} from './alpha/blueprints/EntityContentLayoutBlueprint';
export {
  EntityHeaderLayoutBlueprint,
  type EntityHeaderLayoutProps,
} from './alpha/blueprints/EntityHeaderLayoutBlueprint';
export * from './hooks';
export * from './filters';
export type { EntityRouteParamsOptions } from './routes';
export { entityRouteParams, entityRouteRef } from './routes';
export * from './types';
export type { EntityCardType } from './alpha/blueprints/extensionData';
export * from './overridableComponents';
export { getEntityRelations, getEntitySourceLocation } from './utils';
export type { EntitySourceLocation } from './utils';
export * from './deprecated';
export { catalogReactTranslationRef } from './translation';
export {
  EntityContextMenuItemBlueprint,
  type EntityContextMenuItemParams,
} from './alpha/blueprints/EntityContextMenuItemBlueprint';
export type {
  EntityContextMenuItemData,
  EntityContextMenuItemUseProps,
} from './alpha/blueprints/extensionData';
