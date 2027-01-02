# @backstage/frontend-app-api

## 1.0.3-next.2

### Patch Changes

- 53108fe: Prepared the published types for the React 19 type definitions. React 19 itself is not supported yet.
- Updated dependencies
  - @backstage/frontend-plugin-api@1.2.0-next.1
  - @backstage/core-app-api@1.20.10-next.2
  - @backstage/core-plugin-api@1.13.2-next.1
  - @backstage/frontend-defaults@0.5.10-next.2

## 1.0.3-next.1

### Patch Changes

- 48d3ce5: Plugin owner references are now normalized without importing catalog model source files. Short owner names still default to groups in the manifest namespace or `default`.
- 1020006: Updated to use the shared opaque type helper in `@backstage/types`. Existing type identifiers and supported versions are unchanged.
- Updated dependencies
  - @backstage/frontend-plugin-api@1.1.1-next.0
  - @backstage/types@1.3.0-next.0
  - @backstage/core-app-api@1.20.10-next.1
  - @backstage/core-plugin-api@1.13.2-next.0
  - @backstage/frontend-defaults@0.5.10-next.1
  - @backstage/config@1.3.13-next.0
  - @backstage/errors@1.4.2-next.0
  - @backstage/filter-predicates@0.2.3-next.0

## 1.0.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-app-api@1.20.10-next.0
  - @backstage/frontend-defaults@0.5.10-next.0

## 1.0.2

### Patch Changes

- fcca1d0: Fixed sub-pages with an empty path not rendering for paths below them, such as a detail route inside an index tab. The catch-all route that every page gets is now ranked after the page's own sub-pages.
- Updated dependencies
  - @backstage/core-app-api@1.20.9
  - @backstage/frontend-plugin-api@1.1.0
  - @backstage/filter-predicates@0.2.2
  - @backstage/config@1.3.12
  - @backstage/errors@1.4.1
  - @backstage/types@1.2.3
  - @backstage/core-plugin-api@1.13.1
  - @backstage/frontend-defaults@0.5.9

## 1.0.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-app-api@1.20.9-next.1
  - @backstage/frontend-plugin-api@1.1.0-next.0
  - @backstage/core-plugin-api@1.13.1-next.0
  - @backstage/frontend-defaults@0.5.9-next.1

## 1.0.2-next.0

### Patch Changes

- Bumped version to account for a patch release.

## 1.0.1-next.0

### Patch Changes

- fcca1d0: Fixed sub-pages with an empty path not rendering for paths below them, such as a detail route inside an index tab. The catch-all route that every page gets is now ranked after the page's own sub-pages.
- Updated dependencies
  - @backstage/core-app-api@1.20.8-next.0
  - @backstage/frontend-defaults@0.5.9-next.0

## 1.0.0

### Major Changes

- b3befd0: Released version 1.0 of this frontend framework package. Its public APIs are now stable under the [package versioning policy](https://backstage.io/docs/overview/versioning-policy/#package-versioning-policy). Alpha and beta APIs retain their existing stability levels.

### Minor Changes

- 8c6c842: **BREAKING**: Removed the deprecated `createSpecializedApp` and `CreateSpecializedAppOptions` exports. Use `prepareSpecializedApp(options).finalize()` and `PrepareSpecializedAppOptions` instead. For sign-in or asynchronous session preparation, render the bootstrap app and subscribe with `onFinalized()` instead of calling `finalize()`.

  Replace `advanced.apis` with `advanced.sessionState` from a previously finalized app to reuse its APIs, identity, and predicate context. Register custom APIs through `ApiBlueprint` extensions rather than passing an arbitrary API holder. Pass a supplied config API through the top-level `config` option. To reuse an identity supplied through the API holder, configure a sign-in page that calls `onSignInSuccess(identityApi)` and use the bootstrap/`onFinalized()` flow; an `ApiBlueprint` cannot override the app's identity proxy.

### Patch Changes

- d514e4d: Updated app options to use the `ExtensionFactoryMiddleware` type from `@backstage/frontend-app-api` instead of the deprecated export from `@backstage/frontend-plugin-api`. Middleware behavior is unchanged.
- e55a4a8: Updated plugin identity handling to use `pluginId`, while preserving support for older plugin instances that only expose `id`.
- 4bbc7a9: Removed explicit support for React 17: the peer dependency range for `react`, `react-dom` and `@types/react` is now `^18.0.0`. React 17 is no longer tested or guaranteed to work, although it may continue to work in some cases. See the [migration guide](https://backstage.io/docs/frontend-system/architecture/migrations#157).
- 9d0a31b: Removed an unused `use-sync-external-store` dependency, which is no longer needed now that React 18 is the minimum supported version.
- c147b7a: Fixed disabled external route bindings falling back to their default targets during link resolution.

  Navigation analytics now use the most specific routed extension even when it has no route reference, including nested extensions with an empty path.

- 2aa14e3: The new frontend system now owns app history independently of page routing libraries, so page matching, route references, and navigation analytics use the same location and route hierarchy. Href creation and navigation require app-absolute paths starting with `/`, excluding the deployment basename, and custom factories for `coreApis.appHistory` must be available during initialization without an `if` predicate. See the [1.57 migration notes](https://backstage.io/docs/frontend-system/architecture/migrations#157) for detailed migration steps.

  Query and state synchronization through direct browser history replacements stays silent across rerenders. In browsers with the Navigation API, third-party pushes and replacements that change the pathname or hash are still reported as navigation.

- Updated dependencies
  - @backstage/frontend-plugin-api@1.0.0
  - @backstage/core-plugin-api@1.13.0
  - @backstage/frontend-defaults@0.5.8
  - @backstage/errors@1.4.0
  - @backstage/core-app-api@1.20.7
  - @backstage/version-bridge@1.1.0
  - @backstage/config@1.3.11
  - @backstage/filter-predicates@0.2.1

## 0.17.0-next.2

### Patch Changes

- 2aa14e3: The new frontend system now owns app history independently of page routing libraries, so page matching, route references, and navigation analytics use the same location and route hierarchy. Href creation and navigation require app-absolute paths starting with `/`, excluding the deployment basename, and custom `appHistoryApiRef` factories must be available during initialization without an `if` predicate. See the [1.57 migration notes](https://backstage.io/docs/frontend-system/architecture/migrations#157) for detailed migration steps.
- Updated dependencies
  - @backstage/errors@1.4.0-next.0
  - @backstage/core-app-api@1.20.7-next.2
  - @backstage/frontend-defaults@0.5.8-next.2
  - @backstage/frontend-plugin-api@0.19.0-next.2
  - @backstage/config@1.3.11-next.0
  - @backstage/core-plugin-api@1.12.12-next.2
  - @backstage/filter-predicates@0.2.1-next.0

## 0.17.0-next.1

### Minor Changes

- 8c6c842: **BREAKING**: Removed the deprecated `createSpecializedApp` and `CreateSpecializedAppOptions` exports. Use `prepareSpecializedApp(options).finalize()` and `PrepareSpecializedAppOptions` instead. For sign-in or asynchronous session preparation, render the bootstrap app and subscribe with `onFinalized()` instead of calling `finalize()`.

  Replace `advanced.apis` with `advanced.sessionState` from a previously finalized app to reuse its APIs, identity, and predicate context. Register custom APIs through `ApiBlueprint` extensions rather than passing an arbitrary API holder. Pass a supplied config API through the top-level `config` option. To reuse an identity supplied through the API holder, configure a sign-in page that calls `onSignInSuccess(identityApi)` and use the bootstrap/`onFinalized()` flow; an `ApiBlueprint` cannot override the app's identity proxy.

### Patch Changes

- d514e4d: Updated app options to use the `ExtensionFactoryMiddleware` type from `@backstage/frontend-app-api` instead of the deprecated export from `@backstage/frontend-plugin-api`. Middleware behavior is unchanged.
- e55a4a8: Updated plugin identity handling to use `pluginId`, while preserving support for older plugin instances that only expose `id`.
- c147b7a: Fixed disabled external route bindings falling back to their default targets during link resolution.

  Navigation analytics now use the most specific routed extension even when it has no route reference, including nested extensions with an empty path.

- Updated dependencies
  - @backstage/frontend-defaults@0.5.8-next.1
  - @backstage/core-plugin-api@1.12.12-next.1
  - @backstage/core-app-api@1.20.7-next.1
  - @backstage/frontend-plugin-api@0.19.0-next.1

## 0.16.10-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.3-next.0
  - @backstage/core-plugin-api@1.12.12-next.0
  - @backstage/frontend-defaults@0.5.8-next.0
  - @backstage/core-app-api@1.20.7-next.0

## 0.16.9

### Patch Changes

- 0caa896: Provided an implementation of `AppLifecycleApi` and updated the app preparation and finalization process to utilize this API.
- 5b67e11: The permission check for extension `if` predicates during app startup now retries network failures and 5xx responses, for up to about 15 seconds, instead of failing the whole app on the first error. This helps when the frontend comes up before the permission backend, and when a request is dropped during sign-in.
- d810cc9: Improved link resolution performance by reusing route matches for recently visited locations.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.2
  - @backstage/config@1.3.10
  - @backstage/errors@1.3.2
  - @backstage/filter-predicates@0.2.0
  - @backstage/core-app-api@1.20.6
  - @backstage/core-plugin-api@1.12.11
  - @backstage/frontend-defaults@0.5.7

## 0.16.9-next.1

### Patch Changes

- 0caa896: Provided an implementation of `AppLifecycleApi` and updated the app preparation and finalization process to utilize this API.
- d810cc9: Improved link resolution performance by reusing route matches for recently visited locations.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.2-next.1
  - @backstage/core-app-api@1.20.6-next.1

## 0.16.9-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config@1.3.10-next.0
  - @backstage/errors@1.3.2-next.0
  - @backstage/core-app-api@1.20.6-next.0
  - @backstage/core-plugin-api@1.12.11-next.0
  - @backstage/filter-predicates@0.1.6-next.0
  - @backstage/frontend-defaults@0.5.7-next.0
  - @backstage/frontend-plugin-api@0.18.2-next.0

## 0.16.8

### Patch Changes

- 52022b9: Fixed `app.extensions` shorthand and `disabled` field to accept boolean-ish strings (`'true'`/`'false'`), so environment variable substitution can be used to toggle extensions, e.g. `${CATALOG_OVERVIEW_ENABLED}`.
- Updated dependencies
  - @backstage/core-app-api@1.20.5
  - @backstage/filter-predicates@0.1.5
  - @backstage/config@1.3.9
  - @backstage/frontend-plugin-api@0.18.1
  - @backstage/core-plugin-api@1.12.10
  - @backstage/frontend-defaults@0.5.6

## 0.16.8-next.2

### Patch Changes

- Updated dependencies
  - @backstage/config@1.3.9-next.0
  - @backstage/core-app-api@1.20.5-next.2
  - @backstage/core-plugin-api@1.12.10-next.1
  - @backstage/filter-predicates@0.1.5-next.1
  - @backstage/frontend-defaults@0.5.6-next.2
  - @backstage/frontend-plugin-api@0.18.1-next.1

## 0.16.8-next.1

### Patch Changes

- 52022b9: Fixed `app.extensions` shorthand and `disabled` field to accept boolean-ish strings (`'true'`/`'false'`), so environment variable substitution can be used to toggle extensions, e.g. `${CATALOG_OVERVIEW_ENABLED}`.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.1-next.0
  - @backstage/filter-predicates@0.1.5-next.0
  - @backstage/core-plugin-api@1.12.10-next.0
  - @backstage/frontend-defaults@0.5.6-next.1
  - @backstage/core-app-api@1.20.5-next.1

## 0.16.8-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-app-api@1.20.5-next.0
  - @backstage/frontend-defaults@0.5.6-next.0

## 0.16.7

### Patch Changes

- 6497d0f: Respect explicit API reference plugin ownership when resolving conflicting API factories.
- a8b5ba6: Updated dependencies.
- Updated dependencies
  - @backstage/core-plugin-api@1.12.9
  - @backstage/core-app-api@1.20.4
  - @backstage/frontend-plugin-api@0.18.0
  - @backstage/frontend-defaults@0.5.5

## 0.16.7-next.1

### Patch Changes

- 6497d0f: Respect explicit API reference plugin ownership when resolving conflicting API factories.
- a8b5ba6: Updated dependencies.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.0-next.0
  - @backstage/core-plugin-api@1.12.9-next.0
  - @backstage/frontend-defaults@0.5.5-next.1
  - @backstage/core-app-api@1.20.4-next.1

## 0.16.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-defaults@0.5.5-next.0
  - @backstage/core-app-api@1.20.4-next.0

## 0.16.6

### Patch Changes

- 74fbcd7: Extension `if` predicates now support specifying an `action` attribute in the permission reference. When a permission name contains a `#` separator (e.g. `catalog.entity.read#read`), the part after `#` is used as `attributes.action` when evaluating the permission. This removes the need to configure action attributes separately for basic permissions.
- 6ea6d31: Internal refactor of the specialized app sign-in runtime to initialize it once instead of reassigning it.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.3
  - @backstage/core-app-api@1.20.3
  - @backstage/filter-predicates@0.1.4
  - @backstage/core-plugin-api@1.12.8
  - @backstage/frontend-defaults@0.5.4

## 0.16.6-next.1

### Patch Changes

- 6ea6d31: Internal refactor of the specialized app sign-in runtime to initialize it once instead of reassigning it.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.3-next.1

## 0.16.5-next.0

### Patch Changes

- 74fbcd7: Extension `if` predicates now support specifying an `action` attribute in the permission reference. When a permission name contains a `#` separator (e.g. `catalog.entity.read#read`), the part after `#` is used as `attributes.action` when evaluating the permission. This removes the need to configure action attributes separately for basic permissions.
- Updated dependencies
  - @backstage/filter-predicates@0.1.4-next.0
  - @backstage/core-app-api@1.20.3-next.0
  - @backstage/frontend-defaults@0.5.4-next.0
  - @backstage/frontend-plugin-api@0.17.3-next.0
  - @backstage/core-plugin-api@1.12.8-next.0

## 0.16.4

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.2
  - @backstage/frontend-defaults@0.5.3
  - @backstage/core-app-api@1.20.2
  - @backstage/core-plugin-api@1.12.7

## 0.16.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.2-next.0
  - @backstage/core-plugin-api@1.12.7-next.0
  - @backstage/frontend-defaults@0.5.3-next.1
  - @backstage/core-app-api@1.20.2-next.0

## 0.16.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-defaults@0.5.3-next.0

## 0.16.3

### Patch Changes

- f79eaf2: Internal cleanup of routing utilities.
- b6ca666: Invalid feature flag declarations no longer crash the app during bootstrap. They are now reported through the error collector and skipped, letting the rest of the app load normally.
- Updated dependencies
  - @backstage/errors@1.3.1
  - @backstage/frontend-defaults@0.5.2
  - @backstage/frontend-plugin-api@0.17.0
  - @backstage/core-plugin-api@1.12.6
  - @backstage/filter-predicates@0.1.3
  - @backstage/config@1.3.8
  - @backstage/core-app-api@1.20.1

## 0.16.3-next.1

### Patch Changes

- b6ca666: Invalid feature flag declarations no longer crash the app during bootstrap. They are now reported through the error collector and skipped, letting the rest of the app load normally.
- Updated dependencies
  - @backstage/frontend-defaults@0.5.2-next.1
  - @backstage/frontend-plugin-api@0.17.0-next.1
  - @backstage/core-plugin-api@1.12.6-next.1

## 0.16.3-next.0

### Patch Changes

- f79eaf2: Internal cleanup of routing utilities.
- Updated dependencies
  - @backstage/errors@1.3.1-next.0
  - @backstage/frontend-plugin-api@0.17.0-next.0
  - @backstage/frontend-defaults@0.5.2-next.0
  - @backstage/core-app-api@1.20.1-next.0
  - @backstage/config@1.3.8-next.0
  - @backstage/core-plugin-api@1.12.6-next.0
  - @backstage/filter-predicates@0.1.3-next.0
  - @backstage/types@1.2.2
  - @backstage/version-bridge@1.0.12

## 0.16.2

### Patch Changes

- 400aa23: Wrapped extension permission authorization in a try/catch to surface errors as `ForwardedError` with a clear message.
- 364d4fe: Added `apis` to `BootstrapSpecializedApp` and `FinalizedSpecializedApp` types.
- Updated dependencies
  - @backstage/errors@1.3.0
  - @backstage/core-app-api@1.20.0
  - @backstage/frontend-plugin-api@0.16.0
  - @backstage/filter-predicates@0.1.2
  - @backstage/frontend-defaults@0.5.1
  - @backstage/config@1.3.7
  - @backstage/core-plugin-api@1.12.5

## 0.16.2-next.2

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.0-next.0
  - @backstage/core-app-api@1.20.0-next.2
  - @backstage/config@1.3.7-next.0
  - @backstage/core-plugin-api@1.12.5-next.2
  - @backstage/filter-predicates@0.1.2-next.0
  - @backstage/frontend-defaults@0.5.1-next.2
  - @backstage/frontend-plugin-api@0.16.0-next.2

## 0.16.2-next.1

### Patch Changes

- 400aa23: Wrapped extension permission authorization in a try/catch to surface errors as `ForwardedError` with a clear message.
- Updated dependencies
  - @backstage/core-app-api@1.20.0-next.1
  - @backstage/frontend-plugin-api@0.16.0-next.1
  - @backstage/core-plugin-api@1.12.5-next.1
  - @backstage/frontend-defaults@0.5.1-next.1

## 0.16.2-next.0

### Patch Changes

- 364d4fe: Added `apis` to `BootstrapSpecializedApp` and `FinalizedSpecializedApp` types.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.15.2-next.0
  - @backstage/core-app-api@1.19.7-next.0
  - @backstage/frontend-defaults@0.5.1-next.0
  - @backstage/core-plugin-api@1.12.5-next.0
  - @backstage/config@1.3.6
  - @backstage/errors@1.2.7
  - @backstage/filter-predicates@0.1.1
  - @backstage/types@1.2.2
  - @backstage/version-bridge@1.0.12

## 0.16.0

### Minor Changes

- 92af1ae: **BREAKING**: Removed the `allowUnknownExtensionConfig` option from `createSpecializedApp`. This flag had no effect and was a no-op, so no behavioral changes are expected.

### Patch Changes

- d911b72: Frontend apps now respect an explicit `pluginId` on `ApiRef`s when deciding which plugin owns an API factory.
- 0452d02: Add optional `description` field to plugin-level feature flags.
- 5fd78ba: Removed `@backstage/core-plugin-api` leakage from the public API surface. All types such as `ApiHolder` and `ConfigApi` are now imported from `@backstage/frontend-plugin-api`.
- dab6c46: Added the `ExtensionFactoryMiddleware` type as a public export.
- 3f36ce1: Clarified the `IconElement` sizing contract for the new frontend system and aligned legacy system icon rendering with the new icon API.
- 5b160f9: Added `prepareSpecializedApp` for two-phase app wiring so apps can render a bootstrap tree before full app finalization. The bootstrap phase now supports deferred `app/root.elements`, predicate-gated APIs, reusable `sessionState`, and warnings for bootstrap-visible predicates or bootstrap code that accessed APIs that only became available after finalization. Utility APIs that are materialized during bootstrap are also frozen for the lifetime of the app instance, causing deferred overrides of those APIs to be ignored and reported as app errors.
- a49a40d: Updated dependency `zod` to `^3.25.76 || ^4.0.0` & migrated to `/v3` or `/v4` imports.
- Updated dependencies
  - @backstage/core-plugin-api@1.12.4
  - @backstage/frontend-plugin-api@0.15.0
  - @backstage/core-app-api@1.19.6
  - @backstage/frontend-defaults@0.5.0
  - @backstage/filter-predicates@0.1.1

## 0.16.0-next.1

### Minor Changes

- 92af1ae: **BREAKING**: Removed the `allowUnknownExtensionConfig` option from `createSpecializedApp`. This flag had no effect and was a no-op, so no behavioral changes are expected.

### Patch Changes

- 0452d02: Add optional `description` field to plugin-level feature flags.
- dab6c46: Added the `ExtensionFactoryMiddleware` type as a public export.
- Updated dependencies
  - @backstage/core-app-api@1.19.6-next.1
  - @backstage/frontend-plugin-api@0.15.0-next.1
  - @backstage/core-plugin-api@1.12.4-next.1
  - @backstage/frontend-defaults@0.5.0-next.1

## 0.15.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.14.2-next.0
  - @backstage/config@1.3.6
  - @backstage/core-app-api@1.19.6-next.0
  - @backstage/core-plugin-api@1.12.4-next.0
  - @backstage/errors@1.2.7
  - @backstage/frontend-defaults@0.4.1-next.0
  - @backstage/types@1.2.2
  - @backstage/version-bridge@1.0.12

## 0.15.0

### Minor Changes

- 55b2ef6: **BREAKING**: Updated the behavior of the new API override logic to reject the override and block app startup instead of just logging a deprecation warning.

### Patch Changes

- 7edb810: Implemented support for the `internal` extension input option.
- 492503a: Updated error reporting and app tree resolution logic to attribute errors to the correct extension and allow app startup to proceed more optimistically:

  - If an attachment fails to provide the required input data, the error is now attributed to the attachment rather than the parent extension.
  - Singleton extension inputs will now only forward attachment errors if the input is required.
  - Array extension inputs will now filter out failed attachments instead of failing the entire app tree resolution.

- ef6916e: Added `IconElement` type as a replacement for the deprecated `IconComponent`. The `IconsApi` now has a new `icon()` method that returns `IconElement`, while the existing `getIcon()` method is deprecated. The `IconBundleBlueprint` now accepts both `IconComponent` and `IconElement` values.
- 122d39c: Completely removed support for the deprecated `app.experimental.packages` configuration. Replace existing usage directly with `app.packages`.
- 9554c36: **DEPRECATED**: Deprecated support for multiple attachment points.
- 53b6549: Plugins in the new frontend system now have a `pluginId` field rather than `id` to better align with naming conventions used throughout the frontend and backend systems. The old field is still present but marked as deprecated. All internal code has been updated to prefer `pluginId` while maintaining backward compatibility by falling back to `id` when needed.
- a7e0d50: Updated `react-router-dom` peer dependency to `^6.30.2` and explicitly disabled v7 future flags to suppress deprecation warnings.
- 09032d7: Internal update to simplify testing utility implementations.
- 69d880e: Bump to latest zod to ensure it has the latest features
- Updated dependencies
  - @backstage/frontend-defaults@0.4.0
  - @backstage/core-app-api@1.19.5
  - @backstage/frontend-plugin-api@0.14.0
  - @backstage/core-plugin-api@1.12.3
  - @backstage/version-bridge@1.0.12

## 0.15.0-next.2

### Patch Changes

- a7e0d50: Prepare for React Router v7 migration by updating to v6.30.2 across all NFS packages and enabling v7 future flags. Convert routes from splat paths to parent/child structure with Outlet components.
- Updated dependencies
  - @backstage/core-app-api@1.19.5-next.1
  - @backstage/frontend-plugin-api@0.14.0-next.2
  - @backstage/frontend-defaults@0.4.0-next.2
  - @backstage/core-plugin-api@1.12.3-next.1
  - @backstage/version-bridge@1.0.12-next.0

## 0.15.0-next.1

### Minor Changes

- 55b2ef6: **BREAKING**: Updated the behavior of the new API override logic to reject the override and block app startup instead of just logging a deprecation warning.

### Patch Changes

- 09032d7: Internal update to simplify testing utility implementations.
- Updated dependencies
  - @backstage/frontend-defaults@0.4.0-next.1
  - @backstage/frontend-plugin-api@0.14.0-next.1

## 0.14.1-next.0

### Patch Changes

- 17e0eb3: Updated the behavior of the new API override logic to log a deprecation warning instead of rejecting the override and blocking app startup, as was originally intended.
- 7edb810: Implemented support for the `internal` extension input option.
- 492503a: Updated error reporting and app tree resolution logic to attribute errors to the correct extension and allow app startup to proceed more optimistically:

  - If an attachment fails to provide the required input data, the error is now attributed to the attachment rather than the parent extension.
  - Singleton extension inputs will now only forward attachment errors if the input is required.
  - Array extension inputs will now filter out failed attachments instead of failing the entire app tree resolution.

- 122d39c: Completely removed support for the deprecated `app.experimental.packages` configuration. Replace existing usage directly with `app.packages`.
- 9554c36: **DEPRECATED**: Deprecated support for multiple attachment points.
- 53b6549: Plugins in the new frontend system now have a `pluginId` field rather than `id` to better align with naming conventions used throughout the frontend and backend systems. The old field is still present but marked as deprecated. All internal code has been updated to prefer `pluginId` while maintaining backward compatibility by falling back to `id` when needed.
- 69d880e: Bump to latest zod to ensure it has the latest features
- Updated dependencies
  - @backstage/frontend-defaults@0.3.6-next.0
  - @backstage/frontend-plugin-api@0.14.0-next.0
  - @backstage/core-plugin-api@1.12.2-next.0
  - @backstage/core-app-api@1.19.4-next.0
  - @backstage/config@1.3.6
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.2
  - @backstage/version-bridge@1.0.11

## 0.14.0

### Minor Changes

- 3bd2a1a: BREAKING: The ability for plugins to override APIs has been restricted to only allow overrides of APIs within the same plugin. For example, a plugin can no longer override any of the core APIs provided by the `app` plugin, this must be done with an `app` module instead.

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.3
  - @backstage/frontend-defaults@0.3.5

## 0.13.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-defaults@0.3.5-next.0
  - @backstage/frontend-plugin-api@0.13.2

## 0.13.3

### Patch Changes

- Updated dependencies
  - @backstage/core-app-api@1.19.3
  - @backstage/frontend-plugin-api@0.13.2
  - @backstage/core-plugin-api@1.12.1
  - @backstage/frontend-defaults@0.3.4

## 0.13.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.2-next.0
  - @backstage/core-app-api@1.19.3-next.0
  - @backstage/core-plugin-api@1.12.1-next.0
  - @backstage/frontend-defaults@0.3.4-next.0
  - @backstage/config@1.3.6
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.2
  - @backstage/version-bridge@1.0.11

## 0.13.2

### Patch Changes

- 4d03f08: Internal refactor of route reference implementations with minor updates to the `toString` implementations.
- 05f60e1: Refactored constructor parameter properties to explicit property declarations for compatibility with TypeScript's `erasableSyntaxOnly` setting. This internal refactoring maintains all existing functionality while ensuring TypeScript compilation compatibility.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.0
  - @backstage/core-plugin-api@1.12.0
  - @backstage/core-app-api@1.19.2
  - @backstage/config@1.3.6
  - @backstage/frontend-defaults@0.3.3

## 0.13.2-next.0

### Patch Changes

- 05f60e1: Refactored constructor parameter properties to explicit property declarations for compatibility with TypeScript's `erasableSyntaxOnly` setting. This internal refactoring maintains all existing functionality while ensuring TypeScript compilation compatibility.
- Updated dependencies
  - @backstage/core-app-api@1.19.2-next.0
  - @backstage/core-plugin-api@1.11.2-next.0
  - @backstage/config@1.3.6-next.0
  - @backstage/frontend-plugin-api@0.12.2-next.0
  - @backstage/errors@1.2.7
  - @backstage/frontend-defaults@0.3.3-next.0
  - @backstage/types@1.2.2
  - @backstage/version-bridge@1.0.11

## 0.13.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.12.1
  - @backstage/config@1.3.5
  - @backstage/core-app-api@1.19.1
  - @backstage/core-plugin-api@1.11.1
  - @backstage/frontend-defaults@0.3.2

## 0.13.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/config@1.3.4-next.0
  - @backstage/core-app-api@1.19.1-next.0
  - @backstage/core-plugin-api@1.11.1-next.0
  - @backstage/frontend-defaults@0.3.2-next.1
  - @backstage/frontend-plugin-api@0.12.1-next.1

## 0.13.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-defaults@0.3.2-next.0
  - @backstage/frontend-plugin-api@0.12.1-next.0
  - @backstage/config@1.3.3
  - @backstage/core-app-api@1.19.0
  - @backstage/core-plugin-api@1.11.0
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.2
  - @backstage/version-bridge@1.0.11

## 0.13.0

### Minor Changes

- 6516c3d: The `createSpecializedApp` no longer throws when encountering many common errors when starting up the app. It will instead return them through the `errors` property so that they can be handled more gracefully in the app.

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.12.0
  - @backstage/core-plugin-api@1.11.0
  - @backstage/types@1.2.2
  - @backstage/frontend-defaults@0.3.1
  - @backstage/core-app-api@1.19.0

## 0.12.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.11.1-next.0
  - @backstage/frontend-defaults@0.3.1-next.0

## 0.12.0

### Minor Changes

- 8e21c4d: Use an app plugin for built-in extension app node specs.
- df7bd3b: **BREAKING**: Removed the deprecated `FrontendFeature` type, import it from `@backstage/frontend-plugin-api` instead.
- 8e21c4d: The `AppNodeSpec.plugin` property is now required.
- 5e12252: **BREAKING**: Restructured some of option fields of `createApp` and `createSpecializedApp`.

  - For `createApp`, all option fields _except_ `features` and `bindRoutes` have been moved into a new `advanced` object field.
  - For `createSpecializedApp`, all option fields _except_ `features`, `config`, and `bindRoutes` have been moved into a new `advanced` object field.

  This helps highlight that some options are meant to rarely be needed or used, and simplifies the usage of those options that are almost always required.

  As an example, if you used to supply a custom config loader, you would update your code as follows:

  ```diff
   createApp({
     features: [...],
  -  configLoader: new MyCustomLoader(),
  +  advanced: {
  +    configLoader: new MyCustomLoader(),
  +  },
   })
  ```

### Patch Changes

- d9e00e3: Add support for a new `aliasFor` option for `createRouteRef`. This allows for the creation of a new route ref that acts as an alias for an existing route ref that is installed in the app. This is particularly useful when creating modules that override existing plugin pages, without referring to the existing plugin. For example:

  ```tsx
  export default createFrontendModule({
    pluginId: 'catalog',
    extensions: [
      PageBlueprint.make({
        params: {
          defaultPath: '/catalog',
          routeRef: createRouteRef({ aliasFor: 'catalog.catalogIndex' }),
          loader: () =>
            import('./CustomCatalogIndexPage').then(m => (
              <m.CustomCatalogIndexPage />
            )),
        },
      }),
    ],
  });
  ```

- f2f133c: Internal update to use the new variant of `ApiBlueprint`.
- ef54427: Internal cleanup of routing system data.
- 391f0ca: External route references are no longer required to be exported via a plugin instance to function. The default target will still be resolved even if the external route reference is not included in `externalRoutes` of a plugin, but users of the plugin will not be able to configure the target of the route. This is particularly useful when building modules or overrides for existing plugins, allowing you add external routes both within and out from the plugin.
- f3f9d57: Renaming the `getNodesByRoutePath` parameter from `sourcePath` to `routePath`
- 8b1bf6e: Deprecated new frontend system config setting `app.experimental.packages` to just `app.packages`. The old config will continue working for the time being, but may be removed in a future release.
- fda1bbc: Added a default implementation of the `SwappableComponentsApi` and removing the legacy `ComponentsApi` implementation
- 1c2cc37: Improved runtime error message clarity when extension factories don't return an iterable object.
- 3d2499f: Moved `createSpecializedApp` options to a new `CreateSpecializedAppOptions` type.
- Updated dependencies
  - @backstage/frontend-defaults@0.3.0
  - @backstage/frontend-plugin-api@0.11.0

## 0.12.0-next.3

### Minor Changes

- 8e21c4d: Use an app plugin for built-in extension app node specs.
- 8e21c4d: The `AppNodeSpec.plugin` property is now required.
- 5e12252: **BREAKING**: Restructured some of option fields of `createApp` and `createSpecializedApp`.

  - For `createApp`, all option fields _except_ `features` and `bindRoutes` have been moved into a new `advanced` object field.
  - For `createSpecializedApp`, all option fields _except_ `features`, `config`, and `bindRoutes` have been moved into a new `advanced` object field.

  This helps highlight that some options are meant to rarely be needed or used, and simplifies the usage of those options that are almost always required.

  As an example, if you used to supply a custom config loader, you would update your code as follows:

  ```diff
   createApp({
     features: [...],
  -  configLoader: new MyCustomLoader(),
  +  advanced: {
  +    configLoader: new MyCustomLoader(),
  +  },
   })
  ```

### Patch Changes

- f3f9d57: Renaming the `getNodesByRoutePath` parameter from `sourcePath` to `routePath`
- 8b1bf6e: Deprecated new frontend system config setting `app.experimental.packages` to just `app.packages`. The old config will continue working for the time being, but may be removed in a future release.
- fda1bbc: Added a default implementation of the `SwappableComponentsApi` and removing the legacy `ComponentsApi` implementation
- 1c2cc37: Improved runtime error message clarity when extension factories don't return an iterable object.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.11.0-next.2
  - @backstage/frontend-defaults@0.3.0-next.3

## 0.12.0-next.2

### Minor Changes

- df7bd3b: **BREAKING**: Removed the deprecated `FrontendFeature` type, import it from `@backstage/frontend-plugin-api` instead.

### Patch Changes

- d9e00e3: Add support for a new `aliasFor` option for `createRouteRef`. This allows for the creation of a new route ref that acts as an alias for an existing route ref that is installed in the app. This is particularly useful when creating modules that override existing plugin pages, without referring to the existing plugin. For example:

  ```tsx
  export default createFrontendModule({
    pluginId: 'catalog',
    extensions: [
      PageBlueprint.make({
        params: {
          defaultPath: '/catalog',
          routeRef: createRouteRef({ aliasFor: 'catalog.catalogIndex' }),
          loader: () =>
            import('./CustomCatalogIndexPage').then(m => (
              <m.CustomCatalogIndexPage />
            )),
        },
      }),
    ],
  });
  ```

- 3d2499f: Moved `createSpecializedApp` options to a new `CreateSpecializedAppOptions` type.
- Updated dependencies
  - @backstage/frontend-defaults@0.3.0-next.2
  - @backstage/frontend-plugin-api@0.11.0-next.1
  - @backstage/config@1.3.3
  - @backstage/core-app-api@1.18.0
  - @backstage/core-plugin-api@1.10.9
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/version-bridge@1.0.11

## 0.11.5-next.1

### Patch Changes

- f2f133c: Internal update to use the new variant of `ApiBlueprint`.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.11.0-next.0
  - @backstage/frontend-defaults@0.2.5-next.1
  - @backstage/config@1.3.3
  - @backstage/core-app-api@1.18.0
  - @backstage/core-plugin-api@1.10.9
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/version-bridge@1.0.11

## 0.11.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-defaults@0.2.5-next.0
  - @backstage/frontend-plugin-api@0.10.4

## 0.11.4

### Patch Changes

- 3507fcd: Just some more circular dep cleanup
- Updated dependencies
  - @backstage/config@1.3.3
  - @backstage/core-plugin-api@1.10.9
  - @backstage/core-app-api@1.18.0
  - @backstage/frontend-defaults@0.2.4
  - @backstage/frontend-plugin-api@0.10.4

## 0.11.4-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-app-api@1.18.0-next.1
  - @backstage/core-plugin-api@1.10.9-next.0

## 0.11.4-next.1

### Patch Changes

- 3507fcd: Just some more circular dep cleanup
- Updated dependencies
  - @backstage/config@1.3.3-next.0
  - @backstage/core-app-api@1.17.2-next.0
  - @backstage/core-plugin-api@1.10.9-next.0
  - @backstage/frontend-defaults@0.2.4-next.1
  - @backstage/frontend-plugin-api@0.10.4-next.1

## 0.11.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config@1.3.2
  - @backstage/core-app-api@1.17.1
  - @backstage/core-plugin-api@1.10.8
  - @backstage/errors@1.2.7
  - @backstage/frontend-defaults@0.2.4-next.0
  - @backstage/frontend-plugin-api@0.10.4-next.0
  - @backstage/types@1.2.1
  - @backstage/version-bridge@1.0.11

## 0.11.3

### Patch Changes

- 0169b23: Internal tweak to avoid circular dependencies
- c38c9e8: Implemented support for the `plugin.info()` method in specialized apps with a default resolved for `package.json` and `catalog-info.yaml`. The default resolution logic can be overridden via the `pluginInfoResolver` option to `createSpecializedApp`, and plugin-specific overrides can be applied via the new `app.pluginOverrides` key in static configuration.
- Updated dependencies
  - @backstage/core-plugin-api@1.10.8
  - @backstage/frontend-plugin-api@0.10.3
  - @backstage/frontend-defaults@0.2.3
  - @backstage/config@1.3.2
  - @backstage/core-app-api@1.17.1
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/version-bridge@1.0.11

## 0.11.3-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.3-next.1
  - @backstage/config@1.3.2
  - @backstage/core-app-api@1.17.0
  - @backstage/core-plugin-api@1.10.7
  - @backstage/errors@1.2.7
  - @backstage/frontend-defaults@0.2.3-next.1
  - @backstage/types@1.2.1
  - @backstage/version-bridge@1.0.11

## 0.11.3-next.0

### Patch Changes

- c38c9e8: Implemented support for the `plugin.info()` method in specialized apps with a default resolved for `package.json` and `catalog-info.yaml`. The default resolution logic can be overridden via the `pluginInfoResolver` option to `createSpecializedApp`, and plugin-specific overrides can be applied via the new `app.pluginOverrides` key in static configuration.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.3-next.0
  - @backstage/frontend-defaults@0.2.3-next.0

## 0.11.2

### Patch Changes

- 173db8f: Updates to use the new `plugin` property of `AppNodeSpec`.
- 1f04491: Added the ability to ignore unknown extension config by passing `{ flags: { allowUnknownExtensionConfig: true } }` to `createSpecializedApp`.
- 72d019d: Removed various typos
- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.2
  - @backstage/core-app-api@1.17.0
  - @backstage/core-plugin-api@1.10.7
  - @backstage/frontend-defaults@0.2.2
  - @backstage/config@1.3.2
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/version-bridge@1.0.11

## 0.11.2-next.3

### Patch Changes

- 1f04491: Added the ability to ignore unknown extension config by passing `{ flags: { allowUnknownExtensionConfig: true } }` to `createSpecializedApp`.
- Updated dependencies
  - @backstage/core-app-api@1.17.0-next.1
  - @backstage/core-plugin-api@1.10.7-next.0
  - @backstage/config@1.3.2
  - @backstage/errors@1.2.7
  - @backstage/frontend-defaults@0.2.2-next.3
  - @backstage/frontend-plugin-api@0.10.2-next.1
  - @backstage/types@1.2.1
  - @backstage/version-bridge@1.0.11

## 0.11.2-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-app-api@1.16.2-next.0
  - @backstage/core-plugin-api@1.10.7-next.0
  - @backstage/config@1.3.2
  - @backstage/frontend-defaults@0.2.2-next.2
  - @backstage/frontend-plugin-api@0.10.2-next.1
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/version-bridge@1.0.11

## 0.11.2-next.1

### Patch Changes

- 72d019d: Removed various typos
- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.2-next.0
  - @backstage/frontend-defaults@0.2.2-next.1
  - @backstage/config@1.3.2
  - @backstage/core-app-api@1.16.1
  - @backstage/core-plugin-api@1.10.6
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/version-bridge@1.0.11

## 0.11.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config@1.3.2
  - @backstage/core-app-api@1.16.1
  - @backstage/core-plugin-api@1.10.6
  - @backstage/errors@1.2.7
  - @backstage/frontend-defaults@0.2.2-next.0
  - @backstage/frontend-plugin-api@0.10.1
  - @backstage/types@1.2.1
  - @backstage/version-bridge@1.0.11

## 0.11.1

### Patch Changes

- a47fd39: Removes instances of default React imports, a necessary update for the upcoming React 19 migration.

  <https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html>

- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.1
  - @backstage/frontend-defaults@0.2.1
  - @backstage/core-plugin-api@1.10.6
  - @backstage/core-app-api@1.16.1
  - @backstage/config@1.3.2
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/version-bridge@1.0.11

## 0.11.1-next.1

### Patch Changes

- a47fd39: Removes instances of default React imports, a necessary update for the upcoming React 19 migration.

  <https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html>

- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.1-next.1
  - @backstage/frontend-defaults@0.2.1-next.1
  - @backstage/core-plugin-api@1.10.6-next.0
  - @backstage/core-app-api@1.16.1-next.0
  - @backstage/config@1.3.2
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/version-bridge@1.0.11

## 0.11.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.1-next.0
  - @backstage/frontend-defaults@0.2.1-next.0
  - @backstage/config@1.3.2
  - @backstage/core-app-api@1.16.0
  - @backstage/core-plugin-api@1.10.5
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/version-bridge@1.0.11

## 0.11.0

### Minor Changes

- abcdf44: **BREAKING**: The returned object from `createSpecializedApp` no longer contains a `createRoot()` method, and it instead now contains `apis` and `tree`.

  You can replace existing usage of `app.createRoot()` with the following:

  ```ts
  const root = tree.root.instance?.getData(coreExtensionData.reactElement);
  ```

- 8250ffe: **BREAKING**: Dropped support for the removed opaque `@backstage/ExtensionOverrides` and `@backstage/BackstagePlugin` types.

### Patch Changes

- 4d18b55: It's now possible to provide a middleware that wraps all extension factories by passing an `extensionFactoryMiddleware` to either `createApp()` or `createSpecializedApp()`.
- 4823831: Introduced a `createFrontendFeatureLoader()` function, as well as a `FrontendFeatureLoader` interface, to gather several frontend plugins, modules or feature loaders in a single exported entrypoint and load them, possibly asynchronously. This new feature, very similar to the `createBackendFeatureLoader()` already available on the backend, supersedes the previous `CreateAppFeatureLoader` type which has been deprecated.
- Updated dependencies
  - @backstage/core-plugin-api@1.10.5
  - @backstage/frontend-defaults@0.2.0
  - @backstage/frontend-plugin-api@0.10.0
  - @backstage/core-app-api@1.16.0
  - @backstage/config@1.3.2
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/version-bridge@1.0.11

## 0.11.0-next.2

### Minor Changes

- abcdf44: **BREAKING**: The returned object from `createSpecializedApp` no longer contains a `createRoot()` method, and it instead now contains `apis` and `tree`.

  You can replace existing usage of `app.createRoot()` with the following:

  ```ts
  const root = tree.root.instance?.getData(coreExtensionData.reactElement);
  ```

- 8250ffe: **BREAKING**: Dropped support for the removed opaque `@backstage/ExtensionOverrides` and `@backstage/BackstagePlugin` types.

### Patch Changes

- 4d18b55: It's now possible to provide a middleware that wraps all extension factories by passing an `extensionFactoryMiddleware` to either `createApp()` or `createSpecializedApp()`.
- Updated dependencies
  - @backstage/frontend-defaults@0.2.0-next.2
  - @backstage/frontend-plugin-api@0.10.0-next.2
  - @backstage/core-app-api@1.16.0-next.0
  - @backstage/config@1.3.2
  - @backstage/core-plugin-api@1.10.4
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/version-bridge@1.0.11

## 0.10.6-next.1

### Patch Changes

- Updated dependencies
  - @backstage/config@1.3.2
  - @backstage/core-app-api@1.15.5
  - @backstage/core-plugin-api@1.10.4
  - @backstage/errors@1.2.7
  - @backstage/frontend-defaults@0.1.7-next.1
  - @backstage/frontend-plugin-api@0.9.6-next.1
  - @backstage/types@1.2.1
  - @backstage/version-bridge@1.0.11

## 0.10.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.6-next.0
  - @backstage/frontend-defaults@0.1.7-next.0

## 0.10.5

### Patch Changes

- 3e21b8d: Added `getNodesByRoutePath` method to the `AppTreeApi`.
- f1efb47: Add support for defining multiple attachment points for extensions and blueprints.
- 58ec9e7: Removed older versions of React packages as a preparatory step for upgrading to React 19. This commit does not introduce any functional changes, but removes dependencies on previous React versions, allowing for a cleaner upgrade path in subsequent commits.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.5
  - @backstage/frontend-defaults@0.1.6
  - @backstage/core-plugin-api@1.10.4
  - @backstage/version-bridge@1.0.11
  - @backstage/core-app-api@1.15.5
  - @backstage/config@1.3.2
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1

## 0.10.5-next.3

### Patch Changes

- f1efb47: Add support for defining multiple attachment points for extensions and blueprints.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.5-next.3
  - @backstage/config@1.3.2
  - @backstage/core-app-api@1.15.5-next.0
  - @backstage/core-plugin-api@1.10.4-next.0
  - @backstage/errors@1.2.7
  - @backstage/frontend-defaults@0.1.6-next.3
  - @backstage/types@1.2.1
  - @backstage/version-bridge@1.0.11-next.0

## 0.10.5-next.2

### Patch Changes

- Updated dependencies
  - @backstage/config@1.3.2
  - @backstage/core-app-api@1.15.5-next.0
  - @backstage/core-plugin-api@1.10.4-next.0
  - @backstage/errors@1.2.7
  - @backstage/frontend-defaults@0.1.6-next.2
  - @backstage/frontend-plugin-api@0.9.5-next.2
  - @backstage/types@1.2.1
  - @backstage/version-bridge@1.0.11-next.0

## 0.10.5-next.1

### Patch Changes

- 58ec9e7: Removed older versions of React packages as a preparatory step for upgrading to React 19. This commit does not introduce any functional changes, but removes dependencies on previous React versions, allowing for a cleaner upgrade path in subsequent commits.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.5-next.1
  - @backstage/frontend-defaults@0.1.6-next.1
  - @backstage/core-plugin-api@1.10.4-next.0
  - @backstage/version-bridge@1.0.11-next.0
  - @backstage/core-app-api@1.15.5-next.0
  - @backstage/config@1.3.2
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1

## 0.10.5-next.0

### Patch Changes

- 3e21b8d: Added `getNodesByRoutePath` method to the `AppTreeApi`.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.5-next.0
  - @backstage/config@1.3.2
  - @backstage/core-app-api@1.15.4
  - @backstage/core-plugin-api@1.10.3
  - @backstage/errors@1.2.7
  - @backstage/frontend-defaults@0.1.6-next.0
  - @backstage/types@1.2.1
  - @backstage/version-bridge@1.0.10

## 0.10.4

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.4
  - @backstage/core-plugin-api@1.10.3
  - @backstage/types@1.2.1
  - @backstage/config@1.3.2
  - @backstage/core-app-api@1.15.4
  - @backstage/errors@1.2.7
  - @backstage/frontend-defaults@0.1.5
  - @backstage/version-bridge@1.0.10

## 0.10.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.4-next.0
  - @backstage/core-plugin-api@1.10.3-next.0
  - @backstage/types@1.2.1-next.0
  - @backstage/frontend-defaults@0.1.5-next.0
  - @backstage/core-app-api@1.15.4-next.0
  - @backstage/config@1.3.2-next.0
  - @backstage/errors@1.2.7-next.0
  - @backstage/version-bridge@1.0.10

## 0.10.3

### Patch Changes

- Updated dependencies
  - @backstage/core-app-api@1.15.3
  - @backstage/frontend-plugin-api@0.9.3
  - @backstage/errors@1.2.6
  - @backstage/config@1.3.1
  - @backstage/core-plugin-api@1.10.2
  - @backstage/frontend-defaults@0.1.4
  - @backstage/types@1.2.0
  - @backstage/version-bridge@1.0.10

## 0.10.3-next.2

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.6-next.0
  - @backstage/config@1.3.1-next.0
  - @backstage/core-app-api@1.15.3-next.1
  - @backstage/core-plugin-api@1.10.2-next.0
  - @backstage/frontend-defaults@0.1.4-next.2
  - @backstage/frontend-plugin-api@0.9.3-next.2
  - @backstage/types@1.2.0
  - @backstage/version-bridge@1.0.10

## 0.10.3-next.1

### Patch Changes

- Updated dependencies
  - @backstage/config@1.3.0
  - @backstage/core-app-api@1.15.3-next.0
  - @backstage/core-plugin-api@1.10.1
  - @backstage/errors@1.2.5
  - @backstage/frontend-defaults@0.1.4-next.1
  - @backstage/frontend-plugin-api@0.9.3-next.1
  - @backstage/types@1.2.0
  - @backstage/version-bridge@1.0.10

## 0.10.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-app-api@1.15.3-next.0
  - @backstage/frontend-plugin-api@0.9.3-next.0
  - @backstage/config@1.3.0
  - @backstage/core-plugin-api@1.10.1
  - @backstage/errors@1.2.5
  - @backstage/frontend-defaults@0.1.4-next.0
  - @backstage/types@1.2.0
  - @backstage/version-bridge@1.0.10

## 0.10.1

### Patch Changes

- Updated dependencies
  - @backstage/config@1.3.0
  - @backstage/types@1.2.0
  - @backstage/core-app-api@1.15.2
  - @backstage/frontend-defaults@0.1.2
  - @backstage/core-plugin-api@1.10.1
  - @backstage/errors@1.2.5
  - @backstage/frontend-plugin-api@0.9.1
  - @backstage/version-bridge@1.0.10

## 0.10.1-next.2

### Patch Changes

- Updated dependencies
  - @backstage/config@1.2.0
  - @backstage/core-app-api@1.15.1
  - @backstage/core-plugin-api@1.10.0
  - @backstage/errors@1.2.4
  - @backstage/frontend-defaults@0.1.2-next.2
  - @backstage/frontend-plugin-api@0.9.1-next.2
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.10

## 0.10.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/config@1.2.0
  - @backstage/core-app-api@1.15.1
  - @backstage/core-plugin-api@1.10.0
  - @backstage/errors@1.2.4
  - @backstage/frontend-defaults@0.1.2-next.1
  - @backstage/frontend-plugin-api@0.9.1-next.1
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.10

## 0.10.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config@1.2.0
  - @backstage/core-app-api@1.15.1
  - @backstage/core-plugin-api@1.10.0
  - @backstage/errors@1.2.4
  - @backstage/frontend-defaults@0.1.2-next.0
  - @backstage/frontend-plugin-api@0.9.1-next.0
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.10

## 0.10.0

### Minor Changes

- 4a5ba19: Removed deprecated `createApp` and `CreateAppFeatureLoader` from `@backstage/frontend-app-api`, use the same `createApp` and `CreateAppFeatureLoader` import from `@backstage/frontend-defaults` instead.

### Patch Changes

- e969dc7: Move `@types/react` to a peer dependency.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.0
  - @backstage/core-plugin-api@1.10.0
  - @backstage/version-bridge@1.0.10
  - @backstage/core-app-api@1.15.1
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/frontend-defaults@0.1.1
  - @backstage/types@1.1.1

## 0.10.0-next.2

### Patch Changes

- Updated dependencies
  - @backstage/config@1.2.0
  - @backstage/core-app-api@1.15.1-next.1
  - @backstage/core-plugin-api@1.10.0-next.1
  - @backstage/errors@1.2.4
  - @backstage/frontend-defaults@0.1.1-next.2
  - @backstage/frontend-plugin-api@0.9.0-next.2
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.10-next.0

## 0.10.0-next.1

### Patch Changes

- e969dc7: Move `@types/react` to a peer dependency.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.0-next.1
  - @backstage/core-plugin-api@1.10.0-next.1
  - @backstage/version-bridge@1.0.10-next.0
  - @backstage/core-app-api@1.15.1-next.1
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/frontend-defaults@0.1.1-next.1
  - @backstage/types@1.1.1

## 0.10.0-next.0

### Minor Changes

- 4a5ba19: Removed deprecated `createApp` and `CreateAppFeatureLoader` from `@backstage/frontend-app-api`, use the same `createApp` and `CreateAppFeatureLoader` import from `@backstage/frontend-defaults` instead.

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.0-next.0
  - @backstage/core-plugin-api@1.10.0-next.0
  - @backstage/frontend-defaults@0.1.1-next.0
  - @backstage/config@1.2.0
  - @backstage/core-app-api@1.15.1-next.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.9

## 0.9.0

### Minor Changes

- 7c80650: **BREAKING**: The `createSpecializedApp` function now creates a bare-bones app without any of the default app structure or APIs. To re-introduce this functionality if you need to use `createSpecializedApp` you can install the `app` plugin from `@backstage/plugin-app`.

  In addition, the `createApp` and `CreateAppFeatureLoader` exports are now deprecated as they are being moved to `@backstage/frontend-defaults`, which should be used instead.

- 62cce6c: Removed deprecated `icons` property passing to `createApp` and `createSpecializedApp`. Use `IconBundleBlueprint.make` to create extensions instead and include them in the app.

### Patch Changes

- fec8b57: Updated exports to use the new type parameters for extensions and extension blueprints.
- 2bb9517: Introduce the `@backstage/plugin-app` package to hold all of the built-in extensions for easy consumption and overriding.
- c816e2d: Added support for new `FrontendPlugin` and `FrontendModule` types.
- f3a2b91: Moved several implementations of built-in APIs from being hardcoded in the app to instead be provided as API extensions. This moves all API-related inputs from the `app` extension to the respective API extensions. For example, extensions created with `ThemeBlueprint` are now attached to the `themes` input of `api:app-theme` rather than the `app` extension.
- 0c70949: Reverse the order of API factory initialization in order to make sure that overrides from modules take priority
- 836127c: Updated dependency `@testing-library/react` to `^16.0.0`.
- 5446061: Internal refactor following removal of v1 extension support. The app implementation itself still supports v1 extensions at runtime.
- 948d431: Removing deprecated `namespace` parameter in favour of `pluginId` instead
- ddbeace: Added the ability to explicitly disable routes through the `bindRoutes` option by passing `false` as the route target. This also fixes a bug where route bindings in config were incorrectly prioritized above the ones in code in certain situations.
- 98850de: Added support for defining `replaces` in `createExtensionInput` which will allow extensions to redirect missing `attachTo` points to an input of the created extension.

  ```ts
  export const AppThemeApi = ApiBlueprint.makeWithOverrides({
    name: 'app-theme',
    inputs: {
      themes: createExtensionInput([ThemeBlueprint.dataRefs.theme], {
        // attachTo: { id: 'app', input: 'themes'} will be redirected to this input instead
        replaces: [{ id: 'app', input: 'themes' }],
      }),
    },
    factory: () {
      ...
    }
  });
  ```

- 4a66456: Added the `root` extension the replace the `app` extension as the root of the app.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.8.0
  - @backstage/core-app-api@1.15.0
  - @backstage/frontend-defaults@0.1.0
  - @backstage/core-plugin-api@1.9.4
  - @backstage/version-bridge@1.0.9
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1

## 0.9.0-next.2

### Patch Changes

- 836127c: Updated dependency `@testing-library/react` to `^16.0.0`.
- Updated dependencies
  - @backstage/core-app-api@1.14.3-next.0
  - @backstage/core-plugin-api@1.9.4-next.0
  - @backstage/frontend-defaults@0.1.0-next.1
  - @backstage/frontend-plugin-api@0.8.0-next.2
  - @backstage/version-bridge@1.0.9-next.0
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1

## 0.9.0-next.1

### Minor Changes

- 7c80650: **BREAKING**: The `createSpecializedApp` function now creates a bare-bones app without any of the default app structure or APIs. To re-introduce this functionality if you need to use `createSpecializedApp` you can install the `app` plugin from `@backstage/plugin-app`.

  In addition, the `createApp` and `CreateAppFeatureLoader` exports are now deprecated as they are being moved to `@backstage/frontend-defaults`, which should be used instead.

### Patch Changes

- c816e2d: Added support for new `FrontendPlugin` and `FrontendModule` types.
- 948d431: Removing deprecated `namespace` parameter in favour of `pluginId` instead
- Updated dependencies
  - @backstage/frontend-defaults@0.1.0-next.0
  - @backstage/frontend-plugin-api@0.8.0-next.1
  - @backstage/config@1.2.0
  - @backstage/core-app-api@1.14.2
  - @backstage/core-plugin-api@1.9.3
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.8

## 0.9.0-next.0

### Minor Changes

- 62cce6c: Removed deprecated `icons` property passing to `createApp` and `createSpecializedApp`. Use `IconBundleBlueprint.make` to create extensions instead and include them in the app.

### Patch Changes

- fec8b57: Updated exports to use the new type parameters for extensions and extension blueprints.
- 2bb9517: Introduce the `@backstage/plugin-app` package to hold all of the built-in extensions for easy consumption and overriding.
- f3a2b91: Moved several implementations of built-in APIs from being hardcoded in the app to instead be provided as API extensions. This moves all API-related inputs from the `app` extension to the respective API extensions. For example, extensions created with `ThemeBlueprint` are now attached to the `themes` input of `api:app-theme` rather than the `app` extension.
- 5446061: Internal refactor following removal of v1 extension support. The app implementation itself still supports v1 extensions at runtime.
- 98850de: Added support for defining `replaces` in `createExtensionInput` which will allow extensions to redirect missing `attachTo` points to an input of the created extension.

  ```ts
  export const AppThemeApi = ApiBlueprint.makeWithOverrides({
    name: 'app-theme',
    inputs: {
      themes: createExtensionInput([ThemeBlueprint.dataRefs.theme], {
        // attachTo: { id: 'app', input: 'themes'} will be redirected to this input instead
        replaces: [{ id: 'app', input: 'themes' }],
      }),
    },
    factory: () {
      ...
    }
  });
  ```

- 4a66456: Added the `root` extension the replace the `app` extension as the root of the app.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.8.0-next.0
  - @backstage/plugin-app@0.1.0-next.0
  - @backstage/config@1.2.0
  - @backstage/core-app-api@1.14.2
  - @backstage/core-components@0.14.10
  - @backstage/core-plugin-api@1.9.3
  - @backstage/errors@1.2.4
  - @backstage/theme@0.5.6
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.8

## 0.8.0

### Minor Changes

- fc24d9e: Stop using `@backstage/backend-tasks` as it will be deleted in near future.

### Patch Changes

- 7777b5f: Support icon overriding with the new `IconBundleBlueprint` API.
- 72754db: Updated usage of `useRouteRef`, which can now always return `undefined`.
- 3be9aeb: Added support for v2 extensions, which declare their inputs and outputs without using a data map.
- fe1fbb2: Migrating usages of the deprecated `createExtension` `v1` format to the newer `v2` format, and old `create*Extension` extension creators to blueprints.
- 6349099: Added config input type to the extensions
- Updated dependencies
  - @backstage/frontend-plugin-api@0.7.0
  - @backstage/core-components@0.14.10
  - @backstage/core-app-api@1.14.2
  - @backstage/config@1.2.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/errors@1.2.4
  - @backstage/theme@0.5.6
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.8

## 0.7.5-next.3

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.7.0-next.3
  - @backstage/config@1.2.0
  - @backstage/core-app-api@1.14.2-next.0
  - @backstage/core-components@0.14.10-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/errors@1.2.4
  - @backstage/theme@0.5.6
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.8

## 0.7.5-next.2

### Patch Changes

- 72754db: Updated usage of `useRouteRef`, which can now always return `undefined`.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.7.0-next.2
  - @backstage/config@1.2.0
  - @backstage/core-app-api@1.14.2-next.0
  - @backstage/core-components@0.14.10-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/errors@1.2.4
  - @backstage/theme@0.5.6
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.8

## 0.7.5-next.1

### Patch Changes

- 3be9aeb: Added support for v2 extensions, which declare their inputs and outputs without using a data map.
- 6349099: Added config input type to the extensions
- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.8-next.1
  - @backstage/config@1.2.0
  - @backstage/core-app-api@1.14.2-next.0
  - @backstage/core-components@0.14.10-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/errors@1.2.4
  - @backstage/theme@0.5.6
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.8

## 0.7.4-next.0

### Patch Changes

- 7777b5f: Support icon overriding with the new `IconBundleBlueprint` API.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.8-next.0
  - @backstage/core-components@0.14.10-next.0
  - @backstage/core-app-api@1.14.1-next.0
  - @backstage/config@1.2.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/errors@1.2.4
  - @backstage/theme@0.5.6
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.8

## 0.7.3

### Patch Changes

- d3c39fc: Allow for the disabling of external routes through config, which was rendered impossible after the introduction of default targets.

  ```yaml
  app:
    routes:
      bindings:
        # This has the effect of removing the button for registering new
        # catalog entities in the scaffolder template list view
        scaffolder.registerComponent: false
  ```

- Updated dependencies
  - @backstage/core-components@0.14.9
  - @backstage/core-app-api@1.14.0
  - @backstage/frontend-plugin-api@0.6.7
  - @backstage/config@1.2.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/errors@1.2.4
  - @backstage/theme@0.5.6
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.8

## 0.7.3-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.9-next.1
  - @backstage/frontend-plugin-api@0.6.7-next.1

## 0.7.3-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-app-api@1.13.1-next.1
  - @backstage/core-components@0.14.9-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/frontend-plugin-api@0.6.7-next.0
  - @backstage/theme@0.5.6
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.8

## 0.7.2-next.0

### Patch Changes

- d3c39fc: Allow for the disabling of external routes through config, which was rendered impossible after the introduction of default targets.

  ```yaml
  app:
    routes:
      bindings:
        # This has the effect of removing the button for registering new
        # catalog entities in the scaffolder template list view
        scaffolder.registerComponent: false
  ```

- Updated dependencies
  - @backstage/core-components@0.14.9-next.0
  - @backstage/core-app-api@1.13.0-next.0
  - @backstage/frontend-plugin-api@0.6.7-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/theme@0.5.6
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.8

## 0.7.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.8
  - @backstage/core-plugin-api@1.9.3
  - @backstage/theme@0.5.6
  - @backstage/core-app-api@1.12.6
  - @backstage/frontend-plugin-api@0.6.6
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.8

## 0.7.1-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.8-next.2
  - @backstage/frontend-plugin-api@0.6.6-next.2
  - @backstage/config@1.2.0
  - @backstage/core-app-api@1.12.6-next.0
  - @backstage/core-plugin-api@1.9.3-next.0
  - @backstage/errors@1.2.4
  - @backstage/theme@0.5.6-next.0
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.8

## 0.7.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.8-next.1
  - @backstage/core-plugin-api@1.9.3-next.0
  - @backstage/core-app-api@1.12.6-next.0
  - @backstage/frontend-plugin-api@0.6.6-next.1
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/theme@0.5.6-next.0
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.8

## 0.7.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.5.6-next.0
  - @backstage/core-components@0.14.8-next.0
  - @backstage/config@1.2.0
  - @backstage/core-app-api@1.12.5
  - @backstage/core-plugin-api@1.9.2
  - @backstage/errors@1.2.4
  - @backstage/frontend-plugin-api@0.6.6-next.0
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.8

## 0.7.0

### Minor Changes

- ddddecb: Extensions in app-config now always affect ordering. Previously, only when enabling disabled extensions did they rise to the top.

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.7
  - @backstage/theme@0.5.4
  - @backstage/core-app-api@1.12.5
  - @backstage/frontend-plugin-api@0.6.5

## 0.7.0-next.2

### Minor Changes

- ddddecb: Extensions in app-config now always affect ordering. Previously, only when enabling disabled extensions did they rise to the top.

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.7-next.2
  - @backstage/frontend-plugin-api@0.6.5-next.1

## 0.6.5-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.6-next.1
  - @backstage/frontend-plugin-api@0.6.5-next.1

## 0.6.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.5.4-next.0
  - @backstage/core-components@0.14.5-next.0
  - @backstage/config@1.2.0
  - @backstage/core-app-api@1.12.4
  - @backstage/core-plugin-api@1.9.2
  - @backstage/errors@1.2.4
  - @backstage/frontend-plugin-api@0.6.5-next.0
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.8

## 0.6.4

### Patch Changes

- 83f24f6: add `@backstage/no-top-level-material-ui-4-imports` lint rule
- c884b9a: The app is now aware of if it is being served from the `app-backend` with a separate public and protected bundles. When in protected mode the app will now continuously refresh the session cookie, as well as clear the cookie if the user signs out.
- 7ef7cc8: Fix duplicated subpath on routes resolved by the `useRouteRef` hook.
- abfbcfc: Updated dependency `@testing-library/react` to `^15.0.0`.
- Updated dependencies
  - @backstage/core-components@0.14.4
  - @backstage/core-app-api@1.12.4
  - @backstage/core-plugin-api@1.9.2
  - @backstage/frontend-plugin-api@0.6.4
  - @backstage/theme@0.5.3
  - @backstage/version-bridge@1.0.8
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1

## 0.6.4-next.1

### Patch Changes

- c884b9a: The app is now aware of if it is being served from the `app-backend` with a separate public and protected bundles. When in protected mode the app will now continuously refresh the session cookie, as well as clear the cookie if the user signs out.
- Updated dependencies
  - @backstage/core-app-api@1.12.4-next.0
  - @backstage/frontend-plugin-api@0.6.4-next.1
  - @backstage/config@1.2.0
  - @backstage/core-components@0.14.4-next.0
  - @backstage/core-plugin-api@1.9.1
  - @backstage/errors@1.2.4
  - @backstage/theme@0.5.2
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.7

## 0.6.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.4-next.0
  - @backstage/config@1.2.0
  - @backstage/core-app-api@1.12.3
  - @backstage/core-plugin-api@1.9.1
  - @backstage/errors@1.2.4
  - @backstage/frontend-plugin-api@0.6.4-next.0
  - @backstage/theme@0.5.2
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.7

## 0.6.3

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.3
  - @backstage/core-app-api@1.12.3
  - @backstage/frontend-plugin-api@0.6.3
  - @backstage/core-plugin-api@1.9.1
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/theme@0.5.2
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.7

## 0.6.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.2
  - @backstage/core-app-api@1.12.2
  - @backstage/frontend-plugin-api@0.6.2
  - @backstage/core-plugin-api@1.9.1
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/theme@0.5.2
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.7

## 0.6.1

### Patch Changes

- 48d6628: Add `loadingComponent` parameter to `createApp()`
- Updated dependencies
  - @backstage/config@1.2.0
  - @backstage/core-components@0.14.1
  - @backstage/errors@1.2.4
  - @backstage/theme@0.5.2
  - @backstage/core-app-api@1.12.1
  - @backstage/core-plugin-api@1.9.1
  - @backstage/frontend-plugin-api@0.6.1
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.7

## 0.6.1-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.1-next.2
  - @backstage/frontend-plugin-api@0.6.1-next.2
  - @backstage/config@1.2.0-next.1
  - @backstage/core-app-api@1.12.1-next.1
  - @backstage/core-plugin-api@1.9.1-next.1
  - @backstage/errors@1.2.4-next.0
  - @backstage/theme@0.5.2-next.0
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.7

## 0.6.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/config@1.2.0-next.1
  - @backstage/core-components@0.14.1-next.1
  - @backstage/core-app-api@1.12.1-next.1
  - @backstage/core-plugin-api@1.9.1-next.1
  - @backstage/frontend-plugin-api@0.6.1-next.1
  - @backstage/errors@1.2.4-next.0
  - @backstage/theme@0.5.2-next.0
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.7

## 0.6.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.4-next.0
  - @backstage/theme@0.5.2-next.0
  - @backstage/core-components@0.14.1-next.0
  - @backstage/config@1.1.2-next.0
  - @backstage/core-plugin-api@1.9.1-next.0
  - @backstage/frontend-plugin-api@0.6.1-next.0
  - @backstage/core-app-api@1.12.1-next.0
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.7

## 0.6.0

### Minor Changes

- bdf4a8e: **BREAKING**: Removed the experimental `createExtensionTree` API.
- 86346c2: **BREAKING**: The `app.routes.bindings` app-config mapping has been simplified. You now only need to specify the plugin ID and route ID on both sides of the mapping.

  Old form:

  ```yaml
  app:
    routes:
      bindings:
        plugin.catalog.externalRoutes.viewTechDoc: plugin.techdocs.routes.docRoot
        plugin.catalog.externalRoutes.createComponent: plugin.catalog-import.routes.importPage
  ```

  New form:

  ```yaml
  app:
    routes:
      bindings:
        catalog.viewTechDoc: techdocs.docRoot
        catalog.createComponent: catalog-import.importPage
  ```

### Patch Changes

- 42ebf27: Added `IconsApi` implementation and the ability to configure icons through the `icons` option for `createApp` and `createSpecializedApp`. This is not a long-term solution as icons should be installable via extensions instead. This is just a stop-gap to make sure there is feature parity with the existing frontend system.
- bc621aa: Updates to use the new `RouteResolutionsApi`.
- e586f79: Wrap the root element with the analytics context to ensure it always exists for all extensions.
- 8fe56a8: Widen `@types/react` dependency range to include version 18.
- 8472188: Added or fixed the `repository` field in `package.json`.
- e0a4dd1: Improved the error message when data input/output shapes do not match
- fb9b5e7: The default `ComponentsApi` implementation now uses the `ComponentRef` ID as the component key, rather than the reference instance. This fixes a bug where duplicate installations of `@backstage/frontend-plugin-api` would break the app.
- 46b63de: Allow external route refs in the new system to have a `defaultTarget` pointing to a route that it'll resolve to by default if no explicit bindings were made by the adopter.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.0
  - @backstage/core-components@0.14.0
  - @backstage/core-app-api@1.12.0
  - @backstage/theme@0.5.1
  - @backstage/core-plugin-api@1.9.0
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.7

## 0.6.0-next.3

### Patch Changes

- 8472188: Added or fixed the `repository` field in `package.json`.
- Updated dependencies
  - @backstage/theme@0.5.1-next.1
  - @backstage/core-components@0.14.0-next.2
  - @backstage/config@1.1.1
  - @backstage/core-app-api@1.12.0-next.1
  - @backstage/core-plugin-api@1.9.0-next.1
  - @backstage/errors@1.2.3
  - @backstage/frontend-plugin-api@0.6.0-next.3
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.7

## 0.6.0-next.2

### Patch Changes

- 8fe56a8: Widen `@types/react` dependency range to include version 18.
- Updated dependencies
  - @backstage/core-components@0.14.0-next.1
  - @backstage/core-app-api@1.12.0-next.1
  - @backstage/core-plugin-api@1.9.0-next.1
  - @backstage/frontend-plugin-api@0.6.0-next.2
  - @backstage/theme@0.5.1-next.0
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.7

## 0.6.0-next.1

### Minor Changes

- bdf4a8e: **BREAKING**: Removed the experimental `createExtensionTree` API.

### Patch Changes

- bc621aa: Updates to use the new `RouteResolutionsApi`.
- e586f79: Wrap the root element with the analytics context to ensure it always exists for all extensions.
- fb9b5e7: The default `ComponentsApi` implementation now uses the `ComponentRef` ID as the component key, rather than the reference instance. This fixes a bug where duplicate installations of `@backstage/frontend-plugin-api` would break the app.
- 46b63de: Allow external route refs in the new system to have a `defaultTarget` pointing to a route that it'll resolve to by default if no explicit bindings were made by the adopter.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.6.0-next.1
  - @backstage/core-components@0.14.0-next.0
  - @backstage/core-plugin-api@1.8.3-next.0
  - @backstage/core-app-api@1.11.4-next.0
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3
  - @backstage/theme@0.5.0
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.7

## 0.6.0-next.0

### Minor Changes

- 86346c2: **BREAKING**: The `app.routes.bindings` app-config mapping has been simplified. You now only need to specify the plugin ID and route ID on both sides of the mapping.

  Old form:

  ```yaml
  app:
    routes:
      bindings:
        plugin.catalog.externalRoutes.viewTechDoc: plugin.techdocs.routes.docRoot
        plugin.catalog.externalRoutes.createComponent: plugin.catalog-import.routes.importPage
  ```

  New form:

  ```yaml
  app:
    routes:
      bindings:
        catalog.viewTechDoc: techdocs.docRoot
        catalog.createComponent: catalog-import.importPage
  ```

### Patch Changes

- 42ebf27: Added `IconsApi` implementation and the ability to configure icons through the `icons` option for `createApp` and `createSpecializedApp`. This is not a long-term solution as icons should be installable via extensions instead. This is just a stop-gap to make sure there is feature parity with the existing frontend system.
- e0a4dd1: Improved the error message when data input/output shapes do not match
- Updated dependencies
  - @backstage/frontend-plugin-api@0.5.1-next.0
  - @backstage/core-components@0.13.10
  - @backstage/config@1.1.1
  - @backstage/core-app-api@1.11.3
  - @backstage/core-plugin-api@1.8.2
  - @backstage/errors@1.2.3
  - @backstage/theme@0.5.0
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.7

## 0.5.0

### Minor Changes

- d4149bf: **BREAKING**: Renamed the `app/router` extension to `app/root`.
- 074dfe3: Attaching extensions to an input that does not exist is now a warning rather than an error.

### Patch Changes

- 7d63b32: Accepts sub route refs on the new `createPlugin` routes map.
- 516fd3e: Updated README to reflect release status
- c97fa1c: Added `elements`, `wrappers`, and `router` inputs to `app/root`, that let you add things to the root of the React tree above the layout. You can use the `createAppRootElementExtension`, `createAppRootWrapperExtension`, and `createRouterExtension` extension creator, respectively, to conveniently create such extensions. These are all optional, and if you do not supply a router a default one will be used (`BrowserRouter` in regular runs, `MemoryRouter` in tests/CI).
- 5fe6600: add oauth dialog and alert display to the root elements
- Updated dependencies
  - @backstage/frontend-plugin-api@0.5.0
  - @backstage/core-components@0.13.10
  - @backstage/core-plugin-api@1.8.2
  - @backstage/config@1.1.1
  - @backstage/core-app-api@1.11.3
  - @backstage/errors@1.2.3
  - @backstage/theme@0.5.0
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.7

## 0.4.1-next.2

### Patch Changes

- 516fd3e: Updated README to reflect release status
- Updated dependencies
  - @backstage/frontend-plugin-api@0.4.1-next.2

## 0.4.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.8.2-next.0
  - @backstage/core-components@0.13.10-next.1
  - @backstage/core-app-api@1.11.3-next.0
  - @backstage/frontend-plugin-api@0.4.1-next.1
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3
  - @backstage/theme@0.5.0
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.7

## 0.4.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.10-next.0
  - @backstage/frontend-plugin-api@0.4.1-next.0
  - @backstage/config@1.1.1
  - @backstage/core-app-api@1.11.2
  - @backstage/core-plugin-api@1.8.1
  - @backstage/errors@1.2.3
  - @backstage/theme@0.5.0
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.7

## 0.4.0

### Minor Changes

- e539735: Updated core extension structure to make space for the sign-in page by adding `core.router`.
- 44735df: Removed `featureLoader` from `createApp`, `features` instead accepts both `FrontendFeature` and `CreateAppFeatureLoader`
- af7bc3e: Switched all core extensions to instead use the namespace `'app'`.
- ea06590: The app no longer provides the `AppContext` from `@backstage/core-plugin-api`. Components that require this context to be available should use the `compatWrapper` helper from `@backstage/core-compat-api`.

### Patch Changes

- 5eb6b8a: Added the nav logo extension for customization of sidebar logo
- aeb8008: Add support for translation extensions.
- 1f12fb7: Create a core components extension that allows adopters to override core app components such as `Progress`, `BootErrorPage`, `NotFoundErrorPage` and `ErrorBoundaryFallback`.
- a379243: Leverage the new `FrontendFeature` type to simplify interfaces
- 60d6eb5: Removed `@backstage/plugin-graphiql` dependency.
- b7adf24: Use the new plugin type for error boundary components.
- 5970928: Collect and register feature flags from plugins and extension overrides.
- 9ad4039: Bringing over apis from core-plugin-api
- 8f5d6c1: Updates to match the new extension input wrapping.
- c35036b: A `configLoader` passed to `createApp` now returns an object, to make room for future expansion
- f27ee7d: Migrate analytics route tracker component.
- b8cb780: Added `createSpecializedApp`, which is a synchronous version of `createApp` where config and features already need to be loaded.
- c36e0b9: Renamed `AppRouteBinder` to `CreateAppRouteBinder`
- cb4197a: Forward ` node`` instead of  `extensionId` to resolved extension inputs.
- 8837a96: Updates to match the introduction of `ExtensionDefinition` and new extension ID naming patterns.
- a5a0473: Updates to provide `node` to extension factories instead of `id` and `source`.
- 5cdf2b3: Updated usage of `Extension` and `ExtensionDefinition` as they are now opaque.
- f9ef632: Updates to match the new `coreExtensionData` structure.
- f1183b7: Renamed the `component` option of `createComponentExtension` to `loader`.
- Updated dependencies
  - @backstage/core-plugin-api@1.8.1
  - @backstage/frontend-plugin-api@0.4.0
  - @backstage/core-components@0.13.9
  - @backstage/theme@0.5.0
  - @backstage/core-app-api@1.11.2
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.7

## 0.4.0-next.3

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.9-next.3
  - @backstage/config@1.1.1
  - @backstage/core-app-api@1.11.2-next.1
  - @backstage/core-plugin-api@1.8.1-next.1
  - @backstage/frontend-plugin-api@0.4.0-next.3
  - @backstage/theme@0.5.0-next.1
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.7

## 0.4.0-next.2

### Minor Changes

- ea06590: The app no longer provides the `AppContext` from `@backstage/core-plugin-api`. Components that require this context to be available should use the `compatWrapper` helper from `@backstage/core-compat-api`.

### Patch Changes

- aeb8008: Add support for translation extensions.
- b7adf24: Use the new plugin type for error boundary components.
- 8f5d6c1: Updates to match the new extension input wrapping.
- cb4197a: Forward ` node`` instead of  `extensionId` to resolved extension inputs.
- 8837a96: Updates to match the introduction of `ExtensionDefinition` and new extension ID naming patterns.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.4.0-next.2
  - @backstage/theme@0.5.0-next.1
  - @backstage/config@1.1.1
  - @backstage/core-app-api@1.11.2-next.1
  - @backstage/core-components@0.13.9-next.2
  - @backstage/core-plugin-api@1.8.1-next.1
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.7

## 0.4.0-next.1

### Minor Changes

- e539735435: Updated core extension structure to make space for the sign-in page by adding `core.router`.

### Patch Changes

- 5eb6b8a7bc: Added the nav logo extension for customization of sidebar logo
- 1f12fb762c: Create a core components extension that allows adopters to override core app components such as `Progress`, `BootErrorPage`, `NotFoundErrorPage` and `ErrorBoundaryFallback`.
- 59709286b3: Collect and register feature flags from plugins and extension overrides.
- f27ee7d937: Migrate analytics route tracker component.
- a5a04739e1: Updates to provide `node` to extension factories instead of `id` and `source`.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.4.0-next.1
  - @backstage/core-components@0.13.9-next.1
  - @backstage/core-plugin-api@1.8.1-next.1
  - @backstage/core-app-api@1.11.2-next.1
  - @backstage/config@1.1.1
  - @backstage/theme@0.5.0-next.0
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.7

## 0.3.1-next.0

### Patch Changes

- 60d6eb544e: Removed `@backstage/plugin-graphiql` dependency.
- 9ad4039efa: Bringing over apis from core-plugin-api
- b8cb7804c8: Added `createSpecializedApp`, which is a synchronous version of `createApp` where config and features already need to be loaded.
- Updated dependencies
  - @backstage/core-plugin-api@1.8.1-next.0
  - @backstage/core-components@0.13.9-next.0
  - @backstage/theme@0.5.0-next.0
  - @backstage/frontend-plugin-api@0.3.1-next.0
  - @backstage/core-app-api@1.11.2-next.0
  - @backstage/config@1.1.1
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.7

## 0.3.0

### Minor Changes

- 68fc9dc60e: Added the ability to configure bound routes through `app.routes.bindings`. The routing system used by `createApp` has been replaced by one that only supports route refs of the new format from `@backstage/frontend-plugin-api`. The requirement for route refs to have the same ID as their associated extension has been removed.

### Patch Changes

- e28d379e32: Refactor internal extension instance system into an app graph.
- fdc348d5d3: The options parameter of `createApp` is now optional.
- 6c2b872153: Add official support for React 18.
- dc613f9bcf: Updated `app.extensions` configuration schema.
- 733bd95746: Implement new `AppTreeApi`
- 685a4c8901: Installed features are now deduplicated both by reference and ID when available. Features passed to `createApp` now override both discovered and loaded features.
- fa28d4e6df: No longer throw error on invalid input if the child is disabled.
- bb98953cb9: Register default implementation for the `Translation API` on the new `createApp`.
- fe6d09953d: Fix for app node output IDs not being serialized correctly.
- 77f009b35d: Internal updates to match changes in the experimental `@backstage/frontend-plugin-api`.
- 4d6fa921db: Internal refactor to rename the app graph to app tree
- Updated dependencies
  - @backstage/core-components@0.13.8
  - @backstage/frontend-plugin-api@0.3.0
  - @backstage/plugin-graphiql@0.3.0
  - @backstage/core-plugin-api@1.8.0
  - @backstage/version-bridge@1.0.7
  - @backstage/core-app-api@1.11.1
  - @backstage/theme@0.4.4
  - @backstage/config@1.1.1
  - @backstage/types@1.1.1

## 0.3.0-next.2

### Patch Changes

- [#20999](https://github.com/backstage/backstage/pull/20999) [`fdc348d5d3`](https://github.com/backstage/backstage/commit/fdc348d5d30a98b52d8a756daba29d616418da93) Thanks [@Rugvip](https://github.com/Rugvip)! - The options parameter of `createApp` is now optional.

- [#20888](https://github.com/backstage/backstage/pull/20888) [`733bd95746`](https://github.com/backstage/backstage/commit/733bd95746b99ad8cdb4a7b87e8dc3e16d3b764a) Thanks [@Rugvip](https://github.com/Rugvip)! - Implement new `AppTreeApi`

- [#20999](https://github.com/backstage/backstage/pull/20999) [`fa28d4e6df`](https://github.com/backstage/backstage/commit/fa28d4e6dfcbee2bc8695b7b24289a401df96acd) Thanks [@Rugvip](https://github.com/Rugvip)! - No longer throw error on invalid input if the child is disabled.

- Updated dependencies
  - @backstage/core-components@0.13.8-next.2
  - @backstage/frontend-plugin-api@0.3.0-next.2
  - @backstage/plugin-graphiql@0.3.0-next.2

## 0.3.0-next.1

### Patch Changes

- fe6d09953d: Fix for app node output IDs not being serialized correctly.
- 77f009b35d: Internal updates to match changes in the experimental `@backstage/frontend-plugin-api`.
- 4d6fa921db: Internal refactor to rename the app graph to app tree
- Updated dependencies
  - @backstage/frontend-plugin-api@0.3.0-next.1
  - @backstage/plugin-graphiql@0.3.0-next.1
  - @backstage/core-components@0.13.8-next.1
  - @backstage/config@1.1.1
  - @backstage/core-app-api@1.11.1-next.0
  - @backstage/core-plugin-api@1.8.0-next.0
  - @backstage/theme@0.4.4-next.0
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.7-next.0

## 0.3.0-next.0

### Minor Changes

- 68fc9dc60e: Added the ability to configure bound routes through `app.routes.bindings`. The routing system used by `createApp` has been replaced by one that only supports route refs of the new format from `@backstage/frontend-plugin-api`. The requirement for route refs to have the same ID as their associated extension has been removed.

### Patch Changes

- e28d379e32: Refactor internal extension instance system into an app graph.
- 6c2b872153: Add official support for React 18.
- dc613f9bcf: Updated `app.extensions` configuration schema.
- 685a4c8901: Installed features are now deduplicated both by reference and ID when available. Features passed to `createApp` now override both discovered and loaded features.
- bb98953cb9: Register default implementation for the `Translation API` on the new `createApp`.
- Updated dependencies
  - @backstage/core-components@0.13.7-next.0
  - @backstage/frontend-plugin-api@0.3.0-next.0
  - @backstage/plugin-graphiql@0.3.0-next.0
  - @backstage/core-plugin-api@1.8.0-next.0
  - @backstage/version-bridge@1.0.7-next.0
  - @backstage/core-app-api@1.11.1-next.0
  - @backstage/theme@0.4.4-next.0
  - @backstage/config@1.1.1
  - @backstage/types@1.1.1

## 0.2.0

### Minor Changes

- 4461d87d5a: Removed support for the new `useRouteRef`.
- 9d03dfe5e3: The `createApp` config option has been replaced by a new `configLoader` option. There is now also a `pluginLoader` option that can be used to dynamically load plugins into the app.
- d7c5d80c57: The hidden `'root'` extension has been removed and has instead been made an input of the `'core'` extension. The checks for rejecting configuration of the `'root'` extension to rejects configuration of the `'core'` extension instead.
- d920b8c343: Added support for installing `ExtensionOverrides` via `createApp` options. As part of this change the `plugins` option has been renamed to `features`, and the `pluginLoader` has been renamed to `featureLoader`.

### Patch Changes

- 322bbcae24: Internal update for removal of experimental plugin configuration API.
- f78ac58f88: Filters for discovered packages are now also applied at runtime. This makes it possible to disable packages through the `app.experimental.packages` config at runtime.
- 68ffb9e67d: The app will now reject any extensions that attach to nonexistent inputs.
- 5072824817: Implement `toString()` and `toJSON()` for extension instances.
- 1e60a9c3a5: Fixed an issue preventing the routing system to match subroutes
- 52366db5b3: Make themes configurable through extensions, and switched default themes to use extensions instead.
- 2ecd33618a: Added the `bindRoutes` option to `createApp`.
- e5a2956dd2: Register default api implementations when creating declarative integrated apps.
- 9a1fce352e: Updated dependency `@testing-library/jest-dom` to `^6.0.0`.
- 06432f900c: Updates for `at` -> `attachTo` refactor.
- 1718ec75b7: Added support for the existing routing system.
- 66d51a4827: Prevents root extension override and duplicated plugin extensions.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.2.0
  - @backstage/core-app-api@1.11.0
  - @backstage/core-plugin-api@1.7.0
  - @backstage/core-components@0.13.6
  - @backstage/plugin-graphiql@0.2.55
  - @backstage/version-bridge@1.0.6
  - @backstage/theme@0.4.3
  - @backstage/config@1.1.1
  - @backstage/types@1.1.1

## 0.2.0-next.2

### Minor Changes

- 4461d87d5a: Removed support for the new `useRouteRef`.

### Patch Changes

- 5072824817: Implement `toString()` and `toJSON()` for extension instances.
- 06432f900c: Updates for `at` -> `attachTo` refactor.
- 1718ec75b7: Added support for the existing routing system.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.2.0-next.2
  - @backstage/core-app-api@1.11.0-next.2
  - @backstage/core-components@0.13.6-next.2
  - @backstage/core-plugin-api@1.7.0-next.1
  - @backstage/plugin-graphiql@0.2.55-next.2
  - @backstage/theme@0.4.3-next.0
  - @backstage/config@1.1.1-next.0
  - @backstage/types@1.1.1
  - @backstage/version-bridge@1.0.5

## 0.2.0-next.1

### Patch Changes

- 52366db5b3: Make themes configurable through extensions, and switched default themes to use extensions instead.
- e5a2956dd2: Register default api implementations when creating declarative integrated apps.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.1.1-next.1
  - @backstage/core-components@0.13.6-next.1
  - @backstage/core-app-api@1.10.1-next.1
  - @backstage/plugin-graphiql@0.2.55-next.1
  - @backstage/core-plugin-api@1.7.0-next.0
  - @backstage/config@1.1.0
  - @backstage/theme@0.4.2
  - @backstage/types@1.1.1

## 0.2.0-next.0

### Minor Changes

- 9d03dfe5e3: The `createApp` config option has been replaced by a new `configLoader` option. There is now also a `pluginLoader` option that can be used to dynamically load plugins into the app.

### Patch Changes

- 322bbcae24: Internal update for removal of experimental plugin configuration API.
- 66d51a4827: Prevents root extension override and duplicated plugin extensions.
- Updated dependencies
  - @backstage/core-plugin-api@1.7.0-next.0
  - @backstage/core-components@0.13.6-next.0
  - @backstage/frontend-plugin-api@0.1.1-next.0
  - @backstage/config@1.1.0
  - @backstage/core-app-api@1.10.1-next.0
  - @backstage/plugin-graphiql@0.2.55-next.0
  - @backstage/types@1.1.1

## 0.1.0

### Minor Changes

- 628ca7e458e4: Initial release

### Patch Changes

- Updated dependencies
  - @backstage/plugin-graphiql@0.2.54
  - @backstage/frontend-plugin-api@0.1.0
  - @backstage/core-components@0.13.5
  - @backstage/config@1.1.0
  - @backstage/core-app-api@1.10.0
  - @backstage/core-plugin-api@1.6.0
  - @backstage/types@1.1.1

## 0.1.0-next.0

### Minor Changes

- 628ca7e458e4: Initial release

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.1.0-next.0
  - @backstage/plugin-graphiql@0.2.54-next.3
  - @backstage/config@1.1.0-next.2
  - @backstage/core-app-api@1.10.0-next.3
  - @backstage/core-components@0.13.5-next.3
  - @backstage/core-plugin-api@1.6.0-next.3
  - @backstage/types@1.1.1-next.0

## 0.0.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.6.0-next.2
  - @backstage/plugin-graphiql@0.2.54-next.2
  - @backstage/config@1.1.0-next.1
  - @backstage/frontend-plugin-api@0.0.1-next.0
  - @backstage/types@1.1.0

## 0.0.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config@1.1.0-next.0
  - @backstage/plugin-graphiql@0.2.54-next.1
  - @backstage/frontend-plugin-api@0.0.0
  - @backstage/types@1.1.0
