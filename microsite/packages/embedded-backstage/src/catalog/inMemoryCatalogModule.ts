// Adapted from https://github.com/christoph-jerolimov/astro-backstage-experiment by
// Christoph Jerolimov, used with permission.
import { ApiBlueprint, createFrontendModule } from '@backstage/frontend-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import { BrowserCatalogClient } from './BrowserCatalogClient';
import { entities } from './entities';

/**
 * Replaces the catalog API of the catalog plugin. The API of the plugin sends requests to the
 * catalog backend, this one answers them from a list of entities in the browser.
 */
export const inMemoryCatalogModule = createFrontendModule({
  pluginId: 'catalog',
  extensions: [
    ApiBlueprint.make({
      params: (defineParams) =>
        defineParams({
          api: catalogApiRef,
          deps: {},
          factory: () => new BrowserCatalogClient({ entities }),
        }),
    }),
  ],
});
