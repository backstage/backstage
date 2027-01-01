# @backstage/cli-node

## 0.5.0-next.1

### Patch Changes

- d98c371: Deprecated the `Lockfile` class. Use `detectPackageManager` from `@backstage/cli-node/alpha` to read lockfiles instead. The `YarnLockfile` export from `1.59.0-next.0` is removed.
- 8236237: The experimental package manager API in `@backstage/cli-node/alpha` can now read and update pnpm catalogs, and read pnpm overrides.
- d98c371: Fixed `--since` missing packages in pnpm workspaces when a lockfile update only changes which versions their dependencies resolve to.
- 1020006: Updated to use the shared opaque type helper in `@backstage/types`. Existing type identifiers and supported versions are unchanged.
- Updated dependencies
  - @backstage/types@1.3.0-next.0
  - @backstage/errors@1.4.2-next.0
  - @backstage/cli-common@0.4.1-next.1

## 0.5.0-next.0

### Minor Changes

- ebc4a7b: Added an experimental package manager API in the new `@backstage/cli-node/alpha` entry point. `detectPackageManager()` returns the `PackageManager` of a workspace, which installs dependencies, runs scripts, packs packages, fetches package information, and reads the lockfile. When a signal ends a command that it runs, it rejects with an error that has the name of the signal in its `signal` property. Yarn and pnpm are supported, and pnpm requires version 11.28 or a later 11.x release, or 12.7 or later. The pnpm version is checked the first time pnpm runs, so detecting the package manager and reading the lockfile work where pnpm is not installed. The package manager is picked from the `packageManager` or `devEngines.packageManager` field of the root `package.json`, then from the lockfile, then from `pnpm-workspace.yaml` or the `workspaces` field. The API may change in any release while it is experimental.

  **BREAKING**: The package now has an `exports` field in its `package.json`, which comes with the new entry point. Imports of files inside the package, such as `@backstage/cli-node/dist/...`, no longer work.

- b260675: **BREAKING**: `GitUtils.listChangedFiles` now only lists files inside the workspace root, with paths relative to it, and `GitUtils.readFileAtRef` reads paths relative to the workspace root. Tracked changes and the files at a ref previously used paths relative to the root of the git repository, which made the `--since` option of `repo build`, `repo test`, and `repo lint` miss committed and uncommitted changes to tracked files when the workspace root is in a subdirectory of the repository. Paths with other characters than ASCII are also no longer quoted and escaped. Otherwise nothing changes when the workspace root is the root of the repository.

### Patch Changes

- 10ba906: `isMonoRepo` now also recognizes a workspace that declares its packages in `pnpm-workspace.yaml`, as groundwork for pnpm support. `PackageGraph.listTargetPackages` reads the packages of such a workspace from that file also when the root `package.json` has a `workspaces` field, lists only the packages inside a Backstage installation that is in a subdirectory of the workspace, and lists a directory that is not the root of a workspace as a single package. `detectPackageManager` now reads the `packageManager` and `devEngines.packageManager` fields of the root `package.json` before the lockfiles, like the lookup of the workspace root does. Yarn is still the only supported package manager, and is also used for a project that names another one.
- ebc4a7b: The `Lockfile` class is now called `YarnLockfile`, since it only reads `yarn.lock` files. `Lockfile` is still exported as a deprecated alias, so existing imports keep working.
- ebc4a7b: `PackageGraph.listChangedPackages` with `analyzeLockfile` now treats every package as changed when the changed lockfile can't be compared with the one at the given ref. This includes a changed lockfile of another package manager, such as a `pnpm-lock.yaml` in a Yarn workspace, which was previously ignored. The `--since` option of `repo build`, `repo test`, and `repo lint` uses this.
- Updated dependencies
  - @backstage/cli-common@0.4.1-next.0

## 0.4.0

### Minor Changes

- 925e21f: **BREAKING**: `@backstage/cli-node/config/nodeTransformHooks.mjs` no longer exports `resolve` and `load`. The Node.js module transform registers its hooks exclusively with `module.registerHooks()`, and loading it requires that Node.js can `require()` ES modules, which is the default. `--no-require-module` makes the transform fail to load.
- af8802b: Exported `createScriptOptionsParser` so CLI modules other than the lint module can parse options from package.json scripts. It now also accepts an exact script prefix string, for commands that are not invoked through `backstage-cli`.

### Patch Changes

- c97efda: `backstage-cli auth` now keeps its tokens in the system credential store through `@napi-rs/keyring` instead of the archived `keytar` package. `@napi-rs/keyring` ships prebuilt binaries, so installs no longer build `keytar` or print its `fs.R_OK` deprecation warning on Node.js 24. Logins stored by earlier versions keep working on macOS. On Windows and Linux, logins that `keytar` stored aren't read, so run `backstage-cli auth login` again after upgrading. `backstage-cli auth logout` doesn't remove those earlier logins either, so log out before upgrading, or remove them afterwards with Windows Credential Manager or your Secret Service client. Tokens that earlier versions kept in files, because `keytar` couldn't be loaded, move to the credential store the first time they're read. On Linux, tokens go to the Secret Service (for example GNOME Keyring or KDE Wallet), or to files when no Secret Service is available. If `DBUS_SESSION_BUS_ADDRESS` points to a D-Bus session bus that accepts connections but never answers, such as a stale forwarded socket, `backstage-cli` commands that read, save or remove the stored login, including `auth login` and `auth logout`, hang, and neither Ctrl-C nor closing the terminal stops them. End them with `kill -9`, then unset the variable or point it to a working bus.
- 79cefbd: The `createCliModule` init callback now returns `void | Promise<void>` instead of only `Promise<void>`, so a CLI module that registers its commands synchronously no longer needs an async init callback.
- c3be4cb: Fixed a crash with `ERR_INVALID_URL_SCHEME` in the backend development server and other commands that load the Backstage Node.js module hooks, when a `data:` URL is imported, for example through `--import=data:text/javascript,...` in `NODE_OPTIONS`. pnpm sets such an option for the scripts it runs when its global virtual store is enabled.
- c5b3487: Added experimental `repo run` targets for package commands. CLI modules can set `repoRun` on `addPackageCommand` to run a command across workspace packages. Toggled variants share a target and keep their own settings. Targets can declare flags and divide worker capacity between packages. Package script arguments and environment assignments are passed to the command. The default concurrency is half the CPU count; use `--concurrency` or `BACKSTAGE_CLI_CONCURRENCY` to change it.

  Select packages by name, glob, or path, and use `--since` to limit the initial run to changes. A change to the root `package.json` or a target's shared files selects all packages in scope. `--watch` re-runs affected packages and refreshes the selection when manifests change. Changes to shared files, including the root `yarn.lock`, re-run the selection. A watch session exits with code 1 on interruption if any package failed.

  Use `--success-cache` to skip packages that passed and have not changed. The cache accounts for package files, deleted files, dependencies, worker counts, arguments, and environment. It excludes volatile inherited variables; targets can declare variables that affect results. In a terminal, the command shows progress and prints the output of failing packages. Use `--verbose` to stream all package output.

- 928c181: CLI modules can now register `package` commands with `addPackageCommand` and an optional `if` condition, so that several modules can provide the same command and the right one is chosen for each package. At most one module can provide the command without `if`, which acts as the fallback for packages where no other module is enabled.
- fe8fa4c: Published packages that run on Node.js now declare the Node.js versions they support in the `engines` field of their `package.json`. Package managers can use it to warn about installs on unsupported Node.js versions, or to reject them when engine checks are strict.
- 7d03aaf: `PackageGraph.listChangedPackages` with `analyzeLockfile` no longer marks packages as changed when a `yarn.lock` range is added or removed but resolves to a version that is present in both lockfiles, such as a new range that resolves to an already installed version.
- 23be6d3: CLI modules can register a `backstage-cli repo run` target directly, separately from any command, which makes it possible to share one target between several implementations of the same command. The `lint` target is registered once by `@backstage/cli-module-lint` this way, instead of being duplicated in every module that provides a `package lint` command, so its definition no longer needs to be kept in sync by hand. The command graph also treats re-registration of a command by the same module as a no-op rather than an error, which makes module aliasing and duplicated module copies from dependency resolution safe.
- 3dd223d: Removed unused runtime dependencies.
- Updated dependencies
  - @backstage/cli-common@0.4.0
  - @backstage/errors@1.4.1
  - @backstage/types@1.2.3

## 0.4.0-next.1

### Minor Changes

- 925e21f: **BREAKING**: `@backstage/cli-node/config/nodeTransformHooks.mjs` no longer exports `resolve` and `load`. The Node.js module transform registers its hooks exclusively with `module.registerHooks()`, and loading it requires that Node.js can `require()` ES modules, which is the default. `--no-require-module` makes the transform fail to load.

### Patch Changes

- c97efda: `backstage-cli auth` now keeps its tokens in the system credential store through `@napi-rs/keyring` instead of the archived `keytar` package. `@napi-rs/keyring` ships prebuilt binaries, so installs no longer build `keytar` or print its `fs.R_OK` deprecation warning on Node.js 24. Logins stored by earlier versions keep working on macOS. On Windows and Linux, logins that `keytar` stored aren't read, so run `backstage-cli auth login` again after upgrading. `backstage-cli auth logout` doesn't remove those earlier logins either, so log out before upgrading, or remove them afterwards with Windows Credential Manager or your Secret Service client. Tokens that earlier versions kept in files, because `keytar` couldn't be loaded, move to the credential store the first time they're read. On Linux, tokens go to the Secret Service (for example GNOME Keyring or KDE Wallet), or to files when no Secret Service is available. If `DBUS_SESSION_BUS_ADDRESS` points to a D-Bus session bus that accepts connections but never answers, such as a stale forwarded socket, `backstage-cli` commands that read, save or remove the stored login, including `auth login` and `auth logout`, hang, and neither Ctrl-C nor closing the terminal stops them. End them with `kill -9`, then unset the variable or point it to a working bus.

## 0.3.7-next.0

### Patch Changes

- 928c181: CLI modules can now register `package` commands with `addPackageCommand` and an optional `if` condition, so that several modules can provide the same command and the right one is chosen for each package. At most one module can provide the command without `if`, which acts as the fallback for packages where no other module is enabled.

## 0.3.6

### Patch Changes

- 4294614: Commands run through `runCli` now exit with the exit code they set, instead of always exiting with `0` on completion. For example, `catalog validate` and `template dry-run` now exit with a non-zero code when the input is invalid.
- a96b99c: The Node.js module transform now uses the synchronous `module.registerHooks()` API when it is available, which avoids the `module.register()` deprecation warning printed by Node.js 26. On older Node.js versions it continues to use `module.register()`.
- 8069934: Fixed the Node.js module transform loading ES module JavaScript files from packages without a `"type"` field as CommonJS, which broke named imports such as `import { DefaultGithubCredentialsProvider } from '@backstage/integration'` during local development. The format of these files is now detected by Node.js, while TypeScript files in such packages are still treated as CommonJS.
- 27b7aaa: Support loading remote frontend features whose default export is a `FrontendFeatureLoader` and include that feature type in generated package metadata.
- 04a54e2: Switched the compilation target to ES2024, which all supported Node.js versions fully support. Package builds, app bundles, and the backend development server now compile code for ES2024, and the TypeScript `target` and `lib` options in `@backstage/cli/config/tsconfig.json` are set to `ES2024`. This requires TypeScript 5.9 or later, which is now the oldest supported version according to the [versioning policy](https://backstage.io/docs/overview/versioning-policy#typescript-releases).

  The `lib` change allows code to use ES2024 built-in APIs such as `Object.groupBy` and `Promise.withResolvers`. Backstage doesn't include polyfills, so frontend code that uses these APIs needs at least Chrome or Edge 119, Firefox 121, or Safari 17.4.

- Updated dependencies
  - @backstage/errors@1.4.0
  - @backstage/cli-common@0.3.3

## 0.3.6-next.2

### Patch Changes

- 8069934: Fixed the Node.js module transform loading ES module JavaScript files from packages without a `"type"` field as CommonJS, which broke named imports such as `import { DefaultGithubCredentialsProvider } from '@backstage/integration'` during local development. The format of these files is now detected by Node.js, while TypeScript files in such packages are still treated as CommonJS.
- Updated dependencies
  - @backstage/errors@1.4.0-next.0
  - @backstage/cli-common@0.3.3-next.0

## 0.3.6-next.1

### Patch Changes

- a96b99c: The Node.js module transform now uses the synchronous `module.registerHooks()` API when it is available, which avoids the `module.register()` deprecation warning printed by Node.js 26. On older Node.js versions it continues to use `module.register()`.
- 04a54e2: Switched the compilation target to ES2024, which all supported Node.js versions fully support. Package builds, app bundles, and the backend development server now compile code for ES2024, and the TypeScript `target` and `lib` options in `@backstage/cli/config/tsconfig.json` are set to `ES2024`. This requires TypeScript 5.9 or later, which is now the oldest supported version according to the [versioning policy](https://backstage.io/docs/overview/versioning-policy#typescript-releases).

  The `lib` change allows code to use ES2024 built-in APIs such as `Object.groupBy` and `Promise.withResolvers`. Backstage doesn't include polyfills, so frontend code that uses these APIs needs at least Chrome or Edge 119, Firefox 121, or Safari 17.4.

## 0.3.6-next.0

### Patch Changes

- 4294614: Commands run through `runCli` now exit with the exit code they set, instead of always exiting with `0` on completion. For example, `catalog validate` and `template dry-run` now exit with a non-zero code when the input is invalid.

## 0.3.5

### Patch Changes

- 3d6721d: Add intent-based CLI modules for catalog, scaffolder, and search.

  New modules provide domain-oriented subcommands that talk directly to the corresponding plugins' REST APIs:

  - `@backstage/cli-module-catalog`: `catalog list`, `catalog get`, `catalog validate`, `catalog register`, `catalog unregister`
  - `@backstage/cli-module-scaffolder`: `template list`, `template execute`, `template dry-run`
  - `@backstage/cli-module-search`: `search`, `docs search`

  The commands take their main input as a positional argument: an entity or template reference, a file path (or `-` for standard input) for `catalog validate` and `template dry-run`, a URL for `catalog register`, and the search terms for `search` and `docs search`. Repeatable `key=value` flags are used for filters, template values, and secrets, and comma-separated lists for `--fields`. Unknown flags are rejected.

  The commands that list results, `catalog list`, `template list`, `search`, and `docs search`, support `--output human` (the default) or `--output json`, along with `--limit` and `--cursor` for paging. Each command prints a single page. Human output shows how many results were shown and, when more are available, prints the `--cursor` value to continue from. All other commands always print JSON. `catalog validate` checks every entity in a multi-document YAML file and prints a JSON array with one result per entity. `catalog validate` and `template dry-run` exit with a non-zero code when the input is invalid, while connection and authentication problems are reported as errors.

  `@backstage/cli-node` now provides shared parsers for repeatable `key=value` inputs and comma-separated lists.

- 7c6ab3d: Commands run through `runCli` now wait for `stdout` and `stderr` to be flushed before exiting, so large command output is no longer truncated on platforms where writes to `stdout` and `stderr` are asynchronous.
- 6dc6bc6: Fixed CLIs created with `runCli` silently exiting when the root or a command group is invoked without a subcommand. They now display help for that level and complete successfully.

  Help output now lists groups and commands in separate, alphabetically sorted sections. Group previews adapt to the terminal width, using 80 columns when unavailable. Nested groups expand breadth-first when space permits; unexpanded groups retain a trailing slash and truncated previews end in an ellipsis.

- Updated dependencies
  - @backstage/errors@1.3.2
  - @backstage/cli-common@0.3.2

## 0.3.5-next.1

### Patch Changes

- 7c6ab3d: Commands run through `runCli` now wait for `stdout` and `stderr` to be flushed before exiting, so large command output is no longer truncated on platforms where writes to `stdout` and `stderr` are asynchronous.
- 6dc6bc6: Fixed CLIs created with `runCli` silently exiting when the root or a command group is invoked without a subcommand. They now display help for that level and complete successfully.

  Help output now lists groups and commands in separate, alphabetically sorted sections. Group previews adapt to the terminal width, using 80 columns when unavailable. Nested groups expand breadth-first when space permits; unexpanded groups retain a trailing slash and truncated previews end in an ellipsis.

## 0.3.5-next.0

### Patch Changes

- 3d6721d: Add intent-based CLI modules for catalog, scaffolder, and search.

  New modules provide domain-oriented subcommands that talk directly to the corresponding plugins' REST APIs:

  - `@backstage/cli-module-catalog`: `catalog list`, `catalog get`, `catalog validate`, `catalog register`, `catalog unregister`
  - `@backstage/cli-module-scaffolder`: `template list`, `template execute`, `template dry-run`
  - `@backstage/cli-module-search`: `search`, `docs search`

  The commands support human-readable and JSON output, positional entity and template references, repeatable `key=value` filters and inputs, comma-separated fields and search types, and file-based catalog entity and template input.

  `@backstage/cli-node` now provides shared parsers for repeatable `key=value` inputs and comma-separated lists.

- Updated dependencies
  - @backstage/errors@1.3.2-next.0
  - @backstage/cli-common@0.3.2-next.0

## 0.3.4

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.3.0

## 0.3.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.3.0-next.0

## 0.3.3

### Patch Changes

- b521571: Added `runCli` for creating executable CLI packages from a fixed collection of directly imported CLI modules, with validation for conflicting command paths. The single-module `runCliModule` helper is now deprecated.

## 0.3.2

### Patch Changes

- 357d639: Fixed a bug in `PackageGraph.listChangedPackages` where removed dependencies were not detected during lockfile analysis. The dependency graph from the previous lockfile was not being merged, causing transitive dependency removals to be missed.
- Updated dependencies
  - @backstage/errors@1.3.1
  - @backstage/cli-common@0.2.2

## 0.3.2-next.1

### Patch Changes

- 357d639: Fixed a bug in `PackageGraph.listChangedPackages` where removed dependencies were not detected during lockfile analysis. The dependency graph from the previous lockfile was not being merged, causing transitive dependency removals to be missed.

## 0.3.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.1-next.0
  - @backstage/cli-common@0.2.2-next.0
  - @backstage/types@1.2.2

## 0.3.1

### Patch Changes

- 482ceed: Migrated from `assertError` to `toError` for error handling.
- Updated dependencies
  - @backstage/errors@1.3.0
  - @backstage/cli-common@0.2.1

## 0.3.1-next.1

### Patch Changes

- 482ceed: Migrated from `assertError` to `toError` for error handling.
- Updated dependencies
  - @backstage/errors@1.3.0-next.0
  - @backstage/cli-common@0.2.1-next.1

## 0.3.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.2.1-next.0
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.2

## 0.3.0

### Minor Changes

- 7d055ef: Added `createCliModule` API and related types for building Backstage CLI plugins.

### Patch Changes

- 94a885a: Added a new `cli-module` package role for packages that provide CLI plugin extensions.
- 12fa965: Added `CliAuth` class for managing CLI authentication state. This provides a class-based API with a static `create` method that resolves the currently selected (or explicitly named) auth instance, transparently refreshes expired access tokens, and exposes helpers for other CLI modules to authenticate with a Backstage backend.
- 61cb976: Added `toString()` method to `Lockfile` for serializing lockfiles back to string format.
- 06c2015: Added `runConcurrentTasks` and `runWorkerQueueThreads` utilities, moved from the `@backstage/cli` internal code.
- 70fc178: Migrated from deprecated `findPaths` to `targetPaths` and `findOwnPaths` from `@backstage/cli-common`.
- 3c811bf: Added `hasBackstageYarnPlugin` and `SuccessCache` exports, moved from `@backstage/cli`.
- a49a40d: Updated dependency `zod` to `^3.25.76 || ^4.0.0` & migrated to `/v3` or `/v4` imports.
- a9d23c4: Properly support `package.json` `workspaces` field
- Updated dependencies
  - @backstage/cli-common@0.2.0

## 0.2.19-next.1

### Patch Changes

- 61cb976: Added `toString()` method to `Lockfile` for serializing lockfiles back to string format.
- 3c811bf: Added `hasBackstageYarnPlugin` and `SuccessCache` exports, moved from `@backstage/cli`.
- a9d23c4: Properly support `package.json` `workspaces` field
- Updated dependencies
  - @backstage/cli-common@0.2.0-next.1
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.2

## 0.2.19-next.0

### Patch Changes

- 06c2015: Added `runConcurrentTasks` and `runWorkerQueueThreads` utilities, moved from the `@backstage/cli` internal code.
- 70fc178: Migrated from deprecated `findPaths` to `targetPaths` and `findOwnPaths` from `@backstage/cli-common`.
- Updated dependencies
  - @backstage/cli-common@0.2.0-next.0
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.2

## 0.2.18

### Patch Changes

- 7455dae: Use node prefix on native imports
- 5e3ef57: Added support for the new `peerModules` metadata field in `package.json`. This field allows plugin packages to declare modules that should be installed alongside them for cross-plugin integrations. The field is validated by `backstage-cli repo fix --publish`.
- 69d880e: Bump to latest zod to ensure it has the latest features
- Updated dependencies
  - @backstage/cli-common@0.1.18

## 0.2.18-next.1

### Patch Changes

- 5e3ef57: Added support for the new `peerModules` metadata field in `package.json`. This field allows plugin packages to declare modules that should be installed alongside them for cross-plugin integrations. The field is validated by `backstage-cli repo fix --publish`.

## 0.2.17-next.0

### Patch Changes

- 7455dae: Use node prefix on native imports
- 69d880e: Bump to latest zod to ensure it has the latest features
- Updated dependencies
  - @backstage/cli-common@0.1.18-next.0
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.2

## 0.2.16

### Patch Changes

- 4e8c726: Updated to use new utilities from `@backstage/cli-common`.
- Updated dependencies
  - @backstage/cli-common@0.1.16

## 0.2.16-next.1

### Patch Changes

- 4e8c726: Updated to use new utilities from `@backstage/cli-common`.
- Updated dependencies
  - @backstage/cli-common@0.1.16-next.1

## 0.2.16-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.1.16-next.0
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.2

## 0.2.15

### Patch Changes

- 05f60e1: Refactored constructor parameter properties to explicit property declarations for compatibility with TypeScript's `erasableSyntaxOnly` setting. This internal refactoring maintains all existing functionality while ensuring TypeScript compilation compatibility.

## 0.2.15-next.0

### Patch Changes

- 05f60e1: Refactored constructor parameter properties to explicit property declarations for compatibility with TypeScript's `erasableSyntaxOnly` setting. This internal refactoring maintains all existing functionality while ensuring TypeScript compilation compatibility.
- Updated dependencies
  - @backstage/cli-common@0.1.15
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.2

## 0.2.14

### Patch Changes

- d9a7835: Add `get` and `keys` methods to `Lockfile` class

## 0.2.13

### Patch Changes

- cb76663: Added `type` field to `BackstagePackageJson` type.
- f54eed0: Fixed an issue where default feature type information wasn't being added to package.json/exports before publishing if exports didn't exist beforehand
- Updated dependencies
  - @backstage/cli-common@0.1.15
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1

## 0.2.13-next.1

### Patch Changes

- f54eed0: Fixed an issue where default feature type information wasn't being added to package.json/exports before publishing if exports didn't exist beforehand
- Updated dependencies
  - @backstage/cli-common@0.1.15
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1

## 0.2.13-next.0

### Patch Changes

- cb76663: Added `type` field to `BackstagePackageJson` type.
- Updated dependencies
  - @backstage/cli-common@0.1.15
  - @backstage/errors@1.2.7
  - @backstage/types@1.2.1

## 0.2.12

### Patch Changes

- Updated dependencies
  - @backstage/types@1.2.1
  - @backstage/cli-common@0.1.15
  - @backstage/errors@1.2.7

## 0.2.12-next.0

### Patch Changes

- Updated dependencies
  - @backstage/types@1.2.1-next.0
  - @backstage/errors@1.2.7-next.0
  - @backstage/cli-common@0.1.15

## 0.2.11

### Patch Changes

- af665ea: add PackageManager and Lockfile interfaces for future use
- cbfc69e: Internal refactor
- Updated dependencies
  - @backstage/errors@1.2.6
  - @backstage/cli-common@0.1.15
  - @backstage/types@1.2.0

## 0.2.11-next.1

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.6-next.0
  - @backstage/cli-common@0.1.15
  - @backstage/types@1.2.0

## 0.2.11-next.0

### Patch Changes

- af665ea: add PackageManager and Lockfile interfaces for future use
- cbfc69e: Internal refactor
- Updated dependencies
  - @backstage/cli-common@0.1.15
  - @backstage/errors@1.2.5
  - @backstage/types@1.2.0

## 0.2.10

### Patch Changes

- Updated dependencies
  - @backstage/types@1.2.0
  - @backstage/cli-common@0.1.15
  - @backstage/errors@1.2.5

## 0.2.10-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.1.15-next.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1

## 0.2.9

### Patch Changes

- fec7278: Added new `lockfile.getDependencyTreeHash(name)` utility.
- Updated dependencies
  - @backstage/cli-common@0.1.14
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1

## 0.2.9-next.0

### Patch Changes

- fec7278: Added new `lockfile.getDependencyTreeHash(name)` utility.
- Updated dependencies
  - @backstage/cli-common@0.1.14
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1

## 0.2.8

### Patch Changes

- 0c70f43: Add definition for the new `backstage.inline` field in `package.json`.
- Updated dependencies
  - @backstage/cli-common@0.1.14
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1

## 0.2.8-next.0

### Patch Changes

- 0c70f43: Add definition for the new `backstage.inline` field in `package.json`.
- Updated dependencies
  - @backstage/cli-common@0.1.14
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1

## 0.2.7

### Patch Changes

- 133464c: Added internal metadata for the new experimental `frontend-dynamic-container` role.
- Updated dependencies
  - @backstage/cli-common@0.1.14
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1

## 0.2.6

### Patch Changes

- a1ae9cc: Updated doc link.
- c328131: Added new plugin metadata fields to `BackstagePackageJson` type.
- 93be042: Upgraded @yarnpkg/parsers to stable 3.0
- Updated dependencies
  - @backstage/cli-common@0.1.14
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1

## 0.2.6-next.2

### Patch Changes

- c328131: Added new plugin metadata fields to `BackstagePackageJson` type.
- Updated dependencies
  - @backstage/cli-common@0.1.14-next.0
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1

## 0.2.6-next.1

### Patch Changes

- a1ae9cc: Updated doc link.
- Updated dependencies
  - @backstage/cli-common@0.1.13
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1

## 0.2.6-next.0

### Patch Changes

- 93be042: Upgraded @yarnpkg/parsers to stable 3.0
- Updated dependencies
  - @backstage/cli-common@0.1.13
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1

## 0.2.5

### Patch Changes

- ed9260f: Added `versions:migrate` command to help move packages to the new `@backstage-community` namespace
- Updated dependencies
  - @backstage/cli-common@0.1.13
  - @backstage/errors@1.2.4
  - @backstage/types@1.1.1

## 0.2.4

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.4
  - @backstage/cli-common@0.1.13
  - @backstage/types@1.1.1

## 0.2.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.4-next.0
  - @backstage/cli-common@0.1.13
  - @backstage/types@1.1.1

## 0.2.3

### Patch Changes

- d557d47: Added `repository` field to `BackstagePackageJson` type.
- 6bb6f3e: Updated dependency `fs-extra` to `^11.2.0`.
  Updated dependency `@types/fs-extra` to `^11.0.0`.
- Updated dependencies
  - @backstage/cli-common@0.1.13
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1

## 0.2.3-next.0

### Patch Changes

- d557d47: Added `repository` field to `BackstagePackageJson` type.
- Updated dependencies
  - @backstage/cli-common@0.1.13
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1

## 0.2.2

### Patch Changes

- 7acbb5a: Removed `mock-fs` dev dependency.
- Updated dependencies
  - @backstage/cli-common@0.1.13
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1

## 0.2.2-next.0

### Patch Changes

- 7acbb5a: Removed `mock-fs` dev dependency.
- Updated dependencies
  - @backstage/cli-common@0.1.13
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1

## 0.2.1

### Patch Changes

- 0cbb03b: Fixing regular expression ReDoS with zod packages. Upgrading to latest. ref: https://security.snyk.io/vuln/SNYK-JS-ZOD-5925617
- Updated dependencies
  - @backstage/cli-common@0.1.13
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1

## 0.2.0

### Minor Changes

- 8db5c3cd7a: Removed support for the `publishConfig.alphaTypes` and `.betaTypes` fields that were used together with `--experimental-type-build` to generate `/alpha` and `/beta` entry points. Use the `exports` field to achieve this instead.

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.1.13
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1

## 0.2.0-next.0

### Minor Changes

- 8db5c3cd7a: Removed support for the `publishConfig.alphaTypes` and `.betaTypes` fields that were used together with `--experimental-type-build` to generate `/alpha` and `/beta` entry points. Use the `exports` field to achieve this instead.

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.1.13
  - @backstage/errors@1.2.3
  - @backstage/types@1.1.1

## 0.1.5

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.3
  - @backstage/cli-common@0.1.13
  - @backstage/types@1.1.1

## 0.1.5-next.1

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.3-next.0
  - @backstage/cli-common@0.1.13-next.0
  - @backstage/types@1.1.1

## 0.1.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.1.13-next.0
  - @backstage/errors@1.2.2
  - @backstage/types@1.1.1

## 0.1.4

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.2
  - @backstage/types@1.1.1
  - @backstage/cli-common@0.1.12

## 0.1.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.2-next.0
  - @backstage/types@1.1.1-next.0
  - @backstage/cli-common@0.1.12

## 0.1.3

### Patch Changes

- 12a8c94eda8d: Add package repository and homepage metadata
- Updated dependencies
  - @backstage/cli-common@0.1.12
  - @backstage/errors@1.2.1
  - @backstage/types@1.1.0

## 0.1.3-next.0

### Patch Changes

- 12a8c94eda8d: Add package repository and homepage metadata
- Updated dependencies
  - @backstage/cli-common@0.1.12
  - @backstage/errors@1.2.1
  - @backstage/types@1.1.0

## 0.1.2

### Patch Changes

- 4edd1ef71453: semver upgrade to 7.5.3
- Updated dependencies
  - @backstage/errors@1.2.1
  - @backstage/cli-common@0.1.12
  - @backstage/types@1.1.0

## 0.1.2-next.1

### Patch Changes

- 4edd1ef71453: semver upgrade to 7.5.3
- Updated dependencies
  - @backstage/cli-common@0.1.12
  - @backstage/errors@1.2.1-next.0
  - @backstage/types@1.1.0

## 0.1.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.1-next.0
  - @backstage/cli-common@0.1.12
  - @backstage/types@1.1.0

## 0.1.1

### Patch Changes

- Updated dependencies
  - @backstage/types@1.1.0
  - @backstage/errors@1.2.0
  - @backstage/cli-common@0.1.12

## 0.1.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.2.0-next.0
  - @backstage/cli-common@0.1.12
  - @backstage/types@1.0.2

## 0.1.0

### Minor Changes

- 3156b0d85dc: Introduced the new `@backstage/cli-node` package, which provides utilities for use across Backstage CLIs.

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.1.12
  - @backstage/errors@1.1.5
  - @backstage/types@1.0.2

## 0.1.0-next.0

### Minor Changes

- 3156b0d85dc: Introduced the new `@backstage/cli-node` package, which provides utilities for use across Backstage CLIs.

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.1.12
  - @backstage/errors@1.1.5
  - @backstage/types@1.0.2
