# @backstage/backend-dynamic-feature-service

## 0.9.1-next.2

### Patch Changes

- 6dc541f: The configuration schemas of the packages in your project are now read from the directories of the packages. Secrets that those packages declare are therefore also redacted from the logs when the packages can't be resolved by name, for example with pnpm and `hoist: false`.
- bff1c7a: The app package that the app backend serves, and that the frontend config schemas of dynamic plugins are read from, is now also found when the package manager doesn't hoist it, or installs dependencies outside of the project, as with the global virtual store of pnpm. An app package that was found before is found the same way.
- Updated dependencies
  - @backstage/plugin-app-node@0.1.53-next.1
  - @backstage/plugin-catalog-backend@4.1.1-next.2
  - @backstage/backend-defaults@0.20.1-next.2
  - @backstage/plugin-events-backend@0.6.10-next.2
  - @backstage/config-loader@1.11.7-next.2

## 0.9.1-next.1

### Patch Changes

- db7306f: Dynamic backend plugins now also resolve the modules they share with the host backend from the hidden `node_modules/.pnpm/node_modules` directory of pnpm, after the other places. Under the global virtual store of pnpm, a backend started with plain `node` could not load dynamic plugins that use packages the backend only depends on indirectly, such as `@backstage/backend-plugin-api`.
- Updated dependencies
  - @backstage/plugin-catalog-backend@4.1.1-next.1
  - @backstage/plugin-events-backend@0.6.10-next.1
  - @backstage/plugin-permission-node@0.11.8-next.1
  - @backstage/backend-defaults@0.20.1-next.1
  - @backstage/types@1.3.0-next.0
  - @backstage/backend-plugin-api@1.13.0-next.1
  - @backstage/plugin-auth-node@0.8.1-next.1
  - @backstage/plugin-scaffolder-node@3.0.0-next.1
  - @backstage/config@1.3.13-next.0
  - @backstage/config-loader@1.11.7-next.1
  - @backstage/errors@1.4.2-next.0
  - @backstage/plugin-events-node@0.5.2-next.1
  - @backstage/plugin-permission-common@0.9.15-next.0
  - @backstage/plugin-search-common@1.2.29-next.0
  - @backstage/plugin-search-backend-node@1.4.12-next.1
  - @backstage/backend-openapi-utils@0.8.1-next.1
  - @backstage/cli-common@0.4.1-next.1

## 0.9.1-next.0

### Patch Changes

- 10ba906: The dynamic plugins root directory is now resolved from the root of the Backstage installation, while modules shared with the backend are still resolved from the root of the workspace. The two differ in a pnpm workspace with the Backstage installation in a subdirectory. In a Yarn workspace both are the same directory, so nothing changes.
- ef099c5: This package no longer depends on `@backstage/cli-node`, so that the libraries that the CLI uses to read pnpm lockfiles stay out of backend installs. The `BackstagePackageJson`, `PackageRole`, and `PackagePlatform` types that the API of this package refers to are now exported from it.
- Updated dependencies
  - @backstage/plugin-catalog-backend@4.1.1-next.0
  - @backstage/cli-common@0.4.1-next.0
  - @backstage/config-loader@1.11.7-next.0
  - @backstage/plugin-events-node@0.5.2-next.0
  - @backstage/backend-plugin-api@1.13.0-next.0
  - @backstage/backend-defaults@0.20.1-next.0
  - @backstage/plugin-app-node@0.1.53-next.0
  - @backstage/backend-openapi-utils@0.8.1-next.0
  - @backstage/plugin-auth-node@0.8.1-next.0
  - @backstage/plugin-events-backend@0.6.10-next.0
  - @backstage/plugin-permission-node@0.11.8-next.0
  - @backstage/plugin-scaffolder-node@3.0.0-next.0
  - @backstage/plugin-search-backend-node@1.4.12-next.0

## 0.9.0

### Minor Changes

- f2ceaeb: Dynamic plugin logging now uses the default backend logger without a direct Winston dependency. Custom Winston 3 formats and transports remain supported. The dynamic-plugin logger's default production JSON output now includes timestamps, matching the regular backend logger, which already included them. Development logs already included timestamps.

  **BREAKING**: Printf-style interpolation using the logger's second argument is no longer supported, including when a custom `format.splat()` is supplied. Interpolate values into the message before logging, and pass structured metadata separately.

  **BREAKING**: The `handleExceptions` and `handleRejections` flags on custom Winston transports no longer install process handlers. Backstage still logs these errors through its root logger. Attach transports there to receive those logs; configure any separate crash reporting, flushing, and process exit behavior explicitly.

### Patch Changes

- fe8fa4c: Published packages that run on Node.js now declare the Node.js versions they support in the `engines` field of their `package.json`. Package managers can use it to warn about installs on unsupported Node.js versions, or to reject them when engine checks are strict.
- c9dc2f4: Stopping the dynamic plugin scanner's change tracking now waits for its file watcher to close, and cancels a pending notification of root directory changes, so that subscribers are no longer called after tracking has stopped.
- 3dd223d: Removed unused runtime dependencies.
- Updated dependencies
  - @backstage/plugin-catalog-backend@4.1.0
  - @backstage/backend-defaults@0.20.0
  - @backstage/backend-plugin-api@1.12.1
  - @backstage/cli-common@0.4.0
  - @backstage/cli-node@0.4.0
  - @backstage/plugin-scaffolder-node@2.0.0
  - @backstage/plugin-events-node@0.5.1
  - @backstage/plugin-search-backend-node@1.4.11
  - @backstage/backend-openapi-utils@0.8.0
  - @backstage/config-loader@1.11.6
  - @backstage/config@1.3.12
  - @backstage/errors@1.4.1
  - @backstage/types@1.2.3
  - @backstage/plugin-app-node@0.1.52
  - @backstage/plugin-auth-node@0.8.0
  - @backstage/plugin-events-backend@0.6.9
  - @backstage/plugin-permission-common@0.9.14
  - @backstage/plugin-permission-node@0.11.7
  - @backstage/plugin-search-common@1.2.28

## 0.9.0-next.2

### Patch Changes

- c9dc2f4: Stopping the dynamic plugin scanner's change tracking now waits for its file watcher to close, and cancels a pending notification of root directory changes, so that subscribers are no longer called after tracking has stopped.
- Updated dependencies
  - @backstage/backend-defaults@0.20.0-next.2
  - @backstage/plugin-catalog-backend@4.0.7-next.2
  - @backstage/cli-node@0.4.0-next.1
  - @backstage/plugin-scaffolder-node@2.0.0-next.2
  - @backstage/backend-openapi-utils@0.7.5-next.1
  - @backstage/plugin-auth-node@0.8.0-next.1
  - @backstage/backend-plugin-api@1.12.1-next.2

## 0.9.0-next.1

### Minor Changes

- f2ceaeb: Dynamic plugin logging now uses the default backend logger without a direct Winston dependency. Custom Winston 3 formats and transports remain supported. The dynamic-plugin logger's default production JSON output now includes timestamps, matching the regular backend logger, which already included them. Development logs already included timestamps.

  **BREAKING**: Printf-style interpolation using the logger's second argument is no longer supported, including when a custom `format.splat()` is supplied. Interpolate values into the message before logging, and pass structured metadata separately.

  **BREAKING**: The `handleExceptions` and `handleRejections` flags on custom Winston transports no longer install process handlers. Backstage still logs these errors through its root logger. Attach transports there to receive those logs; configure any separate crash reporting, flushing, and process exit behavior explicitly.

### Patch Changes

- Updated dependencies
  - @backstage/backend-defaults@0.20.0-next.1
  - @backstage/plugin-catalog-backend@4.0.7-next.1
  - @backstage/plugin-scaffolder-node@1.0.2-next.1
  - @backstage/backend-plugin-api@1.12.1-next.1

## 0.8.10-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.7-next.0
  - @backstage/backend-defaults@0.19.1-next.0
  - @backstage/plugin-events-backend@0.6.9-next.0
  - @backstage/backend-openapi-utils@0.7.5-next.0
  - @backstage/backend-plugin-api@1.12.1-next.0
  - @backstage/plugin-app-node@0.1.52-next.0
  - @backstage/plugin-auth-node@0.7.9-next.0
  - @backstage/plugin-catalog-backend@4.0.6-next.0
  - @backstage/plugin-events-node@0.5.1-next.0
  - @backstage/plugin-permission-node@0.11.7-next.0
  - @backstage/plugin-scaffolder-node@1.0.1-next.0
  - @backstage/plugin-search-backend-node@1.4.11-next.0

## 0.8.9

### Patch Changes

- ed8f1ef: Updated dependency `@module-federation/sdk` to `~2.9.0`.
  Updated dependency `@module-federation/enhanced` to `~2.9.0`.
  Updated dependency `@module-federation/runtime` to `~2.9.0`.
  Updated dependency `@module-federation/runtime-core` to `~2.9.0`.
- c999b77: Dynamic backend plugins can now require the packages they share with the backend when those packages are not in the root `node_modules`, as with the pnpm `isolated` node linker. They are found through the backend package and through this package. With the default pnpm hoisting, this includes the packages that pnpm hoists into `node_modules/.pnpm/node_modules`. With `hoist: false`, only the direct dependencies of the backend package and of this package are found. Everything that was searched before is still searched first, so a module that was found before is found in the same place. The exception is plugins inside the Backstage root on Windows, which did not search the root `node_modules` before, other than through `NODE_PATH`. It is now searched in the same order as on other platforms.
- Updated dependencies
  - @backstage/backend-defaults@0.19.0
  - @backstage/plugin-catalog-backend@4.0.3
  - @backstage/cli-node@0.3.6
  - @backstage/backend-plugin-api@1.12.0
  - @backstage/errors@1.4.0
  - @backstage/plugin-events-backend@0.6.8
  - @backstage/backend-openapi-utils@0.7.4
  - @backstage/plugin-events-node@0.5.0
  - @backstage/plugin-auth-node@0.7.8
  - @backstage/cli-common@0.3.3
  - @backstage/config@1.3.11
  - @backstage/config-loader@1.11.5
  - @backstage/plugin-app-node@0.1.51
  - @backstage/plugin-permission-common@0.9.13
  - @backstage/plugin-permission-node@0.11.6
  - @backstage/plugin-scaffolder-node@1.0.0
  - @backstage/plugin-search-backend-node@1.4.10
  - @backstage/plugin-search-common@1.2.27

## 0.8.9-next.2

### Patch Changes

- ed8f1ef: Updated dependency `@module-federation/sdk` to `~2.9.0`.
  Updated dependency `@module-federation/enhanced` to `~2.9.0`.
  Updated dependency `@module-federation/runtime` to `~2.9.0`.
  Updated dependency `@module-federation/runtime-core` to `~2.9.0`.
- Updated dependencies
  - @backstage/backend-defaults@0.19.0-next.2
  - @backstage/plugin-catalog-backend@4.0.3-next.2
  - @backstage/cli-node@0.3.6-next.2
  - @backstage/backend-plugin-api@1.12.0-next.1
  - @backstage/errors@1.4.0-next.0
  - @backstage/backend-openapi-utils@0.7.4-next.1
  - @backstage/plugin-auth-node@0.7.8-next.2
  - @backstage/plugin-events-backend@0.6.8-next.2
  - @backstage/plugin-permission-node@0.11.6-next.1
  - @backstage/plugin-search-backend-node@1.4.10-next.1
  - @backstage/plugin-app-node@0.1.51-next.1
  - @backstage/plugin-events-node@0.5.0-next.2
  - @backstage/plugin-scaffolder-node@1.0.0-next.2
  - @backstage/cli-common@0.3.3-next.0
  - @backstage/config@1.3.11-next.0
  - @backstage/config-loader@1.11.5-next.0
  - @backstage/plugin-permission-common@0.9.13-next.0
  - @backstage/plugin-search-common@1.2.27-next.0

## 0.8.9-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-defaults@0.18.2-next.1
  - @backstage/plugin-catalog-backend@4.0.3-next.1
  - @backstage/cli-node@0.3.6-next.1
  - @backstage/plugin-events-backend@0.6.8-next.1
  - @backstage/plugin-events-node@0.5.0-next.1
  - @backstage/plugin-auth-node@0.7.8-next.1
  - @backstage/plugin-scaffolder-node@0.13.9-next.1

## 0.8.9-next.0

### Patch Changes

- c999b77: Dynamic backend plugins can now require the packages they share with the backend when those packages are not in the root `node_modules`, as with the pnpm `isolated` node linker. They are found through the backend package and through this package. With the default pnpm hoisting, this includes the packages that pnpm hoists into `node_modules/.pnpm/node_modules`. With `hoist: false`, only the direct dependencies of the backend package and of this package are found. Everything that was searched before is still searched first, so a module that was found before is found in the same place. The exception is plugins inside the Backstage root on Windows, which did not search the root `node_modules` before, other than through `NODE_PATH`. It is now searched in the same order as on other platforms.
- Updated dependencies
  - @backstage/backend-defaults@0.18.2-next.0
  - @backstage/plugin-catalog-backend@4.0.3-next.0
  - @backstage/cli-node@0.3.6-next.0
  - @backstage/plugin-events-backend@0.6.8-next.0
  - @backstage/plugin-auth-node@0.7.8-next.0
  - @backstage/plugin-permission-node@0.11.6-next.0
  - @backstage/plugin-search-backend-node@1.4.10-next.0
  - @backstage/backend-plugin-api@1.11.1-next.0
  - @backstage/plugin-events-node@0.4.28-next.0
  - @backstage/plugin-scaffolder-node@0.13.9-next.0
  - @backstage/backend-openapi-utils@0.7.4-next.0
  - @backstage/plugin-app-node@0.1.51-next.0

## 0.8.8

### Patch Changes

- 786a8ea: Corrected the `schemaLocator` documentation to identify `dist/.config-schema.json` as the default dynamic-plugin config-schema path.
- b9c9dd2: Internal refactor of dynamic backend plugin alpha-to-main entrypoint loading. No intended behavior change.
- Updated dependencies
  - @backstage/cli-node@0.3.5
  - @backstage/plugin-catalog-backend@4.0.1
  - @backstage/backend-plugin-api@1.11.0
  - @backstage/backend-defaults@0.18.1
  - @backstage/config-loader@1.11.4
  - @backstage/config@1.3.10
  - @backstage/errors@1.3.2
  - @backstage/plugin-auth-node@0.7.7
  - @backstage/backend-openapi-utils@0.7.3
  - @backstage/plugin-events-backend@0.6.7
  - @backstage/cli-common@0.3.2
  - @backstage/plugin-app-node@0.1.50
  - @backstage/plugin-events-node@0.4.27
  - @backstage/plugin-permission-common@0.9.12
  - @backstage/plugin-permission-node@0.11.5
  - @backstage/plugin-scaffolder-node@0.13.8
  - @backstage/plugin-search-backend-node@1.4.9
  - @backstage/plugin-search-common@1.2.26

## 0.8.8-next.1

### Patch Changes

- 786a8ea: Corrected the `schemaLocator` documentation to identify `dist/.config-schema.json` as the default dynamic-plugin config-schema path.
- b9c9dd2: Internal refactor of dynamic backend plugin alpha-to-main entrypoint loading. No intended behavior change.
- Updated dependencies
  - @backstage/backend-plugin-api@1.11.0-next.1
  - @backstage/backend-defaults@0.18.1-next.1
  - @backstage/backend-openapi-utils@0.7.3-next.1
  - @backstage/plugin-app-node@0.1.50-next.1
  - @backstage/plugin-auth-node@0.7.7-next.1
  - @backstage/plugin-catalog-backend@4.0.1-next.1
  - @backstage/plugin-events-backend@0.6.7-next.1
  - @backstage/plugin-events-node@0.4.27-next.1
  - @backstage/plugin-permission-node@0.11.5-next.1
  - @backstage/plugin-scaffolder-node@0.13.8-next.1
  - @backstage/plugin-search-backend-node@1.4.9-next.1

## 0.8.8-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.5-next.0
  - @backstage/plugin-catalog-backend@4.0.1-next.0
  - @backstage/config@1.3.10-next.0
  - @backstage/errors@1.3.2-next.0
  - @backstage/backend-defaults@0.18.1-next.0
  - @backstage/plugin-scaffolder-node@0.13.8-next.0
  - @backstage/backend-plugin-api@1.10.2-next.0
  - @backstage/config-loader@1.11.4-next.0
  - @backstage/plugin-auth-node@0.7.7-next.0
  - @backstage/plugin-events-backend@0.6.7-next.0
  - @backstage/plugin-permission-common@0.9.12-next.0
  - @backstage/plugin-permission-node@0.11.5-next.0
  - @backstage/plugin-search-backend-node@1.4.9-next.0
  - @backstage/backend-openapi-utils@0.7.3-next.0
  - @backstage/cli-common@0.3.2-next.0
  - @backstage/plugin-events-node@0.4.27-next.0
  - @backstage/plugin-app-node@0.1.50-next.0
  - @backstage/plugin-search-common@1.2.26-next.0

## 0.8.7

### Patch Changes

- 064c2de: Updated the Module Federation dependencies to versions that avoid known security vulnerabilities.
- Updated dependencies
  - @backstage/backend-defaults@0.18.0
  - @backstage/backend-openapi-utils@0.7.2
  - @backstage/cli-common@0.3.1
  - @backstage/plugin-catalog-backend@4.0.0
  - @backstage/plugin-search-backend-node@1.4.8
  - @backstage/plugin-auth-node@0.7.6
  - @backstage/config@1.3.9
  - @backstage/plugin-scaffolder-node@0.13.7
  - @backstage/plugin-events-backend@0.6.6
  - @backstage/plugin-permission-node@0.11.4
  - @backstage/backend-plugin-api@1.10.1
  - @backstage/config-loader@1.11.3
  - @backstage/plugin-app-node@0.1.49
  - @backstage/plugin-events-node@0.4.26
  - @backstage/plugin-permission-common@0.9.11
  - @backstage/plugin-search-common@1.2.25

## 0.8.7-next.2

### Patch Changes

- 064c2de: Updated the Module Federation dependencies to versions that avoid known security vulnerabilities.
- Updated dependencies
  - @backstage/plugin-catalog-backend@4.0.0-next.1
  - @backstage/config@1.3.9-next.0
  - @backstage/plugin-scaffolder-node@0.13.7-next.2
  - @backstage/backend-defaults@0.17.9-next.1
  - @backstage/backend-plugin-api@1.10.1-next.1
  - @backstage/config-loader@1.11.3-next.0
  - @backstage/plugin-auth-node@0.7.5-next.1
  - @backstage/plugin-events-backend@0.6.6-next.1
  - @backstage/plugin-permission-common@0.9.11-next.0
  - @backstage/plugin-permission-node@0.11.4-next.1
  - @backstage/plugin-search-backend-node@1.4.8-next.1
  - @backstage/plugin-app-node@0.1.49-next.1
  - @backstage/plugin-search-common@1.2.25-next.0

## 0.8.7-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-defaults@0.17.9-next.0
  - @backstage/backend-openapi-utils@0.7.2-next.0
  - @backstage/plugin-catalog-backend@3.9.2-next.0
  - @backstage/plugin-auth-node@0.7.5-next.0
  - @backstage/plugin-events-backend@0.6.6-next.0
  - @backstage/plugin-permission-node@0.11.4-next.0
  - @backstage/plugin-search-backend-node@1.4.8-next.0
  - @backstage/plugin-scaffolder-node@0.13.7-next.1
  - @backstage/backend-plugin-api@1.10.1-next.0
  - @backstage/plugin-events-node@0.4.26-next.0
  - @backstage/plugin-app-node@0.1.49-next.0

## 0.8.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-scaffolder-node@0.13.7-next.0

## 0.8.6

### Patch Changes

- bb98419: TypeScript configuration schema warnings discovered while setting up secret redaction are now reported through the Backstage logger.
- Updated dependencies
  - @backstage/backend-defaults@0.17.7
  - @backstage/plugin-catalog-backend@3.9.0
  - @backstage/config-loader@1.11.2
  - @backstage/plugin-scaffolder-node@0.13.6
  - @backstage/backend-plugin-api@1.10.0
  - @backstage/plugin-auth-node@0.7.4
  - @backstage/plugin-permission-common@0.9.10
  - @backstage/plugin-permission-node@0.11.3
  - @backstage/plugin-events-backend@0.6.5
  - @backstage/backend-openapi-utils@0.7.1
  - @backstage/plugin-app-node@0.1.48
  - @backstage/plugin-events-node@0.4.25
  - @backstage/plugin-search-backend-node@1.4.7

## 0.8.6-next.1

### Patch Changes

- bb98419: TypeScript configuration schema warnings discovered while setting up secret redaction are now reported through the Backstage logger.
- Updated dependencies
  - @backstage/backend-defaults@0.17.7-next.2
  - @backstage/plugin-catalog-backend@3.9.0-next.2
  - @backstage/config-loader@1.11.2-next.0
  - @backstage/plugin-scaffolder-node@0.13.6-next.2
  - @backstage/backend-plugin-api@1.10.0-next.1
  - @backstage/plugin-app-node@0.1.48-next.1

## 0.8.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-defaults@0.17.6-next.0
  - @backstage/plugin-auth-node@0.7.4-next.0
  - @backstage/backend-plugin-api@1.10.0-next.0
  - @backstage/plugin-catalog-backend@3.8.2-next.0
  - @backstage/plugin-events-backend@0.6.5-next.0
  - @backstage/plugin-permission-node@0.11.3-next.0
  - @backstage/plugin-search-backend-node@1.4.7-next.0
  - @backstage/backend-openapi-utils@0.7.1-next.0
  - @backstage/plugin-app-node@0.1.48-next.0
  - @backstage/plugin-events-node@0.4.25-next.0
  - @backstage/plugin-scaffolder-node@0.13.6-next.0

## 0.8.4

### Patch Changes

- Updated dependencies
  - @backstage/backend-defaults@0.17.5
  - @backstage/config-loader@1.11.0
  - @backstage/backend-openapi-utils@0.7.0
  - @backstage/cli-common@0.3.0
  - @backstage/plugin-catalog-backend@3.8.1
  - @backstage/plugin-auth-node@0.7.3
  - @backstage/backend-plugin-api@1.9.3
  - @backstage/cli-node@0.3.4
  - @backstage/plugin-app-node@0.1.47
  - @backstage/plugin-events-backend@0.6.4
  - @backstage/plugin-events-node@0.4.24
  - @backstage/plugin-permission-node@0.11.2
  - @backstage/plugin-scaffolder-node@0.13.5
  - @backstage/plugin-search-backend-node@1.4.6

## 0.8.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-openapi-utils@0.7.0-next.1
  - @backstage/cli-common@0.3.0-next.0
  - @backstage/backend-defaults@0.17.5-next.2
  - @backstage/plugin-catalog-backend@3.8.1-next.1
  - @backstage/plugin-events-backend@0.6.4-next.1
  - @backstage/backend-plugin-api@1.9.3-next.1
  - @backstage/cli-node@0.3.4-next.0
  - @backstage/config-loader@1.11.0-next.2

## 0.8.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-defaults@0.17.4-next.0
  - @backstage/config-loader@1.11.0-next.0
  - @backstage/plugin-catalog-backend@3.8.1-next.0
  - @backstage/plugin-auth-node@0.7.3-next.0
  - @backstage/plugin-events-backend@0.6.4-next.0
  - @backstage/plugin-permission-node@0.11.2-next.0
  - @backstage/plugin-search-backend-node@1.4.6-next.0
  - @backstage/backend-plugin-api@1.9.3-next.0
  - @backstage/plugin-events-node@0.4.24-next.0
  - @backstage/plugin-scaffolder-node@0.13.5-next.0
  - @backstage/plugin-app-node@0.1.47-next.0
  - @backstage/backend-openapi-utils@0.6.11-next.0

## 0.8.3

### Patch Changes

- 7005478: Fixed dynamic backend plugin loading to fall back to the main package export when an alpha `package.json` is present but does not provide a plugin entrypoint. Previously, plugins whose alpha export only exposed supplementary APIs (such as permissions) could fail to load even though the main export was valid. The loader now tries the alpha entry first and uses the main export when the alpha module does not export a `BackendFeature`, `BackendFeatureFactory`, or `dynamicPluginInstaller`.
- Updated dependencies
  - @backstage/plugin-scaffolder-node@0.13.4
  - @backstage/plugin-catalog-backend@3.8.0
  - @backstage/cli-node@0.3.3
  - @backstage/backend-defaults@0.17.3
  - @backstage/plugin-events-backend@0.6.3
  - @backstage/backend-plugin-api@1.9.2
  - @backstage/config-loader@1.10.12
  - @backstage/backend-openapi-utils@0.6.10
  - @backstage/plugin-app-node@0.1.46
  - @backstage/plugin-auth-node@0.7.2
  - @backstage/plugin-events-node@0.4.23
  - @backstage/plugin-permission-node@0.11.1
  - @backstage/plugin-search-backend-node@1.4.5

## 0.8.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-backend@3.8.0-next.0
  - @backstage/backend-defaults@0.17.2-next.0
  - @backstage/plugin-auth-node@0.7.2-next.0
  - @backstage/plugin-scaffolder-node@0.13.4-next.0
  - @backstage/plugin-events-backend@0.6.3-next.0
  - @backstage/plugin-permission-node@0.11.1-next.0
  - @backstage/plugin-search-backend-node@1.4.5-next.0
  - @backstage/backend-plugin-api@1.9.2-next.0
  - @backstage/plugin-events-node@0.4.23-next.0
  - @backstage/backend-openapi-utils@0.6.10-next.0
  - @backstage/plugin-app-node@0.1.46-next.0

## 0.8.2

### Patch Changes

- 41070b8: Upgraded `@module-federation/enhanced`, `@module-federation/runtime`, and `@module-federation/sdk` from `^0.21.6` to `^2.3.3` to address known vulnerabilities.
- Updated dependencies
  - @backstage/errors@1.3.1
  - @backstage/backend-plugin-api@1.9.1
  - @backstage/backend-defaults@0.17.1
  - @backstage/plugin-catalog-backend@3.7.0
  - @backstage/cli-node@0.3.2
  - @backstage/plugin-scaffolder-node@0.13.3
  - @backstage/plugin-permission-node@0.11.0
  - @backstage/plugin-auth-node@0.7.1
  - @backstage/plugin-permission-common@0.9.9
  - @backstage/plugin-search-backend-node@1.4.4
  - @backstage/backend-openapi-utils@0.6.9
  - @backstage/cli-common@0.2.2
  - @backstage/config@1.3.8
  - @backstage/config-loader@1.10.11
  - @backstage/plugin-app-node@0.1.45
  - @backstage/plugin-events-backend@0.6.2
  - @backstage/plugin-events-node@0.4.22
  - @backstage/plugin-search-common@1.2.24

## 0.8.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.9.1-next.1
  - @backstage/backend-defaults@0.17.1-next.2
  - @backstage/plugin-catalog-backend@3.7.0-next.2
  - @backstage/plugin-scaffolder-node@0.13.3-next.2

## 0.8.2-next.0

### Patch Changes

- 41070b8: Upgraded `@module-federation/enhanced`, `@module-federation/runtime`, and `@module-federation/sdk` from `^0.21.6` to `^2.3.3` to address known vulnerabilities.
- Updated dependencies
  - @backstage/errors@1.3.1-next.0
  - @backstage/backend-defaults@0.17.1-next.0
  - @backstage/plugin-catalog-backend@3.6.1-next.0
  - @backstage/plugin-auth-node@0.7.1-next.0
  - @backstage/backend-openapi-utils@0.6.9-next.0
  - @backstage/backend-plugin-api@1.9.1-next.0
  - @backstage/cli-common@0.2.2-next.0
  - @backstage/cli-node@0.3.2-next.0
  - @backstage/config@1.3.8-next.0
  - @backstage/config-loader@1.10.11-next.0
  - @backstage/plugin-events-backend@0.6.2-next.0
  - @backstage/plugin-events-node@0.4.22-next.0
  - @backstage/plugin-permission-common@0.9.9-next.0
  - @backstage/plugin-permission-node@0.10.13-next.0
  - @backstage/plugin-scaffolder-node@0.13.3-next.0
  - @backstage/plugin-search-backend-node@1.4.4-next.0
  - @backstage/types@1.2.2
  - @backstage/plugin-app-node@0.1.45-next.0
  - @backstage/plugin-search-common@1.2.24-next.0

## 0.8.1

### Patch Changes

- 79453c0: Updated dependency `wait-for-expect` to `^4.0.0`.
- Updated dependencies
  - @backstage/backend-plugin-api@1.9.0
  - @backstage/backend-defaults@0.17.0
  - @backstage/errors@1.3.0
  - @backstage/plugin-auth-node@0.7.0
  - @backstage/plugin-catalog-backend@3.6.0
  - @backstage/cli-common@0.2.1
  - @backstage/cli-node@0.3.1
  - @backstage/config-loader@1.10.10
  - @backstage/plugin-search-backend-node@1.4.3
  - @backstage/plugin-scaffolder-node@0.13.2
  - @backstage/backend-openapi-utils@0.6.8
  - @backstage/plugin-events-backend@0.6.1
  - @backstage/plugin-permission-node@0.10.12
  - @backstage/config@1.3.7
  - @backstage/plugin-app-node@0.1.44
  - @backstage/plugin-events-node@0.4.21
  - @backstage/plugin-permission-common@0.9.8
  - @backstage/plugin-search-common@1.2.23

## 0.8.1-next.2

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.0-next.0
  - @backstage/plugin-auth-node@0.7.0-next.2
  - @backstage/plugin-catalog-backend@3.6.0-next.2
  - @backstage/backend-defaults@0.16.1-next.2
  - @backstage/cli-common@0.2.1-next.1
  - @backstage/cli-node@0.3.1-next.1
  - @backstage/config-loader@1.10.10-next.1
  - @backstage/plugin-search-backend-node@1.4.3-next.2
  - @backstage/plugin-scaffolder-node@0.13.2-next.2
  - @backstage/backend-openapi-utils@0.6.8-next.2
  - @backstage/backend-plugin-api@1.9.0-next.2
  - @backstage/config@1.3.7-next.0
  - @backstage/plugin-events-backend@0.6.1-next.2
  - @backstage/plugin-events-node@0.4.21-next.2
  - @backstage/plugin-permission-common@0.9.8-next.0
  - @backstage/plugin-permission-node@0.10.12-next.2
  - @backstage/plugin-search-common@1.2.23-next.0

## 0.8.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.9.0-next.1
  - @backstage/backend-defaults@0.16.1-next.1
  - @backstage/plugin-catalog-backend@3.5.1-next.1
  - @backstage/plugin-auth-node@0.7.0-next.1
  - @backstage/backend-openapi-utils@0.6.8-next.1
  - @backstage/plugin-app-node@0.1.44-next.1
  - @backstage/plugin-events-backend@0.6.1-next.1
  - @backstage/plugin-events-node@0.4.21-next.1
  - @backstage/plugin-permission-node@0.10.12-next.1
  - @backstage/plugin-scaffolder-node@0.13.1-next.1
  - @backstage/plugin-search-backend-node@1.4.3-next.1

## 0.8.1-next.0

### Patch Changes

- 79453c0: Updated dependency `wait-for-expect` to `^4.0.0`.
- Updated dependencies
  - @backstage/cli-common@0.2.1-next.0
  - @backstage/plugin-catalog-backend@3.5.1-next.0
  - @backstage/backend-defaults@0.16.1-next.0
  - @backstage/backend-plugin-api@1.8.1-next.0
  - @backstage/cli-node@0.3.1-next.0
  - @backstage/config-loader@1.10.10-next.0
  - @backstage/plugin-auth-node@0.6.15-next.0
  - @backstage/plugin-events-backend@0.6.1-next.0
  - @backstage/plugin-permission-node@0.10.12-next.0
  - @backstage/plugin-search-backend-node@1.4.3-next.0
  - @backstage/backend-openapi-utils@0.6.8-next.0
  - @backstage/plugin-app-node@0.1.44-next.0
  - @backstage/plugin-events-node@0.4.21-next.0
  - @backstage/plugin-scaffolder-node@0.13.1-next.0
  - @backstage/config@1.3.6
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.2
  - @backstage/plugin-permission-common@0.9.7
  - @backstage/plugin-search-common@1.2.22

## 0.8.0

### Minor Changes

- 0fbcf23: Migrated OpenAPI schemas to 3.1.

### Patch Changes

- 4074a22: Fixed `resolvePackagePath` resolution for bundled dynamic plugins. When a plugin bundles its own copy of `@backstage/backend-plugin-api` inside `node_modules`, the `CommonJSModuleLoader` fallback now correctly resolves the plugin's `package.json` by name. Previously the fallback only applied when the resolution originated from the host application; it now also applies when originating from a bundled dependency, which is the case for plugins produced by the `backstage-cli package bundle` command.
- 70fc178: Migrated from deprecated `findPaths` to `targetPaths` and `findOwnPaths` from `@backstage/cli-common`.
- Updated dependencies
  - @backstage/backend-plugin-api@1.8.0
  - @backstage/backend-defaults@0.16.0
  - @backstage/cli-node@0.3.0
  - @backstage/plugin-catalog-backend@3.5.0
  - @backstage/cli-common@0.2.0
  - @backstage/plugin-scaffolder-node@0.13.0
  - @backstage/plugin-events-backend@0.6.0
  - @backstage/config-loader@1.10.9
  - @backstage/plugin-permission-common@0.9.7
  - @backstage/plugin-permission-node@0.10.11
  - @backstage/plugin-auth-node@0.6.14
  - @backstage/backend-openapi-utils@0.6.7
  - @backstage/plugin-app-node@0.1.43
  - @backstage/plugin-events-node@0.4.20
  - @backstage/plugin-search-backend-node@1.4.2

## 0.8.0-next.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.8.0-next.1
  - @backstage/backend-defaults@0.16.0-next.2
  - @backstage/cli-common@0.2.0-next.2
  - @backstage/plugin-catalog-backend@3.5.0-next.2
  - @backstage/backend-openapi-utils@0.6.7-next.1
  - @backstage/plugin-app-node@0.1.43-next.1
  - @backstage/plugin-auth-node@0.6.14-next.2
  - @backstage/plugin-events-backend@0.6.0-next.2
  - @backstage/plugin-events-node@0.4.20-next.1
  - @backstage/plugin-permission-node@0.10.11-next.1
  - @backstage/plugin-scaffolder-node@0.13.0-next.2
  - @backstage/plugin-search-backend-node@1.4.2-next.1

## 0.8.0-next.1

### Minor Changes

- 0fbcf23: Migrated OpenAPI schemas to 3.1.

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-backend@3.5.0-next.1
  - @backstage/cli-common@0.2.0-next.1
  - @backstage/cli-node@0.2.19-next.1
  - @backstage/backend-defaults@0.16.0-next.1
  - @backstage/plugin-events-backend@0.6.0-next.1
  - @backstage/plugin-scaffolder-node@0.13.0-next.1
  - @backstage/plugin-auth-node@0.6.14-next.1
  - @backstage/backend-openapi-utils@0.6.7-next.0
  - @backstage/backend-plugin-api@1.7.1-next.0
  - @backstage/config@1.3.6
  - @backstage/config-loader@1.10.9-next.0
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.2
  - @backstage/plugin-app-node@0.1.43-next.0
  - @backstage/plugin-events-node@0.4.20-next.0
  - @backstage/plugin-permission-common@0.9.6
  - @backstage/plugin-permission-node@0.10.11-next.0
  - @backstage/plugin-search-backend-node@1.4.2-next.0
  - @backstage/plugin-search-common@1.2.22

## 0.7.10-next.0

### Patch Changes

- 70fc178: Migrated from deprecated `findPaths` to `targetPaths` and `findOwnPaths` from `@backstage/cli-common`.
- Updated dependencies
  - @backstage/cli-common@0.2.0-next.0
  - @backstage/cli-node@0.2.19-next.0
  - @backstage/backend-defaults@0.15.3-next.0
  - @backstage/plugin-catalog-backend@3.5.0-next.0
  - @backstage/config-loader@1.10.9-next.0
  - @backstage/backend-plugin-api@1.7.1-next.0
  - @backstage/backend-openapi-utils@0.6.7-next.0
  - @backstage/config@1.3.6
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.2
  - @backstage/plugin-app-node@0.1.43-next.0
  - @backstage/plugin-auth-node@0.6.14-next.0
  - @backstage/plugin-events-backend@0.5.12-next.0
  - @backstage/plugin-events-node@0.4.20-next.0
  - @backstage/plugin-permission-common@0.9.6
  - @backstage/plugin-permission-node@0.10.11-next.0
  - @backstage/plugin-scaffolder-node@0.12.6-next.0
  - @backstage/plugin-search-backend-node@1.4.2-next.0
  - @backstage/plugin-search-common@1.2.22

## 0.7.9

### Patch Changes

- 7455dae: Use node prefix on native imports
- fdbd404: Updated `@module-federation/enhanced`, `@module-federation/runtime`, and `@module-federation/sdk` dependencies from `^0.9.0` to `^0.21.6`.
- 9b4c414: Updated README for backend-dynamic-feature-service
- Updated dependencies
  - @backstage/plugin-catalog-backend@3.4.0
  - @backstage/backend-openapi-utils@0.6.6
  - @backstage/backend-plugin-api@1.7.0
  - @backstage/plugin-search-backend-node@1.4.1
  - @backstage/backend-defaults@0.15.2
  - @backstage/plugin-scaffolder-node@0.12.5
  - @backstage/config-loader@1.10.8
  - @backstage/plugin-events-backend@0.5.11
  - @backstage/plugin-search-common@1.2.22
  - @backstage/cli-common@0.1.18
  - @backstage/cli-node@0.2.18
  - @backstage/plugin-auth-node@0.6.13
  - @backstage/plugin-app-node@0.1.42
  - @backstage/plugin-permission-common@0.9.6
  - @backstage/plugin-permission-node@0.10.10
  - @backstage/plugin-events-node@0.4.19

## 0.7.9-next.1

### Patch Changes

- 9b4c414: Updated README for backend-dynamic-feature-service
- Updated dependencies
  - @backstage/cli-node@0.2.18-next.1
  - @backstage/plugin-catalog-backend@3.4.0-next.1
  - @backstage/backend-plugin-api@1.7.0-next.1
  - @backstage/backend-defaults@0.15.2-next.1
  - @backstage/plugin-scaffolder-node@0.12.5-next.1

## 0.7.9-next.0

### Patch Changes

- 7455dae: Use node prefix on native imports
- Updated dependencies
  - @backstage/plugin-catalog-backend@3.4.0-next.0
  - @backstage/backend-openapi-utils@0.6.6-next.0
  - @backstage/backend-plugin-api@1.7.0-next.0
  - @backstage/plugin-search-backend-node@1.4.1-next.0
  - @backstage/backend-defaults@0.15.1-next.0
  - @backstage/plugin-scaffolder-node@0.12.4-next.0
  - @backstage/config-loader@1.10.8-next.0
  - @backstage/plugin-events-backend@0.5.11-next.0
  - @backstage/plugin-search-common@1.2.22-next.0
  - @backstage/cli-common@0.1.18-next.0
  - @backstage/cli-node@0.2.17-next.0
  - @backstage/plugin-auth-node@0.6.12-next.0
  - @backstage/plugin-app-node@0.1.42-next.0
  - @backstage/plugin-permission-common@0.9.5-next.0
  - @backstage/plugin-permission-node@0.10.9-next.0
  - @backstage/plugin-events-node@0.4.19-next.0
  - @backstage/config@1.3.6
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.2

## 0.7.8

### Patch Changes

- Updated dependencies
  - @backstage/backend-defaults@0.15.0
  - @backstage/backend-plugin-api@1.6.1
  - @backstage/cli-common@0.1.17
  - @backstage/plugin-app-node@0.1.41
  - @backstage/plugin-scaffolder-node@0.12.3
  - @backstage/backend-openapi-utils@0.6.5
  - @backstage/plugin-auth-node@0.6.11
  - @backstage/plugin-permission-common@0.9.4
  - @backstage/plugin-permission-node@0.10.8
  - @backstage/plugin-catalog-backend@3.3.1
  - @backstage/plugin-events-backend@0.5.10

## 0.7.8-next.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-defaults@0.15.0-next.2
  - @backstage/plugin-auth-node@0.6.10
  - @backstage/plugin-catalog-backend@3.3.1-next.1
  - @backstage/plugin-events-backend@0.5.10-next.0
  - @backstage/plugin-permission-node@0.10.7
  - @backstage/plugin-search-backend-node@1.4.0

## 0.7.8-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-defaults@0.14.1-next.1
  - @backstage/plugin-catalog-backend@3.3.1-next.1
  - @backstage/plugin-scaffolder-node@0.12.3-next.0

## 0.7.8-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-openapi-utils@0.6.5-next.0
  - @backstage/backend-defaults@0.14.1-next.0
  - @backstage/backend-plugin-api@1.6.0
  - @backstage/cli-common@0.1.16
  - @backstage/cli-node@0.2.16
  - @backstage/config@1.3.6
  - @backstage/config-loader@1.10.7
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.2
  - @backstage/plugin-app-node@0.1.40
  - @backstage/plugin-auth-node@0.6.10
  - @backstage/plugin-catalog-backend@3.3.1-next.0
  - @backstage/plugin-events-backend@0.5.10-next.0
  - @backstage/plugin-events-node@0.4.18
  - @backstage/plugin-permission-common@0.9.3
  - @backstage/plugin-permission-node@0.10.7
  - @backstage/plugin-scaffolder-node@0.12.2
  - @backstage/plugin-search-backend-node@1.4.0
  - @backstage/plugin-search-common@1.2.21

## 0.7.7

### Patch Changes

- de96a60: chore(deps): bump `express` from 4.21.2 to 4.22.0
- Updated dependencies
  - @backstage/cli-node@0.2.16
  - @backstage/plugin-search-backend-node@1.4.0
  - @backstage/plugin-auth-node@0.6.10
  - @backstage/backend-defaults@0.14.0
  - @backstage/backend-openapi-utils@0.6.4
  - @backstage/plugin-app-node@0.1.40
  - @backstage/plugin-catalog-backend@3.3.0
  - @backstage/plugin-events-backend@0.5.9
  - @backstage/plugin-events-node@0.4.18
  - @backstage/plugin-permission-node@0.10.7
  - @backstage/backend-plugin-api@1.6.0
  - @backstage/cli-common@0.1.16
  - @backstage/config-loader@1.10.7
  - @backstage/plugin-scaffolder-node@0.12.2

## 0.7.7-next.1

### Patch Changes

- de96a60: chore(deps): bump `express` from 4.21.2 to 4.22.0
- Updated dependencies
  - @backstage/backend-defaults@0.14.0-next.1
  - @backstage/backend-openapi-utils@0.6.4-next.1
  - @backstage/plugin-app-node@0.1.40-next.1
  - @backstage/plugin-auth-node@0.6.10-next.1
  - @backstage/plugin-catalog-backend@3.2.1-next.1
  - @backstage/plugin-events-backend@0.5.9-next.1
  - @backstage/plugin-events-node@0.4.18-next.1
  - @backstage/plugin-permission-node@0.10.7-next.1
  - @backstage/backend-plugin-api@1.6.0-next.1
  - @backstage/config-loader@1.10.7-next.1
  - @backstage/cli-common@0.1.16-next.2
  - @backstage/cli-node@0.2.16-next.1
  - @backstage/config@1.3.6
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.2
  - @backstage/plugin-permission-common@0.9.3
  - @backstage/plugin-scaffolder-node@0.12.2-next.1
  - @backstage/plugin-search-backend-node@1.4.0-next.1
  - @backstage/plugin-search-common@1.2.21

## 0.7.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-search-backend-node@1.4.0-next.0
  - @backstage/plugin-auth-node@0.6.10-next.0
  - @backstage/backend-defaults@0.14.0-next.0
  - @backstage/backend-plugin-api@1.5.1-next.0
  - @backstage/cli-common@0.1.16-next.0
  - @backstage/plugin-permission-node@0.10.7-next.0
  - @backstage/plugin-events-backend@0.5.9-next.0
  - @backstage/plugin-catalog-backend@3.2.1-next.0
  - @backstage/backend-openapi-utils@0.6.4-next.0
  - @backstage/plugin-app-node@0.1.40-next.0
  - @backstage/plugin-events-node@0.4.18-next.0
  - @backstage/plugin-scaffolder-node@0.12.2-next.0
  - @backstage/cli-node@0.2.16-next.0
  - @backstage/config@1.3.6
  - @backstage/config-loader@1.10.7-next.0
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.2
  - @backstage/plugin-permission-common@0.9.3
  - @backstage/plugin-search-common@1.2.21

## 0.7.6

### Patch Changes

- 05f60e1: Refactored constructor parameter properties to explicit property declarations for compatibility with TypeScript's `erasableSyntaxOnly` setting. This internal refactoring maintains all existing functionality while ensuring TypeScript compilation compatibility.
- Updated dependencies
  - @backstage/backend-defaults@0.13.1
  - @backstage/plugin-catalog-backend@3.2.0
  - @backstage/backend-plugin-api@1.5.0
  - @backstage/plugin-permission-common@0.9.3
  - @backstage/plugin-search-backend-node@1.3.17
  - @backstage/plugin-events-backend@0.5.8
  - @backstage/plugin-events-node@0.4.17
  - @backstage/plugin-auth-node@0.6.9
  - @backstage/config-loader@1.10.6
  - @backstage/config@1.3.6
  - @backstage/cli-node@0.2.15
  - @backstage/plugin-scaffolder-node@0.12.1
  - @backstage/backend-openapi-utils@0.6.3
  - @backstage/plugin-app-node@0.1.39
  - @backstage/plugin-permission-node@0.10.6
  - @backstage/plugin-search-common@1.2.21

## 0.7.6-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-backend@3.2.0-next.1
  - @backstage/backend-defaults@0.13.1-next.1
  - @backstage/backend-plugin-api@1.5.0-next.1
  - @backstage/plugin-permission-common@0.9.3-next.1
  - @backstage/backend-openapi-utils@0.6.3-next.1
  - @backstage/plugin-app-node@0.1.39-next.1
  - @backstage/plugin-auth-node@0.6.9-next.1
  - @backstage/plugin-events-backend@0.5.8-next.1
  - @backstage/plugin-events-node@0.4.17-next.1
  - @backstage/plugin-permission-node@0.10.6-next.1
  - @backstage/plugin-scaffolder-node@0.12.1-next.1
  - @backstage/plugin-search-backend-node@1.3.17-next.1

## 0.7.6-next.0

### Patch Changes

- 05f60e1: Refactored constructor parameter properties to explicit property declarations for compatibility with TypeScript's `erasableSyntaxOnly` setting. This internal refactoring maintains all existing functionality while ensuring TypeScript compilation compatibility.
- Updated dependencies
  - @backstage/backend-defaults@0.13.1-next.0
  - @backstage/plugin-catalog-backend@3.1.3-next.0
  - @backstage/plugin-search-backend-node@1.3.17-next.0
  - @backstage/plugin-events-backend@0.5.8-next.0
  - @backstage/plugin-events-node@0.4.17-next.0
  - @backstage/plugin-auth-node@0.6.9-next.0
  - @backstage/config-loader@1.10.6-next.0
  - @backstage/config@1.3.6-next.0
  - @backstage/cli-node@0.2.15-next.0
  - @backstage/plugin-scaffolder-node@0.12.1-next.0
  - @backstage/plugin-permission-node@0.10.6-next.0
  - @backstage/backend-openapi-utils@0.6.3-next.0
  - @backstage/backend-plugin-api@1.4.5-next.0
  - @backstage/cli-common@0.1.15
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.2
  - @backstage/plugin-app-node@0.1.39-next.0
  - @backstage/plugin-permission-common@0.9.3-next.0
  - @backstage/plugin-search-common@1.2.21-next.0

## 0.7.5

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-backend@3.1.2
  - @backstage/backend-defaults@0.13.0
  - @backstage/plugin-scaffolder-node@0.12.0
  - @backstage/config-loader@1.10.5
  - @backstage/config@1.3.5
  - @backstage/backend-openapi-utils@0.6.2
  - @backstage/backend-plugin-api@1.4.4
  - @backstage/plugin-app-node@0.1.38
  - @backstage/plugin-auth-node@0.6.8
  - @backstage/plugin-events-backend@0.5.7
  - @backstage/plugin-events-node@0.4.16
  - @backstage/plugin-permission-common@0.9.2
  - @backstage/plugin-permission-node@0.10.5
  - @backstage/plugin-search-backend-node@1.3.16
  - @backstage/plugin-search-common@1.2.20

## 0.7.5-next.1

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.10.4-next.0
  - @backstage/config@1.3.4-next.0
  - @backstage/backend-defaults@0.13.0-next.1
  - @backstage/plugin-app-node@0.1.38-next.0
  - @backstage/backend-plugin-api@1.4.4-next.0
  - @backstage/plugin-auth-node@0.6.8-next.0
  - @backstage/plugin-catalog-backend@3.1.1-next.1
  - @backstage/plugin-events-backend@0.5.7-next.0
  - @backstage/plugin-permission-common@0.9.2-next.0
  - @backstage/plugin-permission-node@0.10.5-next.0
  - @backstage/plugin-scaffolder-node@0.12.0-next.1
  - @backstage/plugin-search-backend-node@1.3.16-next.0
  - @backstage/backend-openapi-utils@0.6.2-next.0
  - @backstage/plugin-events-node@0.4.16-next.0
  - @backstage/cli-node@0.2.14
  - @backstage/plugin-search-common@1.2.20-next.0

## 0.7.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-backend@3.1.1-next.0
  - @backstage/backend-defaults@0.13.0-next.0
  - @backstage/plugin-scaffolder-node@0.12.0-next.0
  - @backstage/plugin-auth-node@0.6.7
  - @backstage/plugin-events-backend@0.5.6
  - @backstage/plugin-permission-node@0.10.4
  - @backstage/plugin-search-backend-node@1.3.15
  - @backstage/backend-openapi-utils@0.6.1
  - @backstage/backend-plugin-api@1.4.3
  - @backstage/cli-common@0.1.15
  - @backstage/cli-node@0.2.14
  - @backstage/config@1.3.3
  - @backstage/config-loader@1.10.3
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.2
  - @backstage/plugin-app-node@0.1.37
  - @backstage/plugin-events-node@0.4.15
  - @backstage/plugin-permission-common@0.9.1
  - @backstage/plugin-search-common@1.2.19

## 0.7.4

### Patch Changes

- Updated dependencies
  - @backstage/backend-defaults@0.12.1
  - @backstage/config-loader@1.10.3
  - @backstage/plugin-catalog-backend@3.1.0
  - @backstage/plugin-auth-node@0.6.7
  - @backstage/plugin-events-backend@0.5.6
  - @backstage/plugin-events-node@0.4.15
  - @backstage/types@1.2.2
  - @backstage/backend-openapi-utils@0.6.1
  - @backstage/backend-plugin-api@1.4.3
  - @backstage/plugin-app-node@0.1.37
  - @backstage/plugin-permission-node@0.10.4
  - @backstage/plugin-scaffolder-node@0.11.1
  - @backstage/plugin-search-backend-node@1.3.15

## 0.7.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.10.3-next.0
  - @backstage/backend-defaults@0.12.1-next.1
  - @backstage/plugin-auth-node@0.6.7-next.1
  - @backstage/plugin-catalog-backend@3.0.2-next.1
  - @backstage/plugin-app-node@0.1.37-next.1

## 0.7.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-backend@3.0.2-next.0
  - @backstage/plugin-auth-node@0.6.7-next.0
  - @backstage/backend-defaults@0.12.1-next.0
  - @backstage/plugin-scaffolder-node@0.11.1-next.0
  - @backstage/backend-plugin-api@1.4.3-next.0
  - @backstage/plugin-permission-node@0.10.4-next.0
  - @backstage/plugin-events-backend@0.5.6-next.0
  - @backstage/plugin-search-backend-node@1.3.15-next.0
  - @backstage/backend-openapi-utils@0.6.1-next.0
  - @backstage/plugin-app-node@0.1.37-next.0
  - @backstage/plugin-events-node@0.4.15-next.0

## 0.7.3

### Patch Changes

- Updated dependencies
  - @backstage/backend-openapi-utils@0.6.0
  - @backstage/backend-defaults@0.12.0
  - @backstage/plugin-scaffolder-node@0.11.0
  - @backstage/plugin-catalog-backend@3.0.1
  - @backstage/cli-node@0.2.14
  - @backstage/plugin-auth-node@0.6.6
  - @backstage/plugin-events-backend@0.5.5
  - @backstage/plugin-permission-node@0.10.3
  - @backstage/plugin-search-backend-node@1.3.14
  - @backstage/backend-plugin-api@1.4.2
  - @backstage/plugin-app-node@0.1.36
  - @backstage/plugin-events-node@0.4.14

## 0.7.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-defaults@0.11.2-next.0
  - @backstage/backend-openapi-utils@0.6.0-next.0
  - @backstage/plugin-scaffolder-node@0.11.0-next.0
  - @backstage/plugin-catalog-backend@3.0.1-next.0
  - @backstage/plugin-auth-node@0.6.6-next.0
  - @backstage/plugin-events-backend@0.5.5-next.0
  - @backstage/plugin-permission-node@0.10.3-next.0
  - @backstage/plugin-search-backend-node@1.3.14-next.0
  - @backstage/backend-plugin-api@1.4.2-next.0
  - @backstage/cli-node@0.2.13
  - @backstage/config-loader@1.10.2
  - @backstage/plugin-events-node@0.4.14-next.0
  - @backstage/cli-common@0.1.15
  - @backstage/config@1.3.3
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/plugin-app-node@0.1.36-next.0
  - @backstage/plugin-permission-common@0.9.1
  - @backstage/plugin-search-common@1.2.19

## 0.7.2

### Patch Changes

- 3507fcd: Just some more circular dep cleanup
- 3d61c36: Fix wrong imports which lead to module initialization failures when enabling dynamic plugins.
- Updated dependencies
  - @backstage/plugin-catalog-backend@3.0.0
  - @backstage/config-loader@1.10.2
  - @backstage/config@1.3.3
  - @backstage/plugin-permission-common@0.9.1
  - @backstage/plugin-permission-node@0.10.2
  - @backstage/backend-defaults@0.11.1
  - @backstage/plugin-scaffolder-node@0.10.0
  - @backstage/backend-openapi-utils@0.5.5
  - @backstage/backend-plugin-api@1.4.1
  - @backstage/plugin-app-node@0.1.35
  - @backstage/plugin-auth-node@0.6.5
  - @backstage/plugin-events-backend@0.5.4
  - @backstage/plugin-events-node@0.4.13
  - @backstage/plugin-search-backend-node@1.3.13
  - @backstage/plugin-search-common@1.2.19

## 0.7.2-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-scaffolder-node@0.10.0-next.2

## 0.7.2-next.1

### Patch Changes

- 3507fcd: Just some more circular dep cleanup
- 3d61c36: Fix wrong imports which lead to module initialization failures when enabling dynamic plugins.
- Updated dependencies
  - @backstage/config-loader@1.10.2-next.0
  - @backstage/config@1.3.3-next.0
  - @backstage/plugin-permission-common@0.9.1-next.0
  - @backstage/plugin-permission-node@0.10.2-next.0
  - @backstage/backend-defaults@0.11.1-next.1
  - @backstage/plugin-app-node@0.1.35-next.0
  - @backstage/backend-plugin-api@1.4.1-next.0
  - @backstage/plugin-auth-node@0.6.5-next.0
  - @backstage/plugin-catalog-backend@3.0.0-next.1
  - @backstage/plugin-events-backend@0.5.4-next.0
  - @backstage/plugin-scaffolder-node@0.9.1-next.1
  - @backstage/plugin-search-backend-node@1.3.13-next.0
  - @backstage/plugin-search-common@1.2.19-next.0
  - @backstage/backend-openapi-utils@0.5.5-next.0
  - @backstage/plugin-events-node@0.4.13-next.0

## 0.7.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-backend@3.0.0-next.0
  - @backstage/backend-defaults@0.11.1-next.0
  - @backstage/plugin-scaffolder-node@0.9.1-next.0
  - @backstage/plugin-auth-node@0.6.4
  - @backstage/plugin-events-backend@0.5.3
  - @backstage/plugin-permission-node@0.10.1
  - @backstage/plugin-search-backend-node@1.3.12
  - @backstage/backend-plugin-api@1.4.0
  - @backstage/cli-node@0.2.13
  - @backstage/config-loader@1.10.1
  - @backstage/plugin-events-node@0.4.12
  - @backstage/backend-openapi-utils@0.5.4
  - @backstage/cli-common@0.1.15
  - @backstage/config@1.3.2
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/plugin-app-node@0.1.34
  - @backstage/plugin-permission-common@0.9.0
  - @backstage/plugin-search-common@1.2.18

## 0.7.1

### Patch Changes

- c83cd8b: Fixed some circular or otherwise unclear imports
- Updated dependencies
  - @backstage/backend-defaults@0.11.0
  - @backstage/plugin-scaffolder-node@0.9.0
  - @backstage/plugin-catalog-backend@2.1.0
  - @backstage/plugin-events-backend@0.5.3
  - @backstage/plugin-auth-node@0.6.4
  - @backstage/backend-plugin-api@1.4.0
  - @backstage/backend-openapi-utils@0.5.4
  - @backstage/cli-common@0.1.15
  - @backstage/cli-node@0.2.13
  - @backstage/config@1.3.2
  - @backstage/config-loader@1.10.1
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/plugin-app-node@0.1.34
  - @backstage/plugin-events-node@0.4.12
  - @backstage/plugin-permission-common@0.9.0
  - @backstage/plugin-permission-node@0.10.1
  - @backstage/plugin-search-backend-node@1.3.12
  - @backstage/plugin-search-common@1.2.18

## 0.7.1-next.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-defaults@0.11.0-next.2
  - @backstage/plugin-catalog-backend@2.0.1-next.2
  - @backstage/plugin-scaffolder-node@0.9.0-next.2
  - @backstage/backend-openapi-utils@0.5.4-next.1
  - @backstage/backend-plugin-api@1.4.0-next.1
  - @backstage/cli-common@0.1.15
  - @backstage/cli-node@0.2.13
  - @backstage/config@1.3.2
  - @backstage/config-loader@1.10.1
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/plugin-app-node@0.1.34-next.1
  - @backstage/plugin-auth-node@0.6.4-next.1
  - @backstage/plugin-events-backend@0.5.3-next.1
  - @backstage/plugin-events-node@0.4.12-next.1
  - @backstage/plugin-permission-common@0.9.0
  - @backstage/plugin-permission-node@0.10.1-next.1
  - @backstage/plugin-search-backend-node@1.3.12-next.1
  - @backstage/plugin-search-common@1.2.18

## 0.7.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-scaffolder-node@0.8.3-next.1
  - @backstage/plugin-auth-node@0.6.4-next.1
  - @backstage/plugin-catalog-backend@2.0.1-next.1
  - @backstage/backend-defaults@0.10.1-next.1
  - @backstage/backend-openapi-utils@0.5.4-next.1
  - @backstage/backend-plugin-api@1.4.0-next.1
  - @backstage/cli-common@0.1.15
  - @backstage/cli-node@0.2.13
  - @backstage/config@1.3.2
  - @backstage/config-loader@1.10.1
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/plugin-app-node@0.1.34-next.1
  - @backstage/plugin-events-backend@0.5.3-next.1
  - @backstage/plugin-events-node@0.4.12-next.1
  - @backstage/plugin-permission-common@0.9.0
  - @backstage/plugin-permission-node@0.10.1-next.1
  - @backstage/plugin-search-backend-node@1.3.12-next.1
  - @backstage/plugin-search-common@1.2.18

## 0.7.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-scaffolder-node@0.8.3-next.0
  - @backstage/plugin-catalog-backend@2.0.1-next.0
  - @backstage/backend-plugin-api@1.4.0-next.0
  - @backstage/backend-defaults@0.10.1-next.0
  - @backstage/plugin-events-backend@0.5.3-next.0
  - @backstage/cli-node@0.2.13
  - @backstage/config-loader@1.10.1
  - @backstage/plugin-auth-node@0.6.4-next.0
  - @backstage/plugin-events-node@0.4.12-next.0
  - @backstage/plugin-permission-node@0.10.1-next.0
  - @backstage/plugin-search-backend-node@1.3.12-next.0
  - @backstage/backend-openapi-utils@0.5.4-next.0
  - @backstage/plugin-app-node@0.1.34-next.0

## 0.7.0

### Minor Changes

- 10f693c: **BREAKING** Removed support for the legacy backend, please migrate to the new backend system

### Patch Changes

- 72d019d: Fixed various typos.
  `FrontendRemoteResolver`'s misspelled `getAdditionaRemoteInfo` has been deprecated. Use the correct spelling `getAdditionalRemoteInfo` instead.
- Updated dependencies
  - @backstage/plugin-catalog-backend@2.0.0
  - @backstage/backend-defaults@0.10.0
  - @backstage/plugin-auth-node@0.6.3
  - @backstage/backend-plugin-api@1.3.1
  - @backstage/plugin-permission-common@0.9.0
  - @backstage/plugin-permission-node@0.10.0
  - @backstage/plugin-scaffolder-node@0.8.2
  - @backstage/config-loader@1.10.1
  - @backstage/backend-openapi-utils@0.5.3
  - @backstage/cli-node@0.2.13
  - @backstage/config@1.3.2
  - @backstage/cli-common@0.1.15
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/plugin-app-node@0.1.33
  - @backstage/plugin-events-backend@0.5.2
  - @backstage/plugin-events-node@0.4.11
  - @backstage/plugin-search-backend-node@1.3.11
  - @backstage/plugin-search-common@1.2.18

## 0.7.0-next.3

### Patch Changes

- Updated dependencies
  - @backstage/backend-defaults@0.10.0-next.3
  - @backstage/plugin-catalog-backend@2.0.0-next.3
  - @backstage/plugin-scaffolder-node@0.8.2-next.3
  - @backstage/plugin-auth-node@0.6.3-next.2
  - @backstage/backend-openapi-utils@0.5.3-next.2
  - @backstage/backend-plugin-api@1.3.1-next.2
  - @backstage/cli-common@0.1.15
  - @backstage/cli-node@0.2.13
  - @backstage/config@1.3.2
  - @backstage/config-loader@1.10.1-next.0
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/plugin-app-node@0.1.33-next.2
  - @backstage/plugin-events-backend@0.5.2-next.2
  - @backstage/plugin-events-node@0.4.11-next.2
  - @backstage/plugin-permission-common@0.9.0-next.0
  - @backstage/plugin-permission-node@0.10.0-next.2
  - @backstage/plugin-search-backend-node@1.3.11-next.2
  - @backstage/plugin-search-common@1.2.18-next.0

## 0.7.0-next.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-defaults@0.10.0-next.2
  - @backstage/backend-openapi-utils@0.5.3-next.1
  - @backstage/cli-node@0.2.13
  - @backstage/config@1.3.2
  - @backstage/plugin-catalog-backend@2.0.0-next.2
  - @backstage/plugin-events-backend@0.5.2-next.1
  - @backstage/plugin-scaffolder-node@0.8.2-next.2
  - @backstage/plugin-auth-node@0.6.3-next.1
  - @backstage/plugin-permission-node@0.10.0-next.1
  - @backstage/plugin-search-backend-node@1.3.11-next.1
  - @backstage/backend-plugin-api@1.3.1-next.1
  - @backstage/cli-common@0.1.15
  - @backstage/config-loader@1.10.1-next.0
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/plugin-app-node@0.1.33-next.1
  - @backstage/plugin-events-node@0.4.11-next.1
  - @backstage/plugin-permission-common@0.9.0-next.0
  - @backstage/plugin-search-common@1.2.18-next.0

## 0.7.0-next.1

### Patch Changes

- 72d019d: Fixed various typos.
  `FrontendRemoteResolver`'s misspelled `getAdditionaRemoteInfo` has been deprecated. Use the correct spelling `getAdditionalRemoteInfo` instead.
- Updated dependencies
  - @backstage/plugin-catalog-backend@2.0.0-next.1
  - @backstage/backend-defaults@0.10.0-next.1
  - @backstage/plugin-auth-node@0.6.3-next.1
  - @backstage/backend-plugin-api@1.3.1-next.1
  - @backstage/plugin-permission-common@0.9.0-next.0
  - @backstage/plugin-permission-node@0.10.0-next.1
  - @backstage/plugin-scaffolder-node@0.8.2-next.1
  - @backstage/config-loader@1.10.1-next.0
  - @backstage/plugin-events-backend@0.5.2-next.1
  - @backstage/plugin-search-backend-node@1.3.11-next.1
  - @backstage/backend-openapi-utils@0.5.3-next.1
  - @backstage/cli-common@0.1.15
  - @backstage/cli-node@0.2.13
  - @backstage/config@1.3.2
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/plugin-app-node@0.1.33-next.1
  - @backstage/plugin-events-node@0.4.11-next.1
  - @backstage/plugin-search-common@1.2.18-next.0

## 0.7.0-next.0

### Minor Changes

- 10f693c: **BREAKING** Removed support for the legacy backend, please migrate to the new backend system

### Patch Changes

- Updated dependencies
  - @backstage/backend-defaults@0.9.1-next.0
  - @backstage/plugin-catalog-backend@1.32.2-next.0
  - @backstage/plugin-scaffolder-node@0.8.2-next.0
  - @backstage/backend-plugin-api@1.3.1-next.0
  - @backstage/cli-node@0.2.13
  - @backstage/config-loader@1.10.0
  - @backstage/plugin-auth-node@0.6.3-next.0
  - @backstage/plugin-events-backend@0.5.2-next.0
  - @backstage/plugin-events-node@0.4.11-next.0
  - @backstage/plugin-permission-node@0.9.2-next.0
  - @backstage/plugin-search-backend-node@1.3.11-next.0
  - @backstage/backend-openapi-utils@0.5.3-next.0
  - @backstage/cli-common@0.1.15
  - @backstage/config@1.3.2
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/plugin-app-node@0.1.33-next.0
  - @backstage/plugin-permission-common@0.8.4
  - @backstage/plugin-search-common@1.2.17

## 0.6.2

### Patch Changes

- 3bee3c3: The new package `frontend-dynamic-features-loader` provides a frontend feature loader that dynamically
  loads frontend features based on the new frontend system and exposed as module federation remotes.
  This new frontend feature loader works hand-in-hand with a new server of frontend plugin module federation
  remotes, which is added as part of backend dynamic feature service in package `@backstage/backend-dynamic-feature-service`.
- Updated dependencies
  - @backstage/backend-defaults@0.9.0
  - @backstage/plugin-catalog-backend@1.32.1
  - @backstage/plugin-scaffolder-node@0.8.1
  - @backstage/backend-plugin-api@1.3.0
  - @backstage/plugin-auth-node@0.6.2
  - @backstage/plugin-events-backend@0.5.1
  - @backstage/plugin-permission-node@0.9.1
  - @backstage/plugin-search-backend-node@1.3.10
  - @backstage/backend-openapi-utils@0.5.2
  - @backstage/cli-common@0.1.15
  - @backstage/cli-node@0.2.13
  - @backstage/config@1.3.2
  - @backstage/config-loader@1.10.0
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/plugin-app-node@0.1.32
  - @backstage/plugin-events-node@0.4.10
  - @backstage/plugin-permission-common@0.8.4
  - @backstage/plugin-search-common@1.2.17

## 0.6.2-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-backend@1.32.1-next.1
  - @backstage/backend-defaults@0.9.0-next.2
  - @backstage/backend-plugin-api@1.2.1
  - @backstage/cli-common@0.1.15
  - @backstage/cli-node@0.2.13
  - @backstage/config@1.3.2
  - @backstage/config-loader@1.10.0
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/plugin-app-node@0.1.31
  - @backstage/plugin-auth-node@0.6.1
  - @backstage/plugin-events-backend@0.5.0
  - @backstage/plugin-events-node@0.4.9
  - @backstage/plugin-permission-common@0.8.4
  - @backstage/plugin-permission-node@0.9.0
  - @backstage/plugin-scaffolder-node@0.8.1-next.1
  - @backstage/plugin-search-backend-node@1.3.9
  - @backstage/plugin-search-common@1.2.17

## 0.6.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-defaults@0.9.0-next.1
  - @backstage/plugin-catalog-backend@1.32.1-next.0
  - @backstage/plugin-scaffolder-node@0.8.1-next.1
  - @backstage/plugin-auth-node@0.6.1
  - @backstage/plugin-events-backend@0.5.0
  - @backstage/plugin-permission-node@0.9.0
  - @backstage/plugin-search-backend-node@1.3.9
  - @backstage/backend-plugin-api@1.2.1
  - @backstage/cli-common@0.1.15
  - @backstage/cli-node@0.2.13
  - @backstage/config@1.3.2
  - @backstage/config-loader@1.10.0
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/plugin-app-node@0.1.31
  - @backstage/plugin-events-node@0.4.9
  - @backstage/plugin-permission-common@0.8.4
  - @backstage/plugin-search-common@1.2.17

## 0.6.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-defaults@0.9.0-next.0
  - @backstage/plugin-scaffolder-node@0.8.1-next.0
  - @backstage/plugin-auth-node@0.6.1
  - @backstage/plugin-catalog-backend@1.32.0
  - @backstage/plugin-events-backend@0.5.0
  - @backstage/plugin-permission-node@0.9.0
  - @backstage/plugin-search-backend-node@1.3.9
  - @backstage/backend-plugin-api@1.2.1
  - @backstage/cli-common@0.1.15
  - @backstage/cli-node@0.2.13
  - @backstage/config@1.3.2
  - @backstage/config-loader@1.10.0
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/plugin-app-node@0.1.31
  - @backstage/plugin-events-node@0.4.9
  - @backstage/plugin-permission-common@0.8.4
  - @backstage/plugin-search-common@1.2.17

## 0.6.1

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.10.0
  - @backstage/backend-defaults@0.8.2
  - @backstage/plugin-scaffolder-node@0.8.0
  - @backstage/plugin-events-backend@0.5.0
  - @backstage/plugin-permission-node@0.9.0
  - @backstage/plugin-catalog-backend@1.32.0
  - @backstage/plugin-auth-node@0.6.1
  - @backstage/plugin-events-node@0.4.9
  - @backstage/plugin-app-node@0.1.31
  - @backstage/backend-plugin-api@1.2.1
  - @backstage/cli-common@0.1.15
  - @backstage/cli-node@0.2.13
  - @backstage/config@1.3.2
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/plugin-permission-common@0.8.4
  - @backstage/plugin-search-backend-node@1.3.9
  - @backstage/plugin-search-common@1.2.17

## 0.6.1-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-scaffolder-node@0.8.0-next.2
  - @backstage/plugin-catalog-backend@1.32.0-next.2
  - @backstage/config-loader@1.10.0-next.0
  - @backstage/backend-defaults@0.8.2-next.2
  - @backstage/plugin-events-backend@0.4.4-next.2
  - @backstage/plugin-events-node@0.4.9-next.2
  - @backstage/backend-plugin-api@1.2.1-next.1
  - @backstage/cli-common@0.1.15
  - @backstage/cli-node@0.2.13
  - @backstage/config@1.3.2
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/plugin-app-node@0.1.31-next.2
  - @backstage/plugin-auth-node@0.6.1-next.1
  - @backstage/plugin-permission-common@0.8.4
  - @backstage/plugin-permission-node@0.8.9-next.1
  - @backstage/plugin-search-backend-node@1.3.9-next.1
  - @backstage/plugin-search-common@1.2.17

## 0.6.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-auth-node@0.6.1-next.1
  - @backstage/plugin-catalog-backend@1.32.0-next.1
  - @backstage/plugin-scaffolder-node@0.7.1-next.1
  - @backstage/backend-defaults@0.8.2-next.1
  - @backstage/backend-plugin-api@1.2.1-next.1
  - @backstage/cli-common@0.1.15
  - @backstage/cli-node@0.2.13
  - @backstage/config@1.3.2
  - @backstage/config-loader@1.9.6
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/plugin-app-node@0.1.31-next.1
  - @backstage/plugin-events-backend@0.4.4-next.1
  - @backstage/plugin-events-node@0.4.9-next.1
  - @backstage/plugin-permission-common@0.8.4
  - @backstage/plugin-permission-node@0.8.9-next.1
  - @backstage/plugin-search-backend-node@1.3.9-next.1
  - @backstage/plugin-search-common@1.2.17

## 0.6.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-defaults@0.8.2-next.0
  - @backstage/plugin-events-backend@0.4.4-next.0
  - @backstage/plugin-permission-node@0.8.9-next.0
  - @backstage/plugin-auth-node@0.6.1-next.0
  - @backstage/plugin-catalog-backend@1.31.1-next.0
  - @backstage/plugin-search-backend-node@1.3.9-next.0
  - @backstage/backend-plugin-api@1.2.1-next.0
  - @backstage/cli-node@0.2.13
  - @backstage/config-loader@1.9.6
  - @backstage/plugin-events-node@0.4.9-next.0
  - @backstage/plugin-scaffolder-node@0.7.1-next.0
  - @backstage/plugin-app-node@0.1.31-next.0

## 0.6.0

### Minor Changes

- 92a56f6: **BREAKING**: removed the deprecated `dynamicPluginsFeatureDiscoveryServiceFactory`.

### Patch Changes

- 96c20cd: Make sure changes are successfully tracked before starting up scanner.
- Updated dependencies
  - @backstage/cli-node@0.2.13
  - @backstage/plugin-permission-node@0.8.8
  - @backstage/backend-defaults@0.8.0
  - @backstage/config-loader@1.9.6
  - @backstage/plugin-catalog-backend@1.31.0
  - @backstage/backend-plugin-api@1.2.0
  - @backstage/plugin-search-backend-node@1.3.8
  - @backstage/plugin-auth-node@0.6.0
  - @backstage/plugin-scaffolder-node@0.7.0
  - @backstage/cli-common@0.1.15
  - @backstage/config@1.3.2
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/plugin-app-node@0.1.30
  - @backstage/plugin-events-backend@0.4.2
  - @backstage/plugin-events-node@0.4.8
  - @backstage/plugin-permission-common@0.8.4
  - @backstage/plugin-search-common@1.2.17

## 0.6.0-next.3

### Patch Changes

- Updated dependencies
  - @backstage/plugin-permission-node@0.8.8-next.2
  - @backstage/plugin-catalog-backend@1.31.0-next.3
  - @backstage/plugin-scaffolder-node@0.7.0-next.2
  - @backstage/backend-defaults@0.8.0-next.3
  - @backstage/backend-plugin-api@1.2.0-next.2
  - @backstage/cli-node@0.2.13-next.1
  - @backstage/config-loader@1.9.6-next.0
  - @backstage/plugin-auth-node@0.6.0-next.2
  - @backstage/plugin-events-backend@0.4.2-next.3
  - @backstage/plugin-events-node@0.4.8-next.2
  - @backstage/plugin-search-backend-node@1.3.8-next.2
  - @backstage/cli-common@0.1.15
  - @backstage/config@1.3.2
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/plugin-app-node@0.1.30-next.2
  - @backstage/plugin-permission-common@0.8.4
  - @backstage/plugin-search-common@1.2.17

## 0.6.0-next.2

### Minor Changes

- 92a56f6: **BREAKING**: removed the deprecated `dynamicPluginsFeatureDiscoveryServiceFactory`.

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.2.0-next.1
  - @backstage/plugin-search-backend-node@1.3.8-next.1
  - @backstage/plugin-auth-node@0.6.0-next.1
  - @backstage/cli-node@0.2.13-next.1
  - @backstage/backend-defaults@0.8.0-next.2
  - @backstage/cli-common@0.1.15
  - @backstage/config@1.3.2
  - @backstage/config-loader@1.9.6-next.0
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/plugin-app-node@0.1.30-next.1
  - @backstage/plugin-catalog-backend@1.31.0-next.2
  - @backstage/plugin-events-backend@0.4.2-next.2
  - @backstage/plugin-events-node@0.4.8-next.1
  - @backstage/plugin-permission-common@0.8.4
  - @backstage/plugin-permission-node@0.8.8-next.1
  - @backstage/plugin-scaffolder-node@0.7.0-next.1
  - @backstage/plugin-search-common@1.2.17

## 0.5.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-backend@1.31.0-next.1
  - @backstage/backend-app-api@1.1.2-next.1
  - @backstage/backend-defaults@0.8.0-next.1
  - @backstage/plugin-events-backend@0.4.2-next.1
  - @backstage/backend-plugin-api@1.2.0-next.0
  - @backstage/cli-common@0.1.15
  - @backstage/cli-node@0.2.13-next.0
  - @backstage/config@1.3.2
  - @backstage/config-loader@1.9.6-next.0
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/plugin-app-node@0.1.30-next.0
  - @backstage/plugin-auth-node@0.5.7-next.0
  - @backstage/plugin-events-node@0.4.8-next.0
  - @backstage/plugin-permission-common@0.8.4
  - @backstage/plugin-permission-node@0.8.8-next.0
  - @backstage/plugin-scaffolder-node@0.7.0-next.0
  - @backstage/plugin-search-backend-node@1.3.8-next.0
  - @backstage/plugin-search-common@1.2.17

## 0.5.4-next.0

### Patch Changes

- 96c20cd: Make sure changes are successfully tracked before starting up scanner.
- Updated dependencies
  - @backstage/cli-node@0.2.13-next.0
  - @backstage/plugin-permission-node@0.8.8-next.0
  - @backstage/backend-defaults@0.8.0-next.0
  - @backstage/config-loader@1.9.6-next.0
  - @backstage/plugin-catalog-backend@1.31.0-next.0
  - @backstage/backend-plugin-api@1.2.0-next.0
  - @backstage/plugin-scaffolder-node@0.7.0-next.0
  - @backstage/backend-app-api@1.1.2-next.0
  - @backstage/cli-common@0.1.15
  - @backstage/config@1.3.2
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1
  - @backstage/plugin-app-node@0.1.30-next.0
  - @backstage/plugin-auth-node@0.5.7-next.0
  - @backstage/plugin-events-backend@0.4.2-next.0
  - @backstage/plugin-events-node@0.4.8-next.0
  - @backstage/plugin-permission-common@0.8.4
  - @backstage/plugin-search-backend-node@1.3.8-next.0
  - @backstage/plugin-search-common@1.2.17

## 0.5.3

### Patch Changes

- 8379bf4: Remove usages of `PluginDatabaseManager` and `PluginEndpointDiscovery` and replace with their equivalent service types
- Updated dependencies
  - @backstage/backend-defaults@0.7.0
  - @backstage/plugin-scaffolder-node@0.6.3
  - @backstage/backend-app-api@1.1.1
  - @backstage/types@1.2.1
  - @backstage/config-loader@1.9.5
  - @backstage/plugin-catalog-backend@1.30.0
  - @backstage/plugin-permission-node@0.8.7
  - @backstage/plugin-events-backend@0.4.1
  - @backstage/plugin-auth-node@0.5.6
  - @backstage/backend-plugin-api@1.1.1
  - @backstage/cli-common@0.1.15
  - @backstage/cli-node@0.2.12
  - @backstage/config@1.3.2
  - @backstage/errors@1.2.7
  - @backstage/plugin-app-node@0.1.29
  - @backstage/plugin-events-node@0.4.7
  - @backstage/plugin-permission-common@0.8.4
  - @backstage/plugin-search-backend-node@1.3.7
  - @backstage/plugin-search-common@1.2.17

## 0.5.3-next.1

### Patch Changes

- Updated dependencies
  - @backstage/types@1.2.1-next.0
  - @backstage/backend-app-api@1.1.1-next.1
  - @backstage/backend-defaults@0.7.0-next.1
  - @backstage/backend-plugin-api@1.1.1-next.1
  - @backstage/cli-node@0.2.12-next.0
  - @backstage/config@1.3.2-next.0
  - @backstage/config-loader@1.9.5-next.1
  - @backstage/errors@1.2.7-next.0
  - @backstage/plugin-auth-node@0.5.6-next.1
  - @backstage/plugin-catalog-backend@1.30.0-next.1
  - @backstage/plugin-events-backend@0.4.1-next.1
  - @backstage/plugin-events-node@0.4.7-next.1
  - @backstage/plugin-permission-common@0.8.4-next.0
  - @backstage/plugin-scaffolder-node@0.6.3-next.1
  - @backstage/plugin-search-common@1.2.17-next.0
  - @backstage/plugin-permission-node@0.8.7-next.1
  - @backstage/plugin-search-backend-node@1.3.7-next.1
  - @backstage/plugin-app-node@0.1.29-next.1
  - @backstage/cli-common@0.1.15

## 0.5.3-next.0

### Patch Changes

- 8379bf4: Remove usages of `PluginDatabaseManager` and `PluginEndpointDiscovery` and replace with their equivalent service types
- Updated dependencies
  - @backstage/backend-defaults@0.7.0-next.0
  - @backstage/plugin-scaffolder-node@0.6.3-next.0
  - @backstage/backend-app-api@1.1.1-next.0
  - @backstage/config-loader@1.9.5-next.0
  - @backstage/plugin-catalog-backend@1.30.0-next.0
  - @backstage/plugin-permission-node@0.8.7-next.0
  - @backstage/plugin-events-backend@0.4.1-next.0
  - @backstage/plugin-auth-node@0.5.6-next.0
  - @backstage/backend-plugin-api@1.1.1-next.0
  - @backstage/cli-common@0.1.15
  - @backstage/cli-node@0.2.11
  - @backstage/config@1.3.1
  - @backstage/errors@1.2.6
  - @backstage/types@1.2.0
  - @backstage/plugin-app-node@0.1.29-next.0
  - @backstage/plugin-events-node@0.4.7-next.0
  - @backstage/plugin-permission-common@0.8.3
  - @backstage/plugin-search-backend-node@1.3.7-next.0
  - @backstage/plugin-search-common@1.2.16

## 0.5.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-defaults@0.6.0
  - @backstage/plugin-catalog-backend@1.29.0
  - @backstage/plugin-auth-node@0.5.5
  - @backstage/backend-plugin-api@1.1.0
  - @backstage/backend-app-api@1.1.0
  - @backstage/plugin-events-node@0.4.6
  - @backstage/plugin-scaffolder-node@0.6.2
  - @backstage/cli-node@0.2.11
  - @backstage/plugin-events-backend@0.4.0
  - @backstage/plugin-permission-node@0.8.6
  - @backstage/plugin-search-backend-node@1.3.6
  - @backstage/config-loader@1.9.3
  - @backstage/errors@1.2.6
  - @backstage/cli-common@0.1.15
  - @backstage/config@1.3.1
  - @backstage/types@1.2.0
  - @backstage/plugin-app-node@0.1.28
  - @backstage/plugin-permission-common@0.8.3
  - @backstage/plugin-search-common@1.2.16

## 0.5.2-next.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-defaults@0.6.0-next.2
  - @backstage/plugin-catalog-backend@1.29.0-next.2
  - @backstage/backend-plugin-api@1.1.0-next.2
  - @backstage/backend-app-api@1.1.0-next.2
  - @backstage/plugin-permission-node@0.8.6-next.2
  - @backstage/errors@1.2.6-next.0
  - @backstage/plugin-events-backend@0.4.0-next.2
  - @backstage/plugin-search-backend-node@1.3.6-next.2
  - @backstage/plugin-app-node@0.1.28-next.2
  - @backstage/plugin-auth-node@0.5.5-next.2
  - @backstage/plugin-events-node@0.4.6-next.2
  - @backstage/plugin-scaffolder-node@0.6.2-next.2
  - @backstage/cli-node@0.2.11-next.1
  - @backstage/config-loader@1.9.3-next.1
  - @backstage/cli-common@0.1.15
  - @backstage/config@1.3.1-next.0
  - @backstage/types@1.2.0
  - @backstage/plugin-permission-common@0.8.3-next.0
  - @backstage/plugin-search-common@1.2.16-next.0

## 0.5.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-auth-node@0.5.5-next.1
  - @backstage/plugin-catalog-backend@1.29.0-next.1
  - @backstage/backend-defaults@0.6.0-next.1
  - @backstage/plugin-events-backend@0.4.0-next.1
  - @backstage/plugin-scaffolder-node@0.6.2-next.1
  - @backstage/plugin-search-backend-node@1.3.6-next.1
  - @backstage/backend-app-api@1.1.0-next.1
  - @backstage/config-loader@1.9.3-next.0
  - @backstage/backend-plugin-api@1.1.0-next.1
  - @backstage/plugin-permission-node@0.8.6-next.1
  - @backstage/cli-common@0.1.15
  - @backstage/cli-node@0.2.11-next.0
  - @backstage/config@1.3.0
  - @backstage/errors@1.2.5
  - @backstage/types@1.2.0
  - @backstage/plugin-app-node@0.1.28-next.1
  - @backstage/plugin-events-node@0.4.6-next.1
  - @backstage/plugin-permission-common@0.8.2
  - @backstage/plugin-search-common@1.2.15

## 0.5.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-defaults@0.6.0-next.0
  - @backstage/backend-plugin-api@1.0.3-next.0
  - @backstage/backend-app-api@1.0.3-next.0
  - @backstage/plugin-catalog-backend@1.28.1-next.0
  - @backstage/plugin-events-node@0.4.6-next.0
  - @backstage/plugin-scaffolder-node@0.6.1-next.0
  - @backstage/cli-node@0.2.11-next.0
  - @backstage/plugin-auth-node@0.5.5-next.0
  - @backstage/plugin-events-backend@0.3.17-next.0
  - @backstage/cli-common@0.1.15
  - @backstage/config@1.3.0
  - @backstage/config-loader@1.9.2
  - @backstage/errors@1.2.5
  - @backstage/types@1.2.0
  - @backstage/plugin-app-node@0.1.28-next.0
  - @backstage/plugin-permission-common@0.8.2
  - @backstage/plugin-permission-node@0.8.6-next.0
  - @backstage/plugin-search-backend-node@1.3.6-next.0
  - @backstage/plugin-search-common@1.2.15

## 0.5.0

### Minor Changes

- e939cd7: **BREAKING** The `dynamicPluginsFeatureLoader` options related to the root logger behavior (`transports`, `level`, `format`) are now gathered under a single `logger` option which is a function taking an optional `Config` argument and returning the logger options.

  This breaking change is required for 2 reasons:

  - it's totally possible that the current `Config` would be required to provide the logger options,
  - the logger-related options should be gathered under a common `logger` option because, when the root auditing service is introduced, distinct but similarly-named options would be required for the auditor as well.

### Patch Changes

- 1aeec12: Enhance the `CommonJSModuleLoader` to add support for `resolvePackagePath` calls from backend dynamic plugins, with customizable package resolution, and make the `CommonJSModuleLoader` public API.
  Fixing this backend dynamic plugin limitation related to `resolvePackagePath` is important for backend dynamic plugins which use the database, since database migration scripts systematically use `resolvePackagePath`.
- 8593dfa: Improve the way alpha packages are supported when loading dynamic backend plugins.
  The `ScannedPluginPackage` descriptor of dynamic backend plugins loaded from their alpha `package.json` now contain both the main package manifest and the alpha manifest. Previously it used to contain only the content of the alpha `package.json`, which is nearly empty.
  This will make it easier to use or display metadata of loaded dynamic backend plugins, which is contained in the main manifest.
- Updated dependencies
  - @backstage/config@1.3.0
  - @backstage/plugin-events-node@0.4.5
  - @backstage/backend-defaults@0.5.3
  - @backstage/types@1.2.0
  - @backstage/plugin-catalog-backend@1.28.0
  - @backstage/plugin-events-backend@0.3.16
  - @backstage/config-loader@1.9.2
  - @backstage/plugin-auth-node@0.5.4
  - @backstage/backend-plugin-api@1.0.2
  - @backstage/plugin-search-backend-node@1.3.5
  - @backstage/plugin-permission-common@0.8.2
  - @backstage/backend-app-api@1.0.2
  - @backstage/cli-common@0.1.15
  - @backstage/plugin-scaffolder-node@0.6.0
  - @backstage/cli-node@0.2.10
  - @backstage/errors@1.2.5
  - @backstage/plugin-app-node@0.1.27
  - @backstage/plugin-permission-node@0.8.5
  - @backstage/plugin-search-common@1.2.15

## 0.5.0-next.3

### Patch Changes

- Updated dependencies
  - @backstage/plugin-events-node@0.4.5-next.3
  - @backstage/plugin-events-backend@0.3.16-next.3
  - @backstage/plugin-catalog-backend@1.28.0-next.3
  - @backstage/backend-defaults@0.5.3-next.3
  - @backstage/backend-app-api@1.0.2-next.2
  - @backstage/backend-plugin-api@1.0.2-next.2
  - @backstage/cli-common@0.1.15-next.0
  - @backstage/cli-node@0.2.10-next.0
  - @backstage/config@1.2.0
  - @backstage/config-loader@1.9.2-next.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-app-node@0.1.27-next.2
  - @backstage/plugin-auth-node@0.5.4-next.2
  - @backstage/plugin-permission-common@0.8.1
  - @backstage/plugin-permission-node@0.8.5-next.2
  - @backstage/plugin-scaffolder-node@0.5.1-next.3
  - @backstage/plugin-search-backend-node@1.3.5-next.3
  - @backstage/plugin-search-common@1.2.14

## 0.5.0-next.2

### Minor Changes

- e939cd7: **BREAKING** The `dynamicPluginsFeatureLoader` options related to the root logger behavior (`transports`, `level`, `format`) are now gathered under a single `logger` option which is a function taking an optional `Config` argument and returning the logger options.

  This breaking change is required for 2 reasons:

  - it's totally possible that the current `Config` would be required to provide the logger options,
  - the logger-related options should be gathered under a common `logger` option because, when the root auditing service is introduced, distinct but similarly-named options would be required for the auditor as well.

### Patch Changes

- 1aeec12: Enhance the `CommonJSModuleLoader` to add support for `resolvePackagePath` calls from backend dynamic plugins, with customizable package resolution, and make the `CommonJSModuleLoader` public API.
  Fixing this backend dynamic plugin limitation related to `resolvePackagePath` is important for backend dynamic plugins which use the database, since database migration scripts systematically use `resolvePackagePath`.
- Updated dependencies
  - @backstage/plugin-catalog-backend@1.28.0-next.2
  - @backstage/backend-defaults@0.5.3-next.2
  - @backstage/plugin-events-backend@0.3.16-next.2
  - @backstage/plugin-events-node@0.4.5-next.2
  - @backstage/plugin-auth-node@0.5.4-next.2
  - @backstage/backend-app-api@1.0.2-next.2
  - @backstage/backend-plugin-api@1.0.2-next.2
  - @backstage/cli-common@0.1.15-next.0
  - @backstage/cli-node@0.2.10-next.0
  - @backstage/config@1.2.0
  - @backstage/config-loader@1.9.2-next.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-app-node@0.1.27-next.2
  - @backstage/plugin-permission-common@0.8.1
  - @backstage/plugin-permission-node@0.8.5-next.2
  - @backstage/plugin-scaffolder-node@0.5.1-next.2
  - @backstage/plugin-search-backend-node@1.3.5-next.2
  - @backstage/plugin-search-common@1.2.14

## 0.4.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.1.15-next.0
  - @backstage/backend-app-api@1.0.2-next.1
  - @backstage/backend-defaults@0.5.3-next.1
  - @backstage/backend-plugin-api@1.0.2-next.1
  - @backstage/cli-node@0.2.10-next.0
  - @backstage/config@1.2.0
  - @backstage/config-loader@1.9.2-next.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-app-node@0.1.27-next.1
  - @backstage/plugin-auth-node@0.5.4-next.1
  - @backstage/plugin-catalog-backend@1.27.2-next.1
  - @backstage/plugin-events-backend@0.3.16-next.1
  - @backstage/plugin-events-node@0.4.4-next.1
  - @backstage/plugin-permission-common@0.8.1
  - @backstage/plugin-permission-node@0.8.5-next.1
  - @backstage/plugin-scaffolder-node@0.5.1-next.1
  - @backstage/plugin-search-backend-node@1.3.5-next.1
  - @backstage/plugin-search-common@1.2.14

## 0.4.4-next.0

### Patch Changes

- 8593dfa: Improve the way alpha packages are supported when loading dynamic backend plugins.
  The `ScannedPluginPackage` descriptor of dynamic backend plugins loaded from their alpha `package.json` now contain both the main package manifest and the alpha manifest. Previously it used to contain only the content of the alpha `package.json`, which is nearly empty.
  This will make it easier to use or display metadata of loaded dynamic backend plugins, which is contained in the main manifest.
- Updated dependencies
  - @backstage/plugin-events-node@0.4.3-next.0
  - @backstage/plugin-events-backend@0.3.15-next.0
  - @backstage/plugin-auth-node@0.5.4-next.0
  - @backstage/backend-defaults@0.5.3-next.0
  - @backstage/backend-app-api@1.0.2-next.0
  - @backstage/backend-plugin-api@1.0.2-next.0
  - @backstage/cli-common@0.1.14
  - @backstage/cli-node@0.2.9
  - @backstage/config@1.2.0
  - @backstage/config-loader@1.9.1
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-app-node@0.1.27-next.0
  - @backstage/plugin-catalog-backend@1.27.2-next.0
  - @backstage/plugin-permission-common@0.8.1
  - @backstage/plugin-permission-node@0.8.5-next.0
  - @backstage/plugin-scaffolder-node@0.5.1-next.0
  - @backstage/plugin-search-backend-node@1.3.5-next.0
  - @backstage/plugin-search-common@1.2.14

## 0.4.2

### Patch Changes

- d18d494: Enhance and simplify the activation of the dynamic plugins feature:

  - The dynamic plugins service (which implements the `DynamicPluginsProvider`) is restored, since it is required for plugins to depend on it in order to get the details of loaded dynamic plugins (possibly with loading errors to be surfaced in some UI).
  - A new all-in-one feature loader (`dynamicPluginsFeatureLoader`) is provided that allows a 1-liner activation of both the dynamic features and additional services or plugins required to have the dynamic plugins work correctly with dynamic plugins config schemas. Previous service factories or feature loaders are deprecated.

- e6c0550: Enhance the API of the `DynamicPluginProvider` (available as a service) to:

  - expose the new `getScannedPackage()` method that returns the `ScannedPluginPackage` from which a given plugin has been loaded,
  - add an optional `includeFailed` argument in the plugins list retrieval methods, to include the plugins that could be successfully loaded (`false` by default).

- 4c89e47: Allow passing an async module loader in the `DynamicPluginsFeatureLoaderOptions`.
- 094eaa3: Remove references to in-repo backend-common
- 2f88f88: Updated backend installation instructions.
- Updated dependencies
  - @backstage/backend-defaults@0.5.1
  - @backstage/cli-node@0.2.9
  - @backstage/backend-app-api@1.0.1
  - @backstage/plugin-scaffolder-node@0.5.0
  - @backstage/plugin-auth-node@0.5.3
  - @backstage/plugin-search-backend-node@1.3.3
  - @backstage/plugin-catalog-backend@1.27.0
  - @backstage/plugin-permission-node@0.8.4
  - @backstage/plugin-events-backend@0.3.13
  - @backstage/plugin-events-node@0.4.1
  - @backstage/backend-plugin-api@1.0.1
  - @backstage/cli-common@0.1.14
  - @backstage/config@1.2.0
  - @backstage/config-loader@1.9.1
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-app-node@0.1.26
  - @backstage/plugin-permission-common@0.8.1
  - @backstage/plugin-search-common@1.2.14

## 0.4.2-next.2

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.2.9-next.0
  - @backstage/backend-app-api@1.0.1-next.1
  - @backstage/backend-defaults@0.5.1-next.2
  - @backstage/plugin-auth-node@0.5.3-next.1
  - @backstage/plugin-catalog-backend@1.26.2-next.2
  - @backstage/plugin-scaffolder-node@0.5.0-next.2
  - @backstage/backend-plugin-api@1.0.1-next.1
  - @backstage/cli-common@0.1.14
  - @backstage/config@1.2.0
  - @backstage/config-loader@1.9.1
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-app-node@0.1.26-next.1
  - @backstage/plugin-events-backend@0.3.13-next.1
  - @backstage/plugin-events-node@0.4.1-next.1
  - @backstage/plugin-permission-common@0.8.1
  - @backstage/plugin-permission-node@0.8.4-next.1
  - @backstage/plugin-search-backend-node@1.3.3-next.2
  - @backstage/plugin-search-common@1.2.14

## 0.4.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-backend@1.26.2-next.1
  - @backstage/backend-defaults@0.5.1-next.1
  - @backstage/backend-app-api@1.0.1-next.0
  - @backstage/backend-plugin-api@1.0.1-next.0
  - @backstage/cli-common@0.1.14
  - @backstage/cli-node@0.2.8
  - @backstage/config@1.2.0
  - @backstage/config-loader@1.9.1
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-app-node@0.1.26-next.0
  - @backstage/plugin-auth-node@0.5.3-next.0
  - @backstage/plugin-events-backend@0.3.13-next.0
  - @backstage/plugin-events-node@0.4.1-next.0
  - @backstage/plugin-permission-common@0.8.1
  - @backstage/plugin-permission-node@0.8.4-next.0
  - @backstage/plugin-scaffolder-node@0.5.0-next.1
  - @backstage/plugin-search-backend-node@1.3.3-next.1
  - @backstage/plugin-search-common@1.2.14

## 0.4.1-next.0

### Patch Changes

- 094eaa3: Remove references to in-repo backend-common
- 2f88f88: Updated backend installation instructions.
- Updated dependencies
  - @backstage/plugin-scaffolder-node@0.5.0-next.0
  - @backstage/plugin-search-backend-node@1.3.3-next.0
  - @backstage/backend-defaults@0.5.1-next.0
  - @backstage/backend-app-api@1.0.1-next.0
  - @backstage/plugin-catalog-backend@1.26.1-next.0
  - @backstage/plugin-permission-node@0.8.4-next.0
  - @backstage/plugin-events-backend@0.3.13-next.0
  - @backstage/plugin-events-node@0.4.1-next.0
  - @backstage/plugin-auth-node@0.5.3-next.0
  - @backstage/backend-plugin-api@1.0.1-next.0
  - @backstage/cli-common@0.1.14
  - @backstage/cli-node@0.2.8
  - @backstage/config@1.2.0
  - @backstage/config-loader@1.9.1
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-app-node@0.1.26-next.0
  - @backstage/plugin-permission-common@0.8.1
  - @backstage/plugin-search-common@1.2.14

## 0.4.0

### Minor Changes

- 9080f57: **BREAKING**: `dynamicPluginsServiceFactory` is no longer callable as a function. If you need to provide options to make a custom factory, use `dynamicPluginsSchemasServiceFactoryWithOptions` instead.

### Patch Changes

- cd38da8: Deprecate the `dynamicPluginsServiceRef`, `dynamicPluginsServiceFactory` and `dynamicPluginsServiceFactoryWithOptions` in favor of using the `dynamicPluginsFeatureDiscoveryLoader` to discover dynamic features in a new backend system.

  See usage examples below:

  Example using the `dynamicPluginsFeatureDiscoveryLoader` loader in a backend instance:

  ```ts
  import { createBackend } from '@backstage/backend-defaults';
  import { dynamicPluginsFeatureDiscoveryLoader } from '@backstage/backend-dynamic-feature-service';
  //...

  const backend = createBackend();
  backend.add(dynamicPluginsFeatureDiscoveryLoader);
  //...
  backend.start();
  ```

  Passing options to the `dynamicPluginsFeatureDiscoveryLoader` loader in a backend instance:

  ```ts
  import { createBackend } from '@backstage/backend-defaults';
  import { dynamicPluginsFeatureDiscoveryLoader } from '@backstage/backend-dynamic-feature-service';
  import { myCustomModuleLoader } from './myCustomModuleLoader';
  //...

  const backend = createBackend();
  backend.add(
    dynamicPluginsFeatureDiscoveryLoader({
      moduleLoader: myCustomModuleLoader,
    }),
  );
  //...
  backend.start();
  ```

- e27f889: Relax type check for a plugin's default export to also accept a BackendFeature defined as a function instead of an object
- d425fc4: Modules, plugins, and services are now `BackendFeature`, not a function that returns a feature.
- Updated dependencies
  - @backstage/backend-defaults@0.5.0
  - @backstage/backend-common@0.25.0
  - @backstage/backend-app-api@1.0.0
  - @backstage/backend-plugin-api@1.0.0
  - @backstage/plugin-auth-node@0.5.2
  - @backstage/plugin-catalog-backend@1.26.0
  - @backstage/plugin-app-node@0.1.25
  - @backstage/cli-node@0.2.8
  - @backstage/plugin-permission-node@0.8.3
  - @backstage/plugin-events-backend@0.3.12
  - @backstage/config-loader@1.9.1
  - @backstage/plugin-events-node@0.4.0
  - @backstage/cli-common@0.1.14
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-permission-common@0.8.1
  - @backstage/plugin-scaffolder-node@0.4.11
  - @backstage/plugin-search-backend-node@1.3.2
  - @backstage/plugin-search-common@1.2.14

## 0.4.0-next.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-app-api@1.0.0-next.2
  - @backstage/backend-common@0.25.0-next.2
  - @backstage/backend-defaults@0.5.0-next.2
  - @backstage/plugin-auth-node@0.5.2-next.2
  - @backstage/backend-plugin-api@1.0.0-next.2
  - @backstage/cli-node@0.2.8-next.0
  - @backstage/plugin-catalog-backend@1.26.0-next.2
  - @backstage/config-loader@1.9.1-next.0
  - @backstage/plugin-events-backend@0.3.12-next.2
  - @backstage/plugin-permission-node@0.8.3-next.2
  - @backstage/cli-common@0.1.14
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-app-node@0.1.25-next.2
  - @backstage/plugin-events-node@0.4.0-next.2
  - @backstage/plugin-permission-common@0.8.1
  - @backstage/plugin-scaffolder-node@0.4.11-next.2
  - @backstage/plugin-search-backend-node@1.3.2-next.2
  - @backstage/plugin-search-common@1.2.14

## 0.4.0-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-defaults@0.5.0-next.1
  - @backstage/backend-common@0.25.0-next.1
  - @backstage/plugin-auth-node@0.5.2-next.1
  - @backstage/backend-app-api@0.10.0-next.1
  - @backstage/plugin-catalog-backend@1.25.3-next.1
  - @backstage/backend-plugin-api@0.9.0-next.1
  - @backstage/cli-common@0.1.14
  - @backstage/cli-node@0.2.7
  - @backstage/config@1.2.0
  - @backstage/config-loader@1.9.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-app-node@0.1.25-next.1
  - @backstage/plugin-events-backend@0.3.12-next.1
  - @backstage/plugin-events-node@0.4.0-next.1
  - @backstage/plugin-permission-common@0.8.1
  - @backstage/plugin-permission-node@0.8.3-next.1
  - @backstage/plugin-scaffolder-node@0.4.11-next.1
  - @backstage/plugin-search-backend-node@1.3.2-next.1
  - @backstage/plugin-search-common@1.2.14

## 0.4.0-next.0

### Minor Changes

- 9080f57: **BREAKING**: `dynamicPluginsServiceFactory` is no longer callable as a function. If you need to provide options to make a custom factory, use `dynamicPluginsSchemasServiceFactoryWithOptions` instead.

### Patch Changes

- cd38da8: Deprecate the `dynamicPluginsServiceRef`, `dynamicPluginsServiceFactory` and `dynamicPluginsServiceFactoryWithOptions` in favor of using the `dynamicPluginsFeatureDiscoveryLoader` to discover dynamic features in a new backend system.

  See usage examples below:

  Example using the `dynamicPluginsFeatureDiscoveryLoader` loader in a backend instance:

  ```ts
  import { createBackend } from '@backstage/backend-defaults';
  import { dynamicPluginsFeatureDiscoveryLoader } from '@backstage/backend-dynamic-feature-service';
  //...

  const backend = createBackend();
  backend.add(dynamicPluginsFeatureDiscoveryLoader);
  //...
  backend.start();
  ```

  Passing options to the `dynamicPluginsFeatureDiscoveryLoader` loader in a backend instance:

  ```ts
  import { createBackend } from '@backstage/backend-defaults';
  import { dynamicPluginsFeatureDiscoveryLoader } from '@backstage/backend-dynamic-feature-service';
  import { myCustomModuleLoader } from './myCustomModuleLoader';
  //...

  const backend = createBackend();
  backend.add(
    dynamicPluginsFeatureDiscoveryLoader({
      moduleLoader: myCustomModuleLoader,
    }),
  );
  //...
  backend.start();
  ```

- e27f889: Relax type check for a plugin's default export to also accept a BackendFeature defined as a function instead of an object
- d425fc4: Modules, plugins, and services are now `BackendFeature`, not a function that returns a feature.
- Updated dependencies
  - @backstage/backend-app-api@0.10.0-next.0
  - @backstage/backend-plugin-api@0.9.0-next.0
  - @backstage/plugin-app-node@0.1.25-next.0
  - @backstage/backend-defaults@0.5.0-next.0
  - @backstage/plugin-permission-node@0.8.3-next.0
  - @backstage/backend-common@0.25.0-next.0
  - @backstage/plugin-catalog-backend@1.25.3-next.0
  - @backstage/plugin-events-backend@0.3.12-next.0
  - @backstage/plugin-events-node@0.4.0-next.0
  - @backstage/plugin-auth-node@0.5.2-next.0
  - @backstage/plugin-scaffolder-node@0.4.11-next.0
  - @backstage/plugin-search-backend-node@1.3.2-next.0
  - @backstage/cli-common@0.1.14
  - @backstage/cli-node@0.2.7
  - @backstage/config@1.2.0
  - @backstage/config-loader@1.9.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-permission-common@0.8.1
  - @backstage/plugin-search-common@1.2.14

## 0.3.0

### Minor Changes

- fc24d9e: Stop using `@backstage/backend-tasks` as it will be deleted in near future.

### Patch Changes

- 389f5a4: Update deprecated url-reader-related imports.
- b63d378: Update internal imports
- Updated dependencies
  - @backstage/backend-defaults@0.4.2
  - @backstage/backend-app-api@0.9.0
  - @backstage/backend-plugin-api@0.8.0
  - @backstage/backend-common@0.24.0
  - @backstage/plugin-catalog-backend@1.25.0
  - @backstage/plugin-search-backend-node@1.3.0
  - @backstage/plugin-scaffolder-node@0.4.9
  - @backstage/plugin-permission-common@0.8.1
  - @backstage/config-loader@1.9.0
  - @backstage/plugin-auth-node@0.5.0
  - @backstage/plugin-permission-node@0.8.1
  - @backstage/plugin-search-common@1.2.14
  - @backstage/cli-common@0.1.14
  - @backstage/cli-node@0.2.7
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-app-node@0.1.23
  - @backstage/plugin-events-backend@0.3.10
  - @backstage/plugin-events-node@0.3.9

## 0.2.16-next.3

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.8.0-next.3
  - @backstage/backend-common@0.23.4-next.3
  - @backstage/backend-app-api@0.8.1-next.3
  - @backstage/backend-tasks@0.5.28-next.3
  - @backstage/cli-common@0.1.14
  - @backstage/cli-node@0.2.7
  - @backstage/config@1.2.0
  - @backstage/config-loader@1.9.0-next.2
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-app-node@0.1.23-next.3
  - @backstage/plugin-auth-node@0.5.0-next.3
  - @backstage/plugin-catalog-backend@1.24.1-next.3
  - @backstage/plugin-events-backend@0.3.10-next.3
  - @backstage/plugin-events-node@0.3.9-next.3
  - @backstage/plugin-permission-common@0.8.1-next.1
  - @backstage/plugin-permission-node@0.8.1-next.3
  - @backstage/plugin-scaffolder-node@0.4.9-next.3
  - @backstage/plugin-search-backend-node@1.2.28-next.3
  - @backstage/plugin-search-common@1.2.14-next.1

## 0.2.16-next.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.8.0-next.2
  - @backstage/backend-app-api@0.8.1-next.2
  - @backstage/plugin-scaffolder-node@0.4.9-next.2
  - @backstage/plugin-permission-common@0.8.1-next.1
  - @backstage/backend-common@0.23.4-next.2
  - @backstage/plugin-catalog-backend@1.24.1-next.2
  - @backstage/config-loader@1.9.0-next.2
  - @backstage/plugin-auth-node@0.5.0-next.2
  - @backstage/plugin-permission-node@0.8.1-next.2
  - @backstage/plugin-search-backend-node@1.2.28-next.2
  - @backstage/plugin-search-common@1.2.14-next.1
  - @backstage/backend-tasks@0.5.28-next.2
  - @backstage/plugin-app-node@0.1.23-next.2
  - @backstage/plugin-events-backend@0.3.10-next.2
  - @backstage/plugin-events-node@0.3.9-next.2
  - @backstage/cli-node@0.2.7
  - @backstage/cli-common@0.1.14
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1

## 0.2.16-next.1

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.9.0-next.1
  - @backstage/plugin-permission-common@0.8.1-next.0
  - @backstage/plugin-catalog-backend@1.24.1-next.1
  - @backstage/plugin-permission-node@0.8.1-next.1
  - @backstage/backend-plugin-api@0.7.1-next.1
  - @backstage/backend-app-api@0.8.1-next.1
  - @backstage/backend-common@0.23.4-next.1
  - @backstage/plugin-app-node@0.1.23-next.1
  - @backstage/plugin-search-backend-node@1.2.28-next.1
  - @backstage/plugin-search-common@1.2.14-next.0
  - @backstage/backend-tasks@0.5.28-next.1
  - @backstage/cli-common@0.1.14
  - @backstage/cli-node@0.2.7
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-auth-node@0.4.18-next.1
  - @backstage/plugin-events-backend@0.3.10-next.1
  - @backstage/plugin-events-node@0.3.9-next.1
  - @backstage/plugin-scaffolder-node@0.4.9-next.1

## 0.2.16-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-common@0.23.4-next.0
  - @backstage/plugin-catalog-backend@1.24.1-next.0
  - @backstage/config-loader@1.8.2-next.0
  - @backstage/backend-app-api@0.8.1-next.0
  - @backstage/backend-plugin-api@0.7.1-next.0
  - @backstage/backend-tasks@0.5.28-next.0
  - @backstage/cli-common@0.1.14
  - @backstage/cli-node@0.2.7
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-app-node@0.1.23-next.0
  - @backstage/plugin-auth-node@0.4.18-next.0
  - @backstage/plugin-events-backend@0.3.10-next.0
  - @backstage/plugin-events-node@0.3.9-next.0
  - @backstage/plugin-permission-common@0.8.0
  - @backstage/plugin-permission-node@0.8.1-next.0
  - @backstage/plugin-scaffolder-node@0.4.9-next.0
  - @backstage/plugin-search-backend-node@1.2.28-next.0
  - @backstage/plugin-search-common@1.2.13

## 0.2.15

### Patch Changes

- b05e1e1: Service factories exported by this package have been updated to use the new service factory format that doesn't use a callback.
- Updated dependencies
  - @backstage/backend-plugin-api@0.7.0
  - @backstage/backend-app-api@0.8.0
  - @backstage/backend-common@0.23.3
  - @backstage/cli-node@0.2.7
  - @backstage/backend-tasks@0.5.27
  - @backstage/plugin-permission-common@0.8.0
  - @backstage/plugin-permission-node@0.8.0
  - @backstage/plugin-scaffolder-node@0.4.8
  - @backstage/plugin-events-node@0.3.8
  - @backstage/plugin-auth-node@0.4.17
  - @backstage/plugin-catalog-backend@1.24.0
  - @backstage/plugin-app-node@0.1.22
  - @backstage/plugin-events-backend@0.3.9
  - @backstage/plugin-search-backend-node@1.2.27
  - @backstage/config-loader@1.8.1
  - @backstage/plugin-search-common@1.2.13
  - @backstage/cli-common@0.1.14
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1

## 0.2.15-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-backend@1.24.0-next.1
  - @backstage/backend-common@0.23.3-next.1
  - @backstage/backend-app-api@0.7.10-next.1
  - @backstage/backend-plugin-api@0.6.22-next.1
  - @backstage/backend-tasks@0.5.27-next.1
  - @backstage/cli-common@0.1.14
  - @backstage/cli-node@0.2.6
  - @backstage/config@1.2.0
  - @backstage/config-loader@1.8.1
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-app-node@0.1.22-next.1
  - @backstage/plugin-auth-node@0.4.17-next.1
  - @backstage/plugin-events-backend@0.3.9-next.1
  - @backstage/plugin-events-node@0.3.8-next.1
  - @backstage/plugin-permission-common@0.7.14
  - @backstage/plugin-permission-node@0.7.33-next.1
  - @backstage/plugin-scaffolder-node@0.4.8-next.1
  - @backstage/plugin-search-backend-node@1.2.27-next.1
  - @backstage/plugin-search-common@1.2.12

## 0.2.14-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.21-next.0
  - @backstage/backend-common@0.23.2-next.0
  - @backstage/backend-tasks@0.5.26-next.0
  - @backstage/plugin-scaffolder-node@0.4.7-next.0
  - @backstage/backend-app-api@0.7.9-next.0
  - @backstage/plugin-app-node@0.1.21-next.0
  - @backstage/plugin-auth-node@0.4.16-next.0
  - @backstage/plugin-catalog-backend@1.23.2-next.0
  - @backstage/plugin-events-backend@0.3.8-next.0
  - @backstage/plugin-events-node@0.3.7-next.0
  - @backstage/plugin-permission-node@0.7.32-next.0
  - @backstage/plugin-search-backend-node@1.2.26-next.0
  - @backstage/cli-common@0.1.14
  - @backstage/cli-node@0.2.6
  - @backstage/config@1.2.0
  - @backstage/config-loader@1.8.1
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-permission-common@0.7.14
  - @backstage/plugin-search-common@1.2.12

## 0.2.11

### Patch Changes

- 78a0b08: Internal refactor to handle `BackendFeature` contract change.
- Updated dependencies
  - @backstage/cli-node@0.2.6
  - @backstage/backend-app-api@0.7.6
  - @backstage/backend-common@0.23.0
  - @backstage/backend-plugin-api@0.6.19
  - @backstage/backend-tasks@0.5.24
  - @backstage/plugin-auth-node@0.4.14
  - @backstage/plugin-catalog-backend@1.23.0
  - @backstage/plugin-events-backend@0.3.6
  - @backstage/plugin-search-backend-node@1.2.24
  - @backstage/plugin-events-node@0.3.5
  - @backstage/plugin-permission-node@0.7.30
  - @backstage/plugin-permission-common@0.7.14
  - @backstage/plugin-scaffolder-node@0.4.5
  - @backstage/plugin-search-common@1.2.12
  - @backstage/plugin-app-node@0.1.19
  - @backstage/cli-common@0.1.14
  - @backstage/config-loader@1.8.1
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1

## 0.2.11-next.3

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.2.6-next.2
  - @backstage/backend-plugin-api@0.6.19-next.3
  - @backstage/plugin-auth-node@0.4.14-next.3
  - @backstage/plugin-search-backend-node@1.2.24-next.3
  - @backstage/plugin-permission-common@0.7.14-next.0
  - @backstage/plugin-catalog-backend@1.23.0-next.3
  - @backstage/plugin-permission-node@0.7.30-next.3
  - @backstage/plugin-scaffolder-node@0.4.5-next.3
  - @backstage/plugin-events-backend@0.3.6-next.3
  - @backstage/plugin-search-common@1.2.12-next.0
  - @backstage/plugin-events-node@0.3.5-next.2
  - @backstage/plugin-app-node@0.1.19-next.2
  - @backstage/cli-common@0.1.14-next.0
  - @backstage/backend-tasks@0.5.24-next.3
  - @backstage/backend-common@0.23.0-next.3
  - @backstage/backend-app-api@0.7.6-next.3
  - @backstage/config-loader@1.8.1-next.0
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1

## 0.2.11-next.2

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.2.6-next.1
  - @backstage/backend-plugin-api@0.6.19-next.2
  - @backstage/backend-common@0.23.0-next.2
  - @backstage/plugin-permission-node@0.7.30-next.2
  - @backstage/backend-app-api@0.7.6-next.2
  - @backstage/backend-tasks@0.5.24-next.2
  - @backstage/plugin-app-node@0.1.19-next.1
  - @backstage/plugin-auth-node@0.4.14-next.2
  - @backstage/plugin-catalog-backend@1.23.0-next.2
  - @backstage/plugin-events-backend@0.3.6-next.2
  - @backstage/plugin-events-node@0.3.5-next.1
  - @backstage/plugin-scaffolder-node@0.4.5-next.2
  - @backstage/plugin-search-backend-node@1.2.24-next.2
  - @backstage/config-loader@1.8.0
  - @backstage/cli-common@0.1.13
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-permission-common@0.7.13
  - @backstage/plugin-search-common@1.2.11

## 0.2.11-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-app-api@0.7.6-next.1
  - @backstage/backend-tasks@0.5.24-next.1
  - @backstage/backend-plugin-api@0.6.19-next.1
  - @backstage/plugin-permission-node@0.7.30-next.1
  - @backstage/backend-common@0.23.0-next.1
  - @backstage/plugin-catalog-backend@1.23.0-next.1
  - @backstage/cli-node@0.2.6-next.0
  - @backstage/config-loader@1.8.0
  - @backstage/plugin-auth-node@0.4.14-next.1
  - @backstage/plugin-events-backend@0.3.6-next.1
  - @backstage/plugin-events-node@0.3.5-next.0
  - @backstage/plugin-scaffolder-node@0.4.5-next.1
  - @backstage/plugin-search-backend-node@1.2.24-next.1

## 0.2.11-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-app-api@0.7.6-next.0
  - @backstage/cli-node@0.2.6-next.0
  - @backstage/backend-tasks@0.5.24-next.0
  - @backstage/backend-common@0.22.1-next.0
  - @backstage/plugin-catalog-backend@1.23.0-next.0
  - @backstage/plugin-search-backend-node@1.2.24-next.0
  - @backstage/plugin-events-node@0.3.5-next.0
  - @backstage/backend-plugin-api@0.6.19-next.0
  - @backstage/plugin-auth-node@0.4.14-next.0
  - @backstage/plugin-events-backend@0.3.6-next.0
  - @backstage/plugin-permission-node@0.7.30-next.0
  - @backstage/plugin-scaffolder-node@0.4.5-next.0
  - @backstage/plugin-app-node@0.1.19-next.0
  - @backstage/config-loader@1.8.0
  - @backstage/cli-common@0.1.13
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-permission-common@0.7.13
  - @backstage/plugin-search-common@1.2.11

## 0.2.10

### Patch Changes

- b192752: Updated `README.md` to point to `packages/backend` instead of `packages/backend-next`.
- d229dc4: Move path utilities from `backend-common` to the `backend-plugin-api` package.
- b611fd0: Updates the `scanRoot` method in the `PluginScanner` class to specifically ignore the `lost+found` directory, which is a system-generated directory used for file recovery on Unix-like systems. Skipping this directory avoids unnecessary errors.
- Updated dependencies
  - @backstage/plugin-catalog-backend@1.22.0
  - @backstage/backend-app-api@0.7.3
  - @backstage/backend-common@0.22.0
  - @backstage/backend-plugin-api@0.6.18
  - @backstage/plugin-scaffolder-node@0.4.4
  - @backstage/backend-tasks@0.5.23
  - @backstage/plugin-search-backend-node@1.2.22
  - @backstage/plugin-events-node@0.3.4
  - @backstage/plugin-auth-node@0.4.13
  - @backstage/plugin-app-node@0.1.18
  - @backstage/plugin-events-backend@0.3.5
  - @backstage/plugin-permission-node@0.7.29

## 0.2.10-next.2

### Patch Changes

- b192752: Updated `README.md` to point to `packages/backend` instead of `packages/backend-next`.
- Updated dependencies
  - @backstage/plugin-catalog-backend@1.22.0-next.2
  - @backstage/backend-common@0.22.0-next.2
  - @backstage/plugin-scaffolder-node@0.4.4-next.2
  - @backstage/plugin-events-node@0.3.4-next.2

## 0.2.10-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-app-api@0.7.2-next.1
  - @backstage/backend-common@0.22.0-next.1
  - @backstage/plugin-catalog-backend@1.22.0-next.1
  - @backstage/plugin-scaffolder-node@0.4.4-next.1
  - @backstage/backend-tasks@0.5.23-next.1
  - @backstage/plugin-auth-node@0.4.13-next.1
  - @backstage/plugin-events-backend@0.3.5-next.1
  - @backstage/plugin-events-node@0.3.4-next.1
  - @backstage/plugin-permission-node@0.7.29-next.1
  - @backstage/plugin-search-backend-node@1.2.22-next.1
  - @backstage/cli-node@0.2.5
  - @backstage/config-loader@1.8.0
  - @backstage/backend-plugin-api@0.6.18-next.1
  - @backstage/plugin-app-node@0.1.18-next.1

## 0.2.10-next.0

### Patch Changes

- b611fd0: Updates the `scanRoot` method in the `PluginScanner` class to specifically ignore the `lost+found` directory, which is a system-generated directory used for file recovery on Unix-like systems. Skipping this directory avoids unnecessary errors.
- Updated dependencies
  - @backstage/plugin-catalog-backend@1.22.0-next.0
  - @backstage/backend-app-api@0.7.1-next.0
  - @backstage/plugin-search-backend-node@1.2.22-next.0
  - @backstage/plugin-auth-node@0.4.13-next.0
  - @backstage/backend-common@0.21.8-next.0
  - @backstage/backend-plugin-api@0.6.18-next.0
  - @backstage/plugin-scaffolder-node@0.4.4-next.0
  - @backstage/backend-tasks@0.5.23-next.0
  - @backstage/cli-common@0.1.13
  - @backstage/cli-node@0.2.5
  - @backstage/config@1.2.0
  - @backstage/config-loader@1.8.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-app-node@0.1.18-next.0
  - @backstage/plugin-events-backend@0.3.5-next.0
  - @backstage/plugin-events-node@0.3.4-next.0
  - @backstage/plugin-permission-common@0.7.13
  - @backstage/plugin-permission-node@0.7.29-next.0
  - @backstage/plugin-search-common@1.2.11

## 0.2.9

### Patch Changes

- 82ff03e: Use `PackageRole` type explicitly
- Updated dependencies
  - @backstage/backend-common@0.21.7
  - @backstage/config-loader@1.8.0
  - @backstage/backend-app-api@0.7.0
  - @backstage/plugin-permission-node@0.7.28
  - @backstage/plugin-catalog-backend@1.21.1
  - @backstage/plugin-events-backend@0.3.4
  - @backstage/backend-plugin-api@0.6.17
  - @backstage/plugin-search-backend-node@1.2.21
  - @backstage/backend-tasks@0.5.22
  - @backstage/plugin-auth-node@0.4.12
  - @backstage/cli-node@0.2.5
  - @backstage/plugin-events-node@0.3.3
  - @backstage/plugin-scaffolder-node@0.4.3
  - @backstage/plugin-app-node@0.1.17
  - @backstage/cli-common@0.1.13
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-permission-common@0.7.13
  - @backstage/plugin-search-common@1.2.11

## 0.2.9-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-common@0.21.7-next.1
  - @backstage/backend-app-api@0.7.0-next.1
  - @backstage/plugin-events-backend@0.3.4-next.1
  - @backstage/backend-plugin-api@0.6.17-next.1
  - @backstage/plugin-auth-node@0.4.12-next.1
  - @backstage/plugin-catalog-backend@1.21.1-next.1
  - @backstage/backend-tasks@0.5.22-next.1
  - @backstage/plugin-events-node@0.3.3-next.1
  - @backstage/plugin-permission-node@0.7.28-next.1
  - @backstage/plugin-scaffolder-node@0.4.3-next.1
  - @backstage/plugin-search-backend-node@1.2.21-next.1
  - @backstage/cli-common@0.1.13
  - @backstage/cli-node@0.2.4
  - @backstage/config@1.2.0
  - @backstage/config-loader@1.8.0-next.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-app-node@0.1.17-next.1
  - @backstage/plugin-permission-common@0.7.13
  - @backstage/plugin-search-common@1.2.11

## 0.2.8-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-backend@1.21.1-next.0
  - @backstage/backend-app-api@0.6.3-next.0
  - @backstage/backend-common@0.21.7-next.0
  - @backstage/config-loader@1.8.0-next.0
  - @backstage/backend-plugin-api@0.6.17-next.0
  - @backstage/backend-tasks@0.5.22-next.0
  - @backstage/cli-common@0.1.13
  - @backstage/cli-node@0.2.4
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-app-node@0.1.17-next.0
  - @backstage/plugin-auth-node@0.4.12-next.0
  - @backstage/plugin-events-backend@0.3.3-next.0
  - @backstage/plugin-events-node@0.3.3-next.0
  - @backstage/plugin-permission-common@0.7.13
  - @backstage/plugin-permission-node@0.7.28-next.0
  - @backstage/plugin-scaffolder-node@0.4.3-next.0
  - @backstage/plugin-search-backend-node@1.2.21-next.0
  - @backstage/plugin-search-common@1.2.11

## 0.2.7

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-backend@1.21.0
  - @backstage/backend-app-api@0.6.2
  - @backstage/plugin-auth-node@0.4.11
  - @backstage/backend-common@0.21.6
  - @backstage/backend-plugin-api@0.6.16
  - @backstage/plugin-permission-node@0.7.27
  - @backstage/backend-tasks@0.5.21
  - @backstage/plugin-events-backend@0.3.2
  - @backstage/plugin-events-node@0.3.2
  - @backstage/plugin-scaffolder-node@0.4.2
  - @backstage/plugin-search-backend-node@1.2.20
  - @backstage/cli-common@0.1.13
  - @backstage/cli-node@0.2.4
  - @backstage/config@1.2.0
  - @backstage/config-loader@1.7.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-app-node@0.1.16
  - @backstage/plugin-permission-common@0.7.13
  - @backstage/plugin-search-common@1.2.11

## 0.2.6

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-backend@1.20.0
  - @backstage/backend-app-api@0.6.1
  - @backstage/backend-common@0.21.5
  - @backstage/plugin-auth-node@0.4.10
  - @backstage/backend-tasks@0.5.20
  - @backstage/plugin-events-backend@0.3.1
  - @backstage/plugin-events-node@0.3.1
  - @backstage/plugin-permission-node@0.7.26
  - @backstage/plugin-scaffolder-node@0.4.1
  - @backstage/plugin-search-backend-node@1.2.19
  - @backstage/backend-plugin-api@0.6.15
  - @backstage/cli-common@0.1.13
  - @backstage/cli-node@0.2.4
  - @backstage/config@1.2.0
  - @backstage/config-loader@1.7.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1
  - @backstage/plugin-app-node@0.1.15
  - @backstage/plugin-permission-common@0.7.13
  - @backstage/plugin-search-common@1.2.11

## 0.2.5

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-backend@1.19.0

## 0.2.4

### Patch Changes

- 5247909: Add `events: EventsService` to `LegacyPluginEnvironment`.
- Updated dependencies
  - @backstage/plugin-scaffolder-node@0.4.0
  - @backstage/plugin-events-backend@0.3.0
  - @backstage/plugin-events-node@0.3.0
  - @backstage/plugin-catalog-backend@1.18.0
  - @backstage/backend-common@0.21.4
  - @backstage/plugin-auth-node@0.4.9
  - @backstage/config@1.2.0
  - @backstage/errors@1.2.4
  - @backstage/backend-plugin-api@0.6.14
  - @backstage/backend-app-api@0.6.0
  - @backstage/config-loader@1.7.0
  - @backstage/plugin-permission-common@0.7.13
  - @backstage/plugin-search-common@1.2.11
  - @backstage/backend-tasks@0.5.19
  - @backstage/plugin-search-backend-node@1.2.18
  - @backstage/plugin-permission-node@0.7.25
  - @backstage/cli-node@0.2.4
  - @backstage/cli-common@0.1.13
  - @backstage/types@1.1.1
  - @backstage/plugin-app-node@0.1.14

## 0.2.4-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-scaffolder-node@0.4.0-next.2
  - @backstage/plugin-catalog-backend@1.18.0-next.2
  - @backstage/backend-app-api@0.6.0-next.2
  - @backstage/backend-common@0.21.4-next.2
  - @backstage/plugin-auth-node@0.4.9-next.2
  - @backstage/backend-plugin-api@0.6.14-next.2
  - @backstage/backend-tasks@0.5.19-next.2
  - @backstage/cli-common@0.1.13
  - @backstage/cli-node@0.2.4-next.0
  - @backstage/config@1.2.0-next.1
  - @backstage/config-loader@1.7.0-next.1
  - @backstage/errors@1.2.4-next.0
  - @backstage/types@1.1.1
  - @backstage/plugin-app-node@0.1.14-next.2
  - @backstage/plugin-events-backend@0.3.0-next.2
  - @backstage/plugin-events-node@0.3.0-next.2
  - @backstage/plugin-permission-common@0.7.13-next.1
  - @backstage/plugin-permission-node@0.7.25-next.2
  - @backstage/plugin-search-backend-node@1.2.18-next.2
  - @backstage/plugin-search-common@1.2.11-next.1

## 0.2.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/config@1.2.0-next.1
  - @backstage/plugin-scaffolder-node@0.4.0-next.1
  - @backstage/config-loader@1.7.0-next.1
  - @backstage/backend-app-api@0.6.0-next.1
  - @backstage/backend-common@0.21.4-next.1
  - @backstage/backend-plugin-api@0.6.14-next.1
  - @backstage/backend-tasks@0.5.19-next.1
  - @backstage/plugin-auth-node@0.4.9-next.1
  - @backstage/plugin-catalog-backend@1.18.0-next.1
  - @backstage/plugin-events-backend@0.3.0-next.1
  - @backstage/plugin-permission-common@0.7.13-next.1
  - @backstage/plugin-permission-node@0.7.25-next.1
  - @backstage/plugin-search-backend-node@1.2.18-next.1
  - @backstage/plugin-app-node@0.1.14-next.1
  - @backstage/cli-common@0.1.13
  - @backstage/cli-node@0.2.4-next.0
  - @backstage/errors@1.2.4-next.0
  - @backstage/types@1.1.1
  - @backstage/plugin-events-node@0.3.0-next.1
  - @backstage/plugin-search-common@1.2.11-next.1

## 0.2.3-next.0

### Patch Changes

- 5247909: Add `events: EventsService` to `LegacyPluginEnvironment`.
- Updated dependencies
  - @backstage/plugin-events-backend@0.3.0-next.0
  - @backstage/plugin-events-node@0.3.0-next.0
  - @backstage/backend-common@0.21.3-next.0
  - @backstage/plugin-auth-node@0.4.8-next.0
  - @backstage/errors@1.2.4-next.0
  - @backstage/plugin-scaffolder-node@0.3.3-next.0
  - @backstage/backend-plugin-api@0.6.13-next.0
  - @backstage/backend-app-api@0.6.0-next.0
  - @backstage/plugin-catalog-backend@1.18.0-next.0
  - @backstage/plugin-permission-common@0.7.13-next.0
  - @backstage/plugin-search-common@1.2.11-next.0
  - @backstage/backend-tasks@0.5.18-next.0
  - @backstage/plugin-search-backend-node@1.2.17-next.0
  - @backstage/plugin-permission-node@0.7.24-next.0
  - @backstage/cli-node@0.2.4-next.0
  - @backstage/config-loader@1.6.3-next.0
  - @backstage/config@1.1.2-next.0
  - @backstage/plugin-app-node@0.1.13-next.0
  - @backstage/cli-common@0.1.13
  - @backstage/types@1.1.1

## 0.2.0

### Minor Changes

- d7adbbf: Implement the discovery of additional individual configuration schemas for dynamic plugins, and provide:

  - an alternate implementation of the root logger service that takes them into account,
  - an extension to the App backend plugin to set a global configuration schema that takes them into account.

### Patch Changes

- 8723c5a: Fix wrong `alpha` support in dynamic plugins support: the `alpha` sub-package should not be required for the dynamic plugins to be loaded under the new backend system.
- 8472188: Added or fixed the `repository` field in `package.json`.
- 6bb6f3e: Updated dependency `fs-extra` to `^11.2.0`.
  Updated dependency `@types/fs-extra` to `^11.0.0`.
- Updated dependencies
  - @backstage/backend-common@0.21.0
  - @backstage/plugin-auth-node@0.4.4
  - @backstage/cli-node@0.2.3
  - @backstage/backend-app-api@0.5.11
  - @backstage/backend-plugin-api@0.6.10
  - @backstage/plugin-catalog-backend@1.17.0
  - @backstage/backend-tasks@0.5.15
  - @backstage/plugin-events-backend@0.2.19
  - @backstage/config-loader@1.6.2
  - @backstage/plugin-scaffolder-node@0.3.0
  - @backstage/plugin-app-node@0.1.10
  - @backstage/plugin-permission-node@0.7.21
  - @backstage/plugin-search-backend-node@1.2.14
  - @backstage/cli-common@0.1.13
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1
  - @backstage/plugin-events-node@0.2.19
  - @backstage/plugin-permission-common@0.7.12
  - @backstage/plugin-search-common@1.2.10

## 0.2.0-next.3

### Minor Changes

- d7adbbf: Implement the discovery of additional individual configuration schemas for dynamic plugins, and provide:

  - an alternate implementation of the root logger service that takes them into account,
  - an extension to the App backend plugin to set a global configuration schema that takes them into account.

### Patch Changes

- 8472188: Added or fixed the `repository` field in `package.json`.
- Updated dependencies
  - @backstage/backend-common@0.21.0-next.3
  - @backstage/cli-node@0.2.3-next.0
  - @backstage/backend-app-api@0.5.11-next.3
  - @backstage/backend-tasks@0.5.15-next.3
  - @backstage/config-loader@1.6.2-next.0
  - @backstage/plugin-app-node@0.1.10-next.3
  - @backstage/plugin-catalog-backend@1.17.0-next.3
  - @backstage/plugin-auth-node@0.4.4-next.3
  - @backstage/plugin-events-backend@0.2.19-next.3
  - @backstage/plugin-permission-node@0.7.21-next.3
  - @backstage/plugin-scaffolder-node@0.3.0-next.3
  - @backstage/plugin-search-backend-node@1.2.14-next.3
  - @backstage/backend-plugin-api@0.6.10-next.3
  - @backstage/cli-common@0.1.13
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1
  - @backstage/plugin-events-node@0.2.19-next.3
  - @backstage/plugin-permission-common@0.7.12
  - @backstage/plugin-search-common@1.2.10

## 0.1.1-next.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-common@0.21.0-next.2
  - @backstage/backend-plugin-api@0.6.10-next.2
  - @backstage/plugin-catalog-backend@1.17.0-next.2
  - @backstage/backend-tasks@0.5.15-next.2
  - @backstage/plugin-events-backend@0.2.19-next.2
  - @backstage/plugin-auth-node@0.4.4-next.2
  - @backstage/plugin-permission-node@0.7.21-next.2
  - @backstage/plugin-scaffolder-node@0.3.0-next.2
  - @backstage/plugin-search-backend-node@1.2.14-next.2
  - @backstage/plugin-events-node@0.2.19-next.2
  - @backstage/config@1.1.1
  - @backstage/cli-common@0.1.13
  - @backstage/cli-node@0.2.2
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1
  - @backstage/plugin-permission-common@0.7.12
  - @backstage/plugin-search-common@1.2.10

## 0.1.1-next.1

### Patch Changes

- 8723c5a: Fix wrong `alpha` support in dynamic plugins support: the `alpha` sub-package should not be required for the dynamic plugins to be loaded under the new backend system.
- Updated dependencies
  - @backstage/plugin-catalog-backend@1.17.0-next.1
  - @backstage/backend-plugin-api@0.6.10-next.1
  - @backstage/backend-common@0.21.0-next.1
  - @backstage/plugin-scaffolder-node@0.3.0-next.1
  - @backstage/backend-tasks@0.5.15-next.1
  - @backstage/cli-common@0.1.13
  - @backstage/cli-node@0.2.2
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1
  - @backstage/plugin-auth-node@0.4.4-next.1
  - @backstage/plugin-events-backend@0.2.19-next.1
  - @backstage/plugin-events-node@0.2.19-next.1
  - @backstage/plugin-permission-common@0.7.12
  - @backstage/plugin-permission-node@0.7.21-next.1
  - @backstage/plugin-search-backend-node@1.2.14-next.1
  - @backstage/plugin-search-common@1.2.10

## 0.1.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-common@0.21.0-next.0
  - @backstage/plugin-catalog-backend@1.17.0-next.0
  - @backstage/plugin-scaffolder-node@0.3.0-next.0
  - @backstage/backend-tasks@0.5.15-next.0
  - @backstage/cli-node@0.2.2
  - @backstage/plugin-auth-node@0.4.4-next.0
  - @backstage/plugin-events-backend@0.2.19-next.0
  - @backstage/plugin-permission-node@0.7.21-next.0
  - @backstage/plugin-search-backend-node@1.2.14-next.0
  - @backstage/backend-plugin-api@0.6.10-next.0
  - @backstage/cli-common@0.1.13
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1
  - @backstage/plugin-events-node@0.2.19-next.0
  - @backstage/plugin-permission-common@0.7.12
  - @backstage/plugin-search-common@1.2.10

## 0.1.0

### Minor Changes

- eb81f42: New `backend-dynamic-feature-service` package, for the discovery of dynamic frontend and backend plugins (and modules) and the loading of the backend ones inside the backend application.

### Patch Changes

- Updated dependencies
  - @backstage/backend-common@0.20.1
  - @backstage/cli-node@0.2.2
  - @backstage/plugin-events-backend@0.2.18
  - @backstage/backend-plugin-api@0.6.9
  - @backstage/plugin-permission-common@0.7.12
  - @backstage/plugin-permission-node@0.7.20
  - @backstage/plugin-catalog-backend@1.16.1
  - @backstage/backend-tasks@0.5.14
  - @backstage/plugin-auth-node@0.4.3
  - @backstage/plugin-scaffolder-node@0.2.10
  - @backstage/plugin-search-backend-node@1.2.13
  - @backstage/cli-common@0.1.13
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1
  - @backstage/plugin-events-node@0.2.18
  - @backstage/plugin-search-common@1.2.10

## 0.0.5-next.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.9-next.2
  - @backstage/backend-common@0.20.1-next.2
  - @backstage/plugin-auth-node@0.4.3-next.2
  - @backstage/plugin-catalog-backend@1.16.1-next.2
  - @backstage/plugin-events-backend@0.2.18-next.2
  - @backstage/plugin-events-node@0.2.18-next.2
  - @backstage/plugin-permission-node@0.7.20-next.2
  - @backstage/plugin-scaffolder-node@0.2.10-next.2
  - @backstage/plugin-search-backend-node@1.2.13-next.2
  - @backstage/backend-tasks@0.5.14-next.2
  - @backstage/cli-node@0.2.2-next.0

## 0.0.5-next.1

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.2.2-next.0
  - @backstage/backend-common@0.20.1-next.1
  - @backstage/config@1.1.1
  - @backstage/backend-tasks@0.5.14-next.1
  - @backstage/plugin-auth-node@0.4.3-next.1
  - @backstage/plugin-catalog-backend@1.16.1-next.1
  - @backstage/plugin-events-backend@0.2.18-next.1
  - @backstage/plugin-permission-node@0.7.20-next.1
  - @backstage/plugin-scaffolder-node@0.2.10-next.1
  - @backstage/plugin-search-backend-node@1.2.13-next.1
  - @backstage/backend-plugin-api@0.6.9-next.1
  - @backstage/cli-common@0.1.13
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1
  - @backstage/plugin-events-node@0.2.18-next.1
  - @backstage/plugin-permission-common@0.7.11
  - @backstage/plugin-search-common@1.2.9

## 0.0.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-common@0.20.1-next.0
  - @backstage/backend-plugin-api@0.6.9-next.0
  - @backstage/backend-tasks@0.5.14-next.0
  - @backstage/cli-common@0.1.13
  - @backstage/cli-node@0.2.1
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1
  - @backstage/plugin-auth-node@0.4.3-next.0
  - @backstage/plugin-catalog-backend@1.16.1-next.0
  - @backstage/plugin-events-backend@0.2.18-next.0
  - @backstage/plugin-events-node@0.2.18-next.0
  - @backstage/plugin-permission-common@0.7.11
  - @backstage/plugin-permission-node@0.7.20-next.0
  - @backstage/plugin-scaffolder-node@0.2.10-next.0
  - @backstage/plugin-search-backend-node@1.2.13-next.0
  - @backstage/plugin-search-common@1.2.9

## 0.0.4

### Patch Changes

- Updated dependencies
  - @backstage/backend-common@0.20.0
  - @backstage/plugin-catalog-backend@1.16.0
  - @backstage/plugin-scaffolder-node@0.2.9
  - @backstage/backend-tasks@0.5.13
  - @backstage/plugin-auth-node@0.4.2
  - @backstage/plugin-permission-common@0.7.11
  - @backstage/plugin-permission-node@0.7.19
  - @backstage/cli-node@0.2.1
  - @backstage/plugin-events-backend@0.2.17
  - @backstage/plugin-search-backend-node@1.2.12
  - @backstage/backend-plugin-api@0.6.8
  - @backstage/cli-common@0.1.13
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1
  - @backstage/plugin-events-node@0.2.17
  - @backstage/plugin-search-common@1.2.9

## 0.0.4-next.3

### Patch Changes

- Updated dependencies
  - @backstage/plugin-scaffolder-node@0.2.9-next.3
  - @backstage/backend-common@0.20.0-next.3
  - @backstage/backend-plugin-api@0.6.8-next.3
  - @backstage/backend-tasks@0.5.13-next.3
  - @backstage/cli-common@0.1.13
  - @backstage/cli-node@0.2.0
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1
  - @backstage/plugin-auth-node@0.4.2-next.3
  - @backstage/plugin-catalog-backend@1.16.0-next.3
  - @backstage/plugin-events-backend@0.2.17-next.3
  - @backstage/plugin-events-node@0.2.17-next.3
  - @backstage/plugin-permission-common@0.7.10
  - @backstage/plugin-permission-node@0.7.19-next.3
  - @backstage/plugin-search-backend-node@1.2.12-next.3
  - @backstage/plugin-search-common@1.2.8

## 0.0.4-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-backend@1.16.0-next.2
  - @backstage/backend-common@0.20.0-next.2
  - @backstage/plugin-auth-node@0.4.2-next.2
  - @backstage/plugin-events-backend@0.2.17-next.2
  - @backstage/backend-plugin-api@0.6.8-next.2
  - @backstage/backend-tasks@0.5.13-next.2
  - @backstage/cli-common@0.1.13
  - @backstage/cli-node@0.2.0
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1
  - @backstage/plugin-events-node@0.2.17-next.2
  - @backstage/plugin-permission-common@0.7.10
  - @backstage/plugin-permission-node@0.7.19-next.2
  - @backstage/plugin-scaffolder-node@0.2.9-next.2
  - @backstage/plugin-search-backend-node@1.2.12-next.2
  - @backstage/plugin-search-common@1.2.8

## 0.0.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-backend@1.15.1-next.1
  - @backstage/backend-common@0.20.0-next.1
  - @backstage/backend-plugin-api@0.6.8-next.1
  - @backstage/backend-tasks@0.5.13-next.1
  - @backstage/cli-common@0.1.13
  - @backstage/cli-node@0.2.0
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1
  - @backstage/plugin-auth-node@0.4.2-next.1
  - @backstage/plugin-events-backend@0.2.17-next.1
  - @backstage/plugin-events-node@0.2.17-next.1
  - @backstage/plugin-permission-common@0.7.10
  - @backstage/plugin-permission-node@0.7.19-next.1
  - @backstage/plugin-scaffolder-node@0.2.9-next.1
  - @backstage/plugin-search-backend-node@1.2.12-next.1
  - @backstage/plugin-search-common@1.2.8

## 0.0.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-common@0.20.0-next.0
  - @backstage/backend-tasks@0.5.13-next.0
  - @backstage/plugin-auth-node@0.4.2-next.0
  - @backstage/plugin-catalog-backend@1.15.1-next.0
  - @backstage/plugin-events-backend@0.2.17-next.0
  - @backstage/plugin-permission-node@0.7.19-next.0
  - @backstage/plugin-scaffolder-node@0.2.9-next.0
  - @backstage/plugin-search-backend-node@1.2.12-next.0
  - @backstage/backend-plugin-api@0.6.8-next.0
  - @backstage/cli-common@0.1.13
  - @backstage/cli-node@0.2.0
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1
  - @backstage/plugin-events-node@0.2.17-next.0
  - @backstage/plugin-permission-common@0.7.10
  - @backstage/plugin-search-common@1.2.8

## 0.0.3

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-backend@1.15.0
  - @backstage/cli-node@0.2.0
  - @backstage/plugin-search-backend-node@1.2.11
  - @backstage/backend-common@0.19.9
  - @backstage/backend-plugin-api@0.6.7
  - @backstage/backend-tasks@0.5.12
  - @backstage/plugin-permission-common@0.7.10
  - @backstage/plugin-scaffolder-node@0.2.8
  - @backstage/cli-common@0.1.13
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1
  - @backstage/plugin-auth-node@0.4.1
  - @backstage/plugin-events-backend@0.2.16
  - @backstage/plugin-events-node@0.2.16
  - @backstage/plugin-permission-node@0.7.18
  - @backstage/plugin-search-common@1.2.8

## 0.0.3-next.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@0.6.7-next.2
  - @backstage/backend-common@0.19.9-next.2
  - @backstage/plugin-catalog-backend@1.15.0-next.2
  - @backstage/backend-tasks@0.5.12-next.2
  - @backstage/plugin-auth-node@0.4.1-next.2
  - @backstage/plugin-events-backend@0.2.16-next.2
  - @backstage/plugin-events-node@0.2.16-next.2
  - @backstage/plugin-permission-node@0.7.18-next.2
  - @backstage/plugin-scaffolder-node@0.2.8-next.2
  - @backstage/plugin-search-backend-node@1.2.11-next.2

## 0.0.3-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-backend@1.15.0-next.1
  - @backstage/backend-common@0.19.9-next.1
  - @backstage/plugin-scaffolder-node@0.2.8-next.1
  - @backstage/backend-tasks@0.5.12-next.1
  - @backstage/plugin-auth-node@0.4.1-next.1
  - @backstage/plugin-events-backend@0.2.16-next.1
  - @backstage/plugin-permission-node@0.7.18-next.1
  - @backstage/plugin-search-backend-node@1.2.11-next.1
  - @backstage/backend-plugin-api@0.6.7-next.1
  - @backstage/cli-common@0.1.13
  - @backstage/cli-node@0.2.0-next.0
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1
  - @backstage/plugin-events-node@0.2.16-next.1
  - @backstage/plugin-permission-common@0.7.9
  - @backstage/plugin-search-common@1.2.7

## 0.0.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.2.0-next.0
  - @backstage/plugin-search-backend-node@1.2.11-next.0
  - @backstage/plugin-catalog-backend@1.15.0-next.0
  - @backstage/plugin-scaffolder-node@0.2.8-next.0
  - @backstage/backend-common@0.19.9-next.0
  - @backstage/backend-plugin-api@0.6.7-next.0
  - @backstage/backend-tasks@0.5.12-next.0
  - @backstage/cli-common@0.1.13
  - @backstage/config@1.1.1
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1
  - @backstage/plugin-auth-node@0.4.1-next.0
  - @backstage/plugin-events-backend@0.2.16-next.0
  - @backstage/plugin-events-node@0.2.16-next.0
  - @backstage/plugin-permission-common@0.7.9
  - @backstage/plugin-permission-node@0.7.18-next.0
  - @backstage/plugin-search-common@1.2.7

## 0.0.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-tasks@0.5.11
  - @backstage/backend-common@0.19.8
  - @backstage/plugin-catalog-backend@1.14.0
  - @backstage/plugin-auth-node@0.4.0
  - @backstage/errors@1.2.3
  - @backstage/cli-common@0.1.13
  - @backstage/backend-plugin-api@0.6.6
  - @backstage/plugin-search-backend-node@1.2.10
  - @backstage/plugin-events-backend@0.2.15
  - @backstage/plugin-permission-node@0.7.17
  - @backstage/plugin-scaffolder-node@0.2.6
  - @backstage/cli-node@0.1.5
  - @backstage/config@1.1.1
  - @backstage/types@1.1.1
  - @backstage/plugin-events-node@0.2.15
  - @backstage/plugin-permission-common@0.7.9
  - @backstage/plugin-search-common@1.2.7

## 0.0.2-next.2

### Patch Changes

- Updated dependencies
  - @backstage/backend-common@0.19.8-next.2
  - @backstage/plugin-auth-node@0.4.0-next.2
  - @backstage/plugin-catalog-backend@1.14.0-next.2
  - @backstage/errors@1.2.3-next.0
  - @backstage/backend-tasks@0.5.11-next.2
  - @backstage/plugin-events-backend@0.2.15-next.2
  - @backstage/plugin-permission-node@0.7.17-next.2
  - @backstage/plugin-scaffolder-node@0.2.6-next.2
  - @backstage/plugin-search-backend-node@1.2.10-next.2
  - @backstage/backend-plugin-api@0.6.6-next.2
  - @backstage/cli-common@0.1.13-next.0
  - @backstage/cli-node@0.1.5-next.1
  - @backstage/config@1.1.1-next.0
  - @backstage/types@1.1.1
  - @backstage/plugin-events-node@0.2.15-next.2
  - @backstage/plugin-permission-common@0.7.9-next.0
  - @backstage/plugin-search-common@1.2.7-next.0

## 0.0.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-tasks@0.5.10-next.1
  - @backstage/plugin-catalog-backend@1.14.0-next.1
  - @backstage/backend-common@0.19.7-next.1
  - @backstage/backend-plugin-api@0.6.5-next.1
  - @backstage/plugin-search-backend-node@1.2.9-next.1
  - @backstage/plugin-auth-node@0.3.2-next.1
  - @backstage/plugin-events-backend@0.2.14-next.1
  - @backstage/plugin-permission-node@0.7.16-next.1
  - @backstage/plugin-scaffolder-node@0.2.5-next.1
  - @backstage/config@1.1.0
  - @backstage/cli-common@0.1.13-next.0
  - @backstage/cli-node@0.1.5-next.0
  - @backstage/errors@1.2.2
  - @backstage/types@1.1.1
  - @backstage/plugin-events-node@0.2.14-next.1
  - @backstage/plugin-permission-common@0.7.8
  - @backstage/plugin-search-common@1.2.6

## 0.0.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-backend@1.14.0-next.0
  - @backstage/plugin-auth-node@0.3.2-next.0
  - @backstage/cli-common@0.1.13-next.0
  - @backstage/backend-common@0.19.7-next.0
  - @backstage/plugin-scaffolder-node@0.2.5-next.0
  - @backstage/config@1.1.0
  - @backstage/backend-plugin-api@0.6.5-next.0
  - @backstage/backend-tasks@0.5.10-next.0
  - @backstage/cli-node@0.1.5-next.0
  - @backstage/errors@1.2.2
  - @backstage/types@1.1.1
  - @backstage/plugin-events-backend@0.2.14-next.0
  - @backstage/plugin-events-node@0.2.14-next.0
  - @backstage/plugin-permission-common@0.7.8
  - @backstage/plugin-permission-node@0.7.16-next.0
  - @backstage/plugin-search-backend-node@1.2.9-next.0
  - @backstage/plugin-search-common@1.2.6

## 0.0.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-backend@1.13.0
  - @backstage/plugin-events-backend@0.2.12
  - @backstage/backend-tasks@0.5.8
  - @backstage/backend-common@0.19.5
  - @backstage/plugin-auth-node@0.3.0
  - @backstage/config@1.1.0
  - @backstage/errors@1.2.2
  - @backstage/plugin-permission-common@0.7.8
  - @backstage/plugin-search-common@1.2.6
  - @backstage/types@1.1.1
  - @backstage/plugin-permission-node@0.7.14
  - @backstage/backend-plugin-api@0.6.3
  - @backstage/cli-common@0.1.12
  - @backstage/cli-node@0.1.4
  - @backstage/plugin-events-node@0.2.12
  - @backstage/plugin-scaffolder-node@0.2.3
  - @backstage/plugin-search-backend-node@1.2.7

## 0.0.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-backend@1.13.0-next.3
  - @backstage/plugin-events-backend@0.2.12-next.3
  - @backstage/config@1.1.0-next.2
  - @backstage/errors@1.2.2-next.0
  - @backstage/plugin-permission-common@0.7.8-next.2
  - @backstage/plugin-search-common@1.2.6-next.2
  - @backstage/types@1.1.1-next.0
  - @backstage/plugin-permission-node@0.7.14-next.3
  - @backstage/backend-plugin-api@0.6.3-next.3
  - @backstage/backend-common@0.19.5-next.3
  - @backstage/backend-tasks@0.5.8-next.3
  - @backstage/cli-common@0.1.12
  - @backstage/cli-node@0.1.4-next.0
  - @backstage/plugin-auth-node@0.3.0-next.3
  - @backstage/plugin-events-node@0.2.12-next.3
  - @backstage/plugin-scaffolder-node@0.2.3-next.3
  - @backstage/plugin-search-backend-node@1.2.7-next.3

## 0.0.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-catalog-backend@1.13.0-next.2
  - @backstage/config@1.1.0-next.1
  - @backstage/backend-tasks@0.5.8-next.2
  - @backstage/backend-common@0.19.5-next.2
  - @backstage/plugin-auth-node@0.3.0-next.2
  - @backstage/plugin-events-backend@0.2.12-next.2
  - @backstage/plugin-permission-node@0.7.14-next.2
  - @backstage/backend-plugin-api@0.6.3-next.2
  - @backstage/plugin-permission-common@0.7.8-next.1
  - @backstage/plugin-scaffolder-node@0.2.3-next.2
  - @backstage/plugin-search-backend-node@1.2.7-next.2
  - @backstage/cli-common@0.1.12
  - @backstage/cli-node@0.1.3
  - @backstage/errors@1.2.1
  - @backstage/types@1.1.0
  - @backstage/plugin-events-node@0.2.12-next.2
  - @backstage/plugin-search-common@1.2.6-next.1
