// Adapted from https://github.com/christoph-jerolimov/astro-backstage-experiment by
// Christoph Jerolimov, used with permission.
import type {
  EntityFilterQuery,
  GetEntitiesByRefsRequest,
  GetEntitiesRequest,
  GetEntityFacetsRequest,
  QueryEntitiesRequest,
} from '@backstage/catalog-client';
import { InMemoryCatalogClient } from '@backstage/catalog-client/testUtils';

type FilterRecord = Exclude<EntityFilterQuery, unknown[]>;

/**
 * Rewrites a filter so that no entry has a list of values: an entry with two lists becomes
 * one entry for every pair of their values. Both forms mean the same. A filter is a list of
 * entries, an entity has to match one of them, with all of its keys.
 */
export function expandFilter(filter: EntityFilterQuery): FilterRecord[] {
  return [filter]
    .flat()
    .flatMap((entry) =>
      Object.entries(entry).reduce<FilterRecord[]>(
        (expanded, [key, value]) =>
          expanded.flatMap((record) =>
            Array.isArray(value)
              ? value.map((one) => ({ ...record, [key]: one }))
              : [{ ...record, [key]: value }],
          ),
        [{}],
      ),
    );
}

function expanded<TRequest extends { filter?: EntityFilterQuery }>(request: TRequest): TRequest {
  return request.filter ? { ...request, filter: expandFilter(request.filter) } : request;
}

/**
 * The catalog client of the apps in the posts: it answers from a list of entities in the
 * browser. It is the `InMemoryCatalogClient` that Backstage has for tests, with one change.
 *
 * That client stops at the first key of a filter that has a list of values, and ignores the
 * keys after it. The card with what a team owns asks for a list of kinds and a list of
 * owners, and would get all entities of these kinds. Without lists, the client is right.
 */
export class BrowserCatalogClient extends InMemoryCatalogClient {
  getEntities(request?: GetEntitiesRequest) {
    return super.getEntities(request && expanded(request));
  }

  getEntitiesByRefs(request: GetEntitiesByRefsRequest) {
    return super.getEntitiesByRefs(expanded(request));
  }

  queryEntities(request?: QueryEntitiesRequest) {
    // A request for the next page has a cursor, and the cursor has the filter of the first.
    const first = request && !('cursor' in request) ? expanded(request) : request;
    return super.queryEntities(first);
  }

  getEntityFacets(request: GetEntityFacetsRequest) {
    return super.getEntityFacets(expanded(request));
  }
}
