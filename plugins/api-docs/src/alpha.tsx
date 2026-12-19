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

import Grid from '@material-ui/core/Grid';

import {
  ApiBlueprint,
  PageBlueprint,
  createFrontendModule,
  createFrontendPlugin,
} from '@backstage/frontend-plugin-api';
import { z } from 'zod/v4';

import {
  ApiEntity,
  parseEntityRef,
  RELATION_HAS_PART,
} from '@backstage/catalog-model';

import { defaultDefinitionWidgets } from './components/ApiDefinitionCard';
import { rootRoute, registerComponentRouteRef } from './routes';
import { apiDocsConfigRef } from './config';
import { AppIcon } from '@backstage/core-components';

import {
  EntityCardBlueprint,
  EntityContentBlueprint,
} from '@backstage/plugin-catalog-react/alpha';
import { apiDocsTranslationRef as _apiDocsTranslationRef } from './translation';

const apiDocsConfigApi = ApiBlueprint.make({
  name: 'config',
  params: defineParams =>
    defineParams({
      api: apiDocsConfigRef,
      deps: {},
      factory: () => {
        const definitionWidgets = defaultDefinitionWidgets();
        return {
          getApiDefinitionWidget: (apiEntity: ApiEntity) => {
            return definitionWidgets.find(d => d.type === apiEntity.spec.type);
          },
        };
      },
    }),
});

const apiDocsExplorerPage = PageBlueprint.makeWithOverrides({
  name: 'api-docs',
  configSchema: {
    // Omitting columns and actions for now as their types are too complex to map to zod
    initiallySelectedFilter: z.enum(['owned', 'starred', 'all']).optional(),
  },
  factory(originalFactory, { config }) {
    return originalFactory({
      path: '/api-docs',
      routeRef: rootRoute,
      title: _apiDocsTranslationRef('page.title'),
      icon: <AppIcon fontSize="inherit" id="kind:api" />,
      loader: () =>
        import('./components/ApiExplorerPage/DefaultApiExplorerPage').then(
          m => (
            <m.NfsApiExplorerPage
              initiallySelectedFilter={config.initiallySelectedFilter}
            />
          ),
        ),
    });
  },
});

const apiDocsHasApisEntityCard = EntityCardBlueprint.make({
  name: 'has-apis',
  params: {
    // Omitting configSchema for now
    // We are skipping variants and columns are too complex to map to zod
    // See: https://github.com/backstage/backstage/pull/22619#discussion_r1477333252
    filter: entity => {
      return (
        entity.kind === 'Component' &&
        entity.relations?.some(
          ({ type, targetRef }) =>
            type.toLowerCase() === RELATION_HAS_PART &&
            parseEntityRef(targetRef).kind === 'API',
        )!!
      );
    },
    loader: () => import('./components/ApisCards').then(m => <m.HasApisCard />),
  },
});

const apiDocsDefinitionEntityCard = EntityCardBlueprint.make({
  name: 'definition',
  params: {
    filter: { kind: 'api' },
    loader: () =>
      import('./components/ApiDefinitionCard').then(m => (
        <m.ApiDefinitionCard />
      )),
  },
});

const apiDocsConsumedApisEntityCard = EntityCardBlueprint.make({
  name: 'consumed-apis',
  params: {
    // Omitting configSchema for now
    // We are skipping variants and columns are too complex to map to zod
    // See: https://github.com/backstage/backstage/pull/22619#discussion_r1477333252
    filter: { kind: 'component' },
    loader: () =>
      import('./components/ApisCards').then(m => <m.ConsumedApisCard />),
  },
});

const apiDocsProvidedApisEntityCard = EntityCardBlueprint.make({
  name: 'provided-apis',
  params: {
    // Omitting configSchema for now
    // We are skipping variants and columns are too complex to map to zod
    // See: https://github.com/backstage/backstage/pull/22619#discussion_r1477333252
    filter: { kind: 'component' },
    loader: () =>
      import('./components/ApisCards').then(m => <m.ProvidedApisCard />),
  },
});

const apiDocsConsumingComponentsEntityCard = EntityCardBlueprint.make({
  name: 'consuming-components',
  params: {
    // Omitting configSchema for now
    // We are skipping variants
    // See: https://github.com/backstage/backstage/pull/22619#discussion_r1477333252
    filter: { kind: 'api' },
    loader: () =>
      import('./components/ComponentsCards').then(m => (
        <m.ConsumingComponentsCard />
      )),
  },
});

const apiDocsProvidingComponentsEntityCard = EntityCardBlueprint.make({
  name: 'providing-components',
  params: {
    // Omitting configSchema for now
    // We are skipping variants
    // See: https://github.com/backstage/backstage/pull/22619#discussion_r1477333252
    filter: { kind: 'api' },
    loader: () =>
      import('./components/ComponentsCards').then(m => (
        <m.ProvidingComponentsCard />
      )),
  },
});

const apiDocsDefinitionEntityContent = EntityContentBlueprint.make({
  name: 'definition',
  params: {
    path: '/definition',
    title: 'Definition',
    group: 'documentation',
    filter: { kind: 'api' },
    loader: async () =>
      import('./components/ApiDefinitionCard').then(m => (
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <m.ApiDefinitionCard />
          </Grid>
        </Grid>
      )),
  },
});

const apiDocsApisEntityContent = EntityContentBlueprint.make({
  name: 'apis',
  params: {
    path: '/apis',
    title: 'APIs',
    group: 'development',
    filter: { kind: 'component' },
    loader: async () =>
      import('./components/ApisCards').then(m => (
        <Grid container spacing={3} alignItems="stretch">
          <Grid item xs={12}>
            <m.ProvidedApisCard />
          </Grid>
          <Grid item xs={12}>
            <m.ConsumedApisCard />
          </Grid>
        </Grid>
      )),
  },
});

const apiDocsExtensions = [
  apiDocsConfigApi,
  apiDocsExplorerPage,
  apiDocsHasApisEntityCard,
  apiDocsDefinitionEntityCard,
  apiDocsProvidedApisEntityCard,
  apiDocsConsumedApisEntityCard,
  apiDocsConsumingComponentsEntityCard,
  apiDocsProvidingComponentsEntityCard,
  apiDocsDefinitionEntityContent,
  apiDocsApisEntityContent,
];

/**
 * A frontend module that adds API documentation features to the catalog plugin.
 *
 * @alpha
 */
export const catalogModuleApiDocs = createFrontendModule({
  pluginId: 'catalog',
  extensions: apiDocsExtensions,
});

/**
 * @alpha
 * @deprecated The standalone `api-docs` frontend plugin is deprecated in favor of `catalogModuleApiDocs` (or the default export).
 * In the new frontend system, features that require the catalog should be registered as modules of the `catalog` plugin.
 */
export const apiDocsPlugin = createFrontendPlugin({
  pluginId: 'api-docs',
  title: 'APIs',
  icon: <AppIcon fontSize="inherit" id="kind:api" />,
  info: { packageJson: () => import('../package.json') },
  routes: {
    root: rootRoute,
  },
  externalRoutes: {
    registerApi: registerComponentRouteRef,
  },
  extensions: apiDocsExtensions,
});

export default Object.assign(catalogModuleApiDocs, {
  getExtension(id: string) {
    const extensionsById: Record<string, any> = {
      'entity-card:api-docs/definition': apiDocsDefinitionEntityCard,
      'entity-content:api-docs/definition': apiDocsDefinitionEntityContent,
      'api:api-docs/config': apiDocsConfigApi,
      'api:catalog/config': apiDocsConfigApi,
      'page:api-docs': apiDocsExplorerPage,
      'page:catalog/api-docs': apiDocsExplorerPage,
      'entity-card:api-docs/has-apis': apiDocsHasApisEntityCard,
      'entity-card:api-docs/provided-apis': apiDocsProvidedApisEntityCard,
      'entity-card:api-docs/consumed-apis': apiDocsConsumedApisEntityCard,
      'entity-card:api-docs/consuming-components':
        apiDocsConsumingComponentsEntityCard,
      'entity-card:api-docs/providing-components':
        apiDocsProvidingComponentsEntityCard,
      'entity-content:api-docs/apis': apiDocsApisEntityContent,
    };
    return extensionsById[id];
  },
});

/**
 * @alpha
 * @deprecated Import from `@backstage/plugin-api-docs` instead.
 */
export const apiDocsTranslationRef = _apiDocsTranslationRef;
