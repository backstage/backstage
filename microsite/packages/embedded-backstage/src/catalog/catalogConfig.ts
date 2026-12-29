// Adapted from https://github.com/christoph-jerolimov/astro-backstage-experiment by
// Christoph Jerolimov, used with permission.
import type { JsonValue } from '@backstage/types';

/**
 * Entries for `app.extensions` that turn off the parts of the catalog plugin that have nothing
 * to show for the few entities of these apps. The posts are about what is added.
 */
export const smallCatalog: JsonValue[] = [
  { 'entity-card:catalog/depends-on-resources': false },
  { 'entity-card:catalog/has-subcomponents': false },
  { 'catalog-filter:catalog/list': false },
  { 'catalog-filter:catalog/mode': false },
  { 'catalog-filter:catalog/namespace': false },
  { 'catalog-filter:catalog/processing-status': false },
];

/** The paths of pages of the catalog plugin, to start an app there. */
export const catalogPaths = {
  index: '/catalog',
  shopFrontend: '/catalog/default/component/shop-frontend',
  shopApi: '/catalog/default/component/shop-api',
  invoiceWorker: '/catalog/default/component/invoice-worker',
};
