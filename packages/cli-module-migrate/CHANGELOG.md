# @backstage/cli-module-migrate

## 0.2.5-next.2

### Patch Changes

- 4c3b813: `migrate package-lint-configs` now finds Prettier when only the project root declares it, also when dependencies aren't hoisted or the command runs in a package directory.

## 0.2.5-next.1

### Patch Changes

- f6023e6: Added pnpm catalog support to `versions:bump` and `versions:migrate`. By default, `versions:bump` updates explicit version ranges and the default catalog. Use `--catalog <name>` to update a named catalog separately.

  Added `--dry-run` to preview version bumps and `--dry-run --json` to output the resolved versions as JSON.

- Updated dependencies
  - @backstage/cli-node@0.5.0-next.1
  - @backstage/errors@1.4.2-next.0
  - @backstage/cli-common@0.4.1-next.1

## 0.2.5-next.0

### Patch Changes

- 7cbf0ab: `versions:bump` no longer fails when the lockfile can't be read, for example when a build system manages the installs. It warns and skips the report of possibly breaking updates instead.
- 10ba906: Commands now tell the package manager workspace apart from the Backstage installation inside it, as groundwork for pnpm support. In a Yarn workspace both are the same directory, so nothing changes.
- f963dc7: Added experimental support for pnpm workspaces. Commands detect pnpm from the `packageManager` or `devEngines.packageManager` field of the root `package.json`, from `pnpm-lock.yaml`, or from `pnpm-workspace.yaml`, and then run pnpm and read `pnpm-lock.yaml` where they would run Yarn and read `yarn.lock`. pnpm 11.28 or a later 11.x release, or pnpm 12.7 or later, is required by the commands that run pnpm. Commands that only read the project files, such as `repo test`, also work where pnpm is not installed, for example in the sandbox of a build system. Yarn projects are detected and handled as before. A Backstage installation can also live in a subdirectory of a larger pnpm workspace, where its `backstage.json` file marks its root. Commands then read the configuration and the root `package.json` from there and work on the workspace packages inside it, while the lockfile and package manager settings are read from the root of the workspace.
- Updated dependencies
  - @backstage/cli-node@0.5.0-next.0
  - @backstage/cli-common@0.4.1-next.0

## 0.2.4

### Patch Changes

- 6cf146d: The `migrate package-lint-configs` command now looks up the legacy ESLint configs in the project's own `@backstage/cli`, so it no longer fails when the package manager doesn't hoist `@backstage/cli`, such as with pnpm.
- cf5ab8e: Moved the ESLint config factory from `@backstage/cli` to `@backstage/cli-module-eslint`, so that `@backstage/cli` no longer depends on ESLint and its plugins. The `.eslintrc.js` files of a project reference the factory through `@backstage/cli-module-eslint/config/factory`; the old `@backstage/cli/config/eslint-factory` path keeps working as a deprecated re-export, so existing projects keep linting until they are moved to the new path, and it will be removed after at least one minor release. `backstage-cli repo fix` rewrites the old require path in the `.eslintrc.js` files of all packages, so `yarn fix` moves a project to the new path in one step.
- fe8fa4c: Published packages that run on Node.js now declare the Node.js versions they support in the `engines` field of their `package.json`. Package managers can use it to warn about installs on unsupported Node.js versions, or to reject them when engine checks are strict.
- Updated dependencies
  - @backstage/cli-common@0.4.0
  - @backstage/cli-node@0.4.0
  - @backstage/errors@1.4.1
  - @backstage/release-manifests@0.0.17

## 0.2.4-next.1

### Patch Changes

- 6cf146d: The `migrate package-lint-configs` command now looks up the legacy ESLint configs in the project's own `@backstage/cli`, so it no longer fails when the package manager doesn't hoist `@backstage/cli`, such as with pnpm.
- Updated dependencies
  - @backstage/cli-node@0.4.0-next.1

## 0.2.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.7-next.0

## 0.2.3

### Patch Changes

- 1892d2f: chore(deps): bump `minimatch` from 10.2.6 to 11.0.1
- Updated dependencies
  - @backstage/cli-node@0.3.6
  - @backstage/errors@1.4.0
  - @backstage/release-manifests@0.0.16
  - @backstage/cli-common@0.3.3

## 0.2.3-next.2

### Patch Changes

- 1892d2f: chore(deps): bump `minimatch` from 10.2.6 to 11.0.1
- Updated dependencies
  - @backstage/cli-node@0.3.6-next.2
  - @backstage/errors@1.4.0-next.0
  - @backstage/cli-common@0.3.3-next.0

## 0.2.3-next.1

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.6-next.1
  - @backstage/release-manifests@0.0.16-next.0

## 0.2.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.6-next.0

## 0.2.2

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.5
  - @backstage/errors@1.3.2
  - @backstage/release-manifests@0.0.15
  - @backstage/cli-common@0.3.2

## 0.2.2-next.1

### Patch Changes

- Updated dependencies
  - @backstage/release-manifests@0.0.15-next.0

## 0.2.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.5-next.0
  - @backstage/errors@1.3.2-next.0
  - @backstage/cli-common@0.3.2-next.0

## 0.2.1

### Patch Changes

- cf59370: Migrated tests from MSW v1 to MSW v2.
- Updated dependencies
  - @backstage/release-manifests@0.0.14

## 0.2.0

### Minor Changes

- 39deda4: **BREAKING**: The `versions:bump` command no longer bootstraps legacy proxy agents. Use Node.js built-in proxy support by setting `NODE_USE_ENV_PROXY=1` alongside your `HTTP_PROXY`/`HTTPS_PROXY`/`NO_PROXY` environment variables instead.

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.3.0
  - @backstage/cli-node@0.3.4

## 0.2.0-next.0

### Minor Changes

- 39deda4: **BREAKING**: The `versions:bump` command no longer bootstraps legacy proxy agents. Use Node.js built-in proxy support by setting `NODE_USE_ENV_PROXY=1` alongside your `HTTP_PROXY`/`HTTPS_PROXY`/`NO_PROXY` environment variables instead.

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
  - @backstage/errors@1.3.1
  - @backstage/cli-node@0.3.2
  - @backstage/cli-common@0.2.2

## 0.1.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.1-next.0
  - @backstage/cli-common@0.2.2-next.0
  - @backstage/cli-node@0.3.2-next.0
  - @backstage/release-manifests@0.0.13

## 0.1.1

### Patch Changes

- 482ceed: Migrated from `assertError` to `toError` for error handling.
- Updated dependencies
  - @backstage/errors@1.3.0
  - @backstage/cli-common@0.2.1
  - @backstage/cli-node@0.3.1

## 0.1.1-next.1

### Patch Changes

- 482ceed: Migrated from `assertError` to `toError` for error handling.
- Updated dependencies
  - @backstage/errors@1.3.0-next.0
  - @backstage/cli-common@0.2.1-next.1
  - @backstage/cli-node@0.3.1-next.1

## 0.1.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.2.1-next.0
  - @backstage/cli-node@0.3.1-next.0
  - @backstage/errors@1.2.7
  - @backstage/release-manifests@0.0.13

## 0.1.0

### Minor Changes

- 329f394: Initial release of the CLI module packages. Each module provides a set of commands that can be discovered automatically by `@backstage/cli` or executed standalone.

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.0
  - @backstage/cli-common@0.2.0
