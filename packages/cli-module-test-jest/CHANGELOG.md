# @backstage/cli-module-test-jest

## 0.1.10-next.2

### Patch Changes

- eae5e3f: Fixed the `rejectFrontendNetworkRequests` option sometimes blocking network requests in backend tests that ran after a frontend test file where all tests were skipped.

## 0.1.10-next.1

### Patch Changes

- 7f3baec: With Jest 30, `package test --help` now displays help without starting the test runner.
- Updated dependencies
  - @backstage/cli-node@0.5.0-next.1
  - @backstage/cli-common@0.4.1-next.1

## 0.1.10-next.0

### Patch Changes

- f963dc7: Added experimental support for pnpm workspaces. Commands detect pnpm from the `packageManager` or `devEngines.packageManager` field of the root `package.json`, from `pnpm-lock.yaml`, or from `pnpm-workspace.yaml`, and then run pnpm and read `pnpm-lock.yaml` where they would run Yarn and read `yarn.lock`. pnpm 11.28 or a later 11.x release, or pnpm 12.7 or later, is required by the commands that run pnpm. Commands that only read the project files, such as `repo test`, also work where pnpm is not installed, for example in the sandbox of a build system. Yarn projects are detected and handled as before. A Backstage installation can also live in a subdirectory of a larger pnpm workspace, where its `backstage.json` file marks its root. Commands then read the configuration and the root `package.json` from there and work on the workspace packages inside it, while the lockfile and package manager settings are read from the root of the workspace.
- f963dc7: `repo test` now finds the packages of pnpm workspaces, which are declared in `pnpm-workspace.yaml` rather than in the `workspaces` field of the root `package.json`.
- c013c8c: `repo test` now finds the packages to test in the same way as the other `repo` commands, as groundwork for pnpm support. Workspace patterns that start with `!` leave packages out, `node_modules` directories are not searched, and a workspace package without a `name` fails the command, as it does for `repo lint` and `repo build`.
- 7cbf0ab: When the success cache is enabled but the lockfile can't be read, `repo lint` and `repo test` now warn and run without the cache instead of failing.
- Updated dependencies
  - @backstage/cli-node@0.5.0-next.0
  - @backstage/cli-common@0.4.1-next.0

## 0.1.9

### Patch Changes

- 6cf146d: Added dependencies that these packages used without declaring them, so that they also work with package managers that don't hoist dependencies, such as pnpm: `esbuild` and `eslint` in `@backstage/cli-module-build`, `@typescript-eslint/parser` in `@backstage/cli-module-maintenance`, and `yaml` in `@backstage/cli-module-test-jest`.
- c5b3487: Added the `repo run test` command, which runs `package test` for each package separately.
- fe8fa4c: Published packages that run on Node.js now declare the Node.js versions they support in the `engines` field of their `package.json`. Package managers can use it to warn about installs on unsupported Node.js versions, or to reject them when engine checks are strict.
- Updated dependencies
  - @backstage/cli-common@0.4.0
  - @backstage/cli-node@0.4.0

## 0.1.9-next.1

### Patch Changes

- 6cf146d: Added dependencies that these packages used without declaring them, so that they also work with package managers that don't hoist dependencies, such as pnpm: `esbuild` and `eslint` in `@backstage/cli-module-build`, `@typescript-eslint/parser` in `@backstage/cli-module-maintenance`, and `yaml` in `@backstage/cli-module-test-jest`.
- Updated dependencies
  - @backstage/cli-node@0.4.0-next.1

## 0.1.9-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.7-next.0

## 0.1.8

### Patch Changes

- 9120c46: Updated dependency `glob` to `^14.0.0`.
- Updated dependencies
  - @backstage/cli-node@0.3.6
  - @backstage/cli-common@0.3.3

## 0.1.8-next.1

### Patch Changes

- 9120c46: Updated dependency `glob` to `^14.0.0`.
- Updated dependencies
  - @backstage/cli-node@0.3.6-next.2
  - @backstage/cli-common@0.3.3-next.0

## 0.1.8-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.6-next.0

## 0.1.7

### Patch Changes

- 8747376: `jest-cli`, `jest-runtime` and the default Node.js test environment are now loaded through the installed `jest` package, so tests also run with strict `node_modules` layouts. An unsupported Jest version, or a missing `jest`, now fails with a clear error instead of a module resolution error.
- 824e835: Fixed `setupFilesAfterEnv` from the root `package.json` Jest configuration being shared between workspace packages, which caused each package's `src/setupTests` file to also be added to every other package.
- 36e3f24: Fixed CommonJS frontend test execution with ESM dependencies on Node.js 24.
- Updated dependencies
  - @backstage/cli-node@0.3.5
  - @backstage/cli-common@0.3.2

## 0.1.7-next.0

### Patch Changes

- 36e3f24: Fixed CommonJS frontend test execution with ESM dependencies on Node.js 24.
- Updated dependencies
  - @backstage/cli-node@0.3.5-next.0
  - @backstage/cli-common@0.3.2-next.0

## 0.1.6

### Patch Changes

- 33c8190: Made the test network request guard compatible with MSW 2 request handlers.
- Updated dependencies
  - @backstage/cli-common@0.3.1

## 0.1.5

### Patch Changes

- 943687f: Stopped disabling the Node.js snapshot by default when starting backends or running tests.

## 0.1.5-next.0

### Patch Changes

- 943687f: Stopped disabling the Node.js snapshot by default when starting backends or running tests.

## 0.1.4

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.3.0
  - @backstage/cli-node@0.3.4

## 0.1.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.3.0-next.0
  - @backstage/cli-node@0.3.4-next.0

## 0.1.3

### Patch Changes

- 696c78c: The `--help` output for commands now shows a generated usage line that lists the available flags and any positional arguments the command accepts.
- 2e6ffe6: Updated the standalone CLI executable to use the new CLI module runner.
- Updated dependencies
  - @backstage/cli-node@0.3.3

## 0.1.2

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.2
  - @backstage/cli-common@0.2.2

## 0.1.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.2.2-next.0
  - @backstage/cli-node@0.3.2-next.0

## 0.1.1

### Patch Changes

- 2e5c5f8: Bumped `glob` dependency from v7/v8/v11 to v13 to address security vulnerabilities in older versions. Bumped `rollup` from v4.27 to v4.59+ to fix a high severity path traversal vulnerability (GHSA-mw96-cpmx-2vgc).
- 6cc4811: Minor error message update
- Updated dependencies
  - @backstage/cli-common@0.2.1
  - @backstage/cli-node@0.3.1

## 0.1.1-next.1

### Patch Changes

- 2e5c5f8: Bumped `glob` dependency from v7/v8/v11 to v13 to address security vulnerabilities in older versions. Bumped `rollup` from v4.27 to v4.59+ to fix a high severity path traversal vulnerability (GHSA-mw96-cpmx-2vgc).
- 6cc4811: Minor error message update

## 0.1.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.2.1-next.0
  - @backstage/cli-node@0.3.1-next.0

## 0.1.0

### Minor Changes

- 329f394: Initial release of the CLI module packages. Each module provides a set of commands that can be discovered automatically by `@backstage/cli` or executed standalone.

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.0
  - @backstage/cli-common@0.2.0
