# @backstage/frontend-adapter-react-router-v7

## 0.2.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@1.2.0-next.1

## 0.2.2-next.0

### Patch Changes

- 1020006: Updated to use the shared opaque type helper in `@backstage/types`. Existing type identifiers and supported versions are unchanged.
- Updated dependencies
  - @backstage/frontend-plugin-api@1.1.1-next.0
  - @backstage/types@1.3.0-next.0
  - @backstage/errors@1.4.2-next.0
  - @backstage/filter-predicates@0.2.3-next.0

## 0.2.1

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

- 1fba2bb: Added `ReactRouterV7PageRouter` for page-scoped React Router v7 routing with app-owned history; React Router v7 is a peer dependency. Render it inside a lazily loaded page or sub-page component to support relative links, nested routes, and route parameters. See the [1.57 migration notes](https://backstage.io/docs/frontend-system/architecture/migrations#157) for detailed migration steps and the [page router guide](https://backstage.io/docs/frontend-system/building-plugins/page-routers#use-react-router-v7) for setup and nesting examples.

### Patch Changes

- 9d0a31b: Removed an unused `use-sync-external-store` dependency, which is no longer needed now that React 18 is the minimum supported version.
- Updated dependencies
  - @backstage/frontend-plugin-api@1.0.0
  - @backstage/errors@1.4.0
  - @backstage/version-bridge@1.1.0
  - @backstage/filter-predicates@0.2.1

## 0.2.0-next.0

### Minor Changes

- 1fba2bb: Added `ReactRouterV7PageRouter` for page-scoped React Router v7 routing with app-owned history; React Router v7 is a peer dependency. Render it inside a lazily loaded page or sub-page component to support relative links, nested routes, and route parameters. See the [1.57 migration notes](https://backstage.io/docs/frontend-system/architecture/migrations#157) for detailed migration steps and the [page router guide](https://backstage.io/docs/frontend-system/building-plugins/page-routers#use-react-router-v7) for setup and nesting examples.

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.19.0-next.2
  - @backstage/filter-predicates@0.2.1-next.0
