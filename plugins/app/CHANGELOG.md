# @backstage/plugin-app

## 0.6.3-next.2

### Patch Changes

- 79577ca: Toasts now use the public Backstage UI `BgReset` component to keep their background neutral regardless of where they are rendered.
- 53108fe: Prepared the published types for the React 19 type definitions. React 19 itself is not supported yet.
- 99da640: Translated navigation and tab labels now honor `defaultLanguageOverride` on translation tuples when English (`en`) is selected. Configured titles from older plugins continue to work.
- Updated dependencies
  - @backstage/core-components@0.18.18-next.2
  - @backstage/frontend-plugin-api@1.2.0-next.1
  - @backstage/ui@0.20.2-next.2
  - @backstage/core-plugin-api@1.13.2-next.1
  - @backstage/plugin-app-react@0.3.2-next.1
  - @backstage/plugin-auth-react@0.1.35-next.2
  - @backstage/plugin-permission-react@0.5.9-next.1
  - @backstage/theme@0.7.6-next.0
  - @backstage/integration-react@1.3.2-next.1

## 0.6.3-next.1

### Patch Changes

- e5d2409: The default loading indicator in the new frontend system now uses Backstage UI theme colors and respects reduced motion preferences.
- e6e2091: Added `lodash` to the dependencies. Both packages include code from other packages in their build output, and that code imports `lodash`, which package managers that don't hoist dependencies, such as pnpm with `hoist: false`, could not resolve.
- 1020006: Updated to use the shared opaque type helper in `@backstage/types`. Existing type identifiers and supported versions are unchanged.
- a9b5fb5: The default guest sign-in page now uses Backstage UI. Move any `signIn.*` translation overrides from the `core-components` namespace to `auth-react` using `authReactTranslationRef` from `@backstage/plugin-auth-react`.
- Updated dependencies
  - @backstage/ui@0.20.2-next.1
  - @backstage/core-components@0.18.18-next.1
  - @backstage/plugin-auth-react@0.1.35-next.1
  - @backstage/frontend-plugin-api@1.1.1-next.0
  - @backstage/types@1.3.0-next.0
  - @backstage/core-plugin-api@1.13.2-next.0
  - @backstage/integration-react@1.3.2-next.0
  - @backstage/plugin-app-react@0.3.2-next.0
  - @backstage/config@1.3.13-next.0
  - @backstage/errors@1.4.2-next.0
  - @backstage/filter-predicates@0.2.3-next.0
  - @backstage/plugin-permission-react@0.5.9-next.0

## 0.6.3-next.0

### Patch Changes

- d0f35db: Fixed a bug where the first `dialog.update()` call on a dialog opened with JSX could reset form values and keyboard focus.
- 6681a4c: The default 404 page now uses Backstage UI. Users can go back to the previous page or follow the support link configured in `app.support.url`.

  To customize the page text, use the `notFound.*` keys in the `app` translation namespace. Overrides for `errorPage.*` in `core-components` no longer apply to this page.

- 155f36a: The OAuth login dialog now uses Backstage UI and the Dialog API. Only the most recent dialog in the stack is rendered. The login dialog retains pending sign-ins and errors while another dialog is open, and disables login buttons during sign-in. After rejecting all requests, you can start a new login even if the previous sign-in popup is still open.
- e0e958c: Updated dependency `react-aria-components` to `~1.22.0`.
- Updated dependencies
  - @backstage/core-components@0.18.18-next.0
  - @backstage/ui@0.20.2-next.0

## 0.6.2

### Patch Changes

- ac76a9a: Fixed configured page and sub-page titles being ignored when English (`en`) is selected. Other languages continue to use translations and their usual fallbacks.
- 96b9610: Declared runtime dependencies that were only available through hoisting, so these packages work with package managers that don't hoist dependencies, such as pnpm: `@remix-run/router` in `@backstage/plugin-app`, and `@babel/runtime`, `@codemirror/state` and `@codemirror/theme-one-dark` in `@backstage/plugin-scaffolder`, which `@uiw/react-codemirror` needs.
- c046db6: The legacy React Aria router bridge now leaves absolute and protocol-relative link URLs to the browser instead of passing them to React Router's `navigate`. React Aria client-navigates same-origin absolute URLs, and since React Router 6.30.5 those resolved to broken in-app paths such as `/https:/example.com/page`.
- 3ab90f0: The built-in default icons no longer trigger the warning about icons registered as `IconComponent`. The warning now only lists icons from icon bundles.
- 093ceb5: Fixed the app remounting when it is finalized after sign-in. App root wrappers and everything below them mounted twice, so their effects, such as data fetching, ran twice during startup.
- e2378df: Updated dependency `i18next` to `^26.0.0`.
- 3dd223d: Removed unused runtime dependencies.
- Updated dependencies
  - @backstage/core-components@0.18.17
  - @backstage/ui@0.20.1
  - @backstage/frontend-plugin-api@1.1.0
  - @backstage/integration-react@1.3.1
  - @backstage/theme@0.7.5
  - @backstage/filter-predicates@0.2.2
  - @backstage/plugin-permission-react@0.5.8
  - @backstage/config@1.3.12
  - @backstage/errors@1.4.1
  - @backstage/types@1.2.3
  - @backstage/core-plugin-api@1.13.1
  - @backstage/plugin-app-react@0.3.1

## 0.6.2-next.2

### Patch Changes

- 96b9610: Declared runtime dependencies that were only available through hoisting, so these packages work with package managers that don't hoist dependencies, such as pnpm: `@remix-run/router` in `@backstage/plugin-app`, and `@babel/runtime`, `@codemirror/state` and `@codemirror/theme-one-dark` in `@backstage/plugin-scaffolder`, which `@uiw/react-codemirror` needs.
- 093ceb5: Fixed the app remounting when it is finalized after sign-in. App root wrappers and everything below them mounted twice, so their effects, such as data fetching, ran twice during startup.
- Updated dependencies
  - @backstage/core-components@0.18.17-next.2
  - @backstage/integration-react@1.3.1-next.2
  - @backstage/theme@0.7.5-next.0
  - @backstage/plugin-permission-react@0.5.8-next.1

## 0.6.2-next.1

### Patch Changes

- c046db6: The legacy React Aria router bridge now leaves absolute and protocol-relative link URLs to the browser instead of passing them to React Router's `navigate`. React Aria client-navigates same-origin absolute URLs, and since React Router 6.30.5 those resolved to broken in-app paths such as `/https:/example.com/page`.
- Updated dependencies
  - @backstage/core-components@0.18.17-next.1
  - @backstage/frontend-plugin-api@1.1.0-next.0
  - @backstage/ui@0.20.1-next.0
  - @backstage/integration-react@1.3.1-next.1
  - @backstage/core-plugin-api@1.13.1-next.0
  - @backstage/plugin-app-react@0.3.1-next.0
  - @backstage/plugin-permission-react@0.5.8-next.0

## 0.6.2-next.0

### Patch Changes

- Bumped version to account for a patch release.

## 0.6.1-next.0

### Patch Changes

- 3ab90f0: The built-in default icons no longer trigger the warning about icons registered as `IconComponent`. The warning now only lists icons from icon bundles.
- e2378df: Updated dependency `i18next` to `^26.0.0`.
- Updated dependencies
  - @backstage/core-components@0.18.17-next.0
  - @backstage/integration-react@1.3.1-next.0

## 0.6.0

### Minor Changes

- f9f794b: **BREAKING**: Icon bundles created with `IconBundleBlueprint` now accept only icon elements. Replace component values such as `icons: { user: MyIcon }` with `icons: { user: <MyIcon /> }`. For Material UI icons, use `<MyIcon fontSize="inherit" />`. Icons supplied through `convertLegacyAppOptions` continue to accept components and are converted automatically.
- cedb355: The deprecated `DialogApi.show` and `DialogApi.showModal` methods now throw errors. Use `DialogApi.open` and provide your own dialog surface and dismissal handling.

  Added support for the new icons API while preserving `IconsApi.getIcon` for older plugins.

- 86681bf: Removed the ignored `anchorOrigin` option from the built-in alert display extension and toast display props. Remove this option from your extension configuration. Toasts continue to appear at the bottom center of the screen.
- df2bcee: Pages and sub-pages now share app-owned navigation and can use different routing libraries, with implicit React Router v6 compatibility for existing pages. **BREAKING**: Removed the `router` input from `app/root`; remove root router extensions, move global providers to `AppRootWrapperBlueprint`, and use page adapters where needed. See the [1.57 migration notes](https://backstage.io/docs/frontend-system/architecture/migrations#157) for detailed migration steps.
- 24bde66: Custom navigation components now receive `navItems` without the deprecated flat `items` collection.

### Patch Changes

- 9bac36e: Fixed the app remounting during finalization when root elements are added, for example ones deferred with an `if` predicate. Root elements are now keyed by their extension ID and rendered in a single fixed position, so adding one no longer moves the rest of the app in the React tree.
- edf309d: Ensure dismissed toasts are marked as closed in `ToastApiForwarder` so they are not replayed when `ToastDisplay` remounts (such as during theme changes).
- e55a4a8: Updated plugin identity handling to use `pluginId`, while preserving support for older plugin instances that only expose `id`.
- 4bbc7a9: Removed explicit support for React 17: the peer dependency range for `react`, `react-dom` and `@types/react` is now `^18.0.0`. React 17 is no longer tested or guaranteed to work, although it may continue to work in some cases. See the [migration guide](https://backstage.io/docs/frontend-system/architecture/migrations#157).
- 9d0a31b: Removed an unused `use-sync-external-store` dependency, which is no longer needed now that React 18 is the minimum supported version.
- ff23578: Added support for translated titles in navigation, page headers, tabs, and breadcrumbs.
- 8f36712: Updated the app runtime to use the analytics implementation APIs from `@backstage/plugin-app-react`.
- Updated dependencies
  - @backstage/frontend-plugin-api@1.0.0
  - @backstage/core-plugin-api@1.13.0
  - @backstage/plugin-app-react@0.3.0
  - @backstage/core-components@0.18.16
  - @backstage/errors@1.4.0
  - @backstage/ui@0.20.0
  - @backstage/integration-react@1.3.0
  - @backstage/plugin-permission-react@0.5.7
  - @backstage/theme@0.7.4
  - @backstage/version-bridge@1.1.0
  - @backstage/config@1.3.11
  - @backstage/filter-predicates@0.2.1

## 0.6.0-next.2

### Minor Changes

- df2bcee: Pages and sub-pages now share app-owned navigation and can use different routing libraries, with implicit React Router v6 compatibility for existing pages. **BREAKING**: Removed the `router` input from `app/root`; remove root router extensions, move global providers to `AppRootWrapperBlueprint`, and use page adapters where needed. See the [1.57 migration notes](https://backstage.io/docs/frontend-system/architecture/migrations#157) for detailed migration steps.

### Patch Changes

- 9bac36e: Fixed the app remounting during finalization when root elements are added, for example ones deferred with an `if` predicate. Root elements are now keyed by their extension ID and rendered in a single fixed position, so adding one no longer moves the rest of the app in the React tree.
- Updated dependencies
  - @backstage/core-components@0.18.16-next.1
  - @backstage/ui@0.20.0-next.0
  - @backstage/frontend-plugin-api@0.19.0-next.2
  - @backstage/plugin-app-react@0.3.0-next.2
  - @backstage/config@1.3.11-next.0
  - @backstage/core-plugin-api@1.12.12-next.2
  - @backstage/filter-predicates@0.2.1-next.0
  - @backstage/integration-react@1.2.24-next.1
  - @backstage/plugin-permission-react@0.5.7-next.1

## 0.6.0-next.1

### Minor Changes

- cedb355: The deprecated `DialogApi.show` and `DialogApi.showModal` methods now throw errors. Use `DialogApi.open` and provide your own dialog surface and dismissal handling.

  Added support for the new icons API while preserving `IconsApi.getIcon` for older plugins.

- 86681bf: Removed the ignored `anchorOrigin` option from the built-in alert display extension and toast display props. Remove this option from your extension configuration. Toasts continue to appear at the bottom center of the screen.
- 24bde66: Custom navigation components now receive `navItems` without the deprecated flat `items` collection.

### Patch Changes

- e55a4a8: Updated plugin identity handling to use `pluginId`, while preserving support for older plugin instances that only expose `id`.
- 8f36712: Updated the app runtime to use the analytics implementation APIs from `@backstage/plugin-app-react`.
- Updated dependencies
  - @backstage/core-plugin-api@1.12.12-next.1
  - @backstage/frontend-plugin-api@0.19.0-next.1
  - @backstage/plugin-app-react@0.3.0-next.1

## 0.5.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.3-next.0
  - @backstage/core-plugin-api@1.12.12-next.0
  - @backstage/plugin-app-react@0.2.9-next.0
  - @backstage/core-components@0.18.16-next.0
  - @backstage/integration-react@1.2.24-next.0
  - @backstage/plugin-permission-react@0.5.7-next.0

## 0.5.4

### Patch Changes

- 4e7a710: Updated React Aria dependencies to the October 2026 release.
- 8747376: Declared the dependencies of internally bundled code so that the package works with strict `node_modules` layouts, and stopped loading the default API implementations just to install the default icons.
- 1eeab07: Fixed long words in toast titles and descriptions overflowing the notification and overlapping the close button.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.2
  - @backstage/ui@0.19.0
  - @backstage/config@1.3.10
  - @backstage/filter-predicates@0.2.0
  - @backstage/core-components@0.18.15
  - @backstage/core-plugin-api@1.12.11
  - @backstage/integration-react@1.2.23
  - @backstage/plugin-app-react@0.2.8
  - @backstage/plugin-permission-react@0.5.6

## 0.5.4-next.1

### Patch Changes

- 4e7a710: Updated React Aria dependencies to the October 2026 release.
- 1eeab07: Fixed long words in toast titles and descriptions overflowing the notification and overlapping the close button.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.2-next.1
  - @backstage/core-components@0.18.15-next.3
  - @backstage/ui@0.19.0-next.0

## 0.5.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration-react@1.2.23-next.0
  - @backstage/core-components@0.18.15-next.0
  - @backstage/core-plugin-api@1.12.11-next.0
  - @backstage/filter-predicates@0.1.6-next.0
  - @backstage/frontend-plugin-api@0.18.2-next.0
  - @backstage/plugin-permission-react@0.5.6-next.0
  - @backstage/plugin-app-react@0.2.8-next.0

## 0.5.3

### Patch Changes

- d421187: Reduced the initial app bundle size by loading page and optional UI implementations only when their extensions render.
- f914343: Fixed toast text layout when the application does not define a global line height.
- Updated dependencies
  - @backstage/core-components@0.18.14
  - @backstage/ui@0.18.0
  - @backstage/filter-predicates@0.1.5
  - @backstage/frontend-plugin-api@0.18.1
  - @backstage/plugin-app-react@0.2.7
  - @backstage/core-plugin-api@1.12.10
  - @backstage/integration-react@1.2.22
  - @backstage/plugin-permission-react@0.5.5

## 0.5.3-next.1

### Patch Changes

- d421187: Reduced the initial app bundle size by loading page and optional UI implementations only when their extensions render.
- Updated dependencies
  - @backstage/core-components@0.18.14-next.1
  - @backstage/frontend-plugin-api@0.18.1-next.0
  - @backstage/filter-predicates@0.1.5-next.0
  - @backstage/ui@0.18.0-next.1
  - @backstage/integration-react@1.2.22-next.0
  - @backstage/core-plugin-api@1.12.10-next.0
  - @backstage/plugin-app-react@0.2.7-next.0
  - @backstage/plugin-permission-react@0.5.5-next.0

## 0.5.3-next.0

### Patch Changes

- f914343: Fixed toast text layout when the application does not define a global line height.
- Updated dependencies
  - @backstage/ui@0.17.2-next.0
  - @backstage/core-components@0.18.14-next.0

## 0.5.2

### Patch Changes

- 2dd51e6: Fixed config-driven route redirects to preserve the query string and fragment from the original URL. Previously, redirects declared under `app.extensions[].app/routes.config.redirects` silently dropped everything after `?` or `#` in the incoming URL.
- Updated dependencies
  - @backstage/core-components@0.18.13
  - @backstage/core-plugin-api@1.12.9
  - @backstage/ui@0.17.1
  - @backstage/frontend-plugin-api@0.18.0
  - @backstage/plugin-app-react@0.2.6
  - @backstage/integration-react@1.2.21
  - @backstage/plugin-permission-react@0.5.4

## 0.5.2-next.2

### Patch Changes

- 2dd51e6: Fixed config-driven route redirects to preserve the query string and fragment from the original URL. Previously, redirects declared under `app.extensions[].app/routes.config.redirects` silently dropped everything after `?` or `#` in the incoming URL.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.0-next.0
  - @backstage/plugin-app-react@0.2.6-next.0
  - @backstage/core-plugin-api@1.12.9-next.0
  - @backstage/core-components@0.18.13-next.2
  - @backstage/integration-react@1.2.21-next.1
  - @backstage/plugin-permission-react@0.5.4-next.0

## 0.5.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.13-next.1
  - @backstage/integration-react@1.2.21-next.0

## 0.5.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.13-next.0
  - @backstage/ui@0.17.1-next.0

## 0.5.1

### Patch Changes

- a5b2811: Adds `useBreadcrumbEntries` hook, `BreadcrumbEntry` component, and `BreadcrumbsRegistryProvider` for managing breadcrumb trails across the component tree for plugins using new frontend system. Completes wiring so that new frontend system plugin `Pages` and `SubPages` get automatic-population of `PluginHeader` breadcrumbs.

  - The app plugin's `PageLayout` registers a root breadcrumb for each plugin page and passes the breadcrumb trail to `PluginHeader`
  - `PageBlueprint` automatically wraps each sub-page route element with `BreadcrumbEntry`, so sub-pages contribute to the PluginHeader breadcrumb trail without extra wiring.
  - Plugin authors who need breadcrumbs for internal routes within a sub-page can wrap their route content with `BreadcrumbEntry` manually.
    - `plugin-scaffolder` internal routes have been wrapped as an example

- 3ef5974: Added support for wildcard plugin entries in frontend discovery endpoints, matching the backend discovery behavior.
- 6172725: Fixed the default fetch API to support discovery endpoints that only define an internal target.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.3
  - @backstage/ui@0.17.0
  - @backstage/core-components@0.18.12
  - @backstage/filter-predicates@0.1.4
  - @backstage/core-plugin-api@1.12.8
  - @backstage/integration-react@1.2.20
  - @backstage/plugin-app-react@0.2.5
  - @backstage/plugin-permission-react@0.5.3

## 0.5.1-next.1

### Patch Changes

- a5b2811: Adds `useBreadcrumbEntries` hook, `BreadcrumbEntry` component, and `BreadcrumbsRegistryProvider` for managing breadcrumb trails across the component tree for plugins using new frontend system. Completes wiring so that new frontend system plugin `Pages` and `SubPages` get automatic-population of `PluginHeader` breadcrumbs.

  - The app plugin's `PageLayout` registers a root breadcrumb for each plugin page and passes the breadcrumb trail to `PluginHeader`
  - `PageBlueprint` automatically wraps each sub-page route element with `BreadcrumbEntry`, so sub-pages contribute to the PluginHeader breadcrumb trail without extra wiring.
  - Plugin authors who need breadcrumbs for internal routes within a sub-page can wrap their route content with `BreadcrumbEntry` manually.
    - `plugin-scaffolder` internal routes have been wrapped as an example

- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.3-next.1
  - @backstage/ui@0.17.0-next.1

## 0.5.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.17.0-next.0
  - @backstage/filter-predicates@0.1.4-next.0
  - @backstage/frontend-plugin-api@0.17.3-next.0
  - @backstage/core-components@0.18.12-next.0
  - @backstage/core-plugin-api@1.12.8-next.0
  - @backstage/integration-react@1.2.20-next.0
  - @backstage/plugin-app-react@0.2.5-next.0
  - @backstage/plugin-permission-react@0.5.3-next.0

## 0.5.0

### Minor Changes

- 6e5fca3: **BREAKING** Changed the default discovery API implementation to use `FrontendHostDiscovery`, which supports the `discovery.endpoints` configuration for per-plugin endpoint overrides. Note that this will start honoring `discovery.endpoints` (including string `target` values), so if you currently use internal-only targets there, update them to the object form and move the internal URL to `target.internal`, omitting `target.external` (or setting it to a browser-reachable URL) to avoid routing the frontend to internal URLs.

### Patch Changes

- 33d03ed: fix: make Toast text content selectable
- Updated dependencies
  - @backstage/core-components@0.18.11
  - @backstage/frontend-plugin-api@0.17.2
  - @backstage/ui@0.16.0
  - @backstage/core-plugin-api@1.12.7
  - @backstage/integration-react@1.2.19
  - @backstage/plugin-app-react@0.2.4
  - @backstage/plugin-permission-react@0.5.2

## 0.4.7-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.2-next.0
  - @backstage/core-components@0.18.11-next.1
  - @backstage/ui@0.15.1-next.0
  - @backstage/core-plugin-api@1.12.7-next.0
  - @backstage/plugin-app-react@0.2.4-next.0
  - @backstage/integration-react@1.2.19-next.1
  - @backstage/plugin-permission-react@0.5.2-next.0

## 0.4.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.11-next.0
  - @backstage/integration-react@1.2.19-next.0

## 0.4.6

### Patch Changes

- a345820: The `app/routes` redirect config now supports path parameter substitution in the `to` target. Named params (`:userId`) and splat params (`*`) captured by the `from` path are replaced in the `to` string before navigating, making it possible to express redirects like:

  ```yaml
  app:
    extensions:
      - app/routes:
          config:
            redirects:
              - from: /users/:userId
                to: /profile/:userId
              - from: /old-docs
                to: /docs/*
  ```

- d1be10c: Migrated React Aria imports from individual packages (`@react-aria/toast`, `@react-aria/button`, `@react-stately/toast`) to the monopackages (`react-aria`, `react-stately`).
- e2d9831: Tightened React Aria dependency version ranges from `^` to `~` to prevent unintended minor version upgrades.
- f635139: Limited `@remixicon/react` dependency to versions below 4.9.0 due to a license change in that release.
- 2ba8c10: Following the removal of `NavItemBlueprint` in `@backstage/frontend-plugin-api`, the built-in app nav was updated to keep accepting legacy `nav-item` extensions so older plugins continue to work until they migrate.
- cad156e: Replaced old config schema values from existing extensions and blueprints.
- 085133f: The `zod` dependency has been bumped from `^3.25.76 || ^4.0.0` to `^4.0.0`, since `configSchema` requires the full Zod v4 package for JSON Schema support.
- Updated dependencies
  - @backstage/core-components@0.18.10
  - @backstage/ui@0.15.0
  - @backstage/frontend-plugin-api@0.17.0
  - @backstage/core-plugin-api@1.12.6
  - @backstage/filter-predicates@0.1.3
  - @backstage/plugin-app-react@0.2.3
  - @backstage/integration-react@1.2.18
  - @backstage/plugin-permission-react@0.5.1

## 0.4.6-next.2

### Patch Changes

- a345820: The `app/routes` redirect config now supports path parameter substitution in the `to` target. Named params (`:userId`) and splat params (`*`) captured by the `from` path are replaced in the `to` string before navigating, making it possible to express redirects like:

  ```yaml
  app:
    extensions:
      - app/routes:
          config:
            redirects:
              - from: /users/:userId
                to: /profile/:userId
              - from: /old-docs
                to: /docs/*
  ```

- Updated dependencies
  - @backstage/ui@0.15.0-next.3

## 0.4.6-next.1

### Patch Changes

- f635139: Limited `@remixicon/react` dependency to versions below 4.9.0 due to a license change in that release.
- Updated dependencies
  - @backstage/ui@0.15.0-next.1
  - @backstage/frontend-plugin-api@0.17.0-next.1
  - @backstage/core-plugin-api@1.12.6-next.1

## 0.4.6-next.0

### Patch Changes

- d1be10c: Migrated React Aria imports from individual packages (`@react-aria/toast`, `@react-aria/button`, `@react-stately/toast`) to the monopackages (`react-aria`, `react-stately`).
- e2d9831: Tightened React Aria dependency version ranges from `^` to `~` to prevent unintended minor version upgrades.
- cad156e: Replaced old config schema values from existing extensions and blueprints.
- 085133f: The `zod` dependency has been bumped from `^3.25.76 || ^4.0.0` to `^4.0.0`, since `configSchema` requires the full Zod v4 package for JSON Schema support.
- Updated dependencies
  - @backstage/core-components@0.18.10-next.0
  - @backstage/ui@0.15.0-next.0
  - @backstage/frontend-plugin-api@0.17.0-next.0
  - @backstage/integration-react@1.2.18-next.0
  - @backstage/core-plugin-api@1.12.6-next.0
  - @backstage/filter-predicates@0.1.3-next.0
  - @backstage/plugin-app-react@0.2.3-next.0
  - @backstage/theme@0.7.3
  - @backstage/types@1.2.2
  - @backstage/version-bridge@1.0.12
  - @backstage/plugin-permission-react@0.5.1-next.0

## 0.4.3

### Patch Changes

- effa7bf: Migrated `AppLanguageApi` extension to use the new `configSchema` option.
- e5baa20: Added support for configuring URL redirects on the `app/routes` extension. Redirects can be configured through `app-config` as an array of `{from, to}` path pairs, which will cause navigation to the `from` path to be redirected to the `to` path.

  For example:

  ```yaml
  app:
    extensions:
      - app/routes:
          config:
            redirects:
              - from: /old-path
                to: /new-path
  ```

- 9244b70: The default auth implementation now checks for a `logoutUrl` in the logout response body. If the auth provider returns one (e.g. Auth0 federated logout), the browser is redirected to that URL to clear the provider's session cookies. This is backward compatible — providers that return an empty response are unaffected.
- e4804ab: Updated the default `DialogApi` implementation to support the new `open` method. The dialog display layer no longer renders any dialog chrome — callers provide their own dialog component. The deprecated `show` and `showModal` methods now use `open` internally with a Material UI dialog wrapper for backward compatibility.
- d66a3ec: Updated the `PageLayout` swap to pass a clickable `titleLink` on the `PluginHeader`, resolved from the plugin's root route ref.
- Updated dependencies
  - @backstage/ui@0.14.0
  - @backstage/theme@0.7.3
  - @backstage/frontend-plugin-api@0.16.0
  - @backstage/core-components@0.18.9
  - @backstage/filter-predicates@0.1.2
  - @backstage/plugin-permission-react@0.5.0
  - @backstage/core-plugin-api@1.12.5
  - @backstage/integration-react@1.2.17
  - @backstage/plugin-app-react@0.2.2

## 0.4.3-next.2

### Patch Changes

- 9244b70: The default auth implementation now checks for a `logoutUrl` in the logout response body. If the auth provider returns one (e.g. Auth0 federated logout), the browser is redirected to that URL to clear the provider's session cookies. This is backward compatible — providers that return an empty response are unaffected.
- Updated dependencies
  - @backstage/ui@0.14.0-next.2
  - @backstage/theme@0.7.3-next.0
  - @backstage/core-components@0.18.9-next.1
  - @backstage/core-plugin-api@1.12.5-next.2
  - @backstage/filter-predicates@0.1.2-next.0
  - @backstage/frontend-plugin-api@0.16.0-next.2
  - @backstage/integration-react@1.2.17-next.1
  - @backstage/plugin-permission-react@0.4.42-next.1

## 0.4.3-next.1

### Patch Changes

- e5baa20: Added support for configuring URL redirects on the `app/routes` extension. Redirects can be configured through `app-config` as an array of `{from, to}` path pairs, which will cause navigation to the `from` path to be redirected to the `to` path.

  For example:

  ```yaml
  app:
    extensions:
      - app/routes:
          config:
            redirects:
              - from: /old-path
                to: /new-path
  ```

- Updated dependencies
  - @backstage/ui@0.14.0-next.1
  - @backstage/frontend-plugin-api@0.16.0-next.1
  - @backstage/core-components@0.18.9-next.0
  - @backstage/core-plugin-api@1.12.5-next.1
  - @backstage/plugin-app-react@0.2.2-next.1

## 0.4.3-next.0

### Patch Changes

- d66a3ec: Updated the `PageLayout` swap to pass a clickable `titleLink` on the `PluginHeader`, resolved from the plugin's root route ref.
- Updated dependencies
  - @backstage/ui@0.14.0-next.0
  - @backstage/core-components@0.18.9-next.0
  - @backstage/frontend-plugin-api@0.15.2-next.0
  - @backstage/integration-react@1.2.17-next.0
  - @backstage/core-plugin-api@1.12.5-next.0
  - @backstage/plugin-app-react@0.2.2-next.0
  - @backstage/filter-predicates@0.1.1
  - @backstage/theme@0.7.2
  - @backstage/types@1.2.2
  - @backstage/version-bridge@1.0.12
  - @backstage/plugin-permission-react@0.4.42-next.0

## 0.4.1

### Patch Changes

- 5f3f5d2: `NavContentBlueprint` nav item collections now keep previously collected `rest()` results in sync when additional items are taken later in the same render, making it easier to place items across multiple sidebar sections.
- aa29b50: Pages created with `PageBlueprint` now render the plugin header by default in the new frontend system.
- c0ab376: The app nav now falls back to `plugin.icon` for navigation items that don't have an explicit icon set.
- 12d8afe: Added `BUIProvider` from `@backstage/ui` to the app root, enabling BUI components to fire analytics events through the Backstage analytics system.
- 5fec07d: Updated the default app root to better support phased app preparation by allowing the app layout to be absent during bootstrap, routing bootstrap failures through the app root boundary, and avoiding installation of a guest identity in protected apps that do not provide a sign-in page.
- 9508514: Updated the default `PluginWrapperApi` implementation to support the new `useWrapperValue` hook and root wrapper. The root wrapper is now rendered in the app root to manage shared hook state across plugin wrapper instances.
- a49a40d: Updated dependency `zod` to `^3.25.76 || ^4.0.0` & migrated to `/v3` or `/v4` imports.
- 42f8c9b: Moved `BUIProvider` inside the app router to enable automatic client-side routing for all BUI components.
- 909c742: Switched translation API imports (`translationApiRef`, `appLanguageApiRef`) from the alpha `@backstage/core-plugin-api/alpha` path to the stable `@backstage/frontend-plugin-api` export. This has no effect on runtime behavior.
- 7e743f4: Introduced a new `ToastApi` for displaying rich toast notifications in the new frontend system.

  The new `ToastApi` provides enhanced notification capabilities compared to the existing `AlertApi`:

  - **Title and Description**: Toasts support both a title and an optional description
  - **Custom Timeouts**: Each toast can specify its own timeout duration
  - **Links**: Toasts can include action links
  - **Status Variants**: Support for neutral, info, success, warning, and danger statuses
  - **Programmatic Dismiss**: Toasts can be dismissed programmatically using the `close()` handle returned from `post()`

  **Usage:**

  ```typescript
  import { toastApiRef, useApi } from '@backstage/frontend-plugin-api';

  const toastApi = useApi(toastApiRef);

  // Full-featured toast
  toastApi.post({
    title: 'Entity saved',
    description: 'Your changes have been saved successfully.',
    status: 'success',
    timeout: 5000,
    links: [{ label: 'View entity', href: '/catalog/entity' }],
  });

  // Programmatic dismiss
  const { close } = toastApi.post({ title: 'Uploading...', status: 'info' });
  // Later...
  close();
  ```

  The `ToastDisplay` component subscribes to both `ToastApi` and `AlertApi`, providing a migration path where both systems work side by side until `AlertApi` is fully deprecated.

- Updated dependencies
  - @backstage/ui@0.13.0
  - @backstage/core-plugin-api@1.12.4
  - @backstage/core-components@0.18.8
  - @backstage/frontend-plugin-api@0.15.0
  - @backstage/plugin-app-react@0.2.1
  - @backstage/plugin-permission-react@0.4.41
  - @backstage/filter-predicates@0.1.1
  - @backstage/integration-react@1.2.16

## 0.4.1-next.2

### Patch Changes

- 12d8afe: Added `BUIProvider` from `@backstage/ui` to the app root, enabling BUI components to fire analytics events through the Backstage analytics system.
- Updated dependencies
  - @backstage/ui@0.13.0-next.2
  - @backstage/frontend-plugin-api@0.15.0-next.1
  - @backstage/core-plugin-api@1.12.4-next.1
  - @backstage/core-components@0.18.8-next.1
  - @backstage/plugin-app-react@0.2.1-next.1

## 0.4.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.13.0-next.1
  - @backstage/core-components@0.18.8-next.0
  - @backstage/core-plugin-api@1.12.4-next.0
  - @backstage/frontend-plugin-api@0.14.2-next.0
  - @backstage/integration-react@1.2.16-next.1
  - @backstage/theme@0.7.2
  - @backstage/types@1.2.2
  - @backstage/version-bridge@1.0.12
  - @backstage/plugin-app-react@0.2.1-next.0
  - @backstage/plugin-permission-react@0.4.41-next.0

## 0.4.1-next.0

### Patch Changes

- 909c742: Switched translation API imports (`translationApiRef`, `appLanguageApiRef`) from the alpha `@backstage/core-plugin-api/alpha` path to the stable `@backstage/frontend-plugin-api` export. This has no effect on runtime behavior.
- Updated dependencies
  - @backstage/ui@0.12.1-next.0
  - @backstage/frontend-plugin-api@0.14.2-next.0
  - @backstage/core-components@0.18.8-next.0
  - @backstage/core-plugin-api@1.12.4-next.0
  - @backstage/integration-react@1.2.16-next.0
  - @backstage/theme@0.7.2
  - @backstage/types@1.2.2
  - @backstage/version-bridge@1.0.12
  - @backstage/plugin-app-react@0.2.1-next.0
  - @backstage/plugin-permission-react@0.4.41-next.0

## 0.4.0

### Minor Changes

- ef6916e: Added `SubPageBlueprint` for creating sub-page tabs, `PluginHeaderActionBlueprint` and `PluginHeaderActionsApi` for plugin-scoped header actions, and `PageLayout` as a swappable component. The `PageBlueprint` now supports sub-pages with tabbed navigation, page title, icon, and header actions. Plugins can now specify a `title` and `icon` in `createFrontendPlugin`.
- 7edb810: **BREAKING**: Extensions created with the following blueprints must now be provided via an override or a module for the `app` plugin. Extensions from other plugins will now trigger a warning in the app and be ignored.

  - `IconBundleBlueprint`
  - `NavContentBlueprint`
  - `RouterBlueprint`
  - `SignInPageBlueprint`
  - `SwappableComponentBlueprint`
  - `ThemeBlueprint`
  - `TranslationBlueprint`

### Patch Changes

- a2133be: Added new `NavContentNavItem`, `NavContentNavItems`, and `navItems` prop to `NavContentComponentProps` for auto-discovering navigation items from page extensions. The new `navItems` collection supports `take(id)` and `rest()` methods for placing specific items in custom sidebar positions, as well as `withComponent(Component)` which returns a `NavContentNavItemsWithComponent` for rendering items directly as elements. The existing `items` prop is now deprecated in favor of `navItems`.
- a7e0d50: Updated `react-router-dom` peer dependency to `^6.30.2` and explicitly disabled v7 future flags to suppress deprecation warnings.
- 69d880e: Bump to latest zod to ensure it has the latest features
- Updated dependencies
  - @backstage/ui@0.12.0
  - @backstage/core-components@0.18.7
  - @backstage/theme@0.7.2
  - @backstage/frontend-plugin-api@0.14.0
  - @backstage/plugin-app-react@0.2.0
  - @backstage/core-plugin-api@1.12.3
  - @backstage/integration-react@1.2.15
  - @backstage/plugin-permission-react@0.4.40
  - @backstage/version-bridge@1.0.12

## 0.4.0-next.2

### Patch Changes

- a7e0d50: Prepare for React Router v7 migration by updating to v6.30.2 across all NFS packages and enabling v7 future flags. Convert routes from splat paths to parent/child structure with Outlet components.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.14.0-next.2
  - @backstage/integration-react@1.2.15-next.2
  - @backstage/core-components@0.18.7-next.2
  - @backstage/core-plugin-api@1.12.3-next.1
  - @backstage/plugin-permission-react@0.4.40-next.1
  - @backstage/version-bridge@1.0.12-next.0
  - @backstage/theme@0.7.2-next.1
  - @backstage/plugin-app-react@0.1.1-next.0

## 0.4.0-next.1

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.7.2-next.0
  - @backstage/frontend-plugin-api@0.14.0-next.1
  - @backstage/core-components@0.18.7-next.1
  - @backstage/integration-react@1.2.15-next.1

## 0.4.0-next.0

### Minor Changes

- 7edb810: **BREAKING**: Extensions created with the following blueprints must now be provided via an override or a module for the `app` plugin. Extensions from other plugins will now trigger a warning in the app and be ignored.

  - `IconBundleBlueprint`
  - `NavContentBlueprint`
  - `RouterBlueprint`
  - `SignInPageBlueprint`
  - `SwappableComponentBlueprint`
  - `ThemeBlueprint`
  - `TranslationBlueprint`

### Patch Changes

- 69d880e: Bump to latest zod to ensure it has the latest features
- Updated dependencies
  - @backstage/core-components@0.18.6-next.0
  - @backstage/frontend-plugin-api@0.14.0-next.0
  - @backstage/core-plugin-api@1.12.2-next.0
  - @backstage/plugin-app-react@0.1.1-next.0
  - @backstage/integration-react@1.2.15-next.0
  - @backstage/theme@0.7.1
  - @backstage/types@1.2.2
  - @backstage/version-bridge@1.0.11
  - @backstage/plugin-permission-react@0.4.40-next.0

## 0.3.4

### Patch Changes

- 4554a4e: Implemented support for the new `PluginWrapperBlueprint` from `@backstage/frontend-plugin-api/alpha`.
- 9ccf84e: The following blueprints are being restricted to only be used in app plugin overrides and modules. They will now produce a deprecation warning when used outside of the app plugin:

  - `AppRootWrapperBlueprint`
  - `IconBundleBlueprint`
  - `NavContentBlueprint`
  - `RouterBlueprint`
  - `SignInPageBlueprint`
  - `SwappableComponentBlueprint`
  - `ThemeBlueprint`
  - `TranslationBlueprint`

- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.3
  - @backstage/plugin-app-react@0.1.0
  - @backstage/core-components@0.18.5
  - @backstage/integration-react@1.2.14

## 0.3.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.5-next.0
  - @backstage/integration-react@1.2.14-next.0

## 0.3.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration-react@1.2.14-next.0
  - @backstage/frontend-plugin-api@0.13.2

## 0.3.3

### Patch Changes

- f3f84f1: Minor extension type updates after frontend API bump
- f7bc228: Support to set `defaultLanguage` and `availableLanguages` for the app language API in the new frontend system
- d02db50: Remove unnecessary use of `compatWrapper` and `convertLegacyRouteRef`(s) for the new frontend system.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.2
  - @backstage/core-components@0.18.4
  - @backstage/core-plugin-api@1.12.1
  - @backstage/theme@0.7.1
  - @backstage/integration-react@1.2.13
  - @backstage/plugin-permission-react@0.4.39

## 0.3.3-next.1

### Patch Changes

- f3f84f1: Minor extension type updates after frontend API bump
- f7bc228: Support to set `defaultLanguage` and `availableLanguages` for the app language API in the new frontend system
- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.2-next.1
  - @backstage/core-components@0.18.4-next.2
  - @backstage/core-plugin-api@1.12.1-next.0
  - @backstage/integration-react@1.2.13-next.0
  - @backstage/theme@0.7.1-next.0
  - @backstage/types@1.2.2
  - @backstage/version-bridge@1.0.11
  - @backstage/plugin-permission-react@0.4.39-next.0

## 0.3.3-next.0

### Patch Changes

- d02db50: Remove unnecessary use of `compatWrapper` and `convertLegacyRouteRef`(s) for the new frontend system.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.2-next.0
  - @backstage/core-plugin-api@1.12.1-next.0
  - @backstage/theme@0.7.1-next.0
  - @backstage/integration-react@1.2.13-next.0
  - @backstage/core-components@0.18.4-next.0
  - @backstage/plugin-permission-react@0.4.39-next.0
  - @backstage/types@1.2.2
  - @backstage/version-bridge@1.0.11

## 0.3.2

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.0
  - @backstage/core-components@0.18.3
  - @backstage/core-plugin-api@1.12.0
  - @backstage/plugin-permission-react@0.4.38
  - @backstage/integration-react@1.2.12

## 0.3.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-permission-react@0.4.38-next.0
  - @backstage/core-plugin-api@1.11.2-next.0
  - @backstage/core-components@0.18.3-next.0
  - @backstage/frontend-plugin-api@0.12.2-next.0
  - @backstage/integration-react@1.2.12-next.0
  - @backstage/theme@0.7.0
  - @backstage/types@1.2.2
  - @backstage/version-bridge@1.0.11

## 0.3.1

### Patch Changes

- ae1dad0: Fixed an issue that caused the `NotFound` page to not render correctly when a Page was mounted at `/`.
- Updated dependencies
  - @backstage/core-components@0.18.2
  - @backstage/frontend-plugin-api@0.12.1
  - @backstage/theme@0.7.0
  - @backstage/core-plugin-api@1.11.1
  - @backstage/integration-react@1.2.11
  - @backstage/plugin-permission-react@0.4.37

## 0.3.1-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.2-next.2
  - @backstage/theme@0.6.9-next.0

## 0.3.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.2-next.1
  - @backstage/core-plugin-api@1.11.1-next.0
  - @backstage/integration-react@1.2.11-next.1
  - @backstage/plugin-permission-react@0.4.37-next.0
  - @backstage/frontend-plugin-api@0.12.1-next.1

## 0.3.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.2-next.0
  - @backstage/frontend-plugin-api@0.12.1-next.0
  - @backstage/integration-react@1.2.11-next.0
  - @backstage/core-plugin-api@1.11.0
  - @backstage/theme@0.6.8
  - @backstage/types@1.2.2
  - @backstage/version-bridge@1.0.11
  - @backstage/plugin-permission-react@0.4.36

## 0.3.0

### Minor Changes

- 99790db: Add implementation of OpenShift authentication provider.

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.12.0
  - @backstage/core-plugin-api@1.11.0
  - @backstage/core-components@0.18.0
  - @backstage/types@1.2.2
  - @backstage/integration-react@1.2.10

## 0.2.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.11.1-next.0
  - @backstage/core-components@0.17.6-next.0
  - @backstage/integration-react@1.2.10-next.0

## 0.2.0

### Minor Changes

- fda1bbc: **BREAKING**: The `componentsApi` implementation has been removed from the plugin and replaced with the new `SwappableComponentsApi` instead.

  If you were overriding the `componentsApi` implementation, you can now use the new `SwappableComponentsApi` instead.

  ```ts
  // old
  appPlugin.getExtension('api:app/components').override(...)

  // new
  appPlugin.getExtension('api:app/swappable-components').override(...)
  ```

- 29786f6: Updated the `app/nav` extension to use the new `NavContentBlueprint`, and removed support for extensions created with the now removed `NavLogoBlueprint`.
- 121899a: **BREAKING**: The `app-root-element` extension now only accepts `JSX.Element` in its `element` param, meaning overrides need to be updated.

### Patch Changes

- 91cbdf4: Log a warning when `SwappableComponent` extensions are installed outside of using the `app` plugin
- fda1bbc: Default implementations of core components are now provided by this package.

  A backwards compatible `componentsApi` implementation is also provided from this package which uses the `SwappableComponentsApi` as the implementation. This backwards compatible wrapper will be removed in the future.

- f2f133c: Internal update to use the new variant of `ApiBlueprint`.
- a08f95f: Added a new module for implementing public sign-in apps, exported as `appModulePublicSignIn` via the `/alpha` sub-path export. This replaces the `createPublicSignInApp` export from `@backstage/frontend-defaults`, which is now deprecated.
- 5d31d66: Updated the usage of the `RouterBlueprint` and `AppRootWrapperBlueprint` to use the lowercase `component` parameter
- 93b5e38: The default implementation of the Analytics API now collects and instantiates analytics implementations exposed via `AnalyticsImplementationBlueprint` extensions. If no such extensions are discovered, the API continues to do nothing with analytics events fired within Backstage. If multiple such extensions are discovered, every discovered implementation automatically receives analytics events.
- 9831f4e: Adjusted the dialog API types to have more sensible defaults
- Updated dependencies
  - @backstage/core-components@0.17.5
  - @backstage/frontend-plugin-api@0.11.0
  - @backstage/theme@0.6.8

## 0.2.0-next.2

### Minor Changes

- fda1bbc: **BREAKING**: The `componentsApi` implementation has been removed from the plugin and replaced with the new `SwappableComponentsApi` instead.

  If you were overriding the `componentsApi` implementation, you can now use the new `SwappableComponentsApi` instead.

  ```ts
  // old
  appPlugin.getExtension('api:app/components').override(...)

  // new
  appPlugin.getExtension('api:app/swappable-components').override(...)
  ```

### Patch Changes

- 91cbdf4: Log a warning when `SwappableComponent` extensions are installed outside of using the `app` plugin
- fda1bbc: Default implementations of core components are now provided by this package.

  A backwards compatible `componentsApi` implementation is also provided from this package which uses the `SwappableComponentsApi` as the implementation. This backwards compatible wrapper will be removed in the future.

- 9831f4e: Adjusted the dialog API types to have more sensible defaults
- Updated dependencies
  - @backstage/frontend-plugin-api@0.11.0-next.2
  - @backstage/core-components@0.17.5-next.2

## 0.2.0-next.1

### Minor Changes

- 121899a: **BREAKING**: The `app-root-element` extension now only accepts `JSX.Element` in its `element` param, meaning overrides need to be updated.

### Patch Changes

- a08f95f: Added a new module for implementing public sign-in apps, exported as `appModulePublicSignIn` via the `/alpha` sub-path export. This replaces the `createPublicSignInApp` export from `@backstage/frontend-defaults`, which is now deprecated.
- 5d31d66: Updated the usage of the `RouterBlueprint` and `AppRootWrapperBlueprint` to use the lowercase `component` parameter
- 93b5e38: The default implementation of the Analytics API now collects and instantiates analytics implementations exposed via `AnalyticsImplementationBlueprint` extensions. If no such extensions are discovered, the API continues to do nothing with analytics events fired within Backstage. If multiple such extensions are discovered, every discovered implementation automatically receives analytics events.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.11.0-next.1
  - @backstage/core-components@0.17.5-next.1
  - @backstage/core-plugin-api@1.10.9
  - @backstage/integration-react@1.2.9
  - @backstage/theme@0.6.8-next.0
  - @backstage/types@1.2.1
  - @backstage/plugin-permission-react@0.4.36

## 0.2.0-next.0

### Minor Changes

- 29786f6: Updated the `app/nav` extension to use the new `NavContentBlueprint`, and removed support for extensions created with the now removed `NavLogoBlueprint`.

### Patch Changes

- f2f133c: Internal update to use the new variant of `ApiBlueprint`.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.11.0-next.0
  - @backstage/theme@0.6.8-next.0
  - @backstage/core-components@0.17.5-next.0
  - @backstage/core-plugin-api@1.10.9
  - @backstage/integration-react@1.2.9
  - @backstage/types@1.2.1
  - @backstage/plugin-permission-react@0.4.36

## 0.1.11

### Patch Changes

- 09f5e36: Remove trailing slashes in the `AppRoutes` extension to ensure any nested routing behaves correctly.
- Updated dependencies
  - @backstage/core-components@0.17.4
  - @backstage/core-plugin-api@1.10.9
  - @backstage/theme@0.6.7
  - @backstage/integration-react@1.2.9
  - @backstage/frontend-plugin-api@0.10.4
  - @backstage/plugin-permission-react@0.4.36

## 0.1.11-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.4-next.1
  - @backstage/core-plugin-api@1.10.9-next.0
  - @backstage/integration-react@1.2.9-next.1
  - @backstage/plugin-permission-react@0.4.36-next.0
  - @backstage/frontend-plugin-api@0.10.4-next.1

## 0.1.11-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration-react@1.2.9-next.0
  - @backstage/theme@0.6.7-next.0
  - @backstage/core-components@0.17.4-next.0
  - @backstage/core-plugin-api@1.10.8
  - @backstage/frontend-plugin-api@0.10.4-next.0
  - @backstage/types@1.2.1
  - @backstage/plugin-permission-react@0.4.35

## 0.1.10

### Patch Changes

- 18c64e9: Added the `info.packageJson` option to the plugin instance for the new frontend system.
- Updated dependencies
  - @backstage/core-components@0.17.3
  - @backstage/core-plugin-api@1.10.8
  - @backstage/frontend-plugin-api@0.10.3
  - @backstage/integration-react@1.2.8
  - @backstage/theme@0.6.6
  - @backstage/types@1.2.1
  - @backstage/plugin-permission-react@0.4.35

## 0.1.10-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.3-next.0
  - @backstage/frontend-plugin-api@0.10.3-next.1
  - @backstage/integration-react@1.2.7
  - @backstage/core-plugin-api@1.10.7
  - @backstage/theme@0.6.6
  - @backstage/types@1.2.1
  - @backstage/plugin-permission-react@0.4.34

## 0.1.10-next.0

### Patch Changes

- 18c64e9: Added the `info.packageJson` option to the plugin instance for the new frontend system.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.3-next.0
  - @backstage/integration-react@1.2.7

## 0.1.9

### Patch Changes

- fb58f20: Internal update to use the new `pluginId` option of `createFrontendPlugin`.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.2
  - @backstage/theme@0.6.6
  - @backstage/core-components@0.17.2
  - @backstage/core-plugin-api@1.10.7
  - @backstage/integration-react@1.2.7
  - @backstage/plugin-permission-react@0.4.34
  - @backstage/types@1.2.1

## 0.1.9-next.3

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.2-next.1
  - @backstage/core-plugin-api@1.10.7-next.0
  - @backstage/frontend-plugin-api@0.10.2-next.1
  - @backstage/integration-react@1.2.7-next.3
  - @backstage/theme@0.6.6-next.0
  - @backstage/types@1.2.1
  - @backstage/plugin-permission-react@0.4.34-next.1

## 0.1.9-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.7-next.0
  - @backstage/core-components@0.17.2-next.1
  - @backstage/frontend-plugin-api@0.10.2-next.1
  - @backstage/integration-react@1.2.7-next.2
  - @backstage/plugin-permission-react@0.4.34-next.1
  - @backstage/theme@0.6.6-next.0
  - @backstage/types@1.2.1

## 0.1.9-next.1

### Patch Changes

- fb58f20: Internal update to use the new `pluginId` option of `createFrontendPlugin`.
- Updated dependencies
  - @backstage/theme@0.6.6-next.0
  - @backstage/core-components@0.17.2-next.0
  - @backstage/frontend-plugin-api@0.10.2-next.0
  - @backstage/integration-react@1.2.7-next.1
  - @backstage/core-plugin-api@1.10.6
  - @backstage/types@1.2.1
  - @backstage/plugin-permission-react@0.4.34-next.0

## 0.1.9-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration-react@1.2.7-next.0
  - @backstage/core-components@0.17.1
  - @backstage/core-plugin-api@1.10.6
  - @backstage/frontend-plugin-api@0.10.1
  - @backstage/theme@0.6.5
  - @backstage/types@1.2.1
  - @backstage/plugin-permission-react@0.4.33

## 0.1.8

### Patch Changes

- a47fd39: Removes instances of default React imports, a necessary update for the upcoming React 19 migration.

  <https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html>

- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.1
  - @backstage/integration-react@1.2.6
  - @backstage/core-components@0.17.1
  - @backstage/core-plugin-api@1.10.6
  - @backstage/plugin-permission-react@0.4.33
  - @backstage/theme@0.6.5
  - @backstage/types@1.2.1

## 0.1.8-next.1

### Patch Changes

- a47fd39: Removes instances of default React imports, a necessary update for the upcoming React 19 migration.

  <https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html>

- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.1-next.1
  - @backstage/integration-react@1.2.6-next.1
  - @backstage/core-components@0.17.1-next.1
  - @backstage/core-plugin-api@1.10.6-next.0
  - @backstage/plugin-permission-react@0.4.33-next.0
  - @backstage/theme@0.6.5-next.0
  - @backstage/types@1.2.1

## 0.1.8-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.1-next.0
  - @backstage/integration-react@1.2.6-next.0
  - @backstage/frontend-plugin-api@0.10.1-next.0
  - @backstage/core-plugin-api@1.10.5
  - @backstage/theme@0.6.4
  - @backstage/types@1.2.1
  - @backstage/plugin-permission-react@0.4.32

## 0.1.7

### Patch Changes

- 583fc54: Fixed extra app elements not being rendered as part of apps without a sign-in page.
- 0aa9d82: Added implementation of the new `DialogApi`.
- Updated dependencies
  - @backstage/core-components@0.17.0
  - @backstage/core-plugin-api@1.10.5
  - @backstage/frontend-plugin-api@0.10.0
  - @backstage/integration-react@1.2.5
  - @backstage/plugin-permission-react@0.4.32
  - @backstage/theme@0.6.4
  - @backstage/types@1.2.1

## 0.1.7-next.2

### Patch Changes

- 0aa9d82: Added implementation of the new `DialogApi`.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.0-next.2
  - @backstage/core-components@0.16.5-next.1
  - @backstage/core-plugin-api@1.10.4
  - @backstage/integration-react@1.2.5-next.0
  - @backstage/theme@0.6.4
  - @backstage/types@1.2.1
  - @backstage/plugin-permission-react@0.4.31

## 0.1.7-next.1

### Patch Changes

- 583fc54: Fixed extra app elements not being rendered as part of apps without a sign-in page.
- Updated dependencies
  - @backstage/core-components@0.16.5-next.0
  - @backstage/core-plugin-api@1.10.4
  - @backstage/frontend-plugin-api@0.9.6-next.1
  - @backstage/integration-react@1.2.4
  - @backstage/theme@0.6.4
  - @backstage/plugin-permission-react@0.4.31

## 0.1.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.6-next.0
  - @backstage/integration-react@1.2.4

## 0.1.6

### Patch Changes

- 58ec9e7: Removed older versions of React packages as a preparatory step for upgrading to React 19. This commit does not introduce any functional changes, but removes dependencies on previous React versions, allowing for a cleaner upgrade path in subsequent commits.
- Updated dependencies
  - @backstage/core-components@0.16.4
  - @backstage/frontend-plugin-api@0.9.5
  - @backstage/integration-react@1.2.4
  - @backstage/core-plugin-api@1.10.4
  - @backstage/plugin-permission-react@0.4.31
  - @backstage/theme@0.6.4

## 0.1.6-next.3

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.5-next.3
  - @backstage/core-components@0.16.4-next.1
  - @backstage/core-plugin-api@1.10.4-next.0
  - @backstage/integration-react@1.2.4-next.0
  - @backstage/theme@0.6.4-next.0
  - @backstage/plugin-permission-react@0.4.31-next.0

## 0.1.6-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.4-next.1
  - @backstage/core-plugin-api@1.10.4-next.0
  - @backstage/frontend-plugin-api@0.9.5-next.2
  - @backstage/integration-react@1.2.4-next.0
  - @backstage/theme@0.6.4-next.0
  - @backstage/plugin-permission-react@0.4.31-next.0

## 0.1.6-next.1

### Patch Changes

- 58ec9e7: Removed older versions of React packages as a preparatory step for upgrading to React 19. This commit does not introduce any functional changes, but removes dependencies on previous React versions, allowing for a cleaner upgrade path in subsequent commits.
- Updated dependencies
  - @backstage/core-components@0.16.4-next.0
  - @backstage/frontend-plugin-api@0.9.5-next.1
  - @backstage/integration-react@1.2.4-next.0
  - @backstage/core-plugin-api@1.10.4-next.0
  - @backstage/plugin-permission-react@0.4.31-next.0
  - @backstage/theme@0.6.4-next.0

## 0.1.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.5-next.0
  - @backstage/core-components@0.16.3
  - @backstage/core-plugin-api@1.10.3
  - @backstage/integration-react@1.2.3
  - @backstage/theme@0.6.3
  - @backstage/plugin-permission-react@0.4.30

## 0.1.5

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.4
  - @backstage/core-plugin-api@1.10.3
  - @backstage/core-components@0.16.3
  - @backstage/integration-react@1.2.3
  - @backstage/theme@0.6.3
  - @backstage/plugin-permission-react@0.4.30

## 0.1.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.4-next.0
  - @backstage/core-plugin-api@1.10.3-next.0
  - @backstage/core-components@0.16.3-next.0
  - @backstage/integration-react@1.2.3-next.0
  - @backstage/plugin-permission-react@0.4.30-next.0
  - @backstage/theme@0.6.3

## 0.1.4

### Patch Changes

- e5fa018: The OAuth 2 client implementations will now attempt to refresh the session when the existing session doesn't have the required scopes. The previous behavior was to only try to refresh the session of it was missing, and otherwise directly request a new session. This fixes an issue where some auth providers will not return access tokens with certain scopes unless explicitly requested, leading to an auth popup even if the underlying session already had been granted the requested scopes.
- 5f04976: Fixed a bug that caused missing code in published packages.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.3
  - @backstage/theme@0.6.3
  - @backstage/core-components@0.16.2
  - @backstage/core-plugin-api@1.10.2
  - @backstage/integration-react@1.2.2
  - @backstage/plugin-permission-react@0.4.29

## 0.1.4-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.2-next.2
  - @backstage/core-plugin-api@1.10.2-next.0
  - @backstage/frontend-plugin-api@0.9.3-next.2
  - @backstage/integration-react@1.2.2-next.1
  - @backstage/theme@0.6.3-next.0
  - @backstage/plugin-permission-react@0.4.29-next.0

## 0.1.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.2-next.1
  - @backstage/core-plugin-api@1.10.1
  - @backstage/frontend-plugin-api@0.9.3-next.1
  - @backstage/integration-react@1.2.2-next.0
  - @backstage/theme@0.6.3-next.0
  - @backstage/plugin-permission-react@0.4.28

## 0.1.4-next.0

### Patch Changes

- e5fa018: The OAuth 2 client implementations will now attempt to refresh the session when the existing session doesn't have the required scopes. The previous behavior was to only try to refresh the session of it was missing, and otherwise directly request a new session. This fixes an issue where some auth providers will not return access tokens with certain scopes unless explicitly requested, leading to an auth popup even if the underlying session already had been granted the requested scopes.
- 5f04976: Fixed a bug that caused missing code in published packages.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.3-next.0
  - @backstage/theme@0.6.3-next.0
  - @backstage/core-components@0.16.2-next.0
  - @backstage/core-plugin-api@1.10.1
  - @backstage/integration-react@1.2.2-next.0
  - @backstage/plugin-permission-react@0.4.28

## 0.1.2

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.6.1
  - @backstage/core-components@0.16.0
  - @backstage/core-plugin-api@1.10.1
  - @backstage/frontend-plugin-api@0.9.1
  - @backstage/integration-react@1.2.1
  - @backstage/plugin-permission-react@0.4.28

## 0.1.2-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.0-next.2
  - @backstage/core-plugin-api@1.10.0
  - @backstage/frontend-plugin-api@0.9.1-next.2
  - @backstage/integration-react@1.2.0
  - @backstage/theme@0.6.1-next.0
  - @backstage/plugin-permission-react@0.4.27

## 0.1.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.6.1-next.0
  - @backstage/core-components@0.16.0-next.1
  - @backstage/core-plugin-api@1.10.0
  - @backstage/frontend-plugin-api@0.9.1-next.1
  - @backstage/integration-react@1.2.0
  - @backstage/plugin-permission-react@0.4.27

## 0.1.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.0-next.0
  - @backstage/core-plugin-api@1.10.0
  - @backstage/frontend-plugin-api@0.9.1-next.0
  - @backstage/integration-react@1.2.0
  - @backstage/theme@0.6.0
  - @backstage/plugin-permission-react@0.4.27

## 0.1.1

### Patch Changes

- b36be7a: Added missing default `SignInPageExtension` which by default uses guest auth, missing `ApiExtensions` for `scmAuth`
- Updated dependencies
  - @backstage/core-components@0.15.1
  - @backstage/frontend-plugin-api@0.9.0
  - @backstage/integration-react@1.2.0
  - @backstage/core-plugin-api@1.10.0
  - @backstage/plugin-permission-react@0.4.27
  - @backstage/theme@0.6.0

## 0.1.1-next.2

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.6.0-next.1
  - @backstage/core-components@0.15.1-next.2
  - @backstage/core-plugin-api@1.10.0-next.1
  - @backstage/frontend-plugin-api@0.9.0-next.2
  - @backstage/plugin-permission-react@0.4.27-next.1

## 0.1.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.15.1-next.1
  - @backstage/frontend-plugin-api@0.9.0-next.1
  - @backstage/core-plugin-api@1.10.0-next.1
  - @backstage/plugin-permission-react@0.4.27-next.1
  - @backstage/theme@0.5.8-next.0

## 0.1.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.9.0-next.0
  - @backstage/core-components@0.15.1-next.0
  - @backstage/core-plugin-api@1.10.0-next.0
  - @backstage/theme@0.5.7
  - @backstage/plugin-permission-react@0.4.27-next.0

## 0.1.0

### Minor Changes

- 2bb9517: Introduce the `@backstage/plugin-app` package to hold all of the built-in extensions for easy consumption and overriding.

### Patch Changes

- 52f9c5a: Deprecated the `namespace` option for `createExtensionBlueprint` and `createExtension`, these are no longer required and will default to the `pluginId` instead.

  You can migrate some of your extensions that use `createExtensionOverrides` to using `createFrontendModule` instead and providing a `pluginId` there.

  ```ts
  // Before
  createExtensionOverrides({
    extensions: [
      createExtension({
        name: 'my-extension',
        namespace: 'my-namespace',
        kind: 'test',
        ...
      })
    ],
  });

  // After
  createFrontendModule({
    pluginId: 'my-namespace',
    extensions: [
      createExtension({
        name: 'my-extension',
        kind: 'test',
        ...
      })
    ],
  });
  ```

- 57bf6ae: Fix issue with `AlertDisplay` and other components defined with `AppRootElementBlueprint` not being rendered when at the `SignInWrapper`
- 836127c: Updated dependency `@testing-library/react` to `^16.0.0`.
- Updated dependencies
  - @backstage/core-components@0.15.0
  - @backstage/frontend-plugin-api@0.8.0
  - @backstage/core-plugin-api@1.9.4
  - @backstage/theme@0.5.7
  - @backstage/plugin-permission-react@0.4.26

## 0.1.0-next.2

### Patch Changes

- 57bf6ae: Fix issue with `AlertDisplay` and other components defined with `AppRootElementBlueprint` not being rendered when at the `SignInWrapper`
- 836127c: Updated dependency `@testing-library/react` to `^16.0.0`.
- Updated dependencies
  - @backstage/core-components@0.14.11-next.1
  - @backstage/core-plugin-api@1.9.4-next.0
  - @backstage/frontend-plugin-api@0.8.0-next.2
  - @backstage/theme@0.5.7-next.0
  - @backstage/plugin-permission-react@0.4.26-next.0

## 0.1.0-next.1

### Patch Changes

- 52f9c5a: Deprecated the `namespace` option for `createExtensionBlueprint` and `createExtension`, these are no longer required and will default to the `pluginId` instead.

  You can migrate some of your extensions that use `createExtensionOverrides` to using `createFrontendModule` instead and providing a `pluginId` there.

  ```ts
  // Before
  createExtensionOverrides({
    extensions: [
      createExtension({
        name: 'my-extension',
        namespace: 'my-namespace',
        kind: 'test',
        ...
      })
    ],
  });

  // After
  createFrontendModule({
    pluginId: 'my-namespace',
    extensions: [
      createExtension({
        name: 'my-extension',
        kind: 'test',
        ...
      })
    ],
  });
  ```

- Updated dependencies
  - @backstage/frontend-plugin-api@0.8.0-next.1
  - @backstage/core-components@0.14.11-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/theme@0.5.6
  - @backstage/plugin-permission-react@0.4.25

## 0.1.0-next.0

### Minor Changes

- 2bb9517: Introduce the `@backstage/plugin-app` package to hold all of the built-in extensions for easy consumption and overriding.

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.8.0-next.0
  - @backstage/core-components@0.14.10
  - @backstage/core-plugin-api@1.9.3
  - @backstage/theme@0.5.6
  - @backstage/plugin-permission-react@0.4.25
