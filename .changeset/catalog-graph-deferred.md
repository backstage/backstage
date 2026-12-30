---
'@backstage/plugin-catalog-graph': minor
---

**BREAKING**: The `catalogGraphApiRef` is now typed as `CatalogGraphApi | Promise<CatalogGraphApi>`, since an app that defers loading the plugin provides the API as a promise until the plugin has loaded. The `useApi` hook from `@backstage/frontend-plugin-api` unwraps the promise. If you read the API with `apis.get(catalogGraphApiRef)`, as a dependency of another API, or with the `useApi` hook from `@backstage/core-plugin-api`, you now need to await the value, or switch to the `useApi` hook from `@backstage/frontend-plugin-api`. Factories that provide the API, such as `createApiFactory({ api: catalogGraphApiRef, factory: () => new DefaultCatalogGraphApi() })`, keep working as before. Tests that provide the API with `TestApiRegistry` or `TestApiProvider` from `@backstage/test-utils` may need to cast the ref, for example to `ApiRef<CatalogGraphApi>`.

The plugin can now be deferred by apps that enable deferred loading, so that it is only loaded once its entity card is rendered or its page is visited. The type of `catalogGraphRouteRef` now records the ID of the page that it is used with.
