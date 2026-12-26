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

import { CatalogApi } from '@backstage/catalog-client';
import {
  configApiRef,
  identityApiRef,
  useApi,
  useApiHolder,
} from '@backstage/core-plugin-api';
import { catalogApiRef } from '../../api';
import { EntityFacetLoader } from './EntityFacetLoader';

// One loader per catalog API, shared by every consumer of that catalog API in
// the app, so that their requests can be batched and their results remembered
// together.
const instances = new WeakMap<CatalogApi, EntityFacetLoader>();

/**
 * Returns the app's shared entity facet loader.
 *
 * @internal
 */
export function useEntityFacetLoader(): EntityFacetLoader {
  const catalogApi = useApi(catalogApiRef);
  const apis = useApiHolder();

  let instance = instances.get(catalogApi);
  if (!instance) {
    const appBaseUrl = apis.get(configApiRef)?.getOptionalString('app.baseUrl');
    instance = new EntityFacetLoader({
      catalogApi,
      identityApi: apis.get(identityApiRef),
      // Keeps apart several Backstage apps on the same origin.
      storageKey: `backstage:catalog:entity-facets:${appBaseUrl ?? ''}`,
    });
    instances.set(catalogApi, instance);
  }
  return instance;
}
