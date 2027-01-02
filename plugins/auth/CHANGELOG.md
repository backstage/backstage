# @backstage/plugin-auth

## 0.1.16-next.2

### Patch Changes

- 6a2570d: Added the opt-in `app-root-element:auth/auto-logout` extension for the new frontend system. Enable it in `app.extensions`. By default, users are signed out after 15 minutes of inactivity and see a warning for the final 10 seconds. Set `idleTimeoutMinutes` and `promptBeforeIdleSeconds` in its `config` to control when inactive users are warned and signed out. Use the exported `authTranslationRef` to translate the warning dialog.

  By default, users who close all Backstage tabs are signed out when they return if the idle timeout has elapsed since their last activity. Set `logoutIfDisconnected: false` in the extension's `config` to skip this check.

- 53108fe: Prepared the published types for the React 19 type definitions. React 19 itself is not supported yet.
- Updated dependencies
  - @backstage/frontend-plugin-api@1.2.0-next.1
  - @backstage/ui@0.20.2-next.2
  - @backstage/theme@0.7.6-next.0

## 0.1.16-next.1

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.20.2-next.1
  - @backstage/frontend-plugin-api@1.1.1-next.0
  - @backstage/errors@1.4.2-next.0

## 0.1.16-next.0

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.20.2-next.0

## 0.1.15

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.20.1
  - @backstage/frontend-plugin-api@1.1.0
  - @backstage/theme@0.7.5
  - @backstage/errors@1.4.1

## 0.1.15-next.1

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.7.5-next.0

## 0.1.15-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@1.1.0-next.0
  - @backstage/ui@0.20.1-next.0

## 0.1.14

### Patch Changes

- 4bbc7a9: Removed explicit support for React 17: the peer dependency range for `react`, `react-dom` and `@types/react` is now `^18.0.0`. React 17 is no longer tested or guaranteed to work, although it may continue to work in some cases. See the [migration guide](https://backstage.io/docs/frontend-system/architecture/migrations#157).
- Updated dependencies
  - @backstage/frontend-plugin-api@1.0.0
  - @backstage/errors@1.4.0
  - @backstage/ui@0.20.0
  - @backstage/theme@0.7.4

## 0.1.14-next.2

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.4.0-next.0
  - @backstage/ui@0.20.0-next.0
  - @backstage/frontend-plugin-api@0.19.0-next.2

## 0.1.14-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.19.0-next.1

## 0.1.14-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.3-next.0

## 0.1.13

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.2
  - @backstage/ui@0.19.0
  - @backstage/errors@1.3.2

## 0.1.13-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.2-next.1
  - @backstage/ui@0.19.0-next.0

## 0.1.13-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.2-next.0
  - @backstage/frontend-plugin-api@0.18.2-next.0

## 0.1.12

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.18.0
  - @backstage/frontend-plugin-api@0.18.1

## 0.1.12-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.1-next.0
  - @backstage/ui@0.18.0-next.1

## 0.1.12-next.0

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.17.2-next.0

## 0.1.11

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.17.1
  - @backstage/frontend-plugin-api@0.18.0

## 0.1.11-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.18.0-next.0

## 0.1.11-next.0

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.17.1-next.0

## 0.1.10

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.3
  - @backstage/ui@0.17.0

## 0.1.10-next.0

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.17.0-next.0
  - @backstage/frontend-plugin-api@0.17.3-next.0

## 0.1.9

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.2
  - @backstage/ui@0.16.0

## 0.1.9-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.17.2-next.0
  - @backstage/ui@0.15.1-next.0

## 0.1.8

### Patch Changes

- f635139: Limited `@remixicon/react` dependency to versions below 4.9.0 due to a license change in that release.
- 4f62755: Improved the OAuth consent dialog for MCP authorization by showing more client details, including the client metadata host for CIMD clients, the metadata URL, callback URL, and requested scopes.
- Updated dependencies
  - @backstage/ui@0.15.0
  - @backstage/errors@1.3.1
  - @backstage/frontend-plugin-api@0.17.0

## 0.1.8-next.2

### Patch Changes

- 4f62755: Improved the OAuth consent dialog for MCP authorization by showing more client details, including the client metadata host for CIMD clients, the metadata URL, callback URL, and requested scopes.
- Updated dependencies
  - @backstage/ui@0.15.0-next.3

## 0.1.8-next.1

### Patch Changes

- f635139: Limited `@remixicon/react` dependency to versions below 4.9.0 due to a license change in that release.
- Updated dependencies
  - @backstage/ui@0.15.0-next.1
  - @backstage/frontend-plugin-api@0.17.0-next.1

## 0.1.8-next.0

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.15.0-next.0
  - @backstage/errors@1.3.1-next.0
  - @backstage/frontend-plugin-api@0.17.0-next.0
  - @backstage/theme@0.7.3

## 0.1.7

### Patch Changes

- 482ceed: Migrated from `assertError` to `toError` for error handling.
- Updated dependencies
  - @backstage/ui@0.14.0
  - @backstage/errors@1.3.0
  - @backstage/theme@0.7.3
  - @backstage/frontend-plugin-api@0.16.0

## 0.1.7-next.2

### Patch Changes

- 482ceed: Migrated from `assertError` to `toError` for error handling.
- Updated dependencies
  - @backstage/ui@0.14.0-next.2
  - @backstage/errors@1.3.0-next.0
  - @backstage/theme@0.7.3-next.0
  - @backstage/frontend-plugin-api@0.16.0-next.2

## 0.1.7-next.1

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.14.0-next.1
  - @backstage/frontend-plugin-api@0.16.0-next.1

## 0.1.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/ui@0.14.0-next.0
  - @backstage/frontend-plugin-api@0.15.2-next.0
  - @backstage/errors@1.2.7
  - @backstage/theme@0.7.2

## 0.1.6

### Patch Changes

- 06294aa: Migrated the ConsentPage UI from Material-UI and `@backstage/core-components` to `@backstage/ui`.
- aa29b50: New frontend system pages now use the default plugin header together with `HeaderPage` instead of the legacy core page header pattern.
- Updated dependencies
  - @backstage/ui@0.13.0
  - @backstage/frontend-plugin-api@0.15.0

## 0.1.6-next.1

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.15.0-next.1
  - @backstage/core-components@0.18.8-next.1

## 0.1.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.14.2-next.0
  - @backstage/core-components@0.18.8-next.0
  - @backstage/errors@1.2.7
  - @backstage/theme@0.7.2

## 0.1.5

### Patch Changes

- a7e0d50: Updated `react-router-dom` peer dependency to `^6.30.2` and explicitly disabled v7 future flags to suppress deprecation warnings.
- Updated dependencies
  - @backstage/core-components@0.18.7
  - @backstage/theme@0.7.2
  - @backstage/frontend-plugin-api@0.14.0

## 0.1.5-next.2

### Patch Changes

- a7e0d50: Prepare for React Router v7 migration by updating to v6.30.2 across all NFS packages and enabling v7 future flags. Convert routes from splat paths to parent/child structure with Outlet components.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.14.0-next.2
  - @backstage/core-components@0.18.7-next.2
  - @backstage/theme@0.7.2-next.1

## 0.1.5-next.1

### Patch Changes

- Updated dependencies
  - @backstage/theme@0.7.2-next.0
  - @backstage/frontend-plugin-api@0.14.0-next.1
  - @backstage/core-components@0.18.7-next.1

## 0.1.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.6-next.0
  - @backstage/frontend-plugin-api@0.14.0-next.0
  - @backstage/errors@1.2.7
  - @backstage/theme@0.7.1

## 0.1.4

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.3
  - @backstage/core-components@0.18.5

## 0.1.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.5-next.0

## 0.1.3

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.2
  - @backstage/core-components@0.18.4
  - @backstage/theme@0.7.1

## 0.1.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.2-next.0
  - @backstage/theme@0.7.1-next.0
  - @backstage/core-components@0.18.4-next.0
  - @backstage/errors@1.2.7

## 0.1.2

### Patch Changes

- 1609e79: Authentication content screen now uses application title.
- Updated dependencies
  - @backstage/frontend-plugin-api@0.13.0
  - @backstage/core-components@0.18.3

## 0.1.2-next.0

### Patch Changes

- 1609e79: Authentication content screen now uses application title.
- Updated dependencies
  - @backstage/core-components@0.18.3-next.0
  - @backstage/frontend-plugin-api@0.12.2-next.0
  - @backstage/errors@1.2.7
  - @backstage/theme@0.7.0

## 0.1.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.2
  - @backstage/frontend-plugin-api@0.12.1
  - @backstage/theme@0.7.0

## 0.1.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.2-next.2
  - @backstage/theme@0.6.9-next.0

## 0.1.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.2-next.0
  - @backstage/frontend-plugin-api@0.12.1-next.0
  - @backstage/errors@1.2.7
  - @backstage/theme@0.6.8

## 0.1.0

### Minor Changes

- 54ddfef: Initial publish of the `auth` frontend package

### Patch Changes

- Updated dependencies
  - @backstage/frontend-plugin-api@0.12.0
  - @backstage/core-components@0.18.0

## 0.1.0-next.0

### Minor Changes

- 54ddfef: Initial publish of the `auth` frontend package

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.6-next.1
