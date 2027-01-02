# @backstage/plugin-signals-react

## 0.0.30-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@1.2.0-next.1
  - @backstage/core-plugin-api@1.13.2-next.1

## 0.0.30-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@1.1.1-next.0
  - @backstage/types@1.3.0-next.0
  - @backstage/core-plugin-api@1.13.2-next.0

## 0.0.29

### Patch Changes

- bc202d5: Fixed published type declarations that imported packages not declared as dependencies, which could fail to resolve with package managers that don't hoist dependencies, such as pnpm.
- 75d2ebd: Removed the unused dependency on `@material-ui/core`.
- Updated dependencies
  - @backstage/frontend-plugin-api@1.1.0
  - @backstage/types@1.2.3
  - @backstage/core-plugin-api@1.13.1

## 0.0.29-next.1

### Patch Changes

- bc202d5: Fixed published type declarations that imported packages not declared as dependencies, which could fail to resolve with package managers that don't hoist dependencies, such as pnpm.
- 75d2ebd: Removed the unused dependency on `@material-ui/core`.

## 0.0.29-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.13.1-next.0

## 0.0.28

### Patch Changes

- 4bbc7a9: Removed explicit support for React 17: the peer dependency range for `react`, `react-dom` and `@types/react` is now `^18.0.0`. React 17 is no longer tested or guaranteed to work, although it may continue to work in some cases. See the [migration guide](https://backstage.io/docs/frontend-system/architecture/migrations#157).
- Updated dependencies
  - @backstage/core-plugin-api@1.13.0

## 0.0.28-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.12-next.0

## 0.0.27

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.11

## 0.0.27-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.11-next.0

## 0.0.26

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.10

## 0.0.26-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.10-next.0

## 0.0.25

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.9

## 0.0.25-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.9-next.0

## 0.0.24

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.8

## 0.0.24-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.8-next.0

## 0.0.23

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.7

## 0.0.23-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.7-next.0

## 0.0.22

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.6

## 0.0.22-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.6-next.0
  - @backstage/types@1.2.2

## 0.0.21

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.5

## 0.0.21-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.5-next.0
  - @backstage/types@1.2.2

## 0.0.20

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.4

## 0.0.20-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.4-next.0
  - @backstage/types@1.2.2

## 0.0.19

### Patch Changes

- a7e0d50: Updated `react-router-dom` peer dependency to `^6.30.2` and explicitly disabled v7 future flags to suppress deprecation warnings.
- Updated dependencies
  - @backstage/core-plugin-api@1.12.3

## 0.0.19-next.1

### Patch Changes

- a7e0d50: Prepare for React Router v7 migration by updating to v6.30.2 across all NFS packages and enabling v7 future flags. Convert routes from splat paths to parent/child structure with Outlet components.
- Updated dependencies
  - @backstage/core-plugin-api@1.12.3-next.1

## 0.0.19-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.2-next.0
  - @backstage/types@1.2.2

## 0.0.18

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.1

## 0.0.18-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.1-next.0
  - @backstage/types@1.2.2

## 0.0.17

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.0

## 0.0.17-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.11.2-next.0
  - @backstage/types@1.2.2

## 0.0.16

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.11.1

## 0.0.16-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.11.1-next.0

## 0.0.15

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.9

## 0.0.15-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.9-next.0

## 0.0.14

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.8
  - @backstage/types@1.2.1

## 0.0.13

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.7
  - @backstage/types@1.2.1

## 0.0.13-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.7-next.0
  - @backstage/types@1.2.1

## 0.0.12

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.6
  - @backstage/types@1.2.1

## 0.0.12-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.6-next.0
  - @backstage/types@1.2.1

## 0.0.11

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.5
  - @backstage/types@1.2.1

## 0.0.10

### Patch Changes

- 58ec9e7: Removed older versions of React packages as a preparatory step for upgrading to React 19. This commit does not introduce any functional changes, but removes dependencies on previous React versions, allowing for a cleaner upgrade path in subsequent commits.
- Updated dependencies
  - @backstage/core-plugin-api@1.10.4
  - @backstage/types@1.2.1

## 0.0.10-next.0

### Patch Changes

- 58ec9e7: Removed older versions of React packages as a preparatory step for upgrading to React 19. This commit does not introduce any functional changes, but removes dependencies on previous React versions, allowing for a cleaner upgrade path in subsequent commits.
- Updated dependencies
  - @backstage/core-plugin-api@1.10.4-next.0
  - @backstage/types@1.2.1

## 0.0.9

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.3
  - @backstage/types@1.2.1

## 0.0.9-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.3-next.0
  - @backstage/types@1.2.1-next.0

## 0.0.8

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.2
  - @backstage/types@1.2.0

## 0.0.8-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.2-next.0
  - @backstage/types@1.2.0

## 0.0.7

### Patch Changes

- Updated dependencies
  - @backstage/types@1.2.0
  - @backstage/core-plugin-api@1.10.1

## 0.0.6

### Patch Changes

- e969dc7: Move `@types/react` to a peer dependency.
- Updated dependencies
  - @backstage/core-plugin-api@1.10.0
  - @backstage/types@1.1.1

## 0.0.6-next.1

### Patch Changes

- e969dc7: Move `@types/react` to a peer dependency.
- Updated dependencies
  - @backstage/core-plugin-api@1.10.0-next.1
  - @backstage/types@1.1.1

## 0.0.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.0-next.0
  - @backstage/types@1.1.1

## 0.0.5

### Patch Changes

- 836127c: Updated dependency `@testing-library/react` to `^16.0.0`.
- 0389801: Fix for `useSignal` returning the inverse value for `isSignalsAvailable`.
- Updated dependencies
  - @backstage/core-plugin-api@1.9.4
  - @backstage/types@1.1.1

## 0.0.5-next.1

### Patch Changes

- 836127c: Updated dependency `@testing-library/react` to `^16.0.0`.
- Updated dependencies
  - @backstage/core-plugin-api@1.9.4-next.0
  - @backstage/types@1.1.1

## 0.0.5-next.0

### Patch Changes

- 0389801: Fix for `useSignal` returning the inverse value for `isSignalsAvailable`.
- Updated dependencies
  - @backstage/core-plugin-api@1.9.3
  - @backstage/types@1.1.1

## 0.0.4

### Patch Changes

- d44a20a: Added additional plugin metadata to `package.json`.
- Updated dependencies
  - @backstage/core-plugin-api@1.9.3
  - @backstage/types@1.1.1

## 0.0.4-next.1

### Patch Changes

- d44a20a: Added additional plugin metadata to `package.json`.
- Updated dependencies
  - @backstage/core-plugin-api@1.9.3-next.0
  - @backstage/types@1.1.1

## 0.0.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.9.3-next.0
  - @backstage/types@1.1.1

## 0.0.3

### Patch Changes

- abfbcfc: Updated dependency `@testing-library/react` to `^15.0.0`.
- f06458c: fixed typo in docs
- Updated dependencies
  - @backstage/core-plugin-api@1.9.2
  - @backstage/types@1.1.1

## 0.0.3-next.0

### Patch Changes

- f06458c: fixed typo in docs
- Updated dependencies
  - @backstage/core-plugin-api@1.9.1
  - @backstage/types@1.1.1

## 0.0.2

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.9.1
  - @backstage/types@1.1.1

## 0.0.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.9.1-next.1
  - @backstage/types@1.1.1

## 0.0.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.9.1-next.0
  - @backstage/types@1.1.1

## 0.0.1

### Patch Changes

- 447d210: Fix disconnect loop on server start
- 8472188: Added or fixed the `repository` field in `package.json`.
- 047bead: Add support to subscribe and publish messages through signals plugins
- 1ab22c4: Allow defining signal type to publish and receive
- Updated dependencies
  - @backstage/core-plugin-api@1.9.0
  - @backstage/types@1.1.1

## 0.0.1-next.3

### Patch Changes

- 8472188: Added or fixed the `repository` field in `package.json`.
- 1ab22c4: Allow defining signal type to publish and receive
- Updated dependencies
  - @backstage/core-plugin-api@1.9.0-next.1
  - @backstage/types@1.1.1

## 0.0.1-next.2

### Patch Changes

- 447d210: Fix disconnect loop on server start
- Updated dependencies
  - @backstage/core-plugin-api@1.9.0-next.1
  - @backstage/types@1.1.1

## 0.0.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.8.3-next.0
  - @backstage/types@1.1.1

## 0.0.1-next.0

### Patch Changes

- 047bead: Add support to subscribe and publish messages through signals plugins
- Updated dependencies
  - @backstage/core-plugin-api@1.8.2
  - @backstage/types@1.1.1
