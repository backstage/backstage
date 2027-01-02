# @backstage/core-compat-api

## 0.6.2-next.2

### Patch Changes

- 53108fe: Prepared the published types for the React 19 type definitions. React 19 itself is not supported yet.
- Updated dependencies
  - @backstage/plugin-catalog-react@4.1.1-next.2
  - @backstage/frontend-plugin-api@1.2.0-next.1
  - @backstage/core-plugin-api@1.13.2-next.1
  - @backstage/plugin-app-react@0.3.2-next.1
  - @backstage/frontend-adapter-react-router-v6@0.2.2-next.1

## 0.6.2-next.1

### Patch Changes

- 1020006: Updated to use the shared opaque type helper in `@backstage/types`. Existing type identifiers and supported versions are unchanged.
- Updated dependencies
  - @backstage/plugin-catalog-react@4.1.1-next.1
  - @backstage/frontend-adapter-react-router-v6@0.2.2-next.0
  - @backstage/frontend-plugin-api@1.1.1-next.0
  - @backstage/types@1.3.0-next.0
  - @backstage/core-plugin-api@1.13.2-next.0
  - @backstage/plugin-app-react@0.3.2-next.0
  - @backstage/errors@1.4.2-next.0
  - @backstage/filter-predicates@0.2.3-next.0

## 0.6.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@4.1.1-next.0

## 0.6.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@4.1.0
  - @backstage/frontend-plugin-api@1.1.0
  - @backstage/filter-predicates@0.2.2
  - @backstage/errors@1.4.1
  - @backstage/types@1.2.3
  - @backstage/frontend-adapter-react-router-v6@0.2.1
  - @backstage/core-plugin-api@1.13.1
  - @backstage/plugin-app-react@0.3.1

## 0.6.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@4.0.1-next.1
  - @backstage/frontend-plugin-api@1.1.0-next.0
  - @backstage/core-plugin-api@1.13.1-next.0
  - @backstage/frontend-adapter-react-router-v6@0.2.1-next.0
  - @backstage/plugin-app-react@0.3.1-next.0

## 0.6.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@4.0.1-next.0

## 0.6.0

### Minor Changes

- df2bcee: **BREAKING**: `convertLegacyAppOptions` now rejects `components.Router`: remove plain `BrowserRouter` wrappers, move global providers to `AppRootWrapperBlueprint`, and use page router adapters for page-specific routing, with converted legacy pages receiving a scoped React Router v6 adapter automatically. See the [1.57 migration notes](https://backstage.io/docs/frontend-system/architecture/migrations#157) for detailed migration steps.

### Patch Changes

- e55a4a8: Updated compatibility with the `FrontendPlugin` interface after removal of its deprecated `id` property, retaining support for older plugin instances.
- e3d50c4: Added support for the new icons API when rendering plugins in old-system apps, while continuing to provide the original icons API for older plugins. Legacy app context icon lookups continue to return components.
- Updated dependencies
  - @backstage/frontend-plugin-api@1.0.0
  - @backstage/core-plugin-api@1.13.0
  - @backstage/plugin-app-react@0.3.0
  - @backstage/errors@1.4.0
  - @backstage/plugin-catalog-react@4.0.0
  - @backstage/frontend-adapter-react-router-v6@0.2.0
  - @backstage/version-bridge@1.1.0
  - @backstage/filter-predicates@0.2.1

## 0.6.0-next.2

### Minor Changes

- df2bcee: **BREAKING**: `convertLegacyAppOptions` now rejects `components.Router`: remove plain `BrowserRouter` wrappers, move global providers to `AppRootWrapperBlueprint`, and use page router adapters for page-specific routing, with converted legacy pages receiving a scoped React Router v6 adapter automatically. See the [1.57 migration notes](https://backstage.io/docs/frontend-system/architecture/migrations#157) for detailed migration steps.

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.4.0-next.0
  - @backstage/frontend-adapter-react-router-v6@0.2.0-next.0
  - @backstage/frontend-plugin-api@0.19.0-next.2
  - @backstage/plugin-app-react@0.3.0-next.2
  - @backstage/core-plugin-api@1.12.12-next.2
  - @backstage/filter-predicates@0.2.1-next.0
  - @backstage/plugin-catalog-react@4.0.0-next.2

## 0.5.17-next.1

### Patch Changes

- e55a4a8: Updated compatibility with the `FrontendPlugin` interface after removal of its deprecated `id` property, retaining support for older plugin instances.
- e3d50c4: Added support for the new icons API when rendering plugins in old-system apps, while continuing to provide the original icons API for older plugins. Legacy app context icon lookups continue to return components.
- Updated dependencies
  - @backstage/core-plugin-api@1.12.12-next.1
  - @backstage/frontend-plugin-api@0.19.0-next.1
  - @backstage/plugin-app-react@0.3.0-next.1
  - @backstage/plugin-catalog-react@4.0.0-next.1

## 0.5.17-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.3-next.0
  - @backstage/core-plugin-api@1.12.12-next.0
  - @backstage/plugin-app-react@0.2.9-next.0
  - @backstage/plugin-catalog-react@4.0.0-next.0

## 0.5.16

### Patch Changes

- 8747376: Declared the dependencies of internally bundled code so that the package works with strict `node_modules` layouts.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.2
  - @backstage/plugin-catalog-react@3.3.0
  - @backstage/errors@1.3.2
  - @backstage/filter-predicates@0.2.0
  - @backstage/core-plugin-api@1.12.11
  - @backstage/plugin-app-react@0.2.8

## 0.5.16-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.2-next.1
  - @backstage/plugin-catalog-react@3.3.0-next.2

## 0.5.16-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.2-next.0
  - @backstage/core-plugin-api@1.12.11-next.0
  - @backstage/filter-predicates@0.1.6-next.0
  - @backstage/frontend-plugin-api@0.18.2-next.0
  - @backstage/plugin-catalog-react@3.2.4-next.0
  - @backstage/plugin-app-react@0.2.8-next.0

## 0.5.15

### Patch Changes

- Updated dependencies
  - @backstage/filter-predicates@0.1.5
  - @backstage/plugin-catalog-react@3.2.3
  - @backstage/frontend-plugin-api@0.18.1
  - @backstage/plugin-app-react@0.2.7
  - @backstage/core-plugin-api@1.12.10

## 0.5.15-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.1-next.0
  - @backstage/filter-predicates@0.1.5-next.0
  - @backstage/plugin-catalog-react@3.2.3-next.1
  - @backstage/core-plugin-api@1.12.10-next.0
  - @backstage/plugin-app-react@0.2.7-next.0

## 0.5.15-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@3.2.2-next.0

## 0.5.14

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.9
  - @backstage/plugin-catalog-react@3.2.1
  - @backstage/frontend-plugin-api@0.18.0
  - @backstage/plugin-app-react@0.2.6

## 0.5.14-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@3.2.1-next.2
  - @backstage/frontend-plugin-api@0.18.0-next.0
  - @backstage/plugin-app-react@0.2.6-next.0
  - @backstage/core-plugin-api@1.12.9-next.0

## 0.5.14-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@3.2.1-next.0

## 0.5.13

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.3
  - @backstage/plugin-catalog-react@3.2.0
  - @backstage/filter-predicates@0.1.4
  - @backstage/core-plugin-api@1.12.8
  - @backstage/plugin-app-react@0.2.5

## 0.5.13-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@3.2.0-next.0
  - @backstage/filter-predicates@0.1.4-next.0
  - @backstage/frontend-plugin-api@0.17.3-next.0
  - @backstage/core-plugin-api@1.12.8-next.0
  - @backstage/plugin-app-react@0.2.5-next.0

## 0.5.12

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@3.1.0
  - @backstage/frontend-plugin-api@0.17.2
  - @backstage/core-plugin-api@1.12.7
  - @backstage/plugin-app-react@0.2.4

## 0.5.12-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.2-next.0
  - @backstage/core-plugin-api@1.12.7-next.0
  - @backstage/plugin-app-react@0.2.4-next.0
  - @backstage/plugin-catalog-react@3.0.1-next.1

## 0.5.12-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@3.0.1-next.0

## 0.5.11

### Patch Changes

- 744fa1f: Removed duplicated entries that appeared in both `dependencies` and `devDependencies`.
- Updated dependencies
  - @backstage/errors@1.3.1
  - @backstage/frontend-plugin-api@0.17.0
  - @backstage/core-plugin-api@1.12.6
  - @backstage/filter-predicates@0.1.3
  - @backstage/plugin-catalog-react@3.0.0
  - @backstage/plugin-app-react@0.2.3

## 0.5.11-next.0

### Patch Changes

- 744fa1f: Removed duplicated entries that appeared in both `dependencies` and `devDependencies`.
- Updated dependencies
  - @backstage/errors@1.3.1-next.0
  - @backstage/plugin-catalog-react@2.1.5-next.0
  - @backstage/frontend-plugin-api@0.17.0-next.0
  - @backstage/core-plugin-api@1.12.6-next.0
  - @backstage/filter-predicates@0.1.3-next.0
  - @backstage/plugin-app-react@0.2.3-next.0
  - @backstage/types@1.2.2
  - @backstage/version-bridge@1.0.12

## 0.5.10

### Patch Changes

- 77ab7d5: Hide the default page header for pages created through the compatibility wrappers, since legacy plugins already render their own headers.
- 49397c1: Removed unnecessary type argument from internal `createRouteRef` call.
- Updated dependencies
  - @backstage/errors@1.3.0
  - @backstage/plugin-catalog-react@2.1.2
  - @backstage/frontend-plugin-api@0.16.0
  - @backstage/filter-predicates@0.1.2
  - @backstage/core-plugin-api@1.12.5
  - @backstage/plugin-app-react@0.2.2

## 0.5.10-next.2

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.0-next.0
  - @backstage/plugin-catalog-react@2.1.2-next.2
  - @backstage/core-plugin-api@1.12.5-next.2
  - @backstage/filter-predicates@0.1.2-next.0
  - @backstage/frontend-plugin-api@0.16.0-next.2

## 0.5.10-next.1

### Patch Changes

- 77ab7d5: Hide the default page header for pages created through the compatibility wrappers, since legacy plugins already render their own headers.
- 49397c1: Removed unnecessary type argument from internal `createRouteRef` call.
- Updated dependencies
  - @backstage/plugin-catalog-react@2.1.2-next.1
  - @backstage/frontend-plugin-api@0.16.0-next.1
  - @backstage/core-plugin-api@1.12.5-next.1
  - @backstage/plugin-app-react@0.2.2-next.1

## 0.5.10-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@2.1.1-next.0
  - @backstage/frontend-plugin-api@0.15.2-next.0
  - @backstage/core-plugin-api@1.12.5-next.0
  - @backstage/plugin-app-react@0.2.2-next.0
  - @backstage/errors@1.2.7
  - @backstage/filter-predicates@0.1.1
  - @backstage/types@1.2.2
  - @backstage/version-bridge@1.0.12

## 0.5.9

### Patch Changes

- b15a685: Added `withApis`, which is a Higher-Order Component for providing APIs as props to a component via `useApiHolder`.
- 8e09233: Added a missing dependency on `@backstage/filter-predicates` to `@backstage/core-compat-api`. This fixes package metadata for consumers that use compatibility helpers relying on filter predicate support.
- a49a40d: Updated dependency `zod` to `^3.25.76 || ^4.0.0` & migrated to `/v3` or `/v4` imports.
- Updated dependencies
  - @backstage/plugin-catalog-react@2.1.0
  - @backstage/core-plugin-api@1.12.4
  - @backstage/frontend-plugin-api@0.15.0
  - @backstage/plugin-app-react@0.2.1
  - @backstage/filter-predicates@0.1.1

## 0.5.9-next.2

### Patch Changes

- b15a685: Added `withApis`, which is a Higher-Order Component for providing APIs as props to a component via `useApiHolder`.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.15.0-next.1
  - @backstage/core-plugin-api@1.12.4-next.1
  - @backstage/plugin-catalog-react@2.1.0-next.2
  - @backstage/plugin-app-react@0.2.1-next.1

## 0.5.9-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@2.1.0-next.1
  - @backstage/core-plugin-api@1.12.4-next.0
  - @backstage/frontend-plugin-api@0.14.2-next.0
  - @backstage/types@1.2.2
  - @backstage/version-bridge@1.0.12
  - @backstage/plugin-app-react@0.2.1-next.0

## 0.5.9-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.14.2-next.0
  - @backstage/plugin-catalog-react@2.0.1-next.0
  - @backstage/core-plugin-api@1.12.4-next.0
  - @backstage/types@1.2.2
  - @backstage/version-bridge@1.0.12
  - @backstage/plugin-app-react@0.2.1-next.0

## 0.5.8

### Patch Changes

- c38b74d: Internal updates for blueprint moves to `@backstage/plugin-app-react`.
- ef6916e: Added `IconElement` type as a replacement for the deprecated `IconComponent`. The `IconsApi` now has a new `icon()` method that returns `IconElement`, while the existing `getIcon()` method is deprecated. The `IconBundleBlueprint` now accepts both `IconComponent` and `IconElement` values.
- 53b6549: Plugins in the new frontend system now have a `pluginId` field rather than `id` to better align with naming conventions used throughout the frontend and backend systems. The old field is still present but marked as deprecated. All internal code has been updated to prefer `pluginId` while maintaining backward compatibility by falling back to `id` when needed.
- a7e0d50: Updated `react-router-dom` peer dependency to `^6.30.2` and explicitly disabled v7 future flags to suppress deprecation warnings.
- 69d880e: Bump to latest zod to ensure it has the latest features
- Updated dependencies
  - @backstage/plugin-catalog-react@2.0.0
  - @backstage/frontend-plugin-api@0.14.0
  - @backstage/plugin-app-react@0.2.0
  - @backstage/core-plugin-api@1.12.3
  - @backstage/version-bridge@1.0.12

## 0.5.8-next.2

### Patch Changes

- a7e0d50: Prepare for React Router v7 migration by updating to v6.30.2 across all NFS packages and enabling v7 future flags. Convert routes from splat paths to parent/child structure with Outlet components.
- Updated dependencies
  - @backstage/plugin-catalog-react@2.0.0-next.2
  - @backstage/frontend-plugin-api@0.14.0-next.2
  - @backstage/core-plugin-api@1.12.3-next.1
  - @backstage/version-bridge@1.0.12-next.0
  - @backstage/plugin-app-react@0.1.1-next.0

## 0.5.8-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.22.0-next.1
  - @backstage/frontend-plugin-api@0.14.0-next.1

## 0.5.7-next.0

### Patch Changes

- c38b74d: Internal updates for blueprint moves to `@backstage/plugin-app-react`.
- 53b6549: Plugins in the new frontend system now have a `pluginId` field rather than `id` to better align with naming conventions used throughout the frontend and backend systems. The old field is still present but marked as deprecated. All internal code has been updated to prefer `pluginId` while maintaining backward compatibility by falling back to `id` when needed.
- 69d880e: Bump to latest zod to ensure it has the latest features
- Updated dependencies
  - @backstage/plugin-catalog-react@1.21.6-next.0
  - @backstage/frontend-plugin-api@0.14.0-next.0
  - @backstage/core-plugin-api@1.12.2-next.0
  - @backstage/plugin-app-react@0.1.1-next.0
  - @backstage/types@1.2.2
  - @backstage/version-bridge@1.0.11

## 0.5.6

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.3
  - @backstage/plugin-catalog-react@1.21.5

## 0.5.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.21.5-next.0
  - @backstage/frontend-plugin-api@0.13.2

## 0.5.5

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.2
  - @backstage/plugin-catalog-react@1.21.4
  - @backstage/core-plugin-api@1.12.1

## 0.5.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.2-next.0
  - @backstage/core-plugin-api@1.12.1-next.0
  - @backstage/plugin-catalog-react@1.21.4-next.0
  - @backstage/types@1.2.2
  - @backstage/version-bridge@1.0.11

## 0.5.4

### Patch Changes

- 4d03f08: Internal refactor of route reference implementations with minor updates to the `toString` implementations.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.0
  - @backstage/plugin-catalog-react@1.21.3
  - @backstage/core-plugin-api@1.12.0

## 0.5.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.21.3-next.0
  - @backstage/core-plugin-api@1.11.2-next.0
  - @backstage/frontend-plugin-api@0.12.2-next.0
  - @backstage/version-bridge@1.0.11

## 0.5.3

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.21.2
  - @backstage/frontend-plugin-api@0.12.1
  - @backstage/core-plugin-api@1.11.1

## 0.5.3-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.11.1-next.0
  - @backstage/plugin-catalog-react@1.21.2-next.1
  - @backstage/frontend-plugin-api@0.12.1-next.1

## 0.5.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.21.2-next.0
  - @backstage/frontend-plugin-api@0.12.1-next.0
  - @backstage/core-plugin-api@1.11.0
  - @backstage/version-bridge@1.0.11

## 0.5.2

### Patch Changes

- dc01d6f: Fix for `compatWrapper` creating many wrapping `Providers` when they should not
- Updated dependencies
  - @backstage/plugin-catalog-react@1.21.0
  - @backstage/frontend-plugin-api@0.12.0
  - @backstage/core-plugin-api@1.11.0

## 0.5.2-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.21.0-next.2

## 0.5.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.20.2-next.1
  - @backstage/frontend-plugin-api@0.11.1-next.0

## 0.5.2-next.0

### Patch Changes

- dc01d6f: Fix for `compatWrapper` creating many wrapping `Providers` when they should not
- Updated dependencies
  - @backstage/plugin-catalog-react@1.20.2-next.0
  - @backstage/core-plugin-api@1.10.9
  - @backstage/frontend-plugin-api@0.11.0
  - @backstage/version-bridge@1.0.11

## 0.5.0

### Minor Changes

- 62c3628: Rename `createLegacyApp` to `createLegacyAppRoot` as it better refers to the purpose of the function.
- e4ddf22: **BREAKING**: The `defaultPath` override of `convertLegacyPageExtension` has been renamed to `path`, in order to align with the same update that was made to the `PageBlueprint`.

### Patch Changes

- e4ddf22: Internal update to align with new blueprint parameter naming in the new frontend system.
- f2f133c: Internal update to use the new variant of `ApiBlueprint`.
- fda1bbc: The `compatWrapper` has been switched to use the new `SwappableComponentsApi` instead of the old `ComponentsApi` in its bridging to the old frontend system.
- 5d31d66: Updated the usage of the `RouterBlueprint` and `AppRootWrapperBlueprint` to use the lowercase `component` parameter
- Updated dependencies
  - @backstage/frontend-plugin-api@0.11.0
  - @backstage/plugin-catalog-react@1.20.0

## 0.5.0-next.3

### Patch Changes

- fda1bbc: The `compatWrapper` has been switched to use the new `SwappableComponentsApi` instead of the old `ComponentsApi` in its bridging to the old frontend system.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.11.0-next.2

## 0.5.0-next.2

### Minor Changes

- e4ddf22: **BREAKING**: The `defaultPath` override of `convertLegacyPageExtension` has been renamed to `path`, in order to align with the same update that was made to the `PageBlueprint`.

### Patch Changes

- e4ddf22: Internal update to align with new blueprint parameter naming in the new frontend system.
- 5d31d66: Updated the usage of the `RouterBlueprint` and `AppRootWrapperBlueprint` to use the lowercase `component` parameter
- Updated dependencies
  - @backstage/frontend-plugin-api@0.11.0-next.1
  - @backstage/plugin-catalog-react@1.20.0-next.2
  - @backstage/core-plugin-api@1.10.9
  - @backstage/version-bridge@1.0.11

## 0.4.5-next.1

### Patch Changes

- f2f133c: Internal update to use the new variant of `ApiBlueprint`.
- Updated dependencies
  - @backstage/plugin-catalog-react@1.20.0-next.1
  - @backstage/frontend-plugin-api@0.11.0-next.0
  - @backstage/core-plugin-api@1.10.9
  - @backstage/version-bridge@1.0.11

## 0.4.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.19.2-next.0
  - @backstage/frontend-plugin-api@0.10.4

## 0.4.4

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.19.1
  - @backstage/core-plugin-api@1.10.9
  - @backstage/frontend-plugin-api@0.10.4

## 0.4.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.19.1-next.1
  - @backstage/core-plugin-api@1.10.9-next.0
  - @backstage/frontend-plugin-api@0.10.4-next.1

## 0.4.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.19.1-next.0
  - @backstage/core-plugin-api@1.10.8
  - @backstage/frontend-plugin-api@0.10.4-next.0
  - @backstage/version-bridge@1.0.11

## 0.4.3

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.8
  - @backstage/frontend-plugin-api@0.10.3
  - @backstage/plugin-catalog-react@1.19.0
  - @backstage/version-bridge@1.0.11

## 0.4.3-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.19.0-next.2
  - @backstage/frontend-plugin-api@0.10.3-next.1
  - @backstage/core-plugin-api@1.10.7
  - @backstage/version-bridge@1.0.11

## 0.4.3-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.18.1-next.1
  - @backstage/core-plugin-api@1.10.7
  - @backstage/frontend-plugin-api@0.10.3-next.0
  - @backstage/version-bridge@1.0.11

## 0.4.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.3-next.0
  - @backstage/plugin-catalog-react@1.18.1-next.0

## 0.4.2

### Patch Changes

- 173db8f: Updates to use the new `plugin` property of `AppNodeSpec`.
- fb58f20: Internal update to use the new `pluginId` option of `createFrontendPlugin`.
- 6eedf46: Updated dependency `@backstage-community/plugin-puppetdb` to `^0.6.0`.
- 72d019d: Removed various typos
- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.2
  - @backstage/plugin-catalog-react@1.18.0
  - @backstage/core-plugin-api@1.10.7
  - @backstage/version-bridge@1.0.11

## 0.4.2-next.3

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.7-next.0
  - @backstage/plugin-catalog-react@1.18.0-next.3
  - @backstage/frontend-plugin-api@0.10.2-next.1
  - @backstage/version-bridge@1.0.11

## 0.4.2-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.7-next.0
  - @backstage/frontend-plugin-api@0.10.2-next.1
  - @backstage/plugin-catalog-react@1.18.0-next.2
  - @backstage/version-bridge@1.0.11

## 0.4.2-next.1

### Patch Changes

- fb58f20: Internal update to use the new `pluginId` option of `createFrontendPlugin`.
- 72d019d: Removed various typos
- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.2-next.0
  - @backstage/plugin-catalog-react@1.18.0-next.1
  - @backstage/core-plugin-api@1.10.6
  - @backstage/version-bridge@1.0.11

## 0.4.2-next.0

### Patch Changes

- 6eedf46: Updated dependency `@backstage-community/plugin-puppetdb` to `^0.6.0`.
- Updated dependencies
  - @backstage/plugin-catalog-react@1.18.0-next.0
  - @backstage/core-plugin-api@1.10.6
  - @backstage/frontend-plugin-api@0.10.1
  - @backstage/version-bridge@1.0.11

## 0.4.1

### Patch Changes

- a47fd39: Removes instances of default React imports, a necessary update for the upcoming React 19 migration.

  <https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html>

- Updated dependencies
  - @backstage/plugin-catalog-react@1.17.0
  - @backstage/frontend-plugin-api@0.10.1
  - @backstage/core-plugin-api@1.10.6
  - @backstage/version-bridge@1.0.11

## 0.4.1-next.2

### Patch Changes

- a47fd39: Removes instances of default React imports, a necessary update for the upcoming React 19 migration.

  <https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html>

- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.1-next.1
  - @backstage/core-plugin-api@1.10.6-next.0
  - @backstage/plugin-catalog-react@1.17.0-next.2
  - @backstage/version-bridge@1.0.11

## 0.4.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.1-next.0
  - @backstage/plugin-catalog-react@1.16.1-next.1
  - @backstage/core-plugin-api@1.10.5
  - @backstage/version-bridge@1.0.11

## 0.4.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.16.1-next.0
  - @backstage/core-plugin-api@1.10.5
  - @backstage/frontend-plugin-api@0.10.0
  - @backstage/version-bridge@1.0.11

## 0.4.0

### Minor Changes

- 8250ffe: **BREAKING**: Dropped support for the removed opaque `@backstage/ExtensionOverrides` and `@backstage/BackstagePlugin` types.

### Patch Changes

- cbe6177: Improved route path normalization when converting existing route elements in `converLegacyApp`, for example handling trailing `/*` in paths.
- d34e0e5: Added a new `convertLegacyAppOptions` helper that converts many of the options passed to `createApp` in the old frontend system to a module with app overrides for the new system. The supported options are `apis`, `icons`, `plugins`, `components`, and `themes`.

  For example, given the following options for the old `createApp`:

  ```ts
  import { createApp } from '@backstage/app-deafults';

  const app = createApp({
    apis,
    plugins,
    icons: {
      custom: MyIcon,
    },
    components: {
      SignInPage: MySignInPage,
    },
    themes: [myTheme],
  });
  ```

  They can be converted to the new system like this:

  ```ts
  import { createApp } from '@backstage/frontend-deafults';
  import { convertLegacyAppOptions } from '@backstage/core-compat-api';

  const app = createApp({
    features: [
      convertLegacyAppOptions({
        apis,
        plugins,
        icons: {
          custom: MyIcon,
        },
        components: {
          SignInPage: MySignInPage,
        },
        themes: [myTheme],
      }),
    ],
  });
  ```

- e7fab55: Added the `entityPage` option to `convertLegacyApp`, which you can read more about in the [app migration docs](https://backstage.io/docs/frontend-system/building-apps/migrating#entity-pages).
- 18faf65: The `convertLegacyApp` has received the following changes:

  - `null` routes will now be ignored.
  - Converted routes no longer need to belong to a plugin, falling back to a `converted-orphan-routes` plugin instead.
  - The generate layout override extension is now properly attached to the `app/root` extension.
  - Converted root elements are now automatically wrapped with `compatWrapper`.

- Updated dependencies
  - @backstage/core-plugin-api@1.10.5
  - @backstage/frontend-plugin-api@0.10.0
  - @backstage/plugin-catalog-react@1.16.0
  - @backstage/version-bridge@1.0.11

## 0.4.0-next.2

### Minor Changes

- 8250ffe: **BREAKING**: Dropped support for the removed opaque `@backstage/ExtensionOverrides` and `@backstage/BackstagePlugin` types.

### Patch Changes

- e7fab55: Added the `entityPage` option to `convertLegacyApp`, which you can read more about in the [app migration docs](https://backstage.io/docs/frontend-system/building-apps/migrating#entity-pages).
- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.0-next.2
  - @backstage/plugin-catalog-react@1.16.0-next.2
  - @backstage/core-plugin-api@1.10.4
  - @backstage/version-bridge@1.0.11

## 0.3.7-next.1

### Patch Changes

- d34e0e5: Added a new `convertLegacyAppOptions` helper that converts many of the options passed to `createApp` in the old frontend system to a module with app overrides for the new system. The supported options are `apis`, `icons`, `plugins`, `components`, and `themes`.

  For example, given the following options for the old `createApp`:

  ```ts
  import { createApp } from '@backstage/app-deafults';

  const app = createApp({
    apis,
    plugins,
    icons: {
      custom: MyIcon,
    },
    components: {
      SignInPage: MySignInPage,
    },
    themes: [myTheme],
  });
  ```

  They can be converted to the new system like this:

  ```ts
  import { createApp } from '@backstage/frontend-deafults';
  import { convertLegacyAppOptions } from '@backstage/core-compat-api';

  const app = createApp({
    features: [
      convertLegacyAppOptions({
        apis,
        plugins,
        icons: {
          custom: MyIcon,
        },
        components: {
          SignInPage: MySignInPage,
        },
        themes: [myTheme],
      }),
    ],
  });
  ```

- 18faf65: The `convertLegacyApp` has received the following changes:

  - `null` routes will now be ignored.
  - Converted routes no longer need to belong to a plugin, falling back to a `converted-orphan-routes` plugin instead.
  - The generate layout override extension is now properly attached to the `app/root` extension.
  - Converted root elements are now automatically wrapped with `compatWrapper`.

- Updated dependencies
  - @backstage/core-plugin-api@1.10.4
  - @backstage/frontend-plugin-api@0.9.6-next.1
  - @backstage/version-bridge@1.0.11

## 0.3.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.6-next.0

## 0.3.6

### Patch Changes

- 58ec9e7: Removed older versions of React packages as a preparatory step for upgrading to React 19. This commit does not introduce any functional changes, but removes dependencies on previous React versions, allowing for a cleaner upgrade path in subsequent commits.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.5
  - @backstage/core-plugin-api@1.10.4
  - @backstage/version-bridge@1.0.11

## 0.3.6-next.3

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.5-next.3
  - @backstage/core-plugin-api@1.10.4-next.0
  - @backstage/version-bridge@1.0.11-next.0

## 0.3.6-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.4-next.0
  - @backstage/frontend-plugin-api@0.9.5-next.2
  - @backstage/version-bridge@1.0.11-next.0

## 0.3.6-next.1

### Patch Changes

- 58ec9e7: Removed older versions of React packages as a preparatory step for upgrading to React 19. This commit does not introduce any functional changes, but removes dependencies on previous React versions, allowing for a cleaner upgrade path in subsequent commits.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.5-next.1
  - @backstage/core-plugin-api@1.10.4-next.0
  - @backstage/version-bridge@1.0.11-next.0

## 0.3.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.5-next.0
  - @backstage/core-plugin-api@1.10.3
  - @backstage/version-bridge@1.0.10

## 0.3.5

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.4
  - @backstage/core-plugin-api@1.10.3
  - @backstage/version-bridge@1.0.10

## 0.3.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.4-next.0
  - @backstage/core-plugin-api@1.10.3-next.0
  - @backstage/version-bridge@1.0.10

## 0.3.4

### Patch Changes

- 1f30730: Updated dependency `@oriflame/backstage-plugin-score-card` to `^0.9.0`.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.3
  - @backstage/core-plugin-api@1.10.2
  - @backstage/version-bridge@1.0.10

## 0.3.4-next.2

### Patch Changes

- 1f30730: Updated dependency `@oriflame/backstage-plugin-score-card` to `^0.9.0`.
- Updated dependencies
  - @backstage/core-plugin-api@1.10.2-next.0
  - @backstage/frontend-plugin-api@0.9.3-next.2
  - @backstage/version-bridge@1.0.10

## 0.3.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.1
  - @backstage/frontend-plugin-api@0.9.3-next.1
  - @backstage/version-bridge@1.0.10

## 0.3.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.3-next.0
  - @backstage/core-plugin-api@1.10.1
  - @backstage/version-bridge@1.0.10

## 0.3.2

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.1
  - @backstage/frontend-plugin-api@0.9.1
  - @backstage/version-bridge@1.0.10

## 0.3.2-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.0
  - @backstage/frontend-plugin-api@0.9.1-next.2
  - @backstage/version-bridge@1.0.10

## 0.3.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.0
  - @backstage/frontend-plugin-api@0.9.1-next.1
  - @backstage/version-bridge@1.0.10

## 0.3.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.0
  - @backstage/frontend-plugin-api@0.9.1-next.0
  - @backstage/version-bridge@1.0.10

## 0.3.1

### Patch Changes

- e969dc7: Move `@types/react` to a peer dependency.
- 4a5ba19: Internal update to remove deprecated `BackstagePlugin` type and move to `FrontendPlugin`
- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.0
  - @backstage/core-plugin-api@1.10.0
  - @backstage/version-bridge@1.0.10

## 0.3.1-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.0-next.1
  - @backstage/frontend-plugin-api@0.9.0-next.2
  - @backstage/version-bridge@1.0.10-next.0

## 0.3.1-next.1

### Patch Changes

- e969dc7: Move `@types/react` to a peer dependency.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.0-next.1
  - @backstage/core-plugin-api@1.10.0-next.1
  - @backstage/version-bridge@1.0.10-next.0

## 0.3.1-next.0

### Patch Changes

- 4a5ba19: Internal update to remove deprecated `BackstagePlugin` type and move to `FrontendPlugin`
- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.0-next.0
  - @backstage/core-plugin-api@1.10.0-next.0
  - @backstage/version-bridge@1.0.9

## 0.3.0

### Minor Changes

- 6db849e: **BREAKING**: The `namespace` parameter for API's is now defaulted to the `pluginId` which was discovered. This means that if you're overriding API's by using ID's directly, they might have changed to include the plugin ID too.

### Patch Changes

- fec8b57: Updated exports to use the new type parameters for extensions and extension blueprints.
- c816e2d: Added support for new `FrontendPlugin` and `FrontendModule` types.
- 836127c: Updated dependency `@testing-library/react` to `^16.0.0`.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.8.0
  - @backstage/core-plugin-api@1.9.4
  - @backstage/version-bridge@1.0.9

## 0.3.0-next.2

### Patch Changes

- 836127c: Updated dependency `@testing-library/react` to `^16.0.0`.
- Updated dependencies
  - @backstage/core-plugin-api@1.9.4-next.0
  - @backstage/frontend-plugin-api@0.8.0-next.2
  - @backstage/version-bridge@1.0.9-next.0

## 0.3.0-next.1

### Minor Changes

- 6db849e: **BREAKING**: The `namespace` parameter for API's is now defaulted to the `pluginId` which was discovered. This means that if you're overriding API's by using ID's directly, they might have changed to include the plugin ID too.

### Patch Changes

- c816e2d: Added support for new `FrontendPlugin` and `FrontendModule` types.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.8.0-next.1
  - @backstage/core-plugin-api@1.9.3
  - @backstage/version-bridge@1.0.8

## 0.2.9-next.0

### Patch Changes

- fec8b57: Updated exports to use the new type parameters for extensions and extension blueprints.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.8.0-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/version-bridge@1.0.8

## 0.2.8

### Patch Changes

- 72754db: Updated usage of `useRouteRef`, which can now always return `undefined`.
- fe1fbb2: Migrating usages of the deprecated `createExtension` `v1` format to the newer `v2` format, and old `create*Extension` extension creators to blueprints.
- 16cf96c: Both `compatWrapper` and `convertLegacyRouteRef` now support converting from the new system to the old.
- 519b8e0: Added new utilities for converting legacy plugins and extensions to the new system. The `convertLegacyPlugin` option will convert an existing plugin to the new system, although you need to supply extensions for the plugin yourself. To help out with this, there is also a new `convertLegacyPageExtension` which converts an existing page extension to the new system.
- 6349099: Added config input type to the extensions
- Updated dependencies
  - @backstage/frontend-plugin-api@0.7.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/version-bridge@1.0.8

## 0.2.8-next.3

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.7.0-next.3
  - @backstage/core-plugin-api@1.9.3
  - @backstage/version-bridge@1.0.8

## 0.2.8-next.2

### Patch Changes

- 72754db: Updated usage of `useRouteRef`, which can now always return `undefined`.
- 16cf96c: Both `compatWrapper` and `convertLegacyRouteRef` now support converting from the new system to the old.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.7.0-next.2
  - @backstage/core-plugin-api@1.9.3
  - @backstage/version-bridge@1.0.8

## 0.2.8-next.1

### Patch Changes

- 6349099: Added config input type to the extensions
- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.8-next.1
  - @backstage/core-plugin-api@1.9.3
  - @backstage/version-bridge@1.0.8

## 0.2.8-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.8-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/version-bridge@1.0.8

## 0.2.7

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.7
  - @backstage/core-plugin-api@1.9.3
  - @backstage/version-bridge@1.0.8

## 0.2.7-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.7-next.1

## 0.2.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.7-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/version-bridge@1.0.8

## 0.2.6

### Patch Changes

- 35fbe09: Add support for forwarding default target from legacy external route refs.
- Updated dependencies
  - @backstage/core-plugin-api@1.9.3
  - @backstage/frontend-plugin-api@0.6.6
  - @backstage/version-bridge@1.0.8

## 0.2.6-next.2

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.6-next.2
  - @backstage/core-plugin-api@1.9.3-next.0
  - @backstage/version-bridge@1.0.8

## 0.2.6-next.1

### Patch Changes

- 35fbe09: Add support for forwarding default target from legacy external route refs.
- Updated dependencies
  - @backstage/core-plugin-api@1.9.3-next.0
  - @backstage/frontend-plugin-api@0.6.6-next.1
  - @backstage/version-bridge@1.0.8

## 0.2.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.9.2
  - @backstage/frontend-plugin-api@0.6.6-next.0
  - @backstage/version-bridge@1.0.8

## 0.2.5

### Patch Changes

- 5d99272: Update local development dependencies.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.5

## 0.2.5-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.5-next.1

## 0.2.5-next.0

### Patch Changes

- 5d99272: Update local development dependencies.
- Updated dependencies
  - @backstage/core-plugin-api@1.9.2
  - @backstage/frontend-plugin-api@0.6.5-next.0
  - @backstage/version-bridge@1.0.8

## 0.2.4

### Patch Changes

- d05d4bd: Moved `@backstage/core-app-api` to dev dependencies.
- abfbcfc: Updated dependency `@testing-library/react` to `^15.0.0`.
- Updated dependencies
  - @backstage/core-plugin-api@1.9.2
  - @backstage/frontend-plugin-api@0.6.4
  - @backstage/version-bridge@1.0.8

## 0.2.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-app-api@1.12.4-next.0
  - @backstage/frontend-plugin-api@0.6.4-next.1
  - @backstage/core-plugin-api@1.9.1
  - @backstage/version-bridge@1.0.7

## 0.2.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-app-api@1.12.3
  - @backstage/core-plugin-api@1.9.1
  - @backstage/frontend-plugin-api@0.6.4-next.0
  - @backstage/version-bridge@1.0.7

## 0.2.3

### Patch Changes

- Updated dependencies
  - @backstage/core-app-api@1.12.3
  - @backstage/frontend-plugin-api@0.6.3
  - @backstage/core-plugin-api@1.9.1
  - @backstage/version-bridge@1.0.7

## 0.2.2

### Patch Changes

- Updated dependencies
  - @backstage/core-app-api@1.12.2
  - @backstage/frontend-plugin-api@0.6.2
  - @backstage/core-plugin-api@1.9.1
  - @backstage/version-bridge@1.0.7

## 0.2.1

### Patch Changes

- Updated dependencies
  - @backstage/core-app-api@1.12.1
  - @backstage/core-plugin-api@1.9.1
  - @backstage/frontend-plugin-api@0.6.1
  - @backstage/version-bridge@1.0.7

## 0.2.1-next.2

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.1-next.2
  - @backstage/core-app-api@1.12.1-next.1
  - @backstage/core-plugin-api@1.9.1-next.1
  - @backstage/version-bridge@1.0.7

## 0.2.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-app-api@1.12.1-next.1
  - @backstage/core-plugin-api@1.9.1-next.1
  - @backstage/frontend-plugin-api@0.6.1-next.1
  - @backstage/version-bridge@1.0.7

## 0.2.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.9.1-next.0
  - @backstage/frontend-plugin-api@0.6.1-next.0
  - @backstage/core-app-api@1.12.1-next.0
  - @backstage/version-bridge@1.0.7

## 0.2.0

### Minor Changes

- e586f79: Add support to the new analytics api.

### Patch Changes

- 1fa5041: The backwards compatibility provider will now use the new `ComponentsApi` and `IconsApi` when implementing the old `AppContext`.
- edfd3a5: Updated dependency `@oriflame/backstage-plugin-score-card` to `^0.8.0`.
- bc621aa: Updates to use the new `RouteResolutionsApi`.
- 7155c30: Added `convertLegacyRouteRefs` for bulk conversion of plugin routes.
- 46b63de: Allow external route refs in the new system to have a `defaultTarget` pointing to a route that it'll resolve to by default if no explicit bindings were made by the adopter.
- 2f2a1d2: Plugins converted by `convertLegacyApp` now have their `routes` and `externalRoutes` included as well, allowing them to be used to bind external routes in configuration.
- 1184990: collectLegacyRoutes throws in case invalid <Route /> element is found
- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.0
  - @backstage/core-app-api@1.12.0
  - @backstage/core-plugin-api@1.9.0
  - @backstage/version-bridge@1.0.7

## 0.2.0-next.3

### Patch Changes

- Updated dependencies
  - @backstage/core-app-api@1.12.0-next.1
  - @backstage/core-plugin-api@1.9.0-next.1
  - @backstage/frontend-plugin-api@0.6.0-next.3
  - @backstage/version-bridge@1.0.7

## 0.2.0-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-app-api@1.12.0-next.1
  - @backstage/core-plugin-api@1.9.0-next.1
  - @backstage/frontend-plugin-api@0.6.0-next.2
  - @backstage/version-bridge@1.0.7

## 0.2.0-next.1

### Minor Changes

- e586f79: Add support to the new analytics api.

### Patch Changes

- edfd3a5: Updated dependency `@oriflame/backstage-plugin-score-card` to `^0.8.0`.
- bc621aa: Updates to use the new `RouteResolutionsApi`.
- 46b63de: Allow external route refs in the new system to have a `defaultTarget` pointing to a route that it'll resolve to by default if no explicit bindings were made by the adopter.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.0-next.1
  - @backstage/core-plugin-api@1.8.3-next.0
  - @backstage/core-app-api@1.11.4-next.0
  - @backstage/version-bridge@1.0.7

## 0.1.2-next.0

### Patch Changes

- 1fa5041: The backwards compatibility provider will now use the new `ComponentsApi` and `IconsApi` when implementing the old `AppContext`.
- 7155c30: Added `convertLegacyRouteRefs` for bulk conversion of plugin routes.
- 2f2a1d2: Plugins converted by `convertLegacyApp` now have their `routes` and `externalRoutes` included as well, allowing them to be used to bind external routes in configuration.
- 1184990: collectLegacyRoutes throws in case invalid <Route /> element is found
- Updated dependencies
  - @backstage/frontend-plugin-api@0.5.1-next.0
  - @backstage/core-app-api@1.11.3
  - @backstage/core-plugin-api@1.8.2
  - @backstage/version-bridge@1.0.7

## 0.1.1

### Patch Changes

- 4c1f50c: Make `convertLegacyApp` wrap discovered routes with `compatWrapper`.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.5.0
  - @backstage/core-plugin-api@1.8.2
  - @backstage/core-app-api@1.11.3
  - @backstage/version-bridge@1.0.7

## 0.1.1-next.2

### Patch Changes

- 4c1f50c: Make `convertLegacyApp` wrap discovered routes with `compatWrapper`.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.4.1-next.2

## 0.1.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.8.2-next.0
  - @backstage/core-app-api@1.11.3-next.0
  - @backstage/frontend-plugin-api@0.4.1-next.1
  - @backstage/version-bridge@1.0.7

## 0.1.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.4.1-next.0
  - @backstage/core-app-api@1.11.2
  - @backstage/core-plugin-api@1.8.1
  - @backstage/version-bridge@1.0.7

## 0.1.0

### Minor Changes

- cf5cc4c: Discover plugins and routes recursively beneath the root routes in `collectLecacyRoutes`
- af7bc3e: Switched all core extensions to instead use the namespace `'app'`.
- f63dd72: The `collectLegacyRoutes` has been removed and is replaced by `convertLegacyApp` now being able to convert a `FlatRoutes` element directly.

### Patch Changes

- 03d0b6d: Added `convertLegacyRouteRef` utility to convert existing route refs to be used with the new experimental packages.
- a379243: Leverage the new `FrontendFeature` type to simplify interfaces
- 8226442: Added `compatWrapper`, which can be used to wrap any React element to provide bi-directional interoperability between the `@backstage/core-*-api` and `@backstage/frontend-*-api` APIs.
- 8f5d6c1: Updates to match the new extension input wrapping.
- c219b16: Made package public so it can be published
- b7adf24: Delete alpha DI compatibility helper for components, migrating components should be simple without a helper.
- 046e443: Updates for compatibility with the new extension IDs.
- Updated dependencies
  - @backstage/core-plugin-api@1.8.1
  - @backstage/frontend-plugin-api@0.4.0
  - @backstage/core-app-api@1.11.2
  - @backstage/version-bridge@1.0.7

## 0.1.0-next.3

### Patch Changes

- Updated dependencies
  - @backstage/core-app-api@1.11.2-next.1
  - @backstage/core-plugin-api@1.8.1-next.1
  - @backstage/frontend-plugin-api@0.4.0-next.3
  - @backstage/version-bridge@1.0.7

## 0.1.0-next.2

### Minor Changes

- cf5cc4c: Discover plugins and routes recursively beneath the root routes in `collectLecacyRoutes`

### Patch Changes

- 8226442: Added `compatWrapper`, which can be used to wrap any React element to provide bi-directional interoperability between the `@backstage/core-*-api` and `@backstage/frontend-*-api` APIs.
- 8f5d6c1: Updates to match the new extension input wrapping.
- b7adf24: Delete alpha DI compatibility helper for components, migrating components should be simple without a helper.
- 046e443: Updates for compatibility with the new extension IDs.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.4.0-next.2
  - @backstage/core-app-api@1.11.2-next.1
  - @backstage/core-plugin-api@1.8.1-next.1
  - @backstage/version-bridge@1.0.7

## 0.0.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.4.0-next.1
  - @backstage/core-plugin-api@1.8.1-next.1
  - @backstage/core-app-api@1.11.2-next.1

## 0.0.1-next.0

### Patch Changes

- c219b168aa: Made package public so it can be published

## 0.0.2-next.0

### Patch Changes

- 03d0b6dcdc: Added `convertLegacyRouteRef` utility to convert existing route refs to be used with the new experimental packages.
- Updated dependencies
  - @backstage/core-plugin-api@1.8.1-next.0
  - @backstage/frontend-plugin-api@0.3.1-next.0
  - @backstage/core-app-api@1.11.2-next.0

## 0.0.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.3.0
  - @backstage/core-plugin-api@1.8.0

## 0.0.1-next.2

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.3.0-next.2

## 0.0.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.3.0-next.1
  - @backstage/core-plugin-api@1.8.0-next.0

## 0.0.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.3.0-next.0
  - @backstage/core-plugin-api@1.8.0-next.0
