# @backstage/plugin-auth-react

## 0.1.35-next.2

### Patch Changes

- 53108fe: Prepared the published types for the React 19 type definitions. React 19 itself is not supported yet.
- Updated dependencies
  - @backstage/core-components@0.18.18-next.2
  - @backstage/frontend-plugin-api@1.2.0-next.1
  - @backstage/ui@0.20.2-next.2
  - @backstage/core-plugin-api@1.13.2-next.1
  - @backstage/plugin-app-react@0.3.2-next.1

## 0.1.35-next.1

### Patch Changes

- ef0d43e: Added `ProxiedSignInPage` and `ProxiedSignInPageProps` for apps behind an authenticating proxy. The page retrieves the existing session from the provider's `/refresh` endpoint without prompting the user to sign in again. It uses the app's loading indicator and shows a Backstage UI alert if sign-in fails. Use `authReactTranslationRef` to translate the alert title.
- a9b5fb5: Added a Backstage UI `SignInPage` for the new frontend system. Use `provider` for a single authentication provider with optional automatic sign-in or `providers` to offer a choice of providers, including guest access. Customize the built-in messages with `authReactTranslationRef`.
- Updated dependencies
  - @backstage/ui@0.20.2-next.1
  - @backstage/core-components@0.18.18-next.1
  - @backstage/frontend-plugin-api@1.1.1-next.0
  - @backstage/core-plugin-api@1.13.2-next.0
  - @backstage/plugin-app-react@0.3.2-next.0
  - @backstage/errors@1.4.2-next.0

## 0.1.35-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.18-next.0
  - @backstage/ui@0.20.2-next.0

## 0.1.34

### Patch Changes

- 54bc2c7: The retry button that `CookieAuthRefreshProvider` shows when a cookie refresh fails now uses Backstage UI. The package no longer depends on Material UI.
- Updated dependencies
  - @backstage/core-components@0.18.17
  - @backstage/ui@0.20.1
  - @backstage/errors@1.4.1
  - @backstage/core-plugin-api@1.13.1

## 0.1.34-next.1

### Patch Changes

- 54bc2c7: The retry button that `CookieAuthRefreshProvider` shows when a cookie refresh fails now uses Backstage UI. The package no longer depends on Material UI.
- Updated dependencies
  - @backstage/core-components@0.18.17-next.1
  - @backstage/ui@0.20.1-next.0
  - @backstage/core-plugin-api@1.13.1-next.0

## 0.1.34-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.17-next.0

## 0.1.33

### Patch Changes

- 4bbc7a9: Removed explicit support for React 17: the peer dependency range for `react`, `react-dom` and `@types/react` is now `^18.0.0`. React 17 is no longer tested or guaranteed to work, although it may continue to work in some cases. See the [migration guide](https://backstage.io/docs/frontend-system/architecture/migrations#157).
- Updated dependencies
  - @backstage/core-plugin-api@1.13.0
  - @backstage/core-components@0.18.16
  - @backstage/errors@1.4.0

## 0.1.33-next.1

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.4.0-next.0
  - @backstage/core-components@0.18.16-next.1
  - @backstage/core-plugin-api@1.12.12-next.2

## 0.1.33-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.12-next.0
  - @backstage/core-components@0.18.16-next.0

## 0.1.32

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.2
  - @backstage/core-components@0.18.15
  - @backstage/core-plugin-api@1.12.11

## 0.1.32-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.2-next.0
  - @backstage/core-components@0.18.15-next.0
  - @backstage/core-plugin-api@1.12.11-next.0

## 0.1.31

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.14
  - @backstage/core-plugin-api@1.12.10

## 0.1.31-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.14-next.1
  - @backstage/core-plugin-api@1.12.10-next.0

## 0.1.31-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.14-next.0

## 0.1.30

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.13
  - @backstage/core-plugin-api@1.12.9

## 0.1.30-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.9-next.0
  - @backstage/core-components@0.18.13-next.2

## 0.1.30-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.13-next.0

## 0.1.29

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.12
  - @backstage/core-plugin-api@1.12.8

## 0.1.29-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.12-next.0
  - @backstage/core-plugin-api@1.12.8-next.0

## 0.1.28

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.11
  - @backstage/core-plugin-api@1.12.7

## 0.1.28-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.11-next.1
  - @backstage/core-plugin-api@1.12.7-next.0

## 0.1.28-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.11-next.0

## 0.1.27

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.10
  - @backstage/errors@1.3.1
  - @backstage/core-plugin-api@1.12.6

## 0.1.27-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.10-next.0
  - @backstage/errors@1.3.1-next.0
  - @backstage/core-plugin-api@1.12.6-next.0

## 0.1.26

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.0
  - @backstage/core-components@0.18.9
  - @backstage/core-plugin-api@1.12.5

## 0.1.26-next.1

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.0-next.0
  - @backstage/core-components@0.18.9-next.1
  - @backstage/core-plugin-api@1.12.5-next.2

## 0.1.26-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.9-next.0
  - @backstage/core-plugin-api@1.12.5-next.0
  - @backstage/errors@1.2.7

## 0.1.25

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.4
  - @backstage/core-components@0.18.8

## 0.1.25-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.8-next.0
  - @backstage/core-plugin-api@1.12.4-next.0
  - @backstage/errors@1.2.7

## 0.1.24

### Patch Changes

- a7e0d50: Updated `react-router-dom` peer dependency to `^6.30.2` and explicitly disabled v7 future flags to suppress deprecation warnings.
- Updated dependencies
  - @backstage/core-components@0.18.7
  - @backstage/core-plugin-api@1.12.3

## 0.1.24-next.1

### Patch Changes

- a7e0d50: Prepare for React Router v7 migration by updating to v6.30.2 across all NFS packages and enabling v7 future flags. Convert routes from splat paths to parent/child structure with Outlet components.
- Updated dependencies
  - @backstage/core-components@0.18.7-next.2
  - @backstage/core-plugin-api@1.12.3-next.1

## 0.1.24-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.6-next.0
  - @backstage/core-plugin-api@1.12.2-next.0
  - @backstage/errors@1.2.7

## 0.1.23

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.5

## 0.1.23-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.5-next.0

## 0.1.22

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.4
  - @backstage/core-plugin-api@1.12.1

## 0.1.22-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.12.1-next.0
  - @backstage/core-components@0.18.4-next.0
  - @backstage/errors@1.2.7

## 0.1.21

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.3
  - @backstage/core-plugin-api@1.12.0

## 0.1.21-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.11.2-next.0
  - @backstage/core-components@0.18.3-next.0
  - @backstage/errors@1.2.7

## 0.1.20

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.2
  - @backstage/core-plugin-api@1.11.1

## 0.1.20-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.2-next.1
  - @backstage/core-plugin-api@1.11.1-next.0

## 0.1.20-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.18.2-next.0
  - @backstage/core-plugin-api@1.11.0
  - @backstage/errors@1.2.7

## 0.1.19

### Patch Changes

- 54ddfef: Updating plugin metadata
- Updated dependencies
  - @backstage/core-plugin-api@1.11.0
  - @backstage/core-components@0.18.0

## 0.1.19-next.1

### Patch Changes

- 54ddfef: Updating plugin metadata
- Updated dependencies
  - @backstage/core-components@0.17.6-next.1

## 0.1.19-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.6-next.0

## 0.1.18

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.5

## 0.1.18-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.5-next.0
  - @backstage/core-plugin-api@1.10.9
  - @backstage/errors@1.2.7

## 0.1.17

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.4
  - @backstage/core-plugin-api@1.10.9

## 0.1.17-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.4-next.1
  - @backstage/core-plugin-api@1.10.9-next.0

## 0.1.17-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.4-next.0
  - @backstage/core-plugin-api@1.10.8
  - @backstage/errors@1.2.7

## 0.1.16

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.3
  - @backstage/core-plugin-api@1.10.8
  - @backstage/errors@1.2.7

## 0.1.16-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.3-next.0
  - @backstage/core-plugin-api@1.10.7
  - @backstage/errors@1.2.7

## 0.1.15

### Patch Changes

- 72d019d: Removed various typos
- Updated dependencies
  - @backstage/core-components@0.17.2
  - @backstage/core-plugin-api@1.10.7
  - @backstage/errors@1.2.7

## 0.1.15-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.7-next.0
  - @backstage/core-components@0.17.2-next.1
  - @backstage/errors@1.2.7

## 0.1.15-next.0

### Patch Changes

- 72d019d: Removed various typos
- Updated dependencies
  - @backstage/core-components@0.17.2-next.0
  - @backstage/core-plugin-api@1.10.6
  - @backstage/errors@1.2.7

## 0.1.14

### Patch Changes

- a47fd39: Removes instances of default React imports, a necessary update for the upcoming React 19 migration.

  <https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html>

- Updated dependencies
  - @backstage/core-components@0.17.1
  - @backstage/core-plugin-api@1.10.6
  - @backstage/errors@1.2.7

## 0.1.14-next.1

### Patch Changes

- a47fd39: Removes instances of default React imports, a necessary update for the upcoming React 19 migration.

  <https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html>

- Updated dependencies
  - @backstage/core-components@0.17.1-next.1
  - @backstage/core-plugin-api@1.10.6-next.0
  - @backstage/errors@1.2.7

## 0.1.14-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.1-next.0
  - @backstage/core-plugin-api@1.10.5
  - @backstage/errors@1.2.7

## 0.1.13

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.17.0
  - @backstage/core-plugin-api@1.10.5
  - @backstage/errors@1.2.7

## 0.1.13-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.5-next.1
  - @backstage/core-plugin-api@1.10.4
  - @backstage/errors@1.2.7

## 0.1.13-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.5-next.0
  - @backstage/core-plugin-api@1.10.4
  - @backstage/errors@1.2.7

## 0.1.12

### Patch Changes

- 58ec9e7: Removed older versions of React packages as a preparatory step for upgrading to React 19. This commit does not introduce any functional changes, but removes dependencies on previous React versions, allowing for a cleaner upgrade path in subsequent commits.
- Updated dependencies
  - @backstage/core-components@0.16.4
  - @backstage/core-plugin-api@1.10.4
  - @backstage/errors@1.2.7

## 0.1.12-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.4-next.1
  - @backstage/core-plugin-api@1.10.4-next.0
  - @backstage/errors@1.2.7

## 0.1.12-next.0

### Patch Changes

- 58ec9e7: Removed older versions of React packages as a preparatory step for upgrading to React 19. This commit does not introduce any functional changes, but removes dependencies on previous React versions, allowing for a cleaner upgrade path in subsequent commits.
- Updated dependencies
  - @backstage/core-components@0.16.4-next.0
  - @backstage/core-plugin-api@1.10.4-next.0
  - @backstage/errors@1.2.7

## 0.1.11

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.3
  - @backstage/core-components@0.16.3
  - @backstage/errors@1.2.7

## 0.1.11-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-plugin-api@1.10.3-next.0
  - @backstage/core-components@0.16.3-next.0
  - @backstage/errors@1.2.7-next.0

## 0.1.10

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.2
  - @backstage/errors@1.2.6
  - @backstage/core-plugin-api@1.10.2

## 0.1.10-next.2

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.6-next.0
  - @backstage/core-components@0.16.2-next.2
  - @backstage/core-plugin-api@1.10.2-next.0

## 0.1.10-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.2-next.1
  - @backstage/core-plugin-api@1.10.1
  - @backstage/errors@1.2.5

## 0.1.10-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.2-next.0
  - @backstage/core-plugin-api@1.10.1
  - @backstage/errors@1.2.5

## 0.1.8

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.0
  - @backstage/core-plugin-api@1.10.1
  - @backstage/errors@1.2.5

## 0.1.8-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.0-next.2
  - @backstage/core-plugin-api@1.10.0
  - @backstage/errors@1.2.4

## 0.1.8-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.0-next.1
  - @backstage/core-plugin-api@1.10.0
  - @backstage/errors@1.2.4

## 0.1.8-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.16.0-next.0
  - @backstage/core-plugin-api@1.10.0
  - @backstage/errors@1.2.4

## 0.1.7

### Patch Changes

- e969dc7: Move `@types/react` to a peer dependency.
- Updated dependencies
  - @backstage/core-components@0.15.1
  - @backstage/core-plugin-api@1.10.0
  - @backstage/errors@1.2.4

## 0.1.7-next.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.15.1-next.2
  - @backstage/core-plugin-api@1.10.0-next.1
  - @backstage/errors@1.2.4

## 0.1.7-next.1

### Patch Changes

- e969dc7: Move `@types/react` to a peer dependency.
- Updated dependencies
  - @backstage/core-components@0.15.1-next.1
  - @backstage/core-plugin-api@1.10.0-next.1
  - @backstage/errors@1.2.4

## 0.1.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.15.1-next.0
  - @backstage/core-plugin-api@1.10.0-next.0
  - @backstage/errors@1.2.4

## 0.1.6

### Patch Changes

- 836127c: Updated dependency `@testing-library/react` to `^16.0.0`.
- Updated dependencies
  - @backstage/core-components@0.15.0
  - @backstage/core-plugin-api@1.9.4
  - @backstage/errors@1.2.4

## 0.1.6-next.1

### Patch Changes

- 836127c: Updated dependency `@testing-library/react` to `^16.0.0`.
- Updated dependencies
  - @backstage/core-components@0.14.11-next.1
  - @backstage/core-plugin-api@1.9.4-next.0
  - @backstage/errors@1.2.4

## 0.1.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.11-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/errors@1.2.4

## 0.1.5

### Patch Changes

- aeac3e9: feat: Hide visibility of CookieAuthRedirect
- Updated dependencies
  - @backstage/core-components@0.14.10
  - @backstage/core-plugin-api@1.9.3
  - @backstage/errors@1.2.4

## 0.1.5-next.0

### Patch Changes

- aeac3e9: feat: Hide visibility of CookieAuthRedirect
- Updated dependencies
  - @backstage/core-components@0.14.10-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/errors@1.2.4

## 0.1.4

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.9
  - @backstage/core-plugin-api@1.9.3
  - @backstage/errors@1.2.4

## 0.1.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.9-next.1

## 0.1.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.9-next.0
  - @backstage/core-plugin-api@1.9.3
  - @backstage/errors@1.2.4

## 0.1.3

### Patch Changes

- d44a20a: Added additional plugin metadata to `package.json`.
- Updated dependencies
  - @backstage/core-components@0.14.8
  - @backstage/core-plugin-api@1.9.3
  - @backstage/errors@1.2.4

## 0.1.3-next.2

### Patch Changes

- d44a20a: Added additional plugin metadata to `package.json`.
- Updated dependencies
  - @backstage/core-components@0.14.8-next.2
  - @backstage/core-plugin-api@1.9.3-next.0
  - @backstage/errors@1.2.4

## 0.1.3-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.8-next.1
  - @backstage/core-plugin-api@1.9.3-next.0
  - @backstage/errors@1.2.4

## 0.1.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.8-next.0
  - @backstage/core-plugin-api@1.9.2
  - @backstage/errors@1.2.4

## 0.1.2

### Patch Changes

- c297afd: When using `CookieAuthRefreshProvider` or `useCookieAuthRefresh`, a 404 response from the cookie endpoint will now be treated as if cookie auth is disabled and is not needed.
- Updated dependencies
  - @backstage/core-components@0.14.7

## 0.1.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.6-next.1

## 0.1.1-next.0

### Patch Changes

- c297afd: When using `CookieAuthRefreshProvider` or `useCookieAuthRefresh`, a 404 response from the cookie endpoint will now be treated as if cookie auth is disabled and is not needed.
- Updated dependencies
  - @backstage/core-components@0.14.5-next.0
  - @backstage/core-plugin-api@1.9.2
  - @backstage/errors@1.2.4

## 0.1.0

### Minor Changes

- c884b9a: **BREAKING**: Removed the path option from `CookieAuthRefreshProvider` and `useCookieAuthRefresh`.

  A new `CookieAuthRedirect` component has been added to redirect a public app bundle to the protected one when using the `app-backend` with a separate public entry point.

### Patch Changes

- abfbcfc: Updated dependency `@testing-library/react` to `^15.0.0`.
- Updated dependencies
  - @backstage/core-components@0.14.4
  - @backstage/core-plugin-api@1.9.2
  - @backstage/errors@1.2.4

## 0.1.0-next.1

### Minor Changes

- c884b9a: **BREAKING**: Removed the path option from `CookieAuthRefreshProvider` and `useCookieAuthRefresh`.

  A new `CookieAuthRedirect` component has been added to redirect a public app bundle to the protected one when using the `app-backend` with a separate public entry point.

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.4-next.0
  - @backstage/core-plugin-api@1.9.1
  - @backstage/errors@1.2.4

## 0.0.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.4-next.0
  - @backstage/core-plugin-api@1.9.1
  - @backstage/errors@1.2.4

## 0.0.3

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.3
  - @backstage/core-plugin-api@1.9.1
  - @backstage/errors@1.2.4

## 0.0.2

### Patch Changes

- Updated dependencies
  - @backstage/core-components@0.14.2
  - @backstage/core-plugin-api@1.9.1
  - @backstage/errors@1.2.4

## 0.0.1

### Patch Changes

- 62bcaf8: Create a generic React component for refreshing user cookie.
- Updated dependencies
  - @backstage/core-components@0.14.1
  - @backstage/errors@1.2.4
  - @backstage/core-plugin-api@1.9.1
