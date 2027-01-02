# @backstage/cli-module-build

## 0.3.0-next.2

### Minor Changes

- 7a8f5b5: **BREAKING**: Package builds now handle CSS imports with `postcss-modules` directly instead of `rollup-plugin-postcss`, which is no longer maintained. The class names of CSS modules stay the same. A `composes` or `@value` import of a file that doesn't exist now fails the build instead of only logging an error, and imported values are now also replaced in selectors. CSS files no longer have a named `stylesheet` export.

  Package builds still compile Sass, Less and Stylus files if the package has `sass`, `less` or `stylus` installed. This now also works with Sass 2, but no longer with `node-sass` or versions of `sass` before 1.45. The styles of CSS modules in these languages, such as `*.module.scss`, never applied in package builds, because their class names contained dots. They now do.

  PostCSS config files in the directory of a CSS file or above it still apply, but are now found and loaded with `postcss-load-config` 6. It also finds `postcss.config.mjs` and TypeScript config files, and resolves plugins named in a config file relative to that file. A `.postcssrc` file without an extension must now contain JSON.

### Patch Changes

- 6dc541f: Fixed commands that use the configuration schema, such as `config:check` and frontend builds, ignoring the schemas of the packages in your project when those can't be resolved by name, for example with pnpm and `hoist: false`.
- 6b06b0c: The linting in `package start --check` now supports the ESLint flat config format. Like the `eslint` command, it uses flat config when an `eslint.config.js`, `eslint.config.mjs`, or `eslint.config.cjs` file is found in the package directory or one of its parent directories, or when `ESLINT_USE_FLAT_CONFIG=true` is set, and the `.eslintrc` format otherwise.
- efb07e3: build(deps): Bump `glob` from 14.0.9 to 15.0.5
- 69623c7: Embedded PostgreSQL now works on Linux when your package manager blocks install scripts. This requires `embedded-postgres` `18.6.0-beta.19` or later, or the matching release for another PostgreSQL version. The missing library links are created in `node_modules` the first time the database starts.
- 7e04b02: `package bundle` now supports pnpm projects. The bundle is installed offline with the dependency versions from the project's lockfile, so install the project before bundling. See the [`package bundle` documentation](https://backstage.io/docs/tooling/cli/module-build#package-bundle) for the pnpm settings that are carried into the bundle.
- 40f4b10: Fixed package builds leaving out type declarations when the path of a source file contains the name of an asset type, such as `svgUtils.ts` or a package directory called `geotools`.
- Updated dependencies
  - @backstage/config-loader@1.11.7-next.2

## 0.2.1-next.1

### Patch Changes

- 037e8e5: Package builds now include the source maps of `.mjs` files, and imports of images and other assets always point to the copied file. Previously, assets could be missing or end up outside of `dist` when imported by an entry point in a subdirectory, such as `src/alpha/index.ts`, or re-exported from another directory.
- d98c371: Patch files and pnpmfiles that are symbolic links are now copied into dist workspaces as the files they point to.
- Updated dependencies
  - @backstage/cli-node@0.5.0-next.1
  - @backstage/config@1.3.13-next.0
  - @backstage/config-loader@1.11.7-next.1
  - @backstage/errors@1.4.2-next.0
  - @backstage/module-federation-common@0.1.9-next.0
  - @backstage/cli-common@0.4.1-next.1

## 0.2.1-next.0

### Patch Changes

- 10ba906: `package start --link` now also accepts a linked workspace that declares its packages in `pnpm-workspace.yaml`, as groundwork for pnpm support. In a Yarn project that file is not read.
- 10ba906: Commands now tell the package manager workspace apart from the Backstage installation inside it, as groundwork for pnpm support. In a Yarn workspace both are the same directory, so nothing changes.
- f963dc7: Frontend builds no longer fail under the pnpm `isolated` node linker when a default module federation shared dependency is only available through the packages that pnpm hoists for its own use. Such a dependency is now skipped, as when it is not installed, and is shared again once the app declares it. The large dependencies of the initial page load also get one chunk per package under the `isolated` linker, as with the other linkers, rather than a single chunk for all of them.
- f963dc7: In pnpm projects, the dist workspace that `build-workspace` and backend package builds create now has what `pnpm install --frozen-lockfile` needs: `pnpm-workspace.yaml`, the patch files and the pnpmfiles that the install reads, and a `pnpm-lock.yaml` without the dependencies of bundled packages such as the app, and without the workspace packages that the dist workspace doesn't contain. Packages that are repacked keep their `workspace:` and `catalog:` dependency ranges, so that workspace packages are linked rather than looked up in the registry. The backend `skeleton.tar.gz` also contains these files. A pnpmfile that loads other local files, or a patch file that is missing, fails the build with an error that names them, since only the pnpmfile itself is copied.
- f963dc7: Added experimental support for pnpm workspaces. Commands detect pnpm from the `packageManager` or `devEngines.packageManager` field of the root `package.json`, from `pnpm-lock.yaml`, or from `pnpm-workspace.yaml`, and then run pnpm and read `pnpm-lock.yaml` where they would run Yarn and read `yarn.lock`. pnpm 11.28 or a later 11.x release, or pnpm 12.7 or later, is required by the commands that run pnpm. Commands that only read the project files, such as `repo test`, also work where pnpm is not installed, for example in the sandbox of a build system. Yarn projects are detected and handled as before. A Backstage installation can also live in a subdirectory of a larger pnpm workspace, where its `backstage.json` file marks its root. Commands then read the configuration and the root `package.json` from there and work on the workspace packages inside it, while the lockfile and package manager settings are read from the root of the workspace.
- Updated dependencies
  - @backstage/cli-node@0.5.0-next.0
  - @backstage/cli-common@0.4.1-next.0
  - @backstage/config-loader@1.11.7-next.0

## 0.2.0

### Minor Changes

- da09930: **BREAKING**: Library and plugin builds without `exports` now build from `module` if present, otherwise from `main`. They default to `src/index.ts` only when both fields are absent. Backend applications and CLI packages still use `src/index.ts` without an exports map.

  Use a source path ending in `.js`, `.jsx`, `.ts`, or `.tsx`. The build clears `dist/` before reading its inputs. Move any `dist/` paths from `module` and `main` to `publishConfig` and point `main` at your source file, for example `"main": "src/index.tsx"`.

  Repository builds now honor `--role` in package build scripts when selecting entry points and output formats.

- a6a72ab: **BREAKING**: Updated the frontend bundler to Rspack 2. The `LEGACY_WEBPACK_BUILD` fallback is unchanged. Production bundles are smaller, as Rspack 2 removes more unused code by default.

  Production CSS is now minified for the browsers in the app's `browserslist` configuration, rather than for all browsers that fully support ES6, which usually means fewer vendor prefixes and fallbacks. Production builds now always use the `production` environment of that configuration, or the one that `BROWSERSLIST_ENV` names, instead of picking it by `NODE_ENV`. Apps without a `browserslist` configuration are unaffected.

  The new Rspack dev server dropped the `path` and `logLevel` options of the `proxy` configuration in `package.json`. Rename `path` to `context`, and remove `logLevel`, which no longer has an effect. Both are still accepted for now and log a warning.

  The `EXPERIMENTAL_LAZY_COMPILATION` environment variable now enables lazy compilation in the frontend dev server. With Rspack it had no effect before. It still has no effect on module federation remotes.

  The error overlay of the frontend dev server is now rendered in an element with the ID `rspack-dev-server-client-overlay` instead of `webpack-dev-server-client-overlay`. Update any end-to-end tests that look for the overlay by its ID.

### Patch Changes

- 6cf146d: Added dependencies that these packages used without declaring them, so that they also work with package managers that don't hoist dependencies, such as pnpm: `esbuild` and `eslint` in `@backstage/cli-module-build`, `@typescript-eslint/parser` in `@backstage/cli-module-maintenance`, and `yaml` in `@backstage/cli-module-test-jest`.
- 5ccf8f4: Fixed `backstage-cli package build` so it compiles TypeScript in `.mts` and `.cts` source files. Previously, TypeScript syntax in these files failed the build.
- 69e66db: `repo build` no longer treats scripts such as `backstage-cli package build-something` as `package build` scripts. The word-boundary check lives in `@backstage/cli-node` and is shared with `repo lint`.
- 5c55a6c: The frontend dev server of the legacy webpack build, enabled with `LEGACY_WEBPACK_BUILD`, starts again. It failed on startup because the React Refresh plugin no longer accepts the overlay socket options it was given.
- 5c55a6c: Fixed module federation remote builds with the legacy webpack build, enabled with `LEGACY_WEBPACK_BUILD`, which failed with `Path variable [contenthash:12] not implemented in this context`.
- 5c55a6c: The legacy webpack build, enabled with `LEGACY_WEBPACK_BUILD`, no longer rejects imports of files outside the package's `src` directory, such as a plugin manifest loaded with `import('../catalog-info.yaml')`. This matches the default Rspack build.
- 2770fb1: When packing a package for publishing, packages that run on Node.js and don't declare an `engines` field now inherit it from the workspace root `package.json`, if the root has one. Frontend packages don't inherit it, and a package can opt out by setting `engines` to an empty object. If the range with the highest major version in the `node` engine is a caret range, it's widened to an open-ended range, so that published packages accept future Node.js releases while still enforcing the minimum version of each supported release line.
- fe8fa4c: Published packages that run on Node.js now declare the Node.js versions they support in the `engines` field of their `package.json`. Package managers can use it to warn about installs on unsupported Node.js versions, or to reject them when engine checks are strict.
- 88ccd6c: Updated dependency `webpack` to `~5.113.0`.
- 881c84a: Embedded PostgreSQL is now supported for local development. Set `backend.database.client` to `embedded-postgres` to use the default connection settings.
- cf9583d: Updated the `tar` dependency to version 8, which fixes a number of security issues in reading and extracting archives. The produced archives are unchanged.
- a495c40: Development backends using embedded PostgreSQL or SQLite exit immediately on Ctrl-C. Backends configured with an external database wait for shutdown hooks. Source changes and Enter request graceful restarts. Embedded PostgreSQL remains available across restarts and shuts down in the background after the development CLI exits or crashes. Its temporary directory is removed once PostgreSQL has stopped. Each development process cleans up only its own temporary database. On macOS and Linux, the CLI also cleans up the backend process group after the backend exits.
- 3dd223d: Removed unused runtime dependencies.
- Updated dependencies
  - @backstage/cli-common@0.4.0
  - @backstage/cli-node@0.4.0
  - @backstage/module-federation-common@0.1.8
  - @backstage/config-loader@1.11.6
  - @backstage/config@1.3.12
  - @backstage/errors@1.4.1

## 0.2.0-next.1

### Patch Changes

- 6cf146d: Added dependencies that these packages used without declaring them, so that they also work with package managers that don't hoist dependencies, such as pnpm: `esbuild` and `eslint` in `@backstage/cli-module-build`, `@typescript-eslint/parser` in `@backstage/cli-module-maintenance`, and `yaml` in `@backstage/cli-module-test-jest`.
- 5ccf8f4: Fixed `backstage-cli package build` so it compiles TypeScript in `.mts` and `.cts` source files. Previously, TypeScript syntax in these files failed the build.
- cf9583d: Updated the `tar` dependency to version 8, which fixes a number of security issues in reading and extracting archives. The produced archives are unchanged.
- Updated dependencies
  - @backstage/cli-node@0.4.0-next.1
  - @backstage/module-federation-common@0.1.8-next.0

## 0.2.0-next.0

### Minor Changes

- a6a72ab: **BREAKING**: Updated the frontend bundler to Rspack 2. The `LEGACY_WEBPACK_BUILD` fallback is unchanged. Production bundles are smaller, as Rspack 2 removes more unused code by default.

  Production CSS is now minified for the browsers in the app's `browserslist` configuration, rather than for all browsers that fully support ES6, which usually means fewer vendor prefixes and fallbacks. Production builds now always use the `production` environment of that configuration, or the one that `BROWSERSLIST_ENV` names, instead of picking it by `NODE_ENV`. Apps without a `browserslist` configuration are unaffected.

  The new Rspack dev server dropped the `path` and `logLevel` options of the `proxy` configuration in `package.json`. Rename `path` to `context`, and remove `logLevel`, which no longer has an effect. Both are still accepted for now and log a warning.

  The `EXPERIMENTAL_LAZY_COMPILATION` environment variable now enables lazy compilation in the frontend dev server. With Rspack it had no effect before. It still has no effect on module federation remotes.

  The error overlay of the frontend dev server is now rendered in an element with the ID `rspack-dev-server-client-overlay` instead of `webpack-dev-server-client-overlay`. Update any end-to-end tests that look for the overlay by its ID.

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.7-next.0

## 0.1.10

### Patch Changes

- 04a54e2: Switched the compilation target to ES2024, which all supported Node.js versions fully support. Package builds, app bundles, and the backend development server now compile code for ES2024, and the TypeScript `target` and `lib` options in `@backstage/cli/config/tsconfig.json` are set to `ES2024`. This requires TypeScript 5.9 or later, which is now the oldest supported version according to the [versioning policy](https://backstage.io/docs/overview/versioning-policy#typescript-releases).

  The `lib` change allows code to use ES2024 built-in APIs such as `Object.groupBy` and `Promise.withResolvers`. Backstage doesn't include polyfills, so frontend code that uses these APIs needs at least Chrome or Edge 119, Firefox 121, or Safari 17.4.

- ed81712: Fixed `backstage-cli package start` and `backstage-cli repo start` so the `--require` flag can be repeated again. `repo start` also forwards every `--require` from a backend package's `start` script, instead of only the last one.
- ed81712: Added `--import` flag to `backstage-cli repo start` and `backstage-cli package start`. This flag can be specified multiple times and is forwarded to the underlying node process.
- ed8f1ef: Updated dependency `@module-federation/sdk` to `~2.9.0`.
  Updated dependency `@module-federation/enhanced` to `~2.9.0`.
  Updated dependency `@module-federation/runtime` to `~2.9.0`.
  Updated dependency `@module-federation/runtime-core` to `~2.9.0`.
- 20e14f5: Updated dependency `@types/react-dom` to `19.3.0`.
  Updated dependency `react` to `19.3.0`.
  Updated dependency `react-dom` to `19.3.0`.
  Updated dependency `react-refresh` to `^0.19.0`.
- 9120c46: Updated dependency `glob` to `^14.0.0`.
- Updated dependencies
  - @backstage/cli-node@0.3.6
  - @backstage/errors@1.4.0
  - @backstage/module-federation-common@0.1.7
  - @backstage/cli-common@0.3.3
  - @backstage/config@1.3.11
  - @backstage/config-loader@1.11.5

## 0.1.10-next.2

### Patch Changes

- ed81712: Fixed `backstage-cli package start` and `backstage-cli repo start` so the `--require` flag can be repeated again. `repo start` also forwards every `--require` from a backend package's `start` script, instead of only the last one.
- ed81712: Added `--import` flag to `backstage-cli repo start` and `backstage-cli package start`. This flag can be specified multiple times and is forwarded to the underlying node process.
- ed8f1ef: Updated dependency `@module-federation/sdk` to `~2.9.0`.
  Updated dependency `@module-federation/enhanced` to `~2.9.0`.
  Updated dependency `@module-federation/runtime` to `~2.9.0`.
  Updated dependency `@module-federation/runtime-core` to `~2.9.0`.
- 20e14f5: Updated dependency `@types/react-dom` to `19.3.0`.
  Updated dependency `react` to `19.3.0`.
  Updated dependency `react-dom` to `19.3.0`.
  Updated dependency `react-refresh` to `^0.19.0`.
- 9120c46: Updated dependency `glob` to `^14.0.0`.
- Updated dependencies
  - @backstage/cli-node@0.3.6-next.2
  - @backstage/errors@1.4.0-next.0
  - @backstage/module-federation-common@0.1.7-next.0
  - @backstage/cli-common@0.3.3-next.0
  - @backstage/config@1.3.11-next.0
  - @backstage/config-loader@1.11.5-next.0

## 0.1.10-next.1

### Patch Changes

- 04a54e2: Switched the compilation target to ES2024, which all supported Node.js versions fully support. Package builds, app bundles, and the backend development server now compile code for ES2024, and the TypeScript `target` and `lib` options in `@backstage/cli/config/tsconfig.json` are set to `ES2024`. This requires TypeScript 5.9 or later, which is now the oldest supported version according to the [versioning policy](https://backstage.io/docs/overview/versioning-policy#typescript-releases).

  The `lib` change allows code to use ES2024 built-in APIs such as `Object.groupBy` and `Promise.withResolvers`. Backstage doesn't include polyfills, so frontend code that uses these APIs needs at least Chrome or Edge 119, Firefox 121, or Safari 17.4.

- Updated dependencies
  - @backstage/cli-node@0.3.6-next.1

## 0.1.10-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.6-next.0

## 0.1.9

### Patch Changes

- cc4ef47: Restored the default exclusion of `node_modules` from test coverage for this package.
- 2ece167: Updated dependency `webpack` to `~5.111.0`.
- f163298: Improved code splitting for frontend module federation remotes to reduce unnecessary downloads of unrelated lazy components from the same dependency scope. Shared dependencies and workspace code are extracted across lazy boundaries when the resulting shared chunk meets the size threshold. Regular application builds are unchanged.
- Updated dependencies
  - @backstage/cli-node@0.3.5
  - @backstage/config-loader@1.11.4
  - @backstage/config@1.3.10
  - @backstage/errors@1.3.2
  - @backstage/cli-common@0.3.2
  - @backstage/module-federation-common@0.1.6

## 0.1.9-next.2

### Patch Changes

- cc4ef47: Restored the default exclusion of `node_modules` from test coverage for this package.
- f163298: Improved code splitting for frontend module federation remotes to reduce unnecessary downloads of unrelated lazy components from the same dependency scope. Shared dependencies and workspace code are extracted across lazy boundaries when the resulting shared chunk meets the size threshold. Regular application builds are unchanged.

## 0.1.9-next.1

### Patch Changes

- 2ece167: Updated dependency `webpack` to `~5.111.0`.

## 0.1.9-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.5-next.0
  - @backstage/config@1.3.10-next.0
  - @backstage/errors@1.3.2-next.0
  - @backstage/config-loader@1.11.4-next.0
  - @backstage/module-federation-common@0.1.6-next.0
  - @backstage/cli-common@0.3.2-next.0

## 0.1.8

### Patch Changes

- 064c2de: Updated the Module Federation dependencies to versions that avoid known security vulnerabilities.
- 96badbc: Fixed a bug where plugin packages installed through feature discovery were loaded before the app's own code ran. This could cause bootstrap-order-sensitive setup code in the app, such as configuring MUI 5's class name prefix, to be skipped if a discovered plugin's dependencies loaded MUI 5 components first. Discovered plugin packages are now loaded after the app's own code instead.
- b2b7568: Significantly improve the performance of `build-workspace` when packaging many Backstage packages.
- 277a125: Fixed declaration bundling of imports that use the `node:` built-in module prefix.
- Updated dependencies
  - @backstage/cli-common@0.3.1
  - @backstage/config@1.3.9
  - @backstage/module-federation-common@0.1.5
  - @backstage/config-loader@1.11.3

## 0.1.8-next.2

### Patch Changes

- 064c2de: Updated the Module Federation dependencies to versions that avoid known security vulnerabilities.
- 96badbc: Fixed a bug where plugin packages installed through feature discovery were loaded before the app's own code ran. This could cause bootstrap-order-sensitive setup code in the app, such as configuring MUI 5's class name prefix, to be skipped if a discovered plugin's dependencies loaded MUI 5 components first. Discovered plugin packages are now loaded after the app's own code instead.
- Updated dependencies
  - @backstage/config@1.3.9-next.0
  - @backstage/module-federation-common@0.1.5-next.0
  - @backstage/config-loader@1.11.3-next.0

## 0.1.8-next.1

### Patch Changes

- 277a125: Fixed declaration bundling of imports that use the `node:` built-in module prefix.

## 0.1.8-next.0

### Patch Changes

- b2b7568: Significantly improve the performance of `build-workspace` when packaging many Backstage packages.

## 0.1.7

### Patch Changes

- 943687f: Stopped disabling the Node.js snapshot by default when starting backends or running tests.
- 4d7b153: chore(deps): bump `shell-quote` from 1.8.4 to 1.9.0
- 78bf918: chore(deps): bump `tar` from 7.5.15 to 7.5.21
- bb98419: Package preparation for publishing validates TypeScript configuration schemas strictly, preventing invalid schemas from being published. Other build and bundle paths report schema errors as warnings.
- Updated dependencies
  - @backstage/config-loader@1.11.2

## 0.1.7-next.0

### Patch Changes

- 943687f: Stopped disabling the Node.js snapshot by default when starting backends or running tests.
- 4d7b153: chore(deps): bump `shell-quote` from 1.8.4 to 1.9.0
- 78bf918: chore(deps): bump `tar` from 7.5.15 to 7.5.21
- bb98419: Package preparation for publishing validates TypeScript configuration schemas strictly, preventing invalid schemas from being published. Other build and bundle paths report schema errors as warnings.
- Updated dependencies
  - @backstage/config-loader@1.11.2-next.0

## 0.1.5

### Patch Changes

- 87af6ce: Package preparation now converts TypeScript configuration schemas to separate JSON files. Backend builds compile schemas together before assembling the distribution workspace, while package publishing compiles each schema independently.
- 853bcba: Improved caching for Module Federation remote builds by extracting dependencies into separate content-hashed chunks.
- 3cce70f: Increase generated frontend static asset filename hashes to 12 characters to reduce the chance of collisions across long-lived cached builds.
- da820d1: Added support for passing custom flags to the embedded postgres processes via `backend.database.connection.flags.postgres` and `backend.database.connection.flags.initdb` configuration properties.
- Updated dependencies
  - @backstage/config-loader@1.11.0
  - @backstage/cli-common@0.3.0
  - @backstage/cli-node@0.3.4

## 0.1.5-next.2

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.3.0-next.0
  - @backstage/cli-node@0.3.4-next.0
  - @backstage/config-loader@1.11.0-next.2

## 0.1.5-next.1

### Patch Changes

- 3cce70f: Increase generated frontend static asset filename hashes to 12 characters to reduce the chance of collisions across long-lived cached builds.
- Updated dependencies
  - @backstage/config-loader@1.11.0-next.1

## 0.1.5-next.0

### Patch Changes

- 87af6ce: Package preparation now converts TypeScript configuration schemas to separate JSON files. Backend builds compile schemas together before assembling the distribution workspace, while package publishing compiles each schema independently.
- da820d1: Added support for passing custom flags to the embedded postgres processes via `backend.database.connection.flags.postgres` and `backend.database.connection.flags.initdb` configuration properties.
- Updated dependencies
  - @backstage/config-loader@1.11.0-next.0

## 0.1.4

### Patch Changes

- 696c78c: The `--help` output for commands now shows a generated usage line that lists the available flags and any positional arguments the command accepts.
- 2e6ffe6: Updated the standalone CLI executable to use the new CLI module runner.
- a1971ea: Suppress false-positive `@protobufjs/inquire` "Critical dependency" warning in the bundler. Since `protobufjs` 7.5.9, the dynamic require path in inquire is no longer exercised, but webpack/rspack still flags it during static analysis.
- 8007b58: Updated dependency `embedded-postgres` to `18.3.0-beta.17`.
- Updated dependencies
  - @backstage/cli-node@0.3.3
  - @backstage/config-loader@1.10.12

## 0.1.4-next.0

### Patch Changes

- a1971ea: Suppress false-positive `@protobufjs/inquire` "Critical dependency" warning in the bundler. Since `protobufjs` 7.5.9, the dynamic require path in inquire is no longer exercised, but webpack/rspack still flags it during static analysis.
- 8007b58: Updated dependency `embedded-postgres` to `18.3.0-beta.17`.

## 0.1.3

### Patch Changes

- ed4ee6f: Fixed config path resolution for the embedded-postgres database client detection to resolve paths relative to the target package directory rather than the workspace root.
- be7e4eb: The embedded Postgres database used during local development now respects user-provided connection configuration. If you configure `host`, `port`, `user`, or `password` under `backend.database.connection` alongside the `embedded-postgres` database client, those values will be forwarded to the embedded Postgres instance. Only values that you have not configured will be filled in with defaults. This makes it possible to run the embedded database on a specific host and port, for example to connect to it externally with `psql`.
- 41070b8: Upgraded `@module-federation/enhanced`, `@module-federation/runtime`, and `@module-federation/sdk` from `^0.21.6` to `^2.3.3` to address known vulnerabilities.
- Updated dependencies
  - @backstage/errors@1.3.1
  - @backstage/cli-node@0.3.2
  - @backstage/module-federation-common@0.1.4
  - @backstage/cli-common@0.2.2
  - @backstage/config@1.3.8
  - @backstage/config-loader@1.10.11

## 0.1.3-next.0

### Patch Changes

- ed4ee6f: Fixed config path resolution for the embedded-postgres database client detection to resolve paths relative to the target package directory rather than the workspace root.
- 41070b8: Upgraded `@module-federation/enhanced`, `@module-federation/runtime`, and `@module-federation/sdk` from `^0.21.6` to `^2.3.3` to address known vulnerabilities.
- Updated dependencies
  - @backstage/errors@1.3.1-next.0
  - @backstage/module-federation-common@0.1.4-next.0
  - @backstage/cli-common@0.2.2-next.0
  - @backstage/cli-node@0.3.2-next.0
  - @backstage/config@1.3.8-next.0
  - @backstage/config-loader@1.10.11-next.0

## 0.1.1

### Patch Changes

- 2e5c5f8: Bumped `glob` dependency from v7/v8/v11 to v13 to address security vulnerabilities in older versions. Bumped `rollup` from v4.27 to v4.59+ to fix a high severity path traversal vulnerability (GHSA-mw96-cpmx-2vgc).
- f1b493f: Fixed the embedded-postgres PID file being written before database initialization, which prevented the database from initializing successfully.
- f52a296: Suppressed false-positive Module Federation warning for shared dependencies that use secondary entry points (e.g. `@mui/material/styles`). These sub-path `package.json` files lack a `version` field, causing the bundler to emit "No version specified" warnings that fail CI builds.
- c16c508: When building dist-workspaces with --always-pack, batch `yarn pack` operations to avoid packing packages and their dependencies simultaneously.
- f14df56: Added experimental support for using `embedded-postgres` as the database for local development. Set `backend.database.client` to `embedded-postgres` in your app config to enable this. The `embedded-postgres` package must be installed as an explicit dependency in your project.
- Updated dependencies
  - @backstage/errors@1.3.0
  - @backstage/cli-common@0.2.1
  - @backstage/cli-node@0.3.1
  - @backstage/config-loader@1.10.10
  - @backstage/config@1.3.7
  - @backstage/module-federation-common@0.1.3

## 0.1.1-next.2

### Patch Changes

- c16c508: When building dist-workspaces with --always-pack, batch `yarn pack` operations to avoid packing packages and their dependencies simultaneously.
- f14df56: Added experimental support for using `embedded-postgres` as the database for local development. Set `backend.database.client` to `embedded-postgres` in your app config to enable this. The `embedded-postgres` package must be installed as an explicit dependency in your project.
- Updated dependencies
  - @backstage/errors@1.3.0-next.0
  - @backstage/cli-common@0.2.1-next.1
  - @backstage/cli-node@0.3.1-next.1
  - @backstage/config-loader@1.10.10-next.1
  - @backstage/config@1.3.7-next.0
  - @backstage/module-federation-common@0.1.3-next.0

## 0.1.1-next.1

### Patch Changes

- 2e5c5f8: Bumped `glob` dependency from v7/v8/v11 to v13 to address security vulnerabilities in older versions. Bumped `rollup` from v4.27 to v4.59+ to fix a high severity path traversal vulnerability (GHSA-mw96-cpmx-2vgc).

## 0.1.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.2.1-next.0
  - @backstage/cli-node@0.3.1-next.0
  - @backstage/config-loader@1.10.10-next.0
  - @backstage/config@1.3.6
  - @backstage/errors@1.2.7
  - @backstage/module-federation-common@0.1.2

## 0.1.0

### Minor Changes

- 62d0849: Added `package bundle` command to create self-contained plugin bundles for dynamic loading, to be used by the `backend-dynamic-feature-service`. Supports backend and frontend plugins, with optional `--pre-packed-dir` for batch bundling from a pre-built workspace.
- 329f394: Initial release of the CLI module packages. Each module provides a set of commands that can be discovered automatically by `@backstage/cli` or executed standalone.

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.0
  - @backstage/cli-common@0.2.0
  - @backstage/module-federation-common@0.1.2
  - @backstage/config-loader@1.10.9
