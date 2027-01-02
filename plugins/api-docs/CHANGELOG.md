# @backstage/plugin-api-docs

## 0.14.11-next.2

### Patch Changes

- 53108fe: Prepared the published types for the React 19 type definitions. React 19 itself is not supported yet.
- Updated dependencies
  - @backstage/plugin-catalog-react@4.1.1-next.2
  - @backstage/core-components@0.18.18-next.2
  - @backstage/plugin-catalog@2.2.1-next.2
  - @backstage/frontend-plugin-api@1.2.0-next.1
  - @backstage/ui@0.20.2-next.2
  - @backstage/core-plugin-api@1.13.2-next.1
  - @backstage/plugin-permission-react@0.5.9-next.1

## 0.14.11-next.1

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.20.2-next.1
  - @backstage/catalog-model@1.10.5-next.0
  - @backstage/plugin-catalog-react@4.1.1-next.1
  - @backstage/core-components@0.18.18-next.1
  - @backstage/plugin-catalog@2.2.1-next.1
  - @backstage/frontend-plugin-api@1.1.1-next.0
  - @backstage/plugin-catalog-common@1.2.4-next.0
  - @backstage/core-plugin-api@1.13.2-next.0
  - @backstage/filter-predicates@0.2.3-next.0
  - @backstage/plugin-permission-react@0.5.9-next.0

## 0.14.11-next.0

### Patch Changes

- 078968f: Declared the types of exported components explicitly, so that their published type declarations stay the same across TypeScript versions, including TypeScript 7. This has no effect on how the components are used.
- be9f6d3: Updated dependency `@asyncapi/react-component` to `^3.0.0`.
- af08e22: In the new frontend system, page titles and sub-page tab titles can now be translated through the plugin's translation ref. Titles set in app configuration still take precedence in the default language.
- Updated dependencies
  - @backstage/plugin-catalog@2.2.1-next.0
  - @backstage/core-components@0.18.18-next.0
  - @backstage/ui@0.20.2-next.0
  - @backstage/plugin-catalog-react@4.1.1-next.0

## 0.14.10

### Patch Changes

- 6aa16db: The API definition card now shows its error message with Backstage UI, and the API type title no longer uses Material UI. The package no longer depends on `@material-ui/lab`.
- bc202d5: Fixed published type declarations that imported packages not declared as dependencies, which could fail to resolve with package managers that don't hoist dependencies, such as pnpm.
- Updated dependencies
  - @backstage/core-components@0.18.17
  - @backstage/catalog-model@1.10.4
  - @backstage/ui@0.20.1
  - @backstage/plugin-catalog@2.2.0
  - @backstage/plugin-catalog-react@4.1.0
  - @backstage/frontend-plugin-api@1.1.0
  - @backstage/filter-predicates@0.2.2
  - @backstage/plugin-permission-react@0.5.8
  - @backstage/plugin-catalog-common@1.2.3
  - @backstage/core-plugin-api@1.13.1

## 0.14.10-next.2

### Patch Changes

- bc202d5: Fixed published type declarations that imported packages not declared as dependencies, which could fail to resolve with package managers that don't hoist dependencies, such as pnpm.
- Updated dependencies
  - @backstage/core-components@0.18.17-next.2
  - @backstage/plugin-catalog@2.1.1-next.2
  - @backstage/plugin-catalog-react@4.0.1-next.2
  - @backstage/plugin-permission-react@0.5.8-next.1

## 0.14.10-next.1

### Patch Changes

- 6aa16db: The API definition card now shows its error message with Backstage UI, and the API type title no longer uses Material UI. The package no longer depends on `@material-ui/lab`.
- Updated dependencies
  - @backstage/core-components@0.18.17-next.1
  - @backstage/plugin-catalog@2.1.1-next.1
  - @backstage/plugin-catalog-react@4.0.1-next.1
  - @backstage/frontend-plugin-api@1.1.0-next.0
  - @backstage/ui@0.20.1-next.0
  - @backstage/core-plugin-api@1.13.1-next.0
  - @backstage/plugin-permission-react@0.5.8-next.0

## 0.14.10-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.17-next.0
  - @backstage/plugin-catalog@2.1.1-next.0
  - @backstage/plugin-catalog-react@4.0.1-next.0

## 0.14.9

### Patch Changes

- Bumped version to account for a patch release.

## 0.14.7

### Patch Changes

- a44c5eb: The AsyncAPI definition widget no longer resolves external references by default. References to whole external documents still render, with a placeholder naming the document that was not loaded; references that point into an external document (using a `#` fragment) fail to render with an error naming the reference. To resolve external references — for example to reach internal schema registries that require authentication — provide the `resolvers` prop to enable external reference resolution.
- 4bbc7a9: Removed explicit support for React 17: the peer dependency range for `react`, `react-dom` and `@types/react` is now `^18.0.0`. React 17 is no longer tested or guaranteed to work, although it may continue to work in some cases. See the [migration guide](https://backstage.io/docs/frontend-system/architecture/migrations#157).
- Updated dependencies
  - @backstage/frontend-plugin-api@1.0.0
  - @backstage/core-plugin-api@1.13.0
  - @backstage/plugin-catalog@2.1.0
  - @backstage/core-components@0.18.16
  - @backstage/plugin-catalog-react@4.0.0
  - @backstage/ui@0.20.0
  - @backstage/plugin-permission-react@0.5.7
  - @backstage/catalog-model@1.10.3
  - @backstage/plugin-catalog-common@1.2.2

## 0.14.7-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@2.0.11-next.2
  - @backstage/core-components@0.18.16-next.1
  - @backstage/ui@0.20.0-next.0
  - @backstage/frontend-plugin-api@0.19.0-next.2
  - @backstage/catalog-model@1.10.3-next.0
  - @backstage/core-plugin-api@1.12.12-next.2
  - @backstage/plugin-catalog-react@4.0.0-next.2
  - @backstage/plugin-catalog-common@1.2.2-next.0
  - @backstage/plugin-permission-react@0.5.7-next.1

## 0.14.7-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.12-next.1
  - @backstage/frontend-plugin-api@0.19.0-next.1
  - @backstage/plugin-catalog@2.0.11-next.1
  - @backstage/plugin-catalog-react@4.0.0-next.1

## 0.14.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.3-next.0
  - @backstage/core-plugin-api@1.12.12-next.0
  - @backstage/plugin-catalog@2.0.11-next.0
  - @backstage/plugin-catalog-react@4.0.0-next.0
  - @backstage/core-components@0.18.16-next.0
  - @backstage/plugin-permission-react@0.5.7-next.0

## 0.14.6

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.2
  - @backstage/ui@0.19.0
  - @backstage/plugin-catalog@2.0.10
  - @backstage/plugin-catalog-react@3.3.0
  - @backstage/core-components@0.18.15
  - @backstage/catalog-model@1.10.2
  - @backstage/core-plugin-api@1.12.11
  - @backstage/plugin-catalog-common@1.2.1
  - @backstage/plugin-permission-react@0.5.6

## 0.14.6-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.2-next.1
  - @backstage/plugin-catalog@2.0.10-next.3
  - @backstage/plugin-catalog-react@3.3.0-next.2
  - @backstage/core-components@0.18.15-next.3
  - @backstage/ui@0.19.0-next.0

## 0.14.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.15-next.0
  - @backstage/core-plugin-api@1.12.11-next.0
  - @backstage/frontend-plugin-api@0.18.2-next.0
  - @backstage/plugin-permission-react@0.5.6-next.0
  - @backstage/catalog-model@1.10.2-next.0
  - @backstage/plugin-catalog@2.0.10-next.0
  - @backstage/plugin-catalog-react@3.2.4-next.0
  - @backstage/plugin-catalog-common@1.2.1-next.0

## 0.14.5

### Patch Changes

- 736d84e: Use locale-insensitive Unicode casing for consistent string handling across environments.
- 4b643e3: Migrate plugin-api-docs to the configSchema API to remove the deprecated config.schema usage.
- Updated dependencies
  - @backstage/plugin-catalog@2.0.9
  - @backstage/core-components@0.18.14
  - @backstage/plugin-catalog-common@1.2.0
  - @backstage/ui@0.18.0
  - @backstage/catalog-model@1.10.1
  - @backstage/plugin-catalog-react@3.2.3
  - @backstage/frontend-plugin-api@0.18.1
  - @backstage/core-plugin-api@1.12.10
  - @backstage/plugin-permission-react@0.5.5

## 0.14.5-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-common@1.2.0-next.0
  - @backstage/plugin-catalog@2.0.9-next.2
  - @backstage/ui@0.18.0-next.2
  - @backstage/plugin-catalog-react@3.2.3-next.2
  - @backstage/core-components@0.18.14-next.2
  - @backstage/core-plugin-api@1.12.10-next.1
  - @backstage/frontend-plugin-api@0.18.1-next.1
  - @backstage/plugin-permission-react@0.5.5-next.1

## 0.14.5-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.14-next.1
  - @backstage/plugin-catalog@2.0.9-next.1
  - @backstage/frontend-plugin-api@0.18.1-next.0
  - @backstage/plugin-catalog-react@3.2.3-next.1
  - @backstage/ui@0.18.0-next.1
  - @backstage/core-plugin-api@1.12.10-next.0
  - @backstage/plugin-permission-react@0.5.5-next.0

## 0.14.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.17.2-next.0
  - @backstage/plugin-catalog-react@3.2.2-next.0
  - @backstage/plugin-catalog@2.0.9-next.0
  - @backstage/core-components@0.18.14-next.0

## 0.14.4

### Patch Changes

- b7085d1: Fixed deep linking in OpenAPI definition widget.
- a8b5ba6: Updated dependencies.
- Updated dependencies
  - @backstage/catalog-model@1.10.0
  - @backstage/core-components@0.18.13
  - @backstage/plugin-catalog@2.0.8
  - @backstage/core-plugin-api@1.12.9
  - @backstage/plugin-catalog-react@3.2.1
  - @backstage/ui@0.17.1
  - @backstage/frontend-plugin-api@0.18.0
  - @backstage/plugin-permission-react@0.5.4

## 0.14.4-next.2

### Patch Changes

- b7085d1: Fixed deep linking in OpenAPI definition widget.
- Updated dependencies
  - @backstage/core-plugin-api@1.12.9-next.1
  - @backstage/plugin-catalog-react@3.2.1-next.3
  - @backstage/plugin-catalog@2.0.8-next.3

## 0.14.4-next.1

### Patch Changes

- a8b5ba6: Updated dependencies.
- Updated dependencies
  - @backstage/plugin-catalog@2.0.8-next.2
  - @backstage/plugin-catalog-react@3.2.1-next.2
  - @backstage/frontend-plugin-api@0.18.0-next.0
  - @backstage/core-plugin-api@1.12.9-next.0
  - @backstage/core-components@0.18.13-next.2
  - @backstage/plugin-permission-react@0.5.4-next.0

## 0.14.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.13-next.0
  - @backstage/ui@0.17.1-next.0
  - @backstage/plugin-catalog@2.0.8-next.0
  - @backstage/plugin-catalog-react@3.2.1-next.0

## 0.14.3

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.3
  - @backstage/ui@0.17.0
  - @backstage/plugin-catalog@2.0.7
  - @backstage/plugin-catalog-react@3.2.0
  - @backstage/core-components@0.18.12
  - @backstage/core-plugin-api@1.12.8
  - @backstage/plugin-permission-react@0.5.3

## 0.14.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@2.0.7-next.0
  - @backstage/plugin-catalog-react@3.2.0-next.0
  - @backstage/ui@0.17.0-next.0
  - @backstage/frontend-plugin-api@0.17.3-next.0
  - @backstage/core-components@0.18.12-next.0
  - @backstage/core-plugin-api@1.12.8-next.0
  - @backstage/plugin-permission-react@0.5.3-next.0

## 0.14.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@2.0.6
  - @backstage/plugin-catalog-react@3.1.0
  - @backstage/core-components@0.18.11
  - @backstage/frontend-plugin-api@0.17.2
  - @backstage/ui@0.16.0
  - @backstage/core-plugin-api@1.12.7
  - @backstage/plugin-permission-react@0.5.2

## 0.14.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.2-next.0
  - @backstage/core-components@0.18.11-next.1
  - @backstage/ui@0.15.1-next.0
  - @backstage/core-plugin-api@1.12.7-next.0
  - @backstage/plugin-catalog@2.0.6-next.1
  - @backstage/plugin-catalog-react@3.0.1-next.1
  - @backstage/plugin-permission-react@0.5.2-next.0

## 0.14.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@3.0.1-next.0
  - @backstage/plugin-catalog@2.0.6-next.0
  - @backstage/core-components@0.18.11-next.0

## 0.14.1

### Patch Changes

- f635139: Limited `@remixicon/react` dependency to versions below 4.9.0 due to a license change in that release.
- 44d77e9: Removed separate nav item extensions. Sidebar entries are now provided via `title` and `icon` on each plugin's page extension.
- Updated dependencies
  - @backstage/catalog-model@1.9.0
  - @backstage/core-components@0.18.10
  - @backstage/ui@0.15.0
  - @backstage/plugin-catalog@2.0.5
  - @backstage/frontend-plugin-api@0.17.0
  - @backstage/core-plugin-api@1.12.6
  - @backstage/plugin-catalog-react@3.0.0
  - @backstage/plugin-catalog-common@1.1.10
  - @backstage/plugin-permission-react@0.5.1

## 0.14.1-next.1

### Patch Changes

- f635139: Limited `@remixicon/react` dependency to versions below 4.9.0 due to a license change in that release.
- Updated dependencies
  - @backstage/ui@0.15.0-next.1
  - @backstage/frontend-plugin-api@0.17.0-next.1
  - @backstage/catalog-model@1.8.1-next.1
  - @backstage/core-plugin-api@1.12.6-next.1
  - @backstage/plugin-catalog-react@2.1.5-next.1

## 0.14.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.10-next.0
  - @backstage/ui@0.15.0-next.0
  - @backstage/plugin-catalog-react@2.1.5-next.0
  - @backstage/frontend-plugin-api@0.17.0-next.0
  - @backstage/plugin-catalog@2.0.5-next.0
  - @backstage/catalog-model@1.8.1-next.0
  - @backstage/core-plugin-api@1.12.6-next.0
  - @backstage/plugin-catalog-common@1.1.10-next.0
  - @backstage/plugin-permission-react@0.5.1-next.0

## 0.14.0

### Minor Changes

- b871d4e: Use Entity Presentation API for entity display in api-docs plugin

### Patch Changes

- da17844: Update readme to add instructions for custom api base URL
- Updated dependencies
  - @backstage/ui@0.14.0
  - @backstage/plugin-catalog@2.0.2
  - @backstage/catalog-model@1.8.0
  - @backstage/plugin-catalog-react@2.1.2
  - @backstage/frontend-plugin-api@0.16.0
  - @backstage/core-components@0.18.9
  - @backstage/plugin-permission-react@0.5.0
  - @backstage/core-plugin-api@1.12.5
  - @backstage/plugin-catalog-common@1.1.9

## 0.13.6-next.2

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.14.0-next.2
  - @backstage/plugin-catalog@2.0.2-next.2
  - @backstage/core-components@0.18.9-next.1
  - @backstage/plugin-catalog-react@2.1.2-next.2
  - @backstage/catalog-model@1.7.8-next.0
  - @backstage/core-plugin-api@1.12.5-next.2
  - @backstage/frontend-plugin-api@0.16.0-next.2
  - @backstage/plugin-catalog-common@1.1.9-next.0
  - @backstage/plugin-permission-react@0.4.42-next.1

## 0.13.6-next.1

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.14.0-next.1
  - @backstage/plugin-catalog-react@2.1.2-next.1
  - @backstage/frontend-plugin-api@0.16.0-next.1
  - @backstage/core-components@0.18.9-next.0
  - @backstage/core-plugin-api@1.12.5-next.1
  - @backstage/plugin-catalog@2.0.2-next.1

## 0.13.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@2.0.2-next.0
  - @backstage/ui@0.14.0-next.0
  - @backstage/plugin-catalog-react@2.1.1-next.0
  - @backstage/core-components@0.18.9-next.0
  - @backstage/frontend-plugin-api@0.15.2-next.0
  - @backstage/core-plugin-api@1.12.5-next.0
  - @backstage/catalog-model@1.7.7
  - @backstage/plugin-catalog-common@1.1.8
  - @backstage/plugin-permission-react@0.4.42-next.0

## 0.13.5

### Patch Changes

- 9c9d425: Fixed invisible text in parameter input fields when using dark mode in OpenAPI definition pages
- 538c985: Updated installation documentation to use feature discovery as the default.
- 30e08df: Added default entity content groups for the API docs entity content tabs. The API definition tab defaults to the `documentation` group and the APIs tab defaults to the `development` group.
- c548a0f: Migrated entity table cards (`ConsumedApisCard`, `ProvidedApisCard`, `HasApisCard`, `ConsumingComponentsCard`, `ProvidingComponentsCard`) to use BUI when no legacy props are passed. The old `variant`, `columns`, and `tableOptions` props are deprecated but still supported — passing any of them triggers the legacy MUI-based rendering. The new `columnConfig` prop accepts `EntityColumnConfig[]` for BUI-based rendering.
- aa29b50: New frontend system pages now use the default plugin header together with `HeaderPage` instead of the legacy core page header pattern.
- 3f36ce1: Updated alpha plugin icons to follow the new frontend icon sizing rules when rendered in plugin and navigation surfaces.
- 0be2541: Promoted the plugin's translation ref to the stable package entry point. It was previously only available through the alpha entry point.
- ca277ef: Updated dependency `graphiql` to `3.9.0` to address security vulnerability in `markdown-it` package.
  Updated dependency `@graphiql/react` to `0.29.0` to match the version used by `graphiql`.
  Moved dependency `graphql-config` to `devDependencies` as it is needed only for types.
- Updated dependencies
  - @backstage/plugin-catalog-react@2.1.0
  - @backstage/ui@0.13.0
  - @backstage/core-plugin-api@1.12.4
  - @backstage/core-components@0.18.8
  - @backstage/frontend-plugin-api@0.15.0
  - @backstage/plugin-catalog@2.0.0
  - @backstage/plugin-permission-react@0.4.41
  - @backstage/catalog-model@1.7.7

## 0.13.5-next.2

### Patch Changes

- ca277ef: Updated dependency `graphiql` to `3.9.0` to address security vulnerability in `markdown-it` package.
  Updated dependency `@graphiql/react` to `0.29.0` to match the version used by `graphiql`.
  Moved dependency `graphql-config` to `devDependencies` as it is needed only for types.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.15.0-next.1
  - @backstage/core-plugin-api@1.12.4-next.1
  - @backstage/plugin-catalog-react@2.1.0-next.2
  - @backstage/core-components@0.18.8-next.1
  - @backstage/plugin-catalog@2.0.0-next.2

## 0.13.5-next.1

### Patch Changes

- 30e08df: Added default entity content groups for the API docs entity content tabs. The API definition tab defaults to the `documentation` group and the APIs tab defaults to the `development` group.
- Updated dependencies
  - @backstage/plugin-catalog@1.34.0-next.1
  - @backstage/plugin-catalog-react@2.1.0-next.1
  - @backstage/catalog-model@1.7.6
  - @backstage/core-components@0.18.8-next.0
  - @backstage/core-plugin-api@1.12.4-next.0
  - @backstage/frontend-plugin-api@0.14.2-next.0
  - @backstage/plugin-catalog-common@1.1.8
  - @backstage/plugin-permission-react@0.4.41-next.0

## 0.13.5-next.0

### Patch Changes

- 9c9d425: Fixed invisible text in parameter input fields when using dark mode in OpenAPI definition pages
- Updated dependencies
  - @backstage/frontend-plugin-api@0.14.2-next.0
  - @backstage/plugin-catalog@1.33.1-next.0
  - @backstage/plugin-catalog-react@2.0.1-next.0
  - @backstage/catalog-model@1.7.6
  - @backstage/core-components@0.18.8-next.0
  - @backstage/core-plugin-api@1.12.4-next.0
  - @backstage/plugin-catalog-common@1.1.8
  - @backstage/plugin-permission-react@0.4.41-next.0

## 0.13.4

### Patch Changes

- ac9bead: Added `@backstage/frontend-test-utils` dev dependency.
- 7455dae: Use node prefix on native imports
- 7feb83b: Adjusted to use the new `@backstage/filter-predicates` types for predicate expressions.
- 491a06c: Add the ability to show icons for the tabs on the entity page (new frontend)
- 4183614: Updated usage of deprecated APIs in the new frontend system.
- 018ca87: Added `title` and `icon` to the plugin definition for the new frontend system.
- 629c3ec: Add `tableOptions` and `title` to Components cards of APIs
- a7e0d50: Updated `react-router-dom` peer dependency to `^6.30.2` and explicitly disabled v7 future flags to suppress deprecation warnings.
- Updated dependencies
  - @backstage/plugin-catalog-react@2.0.0
  - @backstage/core-components@0.18.7
  - @backstage/plugin-catalog@1.33.0
  - @backstage/frontend-plugin-api@0.14.0
  - @backstage/core-plugin-api@1.12.3
  - @backstage/plugin-permission-react@0.4.40
  - @backstage/plugin-catalog-common@1.1.8

## 0.13.4-next.2

### Patch Changes

- ac9bead: Added `@backstage/frontend-test-utils` dev dependency.
- 7feb83b: Adjusted to use the new `@backstage/filter-predicates` types for predicate expressions.
- 491a06c: Add the ability to show icons for the tabs on the entity page (new frontend)
- 4183614: Updated usage of deprecated APIs in the new frontend system.
- a7e0d50: Prepare for React Router v7 migration by updating to v6.30.2 across all NFS packages and enabling v7 future flags. Convert routes from splat paths to parent/child structure with Outlet components.
- Updated dependencies
  - @backstage/plugin-catalog-react@2.0.0-next.2
  - @backstage/plugin-catalog@1.33.0-next.2
  - @backstage/frontend-plugin-api@0.14.0-next.2
  - @backstage/core-components@0.18.7-next.2
  - @backstage/core-plugin-api@1.12.3-next.1
  - @backstage/plugin-permission-react@0.4.40-next.1

## 0.13.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.22.0-next.1
  - @backstage/plugin-catalog@1.33.0-next.1
  - @backstage/frontend-plugin-api@0.14.0-next.1
  - @backstage/core-components@0.18.7-next.1

## 0.13.4-next.0

### Patch Changes

- 7455dae: Use node prefix on native imports
- Updated dependencies
  - @backstage/plugin-catalog-react@1.21.6-next.0
  - @backstage/core-components@0.18.6-next.0
  - @backstage/frontend-plugin-api@0.14.0-next.0
  - @backstage/core-plugin-api@1.12.2-next.0
  - @backstage/plugin-catalog@1.32.3-next.0
  - @backstage/catalog-model@1.7.6
  - @backstage/plugin-catalog-common@1.1.8-next.0
  - @backstage/plugin-permission-react@0.4.40-next.0

## 0.13.3

### Patch Changes

- 0216090: Updated dependency `@types/swagger-ui-react` to `^5.0.0`.
- abeba2b: Fix types with new bumped dependency
- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.3
  - @backstage/plugin-catalog@1.32.2
  - @backstage/core-components@0.18.5
  - @backstage/plugin-catalog-react@1.21.5

## 0.13.3-next.2

### Patch Changes

- 0216090: Updated dependency `@types/swagger-ui-react` to `^5.0.0`.
- abeba2b: Fix types with new bumped dependency
- Updated dependencies
  - @backstage/plugin-catalog@1.32.2-next.2

## 0.13.3-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.5-next.0
  - @backstage/plugin-catalog@1.32.2-next.1
  - @backstage/plugin-catalog-react@1.21.5-next.1

## 0.13.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@1.32.2-next.0
  - @backstage/plugin-catalog-react@1.21.5-next.0
  - @backstage/frontend-plugin-api@0.13.2

## 0.13.2

### Patch Changes

- f3f84f1: Minor extension type updates after frontend API bump
- d02db50: Remove unnecessary use of `compatWrapper` and `convertLegacyRouteRef`(s) for the new frontend system.
- Updated dependencies
  - @backstage/plugin-catalog@1.32.1
  - @backstage/frontend-plugin-api@0.13.2
  - @backstage/core-components@0.18.4
  - @backstage/plugin-catalog-react@1.21.4
  - @backstage/core-plugin-api@1.12.1
  - @backstage/plugin-permission-react@0.4.39

## 0.13.2-next.1

### Patch Changes

- f3f84f1: Minor extension type updates after frontend API bump
- Updated dependencies
  - @backstage/plugin-catalog@1.32.1-next.1
  - @backstage/frontend-plugin-api@0.13.2-next.1
  - @backstage/plugin-catalog-react@1.21.4-next.2
  - @backstage/core-components@0.18.4-next.2
  - @backstage/catalog-model@1.7.6
  - @backstage/core-plugin-api@1.12.1-next.0
  - @backstage/plugin-catalog-common@1.1.7
  - @backstage/plugin-permission-react@0.4.39-next.0

## 0.13.2-next.0

### Patch Changes

- d02db50: Remove unnecessary use of `compatWrapper` and `convertLegacyRouteRef`(s) for the new frontend system.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.2-next.0
  - @backstage/core-plugin-api@1.12.1-next.0
  - @backstage/plugin-catalog-react@1.21.4-next.0
  - @backstage/plugin-catalog@1.32.1-next.0
  - @backstage/core-components@0.18.4-next.0
  - @backstage/plugin-permission-react@0.4.39-next.0
  - @backstage/catalog-model@1.7.6
  - @backstage/plugin-catalog-common@1.1.7

## 0.13.1

### Patch Changes

- 7c281a5: Add i18n support for Raw tab title and an error message
- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.0
  - @backstage/core-compat-api@0.5.4
  - @backstage/plugin-catalog@1.32.0
  - @backstage/plugin-catalog-react@1.21.3
  - @backstage/core-components@0.18.3
  - @backstage/core-plugin-api@1.12.0
  - @backstage/plugin-permission-react@0.4.38
  - @backstage/catalog-model@1.7.6
  - @backstage/plugin-catalog-common@1.1.7

## 0.13.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@1.32.0-next.1
  - @backstage/plugin-catalog-react@1.21.3-next.1
  - @backstage/core-components@0.18.3-next.1
  - @backstage/core-plugin-api@1.11.2-next.1
  - @backstage/frontend-plugin-api@0.12.2-next.1
  - @backstage/core-compat-api@0.5.4-next.0

## 0.13.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-permission-react@0.4.38-next.0
  - @backstage/plugin-catalog-react@1.21.3-next.0
  - @backstage/core-plugin-api@1.11.2-next.0
  - @backstage/core-components@0.18.3-next.0
  - @backstage/catalog-model@1.7.6-next.0
  - @backstage/frontend-plugin-api@0.12.2-next.0
  - @backstage/core-compat-api@0.5.4-next.0
  - @backstage/plugin-catalog@1.31.5-next.0
  - @backstage/plugin-catalog-common@1.1.7-next.0

## 0.13.0

### Minor Changes

- b8a381e: Remove explicit dependency on `isomorphic-form-data`.

  This explicit dependency was added to address [an issue](https://github.com/swagger-api/swagger-ui/issues/7436) in the
  dependency `swagger-ui-react`. That [issue has since been resolved](https://github.com/swagger-api/swagger-ui/issues/7436#issuecomment-889792304),
  and `isomorphic-form-data` no longer needs to be declared.

  Additionally, this changeset updates the `swagger-ui-react` dependency to version `5.19.0` or higher, which includes
  [compatibility](https://github.com/swagger-api/swagger-ui?tab=readme-ov-file#compatibility) with the latest versions of
  the OpenAPI specification.

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.21.2
  - @backstage/core-components@0.18.2
  - @backstage/frontend-plugin-api@0.12.1
  - @backstage/core-compat-api@0.5.3
  - @backstage/plugin-catalog@1.31.4
  - @backstage/core-plugin-api@1.11.1
  - @backstage/plugin-catalog-common@1.1.6
  - @backstage/plugin-permission-react@0.4.37

## 0.13.0-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.2-next.1
  - @backstage/core-plugin-api@1.11.1-next.0
  - @backstage/plugin-permission-react@0.4.37-next.0
  - @backstage/core-compat-api@0.5.3-next.1
  - @backstage/plugin-catalog@1.31.4-next.1
  - @backstage/plugin-catalog-react@1.21.2-next.1
  - @backstage/frontend-plugin-api@0.12.1-next.1
  - @backstage/plugin-catalog-common@1.1.6-next.0

## 0.13.0-next.0

### Minor Changes

- b8a381e: Remove explicit dependency on `isomorphic-form-data`.

  This explicit dependency was added to address [an issue](https://github.com/swagger-api/swagger-ui/issues/7436) in the
  dependency `swagger-ui-react`. That [issue has since been resolved](https://github.com/swagger-api/swagger-ui/issues/7436#issuecomment-889792304),
  and `isomorphic-form-data` no longer needs to be declared.

  Additionally, this changeset updates the `swagger-ui-react` dependency to version `5.19.0` or higher, which includes
  [compatibility](https://github.com/swagger-api/swagger-ui?tab=readme-ov-file#compatibility) with the latest versions of
  the OpenAPI specification.

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.21.2-next.0
  - @backstage/core-components@0.18.2-next.0
  - @backstage/core-compat-api@0.5.3-next.0
  - @backstage/plugin-catalog@1.31.4-next.0
  - @backstage/frontend-plugin-api@0.12.1-next.0
  - @backstage/catalog-model@1.7.5
  - @backstage/core-plugin-api@1.11.0
  - @backstage/plugin-catalog-common@1.1.5
  - @backstage/plugin-permission-react@0.4.36

## 0.12.11

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.21.0
  - @backstage/frontend-plugin-api@0.12.0
  - @backstage/core-plugin-api@1.11.0
  - @backstage/plugin-catalog@1.31.3
  - @backstage/core-components@0.18.0
  - @backstage/core-compat-api@0.5.2

## 0.12.11-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.21.0-next.2
  - @backstage/core-components@0.17.6-next.1
  - @backstage/plugin-catalog@1.31.3-next.2
  - @backstage/core-compat-api@0.5.2-next.2

## 0.12.11-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.20.2-next.1
  - @backstage/frontend-plugin-api@0.11.1-next.0
  - @backstage/core-components@0.17.6-next.0
  - @backstage/core-compat-api@0.5.2-next.1
  - @backstage/plugin-catalog@1.31.3-next.1

## 0.12.11-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-compat-api@0.5.2-next.0
  - @backstage/plugin-catalog@1.31.3-next.0
  - @backstage/plugin-catalog-react@1.20.2-next.0
  - @backstage/catalog-model@1.7.5
  - @backstage/core-components@0.17.5
  - @backstage/core-plugin-api@1.10.9
  - @backstage/frontend-plugin-api@0.11.0
  - @backstage/plugin-catalog-common@1.1.5
  - @backstage/plugin-permission-react@0.4.36

## 0.12.10

### Patch Changes

- e4ddf22: Internal update to align with new blueprint parameter naming in the new frontend system.
- f2f133c: Internal update to use the new variant of `ApiBlueprint`.
- 633327c: Improved styling for dark mode
- 8b1bf6e: Updated README instructions for the new frontend system
- Updated dependencies
  - @backstage/plugin-catalog@1.31.2
  - @backstage/core-components@0.17.5
  - @backstage/frontend-plugin-api@0.11.0
  - @backstage/core-compat-api@0.5.0
  - @backstage/plugin-catalog-react@1.20.0

## 0.12.10-next.3

### Patch Changes

- 8b1bf6e: Updated README instructions for the new frontend system
- Updated dependencies
  - @backstage/frontend-plugin-api@0.11.0-next.2
  - @backstage/core-compat-api@0.5.0-next.3
  - @backstage/core-components@0.17.5-next.2

## 0.12.10-next.2

### Patch Changes

- e4ddf22: Internal update to align with new blueprint parameter naming in the new frontend system.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.11.0-next.1
  - @backstage/core-compat-api@0.5.0-next.2
  - @backstage/plugin-catalog@1.31.2-next.2
  - @backstage/plugin-catalog-react@1.20.0-next.2
  - @backstage/core-components@0.17.5-next.1
  - @backstage/catalog-model@1.7.5
  - @backstage/core-plugin-api@1.10.9
  - @backstage/plugin-catalog-common@1.1.5
  - @backstage/plugin-permission-react@0.4.36

## 0.12.10-next.1

### Patch Changes

- f2f133c: Internal update to use the new variant of `ApiBlueprint`.
- Updated dependencies
  - @backstage/plugin-catalog@1.31.2-next.1
  - @backstage/core-compat-api@0.4.5-next.1
  - @backstage/plugin-catalog-react@1.20.0-next.1
  - @backstage/frontend-plugin-api@0.11.0-next.0
  - @backstage/core-components@0.17.5-next.0
  - @backstage/catalog-model@1.7.5
  - @backstage/core-plugin-api@1.10.9
  - @backstage/plugin-catalog-common@1.1.5
  - @backstage/plugin-permission-react@0.4.36

## 0.12.10-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.19.2-next.0
  - @backstage/plugin-catalog@1.31.2-next.0
  - @backstage/core-compat-api@0.4.5-next.0
  - @backstage/frontend-plugin-api@0.10.4

## 0.12.9

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.19.1
  - @backstage/catalog-model@1.7.5
  - @backstage/plugin-catalog@1.31.1
  - @backstage/core-components@0.17.4
  - @backstage/core-plugin-api@1.10.9
  - @backstage/core-compat-api@0.4.4
  - @backstage/frontend-plugin-api@0.10.4
  - @backstage/plugin-catalog-common@1.1.5
  - @backstage/plugin-permission-react@0.4.36

## 0.12.9-next.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.7.5-next.0
  - @backstage/plugin-catalog-react@1.19.1-next.1
  - @backstage/core-components@0.17.4-next.1
  - @backstage/core-plugin-api@1.10.9-next.0
  - @backstage/plugin-permission-react@0.4.36-next.0
  - @backstage/plugin-catalog@1.31.1-next.1
  - @backstage/plugin-catalog-common@1.1.5-next.0
  - @backstage/core-compat-api@0.4.4-next.1
  - @backstage/frontend-plugin-api@0.10.4-next.1

## 0.12.9-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@1.31.1-next.0
  - @backstage/plugin-catalog-react@1.19.1-next.0
  - @backstage/core-components@0.17.4-next.0
  - @backstage/catalog-model@1.7.4
  - @backstage/core-compat-api@0.4.4-next.0
  - @backstage/core-plugin-api@1.10.8
  - @backstage/frontend-plugin-api@0.10.4-next.0
  - @backstage/plugin-catalog-common@1.1.4
  - @backstage/plugin-permission-react@0.4.35

## 0.12.8

### Patch Changes

- 18c64e9: Added the `info.packageJson` option to the plugin instance for the new frontend system.
- Updated dependencies
  - @backstage/core-components@0.17.3
  - @backstage/plugin-catalog@1.31.0
  - @backstage/core-plugin-api@1.10.8
  - @backstage/frontend-plugin-api@0.10.3
  - @backstage/plugin-catalog-react@1.19.0
  - @backstage/catalog-model@1.7.4
  - @backstage/core-compat-api@0.4.3
  - @backstage/plugin-catalog-common@1.1.4
  - @backstage/plugin-permission-react@0.4.35

## 0.12.8-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.3-next.0
  - @backstage/plugin-catalog@1.31.0-next.2
  - @backstage/plugin-catalog-react@1.19.0-next.2
  - @backstage/frontend-plugin-api@0.10.3-next.1
  - @backstage/catalog-model@1.7.4
  - @backstage/core-compat-api@0.4.3-next.2
  - @backstage/core-plugin-api@1.10.7
  - @backstage/plugin-catalog-common@1.1.4
  - @backstage/plugin-permission-react@0.4.34

## 0.12.8-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@1.31.0-next.1
  - @backstage/plugin-catalog-react@1.18.1-next.1
  - @backstage/catalog-model@1.7.4
  - @backstage/core-compat-api@0.4.3-next.1
  - @backstage/core-components@0.17.2
  - @backstage/core-plugin-api@1.10.7
  - @backstage/frontend-plugin-api@0.10.3-next.0
  - @backstage/plugin-catalog-common@1.1.4
  - @backstage/plugin-permission-react@0.4.34

## 0.12.8-next.0

### Patch Changes

- 18c64e9: Added the `info.packageJson` option to the plugin instance for the new frontend system.
- Updated dependencies
  - @backstage/plugin-catalog@1.31.0-next.0
  - @backstage/frontend-plugin-api@0.10.3-next.0
  - @backstage/core-compat-api@0.4.3-next.0
  - @backstage/plugin-catalog-react@1.18.1-next.0

## 0.12.7

### Patch Changes

- fb58f20: Internal update to use the new `pluginId` option of `createFrontendPlugin`.
- 72d019d: Removed various typos
- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.2
  - @backstage/core-components@0.17.2
  - @backstage/catalog-model@1.7.4
  - @backstage/core-compat-api@0.4.2
  - @backstage/plugin-catalog@1.30.0
  - @backstage/plugin-catalog-react@1.18.0
  - @backstage/core-plugin-api@1.10.7
  - @backstage/plugin-permission-react@0.4.34
  - @backstage/plugin-catalog-common@1.1.4

## 0.12.7-next.3

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@1.30.0-next.3
  - @backstage/core-compat-api@0.4.2-next.3
  - @backstage/core-components@0.17.2-next.1
  - @backstage/core-plugin-api@1.10.7-next.0
  - @backstage/plugin-catalog-react@1.18.0-next.3
  - @backstage/catalog-model@1.7.3
  - @backstage/frontend-plugin-api@0.10.2-next.1
  - @backstage/plugin-catalog-common@1.1.4-next.0
  - @backstage/plugin-permission-react@0.4.34-next.1

## 0.12.7-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.7-next.0
  - @backstage/plugin-catalog@1.29.1-next.2
  - @backstage/core-compat-api@0.4.2-next.2
  - @backstage/core-components@0.17.2-next.1
  - @backstage/frontend-plugin-api@0.10.2-next.1
  - @backstage/plugin-catalog-react@1.18.0-next.2
  - @backstage/plugin-permission-react@0.4.34-next.1
  - @backstage/catalog-model@1.7.3
  - @backstage/plugin-catalog-common@1.1.4-next.0

## 0.12.7-next.1

### Patch Changes

- fb58f20: Internal update to use the new `pluginId` option of `createFrontendPlugin`.
- 72d019d: Removed various typos
- Updated dependencies
  - @backstage/core-components@0.17.2-next.0
  - @backstage/frontend-plugin-api@0.10.2-next.0
  - @backstage/core-compat-api@0.4.2-next.1
  - @backstage/plugin-catalog@1.29.1-next.1
  - @backstage/plugin-catalog-react@1.18.0-next.1
  - @backstage/catalog-model@1.7.3
  - @backstage/core-plugin-api@1.10.6
  - @backstage/plugin-catalog-common@1.1.4-next.0
  - @backstage/plugin-permission-react@0.4.34-next.0

## 0.12.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-compat-api@0.4.2-next.0
  - @backstage/plugin-catalog-react@1.18.0-next.0
  - @backstage/catalog-model@1.7.3
  - @backstage/core-components@0.17.1
  - @backstage/core-plugin-api@1.10.6
  - @backstage/frontend-plugin-api@0.10.1
  - @backstage/plugin-catalog@1.29.1-next.0
  - @backstage/plugin-catalog-common@1.1.3
  - @backstage/plugin-permission-react@0.4.33

## 0.12.6

### Patch Changes

- 317bc3d: api-docs plugin support i18n
- a47fd39: Removes instances of default React imports, a necessary update for the upcoming React 19 migration.

  <https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html>

- Updated dependencies
  - @backstage/plugin-catalog@1.29.0
  - @backstage/plugin-catalog-react@1.17.0
  - @backstage/frontend-plugin-api@0.10.1
  - @backstage/core-compat-api@0.4.1
  - @backstage/core-components@0.17.1
  - @backstage/core-plugin-api@1.10.6
  - @backstage/plugin-permission-react@0.4.33
  - @backstage/catalog-model@1.7.3
  - @backstage/plugin-catalog-common@1.1.3

## 0.12.6-next.2

### Patch Changes

- a47fd39: Removes instances of default React imports, a necessary update for the upcoming React 19 migration.

  <https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html>

- Updated dependencies
  - @backstage/plugin-catalog@1.29.0-next.2
  - @backstage/frontend-plugin-api@0.10.1-next.1
  - @backstage/core-compat-api@0.4.1-next.2
  - @backstage/core-components@0.17.1-next.1
  - @backstage/core-plugin-api@1.10.6-next.0
  - @backstage/plugin-permission-react@0.4.33-next.0
  - @backstage/plugin-catalog-react@1.17.0-next.2
  - @backstage/catalog-model@1.7.3
  - @backstage/plugin-catalog-common@1.1.3

## 0.12.6-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.1-next.0
  - @backstage/frontend-plugin-api@0.10.1-next.0
  - @backstage/plugin-catalog@1.29.0-next.1
  - @backstage/plugin-catalog-react@1.16.1-next.1
  - @backstage/core-compat-api@0.4.1-next.1
  - @backstage/catalog-model@1.7.3
  - @backstage/core-plugin-api@1.10.5
  - @backstage/plugin-catalog-common@1.1.3
  - @backstage/plugin-permission-react@0.4.32

## 0.12.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@1.29.0-next.0
  - @backstage/plugin-catalog-react@1.16.1-next.0
  - @backstage/core-compat-api@0.4.1-next.0
  - @backstage/catalog-model@1.7.3
  - @backstage/core-components@0.17.0
  - @backstage/core-plugin-api@1.10.5
  - @backstage/frontend-plugin-api@0.10.0
  - @backstage/plugin-catalog-common@1.1.3
  - @backstage/plugin-permission-react@0.4.32

## 0.12.5

### Patch Changes

- 74871cc: Use consistent Typography in Entity HasApisCard
- Updated dependencies
  - @backstage/core-components@0.17.0
  - @backstage/plugin-catalog@1.28.0
  - @backstage/core-plugin-api@1.10.5
  - @backstage/frontend-plugin-api@0.10.0
  - @backstage/plugin-catalog-react@1.16.0
  - @backstage/core-compat-api@0.4.0
  - @backstage/plugin-permission-react@0.4.32
  - @backstage/catalog-model@1.7.3
  - @backstage/plugin-catalog-common@1.1.3

## 0.12.5-next.2

### Patch Changes

- 74871cc: Use consistent Typography in Entity HasApisCard
- Updated dependencies
  - @backstage/plugin-catalog@1.28.0-next.2
  - @backstage/frontend-plugin-api@0.10.0-next.2
  - @backstage/plugin-catalog-react@1.16.0-next.2
  - @backstage/core-compat-api@0.4.0-next.2
  - @backstage/core-components@0.16.5-next.1
  - @backstage/catalog-model@1.7.3
  - @backstage/core-plugin-api@1.10.4
  - @backstage/plugin-catalog-common@1.1.3
  - @backstage/plugin-permission-react@0.4.31

## 0.12.5-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.5-next.0
  - @backstage/plugin-catalog-react@1.16.0-next.1
  - @backstage/core-compat-api@0.3.7-next.1
  - @backstage/plugin-catalog@1.28.0-next.1
  - @backstage/catalog-model@1.7.3
  - @backstage/core-plugin-api@1.10.4
  - @backstage/frontend-plugin-api@0.9.6-next.1
  - @backstage/plugin-catalog-common@1.1.3
  - @backstage/plugin-permission-react@0.4.31

## 0.12.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.16.0-next.0
  - @backstage/plugin-catalog@1.28.0-next.0
  - @backstage/frontend-plugin-api@0.9.6-next.0
  - @backstage/core-compat-api@0.3.7-next.0

## 0.12.4

### Patch Changes

- 58ec9e7: Removed older versions of React packages as a preparatory step for upgrading to React 19. This commit does not introduce any functional changes, but removes dependencies on previous React versions, allowing for a cleaner upgrade path in subsequent commits.
- Updated dependencies
  - @backstage/core-components@0.16.4
  - @backstage/plugin-catalog@1.27.0
  - @backstage/plugin-catalog-react@1.15.2
  - @backstage/frontend-plugin-api@0.9.5
  - @backstage/core-compat-api@0.3.6
  - @backstage/core-plugin-api@1.10.4
  - @backstage/plugin-permission-react@0.4.31
  - @backstage/catalog-model@1.7.3
  - @backstage/plugin-catalog-common@1.1.3

## 0.12.4-next.3

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@1.27.0-next.3
  - @backstage/frontend-plugin-api@0.9.5-next.3
  - @backstage/core-compat-api@0.3.6-next.3
  - @backstage/catalog-model@1.7.3
  - @backstage/core-components@0.16.4-next.1
  - @backstage/core-plugin-api@1.10.4-next.0
  - @backstage/plugin-catalog-common@1.1.3
  - @backstage/plugin-catalog-react@1.15.2-next.3
  - @backstage/plugin-permission-react@0.4.31-next.0

## 0.12.4-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.4-next.1
  - @backstage/plugin-catalog-react@1.15.2-next.2
  - @backstage/plugin-catalog@1.27.0-next.2
  - @backstage/catalog-model@1.7.3
  - @backstage/core-compat-api@0.3.6-next.2
  - @backstage/core-plugin-api@1.10.4-next.0
  - @backstage/frontend-plugin-api@0.9.5-next.2
  - @backstage/plugin-catalog-common@1.1.3
  - @backstage/plugin-permission-react@0.4.31-next.0

## 0.12.4-next.1

### Patch Changes

- 58ec9e7: Removed older versions of React packages as a preparatory step for upgrading to React 19. This commit does not introduce any functional changes, but removes dependencies on previous React versions, allowing for a cleaner upgrade path in subsequent commits.
- Updated dependencies
  - @backstage/core-components@0.16.4-next.0
  - @backstage/frontend-plugin-api@0.9.5-next.1
  - @backstage/core-compat-api@0.3.6-next.1
  - @backstage/core-plugin-api@1.10.4-next.0
  - @backstage/plugin-permission-react@0.4.31-next.0
  - @backstage/plugin-catalog-react@1.15.2-next.1
  - @backstage/plugin-catalog@1.26.2-next.1
  - @backstage/catalog-model@1.7.3
  - @backstage/plugin-catalog-common@1.1.3

## 0.12.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.5-next.0
  - @backstage/catalog-model@1.7.3
  - @backstage/core-compat-api@0.3.6-next.0
  - @backstage/core-components@0.16.3
  - @backstage/core-plugin-api@1.10.3
  - @backstage/plugin-catalog@1.26.2-next.0
  - @backstage/plugin-catalog-common@1.1.3
  - @backstage/plugin-catalog-react@1.15.2-next.0
  - @backstage/plugin-permission-react@0.4.30

## 0.12.3

### Patch Changes

- dcf6e72: Fix typo in default path of api docs definition route
- Updated dependencies
  - @backstage/plugin-catalog-react@1.15.1
  - @backstage/frontend-plugin-api@0.9.4
  - @backstage/core-plugin-api@1.10.3
  - @backstage/core-components@0.16.3
  - @backstage/plugin-catalog@1.26.1
  - @backstage/catalog-model@1.7.3
  - @backstage/core-compat-api@0.3.5
  - @backstage/plugin-catalog-common@1.1.3
  - @backstage/plugin-permission-react@0.4.30

## 0.12.3-next.1

### Patch Changes

- dcf6e72: Fix typo in default path of api docs definition route
- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.4-next.0
  - @backstage/core-plugin-api@1.10.3-next.0
  - @backstage/plugin-catalog@1.26.1-next.1
  - @backstage/core-compat-api@0.3.5-next.0
  - @backstage/plugin-catalog-react@1.15.1-next.1
  - @backstage/core-components@0.16.3-next.0
  - @backstage/plugin-permission-react@0.4.30-next.0
  - @backstage/catalog-model@1.7.3-next.0
  - @backstage/plugin-catalog-common@1.1.3-next.0

## 0.12.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.15.1-next.0
  - @backstage/plugin-catalog@1.26.1-next.0
  - @backstage/core-compat-api@0.3.4

## 0.12.2

### Patch Changes

- 11babd9: Fix link styling in ProvidedApisCard component so it aligns with other card components.
- Updated dependencies
  - @backstage/plugin-catalog-react@1.15.0
  - @backstage/plugin-catalog@1.26.0
  - @backstage/core-compat-api@0.3.4
  - @backstage/frontend-plugin-api@0.9.3
  - @backstage/core-components@0.16.2
  - @backstage/catalog-model@1.7.2
  - @backstage/core-plugin-api@1.10.2
  - @backstage/plugin-catalog-common@1.1.2
  - @backstage/plugin-permission-react@0.4.29

## 0.12.2-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@1.26.0-next.2
  - @backstage/core-compat-api@0.3.4-next.2
  - @backstage/plugin-catalog-react@1.14.3-next.2
  - @backstage/catalog-model@1.7.2-next.0
  - @backstage/core-components@0.16.2-next.2
  - @backstage/core-plugin-api@1.10.2-next.0
  - @backstage/frontend-plugin-api@0.9.3-next.2
  - @backstage/plugin-catalog-common@1.1.2-next.0
  - @backstage/plugin-permission-react@0.4.29-next.0

## 0.12.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.14.3-next.1
  - @backstage/core-components@0.16.2-next.1
  - @backstage/plugin-catalog@1.25.2-next.1
  - @backstage/catalog-model@1.7.1
  - @backstage/core-compat-api@0.3.4-next.1
  - @backstage/core-plugin-api@1.10.1
  - @backstage/frontend-plugin-api@0.9.3-next.1
  - @backstage/plugin-catalog-common@1.1.1
  - @backstage/plugin-permission-react@0.4.28

## 0.12.2-next.0

### Patch Changes

- 11babd9: Fix link styling in ProvidedApisCard component so it aligns with other card components.
- Updated dependencies
  - @backstage/plugin-catalog-react@1.14.3-next.0
  - @backstage/frontend-plugin-api@0.9.3-next.0
  - @backstage/catalog-model@1.7.1
  - @backstage/core-compat-api@0.3.4-next.0
  - @backstage/core-components@0.16.2-next.0
  - @backstage/core-plugin-api@1.10.1
  - @backstage/plugin-catalog@1.25.2-next.0
  - @backstage/plugin-catalog-common@1.1.1
  - @backstage/plugin-permission-react@0.4.28

## 0.12.0

### Minor Changes

- 6836522: Added support for pagination in api-docs plugin - DefaultApiExplorerPage

### Patch Changes

- 11f57de: bump `@asyncapi/react-component` to latest `2.x`
- 3cd1dee: Uses theme values to style the API definition schema so that theme overrides apply.
- Updated dependencies
  - @backstage/plugin-catalog@1.25.0
  - @backstage/plugin-catalog-react@1.14.1
  - @backstage/core-components@0.16.0
  - @backstage/catalog-model@1.7.1
  - @backstage/core-compat-api@0.3.2
  - @backstage/core-plugin-api@1.10.1
  - @backstage/frontend-plugin-api@0.9.1
  - @backstage/plugin-catalog-common@1.1.1
  - @backstage/plugin-permission-react@0.4.28

## 0.11.12-next.3

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@1.25.0-next.3
  - @backstage/core-components@0.16.0-next.2
  - @backstage/plugin-catalog-react@1.14.1-next.3
  - @backstage/core-compat-api@0.3.2-next.2
  - @backstage/catalog-model@1.7.0
  - @backstage/core-plugin-api@1.10.0
  - @backstage/frontend-plugin-api@0.9.1-next.2
  - @backstage/plugin-catalog-common@1.1.0
  - @backstage/plugin-permission-react@0.4.27

## 0.11.12-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@1.24.1-next.2
  - @backstage/plugin-catalog-react@1.14.1-next.2
  - @backstage/catalog-model@1.7.0
  - @backstage/core-compat-api@0.3.2-next.1
  - @backstage/core-components@0.16.0-next.1
  - @backstage/core-plugin-api@1.10.0
  - @backstage/frontend-plugin-api@0.9.1-next.1
  - @backstage/plugin-catalog-common@1.1.0
  - @backstage/plugin-permission-react@0.4.27

## 0.11.12-next.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.7.0
  - @backstage/core-compat-api@0.3.2-next.1
  - @backstage/core-components@0.16.0-next.1
  - @backstage/core-plugin-api@1.10.0
  - @backstage/frontend-plugin-api@0.9.1-next.1
  - @backstage/plugin-catalog@1.24.1-next.1
  - @backstage/plugin-catalog-common@1.1.0
  - @backstage/plugin-catalog-react@1.14.1-next.1
  - @backstage/plugin-permission-react@0.4.27

## 0.11.12-next.0

### Patch Changes

- 11f57de: bump `@asyncapi/react-component` to latest `2.x`
- 3cd1dee: Uses theme values to style the API definition schema so that theme overrides apply.
- Updated dependencies
  - @backstage/core-components@0.16.0-next.0
  - @backstage/catalog-model@1.7.0
  - @backstage/core-compat-api@0.3.2-next.0
  - @backstage/core-plugin-api@1.10.0
  - @backstage/frontend-plugin-api@0.9.1-next.0
  - @backstage/plugin-catalog@1.24.1-next.0
  - @backstage/plugin-catalog-common@1.1.0
  - @backstage/plugin-catalog-react@1.14.1-next.0
  - @backstage/plugin-permission-react@0.4.27

## 0.11.11

### Patch Changes

- e969dc7: Move `@types/react` to a peer dependency.
- 46b5a20: Empty states updated with external link icon for learn more links
- Updated dependencies
  - @backstage/core-components@0.15.1
  - @backstage/frontend-plugin-api@0.9.0
  - @backstage/plugin-catalog@1.24.0
  - @backstage/core-compat-api@0.3.1
  - @backstage/core-plugin-api@1.10.0
  - @backstage/plugin-permission-react@0.4.27
  - @backstage/plugin-catalog-react@1.14.0
  - @backstage/catalog-model@1.7.0
  - @backstage/plugin-catalog-common@1.1.0

## 0.11.11-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@1.24.0-next.2
  - @backstage/plugin-catalog-react@1.14.0-next.2
  - @backstage/catalog-model@1.7.0
  - @backstage/core-compat-api@0.3.1-next.2
  - @backstage/core-components@0.15.1-next.2
  - @backstage/core-plugin-api@1.10.0-next.1
  - @backstage/frontend-plugin-api@0.9.0-next.2
  - @backstage/plugin-catalog-common@1.1.0
  - @backstage/plugin-permission-react@0.4.27-next.1

## 0.11.11-next.1

### Patch Changes

- e969dc7: Move `@types/react` to a peer dependency.
- Updated dependencies
  - @backstage/core-components@0.15.1-next.1
  - @backstage/frontend-plugin-api@0.9.0-next.1
  - @backstage/core-compat-api@0.3.1-next.1
  - @backstage/core-plugin-api@1.10.0-next.1
  - @backstage/plugin-permission-react@0.4.27-next.1
  - @backstage/plugin-catalog-react@1.14.0-next.1
  - @backstage/plugin-catalog@1.24.0-next.1
  - @backstage/catalog-model@1.7.0
  - @backstage/plugin-catalog-common@1.1.0

## 0.11.10-next.0

### Patch Changes

- 46b5a20: Empty states updated with external link icon for learn more links
- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.0-next.0
  - @backstage/plugin-catalog@1.24.0-next.0
  - @backstage/core-compat-api@0.3.1-next.0
  - @backstage/core-components@0.15.1-next.0
  - @backstage/core-plugin-api@1.10.0-next.0
  - @backstage/plugin-catalog-react@1.13.1-next.0
  - @backstage/catalog-model@1.7.0
  - @backstage/plugin-catalog-common@1.1.0
  - @backstage/plugin-permission-react@0.4.27-next.0

## 0.11.9

### Patch Changes

- fec8b57: Updated exports to use the new type parameters for extensions and extension blueprints.
- 836127c: Updated dependency `@testing-library/react` to `^16.0.0`.
- 8a474f2: Updating docs to use `createFrontendModule` instead
- Updated dependencies
  - @backstage/core-components@0.15.0
  - @backstage/plugin-catalog-react@1.13.0
  - @backstage/plugin-catalog@1.23.0
  - @backstage/frontend-plugin-api@0.8.0
  - @backstage/core-compat-api@0.3.0
  - @backstage/catalog-model@1.7.0
  - @backstage/plugin-catalog-common@1.1.0
  - @backstage/core-plugin-api@1.9.4
  - @backstage/plugin-permission-react@0.4.26

## 0.11.9-next.2

### Patch Changes

- 836127c: Updated dependency `@testing-library/react` to `^16.0.0`.
- 8a474f2: Updating docs to use `createFrontendModule` instead
- Updated dependencies
  - @backstage/core-components@0.14.11-next.1
  - @backstage/plugin-catalog-react@1.13.0-next.2
  - @backstage/plugin-catalog@1.23.0-next.2
  - @backstage/core-compat-api@0.3.0-next.2
  - @backstage/core-plugin-api@1.9.4-next.0
  - @backstage/frontend-plugin-api@0.8.0-next.2
  - @backstage/plugin-permission-react@0.4.26-next.0
  - @backstage/catalog-model@1.6.0
  - @backstage/plugin-catalog-common@1.0.26

## 0.11.9-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.8.0-next.1
  - @backstage/core-compat-api@0.3.0-next.1
  - @backstage/core-components@0.14.11-next.0
  - @backstage/plugin-catalog-react@1.12.4-next.1
  - @backstage/catalog-model@1.6.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/plugin-catalog@1.22.1-next.1
  - @backstage/plugin-catalog-common@1.0.26
  - @backstage/plugin-permission-react@0.4.25

## 0.11.9-next.0

### Patch Changes

- fec8b57: Updated exports to use the new type parameters for extensions and extension blueprints.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.8.0-next.0
  - @backstage/core-compat-api@0.2.9-next.0
  - @backstage/plugin-catalog-react@1.12.4-next.0
  - @backstage/plugin-catalog@1.22.1-next.0
  - @backstage/catalog-model@1.6.0
  - @backstage/core-components@0.14.10
  - @backstage/core-plugin-api@1.9.3
  - @backstage/plugin-catalog-common@1.0.26
  - @backstage/plugin-permission-react@0.4.25

## 0.11.8

### Patch Changes

- 770ba02: `ConsumingComponentsCard` and `ProvidingComponentsCard` will now optionally accept `columns` to override which table columns are displayed
- fe1fbb2: Migrating usages of the deprecated `createExtension` `v1` format to the newer `v2` format, and old `create*Extension` extension creators to blueprints.
- ebfeb40: Added `resolvers` prop to `AsyncApiDefinitionWidget`. This allows to override the default http/https resolvers, for example to add authentication to requests to internal schema registries.
- 4b6d2cb: Updated dependency `@graphiql/react` to `^0.23.0`.
- 6582799: Add `tableOptions` to all tables and additionally `title` to API tables.
- Updated dependencies
  - @backstage/plugin-catalog@1.22.0
  - @backstage/frontend-plugin-api@0.7.0
  - @backstage/plugin-catalog-react@1.12.3
  - @backstage/core-components@0.14.10
  - @backstage/core-compat-api@0.2.8
  - @backstage/catalog-model@1.6.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/plugin-catalog-common@1.0.26
  - @backstage/plugin-permission-react@0.4.25

## 0.11.8-next.3

### Patch Changes

- 6582799: Add `tableOptions` to all tables and additionally `title` to API tables.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.7.0-next.3
  - @backstage/plugin-catalog@1.22.0-next.3
  - @backstage/catalog-model@1.6.0-next.0
  - @backstage/core-compat-api@0.2.8-next.3
  - @backstage/plugin-catalog-react@1.12.3-next.3
  - @backstage/core-components@0.14.10-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/plugin-catalog-common@1.0.26-next.2
  - @backstage/plugin-permission-react@0.4.25-next.1

## 0.11.8-next.2

### Patch Changes

- 4b6d2cb: Updated dependency `@graphiql/react` to `^0.23.0`.
- Updated dependencies
  - @backstage/plugin-catalog@1.22.0-next.2
  - @backstage/frontend-plugin-api@0.7.0-next.2
  - @backstage/core-compat-api@0.2.8-next.2
  - @backstage/plugin-catalog-react@1.12.3-next.2
  - @backstage/plugin-catalog-common@1.0.26-next.1
  - @backstage/plugin-permission-react@0.4.25-next.1
  - @backstage/catalog-model@1.5.0
  - @backstage/core-components@0.14.10-next.0
  - @backstage/core-plugin-api@1.9.3

## 0.11.8-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.12.3-next.1
  - @backstage/frontend-plugin-api@0.6.8-next.1
  - @backstage/core-compat-api@0.2.8-next.1
  - @backstage/plugin-catalog@1.21.2-next.1
  - @backstage/plugin-catalog-common@1.0.26-next.0
  - @backstage/plugin-permission-react@0.4.25-next.0
  - @backstage/catalog-model@1.5.0
  - @backstage/core-components@0.14.10-next.0
  - @backstage/core-plugin-api@1.9.3

## 0.11.8-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.8-next.0
  - @backstage/plugin-catalog-react@1.12.3-next.0
  - @backstage/core-components@0.14.10-next.0
  - @backstage/catalog-model@1.5.0
  - @backstage/core-compat-api@0.2.8-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/plugin-catalog@1.21.2-next.0
  - @backstage/plugin-catalog-common@1.0.25
  - @backstage/plugin-permission-react@0.4.24

## 0.11.7

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.9
  - @backstage/plugin-catalog-react@1.12.2
  - @backstage/plugin-catalog@1.21.1
  - @backstage/plugin-permission-react@0.4.24
  - @backstage/plugin-catalog-common@1.0.25
  - @backstage/frontend-plugin-api@0.6.7
  - @backstage/catalog-model@1.5.0
  - @backstage/core-compat-api@0.2.7
  - @backstage/core-plugin-api@1.9.3

## 0.11.7-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.9-next.1
  - @backstage/frontend-plugin-api@0.6.7-next.1
  - @backstage/plugin-catalog@1.21.1-next.2
  - @backstage/plugin-catalog-react@1.12.2-next.2
  - @backstage/core-compat-api@0.2.7-next.1

## 0.11.7-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.12.2-next.1
  - @backstage/plugin-catalog@1.21.1-next.1
  - @backstage/core-compat-api@0.2.7-next.0
  - @backstage/core-components@0.14.9-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/catalog-model@1.5.0
  - @backstage/frontend-plugin-api@0.6.7-next.0
  - @backstage/plugin-catalog-common@1.0.24
  - @backstage/plugin-permission-react@0.4.23

## 0.11.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.9-next.0
  - @backstage/plugin-catalog-react@1.12.2-next.0
  - @backstage/plugin-catalog@1.21.1-next.0
  - @backstage/frontend-plugin-api@0.6.7-next.0
  - @backstage/core-compat-api@0.2.7-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/catalog-model@1.5.0
  - @backstage/plugin-catalog-common@1.0.24
  - @backstage/plugin-permission-react@0.4.23

## 0.11.6

### Patch Changes

- 7f84039: The `registerComponent` external route will now by default bind to the catalog import page if it is available.
- 9cdc651: Make sure that the toggle button state is properly reflected in API cards
- d44a20a: Added additional plugin metadata to `package.json`.
- 96cd13e: `DefaultApiExplorerPage` now accepts an optional `ownerPickerMode` for toggling the behavior of the `EntityOwnerPicker`, exposing a new mode `<DefaultApiExplorerPage ownerPickerMode="all" />` particularly suitable for larger catalogs. In this new mode, `EntityOwnerPicker` will display all the users and groups present in the catalog.
- Updated dependencies
  - @backstage/core-components@0.14.8
  - @backstage/core-compat-api@0.2.6
  - @backstage/core-plugin-api@1.9.3
  - @backstage/plugin-permission-react@0.4.23
  - @backstage/plugin-catalog-common@1.0.24
  - @backstage/plugin-catalog-react@1.12.1
  - @backstage/plugin-catalog@1.21.0
  - @backstage/frontend-plugin-api@0.6.6
  - @backstage/catalog-model@1.5.0

## 0.11.6-next.2

### Patch Changes

- d44a20a: Added additional plugin metadata to `package.json`.
- Updated dependencies
  - @backstage/core-components@0.14.8-next.2
  - @backstage/plugin-permission-react@0.4.23-next.1
  - @backstage/plugin-catalog-common@1.0.24-next.0
  - @backstage/plugin-catalog-react@1.12.1-next.2
  - @backstage/plugin-catalog@1.21.0-next.3
  - @backstage/frontend-plugin-api@0.6.6-next.2
  - @backstage/core-compat-api@0.2.6-next.2
  - @backstage/catalog-model@1.5.0
  - @backstage/core-plugin-api@1.9.3-next.0

## 0.11.6-next.1

### Patch Changes

- 7f84039: The `registerComponent` external route will now by default bind to the catalog import page if it is available.
- 9cdc651: Make sure that the toggle button state is properly reflected in API cards
- Updated dependencies
  - @backstage/core-components@0.14.8-next.1
  - @backstage/core-compat-api@0.2.6-next.1
  - @backstage/core-plugin-api@1.9.3-next.0
  - @backstage/plugin-catalog@1.21.0-next.2
  - @backstage/frontend-plugin-api@0.6.6-next.1
  - @backstage/plugin-catalog-react@1.12.1-next.1
  - @backstage/plugin-permission-react@0.4.23-next.0
  - @backstage/catalog-model@1.5.0
  - @backstage/plugin-catalog-common@1.0.23

## 0.11.6-next.0

### Patch Changes

- 96cd13e: `DefaultApiExplorerPage` now accepts an optional `ownerPickerMode` for toggling the behavior of the `EntityOwnerPicker`, exposing a new mode `<DefaultApiExplorerPage ownerPickerMode="all" />` particularly suitable for larger catalogs. In this new mode, `EntityOwnerPicker` will display all the users and groups present in the catalog.
- Updated dependencies
  - @backstage/core-components@0.14.8-next.0
  - @backstage/catalog-model@1.5.0
  - @backstage/core-compat-api@0.2.6-next.0
  - @backstage/core-plugin-api@1.9.2
  - @backstage/frontend-plugin-api@0.6.6-next.0
  - @backstage/plugin-catalog@1.20.1-next.0
  - @backstage/plugin-catalog-common@1.0.23
  - @backstage/plugin-catalog-react@1.12.1-next.0
  - @backstage/plugin-permission-react@0.4.22

## 0.11.5

### Patch Changes

- 5d99272: Update local development dependencies.
- 725ff0b: Fix dark mode text color inside tables in `description:` from OpenAPI definitions
- Updated dependencies
  - @backstage/plugin-catalog@1.20.0
  - @backstage/core-compat-api@0.2.5
  - @backstage/core-components@0.14.7
  - @backstage/catalog-model@1.5.0
  - @backstage/plugin-catalog-react@1.12.0
  - @backstage/frontend-plugin-api@0.6.5
  - @backstage/plugin-catalog-common@1.0.23

## 0.11.5-next.2

### Patch Changes

- 725ff0b: Fix dark mode text color inside tables in `description:` from OpenAPI definitions
- Updated dependencies
  - @backstage/plugin-catalog-react@1.12.0-next.2
  - @backstage/plugin-catalog@1.20.0-next.2
  - @backstage/core-components@0.14.7-next.2
  - @backstage/core-compat-api@0.2.5-next.1
  - @backstage/frontend-plugin-api@0.6.5-next.1

## 0.11.5-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.6-next.1
  - @backstage/plugin-catalog@1.19.1-next.1
  - @backstage/plugin-catalog-react@1.11.4-next.1
  - @backstage/frontend-plugin-api@0.6.5-next.1
  - @backstage/core-compat-api@0.2.5-next.1

## 0.11.5-next.0

### Patch Changes

- 5d99272: Update local development dependencies.
- Updated dependencies
  - @backstage/core-compat-api@0.2.5-next.0
  - @backstage/plugin-catalog@1.19.1-next.0
  - @backstage/catalog-model@1.5.0-next.0
  - @backstage/core-components@0.14.5-next.0
  - @backstage/plugin-catalog-common@1.0.23-next.0
  - @backstage/plugin-catalog-react@1.11.4-next.0
  - @backstage/core-plugin-api@1.9.2
  - @backstage/frontend-plugin-api@0.6.5-next.0
  - @backstage/plugin-permission-react@0.4.22

## 0.11.4

### Patch Changes

- abfbcfc: Updated dependency `@testing-library/react` to `^15.0.0`.
- cb1e3b0: Updated dependency `@testing-library/dom` to `^10.0.0`.
- Updated dependencies
  - @backstage/plugin-catalog@1.19.0
  - @backstage/plugin-catalog-react@1.11.3
  - @backstage/core-compat-api@0.2.4
  - @backstage/core-components@0.14.4
  - @backstage/core-plugin-api@1.9.2
  - @backstage/frontend-plugin-api@0.6.4
  - @backstage/plugin-permission-react@0.4.22
  - @backstage/catalog-model@1.4.5
  - @backstage/plugin-catalog-common@1.0.22

## 0.11.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@1.19.0-next.1
  - @backstage/frontend-plugin-api@0.6.4-next.1
  - @backstage/core-compat-api@0.2.4-next.1
  - @backstage/catalog-model@1.4.5
  - @backstage/core-components@0.14.4-next.0
  - @backstage/core-plugin-api@1.9.1
  - @backstage/plugin-catalog-common@1.0.22
  - @backstage/plugin-catalog-react@1.11.3-next.1
  - @backstage/plugin-permission-react@0.4.21

## 0.11.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.4-next.0
  - @backstage/plugin-catalog@1.19.0-next.0
  - @backstage/catalog-model@1.4.5
  - @backstage/core-compat-api@0.2.4-next.0
  - @backstage/core-plugin-api@1.9.1
  - @backstage/frontend-plugin-api@0.6.4-next.0
  - @backstage/plugin-catalog-common@1.0.22
  - @backstage/plugin-catalog-react@1.11.3-next.0
  - @backstage/plugin-permission-react@0.4.21

## 0.11.3

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.3
  - @backstage/plugin-catalog-react@1.11.2
  - @backstage/plugin-catalog@1.18.2
  - @backstage/frontend-plugin-api@0.6.3
  - @backstage/core-compat-api@0.2.3
  - @backstage/core-plugin-api@1.9.1
  - @backstage/catalog-model@1.4.5
  - @backstage/plugin-catalog-common@1.0.22
  - @backstage/plugin-permission-react@0.4.21

## 0.11.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.2
  - @backstage/plugin-catalog-react@1.11.1
  - @backstage/plugin-catalog@1.18.1
  - @backstage/frontend-plugin-api@0.6.2
  - @backstage/core-compat-api@0.2.2
  - @backstage/core-plugin-api@1.9.1
  - @backstage/catalog-model@1.4.5
  - @backstage/plugin-catalog-common@1.0.22
  - @backstage/plugin-permission-react@0.4.21

## 0.11.1

### Patch Changes

- c60dc3b: added an optional ESLint rule - no-top-level-material-ui-4-imports - in api-docs plugin which has an auto fix function to migrate the imports and used it to migrate the material-ui imports for plugins/api-docs
- 7854120: Use the `AppIcon` component in the navigation item extension.
- 2be27b9: Updated dependency `graphiql` to `3.1.1`.
- efba3d2: Updated dependency `@asyncapi/react-component` to `1.3.1`.
- Updated dependencies
  - @backstage/core-components@0.14.1
  - @backstage/plugin-catalog@1.18.0
  - @backstage/plugin-catalog-react@1.11.0
  - @backstage/catalog-model@1.4.5
  - @backstage/core-compat-api@0.2.1
  - @backstage/core-plugin-api@1.9.1
  - @backstage/frontend-plugin-api@0.6.1
  - @backstage/plugin-catalog-common@1.0.22
  - @backstage/plugin-permission-react@0.4.21

## 0.11.1-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.1-next.2
  - @backstage/plugin-catalog-react@1.11.0-next.2
  - @backstage/plugin-catalog@1.18.0-next.2
  - @backstage/frontend-plugin-api@0.6.1-next.2
  - @backstage/core-compat-api@0.2.1-next.2
  - @backstage/catalog-model@1.4.5-next.0
  - @backstage/core-plugin-api@1.9.1-next.1
  - @backstage/plugin-catalog-common@1.0.22-next.1
  - @backstage/plugin-permission-react@0.4.21-next.1

## 0.11.1-next.1

### Patch Changes

- efba3d2: Updated dependency `@asyncapi/react-component` to `1.3.1`.
- Updated dependencies
  - @backstage/core-components@0.14.1-next.1
  - @backstage/plugin-catalog-react@1.10.1-next.1
  - @backstage/plugin-catalog@1.17.1-next.1
  - @backstage/core-plugin-api@1.9.1-next.1
  - @backstage/plugin-permission-react@0.4.21-next.1
  - @backstage/frontend-plugin-api@0.6.1-next.1
  - @backstage/catalog-model@1.4.5-next.0
  - @backstage/core-compat-api@0.2.1-next.1
  - @backstage/plugin-catalog-common@1.0.22-next.1

## 0.11.1-next.0

### Patch Changes

- 7854120: Use the `AppIcon` component in the navigation item extension.
- Updated dependencies
  - @backstage/core-components@0.14.1-next.0
  - @backstage/plugin-catalog-react@1.10.1-next.0
  - @backstage/plugin-catalog@1.17.1-next.0
  - @backstage/catalog-model@1.4.5-next.0
  - @backstage/core-plugin-api@1.9.1-next.0
  - @backstage/frontend-plugin-api@0.6.1-next.0
  - @backstage/core-compat-api@0.2.1-next.0
  - @backstage/plugin-catalog-common@1.0.22-next.0
  - @backstage/plugin-permission-react@0.4.21-next.0

## 0.11.0

### Minor Changes

- 172a717: Migrate the `api-docs` to the new frontend system. It is experimental and available via alpha subpath.

### Patch Changes

- 874e8cf: Updated README to list AsyncApi v3 as supported
- 9aac2b0: Use `--cwd` as the first `yarn` argument
- 170c023: Adding `supportedSubmitMethods` prop to `api-docs` to pass to the Swagger UI. This allows users to specify which HTTP methods they wish to allow end-users to make requests through the `Try It Out` button on the Swagger UI.
- 8fe56a8: Widen `@types/react` dependency range to include version 18.
- c03f977: Updated dependency `graphiql` to `3.1.0`.
- 49b3b5e: Updated dependency `@asyncapi/react-component` to `1.2.13`.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.0
  - @backstage/core-compat-api@0.2.0
  - @backstage/plugin-catalog-react@1.10.0
  - @backstage/plugin-catalog@1.17.0
  - @backstage/core-components@0.14.0
  - @backstage/catalog-model@1.4.4
  - @backstage/core-plugin-api@1.9.0
  - @backstage/plugin-permission-react@0.4.20
  - @backstage/plugin-catalog-common@1.0.21

## 0.11.0-next.3

### Minor Changes

- 172a717: Migrate the `api-docs` to the new frontend system. It is experimental and available via alpha subpath.

### Patch Changes

- 874e8cf: Updated README to list AsyncApi v3 as supported
- Updated dependencies
  - @backstage/plugin-catalog@1.17.0-next.3
  - @backstage/core-components@0.14.0-next.2
  - @backstage/plugin-catalog-react@1.10.0-next.3
  - @backstage/catalog-model@1.4.4-next.0
  - @backstage/core-compat-api@0.2.0-next.3
  - @backstage/core-plugin-api@1.9.0-next.1
  - @backstage/frontend-plugin-api@0.6.0-next.3
  - @backstage/plugin-catalog-common@1.0.21-next.0
  - @backstage/plugin-permission-react@0.4.20-next.1

## 0.10.4-next.2

### Patch Changes

- 9aac2b0: Use `--cwd` as the first `yarn` argument
- 8fe56a8: Widen `@types/react` dependency range to include version 18.
- Updated dependencies
  - @backstage/core-components@0.14.0-next.1
  - @backstage/plugin-catalog@1.17.0-next.2
  - @backstage/core-plugin-api@1.9.0-next.1
  - @backstage/plugin-catalog-react@1.10.0-next.2
  - @backstage/plugin-permission-react@0.4.20-next.1
  - @backstage/catalog-model@1.4.4-next.0
  - @backstage/plugin-catalog-common@1.0.21-next.0

## 0.10.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.0-next.0
  - @backstage/catalog-model@1.4.4-next.0
  - @backstage/plugin-catalog@1.17.0-next.1
  - @backstage/core-plugin-api@1.8.3-next.0
  - @backstage/plugin-catalog-react@1.9.4-next.1
  - @backstage/plugin-catalog-common@1.0.21-next.0
  - @backstage/plugin-permission-react@0.4.20-next.0

## 0.10.4-next.0

### Patch Changes

- 170c023: Adding `supportedSubmitMethods` prop to `api-docs` to pass to the Swagger UI. This allows users to specify which HTTP methods they wish to allow end-users to make requests through the `Try It Out` button on the Swagger UI.
- c03f977: Updated dependency `graphiql` to `3.1.0`.
- 49b3b5e: Updated dependency `@asyncapi/react-component` to `1.2.13`.
- Updated dependencies
  - @backstage/plugin-catalog-react@1.9.4-next.0
  - @backstage/plugin-catalog@1.17.0-next.0
  - @backstage/core-components@0.13.10
  - @backstage/catalog-model@1.4.3
  - @backstage/core-plugin-api@1.8.2
  - @backstage/plugin-catalog-common@1.0.20
  - @backstage/plugin-permission-react@0.4.19

## 0.10.3

### Patch Changes

- 8a69cc9: Fix custom http resolvers for AsyncAPI widget.
- 062b8f2: Add permission check to Register Existing API button
- 4016f21: Remove some unused dependencies
- Updated dependencies
  - @backstage/core-components@0.13.10
  - @backstage/core-plugin-api@1.8.2
  - @backstage/plugin-permission-react@0.4.19
  - @backstage/plugin-catalog-react@1.9.3
  - @backstage/plugin-catalog@1.16.1
  - @backstage/catalog-model@1.4.3
  - @backstage/plugin-catalog-common@1.0.20

## 0.10.3-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@1.16.1-next.2
  - @backstage/plugin-catalog-react@1.9.3-next.2

## 0.10.3-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.8.2-next.0
  - @backstage/core-components@0.13.10-next.1
  - @backstage/plugin-catalog@1.16.1-next.1
  - @backstage/plugin-catalog-react@1.9.3-next.1
  - @backstage/catalog-model@1.4.3

## 0.10.3-next.0

### Patch Changes

- 4016f21: Remove some unused dependencies
- Updated dependencies
  - @backstage/core-components@0.13.10-next.0
  - @backstage/plugin-catalog-react@1.9.3-next.0
  - @backstage/plugin-catalog@1.16.1-next.0
  - @backstage/catalog-model@1.4.3
  - @backstage/core-plugin-api@1.8.1

## 0.10.2

### Patch Changes

- 816d331: Add dependency on `graphql-config` to compensate for `graphql-language-service` needing it but not shipping the dep properly
- 615159e: Updated dependency `graphiql` to `3.0.10`.
- e16e7ce: Updated dependency `@asyncapi/react-component` to `1.2.2`.
- 82fb18b: Updated dependency `@asyncapi/react-component` to `1.2.6`.
- 53e2c06: Updated dependency `@asyncapi/react-component` to `1.1.0`.
- Updated dependencies
  - @backstage/core-plugin-api@1.8.1
  - @backstage/plugin-catalog-react@1.9.2
  - @backstage/core-components@0.13.9
  - @backstage/theme@0.5.0
  - @backstage/plugin-catalog@1.16.0
  - @backstage/catalog-model@1.4.3

## 0.10.2-next.4

### Patch Changes

- 82fb18b: Updated dependency `@asyncapi/react-component` to `1.2.6`.
- Updated dependencies
  - @backstage/core-components@0.13.9-next.3
  - @backstage/catalog-model@1.4.3
  - @backstage/core-plugin-api@1.8.1-next.1
  - @backstage/theme@0.5.0-next.1
  - @backstage/plugin-catalog@1.16.0-next.4
  - @backstage/plugin-catalog-react@1.9.2-next.3

## 0.10.2-next.3

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.5.0-next.1
  - @backstage/plugin-catalog@1.16.0-next.3
  - @backstage/plugin-catalog-react@1.9.2-next.2
  - @backstage/catalog-model@1.4.3
  - @backstage/core-components@0.13.9-next.2
  - @backstage/core-plugin-api@1.8.1-next.1

## 0.10.2-next.2

### Patch Changes

- e16e7ce6a5: Updated dependency `@asyncapi/react-component` to `1.2.2`.
- Updated dependencies
  - @backstage/core-components@0.13.9-next.1
  - @backstage/core-plugin-api@1.8.1-next.1
  - @backstage/plugin-catalog-react@1.9.2-next.1
  - @backstage/plugin-catalog@1.16.0-next.2
  - @backstage/catalog-model@1.4.3
  - @backstage/theme@0.5.0-next.0

## 0.10.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@1.16.0-next.1

## 0.10.2-next.0

### Patch Changes

- 816d331d16: Add dependency on `graphql-config` to compensate for `graphql-language-service` needing it but not shipping the dep properly
- 615159e536: Updated dependency `graphiql` to `3.0.10`.
- 53e2c06f41: Updated dependency `@asyncapi/react-component` to `1.1.0`.
- Updated dependencies
  - @backstage/core-plugin-api@1.8.1-next.0
  - @backstage/plugin-catalog-react@1.9.2-next.0
  - @backstage/core-components@0.13.9-next.0
  - @backstage/plugin-catalog@1.16.0-next.0
  - @backstage/theme@0.5.0-next.0
  - @backstage/catalog-model@1.4.3

## 0.10.0

### Minor Changes

- 0ac0e10822: Replace GraphiQL playground with DocExplorer
- 62310404b7: Define a default for oauth2RedirectUrl option of swagger-ui-react to match documentation

### Patch Changes

- 6c2b872153: Add official support for React 18.
- 4aa43f62aa: Updated dependency `cross-fetch` to `^4.0.0`.
- 613a55911f: Updated dependency `graphiql` to `3.0.9`.
- 4ad15278e6: Updated dependency `@graphiql/react` to `^0.20.0`.
- 62b5922916: Internal theme type updates
- Updated dependencies
  - @backstage/plugin-catalog-react@1.9.0
  - @backstage/core-components@0.13.8
  - @backstage/plugin-catalog@1.15.0
  - @backstage/core-plugin-api@1.8.0
  - @backstage/theme@0.4.4
  - @backstage/catalog-model@1.4.3

## 0.10.0-next.2

### Minor Changes

- [#20743](https://github.com/backstage/backstage/pull/20743) [`0ac0e10822`](https://github.com/backstage/backstage/commit/0ac0e10822179a0185c70a5e63cd6d24b85beb3a) Thanks [@taras](https://github.com/taras)! - Replace GraphiQL playground with DocExplorer

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.8-next.2
  - @backstage/plugin-catalog@1.15.0-next.2
  - @backstage/plugin-catalog-react@1.9.0-next.2

## 0.9.13-next.1

### Patch Changes

- 62b5922916: Internal theme type updates
- Updated dependencies
  - @backstage/plugin-catalog@1.15.0-next.1
  - @backstage/plugin-catalog-react@1.9.0-next.1
  - @backstage/core-components@0.13.8-next.1
  - @backstage/catalog-model@1.4.3
  - @backstage/core-plugin-api@1.8.0-next.0
  - @backstage/theme@0.4.4-next.0

## 0.9.13-next.0

### Patch Changes

- 6c2b872153: Add official support for React 18.
- Updated dependencies
  - @backstage/core-components@0.13.7-next.0
  - @backstage/plugin-catalog@1.15.0-next.0
  - @backstage/plugin-catalog-react@1.9.0-next.0
  - @backstage/core-plugin-api@1.8.0-next.0
  - @backstage/theme@0.4.4-next.0
  - @backstage/catalog-model@1.4.3

## 0.9.12

### Patch Changes

- 0117a6b47e: Adding `requestInterceptor` option to `api-docs` and pass it to SwaggerUI. This will enable to configure a proxy or headers to be sent to all the request made through the `Try it out` button on SwaggerUI.
- 9a1fce352e: Updated dependency `@testing-library/jest-dom` to `^6.0.0`.
- f95af4e540: Updated dependency `@testing-library/dom` to `^9.0.0`.
- 18f1756908: added aria-label on api definition button for better a11y.
- Updated dependencies
  - @backstage/plugin-catalog-react@1.8.5
  - @backstage/plugin-catalog@1.14.0
  - @backstage/core-plugin-api@1.7.0
  - @backstage/core-components@0.13.6
  - @backstage/catalog-model@1.4.3
  - @backstage/theme@0.4.3

## 0.9.12-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.6-next.2
  - @backstage/core-plugin-api@1.7.0-next.1
  - @backstage/catalog-model@1.4.3-next.0
  - @backstage/plugin-catalog-react@1.8.5-next.2
  - @backstage/plugin-catalog@1.14.0-next.2
  - @backstage/theme@0.4.3-next.0

## 0.9.12-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@1.14.0-next.1
  - @backstage/core-components@0.13.6-next.1
  - @backstage/plugin-catalog-react@1.8.5-next.1
  - @backstage/core-plugin-api@1.7.0-next.0
  - @backstage/catalog-model@1.4.2
  - @backstage/theme@0.4.2

## 0.9.12-next.0

### Patch Changes

- 0117a6b47e: Adding `requestInterceptor` option to `api-docs` and pass it to SwaggerUI. This will enable to configure a proxy or headers to be sent to all the request made through the `Try it out` button on SwaggerUI.
- 18f1756908: added aria-label on api definition button for better a11y.
- Updated dependencies
  - @backstage/plugin-catalog-react@1.8.5-next.0
  - @backstage/core-plugin-api@1.7.0-next.0
  - @backstage/plugin-catalog@1.14.0-next.0
  - @backstage/core-components@0.13.6-next.0
  - @backstage/catalog-model@1.4.2
  - @backstage/theme@0.4.2

## 0.9.11

### Patch Changes

- 406b786a2a2c: Mark package as being free of side effects, allowing more optimized Webpack builds.
- 8cec7664e146: Removed `@types/node` dependency
- Updated dependencies
  - @backstage/plugin-catalog@1.13.0
  - @backstage/plugin-catalog-react@1.8.4
  - @backstage/core-components@0.13.5
  - @backstage/catalog-model@1.4.2
  - @backstage/core-plugin-api@1.6.0
  - @backstage/theme@0.4.2

## 0.9.11-next.3

### Patch Changes

- 406b786a2a2c: Mark package as being free of side effects, allowing more optimized Webpack builds.
- Updated dependencies
  - @backstage/catalog-model@1.4.2-next.2
  - @backstage/core-components@0.13.5-next.3
  - @backstage/core-plugin-api@1.6.0-next.3
  - @backstage/plugin-catalog@1.13.0-next.3
  - @backstage/plugin-catalog-react@1.8.4-next.3
  - @backstage/theme@0.4.2-next.0

## 0.9.11-next.2

### Patch Changes

- 8cec7664e146: Removed `@types/node` dependency
- Updated dependencies
  - @backstage/plugin-catalog@1.13.0-next.2
  - @backstage/core-components@0.13.5-next.2
  - @backstage/core-plugin-api@1.6.0-next.2
  - @backstage/plugin-catalog-react@1.8.4-next.2
  - @backstage/catalog-model@1.4.2-next.1
  - @backstage/theme@0.4.1

## 0.9.11-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.8.4-next.1
  - @backstage/core-components@0.13.5-next.1
  - @backstage/plugin-catalog@1.12.5-next.1
  - @backstage/catalog-model@1.4.2-next.0
  - @backstage/core-plugin-api@1.6.0-next.1
  - @backstage/theme@0.4.1

## 0.9.10-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@1.12.4-next.0
  - @backstage/core-plugin-api@1.6.0-next.0
  - @backstage/core-components@0.13.5-next.0
  - @backstage/catalog-model@1.4.1
  - @backstage/theme@0.4.1
  - @backstage/plugin-catalog-react@1.8.3-next.0

## 0.9.7

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.4
  - @backstage/plugin-catalog@1.12.1
  - @backstage/plugin-catalog-react@1.8.1
  - @backstage/core-plugin-api@1.5.3
  - @backstage/catalog-model@1.4.1
  - @backstage/theme@0.4.1

## 0.9.7-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.8.1-next.1
  - @backstage/plugin-catalog@1.12.1-next.2

## 0.9.7-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@1.12.1-next.1
  - @backstage/catalog-model@1.4.1
  - @backstage/core-components@0.13.4-next.0
  - @backstage/core-plugin-api@1.5.3
  - @backstage/theme@0.4.1
  - @backstage/plugin-catalog-react@1.8.1-next.0

## 0.9.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.4-next.0
  - @backstage/plugin-catalog@1.12.1-next.0
  - @backstage/core-plugin-api@1.5.3
  - @backstage/plugin-catalog-react@1.8.1-next.0
  - @backstage/catalog-model@1.4.1
  - @backstage/theme@0.4.1

## 0.9.6

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.4.1
  - @backstage/plugin-catalog-react@1.8.0
  - @backstage/plugin-catalog@1.12.0
  - @backstage/core-components@0.13.3
  - @backstage/core-plugin-api@1.5.3
  - @backstage/catalog-model@1.4.1

## 0.9.6-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.8.0-next.2
  - @backstage/plugin-catalog@1.12.0-next.2
  - @backstage/theme@0.4.1-next.1
  - @backstage/core-plugin-api@1.5.3-next.1
  - @backstage/core-components@0.13.3-next.2
  - @backstage/catalog-model@1.4.1-next.0

## 0.9.6-next.1

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.4.1-next.0
  - @backstage/core-components@0.13.3-next.1
  - @backstage/plugin-catalog@1.11.3-next.1
  - @backstage/core-plugin-api@1.5.3-next.0
  - @backstage/plugin-catalog-react@1.7.1-next.1

## 0.9.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.3-next.0
  - @backstage/catalog-model@1.4.1-next.0
  - @backstage/core-plugin-api@1.5.2
  - @backstage/theme@0.4.0
  - @backstage/plugin-catalog@1.11.3-next.0
  - @backstage/plugin-catalog-react@1.7.1-next.0

## 0.9.5

### Patch Changes

- 865267a6b934: Updated dependency `@asyncapi/react-component` to `1.0.0-next.48`.
- 83bdc3a555c1: Replaced usages of `theme.palette.theme.hint` with `theme.palette.text.secondary` as it has been removed in Material UI v5
- af748a148d52: Add support for OpenAPI Specification (OAS) v3.1.0 using swagger-ui v5.0.0.
- Updated dependencies
  - @backstage/core-plugin-api@1.5.2
  - @backstage/plugin-catalog@1.11.2
  - @backstage/core-components@0.13.2
  - @backstage/theme@0.4.0
  - @backstage/plugin-catalog-react@1.7.0
  - @backstage/catalog-model@1.4.0

## 0.9.5-next.3

### Patch Changes

- 865267a6b934: Updated dependency `@asyncapi/react-component` to `1.0.0-next.48`.
- af748a148d52: Add support for OpenAPI Specification (OAS) v3.1.0 using swagger-ui v5.0.0.
- Updated dependencies
  - @backstage/core-components@0.13.2-next.3
  - @backstage/catalog-model@1.4.0-next.1
  - @backstage/plugin-catalog@1.11.2-next.3
  - @backstage/core-plugin-api@1.5.2-next.0
  - @backstage/theme@0.4.0-next.1
  - @backstage/plugin-catalog-react@1.7.0-next.3

## 0.9.4-next.2

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.4.0-next.1
  - @backstage/plugin-catalog-react@1.7.0-next.2
  - @backstage/core-components@0.13.2-next.2
  - @backstage/plugin-catalog@1.11.1-next.2
  - @backstage/core-plugin-api@1.5.2-next.0

## 0.9.4-next.1

### Patch Changes

- 83bdc3a555c1: Replaced usages of `theme.palette.theme.hint` with `theme.palette.text.secondary` as it has been removed in Material UI v5
- Updated dependencies
  - @backstage/plugin-catalog@1.11.1-next.1
  - @backstage/core-components@0.13.2-next.1
  - @backstage/plugin-catalog-react@1.7.0-next.1
  - @backstage/catalog-model@1.4.0-next.0
  - @backstage/core-plugin-api@1.5.2-next.0
  - @backstage/theme@0.4.0-next.0

## 0.9.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.7.0-next.0
  - @backstage/theme@0.4.0-next.0
  - @backstage/plugin-catalog@1.11.1-next.0
  - @backstage/core-components@0.13.2-next.0
  - @backstage/core-plugin-api@1.5.1
  - @backstage/catalog-model@1.3.0

## 0.9.3

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.3.0
  - @backstage/plugin-catalog-react@1.6.0
  - @backstage/plugin-catalog@1.11.0
  - @backstage/core-components@0.13.1
  - @backstage/catalog-model@1.3.0
  - @backstage/core-plugin-api@1.5.1

## 0.9.3-next.2

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.3.0-next.0
  - @backstage/core-components@0.13.1-next.1
  - @backstage/plugin-catalog@1.11.0-next.2
  - @backstage/plugin-catalog-react@1.6.0-next.2
  - @backstage/core-plugin-api@1.5.1

## 0.9.3-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.1-next.0
  - @backstage/core-plugin-api@1.5.1
  - @backstage/plugin-catalog@1.11.0-next.1
  - @backstage/plugin-catalog-react@1.6.0-next.1

## 0.9.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.6.0-next.0
  - @backstage/plugin-catalog@1.11.0-next.0
  - @backstage/core-components@0.13.0
  - @backstage/core-plugin-api@1.5.1
  - @backstage/catalog-model@1.3.0
  - @backstage/theme@0.2.19

## 0.9.2

### Patch Changes

- ca50c3bbea1: Corrected styling of nested objects in AsyncAPI to avoid inappropriate uppercase text transformation of nested objects.
- 8e00acb28db: Small tweaks to remove warnings in the console during development (mainly focusing on techdocs)
- e0c6e8b9c3c: Update peer dependencies
- Updated dependencies
  - @backstage/core-components@0.13.0
  - @backstage/plugin-catalog-react@1.5.0
  - @backstage/plugin-catalog@1.10.0
  - @backstage/theme@0.2.19
  - @backstage/core-plugin-api@1.5.1
  - @backstage/catalog-model@1.3.0

## 0.9.2-next.3

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.5.0-next.3
  - @backstage/catalog-model@1.3.0-next.0
  - @backstage/core-components@0.13.0-next.3
  - @backstage/core-plugin-api@1.5.1-next.1
  - @backstage/theme@0.2.19-next.0
  - @backstage/plugin-catalog@1.10.0-next.3

## 0.9.2-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.6-next.2
  - @backstage/plugin-catalog-react@1.4.1-next.2
  - @backstage/core-plugin-api@1.5.1-next.1
  - @backstage/catalog-model@1.2.1
  - @backstage/theme@0.2.19-next.0
  - @backstage/plugin-catalog@1.10.0-next.2

## 0.9.2-next.1

### Patch Changes

- e0c6e8b9c3c: Update peer dependencies
- Updated dependencies
  - @backstage/core-components@0.12.6-next.1
  - @backstage/core-plugin-api@1.5.1-next.0
  - @backstage/plugin-catalog-react@1.4.1-next.1
  - @backstage/plugin-catalog@1.10.0-next.1
  - @backstage/theme@0.2.19-next.0
  - @backstage/catalog-model@1.2.1

## 0.9.2-next.0

### Patch Changes

- ca50c3bbea1: Corrected styling of nested objects in AsyncAPI to avoid inappropriate uppercase text transformation of nested objects.
- 8e00acb28db: Small tweaks to remove warnings in the console during development (mainly focusing on techdocs)
- Updated dependencies
  - @backstage/plugin-catalog@1.10.0-next.0
  - @backstage/core-components@0.12.6-next.0
  - @backstage/plugin-catalog-react@1.4.1-next.0
  - @backstage/core-plugin-api@1.5.0
  - @backstage/catalog-model@1.2.1
  - @backstage/theme@0.2.18

## 0.9.1

### Patch Changes

- 095e755d9b5: Add ApiDefinitionDialog component for fast access to the API definition in ProvidedApiCards and ConsumedApiCards.
- 8bc7dcec820: Fix dark theme Swagger's clear button font color.
- 52b0022dab7: Updated dependency `msw` to `^1.0.0`.
- 9820eb5d24f: Add a `columns` prop to certain components that use the `EntityTable` for easier extensibility.
- Updated dependencies
  - @backstage/plugin-catalog@1.9.0
  - @backstage/core-components@0.12.5
  - @backstage/plugin-catalog-react@1.4.0
  - @backstage/core-plugin-api@1.5.0
  - @backstage/catalog-model@1.2.1
  - @backstage/theme@0.2.18

## 0.9.1-next.2

### Patch Changes

- 8bc7dcec820: Fix dark theme Swagger's clear button font color.
- Updated dependencies
  - @backstage/core-components@0.12.5-next.2
  - @backstage/plugin-catalog-react@1.4.0-next.2
  - @backstage/plugin-catalog@1.9.0-next.2
  - @backstage/core-plugin-api@1.5.0-next.2

## 0.9.1-next.1

### Patch Changes

- 52b0022dab7: Updated dependency `msw` to `^1.0.0`.
- 9820eb5d24f: Add a `columns` prop to certain components that use the `EntityTable` for easier extensibility.
- Updated dependencies
  - @backstage/plugin-catalog@1.9.0-next.1
  - @backstage/core-components@0.12.5-next.1
  - @backstage/core-plugin-api@1.4.1-next.1
  - @backstage/theme@0.2.18-next.0
  - @backstage/plugin-catalog-react@1.4.0-next.1
  - @backstage/catalog-model@1.2.1-next.1

## 0.9.1-next.0

### Patch Changes

- 095e755d9b: Add ApiDefinitionDialog component for fast access to the API definition in ProvidedApiCards and ConsumedApiCards.
- Updated dependencies
  - @backstage/plugin-catalog-react@1.4.0-next.0
  - @backstage/core-plugin-api@1.4.1-next.0
  - @backstage/catalog-model@1.2.1-next.0
  - @backstage/plugin-catalog@1.9.0-next.0
  - @backstage/core-components@0.12.5-next.0
  - @backstage/theme@0.2.17

## 0.9.0

### Minor Changes

- 9ed53218a5: Adds a new tRPC API definition widget which users can utilize to integrate their tRPC API definitions into Backstage.

### Patch Changes

- 60996f8aba: Updating the readme with better `csp` instructions
- 6856ab98f4: Updated dependency `@asyncapi/react-component` to `1.0.0-next.47`.
- Updated dependencies
  - @backstage/plugin-catalog@1.8.0
  - @backstage/core-components@0.12.4
  - @backstage/catalog-model@1.2.0
  - @backstage/theme@0.2.17
  - @backstage/core-plugin-api@1.4.0
  - @backstage/plugin-catalog-react@1.3.0

## 0.9.0-next.2

### Minor Changes

- 9ed53218a5: Adds a new tRPC API definition widget which users can utilize to integrate their tRPC API definitions into Backstage.

### Patch Changes

- 6856ab98f4: Updated dependency `@asyncapi/react-component` to `1.0.0-next.47`.
- Updated dependencies
  - @backstage/catalog-model@1.2.0-next.1
  - @backstage/plugin-catalog@1.8.0-next.2
  - @backstage/core-components@0.12.4-next.1
  - @backstage/core-plugin-api@1.3.0
  - @backstage/theme@0.2.16
  - @backstage/plugin-catalog-react@1.3.0-next.2

## 0.8.15-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@1.8.0-next.1
  - @backstage/core-components@0.12.4-next.0
  - @backstage/plugin-catalog-react@1.3.0-next.1
  - @backstage/catalog-model@1.1.6-next.0
  - @backstage/core-plugin-api@1.3.0
  - @backstage/theme@0.2.16

## 0.8.15-next.0

### Patch Changes

- 60996f8aba: Updating the readme with better `csp` instructions
- Updated dependencies
  - @backstage/plugin-catalog-react@1.3.0-next.0
  - @backstage/catalog-model@1.1.6-next.0
  - @backstage/plugin-catalog@1.7.3-next.0

## 0.8.14

### Patch Changes

- 80ce4e8c29: Small updates to some components to ensure theme typography properties are inherited correctly.
- Updated dependencies
  - @backstage/catalog-model@1.1.5
  - @backstage/plugin-catalog-react@1.2.4
  - @backstage/core-components@0.12.3
  - @backstage/plugin-catalog@1.7.2
  - @backstage/core-plugin-api@1.3.0
  - @backstage/theme@0.2.16

## 0.8.14-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.3.0-next.1
  - @backstage/plugin-catalog-react@1.2.4-next.2
  - @backstage/catalog-model@1.1.5-next.1
  - @backstage/core-components@0.12.3-next.2
  - @backstage/theme@0.2.16
  - @backstage/plugin-catalog@1.7.2-next.2

## 0.8.14-next.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.5-next.1
  - @backstage/core-components@0.12.3-next.1
  - @backstage/core-plugin-api@1.2.1-next.0
  - @backstage/theme@0.2.16
  - @backstage/plugin-catalog@1.7.2-next.1
  - @backstage/plugin-catalog-react@1.2.4-next.1

## 0.8.14-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.5-next.0
  - @backstage/plugin-catalog-react@1.2.4-next.0
  - @backstage/core-components@0.12.3-next.0
  - @backstage/core-plugin-api@1.2.0
  - @backstage/theme@0.2.16
  - @backstage/plugin-catalog@1.7.2-next.0

## 0.8.13

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.2
  - @backstage/plugin-catalog@1.7.1
  - @backstage/plugin-catalog-react@1.2.3

## 0.8.12

### Patch Changes

- 2e701b3796: Internal refactor to use `react-router-dom` rather than `react-router`.
- 3280711113: Updated dependency `msw` to `^0.49.0`.
- Updated dependencies
  - @backstage/plugin-catalog@1.7.0
  - @backstage/core-plugin-api@1.2.0
  - @backstage/core-components@0.12.1
  - @backstage/plugin-catalog-react@1.2.2
  - @backstage/catalog-model@1.1.4
  - @backstage/theme@0.2.16

## 0.8.12-next.4

### Patch Changes

- 2e701b3796: Internal refactor to use `react-router-dom` rather than `react-router`.
- Updated dependencies
  - @backstage/core-components@0.12.1-next.4
  - @backstage/plugin-catalog@1.7.0-next.4
  - @backstage/plugin-catalog-react@1.2.2-next.4
  - @backstage/catalog-model@1.1.4-next.1
  - @backstage/core-plugin-api@1.2.0-next.2
  - @backstage/theme@0.2.16

## 0.8.12-next.3

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.1-next.3
  - @backstage/catalog-model@1.1.4-next.1
  - @backstage/core-plugin-api@1.2.0-next.2
  - @backstage/theme@0.2.16
  - @backstage/plugin-catalog@1.7.0-next.3
  - @backstage/plugin-catalog-react@1.2.2-next.3

## 0.8.12-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@1.7.0-next.2
  - @backstage/core-plugin-api@1.2.0-next.2
  - @backstage/core-components@0.12.1-next.2
  - @backstage/plugin-catalog-react@1.2.2-next.2
  - @backstage/catalog-model@1.1.4-next.1
  - @backstage/theme@0.2.16

## 0.8.12-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.1-next.1
  - @backstage/plugin-catalog@1.6.2-next.1
  - @backstage/core-plugin-api@1.1.1-next.1
  - @backstage/plugin-catalog-react@1.2.2-next.1
  - @backstage/catalog-model@1.1.4-next.1
  - @backstage/theme@0.2.16

## 0.8.12-next.0

### Patch Changes

- 3280711113: Updated dependency `msw` to `^0.49.0`.
- Updated dependencies
  - @backstage/core-components@0.12.1-next.0
  - @backstage/core-plugin-api@1.1.1-next.0
  - @backstage/plugin-catalog-react@1.2.2-next.0
  - @backstage/plugin-catalog@1.6.2-next.0
  - @backstage/catalog-model@1.1.4-next.0
  - @backstage/theme@0.2.16

## 0.8.11

### Patch Changes

- 4db78c2296: Updated dependency `@asyncapi/react-component` to `1.0.0-next.44`.
- Updated dependencies
  - @backstage/plugin-catalog-react@1.2.1
  - @backstage/core-components@0.12.0
  - @backstage/core-plugin-api@1.1.0
  - @backstage/catalog-model@1.1.3
  - @backstage/plugin-catalog@1.6.1
  - @backstage/theme@0.2.16

## 0.8.11-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.0-next.1
  - @backstage/catalog-model@1.1.3-next.0
  - @backstage/core-plugin-api@1.1.0-next.0
  - @backstage/theme@0.2.16
  - @backstage/plugin-catalog@1.6.1-next.1
  - @backstage/plugin-catalog-react@1.2.1-next.1

## 0.8.11-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.2.1-next.0
  - @backstage/core-components@0.12.0-next.0
  - @backstage/core-plugin-api@1.1.0-next.0
  - @backstage/catalog-model@1.1.3-next.0
  - @backstage/plugin-catalog@1.6.1-next.0
  - @backstage/theme@0.2.16

## 0.8.10

### Patch Changes

- 50c6e14aee: Updated dependency `@asyncapi/react-component` to `1.0.0-next.43`.
- 3d5bb521ee: Updated dependency `@asyncapi/react-component` to `1.0.0-next.42`.
- Updated dependencies
  - @backstage/catalog-model@1.1.2
  - @backstage/plugin-catalog-react@1.2.0
  - @backstage/plugin-catalog@1.6.0
  - @backstage/core-components@0.11.2
  - @backstage/core-plugin-api@1.0.7
  - @backstage/theme@0.2.16

## 0.8.10-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@1.6.0-next.2
  - @backstage/plugin-catalog-react@1.2.0-next.2
  - @backstage/catalog-model@1.1.2-next.2
  - @backstage/core-components@0.11.2-next.2
  - @backstage/core-plugin-api@1.0.7-next.2
  - @backstage/theme@0.2.16

## 0.8.10-next.1

### Patch Changes

- 50c6e14aee: Updated dependency `@asyncapi/react-component` to `1.0.0-next.43`.
- Updated dependencies
  - @backstage/plugin-catalog-react@1.2.0-next.1
  - @backstage/plugin-catalog@1.6.0-next.1
  - @backstage/core-components@0.11.2-next.1
  - @backstage/core-plugin-api@1.0.7-next.1
  - @backstage/catalog-model@1.1.2-next.1
  - @backstage/theme@0.2.16

## 0.8.10-next.0

### Patch Changes

- 3d5bb521ee: Updated dependency `@asyncapi/react-component` to `1.0.0-next.42`.
- Updated dependencies
  - @backstage/catalog-model@1.1.2-next.0
  - @backstage/core-components@0.11.2-next.0
  - @backstage/plugin-catalog@1.5.2-next.0
  - @backstage/plugin-catalog-react@1.1.5-next.0
  - @backstage/core-plugin-api@1.0.7-next.0
  - @backstage/theme@0.2.16

## 0.8.9

### Patch Changes

- 817f3196f6: Updated React Router dependencies to be peer dependencies.
- 7d47def9c4: Removed dependency on `@types/jest`.
- 667d917488: Updated dependency `msw` to `^0.47.0`.
- 87ec2ba4d6: Updated dependency `msw` to `^0.46.0`.
- bf5e9030eb: Updated dependency `msw` to `^0.45.0`.
- ef9ab322de: Minor API signatures cleanup
- c8bb0ff8ce: Minor cleanup of the public API surface to reduce the number of warnings
- Updated dependencies
  - @backstage/core-components@0.11.1
  - @backstage/core-plugin-api@1.0.6
  - @backstage/plugin-catalog-react@1.1.4
  - @backstage/plugin-catalog@1.5.1
  - @backstage/catalog-model@1.1.1

## 0.8.9-next.3

### Patch Changes

- 7d47def9c4: Removed dependency on `@types/jest`.
- Updated dependencies
  - @backstage/plugin-catalog-react@1.1.4-next.2
  - @backstage/catalog-model@1.1.1-next.0
  - @backstage/core-components@0.11.1-next.3
  - @backstage/core-plugin-api@1.0.6-next.3
  - @backstage/plugin-catalog@1.5.1-next.3

## 0.8.9-next.2

### Patch Changes

- 667d917488: Updated dependency `msw` to `^0.47.0`.
- 87ec2ba4d6: Updated dependency `msw` to `^0.46.0`.
- Updated dependencies
  - @backstage/core-components@0.11.1-next.2
  - @backstage/core-plugin-api@1.0.6-next.2
  - @backstage/plugin-catalog@1.5.1-next.2

## 0.8.9-next.1

### Patch Changes

- 817f3196f6: Updated React Router dependencies to be peer dependencies.
- Updated dependencies
  - @backstage/core-components@0.11.1-next.1
  - @backstage/core-plugin-api@1.0.6-next.1
  - @backstage/plugin-catalog-react@1.1.4-next.1
  - @backstage/plugin-catalog@1.5.1-next.1

## 0.8.9-next.0

### Patch Changes

- bf5e9030eb: Updated dependency `msw` to `^0.45.0`.
- ef9ab322de: Minor API signatures cleanup
- c8bb0ff8ce: Minor cleanup of the public API surface to reduce the number of warnings
- Updated dependencies
  - @backstage/core-plugin-api@1.0.6-next.0
  - @backstage/core-components@0.11.1-next.0
  - @backstage/plugin-catalog-react@1.1.4-next.0
  - @backstage/plugin-catalog@1.5.1-next.0

## 0.8.8

### Patch Changes

- dae12c71cf: Updated dependency `@asyncapi/react-component` to `1.0.0-next.40`.
- Updated dependencies
  - @backstage/core-components@0.11.0
  - @backstage/core-plugin-api@1.0.5
  - @backstage/plugin-catalog@1.5.0
  - @backstage/plugin-catalog-react@1.1.3

## 0.8.8-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.1.3-next.2
  - @backstage/core-components@0.11.0-next.2
  - @backstage/plugin-catalog@1.5.0-next.2

## 0.8.8-next.1

### Patch Changes

- dae12c71cf: Updated dependency `@asyncapi/react-component` to `1.0.0-next.40`.
- Updated dependencies
  - @backstage/core-components@0.10.1-next.1
  - @backstage/plugin-catalog@1.5.0-next.1
  - @backstage/plugin-catalog-react@1.1.3-next.1

## 0.8.8-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.0.5-next.0
  - @backstage/plugin-catalog@1.5.0-next.0
  - @backstage/plugin-catalog-react@1.1.3-next.0
  - @backstage/core-components@0.10.1-next.0

## 0.8.7

### Patch Changes

- a70869e775: Updated dependency `msw` to `^0.43.0`.
- 8006d0f9bf: Updated dependency `msw` to `^0.44.0`.
- b76eea25ed: Updated dependency `@asyncapi/react-component` to `1.0.0-next.39`.
- a274fe38b9: Add hidden title column to catalog and API table to enable filtering by title.
- 9432a05cf3: Set font colors correctly for descriptions containing HTML
- Updated dependencies
  - @backstage/core-components@0.10.0
  - @backstage/catalog-model@1.1.0
  - @backstage/plugin-catalog@1.4.0
  - @backstage/core-plugin-api@1.0.4
  - @backstage/plugin-catalog-react@1.1.2
  - @backstage/theme@0.2.16

## 0.8.7-next.3

### Patch Changes

- a70869e775: Updated dependency `msw` to `^0.43.0`.
- b76eea25ed: Updated dependency `@asyncapi/react-component` to `1.0.0-next.39`.
- 9432a05cf3: Set font colors correctly for descriptions containing HTML
- Updated dependencies
  - @backstage/core-plugin-api@1.0.4-next.0
  - @backstage/core-components@0.10.0-next.3
  - @backstage/catalog-model@1.1.0-next.3
  - @backstage/plugin-catalog-react@1.1.2-next.3
  - @backstage/plugin-catalog@1.4.0-next.3

## 0.8.7-next.2

### Patch Changes

- a274fe38b9: Add hidden title column to catalog and API table to enable filtering by title.
- Updated dependencies
  - @backstage/core-components@0.10.0-next.2
  - @backstage/catalog-model@1.1.0-next.2
  - @backstage/theme@0.2.16-next.1
  - @backstage/plugin-catalog@1.4.0-next.2
  - @backstage/plugin-catalog-react@1.1.2-next.2

## 0.8.7-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.9.6-next.1
  - @backstage/catalog-model@1.1.0-next.1
  - @backstage/plugin-catalog@1.3.1-next.1
  - @backstage/theme@0.2.16-next.0
  - @backstage/plugin-catalog-react@1.1.2-next.1

## 0.8.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.1.0-next.0
  - @backstage/core-components@0.9.6-next.0
  - @backstage/plugin-catalog@1.3.1-next.0
  - @backstage/plugin-catalog-react@1.1.2-next.0

## 0.8.6

### Patch Changes

- 8f7b1835df: Updated dependency `msw` to `^0.41.0`.
- 811ff4bcf4: Updated `swagger-ui-react` to 4.11.1 in order to address a [XSS vulnerability](https://github.com/advisories/GHSA-hqq7-2q2v-82xq) in `@braintree/sanitize-url`
- Updated dependencies
  - @backstage/plugin-catalog@1.3.0
  - @backstage/plugin-catalog-react@1.1.1
  - @backstage/core-components@0.9.5
  - @backstage/core-plugin-api@1.0.3
  - @backstage/catalog-model@1.0.3

## 0.8.6-next.1

### Patch Changes

- 8f7b1835df: Updated dependency `msw` to `^0.41.0`.
- Updated dependencies
  - @backstage/core-components@0.9.5-next.1
  - @backstage/core-plugin-api@1.0.3-next.0
  - @backstage/catalog-model@1.0.3-next.0
  - @backstage/plugin-catalog@1.2.1-next.1
  - @backstage/plugin-catalog-react@1.1.1-next.1

## 0.8.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.1.1-next.0
  - @backstage/plugin-catalog@1.2.1-next.0
  - @backstage/core-components@0.9.5-next.0

## 0.8.5

### Patch Changes

- 2c279df4eb: Updated dependency `graphiql` to `^1.8.8`.
- 4274844a8c: Use InfoCardVariants on custom cards variant attribute
- 09fa05e5d7: Bumped @asyncapi/react-component > openapi-sampler > json-pointer to resolve security vulnerability CVE-2021-23820
- 165790975d: Updated dependency `@asyncapi/react-component` to `1.0.0-next.37`.
- 7f6f97d151: Updated dependency `@asyncapi/react-component` to `1.0.0-next.38`.
- 91d0c9d186: Add the dependency `graphql-ws` to fix the latest release of `@graphiql/toolkit` that has a missing dependency
- 433a609a15: Updated the rendering of AsyncApi definitions to be able to resolve absolute HTTP \$ref references.
- Updated dependencies
  - @backstage/core-components@0.9.4
  - @backstage/core-plugin-api@1.0.2
  - @backstage/plugin-catalog@1.2.0
  - @backstage/plugin-catalog-react@1.1.0
  - @backstage/catalog-model@1.0.2

## 0.8.5-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.9.4-next.1
  - @backstage/plugin-catalog@1.2.0-next.2
  - @backstage/plugin-catalog-react@1.1.0-next.2
  - @backstage/catalog-model@1.0.2-next.0
  - @backstage/core-plugin-api@1.0.2-next.1

## 0.8.5-next.1

### Patch Changes

- 2c279df4eb: Updated dependency `graphiql` to `^1.8.8`.
- 165790975d: Updated dependency `@asyncapi/react-component` to `1.0.0-next.37`.
- 7f6f97d151: Updated dependency `@asyncapi/react-component` to `1.0.0-next.38`.
- Updated dependencies
  - @backstage/core-components@0.9.4-next.0
  - @backstage/core-plugin-api@1.0.2-next.0
  - @backstage/plugin-catalog@1.2.0-next.1
  - @backstage/plugin-catalog-react@1.1.0-next.1

## 0.8.5-next.0

### Patch Changes

- 4274844a8c: Use InfoCardVariants on custom cards variant attribute
- 09fa05e5d7: Bumped @asyncapi/react-component > openapi-sampler > json-pointer to resolve security vulnerability CVE-2021-23820
- 433a609a15: Updated the rendering of AsyncApi definitions to be able to resolve absolute HTTP \$ref references.
- Updated dependencies
  - @backstage/plugin-catalog@1.2.0-next.0
  - @backstage/plugin-catalog-react@1.1.0-next.0

## 0.8.4

### Patch Changes

- 24254fd433: build(deps): bump `@testing-library/user-event` from 13.5.0 to 14.0.0
- ae321bd414: build(deps): bump `@asyncapi/react-component`
- 230ad0826f: Bump to using `@types/node` v16
- 1c8ebf7af2: Add dedicated gRPC api definition widget
- Updated dependencies
  - @backstage/plugin-catalog-react@1.0.1
  - @backstage/catalog-model@1.0.1
  - @backstage/core-components@0.9.3
  - @backstage/core-plugin-api@1.0.1
  - @backstage/plugin-catalog@1.1.0

## 0.8.4-next.3

### Patch Changes

- 24254fd433: build(deps): bump `@testing-library/user-event` from 13.5.0 to 14.0.0
- 230ad0826f: Bump to using `@types/node` v16
- 1c8ebf7af2: Add dedicated gRPC api definition widget
- Updated dependencies
  - @backstage/core-components@0.9.3-next.2
  - @backstage/core-plugin-api@1.0.1-next.0
  - @backstage/plugin-catalog-react@1.0.1-next.3
  - @backstage/plugin-catalog@1.1.0-next.3

## 0.8.4-next.2

### Patch Changes

- ae321bd414: build(deps): bump `@asyncapi/react-component`
- Updated dependencies
  - @backstage/core-components@0.9.3-next.1
  - @backstage/plugin-catalog-react@1.0.1-next.2
  - @backstage/plugin-catalog@1.1.0-next.2
  - @backstage/catalog-model@1.0.1-next.1

## 0.8.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.0.1-next.1
  - @backstage/plugin-catalog@1.1.0-next.1

## 0.8.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.0.1-next.0
  - @backstage/plugin-catalog@1.0.1-next.0
  - @backstage/plugin-catalog-react@1.0.1-next.0
  - @backstage/core-components@0.9.3-next.0

## 0.8.3

### Patch Changes

- a422d7ce5e: chore(deps): bump `@testing-library/react` from 11.2.6 to 12.1.3
- c689d7a94c: Switched to using `CatalogFilterLayout` from `@backstage/plugin-catalog-react`.
- f24ef7864e: Minor typo fixes
- Updated dependencies
  - @backstage/core-components@0.9.2
  - @backstage/core-plugin-api@1.0.0
  - @backstage/plugin-catalog-react@1.0.0
  - @backstage/plugin-catalog@1.0.0
  - @backstage/catalog-model@1.0.0

## 0.8.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@0.10.0
  - @backstage/plugin-catalog-react@0.9.0
  - @backstage/core-components@0.9.1
  - @backstage/catalog-model@0.13.0

## 0.8.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@0.10.0-next.0
  - @backstage/plugin-catalog-react@0.9.0-next.0
  - @backstage/core-components@0.9.1-next.0
  - @backstage/catalog-model@0.13.0-next.0

## 0.8.1

### Patch Changes

- 899f196af5: Use `getEntityByRef` instead of `getEntityByName` in the catalog client
- Updated dependencies
  - @backstage/catalog-model@0.12.0
  - @backstage/core-components@0.9.0
  - @backstage/plugin-catalog@0.9.1
  - @backstage/plugin-catalog-react@0.8.0
  - @backstage/core-plugin-api@0.8.0

## 0.8.0

### Minor Changes

- 2262fe19c9: **BREAKING**: Removed support for passing in an explicit `entity` prop to entity page extensions, which has been deprecated for a long time. This is only a breaking change at the TypeScript level, as this property was already ignored.

### Patch Changes

- 306c366fc9: chore(deps): bump `@asyncapi/react-component`
- 919cf2f836: Minor updates to match the new `targetRef` field of relations, and to stop consuming the `target` field
- Updated dependencies
  - @backstage/plugin-catalog@0.9.0
  - @backstage/core-components@0.8.10
  - @backstage/plugin-catalog-react@0.7.0
  - @backstage/catalog-model@0.11.0
  - @backstage/core-plugin-api@0.7.0

## 0.7.3

### Patch Changes

- 1ed305728b: Bump `node-fetch` to version 2.6.7 and `cross-fetch` to version 3.1.5
- c77c5c7eb6: Added `backstage.role` to `package.json`
- deaf6065db: Adapt to the new `CatalogApi.getLocationByRef`
- Updated dependencies
  - @backstage/core-components@0.8.9
  - @backstage/core-plugin-api@0.6.1
  - @backstage/plugin-catalog@0.8.0
  - @backstage/plugin-catalog-react@0.6.15
  - @backstage/catalog-model@0.10.0
  - @backstage/theme@0.2.15

## 0.7.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.8.8
  - @backstage/plugin-catalog-react@0.6.14
  - @backstage/plugin-catalog@0.7.12

## 0.7.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.8.8-next.0
  - @backstage/plugin-catalog-react@0.6.14-next.0
  - @backstage/plugin-catalog@0.7.12-next.0

## 0.7.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.8.7
  - @backstage/plugin-catalog-react@0.6.13
  - @backstage/plugin-catalog@0.7.11

## 0.7.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.8.7-next.0
  - @backstage/plugin-catalog@0.7.11-next.0
  - @backstage/plugin-catalog-react@0.6.13-next.0

## 0.7.0

### Minor Changes

- b3831be2fe: Renamed the `createComponent` external route to `registerApi` since it's now recommended to link to the entity registration page rather than the creation page.

### Patch Changes

- 306d879536: chore(deps): bump `react-syntax-highligher` and `swagger-ui-react`
- c007bea546: Export `GraphQlDefinitionWidget` to be reused.
- cd4e3c4d4e: Using an explicitly empty string for the url argument ensures that the swagger UI does not run into undefined errors.
- 0c0d8a47e7: Bump @asyncapi/react-component for CVE

  [CVE-2022-21680](https://github.com/advisories/GHSA-rrrm-qjm4-v8hf) and [CVE-2022-21681](https://github.com/advisories/GHSA-5v2h-r2cx-5xgj)

  See https://github.com/asyncapi/asyncapi-react/pull/522

- Updated dependencies
  - @backstage/core-components@0.8.5
  - @backstage/core-plugin-api@0.6.0
  - @backstage/plugin-catalog@0.7.9
  - @backstage/plugin-catalog-react@0.6.12
  - @backstage/catalog-model@0.9.10

## 0.6.23-next.0

### Patch Changes

- 306d879536: chore(deps): bump `react-syntax-highligher` and `swagger-ui-react`
- c007bea546: Export `GraphQlDefinitionWidget` to be reused.
- cd4e3c4d4e: Using an explicitly empty string for the url argument ensures that the swagger UI does not run into undefined errors.
- Updated dependencies
  - @backstage/core-components@0.8.5-next.0
  - @backstage/core-plugin-api@0.6.0-next.0
  - @backstage/plugin-catalog@0.7.9-next.0
  - @backstage/plugin-catalog-react@0.6.12-next.0
  - @backstage/catalog-model@0.9.10-next.0

## 0.6.22

### Patch Changes

- faf844e269: Update @asyncapi/react-component to 1.0.0-next.26, which will fix the
  `ResizeObserver loop limit exceeded` errors which we encountered in several E2E
  tests.

  For more details check the following links:

  - https://github.com/backstage/backstage/pull/8088#issuecomment-991183968
  - https://github.com/asyncapi/asyncapi-react/issues/498

- Updated dependencies
  - @backstage/core-components@0.8.4
  - @backstage/core-plugin-api@0.5.0
  - @backstage/plugin-catalog-react@0.6.11
  - @backstage/catalog-model@0.9.9
  - @backstage/plugin-catalog@0.7.8

## 0.6.21

### Patch Changes

- 11b81683a9: Support customizing index page layouts via outlets
- Updated dependencies
  - @backstage/core-plugin-api@0.4.1
  - @backstage/plugin-catalog-react@0.6.10
  - @backstage/core-components@0.8.3
  - @backstage/plugin-catalog@0.7.7

## 0.6.20

### Patch Changes

- de81b7455e: Display entity title on `ApiDefinitionCard` if defined
- Updated dependencies
  - @backstage/plugin-catalog@0.7.6
  - @backstage/plugin-catalog-react@0.6.9

## 0.6.19

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@0.4.0
  - @backstage/plugin-catalog-react@0.6.8
  - @backstage/core-components@0.8.2
  - @backstage/plugin-catalog@0.7.5

## 0.6.18

### Patch Changes

- cd450844f6: Moved React dependencies to `peerDependencies` and allow both React v16 and v17 to be used.
- Updated dependencies
  - @backstage/core-components@0.8.0
  - @backstage/core-plugin-api@0.3.0
  - @backstage/plugin-catalog@0.7.4
  - @backstage/plugin-catalog-react@0.6.5

## 0.6.17

### Patch Changes

- dde1681f33: chore(dependencies): bump `graphiql` package to latest
- ef64a444ca: Update AsyncAPI component to 1.0.0-x releases

## 0.6.16

### Patch Changes

- 752a53d94e: Improve theme integration for OpenApi definition
- Updated dependencies
  - @backstage/core-components@0.7.6
  - @backstage/theme@0.2.14
  - @backstage/core-plugin-api@0.2.2

## 0.6.15

### Patch Changes

- c982fc12cb: Adjusted some styles in the OpenAPI definition, for elements which were barely readable in dark mode.
- Updated dependencies
  - @backstage/core-plugin-api@0.2.1
  - @backstage/core-components@0.7.5

## 0.6.14

### Patch Changes

- a125278b81: Refactor out the deprecated path and icon from RouteRefs
- Updated dependencies
  - @backstage/plugin-catalog@0.7.3
  - @backstage/catalog-model@0.9.7
  - @backstage/plugin-catalog-react@0.6.4
  - @backstage/core-components@0.7.4
  - @backstage/core-plugin-api@0.2.0

## 0.6.13

### Patch Changes

- 044c38e739: Lazy load all API definition widgets. The widgets use libraries like
  `swagger-ui`, `graphiql`, and `@asyncapi/react-component` which are quite heavy
  weight. To improve initial load times, the widgets are only loaded once used.
- Updated dependencies
  - @backstage/core-components@0.7.3
  - @backstage/theme@0.2.13
  - @backstage/core-plugin-api@0.1.13
  - @backstage/plugin-catalog-react@0.6.3

## 0.6.12

### Patch Changes

- d03ee85ff8: Bump `swagger-ui-react` to `^4.0.0-rc.3`.
- 3c50c86604: Remove unused dependency on material-icons/font
- 6ed423c139: lock down the `swagger-client`
- b6ab93c421: Add actions props to the ApiExplorerPage
- Updated dependencies
  - @backstage/plugin-catalog-react@0.6.0
  - @backstage/plugin-catalog@0.7.1
  - @backstage/core-components@0.7.0
  - @backstage/theme@0.2.11

## 0.6.11

### Patch Changes

- 81a41ec249: Added a `name` key to all extensions in order to improve Analytics API metadata.
- Updated dependencies
  - @backstage/core-components@0.6.1
  - @backstage/core-plugin-api@0.1.10
  - @backstage/plugin-catalog@0.7.0
  - @backstage/plugin-catalog-react@0.5.2
  - @backstage/catalog-model@0.9.4

## 0.6.10

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@0.1.9
  - @backstage/core-components@0.6.0
  - @backstage/plugin-catalog@0.6.17
  - @backstage/plugin-catalog-react@0.5.1

## 0.6.9

### Patch Changes

- cc464a56b3: This makes Type and Lifecycle columns consistent for all table cases and adds a new line in Description column for better readability
- Updated dependencies
  - @backstage/core-components@0.5.0
  - @backstage/plugin-catalog@0.6.16
  - @backstage/plugin-catalog-react@0.5.0
  - @backstage/catalog-model@0.9.3

## 0.6.8

### Patch Changes

- 9f1362dcc1: Upgrade `@material-ui/lab` to `4.0.0-alpha.57`.
- Updated dependencies
  - @backstage/core-components@0.4.2
  - @backstage/plugin-catalog@0.6.15
  - @backstage/plugin-catalog-react@0.4.6
  - @backstage/core-plugin-api@0.1.8

## 0.6.7

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@0.4.5
  - @backstage/core-components@0.4.0
  - @backstage/plugin-catalog@0.6.14
  - @backstage/catalog-model@0.9.1

## 0.6.6

### Patch Changes

- 56c773909: Switched `@types/react` dependency to request `*` rather than a specific version.
- 0383314c9: Support deep linking in OpenAPI definitions.
- Updated dependencies
  - @backstage/core-components@0.3.1
  - @backstage/core-plugin-api@0.1.6
  - @backstage/plugin-catalog@0.6.11
  - @backstage/plugin-catalog-react@0.4.2

## 0.6.5

### Patch Changes

- 7b8aa8d0d: Move the `CreateComponentButton` from the catalog plugin to the `core-components` & rename it to `CreateButton` to be reused inside the api-docs plugin & scaffolder plugin, but also future plugins. Additionally, improve responsiveness of `CreateButton` & `SupportButton` by shrinking them to `IconButtons` on smaller screens.
- Updated dependencies
  - @backstage/plugin-catalog@0.6.10
  - @backstage/core-components@0.3.0
  - @backstage/core-plugin-api@0.1.5
  - @backstage/plugin-catalog-react@0.4.1

## 0.6.4

### Patch Changes

- 9d40fcb1e: - Bumping `material-ui/core` version to at least `4.12.2` as they made some breaking changes in later versions which broke `Pagination` of the `Table`.
  - Switching out `material-table` to `@material-table/core` for support for the later versions of `material-ui/core`
  - This causes a minor API change to `@backstage/core-components` as the interface for `Table` re-exports the `prop` from the underlying `Table` components.
  - `onChangeRowsPerPage` has been renamed to `onRowsPerPageChange`
  - `onChangePage` has been renamed to `onPageChange`
  - Migration guide is here: https://material-table-core.com/docs/breaking-changes
- bebc09fa8: Add explicit import for `isomorphic-form-data` needed for `swagger-ui-react`
- Updated dependencies
  - @backstage/core-components@0.2.0
  - @backstage/plugin-catalog@0.6.9
  - @backstage/plugin-catalog-react@0.4.0
  - @backstage/core-plugin-api@0.1.4
  - @backstage/theme@0.2.9

## 0.6.3

### Patch Changes

- 45b5fc3a8: Updated the layout of catalog and API index pages to handle smaller screen sizes. This adds responsive wrappers to the entity tables, and switches filters to a drawer when width-constrained. If you have created a custom catalog or API index page, you will need to update the page structure to match the updated [catalog customization](https://backstage.io/docs/features/software-catalog/catalog-customization) documentation.
- Updated dependencies
  - @backstage/core-components@0.1.6
  - @backstage/plugin-catalog@0.6.8
  - @backstage/plugin-catalog-react@0.3.1

## 0.6.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog@0.6.7
  - @backstage/plugin-catalog-react@0.3.0

## 0.6.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.1.5
  - @backstage/catalog-model@0.9.0
  - @backstage/plugin-catalog@0.6.6
  - @backstage/plugin-catalog-react@0.2.6

## 0.6.0

### Minor Changes

- d719926d2: **BREAKING CHANGE** Remove deprecated route registrations, meaning that it is no longer enough to only import the plugin in the app and the exported page extension must be used instead.

### Patch Changes

- 48c9fcd33: Migrated to use the new `@backstage/core-*` packages rather than `@backstage/core`.
- 7bd46b19d: Move `EntityTypePicker` to be consistent with `CatalogPage` and remove `api:` prefix from entity names
- Updated dependencies
  - @backstage/plugin-catalog@0.6.4
  - @backstage/core-plugin-api@0.1.3
  - @backstage/catalog-model@0.8.4
  - @backstage/plugin-catalog-react@0.2.4

## 0.5.0

### Minor Changes

- 2ebc430c4: Rework `ApiExplorerPage` to utilize `EntityListProvider` to provide a consistent UI with the `CatalogIndexPage` which now exposes support for starring entities, pagination, and customizing columns.

### Patch Changes

- 14ce64b4f: Add pagination to ApiExplorerTable
- Updated dependencies
  - @backstage/plugin-catalog-react@0.2.3
  - @backstage/plugin-catalog@0.6.3
  - @backstage/catalog-model@0.8.3
  - @backstage/core@0.7.13

## 0.4.15

### Patch Changes

- Updated dependencies [add62a455]
- Updated dependencies [cc592248b]
- Updated dependencies [17c497b81]
- Updated dependencies [704875e26]
  - @backstage/catalog-model@0.8.0
  - @backstage/core@0.7.11
  - @backstage/plugin-catalog-react@0.2.0

## 0.4.14

### Patch Changes

- 65e6c4541: Remove circular dependencies
- Updated dependencies [f7f7783a3]
- Updated dependencies [65e6c4541]
- Updated dependencies [68fdbf014]
- Updated dependencies [5da6a561d]
  - @backstage/catalog-model@0.7.10
  - @backstage/core@0.7.10

## 0.4.13

### Patch Changes

- 062bbf90f: chore: bump `@testing-library/user-event` from 12.8.3 to 13.1.8
- 889d89b6e: Fix state persisted in the URL make search input in the table toolbar lose their
  focus.
- 675a569a9: chore: bump `react-use` dependency in all packages
- Updated dependencies [062bbf90f]
- Updated dependencies [10c008a3a]
- Updated dependencies [889d89b6e]
- Updated dependencies [16be1d093]
- Updated dependencies [3f988cb63]
- Updated dependencies [675a569a9]
  - @backstage/core@0.7.9
  - @backstage/plugin-catalog-react@0.1.6
  - @backstage/catalog-model@0.7.9

## 0.4.12

### Patch Changes

- 1ce80ff02: Resolve issues with AsyncAPI rendering by updating `@asyncapi/react-component`
  to `0.23.0`. The theming of the component is adjusted to the latest styling
  changes.
- c614ede9a: Updated README to have up-to-date install instructions.
- 07a7806c3: Added fields filtering in get API entities to avoid the requesting of unused data
- Updated dependencies [9afcac5af]
- Updated dependencies [e0c9ed759]
- Updated dependencies [6eaecbd81]
  - @backstage/core@0.7.7

## 0.4.11

### Patch Changes

- 12390778e: chore(deps): bump @asyncapi/react-component from 0.19.2 to 0.22.3
- 5cafcf452: add debounce time attribute for apis-docs for search, giving more time to the users when they are typing.
- Updated dependencies [bb5055aee]
- Updated dependencies [d0d1c2f7b]
- Updated dependencies [5d0740563]
- Updated dependencies [5cafcf452]
- Updated dependencies [86a95ba67]
- Updated dependencies [e27cb6c45]
  - @backstage/catalog-model@0.7.7
  - @backstage/core@0.7.5

## 0.4.10

### Patch Changes

- ee5529268: Include the GraphiQL stylesheet
- 60bddefce: Export `apiDocsConfigRef` from `api-docs` plugin to allow extending it with
  custom API rendering.
- 9f48b548c: Make it possible to specify entity type to `useEntity` when it's known
- Updated dependencies [9f48b548c]
- Updated dependencies [8488a1a96]
  - @backstage/plugin-catalog-react@0.1.4
  - @backstage/catalog-model@0.7.5

## 0.4.9

### Patch Changes

- 9ca0e4009: use local version of lowerCase and upperCase methods
- Updated dependencies [8686eb38c]
- Updated dependencies [9ca0e4009]
- Updated dependencies [34ff49b0f]
  - @backstage/core@0.7.2
  - @backstage/plugin-catalog-react@0.1.2

## 0.4.8

### Patch Changes

- 32a003973: Update messaging when no entities are in a table.
- 2386de1d3: Add organization name to the API Explorer page title
- f71589800: The api-docs plugin has been migrated to use an [external route reference](https://backstage.io/docs/plugins/composability#binding-external-routes-in-the-app) to dynamically link to the create component page. This means you need to migrate the api docs plugin to use the new extension components, as well as bind the external route.

  To bind the external route from the api docs plugin to the scaffolder template index page, make sure you have the appropriate imports and add the following to the `createApp` call:

  ```ts
  import { apiDocsPlugin } from '@backstage/plugin-api-docs';
  import { scaffolderPlugin } from '@backstage/plugin-scaffolder';

  const app = createApp({
    // ...
    bindRoutes({ bind }) {
      bind(apiDocsPlugin.externalRoutes, {
        createComponent: scaffolderPlugin.routes.root,
      });
    },
  });
  ```

  If you choose to not bind the routes, the button to create new APIs is not displayed.

- Updated dependencies [12d8f27a6]
- Updated dependencies [40c0fdbaa]
- Updated dependencies [2a271d89e]
- Updated dependencies [bece09057]
- Updated dependencies [169f48deb]
- Updated dependencies [8a1566719]
- Updated dependencies [9d455f69a]
- Updated dependencies [4c049a1a1]
- Updated dependencies [02816ecd7]
  - @backstage/catalog-model@0.7.3
  - @backstage/core@0.7.0
  - @backstage/plugin-catalog-react@0.1.1

## 0.4.7

### Patch Changes

- d6593abe6: Remove domain column from `HasSystemsCard` and system from `HasComponentsCard`,
  `HasSubcomponentsCard`, and `HasApisCard`.
- 437bac549: Make the description column in the catalog table and api-docs table use up as
  much space as possible before hiding overflowing text.
- 5469a9761: Changes made in CatalogTable and ApiExplorerTable for using the OverflowTooltip component for truncating large description and showing tooltip on hover-over.
- Updated dependencies [3a58084b6]
- Updated dependencies [e799e74d4]
- Updated dependencies [d0760ecdf]
- Updated dependencies [1407b34c6]
- Updated dependencies [88f1f1b60]
- Updated dependencies [bad21a085]
- Updated dependencies [9615e68fb]
- Updated dependencies [49f9b7346]
- Updated dependencies [5c2e2863f]
- Updated dependencies [3a58084b6]
- Updated dependencies [2c1f2a7c2]
  - @backstage/core@0.6.3
  - @backstage/plugin-catalog-react@0.1.0
  - @backstage/catalog-model@0.7.2

## 0.4.6

### Patch Changes

- 0af242b6d: Introduce new cards to `@backstage/plugin-catalog` that can be added to entity pages:

  - `EntityHasSystemsCard` to display systems of a domain.
  - `EntityHasComponentsCard` to display components of a system.
  - `EntityHasSubcomponentsCard` to display subcomponents of a subcomponent.
  - In addition, `EntityHasApisCard` to display APIs of a system is added to `@backstage/plugin-api-docs`.

  `@backstage/plugin-catalog-react` now provides an `EntityTable` to build own cards for entities.
  The styling of the tables and new cards was also applied to the existing `EntityConsumedApisCard`,
  `EntityConsumingComponentsCard`, `EntityProvidedApisCard`, and `EntityProvidingComponentsCard`.

- Updated dependencies [fd3f2a8c0]
- Updated dependencies [d34d26125]
- Updated dependencies [0af242b6d]
- Updated dependencies [f4c2bcf54]
- Updated dependencies [10a0124e0]
- Updated dependencies [07e226872]
- Updated dependencies [f62e7abe5]
- Updated dependencies [96f378d10]
- Updated dependencies [688b73110]
  - @backstage/core@0.6.2
  - @backstage/plugin-catalog-react@0.0.4

## 0.4.5

### Patch Changes

- f5e564cd6: Improve display of error messages
- Updated dependencies [19d354c78]
- Updated dependencies [b51ee6ece]
  - @backstage/plugin-catalog-react@0.0.3
  - @backstage/core@0.6.1

## 0.4.4

### Patch Changes

- 7fc89bae2: Display owner and system as entity page links in the tables of the `api-docs`
  plugin.

  Move `isOwnerOf` and `getEntityRelations` from `@backstage/plugin-catalog` to
  `@backstage/plugin-catalog-react` and export it from there to use it by other
  plugins.

- bc5082a00: Migrate to new composability API, exporting the plugin as `apiDocsPlugin`, index page as `ApiExplorerPage`, and entity page cards as `EntityApiDefinitionCard`, `EntityConsumedApisCard`, `EntityConsumingComponentsCard`, `EntityProvidedApisCard`, and `EntityProvidingComponentsCard`.
- 019fe39a0: Switch dependency from `@backstage/plugin-catalog` to `@backstage/plugin-catalog-react`.
- Updated dependencies [12ece98cd]
- Updated dependencies [d82246867]
- Updated dependencies [7fc89bae2]
- Updated dependencies [c810082ae]
- Updated dependencies [5fa3bdb55]
- Updated dependencies [6e612ce25]
- Updated dependencies [025e122c3]
- Updated dependencies [21e624ba9]
- Updated dependencies [da9f53c60]
- Updated dependencies [32c95605f]
- Updated dependencies [7881f2117]
- Updated dependencies [54c7d02f7]
- Updated dependencies [11cb5ef94]
  - @backstage/core@0.6.0
  - @backstage/plugin-catalog-react@0.0.2
  - @backstage/theme@0.2.3
  - @backstage/catalog-model@0.7.1

## 0.4.3

### Patch Changes

- 8855f61f6: Update `@asyncapi/react-component` to 0.18.2
- Updated dependencies [def2307f3]
- Updated dependencies [efd6ef753]
- Updated dependencies [593632f07]
- Updated dependencies [33846acfc]
- Updated dependencies [a187b8ad0]
- Updated dependencies [f04db53d7]
- Updated dependencies [a93f42213]
  - @backstage/catalog-model@0.7.0
  - @backstage/core@0.5.0
  - @backstage/plugin-catalog@0.2.12

## 0.4.2

### Patch Changes

- 9161531b2: Link register API to catalog-import plugin
- Updated dependencies [a08c32ced]
- Updated dependencies [7e0b8cac5]
- Updated dependencies [87c0c53c2]
  - @backstage/core@0.4.3
  - @backstage/plugin-catalog@0.2.9

## 0.4.1

### Patch Changes

- Updated dependencies [c911061b7]
- Updated dependencies [8ef71ed32]
- Updated dependencies [0e6298f7e]
- Updated dependencies [ac3560b42]
  - @backstage/catalog-model@0.6.0
  - @backstage/core@0.4.1
  - @backstage/plugin-catalog@0.2.7

## 0.4.0

### Minor Changes

- 246799c7f: Stop exposing a custom router from the `api-docs` plugin. Instead, use the
  widgets exported by the plugin to compose your custom entity pages.

  Instead of displaying the API definitions directly in the API tab of the
  component, it now contains tables linking to the API entities. This also adds
  new widgets to display relationships (bot provides & consumes relationships)
  between components and APIs.

  See the changelog of `create-app` for a migration guide.

### Patch Changes

- Updated dependencies [2527628e1]
- Updated dependencies [6011b7d3e]
- Updated dependencies [1c69d4716]
- Updated dependencies [83b6e0c1f]
- Updated dependencies [1665ae8bb]
- Updated dependencies [04f26f88d]
- Updated dependencies [ff243ce96]
  - @backstage/core@0.4.0
  - @backstage/plugin-catalog@0.2.6
  - @backstage/catalog-model@0.5.0
  - @backstage/theme@0.2.2

## 0.3.1

### Patch Changes

- 7eb8bfe4a: Update swagger-ui-react to 3.37.2
- Updated dependencies [08835a61d]
- Updated dependencies [a9fd599f7]
- Updated dependencies [bcc211a08]
- Updated dependencies [ebf37bbae]
  - @backstage/catalog-model@0.4.0
  - @backstage/plugin-catalog@0.2.5

## 0.3.0

### Minor Changes

- f3bb55ee3: APIs now have real entity pages that are customizable in the app.
  Therefore the old entity page from this plugin is removed.
  See the `packages/app` on how to create and customize the API entity page.

### Patch Changes

- 6f70ed7a9: Replace usage of implementsApis with relations
- Updated dependencies [6f70ed7a9]
- Updated dependencies [ab94c9542]
- Updated dependencies [2daf18e80]
- Updated dependencies [069cda35f]
  - @backstage/plugin-catalog@0.2.4
  - @backstage/catalog-model@0.3.1

## 0.2.2

### Patch Changes

- Updated dependencies [475fc0aaa]
- Updated dependencies [1166fcc36]
- Updated dependencies [1185919f3]
  - @backstage/core@0.3.2
  - @backstage/catalog-model@0.3.0
  - @backstage/plugin-catalog@0.2.3

## 0.2.1

### Patch Changes

- 0c0798f08: Persist table state of the API Explorer to the browser history. This allows to navigate between pages and come back to the previous filter state.
- 84b654d5d: Use dense table style and outlined chips in the API Explorer.
- 803527bd3: Upgrade @kyma-project/asyncapi-react to 0.14.2
- Updated dependencies [7b37d65fd]
- Updated dependencies [4aca74e08]
- Updated dependencies [e8f69ba93]
- Updated dependencies [0c0798f08]
- Updated dependencies [0c0798f08]
- Updated dependencies [199237d2f]
- Updated dependencies [6627b626f]
- Updated dependencies [4577e377b]
- Updated dependencies [2d0bd1be7]
  - @backstage/core@0.3.0
  - @backstage/theme@0.2.1
  - @backstage/plugin-catalog@0.2.1

## 0.2.0

### Minor Changes

- 28edd7d29: Create backend plugin through CLI
- 339668995: There were some missing features and markdown was not rendered properly, but this is fixed now.

  Details:

  - [`asyncapi/asyncapi-react#149`](https://github.com/asyncapi/asyncapi-react/pull/149) - fix: improve markdown rendering of nested fields
  - [`asyncapi/asyncapi-react#150`](https://github.com/asyncapi/asyncapi-react/pull/150) - feat: display the description of channels and operations
  - [`asyncapi/asyncapi-react#153`](https://github.com/asyncapi/asyncapi-react/pull/153) - fix: let the list of `enums` break into multiple lines

### Patch Changes

- a73979d45: Resolve some dark mode styling issues in asyncAPI specs
- Updated dependencies [28edd7d29]
- Updated dependencies [819a70229]
- Updated dependencies [3a4236570]
- Updated dependencies [ae5983387]
- Updated dependencies [0d4459c08]
- Updated dependencies [482b6313d]
- Updated dependencies [e0be86b6f]
- Updated dependencies [f70a52868]
- Updated dependencies [12b5fe940]
- Updated dependencies [368fd8243]
- Updated dependencies [1c60f716e]
- Updated dependencies [144c66d50]
- Updated dependencies [a768a07fb]
- Updated dependencies [b79017fd3]
- Updated dependencies [6d97d2d6f]
- Updated dependencies [5adfc005e]
- Updated dependencies [f0aa01bcc]
- Updated dependencies [0aecfded0]
- Updated dependencies [93a3fa3ae]
- Updated dependencies [782f3b354]
- Updated dependencies [8b9c8196f]
- Updated dependencies [2713f28f4]
- Updated dependencies [406015b0d]
- Updated dependencies [82759d3e4]
- Updated dependencies [60d40892c]
- Updated dependencies [ac8d5d5c7]
- Updated dependencies [2ebcfac8d]
- Updated dependencies [fa56f4615]
- Updated dependencies [ebca83d48]
- Updated dependencies [aca79334f]
- Updated dependencies [c0d5242a0]
- Updated dependencies [b3d57961c]
- Updated dependencies [0b956f21b]
- Updated dependencies [97c2cb19b]
- Updated dependencies [3beb5c9fc]
- Updated dependencies [754e31db5]
- Updated dependencies [1611c6dbc]
  - @backstage/plugin-catalog@0.2.0
  - @backstage/core@0.2.0
  - @backstage/catalog-model@0.2.0
  - @backstage/theme@0.2.0
