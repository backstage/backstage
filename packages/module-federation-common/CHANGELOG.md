# @backstage/module-federation-common

## 0.1.9-next.0

### Patch Changes

- Updated dependencies
  - @backstage/types@1.3.0-next.0
  - @backstage/config@1.3.13-next.0
  - @backstage/errors@1.4.2-next.0

## 0.1.8

### Patch Changes

- a7a15d5: Removed the React, React Router, Material UI and Emotion peer dependencies. The package only lists these libraries by name; the shared modules are imported and resolved from the app being built. Package managers no longer install them, or warn that they are missing, for the Backstage CLI.
- fe8fa4c: Published packages that run on Node.js now declare the Node.js versions they support in the `engines` field of their `package.json`. Package managers can use it to warn about installs on unsupported Node.js versions, or to reject them when engine checks are strict.
- Updated dependencies
  - @backstage/config@1.3.12
  - @backstage/errors@1.4.1
  - @backstage/types@1.2.3

## 0.1.8-next.0

### Patch Changes

- a7a15d5: Removed the React, React Router, Material UI and Emotion peer dependencies. The package only lists these libraries by name; the shared modules are imported and resolved from the app being built. Package managers no longer install them, or warn that they are missing, for the Backstage CLI.

## 0.1.7

### Patch Changes

- 4bbc7a9: Removed explicit support for React 17: the peer dependency range for `react`, `react-dom` and `@types/react` is now `^18.0.0`. React 17 is no longer tested or guaranteed to work, although it may continue to work in some cases. See the [migration guide](https://backstage.io/docs/frontend-system/architecture/migrations#157).
- ed8f1ef: Updated dependency `@module-federation/sdk` to `~2.9.0`.
  Updated dependency `@module-federation/enhanced` to `~2.9.0`.
  Updated dependency `@module-federation/runtime` to `~2.9.0`.
  Updated dependency `@module-federation/runtime-core` to `~2.9.0`.
- Updated dependencies
  - @backstage/errors@1.4.0
  - @backstage/config@1.3.11

## 0.1.7-next.0

### Patch Changes

- ed8f1ef: Updated dependency `@module-federation/sdk` to `~2.9.0`.
  Updated dependency `@module-federation/enhanced` to `~2.9.0`.
  Updated dependency `@module-federation/runtime` to `~2.9.0`.
  Updated dependency `@module-federation/runtime-core` to `~2.9.0`.
- Updated dependencies
  - @backstage/errors@1.4.0-next.0
  - @backstage/config@1.3.11-next.0

## 0.1.6

### Patch Changes

- Updated dependencies
  - @backstage/config@1.3.10
  - @backstage/errors@1.3.2

## 0.1.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config@1.3.10-next.0
  - @backstage/errors@1.3.2-next.0

## 0.1.5

### Patch Changes

- 064c2de: Updated the Module Federation dependencies to versions that avoid known security vulnerabilities.
- Updated dependencies
  - @backstage/config@1.3.9

## 0.1.5-next.0

### Patch Changes

- 064c2de: Updated the Module Federation dependencies to versions that avoid known security vulnerabilities.
- Updated dependencies
  - @backstage/config@1.3.9-next.0

## 0.1.4

### Patch Changes

- 41070b8: Upgraded `@module-federation/enhanced`, `@module-federation/runtime`, and `@module-federation/sdk` from `^0.21.6` to `^2.3.3` to address known vulnerabilities.
- Updated dependencies
  - @backstage/errors@1.3.1
  - @backstage/config@1.3.8

## 0.1.4-next.0

### Patch Changes

- 41070b8: Upgraded `@module-federation/enhanced`, `@module-federation/runtime`, and `@module-federation/sdk` from `^0.21.6` to `^2.3.3` to address known vulnerabilities.
- Updated dependencies
  - @backstage/errors@1.3.1-next.0
  - @backstage/config@1.3.8-next.0
  - @backstage/types@1.2.2

## 0.1.3

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.0
  - @backstage/config@1.3.7

## 0.1.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.0-next.0
  - @backstage/config@1.3.7-next.0

## 0.1.2

### Patch Changes

- 0cb5646: Fixed the `@mui/material/styles` shared dependency key by removing a trailing slash that caused module resolution failures with MUI package exports.

## 0.1.2-next.0

### Patch Changes

- 0cb5646: Fixed the `@mui/material/styles` shared dependency key by removing a trailing slash that caused module resolution failures with MUI package exports.
- Updated dependencies
  - @backstage/config@1.3.6
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.2

## 0.1.0

### Minor Changes

- ce12dec: Added new `@backstage/module-federation-common` package that provides shared types, default configurations, and runtime utilities for module federation. It includes `loadModuleFederationHostShared` for loading shared dependencies in parallel at runtime, `defaultHostSharedDependencies` and `defaultRemoteSharedDependencies` for consistent dependency configuration, and types such as `HostSharedDependencies`, `RemoteSharedDependencies`, and `RuntimeSharedDependenciesGlobal`.
