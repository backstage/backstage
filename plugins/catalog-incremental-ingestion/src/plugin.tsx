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
import {
  ApiBlueprint,
  coreApis,
  createFrontendPlugin,
} from '@backstage/frontend-plugin-api';
import {
  catalogIncrementalIngestionApiRef,
  CatalogIncrementalIngestionClient,
} from './api/api';

export const catalogIncrementalIngestionApi = ApiBlueprint.make({
  params: defineParams =>
    defineParams({
      api: catalogIncrementalIngestionApiRef,
      deps: {
        discoveryApi: coreApis.discovery,
        fetchApi: coreApis.fetch,
      },
      factory: ({ discoveryApi, fetchApi }) =>
        new CatalogIncrementalIngestionClient(discoveryApi, fetchApi),
    }),
});

/** @public */
export const catalogIncrementalIngestionPlugin = createFrontendPlugin({
  pluginId: 'catalog-incremental-ingestion',
  info: { packageJson: () => import('../package.json') },
  extensions: [catalogIncrementalIngestionApi],
});
