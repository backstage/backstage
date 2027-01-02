# @backstage/catalog-client

## 1.16.6-next.1

### Patch Changes

- 7cf6bb2: `catalogApiMock` now correctly handles entity filters with a list of values, such as `{ kind: ['component', 'api'], 'spec.owner': ['team-a', 'team-b'] }`. Previously the other keys of the filter were ignored.

## 1.16.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.10.5-next.0
  - @backstage/plugin-catalog-common@1.2.4-next.0
  - @backstage/errors@1.4.2-next.0
  - @backstage/filter-predicates@0.2.3-next.0

## 1.16.5

### Patch Changes

- e68118c: The generated OpenAPI request methods now accept an optional `AbortSignal` in their request options.
- fe8fa4c: Published packages that run on Node.js now declare the Node.js versions they support in the `engines` field of their `package.json`. Package managers can use it to warn about installs on unsupported Node.js versions, or to reject them when engine checks are strict.
- Updated dependencies
  - @backstage/catalog-model@1.10.4
  - @backstage/filter-predicates@0.2.2
  - @backstage/errors@1.4.1
  - @backstage/plugin-catalog-common@1.2.3

## 1.16.4

### Patch Changes

- 9c76a81: Documented that the `entities/by-query` endpoint currently applies only the first `orderField`; any additional order fields are ignored. Updated the OpenAPI spec parameter description and the Software Catalog API docs accordingly. No behavior change. Refs #17560.
- Updated dependencies
  - @backstage/errors@1.4.0
  - @backstage/catalog-model@1.10.3
  - @backstage/filter-predicates@0.2.1
  - @backstage/plugin-catalog-common@1.2.2

## 1.16.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.4.0-next.0
  - @backstage/catalog-model@1.10.3-next.0
  - @backstage/filter-predicates@0.2.1-next.0
  - @backstage/plugin-catalog-common@1.2.2-next.0

## 1.16.4-next.0

### Patch Changes

- 9c76a81: Documented that the `entities/by-query` endpoint currently applies only the first `orderField`; any additional order fields are ignored. Updated the OpenAPI spec parameter description and the Software Catalog API docs accordingly. No behavior change. Refs #17560.

## 1.16.3

### Patch Changes

- 6c74f3f: Fixed the conversion of legacy filters that happens when a request has both a `filter` and a `query`, so that it matches the semantics of the legacy filter query parameter. Empty filters no longer turn into a predicate that matches nothing, empty records no longer match everything, and string values take precedence over `CATALOG_FILTER_EXISTS` for the same key.
- aeb9393: The `InMemoryCatalogClient` test utility now matches entities the same way as the catalog backend. Both `filter` and `query` are evaluated against the same search rows that the backend builds for its search table, instead of `query` being evaluated against raw entity JSON. This affects `getEntities`, `getEntitiesByRefs`, `queryEntities`, `streamEntities`, and `getEntityFacets`.

  This fixes several cases where the fake returned different results than a real catalog, which may change the outcome of existing tests:

  - Relation shorthand such as `{ 'relations.hasMember': 'user:default/alice' }` now works in `query`, including with `$in`, `$hasPrefix`, `$exists`, `$contains`, and logical operators.
  - Field keys are matched case-insensitively in both `filter` and `query`. For example, `{ 'spec.dependsOn': ... }` previously never matched in `filter`, and `{ 'METADATA.NAME': ... }` never matched in `query`.
  - Entities without a `metadata.namespace` now match `{ 'metadata.namespace': 'default' }` in `query`.
  - Values longer than 200 characters can no longer be matched by value, but still satisfy `$exists: true`, as in the backend.
  - `metadata.name`, `metadata.namespace`, and `metadata.uid` always satisfy `$exists: true`, even when the entity has no value for them.
  - Predicates that the backend does not support are now rejected up front with an `InputError`, even when no entities would be evaluated. For example, an object `$contains` on any field other than `relations`, or a `relations` `$contains` without a `type`.
  - Entities that have keys differing only in casing, such as `spec.foo` and `spec.Foo`, now cause an `InputError` when matched, since the backend refuses to store such entities.

- e844921: `streamEntities` no longer asks the catalog backend to compute the total number of matching items, since that count is never part of the streamed result. This also applies to the catalog service in `@backstage/plugin-catalog-node`, which delegates to the client. The `totalItems` option of `StreamEntitiesRequest` is now deprecated and ignored.
- Updated dependencies
  - @backstage/errors@1.3.2
  - @backstage/filter-predicates@0.2.0
  - @backstage/catalog-model@1.10.2
  - @backstage/plugin-catalog-common@1.2.1

## 1.16.3-next.1

### Patch Changes

- 6c74f3f: Fixed the conversion of legacy filters that happens when a request has both a `filter` and a `query`, so that it matches the semantics of the legacy filter query parameter. Empty filters no longer turn into a predicate that matches nothing, empty records no longer match everything, and string values take precedence over `CATALOG_FILTER_EXISTS` for the same key.
- aeb9393: The `InMemoryCatalogClient` test utility now matches entities the same way as the catalog backend. Both `filter` and `query` are evaluated against the same search rows that the backend builds for its search table, instead of `query` being evaluated against raw entity JSON. This affects `getEntities`, `getEntitiesByRefs`, `queryEntities`, `streamEntities`, and `getEntityFacets`.

  This fixes several cases where the fake returned different results than a real catalog, which may change the outcome of existing tests:

  - Relation shorthand such as `{ 'relations.hasMember': 'user:default/alice' }` now works in `query`, including with `$in`, `$hasPrefix`, `$exists`, `$contains`, and logical operators.
  - Field keys are matched case-insensitively in both `filter` and `query`. For example, `{ 'spec.dependsOn': ... }` previously never matched in `filter`, and `{ 'METADATA.NAME': ... }` never matched in `query`.
  - Entities without a `metadata.namespace` now match `{ 'metadata.namespace': 'default' }` in `query`.
  - Values longer than 200 characters can no longer be matched by value, but still satisfy `$exists: true`, as in the backend.
  - `metadata.name`, `metadata.namespace`, and `metadata.uid` always satisfy `$exists: true`, even when the entity has no value for them.
  - Predicates that the backend does not support are now rejected up front with an `InputError`, even when no entities would be evaluated. For example, an object `$contains` on any field other than `relations`, or a `relations` `$contains` without a `type`.
  - Entities that have keys differing only in casing, such as `spec.foo` and `spec.Foo`, now cause an `InputError` when matched, since the backend refuses to store such entities.

- e844921: `streamEntities` no longer asks the catalog backend to compute the total number of matching items, since that count is never part of the streamed result. This also applies to the catalog service in `@backstage/plugin-catalog-node`, which delegates to the client. The `totalItems` option of `StreamEntitiesRequest` is now deprecated and ignored.

## 1.16.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.2-next.0
  - @backstage/filter-predicates@0.1.6-next.0
  - @backstage/catalog-model@1.10.2-next.0
  - @backstage/plugin-catalog-common@1.2.1-next.0

## 1.16.2

### Patch Changes

- 736d84e: Use locale-insensitive Unicode casing for consistent string handling across environments.
- Updated dependencies
  - @backstage/plugin-catalog-common@1.2.0
  - @backstage/catalog-model@1.10.1
  - @backstage/filter-predicates@0.1.5

## 1.16.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-common@1.2.0-next.0
  - @backstage/filter-predicates@0.1.5-next.1

## 1.16.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/filter-predicates@0.1.5-next.0

## 1.16.1

### Patch Changes

- Updated dependencies
  - @backstage/filter-predicates@0.1.4

## 1.16.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/filter-predicates@0.1.4-next.0

## 1.16.0

### Minor Changes

- 8f20cc2: `CatalogApi.queryEntities` now accepts a `totalItems` option (`'include'` or `'exclude'`, default `'include'`) on initial requests. Pass `'exclude'` to skip the `totalItems` count when the caller doesn't need it.

### Patch Changes

- 378784e: Moved dependencies that are re-exported in the public API from `devDependencies` to `dependencies`. These were incorrectly demoted in #33936 because the source code only uses type imports, but the types still appear in the published API surface and need to be resolvable by consumers at build time.

## 1.16.0-next.1

### Patch Changes

- 378784e: Moved dependencies that are re-exported in the public API from `devDependencies` to `dependencies`. These were incorrectly demoted in #33936 because the source code only uses type imports, but the types still appear in the published API surface and need to be resolvable by consumers at build time.

## 1.16.0-next.0

### Minor Changes

- 8f20cc2: `CatalogApi.queryEntities` now accepts a `totalItems` option (`'include'` or `'exclude'`, default `'include'`) on initial requests. Pass `'exclude'` to skip the `totalItems` count when the caller doesn't need it.

## 1.15.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.9.0
  - @backstage/errors@1.3.1
  - @backstage/filter-predicates@0.1.3

## 1.15.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.1-next.0
  - @backstage/catalog-model@1.8.1-next.0
  - @backstage/filter-predicates@0.1.3-next.0

## 1.15.0

### Minor Changes

- c384fff: **BREAKING PRODUCERS**: Added required `entityRef` field to the `Location` type, exposing the stable entity reference for each registered location. Any code that produces `Location` objects must now include this field. Added `updateLocation` method to `CatalogApi` for updating the type and target of an existing location.

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.0
  - @backstage/catalog-model@1.8.0
  - @backstage/filter-predicates@0.1.2

## 1.14.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.0-next.0
  - @backstage/catalog-model@1.7.8-next.0
  - @backstage/filter-predicates@0.1.2-next.0

## 1.14.0

### Minor Changes

- 972f686: Added support for the `query` field in `getEntitiesByRefs` requests, enabling predicate-based filtering with `$all`, `$any`, `$not`, `$exists`, `$in`, `$contains`, and `$hasPrefix` operators.
- 5d95e8e: Add an `onConflict` option to location creation that can refresh an existing location instead of throwing a conflict error.
- 56c908e: Added support for the `query` field in `getEntityFacets` requests, enabling predicate-based filtering with `$all`, `$any`, `$not`, `$exists`, `$in`, `$contains`, and `$hasPrefix` operators.
- 0fbcf23: Migrated OpenAPI schemas to 3.1.
- 51e23eb: Added predicate-based entity filtering via POST /entities/by-query endpoint.

  Supports `$all`, `$any`, `$not`, `$exists`, `$in`, `$hasPrefix`, and (partially) `$contains` operators for expressive entity queries. Integrated into the existing `queryEntities` flow with full cursor-based pagination, permission enforcement, and `totalItems` support.

  The catalog client's `queryEntities()` method automatically routes to the POST endpoint when a `query` predicate is provided.

### Patch Changes

- d2494d6: Minor update to catalog client docs
- Updated dependencies
  - @backstage/filter-predicates@0.1.1
  - @backstage/catalog-model@1.7.7

## 1.14.0-next.2

### Minor Changes

- 5d95e8e: Add an `onConflict` option to location creation that can refresh an existing location instead of throwing a conflict error.

## 1.14.0-next.1

### Minor Changes

- 972f686: Added support for the `query` field in `getEntitiesByRefs` requests, enabling predicate-based filtering with `$all`, `$any`, `$not`, `$exists`, `$in`, `$contains`, and `$hasPrefix` operators.
- 56c908e: Added support for the `query` field in `getEntityFacets` requests, enabling predicate-based filtering with `$all`, `$any`, `$not`, `$exists`, `$in`, `$contains`, and `$hasPrefix` operators.
- 0fbcf23: Migrated OpenAPI schemas to 3.1.
- 51e23eb: Added predicate-based entity filtering via POST /entities/by-query endpoint.

  Supports `$all`, `$any`, `$not`, `$exists`, `$in`, `$hasPrefix`, and (partially) `$contains` operators for expressive entity queries. Integrated into the existing `queryEntities` flow with full cursor-based pagination, permission enforcement, and `totalItems` support.

  The catalog client's `queryEntities()` method automatically routes to the POST endpoint when a `query` predicate is provided.

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.7.6
  - @backstage/errors@1.2.7
  - @backstage/filter-predicates@0.1.0

## 1.13.1-next.0

### Patch Changes

- d2494d6: Minor update to catalog client docs
- Updated dependencies
  - @backstage/catalog-model@1.7.6
  - @backstage/errors@1.2.7
  - @backstage/filter-predicates@0.1.0

## 1.13.0

### Minor Changes

- b4e8249: Implemented support for the new `queryLocations` and `streamLocations` that allow paginated/streamed and filtered location queries

### Patch Changes

- 9cf6762: Improved the `InMemoryCatalogClient` test utility to support ordering, pagination, full-text search, and field projection for entity query methods. Also fixed `getEntityFacets` to correctly handle multi-valued fields.
- Updated dependencies
  - @backstage/filter-predicates@0.1.0

## 1.12.2-next.0

### Patch Changes

- 9cf6762: Improved the `InMemoryCatalogClient` test utility to support ordering, pagination, full-text search, and field projection for entity query methods. Also fixed `getEntityFacets` to correctly handle multi-valued fields.

## 1.12.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.7.6

## 1.12.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.7.6-next.0
  - @backstage/errors@1.2.7

## 1.12.0

### Minor Changes

- 0e9ec44: Introduced new `streamEntities` async generator method for the catalog.

  Catalog API and Catalog Service now includes a `streamEntities` method that allows for streaming entities from the catalog.
  This method is designed to handle large datasets efficiently by processing entities in a stream rather than loading them
  all into memory at once. This is useful when you need to fetch a large number of entities but do not want to use pagination
  or fetch all entities at once.

  Example usage:

  ```ts
  const pageStream = catalogClient.streamEntities({ pageSize: 100 }, { token });
  for await (const page of pageStream) {
    // Handle page of entities
    for (const entity of page) {
      console.log(entity);
    }
  }
  ```

### Patch Changes

- 0efcc97: Updated generated schemas

## 1.12.0-next.0

### Minor Changes

- 0e9ec44: Introduced new `streamEntities` async generator method for the catalog.

  Catalog API and Catalog Service now includes a `streamEntities` method that allows for streaming entities from the catalog.
  This method is designed to handle large datasets efficiently by processing entities in a stream rather than loading them
  all into memory at once. This is useful when you need to fetch a large number of entities but do not want to use pagination
  or fetch all entities at once.

  Example usage:

  ```ts
  const pageStream = catalogClient.streamEntities({ pageSize: 100 }, { token });
  for await (const page of pageStream) {
    // Handle page of entities
    for (const entity of page) {
      console.log(entity);
    }
  }
  ```

## 1.11.0

### Minor Changes

- 6b608e7: Added the analyze-location endpoint to the CatalogClient

## 1.11.0-next.0

### Minor Changes

- 6b608e7: Added the analyze-location endpoint to the CatalogClient

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.7.5
  - @backstage/errors@1.2.7

## 1.10.2

### Patch Changes

- 6fb4143: allow arrays in the InMemoryCatalogClient to filter entities
- Updated dependencies
  - @backstage/catalog-model@1.7.5

## 1.10.2-next.0

### Patch Changes

- 6fb4143: allow arrays in the InMemoryCatalogClient to filter entities
- Updated dependencies
  - @backstage/catalog-model@1.7.5-next.0

## 1.10.1

### Patch Changes

- 22fad0d: Fixed `CatalogClient` error responses for `refreshEntity` and `addLocation`.
- Updated dependencies
  - @backstage/catalog-model@1.7.4
  - @backstage/errors@1.2.7

## 1.10.1-next.0

### Patch Changes

- 22fad0d: Fixed `CatalogClient` error responses for `refreshEntity` and `addLocation`.
- Updated dependencies
  - @backstage/catalog-model@1.7.4
  - @backstage/errors@1.2.7

## 1.10.0

### Minor Changes

- 1a003ff: Add `getLocations` method to `CatalogApi` and `CatalogClient`. This method calls the [`GET /locations`](https://backstage.io/docs/features/software-catalog/software-catalog-api/#get-locations) endpoint from the catalog backend.

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.7.4
  - @backstage/errors@1.2.7

## 1.10.0-next.0

### Minor Changes

- 1a003ff: Add `getLocations` method to `CatalogApi` and `CatalogClient`. This method calls the [`GET /locations`](https://backstage.io/docs/features/software-catalog/software-catalog-api/#get-locations) endpoint from the catalog backend.

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.7.3
  - @backstage/errors@1.2.7

## 1.9.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.7.3
  - @backstage/errors@1.2.7

## 1.9.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.7.3-next.0
  - @backstage/errors@1.2.7-next.0

## 1.9.0

### Minor Changes

- 384e494: Internal updates to generated code.

### Patch Changes

- d7e7836: Fixed a bug in the `queryEntities` method where errors were not being handled properly.
- Updated dependencies
  - @backstage/errors@1.2.6
  - @backstage/catalog-model@1.7.2

## 1.9.0-next.2

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.6-next.0
  - @backstage/catalog-model@1.7.2-next.0

## 1.9.0-next.1

### Minor Changes

- 384e494: Internal updates to generated code.

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.7.1
  - @backstage/errors@1.2.5

## 1.8.1-next.0

### Patch Changes

- d7e7836: Fixed a bug in the `queryEntities` method where errors were not being handled properly.
- Updated dependencies
  - @backstage/catalog-model@1.7.1
  - @backstage/errors@1.2.5

## 1.8.0

### Minor Changes

- 656d1ef: Internal update to use the updated generated code from `backstage-cli package schema openapi generate --client-package ...`.
- 31c4fe0: The client now automatically splits up very large `getEntitiesByRefs` calls into several smaller requests behind the scenes when needed. This ensures that each individual request does not exceed common Express.js request body limits or overload the server.

### Patch Changes

- 873f89a: Fix for certain filter fields in the `catalogApiMock` being case sensitive.
- Updated dependencies
  - @backstage/catalog-model@1.7.1
  - @backstage/errors@1.2.5

## 1.8.0-next.1

### Minor Changes

- 656d1ef: Internal update to use the updated generated code from `backstage-cli package schema openapi generate --client-package ...`.

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.7.0
  - @backstage/errors@1.2.4

## 1.8.0-next.0

### Minor Changes

- 31c4fe0: The client now automatically splits up very large `getEntitiesByRefs` calls into several smaller requests behind the scenes when needed. This ensures that each individual request does not exceed common Express.js request body limits or overload the server.

### Patch Changes

- 873f89a: Fix for certain filter fields in the `catalogApiMock` being case sensitive.
- Updated dependencies
  - @backstage/catalog-model@1.7.0
  - @backstage/errors@1.2.4

## 1.7.1

### Patch Changes

- 0040632: Add missing doc string to API
- Updated dependencies
  - @backstage/catalog-model@1.7.0
  - @backstage/errors@1.2.4

## 1.7.1-next.0

### Patch Changes

- 0040632: Add missing doc string to API
- Updated dependencies
  - @backstage/catalog-model@1.7.0
  - @backstage/errors@1.2.4

## 1.7.0

### Minor Changes

- 78475c3: Allow offset mode paging in entity list provider
- 29e57c7: Add catalog service mocks under the `/testUtils` subpath export.

### Patch Changes

- 1882cfe: Moved `getEntities` ordering to utilize database instead of having it inside catalog client

  Please note that the latest version of `@backstage/catalog-client` will not order the entities in the same way as before. This is because the ordering is now done in the database query instead of in the client. If you rely on the ordering of the entities, you may need to update your backend plugin or code to handle this change.

- Updated dependencies
  - @backstage/catalog-model@1.7.0
  - @backstage/errors@1.2.4

## 1.7.0-next.1

### Minor Changes

- 78475c3: Allow offset mode paging in entity list provider

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.6.0
  - @backstage/errors@1.2.4

## 1.6.7-next.0

### Patch Changes

- 1882cfe: Moved `getEntities` ordering to utilize database instead of having it inside catalog client

  Please note that the latest version of `@backstage/catalog-client` will not order the entities in the same way as before. This is because the ordering is now done in the database query instead of in the client. If you rely on the ordering of the entities, you may need to update your backend plugin or code to handle this change.

- Updated dependencies
  - @backstage/catalog-model@1.6.0
  - @backstage/errors@1.2.4

## 1.6.6

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.6.0
  - @backstage/errors@1.2.4

## 1.6.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.6.0-next.0
  - @backstage/errors@1.2.4

## 1.6.5

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.5.0

## 1.6.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.5.0-next.0
  - @backstage/errors@1.2.4

## 1.6.4

### Patch Changes

- dad7505: Fix the `CatalogClient::getEntities` method to only sort the resulting entities in case no `order`-parameter is provided.
- Updated dependencies
  - @backstage/catalog-model@1.4.5
  - @backstage/errors@1.2.4

## 1.6.4-next.0

### Patch Changes

- dad7505: Fix the `CatalogClient::getEntities` method to only sort the resulting entities in case no `order`-parameter is provided.
- Updated dependencies
  - @backstage/catalog-model@1.4.5
  - @backstage/errors@1.2.4

## 1.6.3

### Patch Changes

- 7e8a7c8: Added missing commas to the example of `queryEntities`
- Updated dependencies
  - @backstage/catalog-model@1.4.5
  - @backstage/errors@1.2.4

## 1.6.2

### Patch Changes

- 7e8a7c8: Added missing commas to the example of `queryEntities`
- Updated dependencies
  - @backstage/catalog-model@1.4.5
  - @backstage/errors@1.2.4

## 1.6.1

### Patch Changes

- 6f830bb: Allow passing optional filter to `getEntitiesByRefs`
- Updated dependencies
  - @backstage/errors@1.2.4
  - @backstage/catalog-model@1.4.5

## 1.6.1-next.1

### Patch Changes

- 6f830bb: Allow passing optional filter to `getEntitiesByRefs`
- Updated dependencies
  - @backstage/catalog-model@1.4.5-next.0
  - @backstage/errors@1.2.4-next.0

## 1.6.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.4-next.0
  - @backstage/catalog-model@1.4.5-next.0

## 1.6.0

### Minor Changes

- 43dad25: Add API to get location by entity
- 04907c3: Updates the OpenAPI specification title to plugin ID instead of package name.

### Patch Changes

- c04c42b: Internal updates to auto-generated files.
- Updated dependencies
  - @backstage/catalog-model@1.4.4
  - @backstage/errors@1.2.3

## 1.6.0-next.1

### Minor Changes

- 43dad25: Add API to get location by entity

### Patch Changes

- c04c42b: Internal updates to auto-generated files.
- Updated dependencies
  - @backstage/catalog-model@1.4.4-next.0
  - @backstage/errors@1.2.3

## 1.6.0-next.0

### Minor Changes

- 04907c3: Updates the OpenAPI specification title to plugin ID instead of package name.

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.4.3
  - @backstage/errors@1.2.3

## 1.5.2

### Patch Changes

- 883782e: Fix a bug in `getLocationByRef` that led to invalid backend calls
- Updated dependencies
  - @backstage/catalog-model@1.4.3
  - @backstage/errors@1.2.3

## 1.5.2-next.0

### Patch Changes

- 883782e: Fix a bug in `getLocationByRef` that led to invalid backend calls
- Updated dependencies
  - @backstage/catalog-model@1.4.3
  - @backstage/errors@1.2.3

## 1.5.0

### Minor Changes

- 3834067: The internals of `CatalogClient` are now auto-generated using the `backstage-repo-tools schema openapi generate-client` command.

### Patch Changes

- 82fa88b: Fixes a bug where some query parameters were double URL encoded.
- Updated dependencies
  - @backstage/catalog-model@1.4.3
  - @backstage/errors@1.2.3

## 1.5.0-next.1

### Patch Changes

- 82fa88b: Fixes a bug where some query parameters were double URL encoded.
- Updated dependencies
  - @backstage/catalog-model@1.4.3
  - @backstage/errors@1.2.3

## 1.5.0-next.0

### Minor Changes

- 38340678c3: The internals of `CatalogClient` are now auto-generated using the `backstage-repo-tools schema openapi generate-client` command.

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.4.3
  - @backstage/errors@1.2.3

## 1.4.6

### Patch Changes

- 4aa43f62aa: Updated dependency `cross-fetch` to `^4.0.0`.
- Updated dependencies
  - @backstage/catalog-model@1.4.3
  - @backstage/errors@1.2.3

## 1.4.5

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.4.3
  - @backstage/errors@1.2.3

## 1.4.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.4.3-next.0
  - @backstage/errors@1.2.3-next.0

## 1.4.4

### Patch Changes

- 406b786a2a2c: Mark package as being free of side effects, allowing more optimized Webpack builds.
- Updated dependencies
  - @backstage/catalog-model@1.4.2
  - @backstage/errors@1.2.2

## 1.4.4-next.2

### Patch Changes

- 406b786a2a2c: Mark package as being free of side effects, allowing more optimized Webpack builds.
- Updated dependencies
  - @backstage/catalog-model@1.4.2-next.2
  - @backstage/errors@1.2.2-next.0

## 1.4.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.4.2-next.1
  - @backstage/errors@1.2.1

## 1.4.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.4.2-next.0
  - @backstage/errors@1.2.1

## 1.4.3

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.1
  - @backstage/catalog-model@1.4.1

## 1.4.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.1-next.0
  - @backstage/catalog-model@1.4.1-next.0

## 1.4.2

### Patch Changes

- cc936b529676: Updated API docs
- Updated dependencies
  - @backstage/catalog-model@1.4.0
  - @backstage/errors@1.2.0

## 1.4.2-next.2

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.4.0-next.1
  - @backstage/errors@1.2.0-next.0

## 1.4.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.0-next.0
  - @backstage/catalog-model@1.4.0-next.0

## 1.4.2-next.0

### Patch Changes

- cc936b529676: Updated API docs
- Updated dependencies
  - @backstage/catalog-model@1.3.0
  - @backstage/errors@1.1.5

## 1.4.1

### Patch Changes

- c1c4e080b79: Fixed bug in `queryEntities` of `CatalogClient` where the `sortField` is supposed to be changed to `orderField`.
- Updated dependencies
  - @backstage/catalog-model@1.3.0
  - @backstage/errors@1.1.5

## 1.4.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.3.0-next.0
  - @backstage/errors@1.1.5

## 1.4.1-next.0

### Patch Changes

- c1c4e080b79: Fixed bug in `queryEntities` of `CatalogClient` where the `sortField` is supposed to be changed to `orderField`.
- Updated dependencies
  - @backstage/catalog-model@1.2.1
  - @backstage/errors@1.1.5

## 1.4.0

### Minor Changes

- 8c030b1826c: Add `queryEntities` method to `CatalogApi`.

### Patch Changes

- 52b0022dab7: Updated dependency `msw` to `^1.0.0`.
- c630360631f: Ensure that `getEntitiesByRefs` returns `undefined` instead of `null` for missing items
- Updated dependencies
  - @backstage/errors@1.1.5
  - @backstage/catalog-model@1.2.1

## 1.4.0-next.1

### Patch Changes

- 52b0022dab7: Updated dependency `msw` to `^1.0.0`.
- Updated dependencies
  - @backstage/errors@1.1.5-next.0
  - @backstage/catalog-model@1.2.1-next.1

## 1.4.0-next.0

### Minor Changes

- 8c030b1826: Add `queryEntities` method to `CatalogApi`.

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.2.1-next.0
  - @backstage/errors@1.1.4

## 1.3.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.2.0
  - @backstage/errors@1.1.4

## 1.3.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.2.0-next.1
  - @backstage/errors@1.1.4

## 1.3.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.6-next.0

## 1.3.0

### Minor Changes

- f75bf76330: Implemented support for the `order` directive on `getEntities`

### Patch Changes

- e23f13a573: Enable the `by-refs` endpoint to receive `fields` through the POST body as well as through query parameters.
- Updated dependencies
  - @backstage/catalog-model@1.1.5
  - @backstage/errors@1.1.4

## 1.3.0-next.2

### Patch Changes

- e23f13a573: Enable the `by-refs` endpoint to receive `fields` through the POST body as well as through query parameters.
- Updated dependencies
  - @backstage/catalog-model@1.1.5-next.1
  - @backstage/errors@1.1.4

## 1.3.0-next.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.5-next.1
  - @backstage/errors@1.1.4

## 1.3.0-next.0

### Minor Changes

- f75bf76330: Implemented support for the `order` directive on `getEntities`

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.5-next.0
  - @backstage/errors@1.1.4

## 1.2.0

### Minor Changes

- 00d90b520a: **BREAKING PRODUCERS**: Added a new `getEntitiesByRefs` endpoint to `CatalogApi`, for efficient batch fetching of entities by ref.

### Patch Changes

- 3280711113: Updated dependency `msw` to `^0.49.0`.
- Updated dependencies
  - @backstage/errors@1.1.4
  - @backstage/catalog-model@1.1.4

## 1.2.0-next.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.4-next.1
  - @backstage/errors@1.1.4-next.1

## 1.2.0-next.0

### Minor Changes

- 00d90b520a: **BREAKING PRODUCERS**: Added a new `getEntitiesByRefs` endpoint to `CatalogApi`, for efficient batch fetching of entities by ref.

### Patch Changes

- 3280711113: Updated dependency `msw` to `^0.49.0`.
- Updated dependencies
  - @backstage/catalog-model@1.1.4-next.0
  - @backstage/errors@1.1.4-next.0

## 1.1.2

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.3
  - @backstage/errors@1.1.3

## 1.1.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.3-next.0
  - @backstage/errors@1.1.3-next.0

## 1.1.1

### Patch Changes

- 4f2ac624b4: Renamed argument in `validateEntity` from `location` to `locationRef`
- Updated dependencies
  - @backstage/catalog-model@1.1.2
  - @backstage/errors@1.1.2

## 1.1.1-next.2

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.2-next.2
  - @backstage/errors@1.1.2-next.2

## 1.1.1-next.1

### Patch Changes

- 4f2ac624b4: Renamed argument in `validateEntity` from `location` to `locationRef`
- Updated dependencies
  - @backstage/catalog-model@1.1.2-next.1
  - @backstage/errors@1.1.2-next.1

## 1.1.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.2-next.0
  - @backstage/errors@1.1.2-next.0

## 1.1.0

### Minor Changes

- 65d1d4343f: Adding `validateEntity` method that calls `/validate-entity` endpoint.

### Patch Changes

- 7d47def9c4: Removed dependency on `@types/jest`.
- 667d917488: Updated dependency `msw` to `^0.47.0`.
- 87ec2ba4d6: Updated dependency `msw` to `^0.46.0`.
- bf5e9030eb: Updated dependency `msw` to `^0.45.0`.
- ef9ab322de: Minor API signatures cleanup
- Updated dependencies
  - @backstage/catalog-model@1.1.1
  - @backstage/errors@1.1.1

## 1.1.0-next.2

### Minor Changes

- 65d1d4343f: Adding `validateEntity` method that calls `/validate-entity` endpoint.

### Patch Changes

- 7d47def9c4: Removed dependency on `@types/jest`.
- Updated dependencies
  - @backstage/catalog-model@1.1.1-next.0
  - @backstage/errors@1.1.1-next.0

## 1.0.5-next.1

### Patch Changes

- 667d917488: Updated dependency `msw` to `^0.47.0`.
- 87ec2ba4d6: Updated dependency `msw` to `^0.46.0`.

## 1.0.5-next.0

### Patch Changes

- bf5e9030eb: Updated dependency `msw` to `^0.45.0`.
- ef9ab322de: Minor API signatures cleanup

## 1.0.4

### Patch Changes

- a70869e775: Updated dependency `msw` to `^0.43.0`.
- 8006d0f9bf: Updated dependency `msw` to `^0.44.0`.
- Updated dependencies
  - @backstage/catalog-model@1.1.0
  - @backstage/errors@1.1.0

## 1.0.4-next.2

### Patch Changes

- a70869e775: Updated dependency `msw` to `^0.43.0`.
- Updated dependencies
  - @backstage/catalog-model@1.1.0-next.3

## 1.0.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.0-next.1
  - @backstage/errors@1.1.0-next.0

## 1.0.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.0-next.0

## 1.0.3

### Patch Changes

- 8f7b1835df: Updated dependency `msw` to `^0.41.0`.
- 35bc0a7c27: Update README to point to catalog-react for frontend usage
- Updated dependencies
  - @backstage/catalog-model@1.0.3

## 1.0.3-next.0

### Patch Changes

- 8f7b1835df: Updated dependency `msw` to `^0.41.0`.
- Updated dependencies
  - @backstage/catalog-model@1.0.3-next.0

## 1.0.2

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.0.2

## 1.0.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.0.2-next.0

## 1.0.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.0.1

## 1.0.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.0.1-next.0

## 1.0.0

### Major Changes

- b58c70c223: This package has been promoted to v1.0! To understand how this change affects the package, please check out our [versioning policy](https://backstage.io/docs/overview/versioning-policy).

### Minor Changes

- 0163c41be2: **BREAKING**: Removed the deprecated `presence` field in the `Location` and `AddLocationRequest` types. This field was already being ignored by the catalog backend and can be safely removed.

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.0.0
  - @backstage/errors@1.0.0

## 0.9.0

### Minor Changes

- bf95bb806c: **BREAKING**: Removed previously deprecated `CatalogApi.getEntityByName`, please use `getEntityByRef` instead.
- a3eb3d2afa: **BREAKING**: Removed `CatalogClient.getLocationByEntity` and `CatalogClient.getOriginLocationByEntity` which had previously been deprecated. Please use `CatalogApi.getLocationByRef` instead. Note that this only affects you if you were using `CatalogClient` (the class) directly, rather than `CatalogApi` (the interface), since it has been removed from the interface in an earlier release.

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@0.13.0

## 0.9.0-next.0

### Minor Changes

- bf95bb806c: **BREAKING**: Removed previously deprecated `CatalogApi.getEntityByName`, please use `getEntityByRef` instead.
- a3eb3d2afa: **BREAKING**: Removed `CatalogClient.getLocationByEntity` and `CatalogClient.getOriginLocationByEntity` which had previously been deprecated. Please use `CatalogApi.getLocationByRef` instead. Note that this only affects you if you were using `CatalogClient` (the class) directly, rather than `CatalogApi` (the interface), since it has been removed from the interface in an earlier release.

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@0.13.0-next.0

## 0.8.0

### Minor Changes

- bb2ba5f10d: **BREAKING**: Removed the old deprecated request/response types:

  - `CatalogEntitiesRequest` - please use `GetEntitiesRequest` instead
  - `CatalogEntityAncestorsRequest` - please use `GetEntityAncestorsRequest` instead
  - `CatalogEntityAncestorsResponse` - please use `GetEntityAncestorsResponse` instead
  - `CatalogListResponse` - please use `GetEntitiesResponse` instead

### Patch Changes

- a52f69987a: **DEPRECATION**: Deprecated `getEntityByName` from `CatalogApi` and added `getEntityByRef` instead, which accepts both string and compound ref forms.
- 36aa63022b: Use `CompoundEntityRef` instead of `EntityName`, and `getCompoundEntityRef` instead of `getEntityName`, from `@backstage/catalog-model`.
- Updated dependencies
  - @backstage/catalog-model@0.12.0

## 0.7.2

### Patch Changes

- ed09ad8093: Updated usage of the `LocationSpec` type from `@backstage/catalog-model`, which is deprecated.
- 46dee04eba: Deprecated `AddLocationRequest.presence`, as it is already being ignored.
- 6e1cbc12a6: Added `CatalogApi.getEntityFacets`. Marking this as a breaking change since it
  is a non-optional addition to the API and depends on the backend being in place.
  If you are mocking this interface in your tests, you will need to add an extra
  `getEntityFacets: jest.fn()` or similar to that interface.
- Updated dependencies
  - @backstage/catalog-model@0.11.0

## 0.7.1

### Patch Changes

- Fix for the previous release with missing type declarations.
- Updated dependencies
  - @backstage/catalog-model@0.10.1
  - @backstage/errors@0.2.2

## 0.7.0

### Minor Changes

- 8eda0e7a9c: **BREAKING**: Removed the explicit `DiscoveryApi` and `FetchApi` export symbols,
  which were unnecessary duplicates from the well known core ones.

  The `CATALOG_FILTER_EXISTS` symbol's value has changed. However, this should not
  affect any code in practice.

- deaf6065db: Removed `CatalogApi.geLocationByEntity` and `CatalogApi.getOriginLocationByEntity`, and replaced them with `CatalogApi.getLocationByRef`.

  If you were using one of the two old methods, you can update your code as follows:

  ```diff
  -const originLocation = catalogApi.getOriginLocationByEntity(entity);
  +const originLocation = catalogApi.getLocationByRef(entity.metadata.annotations[ANNOTATION_ORIGIN_LOCATION]!);
  -const location = catalogApi.getLocationByEntity(entity);
  +const location = catalogApi.getLocationByRef(entity.metadata.annotations[ANNOTATION_LOCATION]!);
  ```

### Patch Changes

- 1ed305728b: Bump `node-fetch` to version 2.6.7 and `cross-fetch` to version 3.1.5
- c77c5c7eb6: Added `backstage.role` to `package.json`
- 216725b434: Updated to use new names for `parseLocationRef` and `stringifyLocationRef`
- 244d24ebc4: Export the `Location` type that was previously exported by the `@backstage/catalog-model` package.
- 538ca90790: Deprecated the following types used by the catalog client, and created new
  corresponding types to make them more consistent:

  - `CatalogEntitiesRequest` -> `GetEntitiesRequest`
  - `CatalogListResponse` was removed and generally replaced with `GetEntitiesResponse` (which does not use a type parameter argument)
  - `CatalogEntityAncestorsRequest`-> `GetEntityAncestorsRequest`
  - `CatalogEntityAncestorsResponse` -> `GetEntityAncestorsResponse`

- 27eccab216: Replaces use of deprecated catalog-model constants.
- Updated dependencies
  - @backstage/errors@0.2.1
  - @backstage/catalog-model@0.10.0

## 0.6.0

### Minor Changes

- f8633307c4: Fixed the return type of the catalog API `getEntityAncestors`, to match the
  actual server response shape.

  While this technically is a breaking change, the old shape has never worked at
  all if you tried to use it - so treating this as an immediately-shipped breaking
  bug fix.

## 0.5.5

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@0.9.10

## 0.5.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@0.9.10-next.0

## 0.5.4

### Patch Changes

- Updated dependencies
  - @backstage/errors@0.2.0
  - @backstage/catalog-model@0.9.9

## 0.5.3

### Patch Changes

- 7927005152: Add the ability to supply a custom `fetchApi`. In the default frontend app setup, this will use the `fetchApiRef` implementation.
- 5463c03b35: Add support for passing paging parameters to the getEntities call of the catalog client

## 0.5.2

### Patch Changes

- 3bf2238187: Update to the right version of @backstage/errors
- Updated dependencies
  - @backstage/catalog-model@0.9.7

## 0.5.1

### Patch Changes

- 39e92897e4: Improved API documentation for catalog-client.

## 0.5.0

### Minor Changes

- bb0f6b8a0f: Updates the `<EntitySwitch if={asyncMethod}/>` to accept asynchronous `if` functions.

  Adds the new `getEntityAncestors` method to `CatalogClient`.

  Updates the `<EntityProcessingErrorsPanel />` to make use of the ancestry endpoint to display errors for entities further up the ancestry tree. This makes it easier to discover issues where for example the origin location has been removed or malformed.

  `hasCatalogProcessingErrors()` is now changed to be asynchronous so any calls outside the already established entitySwitch need to be awaited.

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@0.9.4

## 0.4.0

### Minor Changes

- dbcaa6387a: Extends the `CatalogClient` interface with a `refreshEntity` method.

### Patch Changes

- 9ef2987a83: Update `AddLocationResponse` to optionally return `exists` to signal that the location already exists, this is only returned when calling `addLocation` in dryRun.
- Updated dependencies
  - @backstage/catalog-model@0.9.3
  - @backstage/config@0.1.10

## 0.3.19

### Patch Changes

- d1da88a19: Properly export all used types.
- Updated dependencies
  - @backstage/catalog-model@0.9.2
  - @backstage/errors@0.1.2
  - @backstage/config@0.1.9

## 0.3.18

### Patch Changes

- 11c370af2: Support filtering entities via property existence

## 0.3.17

### Patch Changes

- 71c936eb6: Export `CatalogRequestOptions` type

## 0.3.16

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@0.9.0

## 0.3.15

### Patch Changes

- ca080cab8: Don't crash if the entities response doesn't include the entities name and kind

## 0.3.14

### Patch Changes

- 45ef515d0: Return entities sorted alphabetically by ref
- Updated dependencies
  - @backstage/catalog-model@0.8.4

## 0.3.13

### Patch Changes

- 70bc30c5b: Display preview result final step.
- Updated dependencies [27a9b503a]
  - @backstage/catalog-model@0.8.2

## 0.3.12

### Patch Changes

- add62a455: Foundation for standard entity status values
- Updated dependencies [add62a455]
- Updated dependencies [704875e26]
  - @backstage/catalog-model@0.8.0

## 0.3.11

### Patch Changes

- d1b1306d9: Allow `filter` parameter to be specified multiple times
- Updated dependencies [d8b81fd28]
  - @backstage/catalog-model@0.7.8
  - @backstage/config@0.1.5

## 0.3.10

### Patch Changes

- 442f34b87: Make sure the `CatalogClient` escapes URL parameters correctly.
- Updated dependencies [bb5055aee]
- Updated dependencies [5d0740563]
  - @backstage/catalog-model@0.7.7

## 0.3.9

### Patch Changes

- 676ede643: Added the `getOriginLocationByEntity` and `removeLocationById` methods to the catalog client
- b196a4569: Avoid using Headers as it is not supported in the backend
- Updated dependencies [8488a1a96]
  - @backstage/catalog-model@0.7.5

## 0.3.8

### Patch Changes

- 8686eb38c: Throw the new `ResponseError` from `@backstage/errors`
- Updated dependencies [0434853a5]
  - @backstage/config@0.1.4

## 0.3.7

### Patch Changes

- 0b42fff22: Make use of parseLocationReference/stringifyLocationReference
- Updated dependencies [0b42fff22]
  - @backstage/catalog-model@0.7.4

## 0.3.6

### Patch Changes

- 6ed2b47d6: Include Backstage identity token in requests to backend plugins.
- 72b96e880: Add the `presence` argument to the `CatalogApi` to be able to register optional locations.

## 0.3.5

### Patch Changes

- Updated dependencies [def2307f3]
- Updated dependencies [a93f42213]
  - @backstage/catalog-model@0.7.0

## 0.3.4

### Patch Changes

- Updated dependencies [c911061b7]
- Updated dependencies [0e6298f7e]
- Updated dependencies [ac3560b42]
  - @backstage/catalog-model@0.6.0

## 0.3.3

### Patch Changes

- Updated dependencies [e3bd9fc2f]
- Updated dependencies [83b6e0c1f]
- Updated dependencies [e3bd9fc2f]
  - @backstage/config@0.1.2
  - @backstage/catalog-model@0.5.0

## 0.3.2

### Patch Changes

- Updated dependencies [08835a61d]
- Updated dependencies [a9fd599f7]
- Updated dependencies [bcc211a08]
  - @backstage/catalog-model@0.4.0

## 0.3.1

### Patch Changes

- Updated dependencies [1166fcc36]
- Updated dependencies [1185919f3]
  - @backstage/catalog-model@0.3.0

## 0.3.0

### Minor Changes

- 717e43de1: Changed the getEntities interface to (1) nest parameters in an object, (2) support field selection, and (3) return an object with an items field for future extension
