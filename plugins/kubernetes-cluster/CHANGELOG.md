# @backstage/plugin-kubernetes-cluster

## 0.0.45-next.2

### Patch Changes

- 53108fe: Prepared the published types for the React 19 type definitions. React 19 itself is not supported yet.
- Updated dependencies
  - @backstage/plugin-catalog-react@4.1.1-next.2
  - @backstage/core-components@0.18.18-next.2
  - @backstage/plugin-kubernetes-react@0.7.1-next.2
  - @backstage/frontend-plugin-api@1.2.0-next.1
  - @backstage/ui@0.20.2-next.2
  - @backstage/core-plugin-api@1.13.2-next.1
  - @backstage/plugin-permission-react@0.5.9-next.1

## 0.0.45-next.1

### Patch Changes

- 1c664fe: The Kubernetes cluster page now uses Backstage UI components for its layout, headings and loading state. The package no longer depends on Material UI.
- Updated dependencies
  - @backstage/ui@0.20.2-next.1
  - @backstage/catalog-model@1.10.5-next.0
  - @backstage/plugin-catalog-react@4.1.1-next.1
  - @backstage/core-components@0.18.18-next.1
  - @backstage/frontend-plugin-api@1.1.1-next.0
  - @backstage/plugin-kubernetes-common@0.10.1-next.0
  - @backstage/plugin-kubernetes-react@0.7.1-next.1
  - @backstage/core-plugin-api@1.13.2-next.0
  - @backstage/plugin-permission-react@0.5.9-next.0

## 0.0.45-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.18-next.0
  - @backstage/plugin-catalog-react@4.1.1-next.0
  - @backstage/plugin-kubernetes-react@0.7.1-next.0

## 0.0.44

### Patch Changes

- bc202d5: Fixed published type declarations that imported packages not declared as dependencies, which could fail to resolve with package managers that don't hoist dependencies, such as pnpm.
- Updated dependencies
  - @backstage/core-components@0.18.17
  - @backstage/catalog-model@1.10.4
  - @backstage/plugin-catalog-react@4.1.0
  - @backstage/frontend-plugin-api@1.1.0
  - @backstage/plugin-kubernetes-react@0.7.0
  - @backstage/plugin-permission-react@0.5.8
  - @backstage/plugin-kubernetes-common@0.10.0
  - @backstage/core-plugin-api@1.13.1

## 0.0.44-next.2

### Patch Changes

- bc202d5: Fixed published type declarations that imported packages not declared as dependencies, which could fail to resolve with package managers that don't hoist dependencies, such as pnpm.
- Updated dependencies
  - @backstage/core-components@0.18.17-next.2
  - @backstage/plugin-catalog-react@4.0.1-next.2
  - @backstage/plugin-kubernetes-react@0.7.0-next.2
  - @backstage/plugin-permission-react@0.5.8-next.1
  - @backstage/plugin-kubernetes-common@0.10.0-next.0

## 0.0.44-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.17-next.1
  - @backstage/plugin-catalog-react@4.0.1-next.1
  - @backstage/core-plugin-api@1.13.1-next.0
  - @backstage/plugin-kubernetes-react@0.6.3-next.1
  - @backstage/plugin-permission-react@0.5.8-next.0

## 0.0.44-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.17-next.0
  - @backstage/plugin-catalog-react@4.0.1-next.0
  - @backstage/plugin-kubernetes-react@0.6.3-next.0

## 0.0.43

### Patch Changes

- 4bbc7a9: Removed explicit support for React 17: the peer dependency range for `react`, `react-dom` and `@types/react` is now `^18.0.0`. React 17 is no longer tested or guaranteed to work, although it may continue to work in some cases. See the [migration guide](https://backstage.io/docs/frontend-system/architecture/migrations#157).
- ca14116: Moved `kubernetes-models` and `@kubernetes-models/apimachinery` to dev dependencies, since they are only used for types. Backends no longer install `kubernetes-models` through `@backstage/plugin-kubernetes-common`.
- Updated dependencies
  - @backstage/core-plugin-api@1.13.0
  - @backstage/core-components@0.18.16
  - @backstage/plugin-catalog-react@4.0.0
  - @backstage/plugin-kubernetes-common@0.9.15
  - @backstage/plugin-kubernetes-react@0.6.2
  - @backstage/plugin-permission-react@0.5.7
  - @backstage/catalog-model@1.10.3

## 0.0.43-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.16-next.1
  - @backstage/catalog-model@1.10.3-next.0
  - @backstage/core-plugin-api@1.12.12-next.2
  - @backstage/plugin-catalog-react@4.0.0-next.2
  - @backstage/plugin-kubernetes-react@0.6.2-next.1
  - @backstage/plugin-kubernetes-common@0.9.15-next.2
  - @backstage/plugin-permission-react@0.5.7-next.1

## 0.0.43-next.0

### Patch Changes

- ca14116: Moved `kubernetes-models` and `@kubernetes-models/apimachinery` to dev dependencies, since they are only used for types. Backends no longer install `kubernetes-models` through `@backstage/plugin-kubernetes-common`.
- Updated dependencies
  - @backstage/plugin-kubernetes-common@0.9.15-next.0
  - @backstage/core-plugin-api@1.12.12-next.0
  - @backstage/plugin-catalog-react@4.0.0-next.0
  - @backstage/plugin-kubernetes-react@0.6.2-next.0
  - @backstage/core-components@0.18.16-next.0
  - @backstage/plugin-permission-react@0.5.7-next.0

## 0.0.42

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@3.3.0
  - @backstage/core-components@0.18.15
  - @backstage/plugin-kubernetes-react@0.6.1
  - @backstage/catalog-model@1.10.2
  - @backstage/core-plugin-api@1.12.11
  - @backstage/plugin-kubernetes-common@0.9.14
  - @backstage/plugin-permission-react@0.5.6

## 0.0.42-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@3.3.0-next.2
  - @backstage/core-components@0.18.15-next.3

## 0.0.42-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.15-next.0
  - @backstage/core-plugin-api@1.12.11-next.0
  - @backstage/plugin-permission-react@0.5.6-next.0
  - @backstage/catalog-model@1.10.2-next.0
  - @backstage/plugin-catalog-react@3.2.4-next.0
  - @backstage/plugin-kubernetes-react@0.6.1-next.0
  - @backstage/plugin-kubernetes-common@0.9.14-next.0

## 0.0.41

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.14
  - @backstage/catalog-model@1.10.1
  - @backstage/plugin-catalog-react@3.2.3
  - @backstage/plugin-kubernetes-react@0.6.0
  - @backstage/plugin-kubernetes-common@0.9.13
  - @backstage/core-plugin-api@1.12.10
  - @backstage/plugin-permission-react@0.5.5

## 0.0.41-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-kubernetes-react@0.6.0-next.2
  - @backstage/plugin-catalog-react@3.2.3-next.2
  - @backstage/core-components@0.18.14-next.2
  - @backstage/core-plugin-api@1.12.10-next.1
  - @backstage/plugin-permission-react@0.5.5-next.1
  - @backstage/plugin-kubernetes-common@0.9.13-next.1

## 0.0.41-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.14-next.1
  - @backstage/plugin-kubernetes-react@0.5.24-next.1
  - @backstage/plugin-catalog-react@3.2.3-next.1
  - @backstage/core-plugin-api@1.12.10-next.0
  - @backstage/plugin-permission-react@0.5.5-next.0

## 0.0.41-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@3.2.2-next.0
  - @backstage/plugin-kubernetes-common@0.9.13-next.0
  - @backstage/core-components@0.18.14-next.0
  - @backstage/plugin-kubernetes-react@0.5.24-next.0

## 0.0.40

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.10.0
  - @backstage/core-components@0.18.13
  - @backstage/plugin-kubernetes-react@0.5.23
  - @backstage/core-plugin-api@1.12.9
  - @backstage/plugin-catalog-react@3.2.1
  - @backstage/plugin-permission-react@0.5.4

## 0.0.40-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@3.2.1-next.2
  - @backstage/core-plugin-api@1.12.9-next.0
  - @backstage/core-components@0.18.13-next.2
  - @backstage/plugin-kubernetes-react@0.5.23-next.1
  - @backstage/plugin-permission-react@0.5.4-next.0

## 0.0.40-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.13-next.0
  - @backstage/plugin-kubernetes-react@0.5.23-next.0
  - @backstage/plugin-catalog-react@3.2.1-next.0

## 0.0.39

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@3.2.0
  - @backstage/core-components@0.18.12
  - @backstage/plugin-kubernetes-react@0.5.22
  - @backstage/core-plugin-api@1.12.8
  - @backstage/plugin-permission-react@0.5.3

## 0.0.39-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@3.2.0-next.0
  - @backstage/core-components@0.18.12-next.0
  - @backstage/core-plugin-api@1.12.8-next.0
  - @backstage/plugin-kubernetes-react@0.5.21-next.0
  - @backstage/plugin-permission-react@0.5.3-next.0

## 0.0.38

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@3.1.0
  - @backstage/core-components@0.18.11
  - @backstage/core-plugin-api@1.12.7
  - @backstage/plugin-kubernetes-react@0.5.20
  - @backstage/plugin-permission-react@0.5.2

## 0.0.38-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.11-next.1
  - @backstage/core-plugin-api@1.12.7-next.0
  - @backstage/plugin-catalog-react@3.0.1-next.1
  - @backstage/plugin-kubernetes-react@0.5.20-next.1
  - @backstage/plugin-permission-react@0.5.2-next.0

## 0.0.38-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@3.0.1-next.0
  - @backstage/core-components@0.18.11-next.0
  - @backstage/plugin-kubernetes-react@0.5.20-next.0

## 0.0.37

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.9.0
  - @backstage/core-components@0.18.10
  - @backstage/core-plugin-api@1.12.6
  - @backstage/plugin-kubernetes-common@0.9.12
  - @backstage/plugin-catalog-react@3.0.0
  - @backstage/plugin-kubernetes-react@0.5.19
  - @backstage/plugin-permission-react@0.5.1

## 0.0.37-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.10-next.0
  - @backstage/plugin-catalog-react@2.1.5-next.0
  - @backstage/plugin-kubernetes-react@0.5.19-next.0
  - @backstage/catalog-model@1.8.1-next.0
  - @backstage/core-plugin-api@1.12.6-next.0
  - @backstage/plugin-kubernetes-common@0.9.12-next.0
  - @backstage/plugin-permission-react@0.5.1-next.0

## 0.0.36

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.8.0
  - @backstage/plugin-catalog-react@2.1.2
  - @backstage/core-components@0.18.9
  - @backstage/plugin-permission-react@0.5.0
  - @backstage/core-plugin-api@1.12.5
  - @backstage/plugin-kubernetes-common@0.9.11
  - @backstage/plugin-kubernetes-react@0.5.18

## 0.0.36-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.9-next.1
  - @backstage/plugin-catalog-react@2.1.2-next.2
  - @backstage/catalog-model@1.7.8-next.0
  - @backstage/core-plugin-api@1.12.5-next.2
  - @backstage/plugin-kubernetes-react@0.5.18-next.1
  - @backstage/plugin-kubernetes-common@0.9.11-next.0
  - @backstage/plugin-permission-react@0.4.42-next.1

## 0.0.36-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@2.1.1-next.0
  - @backstage/core-components@0.18.9-next.0
  - @backstage/plugin-kubernetes-react@0.5.18-next.0
  - @backstage/core-plugin-api@1.12.5-next.0
  - @backstage/catalog-model@1.7.7
  - @backstage/plugin-kubernetes-common@0.9.10
  - @backstage/plugin-permission-react@0.4.42-next.0

## 0.0.35

### Patch Changes

- 0be2541: Promoted the plugin's translation ref to the stable package entry point. It was previously only available through the alpha entry point.
- Updated dependencies
  - @backstage/plugin-catalog-react@2.1.0
  - @backstage/core-plugin-api@1.12.4
  - @backstage/core-components@0.18.8
  - @backstage/plugin-permission-react@0.4.41
  - @backstage/plugin-kubernetes-react@0.5.17
  - @backstage/catalog-model@1.7.7

## 0.0.35-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@2.1.0-next.1
  - @backstage/catalog-model@1.7.6
  - @backstage/core-components@0.18.8-next.0
  - @backstage/core-plugin-api@1.12.4-next.0
  - @backstage/plugin-kubernetes-common@0.9.10
  - @backstage/plugin-kubernetes-react@0.5.17-next.0
  - @backstage/plugin-permission-react@0.4.41-next.0

## 0.0.35-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@2.0.1-next.0
  - @backstage/catalog-model@1.7.6
  - @backstage/core-components@0.18.8-next.0
  - @backstage/core-plugin-api@1.12.4-next.0
  - @backstage/plugin-kubernetes-common@0.9.10
  - @backstage/plugin-kubernetes-react@0.5.17-next.0
  - @backstage/plugin-permission-react@0.4.41-next.0

## 0.0.34

### Patch Changes

- a7e0d50: Updated `react-router-dom` peer dependency to `^6.30.2` and explicitly disabled v7 future flags to suppress deprecation warnings.
- Updated dependencies
  - @backstage/plugin-catalog-react@2.0.0
  - @backstage/core-components@0.18.7
  - @backstage/plugin-kubernetes-react@0.5.16
  - @backstage/plugin-kubernetes-common@0.9.10
  - @backstage/core-plugin-api@1.12.3
  - @backstage/plugin-permission-react@0.4.40

## 0.0.34-next.2

### Patch Changes

- a7e0d50: Prepare for React Router v7 migration by updating to v6.30.2 across all NFS packages and enabling v7 future flags. Convert routes from splat paths to parent/child structure with Outlet components.
- Updated dependencies
  - @backstage/plugin-catalog-react@2.0.0-next.2
  - @backstage/plugin-kubernetes-react@0.5.16-next.2
  - @backstage/core-components@0.18.7-next.2
  - @backstage/core-plugin-api@1.12.3-next.1
  - @backstage/plugin-permission-react@0.4.40-next.1

## 0.0.34-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.22.0-next.1
  - @backstage/plugin-kubernetes-common@0.9.10-next.1
  - @backstage/plugin-kubernetes-react@0.5.16-next.1
  - @backstage/core-components@0.18.7-next.1

## 0.0.34-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.21.6-next.0
  - @backstage/core-components@0.18.6-next.0
  - @backstage/plugin-kubernetes-react@0.5.16-next.0
  - @backstage/core-plugin-api@1.12.2-next.0
  - @backstage/catalog-model@1.7.6
  - @backstage/plugin-kubernetes-common@0.9.10-next.0
  - @backstage/plugin-permission-react@0.4.40-next.0

## 0.0.33

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.5
  - @backstage/plugin-catalog-react@1.21.5
  - @backstage/plugin-kubernetes-react@0.5.15

## 0.0.33-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.5-next.0
  - @backstage/plugin-catalog-react@1.21.5-next.1
  - @backstage/plugin-kubernetes-react@0.5.15-next.0

## 0.0.33-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.21.5-next.0

## 0.0.32

### Patch Changes

- 2bae83a: Bumped dev dependencies `@types/node`
- Updated dependencies
  - @backstage/plugin-kubernetes-react@0.5.14
  - @backstage/core-components@0.18.4
  - @backstage/plugin-catalog-react@1.21.4
  - @backstage/plugin-kubernetes-common@0.9.9
  - @backstage/core-plugin-api@1.12.1
  - @backstage/plugin-permission-react@0.4.39

## 0.0.32-next.2

### Patch Changes

- 2bae83a: Bumped dev dependencies `@types/node`
- Updated dependencies
  - @backstage/plugin-catalog-react@1.21.4-next.2
  - @backstage/core-components@0.18.4-next.2
  - @backstage/catalog-model@1.7.6
  - @backstage/core-plugin-api@1.12.1-next.0
  - @backstage/plugin-kubernetes-common@0.9.9-next.0
  - @backstage/plugin-kubernetes-react@0.5.14-next.1
  - @backstage/plugin-permission-react@0.4.39-next.0

## 0.0.32-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-kubernetes-react@0.5.14-next.1
  - @backstage/core-components@0.18.4-next.1
  - @backstage/plugin-catalog-react@1.21.4-next.1
  - @backstage/plugin-kubernetes-common@0.9.9-next.0

## 0.0.32-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-kubernetes-react@0.5.14-next.0
  - @backstage/core-plugin-api@1.12.1-next.0
  - @backstage/plugin-catalog-react@1.21.4-next.0
  - @backstage/core-components@0.18.4-next.0
  - @backstage/plugin-permission-react@0.4.39-next.0
  - @backstage/catalog-model@1.7.6
  - @backstage/plugin-kubernetes-common@0.9.8

## 0.0.31

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.21.3
  - @backstage/core-components@0.18.3
  - @backstage/plugin-kubernetes-common@0.9.8
  - @backstage/plugin-kubernetes-react@0.5.13
  - @backstage/core-plugin-api@1.12.0
  - @backstage/plugin-permission-react@0.4.38
  - @backstage/catalog-model@1.7.6

## 0.0.31-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-kubernetes-react@0.5.13-next.0
  - @backstage/plugin-permission-react@0.4.38-next.0
  - @backstage/plugin-catalog-react@1.21.3-next.0
  - @backstage/core-plugin-api@1.11.2-next.0
  - @backstage/core-components@0.18.3-next.0
  - @backstage/catalog-model@1.7.6-next.0
  - @backstage/plugin-kubernetes-common@0.9.8-next.0

## 0.0.30

### Patch Changes

- 99fcf98: Removed unused dependencies
- Updated dependencies
  - @backstage/plugin-catalog-react@1.21.2
  - @backstage/plugin-kubernetes-react@0.5.12
  - @backstage/core-components@0.18.2
  - @backstage/plugin-kubernetes-common@0.9.7
  - @backstage/core-plugin-api@1.11.1
  - @backstage/plugin-permission-react@0.4.37

## 0.0.30-next.2

### Patch Changes

- 99fcf98: Removed unused dependencies
- Updated dependencies
  - @backstage/core-components@0.18.2-next.3

## 0.0.30-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.2-next.1
  - @backstage/core-plugin-api@1.11.1-next.0
  - @backstage/plugin-permission-react@0.4.37-next.0
  - @backstage/plugin-catalog-react@1.21.2-next.1
  - @backstage/plugin-kubernetes-react@0.5.12-next.1
  - @backstage/plugin-kubernetes-common@0.9.7-next.1

## 0.0.30-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.21.2-next.0
  - @backstage/core-components@0.18.2-next.0
  - @backstage/plugin-kubernetes-common@0.9.7-next.0
  - @backstage/plugin-kubernetes-react@0.5.12-next.0
  - @backstage/catalog-model@1.7.5
  - @backstage/core-plugin-api@1.11.0
  - @backstage/plugin-permission-react@0.4.36

## 0.0.29

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.21.0
  - @backstage/core-plugin-api@1.11.0
  - @backstage/core-components@0.18.0
  - @backstage/plugin-kubernetes-react@0.5.11

## 0.0.29-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.21.0-next.2
  - @backstage/core-components@0.17.6-next.1

## 0.0.29-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.20.2-next.1
  - @backstage/core-components@0.17.6-next.0
  - @backstage/plugin-kubernetes-react@0.5.11-next.0

## 0.0.29-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.20.2-next.0
  - @backstage/catalog-model@1.7.5
  - @backstage/core-components@0.17.5
  - @backstage/core-plugin-api@1.10.9
  - @backstage/plugin-kubernetes-common@0.9.6
  - @backstage/plugin-kubernetes-react@0.5.10
  - @backstage/plugin-permission-react@0.4.36

## 0.0.28

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.5
  - @backstage/plugin-catalog-react@1.20.0
  - @backstage/plugin-kubernetes-react@0.5.10

## 0.0.28-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.20.0-next.1
  - @backstage/core-components@0.17.5-next.0
  - @backstage/catalog-model@1.7.5
  - @backstage/core-plugin-api@1.10.9
  - @backstage/plugin-kubernetes-common@0.9.6
  - @backstage/plugin-kubernetes-react@0.5.10-next.0
  - @backstage/plugin-permission-react@0.4.36

## 0.0.28-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.19.2-next.0

## 0.0.27

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.19.1
  - @backstage/catalog-model@1.7.5
  - @backstage/core-components@0.17.4
  - @backstage/core-plugin-api@1.10.9
  - @backstage/plugin-kubernetes-common@0.9.6
  - @backstage/plugin-kubernetes-react@0.5.9
  - @backstage/plugin-permission-react@0.4.36

## 0.0.27-next.1

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.7.5-next.0
  - @backstage/plugin-catalog-react@1.19.1-next.1
  - @backstage/core-components@0.17.4-next.1
  - @backstage/core-plugin-api@1.10.9-next.0
  - @backstage/plugin-permission-react@0.4.36-next.0
  - @backstage/plugin-kubernetes-common@0.9.6-next.0
  - @backstage/plugin-kubernetes-react@0.5.9-next.1

## 0.0.27-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.19.1-next.0
  - @backstage/core-components@0.17.4-next.0
  - @backstage/catalog-model@1.7.4
  - @backstage/core-plugin-api@1.10.8
  - @backstage/plugin-kubernetes-common@0.9.5
  - @backstage/plugin-kubernetes-react@0.5.9-next.0
  - @backstage/plugin-permission-react@0.4.35

## 0.0.26

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.3
  - @backstage/plugin-kubernetes-react@0.5.8
  - @backstage/core-plugin-api@1.10.8
  - @backstage/plugin-catalog-react@1.19.0
  - @backstage/catalog-model@1.7.4
  - @backstage/plugin-kubernetes-common@0.9.5
  - @backstage/plugin-permission-react@0.4.35

## 0.0.26-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.3-next.0
  - @backstage/plugin-catalog-react@1.19.0-next.2
  - @backstage/plugin-kubernetes-react@0.5.8-next.0
  - @backstage/catalog-model@1.7.4
  - @backstage/core-plugin-api@1.10.7
  - @backstage/plugin-kubernetes-common@0.9.5
  - @backstage/plugin-permission-react@0.4.34

## 0.0.26-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.18.1-next.1
  - @backstage/catalog-model@1.7.4
  - @backstage/core-components@0.17.2
  - @backstage/core-plugin-api@1.10.7
  - @backstage/plugin-kubernetes-common@0.9.5
  - @backstage/plugin-kubernetes-react@0.5.7
  - @backstage/plugin-permission-react@0.4.34

## 0.0.26-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.18.1-next.0

## 0.0.25

### Patch Changes

- 72d019d: Removed various typos
- Updated dependencies
  - @backstage/plugin-kubernetes-react@0.5.7
  - @backstage/core-components@0.17.2
  - @backstage/catalog-model@1.7.4
  - @backstage/plugin-catalog-react@1.18.0
  - @backstage/plugin-kubernetes-common@0.9.5
  - @backstage/core-plugin-api@1.10.7
  - @backstage/plugin-permission-react@0.4.34

## 0.0.25-next.3

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.2-next.1
  - @backstage/core-plugin-api@1.10.7-next.0
  - @backstage/plugin-catalog-react@1.18.0-next.3
  - @backstage/plugin-kubernetes-react@0.5.7-next.1
  - @backstage/catalog-model@1.7.3
  - @backstage/plugin-kubernetes-common@0.9.5-next.0
  - @backstage/plugin-permission-react@0.4.34-next.1

## 0.0.25-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.7-next.0
  - @backstage/core-components@0.17.2-next.1
  - @backstage/plugin-catalog-react@1.18.0-next.2
  - @backstage/plugin-kubernetes-react@0.5.7-next.1
  - @backstage/plugin-permission-react@0.4.34-next.1
  - @backstage/catalog-model@1.7.3
  - @backstage/plugin-kubernetes-common@0.9.5-next.0

## 0.0.25-next.1

### Patch Changes

- 72d019d: Removed various typos
- Updated dependencies
  - @backstage/plugin-kubernetes-react@0.5.7-next.0
  - @backstage/core-components@0.17.2-next.0
  - @backstage/plugin-catalog-react@1.18.0-next.1
  - @backstage/plugin-kubernetes-common@0.9.5-next.0
  - @backstage/catalog-model@1.7.3
  - @backstage/core-plugin-api@1.10.6
  - @backstage/plugin-permission-react@0.4.34-next.0

## 0.0.25-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.18.0-next.0
  - @backstage/catalog-model@1.7.3
  - @backstage/core-components@0.17.1
  - @backstage/core-plugin-api@1.10.6
  - @backstage/plugin-kubernetes-common@0.9.4
  - @backstage/plugin-kubernetes-react@0.5.6
  - @backstage/plugin-permission-react@0.4.33

## 0.0.24

### Patch Changes

- a47fd39: Removes instances of default React imports, a necessary update for the upcoming React 19 migration.

  <https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html>

- Updated dependencies
  - @backstage/plugin-catalog-react@1.17.0
  - @backstage/core-components@0.17.1
  - @backstage/core-plugin-api@1.10.6
  - @backstage/plugin-kubernetes-react@0.5.6
  - @backstage/plugin-permission-react@0.4.33
  - @backstage/catalog-model@1.7.3
  - @backstage/plugin-kubernetes-common@0.9.4

## 0.0.24-next.2

### Patch Changes

- a47fd39: Removes instances of default React imports, a necessary update for the upcoming React 19 migration.

  <https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html>

- Updated dependencies
  - @backstage/core-components@0.17.1-next.1
  - @backstage/core-plugin-api@1.10.6-next.0
  - @backstage/plugin-kubernetes-react@0.5.6-next.1
  - @backstage/plugin-permission-react@0.4.33-next.0
  - @backstage/plugin-catalog-react@1.17.0-next.2
  - @backstage/catalog-model@1.7.3
  - @backstage/plugin-kubernetes-common@0.9.4

## 0.0.24-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.1-next.0
  - @backstage/plugin-catalog-react@1.16.1-next.1
  - @backstage/plugin-kubernetes-react@0.5.6-next.0
  - @backstage/catalog-model@1.7.3
  - @backstage/core-plugin-api@1.10.5
  - @backstage/plugin-kubernetes-common@0.9.4
  - @backstage/plugin-permission-react@0.4.32

## 0.0.24-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.16.1-next.0
  - @backstage/catalog-model@1.7.3
  - @backstage/core-components@0.17.0
  - @backstage/core-plugin-api@1.10.5
  - @backstage/plugin-kubernetes-common@0.9.4
  - @backstage/plugin-kubernetes-react@0.5.5
  - @backstage/plugin-permission-react@0.4.32

## 0.0.23

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.0
  - @backstage/core-plugin-api@1.10.5
  - @backstage/plugin-kubernetes-common@0.9.4
  - @backstage/plugin-catalog-react@1.16.0
  - @backstage/plugin-kubernetes-react@0.5.5
  - @backstage/plugin-permission-react@0.4.32
  - @backstage/catalog-model@1.7.3

## 0.0.23-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.16.0-next.2
  - @backstage/core-components@0.16.5-next.1
  - @backstage/catalog-model@1.7.3
  - @backstage/core-plugin-api@1.10.4
  - @backstage/plugin-kubernetes-common@0.9.4-next.0
  - @backstage/plugin-kubernetes-react@0.5.5-next.2
  - @backstage/plugin-permission-react@0.4.31

## 0.0.23-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.5-next.0
  - @backstage/plugin-catalog-react@1.16.0-next.1
  - @backstage/catalog-model@1.7.3
  - @backstage/core-plugin-api@1.10.4
  - @backstage/plugin-kubernetes-common@0.9.4-next.0
  - @backstage/plugin-kubernetes-react@0.5.5-next.1
  - @backstage/plugin-permission-react@0.4.31

## 0.0.23-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-kubernetes-common@0.9.4-next.0
  - @backstage/plugin-catalog-react@1.16.0-next.0
  - @backstage/plugin-kubernetes-react@0.5.5-next.0

## 0.0.22

### Patch Changes

- d80b08f: Improved rendering of Kubernetes resources' metadata.
- ca3da29: The `/clusters` endpoint is now protected by the `kubernetes.clusters.read` permission.
  The `/services/:serviceId` endpoint is now protected by the `kubernetes.resources.read` permission.
  The `/resources` endpoints are now protected by the `kubernetes.resources.read` permission.
- 58ec9e7: Removed older versions of React packages as a preparatory step for upgrading to React 19. This commit does not introduce any functional changes, but removes dependencies on previous React versions, allowing for a cleaner upgrade path in subsequent commits.
- Updated dependencies
  - @backstage/plugin-kubernetes-react@0.5.4
  - @backstage/core-components@0.16.4
  - @backstage/plugin-kubernetes-common@0.9.3
  - @backstage/plugin-catalog-react@1.15.2
  - @backstage/core-plugin-api@1.10.4
  - @backstage/plugin-permission-react@0.4.31
  - @backstage/catalog-model@1.7.3

## 0.0.22-next.3

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.7.3
  - @backstage/core-components@0.16.4-next.1
  - @backstage/core-plugin-api@1.10.4-next.0
  - @backstage/plugin-catalog-react@1.15.2-next.3
  - @backstage/plugin-kubernetes-common@0.9.3-next.1
  - @backstage/plugin-kubernetes-react@0.5.4-next.2
  - @backstage/plugin-permission-react@0.4.31-next.0

## 0.0.22-next.2

### Patch Changes

- ca3da29: The `/clusters` endpoint is now protected by the `kubernetes.clusters.read` permission.
  The `/services/:serviceId` endpoint is now protected by the `kubernetes.resources.read` permission.
  The `/resources` endpoints are now protected by the `kubernetes.resources.read` permission.
- Updated dependencies
  - @backstage/core-components@0.16.4-next.1
  - @backstage/plugin-kubernetes-common@0.9.3-next.1
  - @backstage/plugin-catalog-react@1.15.2-next.2
  - @backstage/catalog-model@1.7.3
  - @backstage/core-plugin-api@1.10.4-next.0
  - @backstage/plugin-kubernetes-react@0.5.4-next.2
  - @backstage/plugin-permission-react@0.4.31-next.0

## 0.0.22-next.1

### Patch Changes

- d80b08f: Improved rendering of Kubernetes resources' metadata.
- 58ec9e7: Removed older versions of React packages as a preparatory step for upgrading to React 19. This commit does not introduce any functional changes, but removes dependencies on previous React versions, allowing for a cleaner upgrade path in subsequent commits.
- Updated dependencies
  - @backstage/plugin-kubernetes-react@0.5.4-next.1
  - @backstage/core-components@0.16.4-next.0
  - @backstage/core-plugin-api@1.10.4-next.0
  - @backstage/plugin-catalog-react@1.15.2-next.1
  - @backstage/catalog-model@1.7.3
  - @backstage/plugin-kubernetes-common@0.9.3-next.0

## 0.0.22-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-kubernetes-react@0.5.4-next.0
  - @backstage/plugin-kubernetes-common@0.9.3-next.0
  - @backstage/catalog-model@1.7.3
  - @backstage/core-components@0.16.3
  - @backstage/core-plugin-api@1.10.3
  - @backstage/plugin-catalog-react@1.15.2-next.0

## 0.0.21

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.15.1
  - @backstage/core-plugin-api@1.10.3
  - @backstage/core-components@0.16.3
  - @backstage/catalog-model@1.7.3
  - @backstage/plugin-kubernetes-common@0.9.2
  - @backstage/plugin-kubernetes-react@0.5.3

## 0.0.21-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.3-next.0
  - @backstage/plugin-catalog-react@1.15.1-next.1
  - @backstage/core-components@0.16.3-next.0
  - @backstage/plugin-kubernetes-react@0.5.3-next.0
  - @backstage/catalog-model@1.7.3-next.0
  - @backstage/plugin-kubernetes-common@0.9.2-next.0

## 0.0.21-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.15.1-next.0

## 0.0.20

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.15.0
  - @backstage/core-components@0.16.2
  - @backstage/catalog-model@1.7.2
  - @backstage/core-plugin-api@1.10.2
  - @backstage/plugin-kubernetes-common@0.9.1
  - @backstage/plugin-kubernetes-react@0.5.2

## 0.0.20-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.14.3-next.2
  - @backstage/catalog-model@1.7.2-next.0
  - @backstage/core-components@0.16.2-next.2
  - @backstage/core-plugin-api@1.10.2-next.0
  - @backstage/plugin-kubernetes-common@0.9.1-next.0
  - @backstage/plugin-kubernetes-react@0.5.2-next.2

## 0.0.20-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.14.3-next.1
  - @backstage/core-components@0.16.2-next.1
  - @backstage/catalog-model@1.7.1
  - @backstage/core-plugin-api@1.10.1
  - @backstage/plugin-kubernetes-common@0.9.0
  - @backstage/plugin-kubernetes-react@0.5.2-next.1

## 0.0.20-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.14.3-next.0
  - @backstage/catalog-model@1.7.1
  - @backstage/core-components@0.16.2-next.0
  - @backstage/core-plugin-api@1.10.1
  - @backstage/plugin-kubernetes-common@0.9.0
  - @backstage/plugin-kubernetes-react@0.5.2-next.0

## 0.0.18

### Patch Changes

- 702f41d: Bumped dev dependencies `@types/node`
- Updated dependencies
  - @backstage/plugin-kubernetes-react@0.5.0
  - @backstage/plugin-catalog-react@1.14.1
  - @backstage/core-components@0.16.0
  - @backstage/plugin-kubernetes-common@0.9.0
  - @backstage/catalog-model@1.7.1
  - @backstage/core-plugin-api@1.10.1

## 0.0.18-next.3

### Patch Changes

- Updated dependencies
  - @backstage/plugin-kubernetes-react@0.5.0-next.2
  - @backstage/core-components@0.16.0-next.2
  - @backstage/plugin-catalog-react@1.14.1-next.3
  - @backstage/catalog-model@1.7.0
  - @backstage/core-plugin-api@1.10.0
  - @backstage/plugin-kubernetes-common@0.9.0-next.0

## 0.0.18-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.14.1-next.2
  - @backstage/catalog-model@1.7.0
  - @backstage/core-components@0.16.0-next.1
  - @backstage/core-plugin-api@1.10.0
  - @backstage/plugin-kubernetes-common@0.9.0-next.0
  - @backstage/plugin-kubernetes-react@0.5.0-next.1

## 0.0.18-next.1

### Patch Changes

- 702f41d: Bumped dev dependencies `@types/node`
- Updated dependencies
  - @backstage/plugin-kubernetes-common@0.9.0-next.0
  - @backstage/plugin-kubernetes-react@0.5.0-next.1
  - @backstage/catalog-model@1.7.0
  - @backstage/core-components@0.16.0-next.1
  - @backstage/core-plugin-api@1.10.0
  - @backstage/plugin-catalog-react@1.14.1-next.1

## 0.0.18-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.0-next.0
  - @backstage/catalog-model@1.7.0
  - @backstage/core-plugin-api@1.10.0
  - @backstage/plugin-catalog-react@1.14.1-next.0
  - @backstage/plugin-kubernetes-common@0.8.3
  - @backstage/plugin-kubernetes-react@0.4.5-next.0

## 0.0.17

### Patch Changes

- e969dc7: Move `@types/react` to a peer dependency.
- 605e0bb: Updated dependency `@kubernetes-models/base` to `^5.0.0`.
- 276cd3d: Updated dependency `@kubernetes-models/apimachinery` to `^2.0.0`.
- Updated dependencies
  - @backstage/core-components@0.15.1
  - @backstage/core-plugin-api@1.10.0
  - @backstage/plugin-kubernetes-react@0.4.4
  - @backstage/plugin-catalog-react@1.14.0
  - @backstage/catalog-model@1.7.0
  - @backstage/plugin-kubernetes-common@0.8.3

## 0.0.17-next.2

### Patch Changes

- 276cd3d: Updated dependency `@kubernetes-models/apimachinery` to `^2.0.0`.
- Updated dependencies
  - @backstage/plugin-catalog-react@1.14.0-next.2
  - @backstage/plugin-kubernetes-react@0.4.4-next.2
  - @backstage/catalog-model@1.7.0
  - @backstage/core-components@0.15.1-next.2
  - @backstage/core-plugin-api@1.10.0-next.1
  - @backstage/plugin-kubernetes-common@0.8.3

## 0.0.17-next.1

### Patch Changes

- e969dc7: Move `@types/react` to a peer dependency.
- 605e0bb: Updated dependency `@kubernetes-models/base` to `^5.0.0`.
- Updated dependencies
  - @backstage/core-components@0.15.1-next.1
  - @backstage/core-plugin-api@1.10.0-next.1
  - @backstage/plugin-kubernetes-react@0.4.4-next.1
  - @backstage/plugin-catalog-react@1.14.0-next.1
  - @backstage/catalog-model@1.7.0
  - @backstage/plugin-kubernetes-common@0.8.3

## 0.0.16-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.15.1-next.0
  - @backstage/core-plugin-api@1.10.0-next.0
  - @backstage/plugin-catalog-react@1.13.1-next.0
  - @backstage/catalog-model@1.7.0
  - @backstage/plugin-kubernetes-common@0.8.3
  - @backstage/plugin-kubernetes-react@0.4.4-next.0

## 0.0.15

### Patch Changes

- 836127c: Updated dependency `@testing-library/react` to `^16.0.0`.
- Updated dependencies
  - @backstage/core-components@0.15.0
  - @backstage/plugin-catalog-react@1.13.0
  - @backstage/catalog-model@1.7.0
  - @backstage/core-plugin-api@1.9.4
  - @backstage/plugin-kubernetes-react@0.4.3
  - @backstage/plugin-kubernetes-common@0.8.3

## 0.0.15-next.2

### Patch Changes

- 836127c: Updated dependency `@testing-library/react` to `^16.0.0`.
- Updated dependencies
  - @backstage/core-components@0.14.11-next.1
  - @backstage/plugin-catalog-react@1.13.0-next.2
  - @backstage/core-plugin-api@1.9.4-next.0
  - @backstage/plugin-kubernetes-react@0.4.3-next.1
  - @backstage/catalog-model@1.6.0
  - @backstage/plugin-kubernetes-common@0.8.2

## 0.0.15-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.11-next.0
  - @backstage/plugin-catalog-react@1.12.4-next.1
  - @backstage/catalog-model@1.6.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/plugin-kubernetes-common@0.8.2
  - @backstage/plugin-kubernetes-react@0.4.3-next.0

## 0.0.15-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.12.4-next.0
  - @backstage/catalog-model@1.6.0
  - @backstage/core-components@0.14.10
  - @backstage/core-plugin-api@1.9.3
  - @backstage/plugin-kubernetes-common@0.8.2
  - @backstage/plugin-kubernetes-react@0.4.2

## 0.0.14

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.12.3
  - @backstage/plugin-kubernetes-react@0.4.2
  - @backstage/core-components@0.14.10
  - @backstage/catalog-model@1.6.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/plugin-kubernetes-common@0.8.2

## 0.0.14-next.3

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.6.0-next.0
  - @backstage/plugin-catalog-react@1.12.3-next.3
  - @backstage/core-components@0.14.10-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/plugin-kubernetes-common@0.8.2-next.2
  - @backstage/plugin-kubernetes-react@0.4.2-next.3

## 0.0.14-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.12.3-next.2
  - @backstage/plugin-kubernetes-common@0.8.2-next.1
  - @backstage/catalog-model@1.5.0
  - @backstage/core-components@0.14.10-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/plugin-kubernetes-react@0.4.2-next.2

## 0.0.14-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.12.3-next.1
  - @backstage/plugin-kubernetes-common@0.8.2-next.0
  - @backstage/catalog-model@1.5.0
  - @backstage/core-components@0.14.10-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/plugin-kubernetes-react@0.4.2-next.1

## 0.0.14-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.12.3-next.0
  - @backstage/core-components@0.14.10-next.0
  - @backstage/catalog-model@1.5.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/plugin-kubernetes-common@0.8.1
  - @backstage/plugin-kubernetes-react@0.4.2-next.0

## 0.0.13

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.9
  - @backstage/plugin-catalog-react@1.12.2
  - @backstage/plugin-kubernetes-react@0.4.1
  - @backstage/plugin-kubernetes-common@0.8.1
  - @backstage/catalog-model@1.5.0
  - @backstage/core-plugin-api@1.9.3

## 0.0.13-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.9-next.1
  - @backstage/plugin-kubernetes-react@0.4.1-next.1
  - @backstage/plugin-catalog-react@1.12.2-next.2

## 0.0.13-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.12.2-next.1
  - @backstage/core-components@0.14.9-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/plugin-kubernetes-react@0.4.1-next.0
  - @backstage/catalog-model@1.5.0
  - @backstage/plugin-kubernetes-common@0.8.0

## 0.0.13-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.9-next.0
  - @backstage/plugin-catalog-react@1.12.2-next.0
  - @backstage/plugin-kubernetes-react@0.4.1-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/catalog-model@1.5.0
  - @backstage/plugin-kubernetes-common@0.8.0

## 0.0.12

### Patch Changes

- d44a20a: Added additional plugin metadata to `package.json`.
- Updated dependencies
  - @backstage/core-components@0.14.8
  - @backstage/plugin-kubernetes-react@0.4.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/plugin-kubernetes-common@0.8.0
  - @backstage/plugin-catalog-react@1.12.1
  - @backstage/catalog-model@1.5.0

## 0.0.12-next.3

### Patch Changes

- d44a20a: Added additional plugin metadata to `package.json`.
- Updated dependencies
  - @backstage/core-components@0.14.8-next.2
  - @backstage/plugin-kubernetes-common@0.8.0-next.1
  - @backstage/plugin-kubernetes-react@0.4.0-next.3
  - @backstage/plugin-catalog-react@1.12.1-next.2
  - @backstage/catalog-model@1.5.0
  - @backstage/core-plugin-api@1.9.3-next.0

## 0.0.12-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.8-next.1
  - @backstage/core-plugin-api@1.9.3-next.0
  - @backstage/plugin-catalog-react@1.12.1-next.1
  - @backstage/plugin-kubernetes-react@0.4.0-next.2
  - @backstage/catalog-model@1.5.0
  - @backstage/plugin-kubernetes-common@0.8.0-next.0

## 0.0.12-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-kubernetes-react@0.4.0-next.1
  - @backstage/plugin-kubernetes-common@0.8.0-next.0
  - @backstage/plugin-catalog-react@1.12.1-next.0

## 0.0.12-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.8-next.0
  - @backstage/catalog-model@1.5.0
  - @backstage/core-plugin-api@1.9.2
  - @backstage/plugin-catalog-react@1.12.1-next.0
  - @backstage/plugin-kubernetes-common@0.7.6
  - @backstage/plugin-kubernetes-react@0.3.6-next.0

## 0.0.11

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.7
  - @backstage/catalog-model@1.5.0
  - @backstage/plugin-catalog-react@1.12.0
  - @backstage/plugin-kubernetes-react@0.3.5
  - @backstage/plugin-kubernetes-common@0.7.6

## 0.0.11-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.12.0-next.2
  - @backstage/core-components@0.14.7-next.2

## 0.0.11-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.6-next.1
  - @backstage/plugin-kubernetes-react@0.3.5-next.1
  - @backstage/plugin-catalog-react@1.11.4-next.1

## 0.0.11-next.0

### Patch Changes

- Updated dependencies
  - @backstage/catalog-model@1.5.0-next.0
  - @backstage/core-components@0.14.5-next.0
  - @backstage/plugin-catalog-react@1.11.4-next.0
  - @backstage/plugin-kubernetes-common@0.7.6-next.0
  - @backstage/plugin-kubernetes-react@0.3.5-next.0
  - @backstage/core-plugin-api@1.9.2

## 0.0.10

### Patch Changes

- abfbcfc: Updated dependency `@testing-library/react` to `^15.0.0`.
- cb1e3b0: Updated dependency `@testing-library/dom` to `^10.0.0`.
- Updated dependencies
  - @backstage/plugin-kubernetes-react@0.3.4
  - @backstage/plugin-catalog-react@1.11.3
  - @backstage/core-components@0.14.4
  - @backstage/core-plugin-api@1.9.2
  - @backstage/catalog-model@1.4.5
  - @backstage/plugin-kubernetes-common@0.7.5

## 0.0.10-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-kubernetes-react@0.3.4-next.1
  - @backstage/catalog-model@1.4.5
  - @backstage/core-components@0.14.4-next.0
  - @backstage/core-plugin-api@1.9.1
  - @backstage/plugin-catalog-react@1.11.3-next.1
  - @backstage/plugin-kubernetes-common@0.7.5

## 0.0.10-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.4-next.0
  - @backstage/catalog-model@1.4.5
  - @backstage/core-plugin-api@1.9.1
  - @backstage/plugin-catalog-react@1.11.3-next.0
  - @backstage/plugin-kubernetes-common@0.7.5
  - @backstage/plugin-kubernetes-react@0.3.4-next.0

## 0.0.9

### Patch Changes

- e8f026a: Use ESM exports of react-use library
- 1c1140e: Added ESLint rule `no-top-level-material-ui-4-imports` in the `kubernetes-cluster` plugin to migrate the Material UI imports.
- Updated dependencies
  - @backstage/core-components@0.14.3
  - @backstage/plugin-kubernetes-react@0.3.3
  - @backstage/plugin-catalog-react@1.11.2
  - @backstage/core-plugin-api@1.9.1
  - @backstage/catalog-model@1.4.5
  - @backstage/plugin-kubernetes-common@0.7.5

## 0.0.8

### Patch Changes

- e8f026a: Use ESM exports of react-use library
- 1c1140e: Added ESLint rule `no-top-level-material-ui-4-imports` in the `kubernetes-cluster` plugin to migrate the Material UI imports.
- Updated dependencies
  - @backstage/core-components@0.14.2
  - @backstage/plugin-kubernetes-react@0.3.2
  - @backstage/plugin-catalog-react@1.11.1
  - @backstage/core-plugin-api@1.9.1
  - @backstage/catalog-model@1.4.5
  - @backstage/plugin-kubernetes-common@0.7.5

## 0.0.7

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.1
  - @backstage/plugin-catalog-react@1.11.0
  - @backstage/plugin-kubernetes-common@0.7.5
  - @backstage/plugin-kubernetes-react@0.3.1
  - @backstage/catalog-model@1.4.5
  - @backstage/core-plugin-api@1.9.1

## 0.0.7-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.1-next.2
  - @backstage/plugin-catalog-react@1.11.0-next.2
  - @backstage/plugin-kubernetes-react@0.3.1-next.2
  - @backstage/catalog-model@1.4.5-next.0
  - @backstage/core-plugin-api@1.9.1-next.1
  - @backstage/plugin-kubernetes-common@0.7.5-next.1

## 0.0.7-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.1-next.1
  - @backstage/plugin-catalog-react@1.10.1-next.1
  - @backstage/core-plugin-api@1.9.1-next.1
  - @backstage/plugin-kubernetes-react@0.3.1-next.1
  - @backstage/catalog-model@1.4.5-next.0
  - @backstage/plugin-kubernetes-common@0.7.5-next.1

## 0.0.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.1-next.0
  - @backstage/plugin-catalog-react@1.10.1-next.0
  - @backstage/plugin-kubernetes-common@0.7.5-next.0
  - @backstage/plugin-kubernetes-react@0.3.1-next.0
  - @backstage/catalog-model@1.4.5-next.0
  - @backstage/core-plugin-api@1.9.1-next.0

## 0.0.6

### Patch Changes

- 8fe56a8: Widen `@types/react` dependency range to include version 18.
- Updated dependencies
  - @backstage/plugin-catalog-react@1.10.0
  - @backstage/plugin-kubernetes-react@0.3.0
  - @backstage/core-components@0.14.0
  - @backstage/plugin-kubernetes-common@0.7.4
  - @backstage/catalog-model@1.4.4
  - @backstage/core-plugin-api@1.9.0

## 0.0.6-next.3

### Patch Changes

- Updated dependencies
  - @backstage/plugin-kubernetes-react@0.3.0-next.3
  - @backstage/plugin-kubernetes-common@0.7.4-next.2
  - @backstage/core-components@0.14.0-next.2
  - @backstage/plugin-catalog-react@1.10.0-next.3
  - @backstage/catalog-model@1.4.4-next.0
  - @backstage/core-plugin-api@1.9.0-next.1

## 0.0.6-next.2

### Patch Changes

- 8fe56a8: Widen `@types/react` dependency range to include version 18.
- Updated dependencies
  - @backstage/core-components@0.14.0-next.1
  - @backstage/core-plugin-api@1.9.0-next.1
  - @backstage/plugin-catalog-react@1.10.0-next.2
  - @backstage/plugin-kubernetes-react@0.3.0-next.2
  - @backstage/catalog-model@1.4.4-next.0
  - @backstage/plugin-kubernetes-common@0.7.4-next.1

## 0.0.6-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.0-next.0
  - @backstage/catalog-model@1.4.4-next.0
  - @backstage/plugin-kubernetes-react@0.3.0-next.1
  - @backstage/core-plugin-api@1.8.3-next.0
  - @backstage/plugin-catalog-react@1.9.4-next.1
  - @backstage/plugin-kubernetes-common@0.7.4-next.1

## 0.0.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.9.4-next.0
  - @backstage/plugin-kubernetes-react@0.3.0-next.0
  - @backstage/plugin-kubernetes-common@0.7.4-next.0
  - @backstage/core-components@0.13.10
  - @backstage/catalog-model@1.4.3
  - @backstage/core-plugin-api@1.8.2

## 0.0.5

### Patch Changes

- 4016f21: Remove some unused dependencies
- Updated dependencies
  - @backstage/core-components@0.13.10
  - @backstage/core-plugin-api@1.8.2
  - @backstage/plugin-kubernetes-react@0.2.1
  - @backstage/plugin-kubernetes-common@0.7.3
  - @backstage/plugin-catalog-react@1.9.3
  - @backstage/catalog-model@1.4.3

## 0.0.5-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-react@1.9.3-next.2

## 0.0.5-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.8.2-next.0
  - @backstage/plugin-kubernetes-react@0.2.1-next.1
  - @backstage/core-components@0.13.10-next.1
  - @backstage/plugin-catalog-react@1.9.3-next.1
  - @backstage/catalog-model@1.4.3
  - @backstage/plugin-kubernetes-common@0.7.3-next.0

## 0.0.5-next.0

### Patch Changes

- 4016f21: Remove some unused dependencies
- Updated dependencies
  - @backstage/core-components@0.13.10-next.0
  - @backstage/plugin-kubernetes-common@0.7.3-next.0
  - @backstage/plugin-catalog-react@1.9.3-next.0
  - @backstage/plugin-kubernetes-react@0.2.1-next.0
  - @backstage/catalog-model@1.4.3
  - @backstage/core-plugin-api@1.8.1

## 0.0.4

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.8.1
  - @backstage/plugin-catalog-react@1.9.2
  - @backstage/core-components@0.13.9
  - @backstage/theme@0.5.0
  - @backstage/plugin-kubernetes-react@0.2.0
  - @backstage/plugin-kubernetes-common@0.7.2
  - @backstage/catalog-model@1.4.3
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3

## 0.0.4-next.3

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.9-next.3
  - @backstage/catalog-model@1.4.3
  - @backstage/config@1.1.1
  - @backstage/core-plugin-api@1.8.1-next.1
  - @backstage/errors@1.2.3
  - @backstage/theme@0.5.0-next.1
  - @backstage/plugin-catalog-react@1.9.2-next.3
  - @backstage/plugin-kubernetes-common@0.7.2-next.1
  - @backstage/plugin-kubernetes-react@0.2.0-next.3

## 0.0.4-next.2

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.5.0-next.1
  - @backstage/plugin-kubernetes-react@0.2.0-next.2
  - @backstage/plugin-catalog-react@1.9.2-next.2
  - @backstage/catalog-model@1.4.3
  - @backstage/config@1.1.1
  - @backstage/core-components@0.13.9-next.2
  - @backstage/core-plugin-api@1.8.1-next.1
  - @backstage/errors@1.2.3
  - @backstage/plugin-kubernetes-common@0.7.2-next.1

## 0.0.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.9-next.1
  - @backstage/core-plugin-api@1.8.1-next.1
  - @backstage/plugin-catalog-react@1.9.2-next.1
  - @backstage/plugin-kubernetes-common@0.7.2-next.1
  - @backstage/plugin-kubernetes-react@0.1.2-next.1
  - @backstage/catalog-model@1.4.3
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3
  - @backstage/theme@0.5.0-next.0

## 0.0.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.8.1-next.0
  - @backstage/plugin-catalog-react@1.9.2-next.0
  - @backstage/core-components@0.13.9-next.0
  - @backstage/plugin-kubernetes-react@0.1.2-next.0
  - @backstage/plugin-kubernetes-common@0.7.2-next.0
  - @backstage/theme@0.5.0-next.0
  - @backstage/catalog-model@1.4.3
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3

## 0.0.2

### Patch Changes

- 6c2b872153: Add official support for React 18.
- fdb5e23602: Import `MissingAnnotationEmptyState` from `@backstage/plugin-catalog-react` to remove the cyclical dependency
- Updated dependencies
  - @backstage/plugin-catalog-react@1.9.0
  - @backstage/core-components@0.13.8
  - @backstage/plugin-kubernetes-common@0.7.1
  - @backstage/plugin-kubernetes-react@0.1.1
  - @backstage/core-plugin-api@1.8.0
  - @backstage/theme@0.4.4
  - @backstage/catalog-model@1.4.3
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3

## 0.0.2-next.2

### Patch Changes

- [#20842](https://github.com/backstage/backstage/pull/20842) [`fdb5e23602`](https://github.com/backstage/backstage/commit/fdb5e2360299c5faa30f4d4236fc548b94d37446) Thanks [@benjdlambert](https://github.com/benjdlambert)! - Import `MissingAnnotationEmptyState` from `@backstage/plugin-catalog-react` to remove the cyclical dependency

- Updated dependencies
  - @backstage/plugin-kubernetes-common@0.7.1-next.1
  - @backstage/core-components@0.13.8-next.2
  - @backstage/plugin-catalog-react@1.9.0-next.2
  - @backstage/plugin-kubernetes-react@0.1.1-next.2

## 0.0.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-kubernetes-react@0.1.1-next.1
  - @backstage/plugin-catalog-react@1.9.0-next.1
  - @backstage/core-components@0.13.8-next.1
  - @backstage/catalog-model@1.4.3
  - @backstage/config@1.1.1
  - @backstage/core-plugin-api@1.8.0-next.0
  - @backstage/errors@1.2.3
  - @backstage/theme@0.4.4-next.0
  - @backstage/plugin-kubernetes-common@0.7.1-next.0

## 0.0.2-next.0

### Patch Changes

- 6c2b872153: Add official support for React 18.
- Updated dependencies
  - @backstage/core-components@0.13.7-next.0
  - @backstage/plugin-catalog-react@1.9.0-next.0
  - @backstage/core-plugin-api@1.8.0-next.0
  - @backstage/plugin-kubernetes-react@0.1.1-next.0
  - @backstage/theme@0.4.4-next.0
  - @backstage/catalog-model@1.4.3
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3
  - @backstage/plugin-kubernetes-common@0.7.1-next.0

## 0.0.1

### Patch Changes

- 9a1fce352e: Updated dependency `@testing-library/jest-dom` to `^6.0.0`.
- f95af4e540: Updated dependency `@testing-library/dom` to `^9.0.0`.
- 95518765ee: Add Kubernetes cluster plugin. Viewing Kubernetes clusters as an Admin from Backstage
- Updated dependencies
  - @backstage/plugin-catalog-react@1.8.5
  - @backstage/core-plugin-api@1.7.0
  - @backstage/core-components@0.13.6
  - @backstage/catalog-model@1.4.3
  - @backstage/errors@1.2.3
  - @backstage/plugin-kubernetes-react@0.1.0
  - @backstage/plugin-kubernetes-common@0.7.0
  - @backstage/theme@0.4.3
  - @backstage/config@1.1.1

## 0.0.1-next.0

### Patch Changes

- 95518765ee: Add Kubernetes cluster plugin. Viewing Kubernetes clusters as an Admin from Backstage
- Updated dependencies
  - @backstage/core-components@0.13.6-next.2
  - @backstage/core-plugin-api@1.7.0-next.1
  - @backstage/catalog-model@1.4.3-next.0
  - @backstage/plugin-catalog-react@1.8.5-next.2
  - @backstage/errors@1.2.3-next.0
  - @backstage/plugin-kubernetes-react@0.1.0-next.1
  - @backstage/theme@0.4.3-next.0
  - @backstage/plugin-kubernetes-common@0.7.0-next.1
  - @backstage/config@1.1.1-next.0
