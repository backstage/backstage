# @backstage/plugin-techdocs-module-addons-contrib

## 1.2.2-next.2

### Patch Changes

- 53108fe: Prepared the published types for the React 19 type definitions. React 19 itself is not supported yet.
- Updated dependencies
  - @backstage/core-components@0.18.18-next.2
  - @backstage/frontend-plugin-api@1.2.0-next.1
  - @backstage/integration@2.4.1-next.1
  - @backstage/core-plugin-api@1.13.2-next.1
  - @backstage/plugin-techdocs-react@1.5.2-next.2
  - @backstage/integration-react@1.3.2-next.1

## 1.2.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.18-next.1
  - @backstage/frontend-plugin-api@1.1.1-next.0
  - @backstage/plugin-techdocs-react@1.5.2-next.1
  - @backstage/core-plugin-api@1.13.2-next.0
  - @backstage/integration-react@1.3.2-next.0
  - @backstage/integration@2.4.1-next.0

## 1.2.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.18-next.0
  - @backstage/plugin-techdocs-react@1.5.2-next.0

## 1.2.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.17
  - @backstage/integration@2.4.0
  - @backstage/frontend-plugin-api@1.1.0
  - @backstage/integration-react@1.3.1
  - @backstage/core-plugin-api@1.13.1
  - @backstage/plugin-techdocs-react@1.5.1

## 1.2.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.17-next.1
  - @backstage/integration@2.4.0-next.1
  - @backstage/frontend-plugin-api@1.1.0-next.0
  - @backstage/integration-react@1.3.1-next.1
  - @backstage/core-plugin-api@1.13.1-next.0
  - @backstage/plugin-techdocs-react@1.5.1-next.1

## 1.2.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.17-next.0
  - @backstage/integration@2.2.1-next.0
  - @backstage/integration-react@1.3.1-next.0
  - @backstage/plugin-techdocs-react@1.5.1-next.0

## 1.2.0

### Minor Changes

- 4bbc7a9: Removed explicit support for React 17: the peer dependency range for `react`, `react-dom` and `@types/react` is now `^18.0.0`. React 17 is no longer tested or guaranteed to work, although it may continue to work in some cases. See the [migration guide](https://backstage.io/docs/frontend-system/architecture/migrations#157).

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@1.0.0
  - @backstage/core-plugin-api@1.13.0
  - @backstage/integration@2.2.0
  - @backstage/core-components@0.18.16
  - @backstage/integration-react@1.3.0
  - @backstage/plugin-techdocs-react@1.5.0

## 1.1.42-next.2

### Patch Changes

- Updated dependencies
  - @backstage/integration@2.1.4-next.0
  - @backstage/core-components@0.18.16-next.1
  - @backstage/frontend-plugin-api@0.19.0-next.2
  - @backstage/core-plugin-api@1.12.12-next.2
  - @backstage/integration-react@1.2.24-next.1
  - @backstage/plugin-techdocs-react@1.4.1-next.2

## 1.1.42-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.12-next.1
  - @backstage/frontend-plugin-api@0.19.0-next.1
  - @backstage/plugin-techdocs-react@1.4.1-next.1

## 1.1.42-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.3-next.0
  - @backstage/core-plugin-api@1.12.12-next.0
  - @backstage/plugin-techdocs-react@1.4.1-next.0
  - @backstage/core-components@0.18.16-next.0
  - @backstage/integration-react@1.2.24-next.0

## 1.1.41

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.2
  - @backstage/integration@2.1.3
  - @backstage/plugin-techdocs-react@1.4.0
  - @backstage/core-components@0.18.15
  - @backstage/core-plugin-api@1.12.11
  - @backstage/integration-react@1.2.23

## 1.1.41-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration@2.1.3-next.0
  - @backstage/integration-react@1.2.23-next.0
  - @backstage/core-components@0.18.15-next.0
  - @backstage/core-plugin-api@1.12.11-next.0
  - @backstage/frontend-plugin-api@0.18.2-next.0
  - @backstage/plugin-techdocs-react@1.3.16-next.0

## 1.1.40

### Patch Changes

- 736d84e: Use locale-insensitive Unicode casing for consistent string handling across environments.
- 10d2720: Keep the TechDocs LightBox addon's image viewer out of an app's initial bundle by loading it with the first documentation page.
- Updated dependencies
  - @backstage/core-components@0.18.14
  - @backstage/integration@2.1.2
  - @backstage/plugin-techdocs-react@1.3.15
  - @backstage/frontend-plugin-api@0.18.1
  - @backstage/core-plugin-api@1.12.10
  - @backstage/integration-react@1.2.22

## 1.1.40-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.14-next.1
  - @backstage/integration@2.1.2-next.0
  - @backstage/frontend-plugin-api@0.18.1-next.0
  - @backstage/integration-react@1.2.22-next.0
  - @backstage/core-plugin-api@1.12.10-next.0
  - @backstage/plugin-techdocs-react@1.3.15-next.1

## 1.1.40-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.14-next.0
  - @backstage/plugin-techdocs-react@1.3.15-next.0

## 1.1.39

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.13
  - @backstage/core-plugin-api@1.12.9
  - @backstage/integration@2.1.0
  - @backstage/frontend-plugin-api@0.18.0
  - @backstage/integration-react@1.2.21
  - @backstage/plugin-techdocs-react@1.3.14

## 1.1.39-next.2

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.0-next.0
  - @backstage/core-plugin-api@1.12.9-next.0
  - @backstage/plugin-techdocs-react@1.3.14-next.1
  - @backstage/core-components@0.18.13-next.2
  - @backstage/integration-react@1.2.21-next.1

## 1.1.39-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.13-next.1
  - @backstage/integration@2.1.0-next.0
  - @backstage/integration-react@1.2.21-next.0

## 1.1.39-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.13-next.0
  - @backstage/plugin-techdocs-react@1.3.14-next.0

## 1.1.38

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.3
  - @backstage/core-components@0.18.12
  - @backstage/plugin-techdocs-react@1.3.13
  - @backstage/core-plugin-api@1.12.8
  - @backstage/integration-react@1.2.20

## 1.1.38-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.3-next.0
  - @backstage/core-components@0.18.12-next.0
  - @backstage/core-plugin-api@1.12.8-next.0
  - @backstage/integration-react@1.2.20-next.0
  - @backstage/plugin-techdocs-react@1.3.13-next.0

## 1.1.37

### Patch Changes

- 9095f69: Added a default export to the `/alpha` entrypoint that bundles all contributed TechDocs addon modules using `createFrontendFeatureLoader`. This allows the package to be loaded as a single feature in setups that discover frontend modules through their default export, such as dynamic plugin loaders.
- Updated dependencies
  - @backstage/core-components@0.18.11
  - @backstage/integration@2.0.3
  - @backstage/frontend-plugin-api@0.17.2
  - @backstage/core-plugin-api@1.12.7
  - @backstage/integration-react@1.2.19
  - @backstage/plugin-techdocs-react@1.3.12

## 1.1.37-next.1

### Patch Changes

- Updated dependencies
  - @backstage/integration@2.0.3-next.1
  - @backstage/frontend-plugin-api@0.17.2-next.0
  - @backstage/core-components@0.18.11-next.1
  - @backstage/core-plugin-api@1.12.7-next.0
  - @backstage/plugin-techdocs-react@1.3.12-next.1
  - @backstage/integration-react@1.2.19-next.1

## 1.1.37-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.11-next.0
  - @backstage/integration@2.0.3-next.0
  - @backstage/integration-react@1.2.19-next.0
  - @backstage/plugin-techdocs-react@1.3.12-next.0

## 1.1.36

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.10
  - @backstage/frontend-plugin-api@0.17.0
  - @backstage/core-plugin-api@1.12.6
  - @backstage/integration@2.0.2
  - @backstage/plugin-techdocs-react@1.3.11
  - @backstage/integration-react@1.2.18

## 1.1.36-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.10-next.0
  - @backstage/integration@2.0.2-next.0
  - @backstage/frontend-plugin-api@0.17.0-next.0
  - @backstage/plugin-techdocs-react@1.3.11-next.0
  - @backstage/integration-react@1.2.18-next.0
  - @backstage/core-plugin-api@1.12.6-next.0

## 1.1.35

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.16.0
  - @backstage/core-components@0.18.9
  - @backstage/integration@2.0.1
  - @backstage/core-plugin-api@1.12.5
  - @backstage/integration-react@1.2.17
  - @backstage/plugin-techdocs-react@1.3.10

## 1.1.35-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.9-next.1
  - @backstage/integration@2.0.1-next.0
  - @backstage/core-plugin-api@1.12.5-next.2
  - @backstage/frontend-plugin-api@0.16.0-next.2
  - @backstage/plugin-techdocs-react@1.3.10-next.2
  - @backstage/integration-react@1.2.17-next.1

## 1.1.35-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.16.0-next.1
  - @backstage/core-components@0.18.9-next.0
  - @backstage/core-plugin-api@1.12.5-next.1
  - @backstage/plugin-techdocs-react@1.3.10-next.1

## 1.1.35-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.9-next.0
  - @backstage/frontend-plugin-api@0.15.2-next.0
  - @backstage/integration-react@1.2.17-next.0
  - @backstage/plugin-techdocs-react@1.3.10-next.0
  - @backstage/core-plugin-api@1.12.5-next.0
  - @backstage/integration@2.0.0

## 1.1.34

### Patch Changes

- 895563a: Avoid enabling the TechDocs LightBox addon for images wrapped in links, so image links keep working.
- Updated dependencies
  - @backstage/core-plugin-api@1.12.4
  - @backstage/core-components@0.18.8
  - @backstage/frontend-plugin-api@0.15.0
  - @backstage/integration@2.0.0
  - @backstage/integration-react@1.2.16
  - @backstage/plugin-techdocs-react@1.3.9

## 1.1.34-next.2

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.15.0-next.1
  - @backstage/core-plugin-api@1.12.4-next.1
  - @backstage/integration@2.0.0-next.2
  - @backstage/core-components@0.18.8-next.1
  - @backstage/plugin-techdocs-react@1.3.9-next.1

## 1.1.34-next.1

### Patch Changes

- Updated dependencies
  - @backstage/integration@2.0.0-next.1
  - @backstage/core-components@0.18.8-next.0
  - @backstage/core-plugin-api@1.12.4-next.0
  - @backstage/frontend-plugin-api@0.14.2-next.0
  - @backstage/integration-react@1.2.16-next.1
  - @backstage/plugin-techdocs-react@1.3.9-next.0

## 1.1.34-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.14.2-next.0
  - @backstage/integration@1.21.0-next.0
  - @backstage/core-components@0.18.8-next.0
  - @backstage/core-plugin-api@1.12.4-next.0
  - @backstage/integration-react@1.2.16-next.0
  - @backstage/plugin-techdocs-react@1.3.9-next.0

## 1.1.33

### Patch Changes

- a7e0d50: Updated `react-router-dom` peer dependency to `^6.30.2` and explicitly disabled v7 future flags to suppress deprecation warnings.
- Updated dependencies
  - @backstage/integration@1.20.0
  - @backstage/core-components@0.18.7
  - @backstage/frontend-plugin-api@0.14.0
  - @backstage/core-plugin-api@1.12.3
  - @backstage/plugin-techdocs-react@1.3.8
  - @backstage/integration-react@1.2.15

## 1.1.33-next.2

### Patch Changes

- a7e0d50: Prepare for React Router v7 migration by updating to v6.30.2 across all NFS packages and enabling v7 future flags. Convert routes from splat paths to parent/child structure with Outlet components.
- Updated dependencies
  - @backstage/integration@1.20.0-next.2
  - @backstage/frontend-plugin-api@0.14.0-next.2
  - @backstage/integration-react@1.2.15-next.2
  - @backstage/core-components@0.18.7-next.2
  - @backstage/core-plugin-api@1.12.3-next.1
  - @backstage/plugin-techdocs-react@1.3.8-next.1

## 1.1.33-next.1

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.20.0-next.1
  - @backstage/frontend-plugin-api@0.14.0-next.1
  - @backstage/core-components@0.18.7-next.1
  - @backstage/plugin-techdocs-react@1.3.8-next.0
  - @backstage/integration-react@1.2.15-next.1

## 1.1.33-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.6-next.0
  - @backstage/integration@1.19.3-next.0
  - @backstage/frontend-plugin-api@0.14.0-next.0
  - @backstage/core-plugin-api@1.12.2-next.0
  - @backstage/plugin-techdocs-react@1.3.8-next.0
  - @backstage/integration-react@1.2.15-next.0

## 1.1.32

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.3
  - @backstage/core-components@0.18.5
  - @backstage/integration@1.19.2
  - @backstage/integration-react@1.2.14
  - @backstage/plugin-techdocs-react@1.3.7

## 1.1.32-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.5-next.0
  - @backstage/integration-react@1.2.14-next.0
  - @backstage/plugin-techdocs-react@1.3.7-next.0

## 1.1.32-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.19.2-next.0
  - @backstage/integration-react@1.2.14-next.0
  - @backstage/frontend-plugin-api@0.13.2

## 1.1.31

### Patch Changes

- 8d6709e: Updated tests to match test-utils change
- Updated dependencies
  - @backstage/integration@1.19.0
  - @backstage/frontend-plugin-api@0.13.2
  - @backstage/core-components@0.18.4
  - @backstage/core-plugin-api@1.12.1
  - @backstage/integration-react@1.2.13
  - @backstage/plugin-techdocs-react@1.3.6

## 1.1.31-next.1

### Patch Changes

- 8d6709e: Updated tests to match test-utils change
- Updated dependencies
  - @backstage/core-components@0.18.4-next.1

## 1.1.31-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.2-next.0
  - @backstage/integration@1.18.3-next.0
  - @backstage/core-plugin-api@1.12.1-next.0
  - @backstage/plugin-techdocs-react@1.3.6-next.0
  - @backstage/integration-react@1.2.13-next.0
  - @backstage/core-components@0.18.4-next.0

## 1.1.30

### Patch Changes

- 6929480: ExpandableCollapse Techdocs Addon was breaking native sidebar collapse on Firefox
- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.0
  - @backstage/integration@1.18.2
  - @backstage/core-components@0.18.3
  - @backstage/core-plugin-api@1.12.0
  - @backstage/plugin-techdocs-react@1.3.5
  - @backstage/integration-react@1.2.12

## 1.1.30-next.1

### Patch Changes

- 6929480: ExpandableCollapse Techdocs Addon was breaking native sidebar collapse on Firefox
- Updated dependencies
  - @backstage/core-components@0.18.3-next.1
  - @backstage/core-plugin-api@1.11.2-next.1
  - @backstage/frontend-plugin-api@0.12.2-next.1

## 1.1.30-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.11.2-next.0
  - @backstage/core-components@0.18.3-next.0
  - @backstage/integration@1.18.2-next.0
  - @backstage/frontend-plugin-api@0.12.2-next.0
  - @backstage/integration-react@1.2.12-next.0
  - @backstage/plugin-techdocs-react@1.3.5-next.0

## 1.1.29

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.2
  - @backstage/integration@1.18.1
  - @backstage/frontend-plugin-api@0.12.1
  - @backstage/plugin-techdocs-react@1.3.4
  - @backstage/core-plugin-api@1.11.1
  - @backstage/integration-react@1.2.11

## 1.1.29-next.1

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.18.1-next.1
  - @backstage/core-components@0.18.2-next.1
  - @backstage/core-plugin-api@1.11.1-next.0
  - @backstage/integration-react@1.2.11-next.1
  - @backstage/plugin-techdocs-react@1.3.4-next.1
  - @backstage/frontend-plugin-api@0.12.1-next.1

## 1.1.29-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.2-next.0
  - @backstage/integration@1.18.1-next.0
  - @backstage/frontend-plugin-api@0.12.1-next.0
  - @backstage/integration-react@1.2.11-next.0
  - @backstage/plugin-techdocs-react@1.3.4-next.0
  - @backstage/core-plugin-api@1.11.0

## 1.1.28

### Patch Changes

- Updated dependencies
  - @backstage/plugin-techdocs-react@1.3.3
  - @backstage/frontend-plugin-api@0.12.0
  - @backstage/core-plugin-api@1.11.0
  - @backstage/integration@1.18.0
  - @backstage/core-components@0.18.0
  - @backstage/integration-react@1.2.10

## 1.1.28-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.11.1-next.0
  - @backstage/integration@1.18.0-next.0
  - @backstage/core-components@0.17.6-next.0
  - @backstage/plugin-techdocs-react@1.3.3-next.0
  - @backstage/integration-react@1.2.10-next.0

## 1.1.27

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.5
  - @backstage/frontend-plugin-api@0.11.0
  - @backstage/plugin-techdocs-react@1.3.2

## 1.1.27-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.11.0-next.0
  - @backstage/plugin-techdocs-react@1.3.2-next.0
  - @backstage/core-components@0.17.5-next.0
  - @backstage/core-plugin-api@1.10.9
  - @backstage/integration@1.17.1
  - @backstage/integration-react@1.2.9

## 1.1.26

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.4
  - @backstage/core-plugin-api@1.10.9
  - @backstage/integration@1.17.1
  - @backstage/integration-react@1.2.9
  - @backstage/frontend-plugin-api@0.10.4
  - @backstage/plugin-techdocs-react@1.3.1

## 1.1.26-next.1

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.17.1-next.1
  - @backstage/core-components@0.17.4-next.1
  - @backstage/core-plugin-api@1.10.9-next.0
  - @backstage/integration-react@1.2.9-next.1
  - @backstage/plugin-techdocs-react@1.3.1-next.1
  - @backstage/frontend-plugin-api@0.10.4-next.1

## 1.1.26-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.17.1-next.0
  - @backstage/integration-react@1.2.9-next.0
  - @backstage/core-components@0.17.4-next.0
  - @backstage/plugin-techdocs-react@1.3.1-next.0
  - @backstage/core-plugin-api@1.10.8
  - @backstage/frontend-plugin-api@0.10.4-next.0

## 1.1.25

### Patch Changes

- 9dde3ba: Improved Keyboard accessibility in techdocs.
- Updated dependencies
  - @backstage/core-components@0.17.3
  - @backstage/core-plugin-api@1.10.8
  - @backstage/frontend-plugin-api@0.10.3
  - @backstage/plugin-techdocs-react@1.3.0
  - @backstage/integration-react@1.2.8
  - @backstage/integration@1.17.0

## 1.1.25-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.3-next.0
  - @backstage/frontend-plugin-api@0.10.3-next.1
  - @backstage/integration-react@1.2.7
  - @backstage/plugin-techdocs-react@1.3.0-next.1
  - @backstage/core-plugin-api@1.10.7
  - @backstage/integration@1.17.0

## 1.1.25-next.1

### Patch Changes

- 9dde3ba: Improved Keyboard accessibility in techdocs.
- Updated dependencies
  - @backstage/core-components@0.17.2
  - @backstage/core-plugin-api@1.10.7
  - @backstage/frontend-plugin-api@0.10.3-next.0
  - @backstage/integration@1.17.0
  - @backstage/integration-react@1.2.7
  - @backstage/plugin-techdocs-react@1.3.0-next.0

## 1.1.25-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.3-next.0
  - @backstage/plugin-techdocs-react@1.3.0-next.0
  - @backstage/integration-react@1.2.7

## 1.1.24

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.2
  - @backstage/integration@1.17.0
  - @backstage/core-components@0.17.2
  - @backstage/plugin-techdocs-react@1.2.17
  - @backstage/core-plugin-api@1.10.7
  - @backstage/integration-react@1.2.7

## 1.1.24-next.3

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.17.0-next.3
  - @backstage/core-components@0.17.2-next.1
  - @backstage/core-plugin-api@1.10.7-next.0
  - @backstage/frontend-plugin-api@0.10.2-next.1
  - @backstage/integration-react@1.2.7-next.3
  - @backstage/plugin-techdocs-react@1.2.17-next.1

## 1.1.24-next.2

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.17.0-next.2
  - @backstage/core-plugin-api@1.10.7-next.0
  - @backstage/core-components@0.17.2-next.1
  - @backstage/frontend-plugin-api@0.10.2-next.1
  - @backstage/integration-react@1.2.7-next.2
  - @backstage/plugin-techdocs-react@1.2.17-next.1

## 1.1.24-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.2-next.0
  - @backstage/frontend-plugin-api@0.10.2-next.0
  - @backstage/integration@1.16.4-next.1
  - @backstage/plugin-techdocs-react@1.2.17-next.0
  - @backstage/integration-react@1.2.7-next.1
  - @backstage/core-plugin-api@1.10.6

## 1.1.24-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.16.4-next.0
  - @backstage/integration-react@1.2.7-next.0
  - @backstage/core-components@0.17.1
  - @backstage/core-plugin-api@1.10.6
  - @backstage/frontend-plugin-api@0.10.1
  - @backstage/plugin-techdocs-react@1.2.16

## 1.1.23

### Patch Changes

- a47fd39: Removes instances of default React imports, a necessary update for the upcoming React 19 migration.

  <https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html>

- 9c12a76: Fixed rendering issues in `ReportIssue` addon for unsupported repository types and improved shadow DOM event handling. The addon now properly prevents initialization when encountering unsupported repository types and correctly handles selection events within the shadow DOM.
- Updated dependencies
  - @backstage/plugin-techdocs-react@1.2.16
  - @backstage/frontend-plugin-api@0.10.1
  - @backstage/integration-react@1.2.6
  - @backstage/core-components@0.17.1
  - @backstage/core-plugin-api@1.10.6
  - @backstage/integration@1.16.3

## 1.1.23-next.1

### Patch Changes

- a47fd39: Removes instances of default React imports, a necessary update for the upcoming React 19 migration.

  <https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html>

- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.1-next.1
  - @backstage/integration-react@1.2.6-next.1
  - @backstage/core-components@0.17.1-next.1
  - @backstage/core-plugin-api@1.10.6-next.0
  - @backstage/plugin-techdocs-react@1.2.16-next.1
  - @backstage/integration@1.16.3-next.0

## 1.1.23-next.0

### Patch Changes

- 9c12a76: Fixed rendering issues in `ReportIssue` addon for unsupported repository types and improved shadow DOM event handling. The addon now properly prevents initialization when encountering unsupported repository types and correctly handles selection events within the shadow DOM.
- Updated dependencies
  - @backstage/plugin-techdocs-react@1.2.16-next.0
  - @backstage/core-components@0.17.1-next.0
  - @backstage/integration-react@1.2.6-next.0
  - @backstage/integration@1.16.3-next.0
  - @backstage/frontend-plugin-api@0.10.1-next.0
  - @backstage/core-plugin-api@1.10.5

## 1.1.22

### Patch Changes

- b5a8208: Added `TechDocsAddonsBlueprint` extension to allow adding of techdocs addons.
- Updated dependencies
  - @backstage/core-components@0.17.0
  - @backstage/core-plugin-api@1.10.5
  - @backstage/integration@1.16.2
  - @backstage/frontend-plugin-api@0.10.0
  - @backstage/plugin-techdocs-react@1.2.15
  - @backstage/integration-react@1.2.5

## 1.1.22-next.2

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.10.0-next.2
  - @backstage/core-components@0.16.5-next.1
  - @backstage/integration@1.16.2-next.0
  - @backstage/plugin-techdocs-react@1.2.15-next.2
  - @backstage/core-plugin-api@1.10.4
  - @backstage/integration-react@1.2.5-next.0

## 1.1.22-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.5-next.0
  - @backstage/core-plugin-api@1.10.4
  - @backstage/frontend-plugin-api@0.9.6-next.1
  - @backstage/integration@1.16.1
  - @backstage/integration-react@1.2.4
  - @backstage/plugin-techdocs-react@1.2.15-next.1

## 1.1.22-next.0

### Patch Changes

- b5a8208: Added `TechDocsAddonsBlueprint` extension to allow adding of techdocs addons.
- Updated dependencies
  - @backstage/plugin-techdocs-react@1.2.15-next.0
  - @backstage/frontend-plugin-api@0.9.6-next.0
  - @backstage/integration-react@1.2.4

## 1.1.21

### Patch Changes

- 58ec9e7: Removed older versions of React packages as a preparatory step for upgrading to React 19. This commit does not introduce any functional changes, but removes dependencies on previous React versions, allowing for a cleaner upgrade path in subsequent commits.
- Updated dependencies
  - @backstage/core-components@0.16.4
  - @backstage/integration-react@1.2.4
  - @backstage/core-plugin-api@1.10.4
  - @backstage/plugin-techdocs-react@1.2.14
  - @backstage/integration@1.16.1

## 1.1.21-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.4-next.1
  - @backstage/core-plugin-api@1.10.4-next.0
  - @backstage/integration@1.16.1
  - @backstage/integration-react@1.2.4-next.0
  - @backstage/plugin-techdocs-react@1.2.14-next.1

## 1.1.21-next.0

### Patch Changes

- 58ec9e7: Removed older versions of React packages as a preparatory step for upgrading to React 19. This commit does not introduce any functional changes, but removes dependencies on previous React versions, allowing for a cleaner upgrade path in subsequent commits.
- Updated dependencies
  - @backstage/core-components@0.16.4-next.0
  - @backstage/integration-react@1.2.4-next.0
  - @backstage/core-plugin-api@1.10.4-next.0
  - @backstage/plugin-techdocs-react@1.2.14-next.0
  - @backstage/integration@1.16.1

## 1.1.20

### Patch Changes

- b664b2a: Internal refactor for safer handling of possible null value.
- Updated dependencies
  - @backstage/core-plugin-api@1.10.3
  - @backstage/core-components@0.16.3
  - @backstage/integration@1.16.1
  - @backstage/integration-react@1.2.3
  - @backstage/plugin-techdocs-react@1.2.13

## 1.1.20-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.3-next.0
  - @backstage/core-components@0.16.3-next.0
  - @backstage/integration-react@1.2.3-next.0
  - @backstage/plugin-techdocs-react@1.2.13-next.0
  - @backstage/integration@1.16.1-next.0

## 1.1.20-next.0

### Patch Changes

- b664b2a: Internal refactor for safer handling of possible null value.
- Updated dependencies
  - @backstage/core-components@0.16.2
  - @backstage/core-plugin-api@1.10.2
  - @backstage/integration@1.16.0
  - @backstage/integration-react@1.2.2
  - @backstage/plugin-techdocs-react@1.2.12

## 1.1.19

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.16.0
  - @backstage/core-components@0.16.2
  - @backstage/core-plugin-api@1.10.2
  - @backstage/integration-react@1.2.2
  - @backstage/plugin-techdocs-react@1.2.12

## 1.1.19-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.2-next.2
  - @backstage/core-plugin-api@1.10.2-next.0
  - @backstage/integration@1.16.0-next.1
  - @backstage/integration-react@1.2.2-next.1
  - @backstage/plugin-techdocs-react@1.2.12-next.2

## 1.1.19-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.2-next.1
  - @backstage/core-plugin-api@1.10.1
  - @backstage/integration@1.16.0-next.0
  - @backstage/integration-react@1.2.2-next.0
  - @backstage/plugin-techdocs-react@1.2.12-next.1

## 1.1.19-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.16.0-next.0
  - @backstage/core-components@0.16.2-next.0
  - @backstage/core-plugin-api@1.10.1
  - @backstage/integration-react@1.2.2-next.0
  - @backstage/plugin-techdocs-react@1.2.12-next.0

## 1.1.17

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.0
  - @backstage/plugin-techdocs-react@1.2.10
  - @backstage/core-plugin-api@1.10.1
  - @backstage/integration@1.15.2
  - @backstage/integration-react@1.2.1

## 1.1.17-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.0-next.2
  - @backstage/core-plugin-api@1.10.0
  - @backstage/integration@1.15.1
  - @backstage/integration-react@1.2.0
  - @backstage/plugin-techdocs-react@1.2.10-next.2

## 1.1.17-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.0-next.1
  - @backstage/core-plugin-api@1.10.0
  - @backstage/integration@1.15.1
  - @backstage/integration-react@1.2.0
  - @backstage/plugin-techdocs-react@1.2.10-next.1

## 1.1.17-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.0-next.0
  - @backstage/plugin-techdocs-react@1.2.10-next.0
  - @backstage/core-plugin-api@1.10.0
  - @backstage/integration@1.15.1
  - @backstage/integration-react@1.2.0

## 1.1.16

### Patch Changes

- e969dc7: Move `@types/react` to a peer dependency.
- 720a2f9: Updated dependency `git-url-parse` to `^15.0.0`.
- e8b4966: Use more of the available space for the navigation sidebar.
- Updated dependencies
  - @backstage/core-components@0.15.1
  - @backstage/integration-react@1.2.0
  - @backstage/core-plugin-api@1.10.0
  - @backstage/plugin-techdocs-react@1.2.9
  - @backstage/integration@1.15.1

## 1.1.16-next.2

### Patch Changes

- 720a2f9: Updated dependency `git-url-parse` to `^15.0.0`.
- e8b4966: Use more of the available space for the navigation sidebar.
- Updated dependencies
  - @backstage/integration@1.15.1-next.1
  - @backstage/core-components@0.15.1-next.2
  - @backstage/core-plugin-api@1.10.0-next.1
  - @backstage/integration-react@1.2.0-next.2
  - @backstage/plugin-techdocs-react@1.2.9-next.2

## 1.1.16-next.1

### Patch Changes

- e969dc7: Move `@types/react` to a peer dependency.
- Updated dependencies
  - @backstage/core-components@0.15.1-next.1
  - @backstage/integration-react@1.2.0-next.1
  - @backstage/core-plugin-api@1.10.0-next.1
  - @backstage/plugin-techdocs-react@1.2.9-next.1
  - @backstage/integration@1.15.1-next.0

## 1.1.15-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.15.1-next.0
  - @backstage/core-plugin-api@1.10.0-next.0
  - @backstage/integration@1.15.0
  - @backstage/integration-react@1.1.32-next.0
  - @backstage/plugin-techdocs-react@1.2.9-next.0

## 1.1.14

### Patch Changes

- 836127c: Updated dependency `@testing-library/react` to `^16.0.0`.
- Updated dependencies
  - @backstage/core-components@0.15.0
  - @backstage/plugin-techdocs-react@1.2.8
  - @backstage/integration-react@1.1.31
  - @backstage/integration@1.15.0
  - @backstage/core-plugin-api@1.9.4

## 1.1.14-next.2

### Patch Changes

- 836127c: Updated dependency `@testing-library/react` to `^16.0.0`.
- Updated dependencies
  - @backstage/core-components@0.14.11-next.1
  - @backstage/integration-react@1.1.31-next.0
  - @backstage/integration@1.15.0-next.0
  - @backstage/core-plugin-api@1.9.4-next.0
  - @backstage/plugin-techdocs-react@1.2.8-next.2

## 1.1.14-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.11-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/integration@1.14.0
  - @backstage/integration-react@1.1.30
  - @backstage/plugin-techdocs-react@1.2.8-next.1

## 1.1.14-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-techdocs-react@1.2.8-next.0
  - @backstage/core-components@0.14.10
  - @backstage/core-plugin-api@1.9.3
  - @backstage/integration@1.14.0
  - @backstage/integration-react@1.1.30

## 1.1.13

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.10
  - @backstage/integration@1.14.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/integration-react@1.1.30
  - @backstage/plugin-techdocs-react@1.2.7

## 1.1.13-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.10-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/integration@1.14.0-next.0
  - @backstage/integration-react@1.1.30-next.0
  - @backstage/plugin-techdocs-react@1.2.7-next.1

## 1.1.13-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.10-next.0
  - @backstage/integration@1.14.0-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/integration-react@1.1.30-next.0
  - @backstage/plugin-techdocs-react@1.2.7-next.0

## 1.1.12

### Patch Changes

- Updated dependencies
  - @backstage/plugin-techdocs-react@1.2.6
  - @backstage/core-components@0.14.9
  - @backstage/integration@1.13.0
  - @backstage/integration-react@1.1.29
  - @backstage/core-plugin-api@1.9.3

## 1.1.12-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.9-next.1
  - @backstage/integration-react@1.1.29-next.0
  - @backstage/plugin-techdocs-react@1.2.6-next.1

## 1.1.12-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-techdocs-react@1.2.6-next.0
  - @backstage/core-components@0.14.9-next.0
  - @backstage/integration@1.13.0-next.0
  - @backstage/integration-react@1.1.29-next.0
  - @backstage/core-plugin-api@1.9.3

## 1.1.11

### Patch Changes

- d44a20a: Added additional plugin metadata to `package.json`.
- Updated dependencies
  - @backstage/core-components@0.14.8
  - @backstage/integration@1.12.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/plugin-techdocs-react@1.2.5
  - @backstage/integration-react@1.1.28

## 1.1.11-next.2

### Patch Changes

- d44a20a: Added additional plugin metadata to `package.json`.
- Updated dependencies
  - @backstage/core-components@0.14.8-next.2
  - @backstage/integration@1.12.0-next.1
  - @backstage/plugin-techdocs-react@1.2.5-next.2
  - @backstage/integration-react@1.1.28-next.1
  - @backstage/core-plugin-api@1.9.3-next.0

## 1.1.11-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.8-next.1
  - @backstage/core-plugin-api@1.9.3-next.0
  - @backstage/integration@1.12.0-next.0
  - @backstage/integration-react@1.1.28-next.0
  - @backstage/plugin-techdocs-react@1.2.5-next.1

## 1.1.11-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.8-next.0
  - @backstage/plugin-techdocs-react@1.2.5-next.0
  - @backstage/core-plugin-api@1.9.2
  - @backstage/integration@1.11.0
  - @backstage/integration-react@1.1.27

## 1.1.10

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.7
  - @backstage/integration@1.11.0
  - @backstage/integration-react@1.1.27
  - @backstage/plugin-techdocs-react@1.2.4

## 1.1.10-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.7-next.2
  - @backstage/integration@1.11.0-next.0
  - @backstage/integration-react@1.1.27-next.0

## 1.1.10-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.6-next.1
  - @backstage/integration-react@1.1.26
  - @backstage/plugin-techdocs-react@1.2.4-next.1

## 1.1.10-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.5-next.0
  - @backstage/plugin-techdocs-react@1.2.4-next.0
  - @backstage/core-plugin-api@1.9.2
  - @backstage/integration@1.10.0
  - @backstage/integration-react@1.1.26

## 1.1.9

### Patch Changes

- abfbcfc: Updated dependency `@testing-library/react` to `^15.0.0`.
- cb1e3b0: Updated dependency `@testing-library/dom` to `^10.0.0`.
- Updated dependencies
  - @backstage/plugin-techdocs-react@1.2.3
  - @backstage/core-components@0.14.4
  - @backstage/core-plugin-api@1.9.2
  - @backstage/integration-react@1.1.26
  - @backstage/integration@1.10.0

## 1.1.9-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.10.0-next.0
  - @backstage/core-components@0.14.4-next.0
  - @backstage/core-plugin-api@1.9.1
  - @backstage/integration-react@1.1.26-next.0
  - @backstage/plugin-techdocs-react@1.2.3-next.0

## 1.1.8

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.3
  - @backstage/plugin-techdocs-react@1.2.2
  - @backstage/integration-react@1.1.25
  - @backstage/core-plugin-api@1.9.1
  - @backstage/integration@1.9.1

## 1.1.7

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.2
  - @backstage/plugin-techdocs-react@1.2.1
  - @backstage/integration-react@1.1.25
  - @backstage/core-plugin-api@1.9.1
  - @backstage/integration@1.9.1

## 1.1.6

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.9.1
  - @backstage/core-components@0.14.1
  - @backstage/integration-react@1.1.25
  - @backstage/plugin-techdocs-react@1.2.0
  - @backstage/core-plugin-api@1.9.1

## 1.1.6-next.2

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.9.1-next.2
  - @backstage/plugin-techdocs-react@1.2.0-next.2
  - @backstage/core-components@0.14.1-next.2
  - @backstage/integration-react@1.1.25-next.2
  - @backstage/core-plugin-api@1.9.1-next.1

## 1.1.6-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.1-next.1
  - @backstage/core-plugin-api@1.9.1-next.1
  - @backstage/integration@1.9.1-next.1
  - @backstage/integration-react@1.1.25-next.1
  - @backstage/plugin-techdocs-react@1.1.17-next.1

## 1.1.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.1-next.0
  - @backstage/integration-react@1.1.25-next.0
  - @backstage/core-plugin-api@1.9.1-next.0
  - @backstage/integration@1.9.1-next.0
  - @backstage/plugin-techdocs-react@1.1.17-next.0

## 1.1.5

### Patch Changes

- ab9c9eb: Fixed the value label text color in dark mode for the TextSize addon.
- 09cedb9: Updated dependency `@react-hookz/web` to `^24.0.0`.
- 1cae748: Updated dependency `git-url-parse` to `^14.0.0`.
- 131ffdc: Fix position of the ReportIssue component when is displaying at the top of the container.
- Updated dependencies
  - @backstage/core-components@0.14.0
  - @backstage/plugin-techdocs-react@1.1.16
  - @backstage/integration@1.9.0
  - @backstage/core-plugin-api@1.9.0
  - @backstage/integration-react@1.1.24

## 1.1.5-next.3

### Patch Changes

- 09cedb9: Updated dependency `@react-hookz/web` to `^24.0.0`.
- 1cae748: Updated dependency `git-url-parse` to `^14.0.0`.
- Updated dependencies
  - @backstage/integration@1.9.0-next.1
  - @backstage/core-components@0.14.0-next.2
  - @backstage/core-plugin-api@1.9.0-next.1
  - @backstage/integration-react@1.1.24-next.2
  - @backstage/plugin-techdocs-react@1.1.16-next.2

## 1.1.5-next.2

### Patch Changes

- ab9c9eb: Fixed the value label text color in dark mode for the TextSize addon.
- Updated dependencies
  - @backstage/core-components@0.14.0-next.1
  - @backstage/plugin-techdocs-react@1.1.16-next.1
  - @backstage/core-plugin-api@1.9.0-next.1
  - @backstage/integration-react@1.1.24-next.1
  - @backstage/integration@1.9.0-next.0

## 1.1.5-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.0-next.0
  - @backstage/core-plugin-api@1.8.3-next.0
  - @backstage/integration@1.9.0-next.0
  - @backstage/integration-react@1.1.24-next.0
  - @backstage/plugin-techdocs-react@1.1.16-next.0

## 1.1.5-next.0

### Patch Changes

- 131ffdc: Fix position of the ReportIssue component when is displaying at the top of the container.
- Updated dependencies
  - @backstage/core-components@0.13.10
  - @backstage/core-plugin-api@1.8.2
  - @backstage/integration@1.8.0
  - @backstage/integration-react@1.1.23
  - @backstage/plugin-techdocs-react@1.1.15

## 1.1.4

### Patch Changes

- 4016f21: Remove some unused dependencies
- Updated dependencies
  - @backstage/core-components@0.13.10
  - @backstage/core-plugin-api@1.8.2
  - @backstage/plugin-techdocs-react@1.1.15
  - @backstage/integration-react@1.1.23
  - @backstage/integration@1.8.0

## 1.1.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.8.2-next.0
  - @backstage/core-components@0.13.10-next.1
  - @backstage/integration-react@1.1.23-next.0
  - @backstage/plugin-techdocs-react@1.1.15-next.1
  - @backstage/integration@1.8.0

## 1.1.4-next.0

### Patch Changes

- 4016f21: Remove some unused dependencies
- Updated dependencies
  - @backstage/core-components@0.13.10-next.0
  - @backstage/plugin-techdocs-react@1.1.15-next.0
  - @backstage/integration-react@1.1.22
  - @backstage/core-plugin-api@1.8.1
  - @backstage/integration@1.8.0

## 1.1.3

### Patch Changes

- a518c5a: Updated dependency `@react-hookz/web` to `^23.0.0`.
- Updated dependencies
  - @backstage/core-plugin-api@1.8.1
  - @backstage/core-components@0.13.9
  - @backstage/theme@0.5.0
  - @backstage/integration@1.8.0
  - @backstage/integration-react@1.1.22
  - @backstage/plugin-techdocs-react@1.1.14

## 1.1.3-next.3

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.9-next.3
  - @backstage/core-plugin-api@1.8.1-next.1
  - @backstage/integration@1.8.0-next.1
  - @backstage/integration-react@1.1.22-next.1
  - @backstage/theme@0.5.0-next.1
  - @backstage/plugin-techdocs-react@1.1.14-next.3

## 1.1.3-next.2

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.5.0-next.1
  - @backstage/core-components@0.13.9-next.2
  - @backstage/core-plugin-api@1.8.1-next.1
  - @backstage/integration@1.8.0-next.1
  - @backstage/integration-react@1.1.22-next.1
  - @backstage/plugin-techdocs-react@1.1.14-next.2

## 1.1.3-next.1

### Patch Changes

- a518c5a25b: Updated dependency `@react-hookz/web` to `^23.0.0`.
- Updated dependencies
  - @backstage/core-components@0.13.9-next.1
  - @backstage/core-plugin-api@1.8.1-next.1
  - @backstage/integration@1.8.0-next.1
  - @backstage/integration-react@1.1.22-next.1
  - @backstage/plugin-techdocs-react@1.1.14-next.1
  - @backstage/theme@0.5.0-next.0

## 1.1.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.8.1-next.0
  - @backstage/core-components@0.13.9-next.0
  - @backstage/integration@1.8.0-next.0
  - @backstage/theme@0.5.0-next.0
  - @backstage/integration-react@1.1.22-next.0
  - @backstage/plugin-techdocs-react@1.1.14-next.0

## 1.1.2

### Patch Changes

- 4728b3960d: Fixed navigation bug that caused users to not be scrolled to the top of a new page. Fixed navigation bug where using backwards and forwards browser navigation did not scroll users to the correct place on the TechDoc page.
- 6c2b872153: Add official support for React 18.
- 62b5922916: Internal theme type updates
- Updated dependencies
  - @backstage/core-components@0.13.8
  - @backstage/integration@1.7.2
  - @backstage/integration-react@1.1.21
  - @backstage/core-plugin-api@1.8.0
  - @backstage/plugin-techdocs-react@1.1.13
  - @backstage/theme@0.4.4

## 1.1.2-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.8-next.2
  - @backstage/integration-react@1.1.21-next.1
  - @backstage/plugin-techdocs-react@1.1.13-next.2

## 1.1.2-next.1

### Patch Changes

- 62b5922916: Internal theme type updates
- Updated dependencies
  - @backstage/integration@1.7.2-next.0
  - @backstage/integration-react@1.1.21-next.1
  - @backstage/core-components@0.13.8-next.1
  - @backstage/core-plugin-api@1.8.0-next.0
  - @backstage/theme@0.4.4-next.0
  - @backstage/plugin-techdocs-react@1.1.13-next.1

## 1.1.2-next.0

### Patch Changes

- 4728b3960d: Fixed navigation bug that caused users to not be scrolled to the top of a new page. Fixed navigation bug where using backwards and forwards browser navigation did not scroll users to the correct place on the TechDoc page.
- 6c2b872153: Add official support for React 18.
- Updated dependencies
  - @backstage/core-components@0.13.7-next.0
  - @backstage/integration-react@1.1.21-next.0
  - @backstage/core-plugin-api@1.8.0-next.0
  - @backstage/plugin-techdocs-react@1.1.13-next.0
  - @backstage/theme@0.4.4-next.0
  - @backstage/integration@1.7.1

## 1.1.1

### Patch Changes

- 9a1fce352e: Updated dependency `@testing-library/jest-dom` to `^6.0.0`.
- f95af4e540: Updated dependency `@testing-library/dom` to `^9.0.0`.
- Updated dependencies
  - @backstage/integration@1.7.1
  - @backstage/core-plugin-api@1.7.0
  - @backstage/core-components@0.13.6
  - @backstage/integration-react@1.1.20
  - @backstage/plugin-techdocs-react@1.1.12
  - @backstage/theme@0.4.3

## 1.1.1-next.2

### Patch Changes

- Updated dependencies
  - @backstage/integration-react@1.1.20-next.2
  - @backstage/core-components@0.13.6-next.2
  - @backstage/core-plugin-api@1.7.0-next.1
  - @backstage/integration@1.7.1-next.1
  - @backstage/theme@0.4.3-next.0
  - @backstage/plugin-techdocs-react@1.1.12-next.2

## 1.1.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.6-next.1
  - @backstage/integration-react@1.1.20-next.1
  - @backstage/plugin-techdocs-react@1.1.12-next.1
  - @backstage/core-plugin-api@1.7.0-next.0
  - @backstage/integration@1.7.1-next.0
  - @backstage/theme@0.4.2

## 1.1.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.7.1-next.0
  - @backstage/core-plugin-api@1.7.0-next.0
  - @backstage/core-components@0.13.6-next.0
  - @backstage/integration-react@1.1.20-next.0
  - @backstage/plugin-techdocs-react@1.1.12-next.0
  - @backstage/theme@0.4.2

## 1.1.0

### Minor Changes

- 86c19906fe4b: Enable zoom icon for techdocs images inside lightbox

### Patch Changes

- 406b786a2a2c: Mark package as being free of side effects, allowing more optimized Webpack builds.
- 8cec7664e146: Removed `@types/node` dependency
- Updated dependencies
  - @backstage/integration-react@1.1.19
  - @backstage/core-components@0.13.5
  - @backstage/core-plugin-api@1.6.0
  - @backstage/integration@1.7.0
  - @backstage/plugin-techdocs-react@1.1.10
  - @backstage/theme@0.4.2

## 1.1.0-next.3

### Patch Changes

- 406b786a2a2c: Mark package as being free of side effects, allowing more optimized Webpack builds.
- Updated dependencies
  - @backstage/core-components@0.13.5-next.3
  - @backstage/core-plugin-api@1.6.0-next.3
  - @backstage/integration@1.7.0-next.3
  - @backstage/integration-react@1.1.19-next.3
  - @backstage/plugin-techdocs-react@1.1.10-next.3
  - @backstage/theme@0.4.2-next.0

## 1.1.0-next.2

### Patch Changes

- 8cec7664e146: Removed `@types/node` dependency
- Updated dependencies
  - @backstage/integration-react@1.1.19-next.2
  - @backstage/core-components@0.13.5-next.2
  - @backstage/core-plugin-api@1.6.0-next.2
  - @backstage/plugin-techdocs-react@1.1.10-next.2
  - @backstage/integration@1.7.0-next.2
  - @backstage/theme@0.4.1

## 1.1.0-next.1

### Minor Changes

- 86c19906fe4b: Enable zoom icon for techdocs images inside lightbox

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.5-next.1
  - @backstage/integration@1.7.0-next.1
  - @backstage/integration-react@1.1.19-next.1
  - @backstage/plugin-techdocs-react@1.1.10-next.1
  - @backstage/core-plugin-api@1.6.0-next.1
  - @backstage/theme@0.4.1

## 1.0.18-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration-react@1.1.18-next.0
  - @backstage/integration@1.7.0-next.0
  - @backstage/core-plugin-api@1.6.0-next.0
  - @backstage/core-components@0.13.5-next.0
  - @backstage/theme@0.4.1
  - @backstage/plugin-techdocs-react@1.1.10-next.0

## 1.0.16

### Patch Changes

- Updated dependencies
  - @backstage/integration-react@1.1.16
  - @backstage/integration@1.6.0
  - @backstage/core-components@0.13.4
  - @backstage/core-plugin-api@1.5.3
  - @backstage/theme@0.4.1
  - @backstage/plugin-techdocs-react@1.1.9

## 1.0.16-next.1

### Patch Changes

- Updated dependencies
  - @backstage/integration-react@1.1.16-next.1
  - @backstage/integration@1.5.1
  - @backstage/core-components@0.13.4-next.0
  - @backstage/core-plugin-api@1.5.3
  - @backstage/theme@0.4.1
  - @backstage/plugin-techdocs-react@1.1.9-next.0

## 1.0.16-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.4-next.0
  - @backstage/core-plugin-api@1.5.3
  - @backstage/integration@1.5.1
  - @backstage/integration-react@1.1.16-next.0
  - @backstage/theme@0.4.1
  - @backstage/plugin-techdocs-react@1.1.9-next.0

## 1.0.15

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.4.1
  - @backstage/core-components@0.13.3
  - @backstage/core-plugin-api@1.5.3
  - @backstage/integration@1.5.1
  - @backstage/integration-react@1.1.15
  - @backstage/plugin-techdocs-react@1.1.8

## 1.0.15-next.2

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.4.1-next.1
  - @backstage/core-plugin-api@1.5.3-next.1
  - @backstage/core-components@0.13.3-next.2
  - @backstage/integration@1.5.1-next.0
  - @backstage/integration-react@1.1.15-next.2
  - @backstage/plugin-techdocs-react@1.1.8-next.2

## 1.0.15-next.1

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.4.1-next.0
  - @backstage/core-components@0.13.3-next.1
  - @backstage/core-plugin-api@1.5.3-next.0
  - @backstage/integration-react@1.1.15-next.1
  - @backstage/plugin-techdocs-react@1.1.8-next.1

## 1.0.15-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.3-next.0
  - @backstage/core-plugin-api@1.5.2
  - @backstage/integration@1.5.1-next.0
  - @backstage/integration-react@1.1.15-next.0
  - @backstage/theme@0.4.0
  - @backstage/plugin-techdocs-react@1.1.8-next.0

## 1.0.14

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.5.2
  - @backstage/core-components@0.13.2
  - @backstage/theme@0.4.0
  - @backstage/integration@1.5.0
  - @backstage/plugin-techdocs-react@1.1.7
  - @backstage/integration-react@1.1.14

## 1.0.14-next.3

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.2-next.3
  - @backstage/core-plugin-api@1.5.2-next.0
  - @backstage/integration@1.5.0-next.0
  - @backstage/integration-react@1.1.14-next.3
  - @backstage/theme@0.4.0-next.1
  - @backstage/plugin-techdocs-react@1.1.7-next.3

## 1.0.14-next.2

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.4.0-next.1
  - @backstage/core-components@0.13.2-next.2
  - @backstage/integration-react@1.1.14-next.2
  - @backstage/plugin-techdocs-react@1.1.7-next.2
  - @backstage/core-plugin-api@1.5.2-next.0

## 1.0.14-next.1

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.5.0-next.0
  - @backstage/core-components@0.13.2-next.1
  - @backstage/core-plugin-api@1.5.2-next.0
  - @backstage/integration-react@1.1.14-next.1
  - @backstage/plugin-techdocs-react@1.1.7-next.1
  - @backstage/theme@0.4.0-next.0

## 1.0.14-next.0

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.4.0-next.0
  - @backstage/plugin-techdocs-react@1.1.7-next.0
  - @backstage/integration@1.4.5
  - @backstage/core-components@0.13.2-next.0
  - @backstage/core-plugin-api@1.5.1
  - @backstage/integration-react@1.1.14-next.0

## 1.0.13

### Patch Changes

- 6afc7f052ca: Show cursor pointer when hovering on lightbox
- Updated dependencies
  - @backstage/theme@0.3.0
  - @backstage/integration@1.4.5
  - @backstage/core-components@0.13.1
  - @backstage/integration-react@1.1.13
  - @backstage/plugin-techdocs-react@1.1.6
  - @backstage/core-plugin-api@1.5.1

## 1.0.13-next.2

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.3.0-next.0
  - @backstage/core-components@0.13.1-next.1
  - @backstage/integration-react@1.1.13-next.2
  - @backstage/plugin-techdocs-react@1.1.6-next.1
  - @backstage/core-plugin-api@1.5.1

## 1.0.13-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.1-next.0
  - @backstage/core-plugin-api@1.5.1
  - @backstage/integration-react@1.1.13-next.1
  - @backstage/plugin-techdocs-react@1.1.6-next.0

## 1.0.13-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.4.5-next.0
  - @backstage/integration-react@1.1.13-next.0
  - @backstage/core-components@0.13.0
  - @backstage/core-plugin-api@1.5.1
  - @backstage/theme@0.2.19
  - @backstage/plugin-techdocs-react@1.1.5

## 1.0.12

### Patch Changes

- c657d0a610e: Bump `photoswipe` dependency to `^5.3.7`.
- 8e00acb28db: Small tweaks to remove warnings in the console during development (mainly focusing on techdocs)
- e0c6e8b9c3c: Update peer dependencies
- Updated dependencies
  - @backstage/core-components@0.13.0
  - @backstage/plugin-techdocs-react@1.1.5
  - @backstage/integration-react@1.1.12
  - @backstage/theme@0.2.19
  - @backstage/core-plugin-api@1.5.1
  - @backstage/integration@1.4.4

## 1.0.12-next.3

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.13.0-next.3
  - @backstage/core-plugin-api@1.5.1-next.1
  - @backstage/integration@1.4.4-next.0
  - @backstage/integration-react@1.1.12-next.3
  - @backstage/theme@0.2.19-next.0
  - @backstage/plugin-techdocs-react@1.1.5-next.3

## 1.0.12-next.2

### Patch Changes

- c657d0a610e: Bump `photoswipe` dependency to `^5.3.7`.
- Updated dependencies
  - @backstage/core-components@0.12.6-next.2
  - @backstage/core-plugin-api@1.5.1-next.1
  - @backstage/integration@1.4.4-next.0
  - @backstage/integration-react@1.1.12-next.2
  - @backstage/theme@0.2.19-next.0
  - @backstage/plugin-techdocs-react@1.1.5-next.2

## 1.0.12-next.1

### Patch Changes

- e0c6e8b9c3c: Update peer dependencies
- Updated dependencies
  - @backstage/core-components@0.12.6-next.1
  - @backstage/integration-react@1.1.12-next.1
  - @backstage/core-plugin-api@1.5.1-next.0
  - @backstage/plugin-techdocs-react@1.1.5-next.1
  - @backstage/integration@1.4.4-next.0
  - @backstage/theme@0.2.19-next.0

## 1.0.12-next.0

### Patch Changes

- 8e00acb28db: Small tweaks to remove warnings in the console during development (mainly focusing on techdocs)
- Updated dependencies
  - @backstage/core-components@0.12.6-next.0
  - @backstage/plugin-techdocs-react@1.1.5-next.0
  - @backstage/integration-react@1.1.12-next.0
  - @backstage/core-plugin-api@1.5.0
  - @backstage/integration@1.4.3
  - @backstage/theme@0.2.18

## 1.0.11

### Patch Changes

- 52b0022dab7: Updated dependency `msw` to `^1.0.0`.
- 37cf85fb85c: Fixed bug in IssueLink component where the URL was not generated properly when the repository was located inside a Gitlab subgroup
- Updated dependencies
  - @backstage/core-components@0.12.5
  - @backstage/plugin-techdocs-react@1.1.4
  - @backstage/core-plugin-api@1.5.0
  - @backstage/integration-react@1.1.11
  - @backstage/integration@1.4.3
  - @backstage/theme@0.2.18

## 1.0.11-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.5-next.2
  - @backstage/plugin-techdocs-react@1.1.4-next.2
  - @backstage/core-plugin-api@1.5.0-next.2
  - @backstage/integration-react@1.1.11-next.2
  - @backstage/integration@1.4.3-next.0

## 1.0.11-next.1

### Patch Changes

- 52b0022dab7: Updated dependency `msw` to `^1.0.0`.
- 37cf85fb85c: Fixed bug in IssueLink component where the URL was not generated properly when the repository was located inside a Gitlab subgroup
- Updated dependencies
  - @backstage/core-components@0.12.5-next.1
  - @backstage/plugin-techdocs-react@1.1.4-next.1
  - @backstage/core-plugin-api@1.4.1-next.1
  - @backstage/integration-react@1.1.11-next.1
  - @backstage/integration@1.4.3-next.0
  - @backstage/theme@0.2.18-next.0

## 1.0.11-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.4.1-next.0
  - @backstage/plugin-techdocs-react@1.1.4-next.0
  - @backstage/core-components@0.12.5-next.0
  - @backstage/integration@1.4.2
  - @backstage/integration-react@1.1.11-next.0
  - @backstage/theme@0.2.17

## 1.0.10

### Patch Changes

- d950d3e217: Depend on `@material-ui/core` version `^4.12.2` like all other in-repo packages
- 4660b63947: Create a TechDocs `<LightBox/>` addon that allows users to open images in a light-box on documentation pages, they can navigate between images if there are several on one page.

  Here's an example on how to use it in a Backstage app:

  ```diff
  import {
    DefaultTechDocsHome,
    TechDocsIndexPage,
    TechDocsReaderPage,
  } from '@backstage/plugin-techdocs';
  import { TechDocsAddons } from '@backstage/plugin-techdocs-react/alpha';
  +import { LightBox } from '@backstage/plugin-techdocs-module-addons-contrib';

  const AppRoutes = () => {
    <FlatRoutes>
      // other plugin routes
      <Route path="/docs" element={<TechDocsIndexPage />}>
        <DefaultTechDocsHome />
      </Route>
      <Route
        path="/docs/:namespace/:kind/:name/*"
        element={<TechDocsReaderPage />}
      >
        <TechDocsAddons>
  +       <LightBox />
        </TechDocsAddons>
      </Route>
    </FlatRoutes>;
  };
  ```

- Updated dependencies
  - @backstage/core-components@0.12.4
  - @backstage/theme@0.2.17
  - @backstage/core-plugin-api@1.4.0
  - @backstage/integration@1.4.2
  - @backstage/integration-react@1.1.10
  - @backstage/plugin-techdocs-react@1.1.3

## 1.0.10-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.4-next.1
  - @backstage/core-plugin-api@1.3.0
  - @backstage/integration@1.4.2
  - @backstage/integration-react@1.1.10-next.1
  - @backstage/theme@0.2.16
  - @backstage/plugin-techdocs-react@1.1.3-next.2

## 1.0.10-next.1

### Patch Changes

- d950d3e217: Depend on `@material-ui/core` version `^4.12.2` like all other in-repo packages
- Updated dependencies
  - @backstage/core-components@0.12.4-next.0
  - @backstage/core-plugin-api@1.3.0
  - @backstage/integration@1.4.2
  - @backstage/integration-react@1.1.10-next.0
  - @backstage/theme@0.2.16
  - @backstage/plugin-techdocs-react@1.1.3-next.1

## 1.0.10-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-techdocs-react@1.1.3-next.0
  - @backstage/integration-react@1.1.9

## 1.0.9

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.3
  - @backstage/core-plugin-api@1.3.0
  - @backstage/plugin-techdocs-react@1.1.2
  - @backstage/integration@1.4.2
  - @backstage/integration-react@1.1.9
  - @backstage/theme@0.2.16

## 1.0.9-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.3.0-next.1
  - @backstage/plugin-techdocs-react@1.1.2-next.2
  - @backstage/core-components@0.12.3-next.2
  - @backstage/integration@1.4.2-next.0
  - @backstage/integration-react@1.1.9-next.2
  - @backstage/theme@0.2.16

## 1.0.9-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.3-next.1
  - @backstage/core-plugin-api@1.2.1-next.0
  - @backstage/integration@1.4.2-next.0
  - @backstage/integration-react@1.1.9-next.1
  - @backstage/theme@0.2.16
  - @backstage/plugin-techdocs-react@1.1.2-next.1

## 1.0.9-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.3-next.0
  - @backstage/plugin-techdocs-react@1.1.2-next.0
  - @backstage/core-plugin-api@1.2.0
  - @backstage/integration@1.4.1
  - @backstage/integration-react@1.1.9-next.0
  - @backstage/theme@0.2.16

## 1.0.8

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.2
  - @backstage/integration-react@1.1.8
  - @backstage/plugin-techdocs-react@1.1.1

## 1.0.7

### Patch Changes

- 3280711113: Updated dependency `msw` to `^0.49.0`.
- 5fb6d5e92e: Updated dependency `@react-hookz/web` to `^19.0.0`.
- 146378c146: Updated dependency `@react-hookz/web` to `^20.0.0`.
- 8536e7c281: Use `app.title` from `app-config.yaml` when creating new Documentation Feedback issue. `Backstage` is the default value.
- Updated dependencies
  - @backstage/plugin-techdocs-react@1.1.0
  - @backstage/core-plugin-api@1.2.0
  - @backstage/core-components@0.12.1
  - @backstage/integration-react@1.1.7
  - @backstage/integration@1.4.1
  - @backstage/theme@0.2.16

## 1.0.7-next.4

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.1-next.4
  - @backstage/core-plugin-api@1.2.0-next.2
  - @backstage/integration@1.4.1-next.1
  - @backstage/integration-react@1.1.7-next.4
  - @backstage/theme@0.2.16
  - @backstage/plugin-techdocs-react@1.0.7-next.4

## 1.0.7-next.3

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.1-next.3
  - @backstage/core-plugin-api@1.2.0-next.2
  - @backstage/integration@1.4.1-next.1
  - @backstage/integration-react@1.1.7-next.3
  - @backstage/theme@0.2.16
  - @backstage/plugin-techdocs-react@1.0.7-next.3

## 1.0.7-next.2

### Patch Changes

- 5fb6d5e92e: Updated dependency `@react-hookz/web` to `^19.0.0`.
- 146378c146: Updated dependency `@react-hookz/web` to `^20.0.0`.
- Updated dependencies
  - @backstage/core-plugin-api@1.2.0-next.2
  - @backstage/core-components@0.12.1-next.2
  - @backstage/integration-react@1.1.7-next.2
  - @backstage/plugin-techdocs-react@1.0.7-next.2
  - @backstage/integration@1.4.1-next.1
  - @backstage/theme@0.2.16

## 1.0.7-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.1-next.1
  - @backstage/core-plugin-api@1.1.1-next.1
  - @backstage/integration-react@1.1.7-next.1
  - @backstage/plugin-techdocs-react@1.0.7-next.1
  - @backstage/integration@1.4.1-next.1
  - @backstage/theme@0.2.16

## 1.0.7-next.0

### Patch Changes

- 3280711113: Updated dependency `msw` to `^0.49.0`.
- 8536e7c281: Use `app.title` from `app-config.yaml` when creating new Documentation Feedback issue. `Backstage` is the default value.
- Updated dependencies
  - @backstage/plugin-techdocs-react@1.0.7-next.0
  - @backstage/core-components@0.12.1-next.0
  - @backstage/core-plugin-api@1.1.1-next.0
  - @backstage/integration-react@1.1.7-next.0
  - @backstage/integration@1.4.1-next.0
  - @backstage/theme@0.2.16

## 1.0.6

### Patch Changes

- c1784a4980: Replaces in-code uses of `GitHub` with `Github` and deprecates old versions.
- Updated dependencies
  - @backstage/core-components@0.12.0
  - @backstage/core-plugin-api@1.1.0
  - @backstage/integration@1.4.0
  - @backstage/plugin-techdocs-react@1.0.6
  - @backstage/integration-react@1.1.6
  - @backstage/theme@0.2.16

## 1.0.6-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.12.0-next.1
  - @backstage/core-plugin-api@1.1.0-next.0
  - @backstage/integration@1.4.0-next.0
  - @backstage/integration-react@1.1.6-next.1
  - @backstage/theme@0.2.16
  - @backstage/plugin-techdocs-react@1.0.6-next.1

## 1.0.6-next.0

### Patch Changes

- c1784a4980: Replaces in-code uses of `GitHub` with `Github` and deprecates old versions.
- Updated dependencies
  - @backstage/core-components@0.12.0-next.0
  - @backstage/core-plugin-api@1.1.0-next.0
  - @backstage/integration@1.4.0-next.0
  - @backstage/integration-react@1.1.6-next.0
  - @backstage/plugin-techdocs-react@1.0.6-next.0
  - @backstage/theme@0.2.16

## 1.0.5

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.11.2
  - @backstage/plugin-techdocs-react@1.0.5
  - @backstage/integration-react@1.1.5
  - @backstage/core-plugin-api@1.0.7
  - @backstage/integration@1.3.2
  - @backstage/theme@0.2.16

## 1.0.5-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.11.2-next.2
  - @backstage/core-plugin-api@1.0.7-next.2
  - @backstage/integration@1.3.2-next.2
  - @backstage/integration-react@1.1.5-next.2
  - @backstage/theme@0.2.16
  - @backstage/plugin-techdocs-react@1.0.5-next.2

## 1.0.5-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.11.2-next.1
  - @backstage/core-plugin-api@1.0.7-next.1
  - @backstage/integration@1.3.2-next.1
  - @backstage/integration-react@1.1.5-next.1
  - @backstage/theme@0.2.16
  - @backstage/plugin-techdocs-react@1.0.5-next.1

## 1.0.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.11.2-next.0
  - @backstage/plugin-techdocs-react@1.0.5-next.0
  - @backstage/integration-react@1.1.5-next.0
  - @backstage/core-plugin-api@1.0.7-next.0
  - @backstage/integration@1.3.2-next.0
  - @backstage/theme@0.2.16

## 1.0.4

### Patch Changes

- eadf56bbbf: Bump `git-url-parse` version to `^13.0.0`
- 3f739be9d9: Minor API signatures cleanup
- 7d47def9c4: Removed dependency on `@types/jest`.
- 667d917488: Updated dependency `msw` to `^0.47.0`.
- 87ec2ba4d6: Updated dependency `msw` to `^0.46.0`.
- bf5e9030eb: Updated dependency `msw` to `^0.45.0`.
- Updated dependencies
  - @backstage/core-components@0.11.1
  - @backstage/core-plugin-api@1.0.6
  - @backstage/plugin-techdocs-react@1.0.4
  - @backstage/integration@1.3.1
  - @backstage/integration-react@1.1.4

## 1.0.4-next.2

### Patch Changes

- 7d47def9c4: Removed dependency on `@types/jest`.
- Updated dependencies
  - @backstage/core-components@0.11.1-next.3
  - @backstage/core-plugin-api@1.0.6-next.3
  - @backstage/integration@1.3.1-next.2
  - @backstage/integration-react@1.1.4-next.2
  - @backstage/plugin-techdocs-react@1.0.4-next.2

## 1.0.4-next.1

### Patch Changes

- eadf56bbbf: Bump `git-url-parse` version to `^13.0.0`
- 667d917488: Updated dependency `msw` to `^0.47.0`.
- 87ec2ba4d6: Updated dependency `msw` to `^0.46.0`.
- Updated dependencies
  - @backstage/integration@1.3.1-next.1
  - @backstage/core-components@0.11.1-next.2
  - @backstage/core-plugin-api@1.0.6-next.2
  - @backstage/integration-react@1.1.4-next.1

## 1.0.4-next.0

### Patch Changes

- 3f739be9d9: Minor API signatures cleanup
- bf5e9030eb: Updated dependency `msw` to `^0.45.0`.
- Updated dependencies
  - @backstage/core-plugin-api@1.0.6-next.0
  - @backstage/core-components@0.11.1-next.0
  - @backstage/integration-react@1.1.4-next.0
  - @backstage/integration@1.3.1-next.0
  - @backstage/plugin-techdocs-react@1.0.4-next.0

## 1.0.3

### Patch Changes

- ad35364e97: feat(techdocs): add edit button support for bitbucketServer
- Updated dependencies
  - @backstage/integration@1.3.0
  - @backstage/core-components@0.11.0
  - @backstage/core-plugin-api@1.0.5
  - @backstage/plugin-techdocs-react@1.0.3
  - @backstage/integration-react@1.1.3

## 1.0.3-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.11.0-next.2
  - @backstage/integration-react@1.1.3-next.1
  - @backstage/plugin-techdocs-react@1.0.3-next.2

## 1.0.3-next.1

### Patch Changes

- ad35364e97: feat(techdocs): add edit button support for bitbucketServer
- Updated dependencies
  - @backstage/core-components@0.10.1-next.1
  - @backstage/integration@1.3.0-next.1
  - @backstage/plugin-techdocs-react@1.0.3-next.1

## 1.0.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/integration@1.3.0-next.0
  - @backstage/core-plugin-api@1.0.5-next.0
  - @backstage/integration-react@1.1.3-next.0
  - @backstage/core-components@0.10.1-next.0
  - @backstage/plugin-techdocs-react@1.0.3-next.0

## 1.0.2

### Patch Changes

- a70869e775: Updated dependency `msw` to `^0.43.0`.
- 693990d4fe: Updated dependency `@react-hookz/web` to `^15.0.0`.
- 8006d0f9bf: Updated dependency `msw` to `^0.44.0`.
- e2d7b76f43: Upgrade git-url-parse to 12.0.0.

  Motivation for upgrade is transitively upgrading parse-url which is vulnerable
  to several CVEs detected by Snyk.

  - SNYK-JS-PARSEURL-2935944
  - SNYK-JS-PARSEURL-2935947
  - SNYK-JS-PARSEURL-2936249

- Updated dependencies
  - @backstage/core-components@0.10.0
  - @backstage/plugin-techdocs-react@1.0.2
  - @backstage/core-plugin-api@1.0.4
  - @backstage/integration@1.2.2
  - @backstage/integration-react@1.1.2
  - @backstage/theme@0.2.16

## 1.0.2-next.3

### Patch Changes

- a70869e775: Updated dependency `msw` to `^0.43.0`.
- 693990d4fe: Updated dependency `@react-hookz/web` to `^15.0.0`.
- Updated dependencies
  - @backstage/core-plugin-api@1.0.4-next.0
  - @backstage/core-components@0.10.0-next.3
  - @backstage/integration-react@1.1.2-next.3
  - @backstage/integration@1.2.2-next.3
  - @backstage/plugin-techdocs-react@1.0.2-next.2

## 1.0.2-next.2

### Patch Changes

- e2d7b76f43: Upgrade git-url-parse to 12.0.0.

  Motivation for upgrade is transitively upgrading parse-url which is vulnerable
  to several CVEs detected by Snyk.

  - SNYK-JS-PARSEURL-2935944
  - SNYK-JS-PARSEURL-2935947
  - SNYK-JS-PARSEURL-2936249

- Updated dependencies
  - @backstage/core-components@0.10.0-next.2
  - @backstage/theme@0.2.16-next.1
  - @backstage/integration@1.2.2-next.2
  - @backstage/integration-react@1.1.2-next.2
  - @backstage/plugin-techdocs-react@1.0.2-next.1

## 1.0.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.9.6-next.1
  - @backstage/theme@0.2.16-next.0
  - @backstage/integration@1.2.2-next.1
  - @backstage/integration-react@1.1.2-next.1

## 1.0.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.9.6-next.0
  - @backstage/plugin-techdocs-react@1.0.2-next.0
  - @backstage/integration@1.2.2-next.0
  - @backstage/integration-react@1.1.2-next.0

## 1.0.1

### Patch Changes

- 8f7b1835df: Updated dependency `msw` to `^0.41.0`.
- 6968b65ba1: Updated dependency `@react-hookz/web` to `^14.0.0`.
- Updated dependencies
  - @backstage/core-components@0.9.5
  - @backstage/integration@1.2.1
  - @backstage/core-plugin-api@1.0.3
  - @backstage/integration-react@1.1.1
  - @backstage/plugin-techdocs-react@1.0.1

## 1.0.1-next.1

### Patch Changes

- 8f7b1835df: Updated dependency `msw` to `^0.41.0`.
- Updated dependencies
  - @backstage/core-components@0.9.5-next.1
  - @backstage/core-plugin-api@1.0.3-next.0
  - @backstage/integration-react@1.1.1-next.1
  - @backstage/integration@1.2.1-next.1
  - @backstage/plugin-techdocs-react@1.0.1-next.1

## 1.0.1-next.0

### Patch Changes

- 6968b65ba1: Updated dependency `@react-hookz/web` to `^14.0.0`.
- Updated dependencies
  - @backstage/core-components@0.9.5-next.0
  - @backstage/integration@1.2.1-next.0
  - @backstage/plugin-techdocs-react@1.0.1-next.0
  - @backstage/integration-react@1.1.1-next.0

## 1.0.0

### Major Changes

- 0ad901569f: The TechDocs Addon framework is now generally available.

### Minor Changes

- 5f4dbd2b52: A package for contributed TechDocs addons.

  In this release it will introduce the ReportIssue addon, which lets you select text and open a GitHub/Gitlab issue.

### Patch Changes

- 10d86dedc0: Improved inline/type documentation for the <ReportIssue /> addon.
- 52419be116: Create a TechDocs `<TextSize/>` addon that allows users to set a font size in the browser's local storage for the text of documentation pages.

  Here's an example on how to use it in a Backstage app:

  ```diff
  import {
    DefaultTechDocsHome,
    TechDocsIndexPage,
    TechDocsReaderPage,
  } from '@backstage/plugin-techdocs';
  import { TechDocsAddons } from '@backstage/plugin-techdocs-react/alpha';
  +import { TextSize } from '@backstage/plugin-techdocs-module-addons-contrib';

  const AppRoutes = () => {
    <FlatRoutes>
      // other plugin routes
      <Route path="/docs" element={<TechDocsIndexPage />}>
        <DefaultTechDocsHome />
      </Route>
      <Route
        path="/docs/:namespace/:kind/:name/*"
        element={<TechDocsReaderPage />}
      >
        <TechDocsAddons>
  +       <TextSize />
        </TechDocsAddons>
      </Route>
    </FlatRoutes>;
  };
  ```

- 075a9a067b: Updated the return type of `createTechDocsAddonExtension` to better reflect the fact that passing children to Addon components is not a valid use-case.
- c25e880e36: Introducing the Expandable Navigation addon, which lets you expand and collapse the TechDocs main navigation and store your preference in local storage.
- Updated dependencies
  - @backstage/core-components@0.9.4
  - @backstage/integration@1.2.0
  - @backstage/core-plugin-api@1.0.2
  - @backstage/integration-react@1.1.0
  - @backstage/plugin-techdocs-react@1.0.0

## 0.1.0-next.2

### Patch Changes

- 52419be116: Create a TechDocs `<TextSize/>` addon that allows users to set a font size in the browser's local storage for the text of documentation pages.

  Here's an example on how to use it in a Backstage app:

  ```diff
  import {
    DefaultTechDocsHome,
    TechDocsIndexPage,
    TechDocsReaderPage,
  } from '@backstage/plugin-techdocs';
  import { TechDocsAddons } from '@backstage/plugin-techdocs-react/alpha';
  +import { TextSize } from '@backstage/plugin-techdocs-module-addons-contrib';

  const AppRoutes = () => {
    <FlatRoutes>
      // other plugin routes
      <Route path="/docs" element={<TechDocsIndexPage />}>
        <DefaultTechDocsHome />
      </Route>
      <Route
        path="/docs/:namespace/:kind/:name/*"
        element={<TechDocsReaderPage />}
      >
        <TechDocsAddons>
  +       <TextSize />
        </TechDocsAddons>
      </Route>
    </FlatRoutes>;
  };
  ```

- Updated dependencies
  - @backstage/core-components@0.9.4-next.1
  - @backstage/plugin-techdocs-react@0.1.1-next.2
  - @backstage/core-plugin-api@1.0.2-next.1
  - @backstage/integration@1.2.0-next.1
  - @backstage/integration-react@1.1.0-next.2

## 0.1.0-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.9.4-next.0
  - @backstage/core-plugin-api@1.0.2-next.0
  - @backstage/plugin-techdocs-react@0.1.1-next.1
  - @backstage/integration-react@1.1.0-next.1

## 0.1.0-next.0

### Minor Changes

- 5f4dbd2b52: A package for contributed TechDocs addons.

  In this release it will introduce the ReportIssue addon, which lets you select text and open a GitHub/Gitlab issue.

### Patch Changes

- 075a9a067b: Updated the return type of `createTechDocsAddonExtension` to better reflect the fact that passing children to Addon components is not a valid use-case.
- Updated dependencies
  - @backstage/integration@1.2.0-next.0
  - @backstage/integration-react@1.1.0-next.0
  - @backstage/plugin-techdocs-react@0.1.1-next.0
