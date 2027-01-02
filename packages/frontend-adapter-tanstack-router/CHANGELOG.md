# @backstage/frontend-adapter-tanstack-router

## 0.3.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@1.2.0-next.1

## 0.3.1-next.0

### Patch Changes

- 1020006: Updated to use the shared opaque type helper in `@backstage/types`. Existing type identifiers and supported versions are unchanged.
- Updated dependencies
  - @backstage/frontend-plugin-api@1.1.1-next.0
  - @backstage/types@1.3.0-next.0
  - @backstage/errors@1.4.2-next.0
  - @backstage/filter-predicates@0.2.3-next.0

## 0.3.0

### Minor Changes

- b0e4cea: **BREAKING** Removed `TanStackPageRouter`, `TanStackPageContent`, and the `children` prop on routers created with `createTanStackPageRouter`. Use `createTanStackPageRouter` and define the page content in your route components. Use React context to share extension inputs with those components.

  If your page previously displayed the same content at any deeper path, add a `$` child route under the page route.

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@1.1.0
  - @backstage/filter-predicates@0.2.2
  - @backstage/errors@1.4.1
  - @backstage/types@1.2.3

## 0.2.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@1.1.0-next.0

## 0.2.0

### Minor Changes

- 1fba2bb: Added `TanStackPageRouter` for page-scoped TanStack routing with app-owned history, including `createTanStackPageRouter` and `TanStackPageContent` for plugin-owned route trees; `@tanstack/react-router` and `@tanstack/history` are peer dependencies. See the [1.57 migration notes](https://backstage.io/docs/frontend-system/architecture/migrations#157) for detailed migration steps and the [TanStack page router guide](https://backstage.io/docs/frontend-system/building-plugins/page-routers#use-tanstack-router) for setup, navigation blockers, and custom history requirements.

### Patch Changes

- 9d0a31b: Removed an unused `use-sync-external-store` dependency, which is no longer needed now that React 18 is the minimum supported version.
- Updated dependencies
  - @backstage/frontend-plugin-api@1.0.0
  - @backstage/errors@1.4.0
  - @backstage/version-bridge@1.1.0
  - @backstage/filter-predicates@0.2.1

## 0.2.0-next.0

### Minor Changes

- 1fba2bb: Added `TanStackPageRouter` for page-scoped TanStack routing with app-owned history, including `createTanStackPageRouter` and `TanStackPageContent` for plugin-owned route trees; `@tanstack/react-router` and `@tanstack/history` are peer dependencies. See the [1.57 migration notes](https://backstage.io/docs/frontend-system/architecture/migrations#157) for detailed migration steps and the [TanStack page router guide](https://backstage.io/docs/frontend-system/building-plugins/page-routers#use-tanstack-router) for setup, navigation blockers, and custom history requirements.

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.19.0-next.2
  - @backstage/filter-predicates@0.2.1-next.0
