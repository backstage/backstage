# @backstage/plugin-app-react

## 0.3.2-next.1

### Patch Changes

- 53108fe: Prepared the published types for the React 19 type definitions. React 19 itself is not supported yet.
- Updated dependencies
  - @backstage/frontend-plugin-api@1.2.0-next.1
  - @backstage/core-plugin-api@1.13.2-next.1

## 0.3.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@1.1.1-next.0
  - @backstage/core-plugin-api@1.13.2-next.0

## 0.3.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@1.1.0
  - @backstage/core-plugin-api@1.13.1

## 0.3.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@1.1.0-next.0
  - @backstage/core-plugin-api@1.13.1-next.0

## 0.3.0

### Minor Changes

- f9f794b: **BREAKING**: Icon bundles created with `IconBundleBlueprint` now accept only icon elements. Replace component values such as `icons: { user: MyIcon }` with `icons: { user: <MyIcon /> }`. For Material UI icons, use `<MyIcon fontSize="inherit" />`. Icons supplied through `convertLegacyAppOptions` continue to accept components and are converted automatically.
- 5c29a89: **BREAKING**: Removed the deprecated flat `items` prop from custom navigation components. Use the `navItems` collection instead.

  Use `navItems.rest()` instead of iterating over `items`. Replace `item.to` with `item.href` and `item.text` with `item.title`. The `item.icon` value is a React element, so render it directly instead of using it as a component type.

- df2bcee: **BREAKING**: Removed `RouterBlueprint`; remove overrides that only install `BrowserRouter`, move global providers to `AppRootWrapperBlueprint`, and render routing adapters inside lazily loaded page components. For custom navigation, provide `AppHistoryApi` through an `ApiBlueprint` factory for `coreApis.appHistory` that is available during initialization without an `if` predicate. See the [1.57 migration notes](https://backstage.io/docs/frontend-system/architecture/migrations#157) for detailed migration steps.

### Patch Changes

- 77c1622: Added the `AnalyticsImplementation` type, moved from `@backstage/frontend-plugin-api`, alongside `AnalyticsImplementationBlueprint` and `AnalyticsImplementationFactory`.
- 4bbc7a9: Removed explicit support for React 17: the peer dependency range for `react`, `react-dom` and `@types/react` is now `^18.0.0`. React 17 is no longer tested or guaranteed to work, although it may continue to work in some cases. See the [migration guide](https://backstage.io/docs/frontend-system/architecture/migrations#157).
- Updated dependencies
  - @backstage/frontend-plugin-api@1.0.0
  - @backstage/core-plugin-api@1.13.0

## 0.3.0-next.2

### Minor Changes

- df2bcee: **BREAKING**: Removed `RouterBlueprint`; remove overrides that only install `BrowserRouter`, move global providers to `AppRootWrapperBlueprint`, and render routing adapters inside lazily loaded page components. For custom navigation, provide `AppHistoryApi` through an `ApiBlueprint` factory for `appHistoryApiRef` that is available during initialization without an `if` predicate. See the [1.57 migration notes](https://backstage.io/docs/frontend-system/architecture/migrations#157) for detailed migration steps.

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.19.0-next.2
  - @backstage/core-plugin-api@1.12.12-next.2

## 0.3.0-next.1

### Minor Changes

- 5c29a89: **BREAKING**: Removed the deprecated flat `items` prop from custom navigation components. Use the `navItems` collection instead.

  Use `navItems.rest()` instead of iterating over `items`. Replace `item.to` with `item.href` and `item.text` with `item.title`. The `item.icon` value is a React element, so render it directly instead of using it as a component type.

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.12-next.1
  - @backstage/frontend-plugin-api@0.19.0-next.1

## 0.2.9-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.3-next.0
  - @backstage/core-plugin-api@1.12.12-next.0

## 0.2.8

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.2
  - @backstage/core-plugin-api@1.12.11

## 0.2.8-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.11-next.0
  - @backstage/frontend-plugin-api@0.18.2-next.0

## 0.2.7

### Patch Changes

- 40838dc: Added an extension boundary around custom navigation content.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.1
  - @backstage/core-plugin-api@1.12.10

## 0.2.7-next.1

### Patch Changes

- 40838dc: Added an extension boundary around custom navigation content.
- Updated dependencies
  - @backstage/core-plugin-api@1.12.10-next.1
  - @backstage/frontend-plugin-api@0.18.1-next.1

## 0.2.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.1-next.0
  - @backstage/core-plugin-api@1.12.10-next.0

## 0.2.6

### Patch Changes

- a8b5ba6: Updated dependencies.
- Updated dependencies
  - @backstage/core-plugin-api@1.12.9
  - @backstage/frontend-plugin-api@0.18.0

## 0.2.6-next.0

### Patch Changes

- a8b5ba6: Updated dependencies.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.0-next.0
  - @backstage/core-plugin-api@1.12.9-next.0

## 0.2.5

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.3
  - @backstage/core-plugin-api@1.12.8

## 0.2.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.3-next.0
  - @backstage/core-plugin-api@1.12.8-next.0

## 0.2.4

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.2
  - @backstage/core-plugin-api@1.12.7

## 0.2.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.2-next.0
  - @backstage/core-plugin-api@1.12.7-next.0

## 0.2.3

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.0
  - @backstage/core-plugin-api@1.12.6

## 0.2.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.0-next.0
  - @backstage/core-plugin-api@1.12.6-next.0

## 0.2.2

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.16.0
  - @backstage/core-plugin-api@1.12.5

## 0.2.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.16.0-next.1
  - @backstage/core-plugin-api@1.12.5-next.1

## 0.2.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.15.2-next.0
  - @backstage/core-plugin-api@1.12.5-next.0

## 0.2.1

### Patch Changes

- 5f3f5d2: `NavContentBlueprint` nav item collections now keep previously collected `rest()` results in sync when additional items are taken later in the same render, making it easier to place items across multiple sidebar sections.
- 2c383b5: Added `AnalyticsImplementationBlueprint` and `AnalyticsImplementationFactory`, migrated from `@backstage/frontend-plugin-api`.
- Updated dependencies
  - @backstage/core-plugin-api@1.12.4
  - @backstage/frontend-plugin-api@0.15.0

## 0.2.1-next.1

### Patch Changes

- 2c383b5: Added `AnalyticsImplementationBlueprint` and `AnalyticsImplementationFactory`, migrated from `@backstage/frontend-plugin-api`.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.15.0-next.1
  - @backstage/core-plugin-api@1.12.4-next.1

## 0.2.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.14.2-next.0
  - @backstage/core-plugin-api@1.12.4-next.0

## 0.2.0

### Minor Changes

- a2133be: Added new `NavContentNavItem`, `NavContentNavItems`, and `navItems` prop to `NavContentComponentProps` for auto-discovering navigation items from page extensions. The new `navItems` collection supports `take(id)` and `rest()` methods for placing specific items in custom sidebar positions, as well as `withComponent(Component)` which returns a `NavContentNavItemsWithComponent` for rendering items directly as elements. The existing `items` prop is now deprecated in favor of `navItems`.

### Patch Changes

- ef6916e: Added `IconElement` type as a replacement for the deprecated `IconComponent`. The `IconsApi` now has a new `icon()` method that returns `IconElement`, while the existing `getIcon()` method is deprecated. The `IconBundleBlueprint` now accepts both `IconComponent` and `IconElement` values.
- 409af72: Internal refactor to move implementation of blueprints from `@backstage/frontend-plugin-api` to this package.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.14.0
  - @backstage/core-plugin-api@1.12.3

## 0.1.1-next.0

### Patch Changes

- 409af72: Internal refactor to move implementation of blueprints from `@backstage/frontend-plugin-api` to this package.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.14.0-next.0
  - @backstage/core-plugin-api@1.12.2-next.0

## 0.1.0

### Minor Changes

- 9ccf84e: Initial release of this web library for `@backstage/plugin-app`.

### Patch Changes

- 9ccf84e: Moved the following blueprints from `@backstage/frontend-plugin-api`:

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
