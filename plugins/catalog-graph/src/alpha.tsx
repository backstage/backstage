/*
 * Copyright 2024 The Backstage Authors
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
  createFrontendModule,
  createFrontendPlugin,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';
import { z } from 'zod/v4';
import { RiMindMap } from '@remixicon/react';
import { EntityCardBlueprint } from '@backstage/plugin-catalog-react/alpha';
import { catalogGraphRouteRef, catalogEntityRouteRef } from './routes';
import { catalogGraphApiRef, DefaultCatalogGraphApi } from './api';
import { Direction } from './lib/types';

const CatalogGraphEntityCard = EntityCardBlueprint.makeWithOverrides({
  name: 'relations',
  configSchema: {
    kinds: z.array(z.string()).optional(),
    relations: z.array(z.string()).optional(),
    maxDepth: z.number().optional(),
    unidirectional: z.boolean().optional(),
    mergeRelations: z.boolean().optional(),
    showArrowHeads: z.boolean().optional(),
    direction: z.nativeEnum(Direction).optional(),
    relationPairs: z.array(z.tuple([z.string(), z.string()])).optional(),
    zoom: z.enum(['enabled', 'disabled', 'enable-on-click']).optional(),
    curve: z.enum(['curveStepBefore', 'curveMonotoneX']).optional(),
    // Skipping a "variant" config for now, defaulting to "gridItem" in the component
    // For more details, see this comment: https://github.com/backstage/backstage/pull/22619#discussion_r1477333252
    title: z.string().optional(),
    height: z.number().optional(),
  },
  factory(originalFactory, { config }) {
    return originalFactory({
      loader: async () =>
        import('./components/CatalogGraphCard').then(m => (
          <m.CatalogGraphCard {...config} />
        )),
    });
  },
});

const CatalogGraphPage = PageBlueprint.makeWithOverrides({
  name: 'catalog-graph',
  configSchema: {
    selectedKinds: z.array(z.string()).optional(),
    selectedRelations: z.array(z.string()).optional(),
    rootEntityRefs: z.array(z.string()).optional(),
    maxDepth: z.number().optional(),
    unidirectional: z.boolean().optional(),
    mergeRelations: z.boolean().optional(),
    showArrowHeads: z.boolean().optional(),
    direction: z.nativeEnum(Direction).optional(),
    showFilters: z.boolean().optional(),
    curve: z.enum(['curveStepBefore', 'curveMonotoneX']).optional(),
    kinds: z.array(z.string()).optional(),
    relations: z.array(z.string()).optional(),
    relationPairs: z.array(z.tuple([z.string(), z.string()])).optional(),
    zoom: z.enum(['enabled', 'disabled', 'enable-on-click']).optional(),
  },
  factory(originalFactory, { config }) {
    return originalFactory({
      path: '/catalog-graph',
      routeRef: catalogGraphRouteRef,
      title: 'Catalog Graph',
      icon: <RiMindMap />,
      loader: () =>
        import('./components/CatalogGraphPage/CatalogGraphPage').then(m => (
          <m.NfsCatalogGraphPage {...config} initialState={config} />
        )),
    });
  },
});

const CatalogGraphApi = ApiBlueprint.make({
  name: 'catalog-graph',
  params: defineParams =>
    defineParams({
      api: catalogGraphApiRef,
      deps: {},
      factory: () => new DefaultCatalogGraphApi(),
    }),
});

const catalogGraphExtensions = [
  CatalogGraphPage,
  CatalogGraphEntityCard,
  CatalogGraphApi,
];

/**
 * A frontend module that adds catalog graph features to the catalog plugin.
 *
 * @alpha
 */
export const catalogModuleCatalogGraph = createFrontendModule({
  pluginId: 'catalog',
  extensions: catalogGraphExtensions,
});

/**
 * @alpha
 * @deprecated The standalone `catalog-graph` frontend plugin is deprecated in favor of `catalogModuleCatalogGraph` (or the default export).
 * In the new frontend system, features that require the catalog should be registered as modules of the `catalog` plugin.
 */
export const catalogGraphPlugin = createFrontendPlugin({
  pluginId: 'catalog-graph',
  title: 'Catalog Graph',
  icon: <RiMindMap />,
  info: { packageJson: () => import('../package.json') },
  routes: {
    catalogGraph: catalogGraphRouteRef,
  },
  externalRoutes: {
    catalogEntity: catalogEntityRouteRef,
  },
  extensions: catalogGraphExtensions,
});

export default Object.assign(catalogModuleCatalogGraph, {
  getExtension(id: string) {
    const extensionsById: Record<string, any> = {
      'entity-card:catalog-graph/relations': CatalogGraphEntityCard,
      'api:catalog/catalog-graph': CatalogGraphApi,
      'api:catalog-graph': CatalogGraphApi,
      'page:catalog-graph': CatalogGraphPage,
      'page:catalog/catalog-graph': CatalogGraphPage,
    };
    return extensionsById[id];
  },
});

import { catalogGraphTranslationRef as _catalogGraphTranslationRef } from './translation';

/**
 * @alpha
 * @deprecated Import from `@backstage/plugin-catalog-graph` instead.
 */
export const catalogGraphTranslationRef = _catalogGraphTranslationRef;
