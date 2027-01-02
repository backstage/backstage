# @backstage/cli-module-maintenance

## 0.1.9-next.2

### Patch Changes

- 6b06b0c: The `repo list-deprecations` command now supports the ESLint flat config format. Like the `eslint` command, it uses flat config for a package when an `eslint.config.js`, `eslint.config.mjs`, or `eslint.config.cjs` file is found in the package directory or one of its parent directories, or when `ESLINT_USE_FLAT_CONFIG=true` is set, and the `.eslintrc` format otherwise. Files that the command fails to parse were previously skipped without notice, and are now reported with a warning for each package. The command now also checks `.mts` and `.cts` files.
- 4c3b813: Fixed `repo list-deprecations` failing when the project itself doesn't have the TypeScript ESLint plugin and dependencies aren't hoisted.

## 0.1.9-next.1

### Patch Changes

- 1020006: Updated to use the shared opaque type helper in `@backstage/types`. Existing type identifiers and supported versions are unchanged.
- Updated dependencies
  - @backstage/cli-node@0.5.0-next.1
  - @backstage/types@1.3.0-next.0
  - @backstage/cli-common@0.4.1-next.1

## 0.1.9-next.0

### Patch Changes

- 10ba906: Commands now tell the package manager workspace apart from the Backstage installation inside it, as groundwork for pnpm support. In a Yarn workspace both are the same directory, so nothing changes.
- f963dc7: Added experimental support for pnpm workspaces. Commands detect pnpm from the `packageManager` or `devEngines.packageManager` field of the root `package.json`, from `pnpm-lock.yaml`, or from `pnpm-workspace.yaml`, and then run pnpm and read `pnpm-lock.yaml` where they would run Yarn and read `yarn.lock`. pnpm 11.28 or a later 11.x release, or pnpm 12.7 or later, is required by the commands that run pnpm. Commands that only read the project files, such as `repo test`, also work where pnpm is not installed, for example in the sandbox of a build system. Yarn projects are detected and handled as before. A Backstage installation can also live in a subdirectory of a larger pnpm workspace, where its `backstage.json` file marks its root. Commands then read the configuration and the root `package.json` from there and work on the workspace packages inside it, while the lockfile and package manager settings are read from the root of the workspace.
- Updated dependencies
  - @backstage/cli-node@0.5.0-next.0
  - @backstage/cli-common@0.4.1-next.0

## 0.1.8

### Patch Changes

- 6cf146d: Added dependencies that these packages used without declaring them, so that they also work with package managers that don't hoist dependencies, such as pnpm: `esbuild` and `eslint` in `@backstage/cli-module-build`, `@typescript-eslint/parser` in `@backstage/cli-module-maintenance`, and `yaml` in `@backstage/cli-module-test-jest`.
- 17c05fa: Updated dependency `eslint` to `^8.57.1`.
- cf5ab8e: Moved the ESLint config factory from `@backstage/cli` to `@backstage/cli-module-eslint`, so that `@backstage/cli` no longer depends on ESLint and its plugins. The `.eslintrc.js` files of a project reference the factory through `@backstage/cli-module-eslint/config/factory`; the old `@backstage/cli/config/eslint-factory` path keeps working as a deprecated re-export, so existing projects keep linting until they are moved to the new path, and it will be removed after at least one minor release. `backstage-cli repo fix` rewrites the old require path in the `.eslintrc.js` files of all packages, so `yarn fix` moves a project to the new path in one step.
- fe8fa4c: Published packages that run on Node.js now declare the Node.js versions they support in the `engines` field of their `package.json`. Package managers can use it to warn about installs on unsupported Node.js versions, or to reject them when engine checks are strict.
- Updated dependencies
  - @backstage/cli-common@0.4.0
  - @backstage/cli-node@0.4.0

## 0.1.8-next.1

### Patch Changes

- 6cf146d: Added dependencies that these packages used without declaring them, so that they also work with package managers that don't hoist dependencies, such as pnpm: `esbuild` and `eslint` in `@backstage/cli-module-build`, `@typescript-eslint/parser` in `@backstage/cli-module-maintenance`, and `yaml` in `@backstage/cli-module-test-jest`.
- 17c05fa: Updated dependency `eslint` to `^8.57.1`.
- Updated dependencies
  - @backstage/cli-node@0.4.0-next.1

## 0.1.8-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.7-next.0

## 0.1.7

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.6
  - @backstage/cli-common@0.3.3

## 0.1.7-next.1

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.6-next.2
  - @backstage/cli-common@0.3.3-next.0

## 0.1.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.6-next.0

## 0.1.6

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.5
  - @backstage/cli-common@0.3.2

## 0.1.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.5-next.0
  - @backstage/cli-common@0.3.2-next.0

## 0.1.5

### Patch Changes

- 89743dc: Replaced the deprecated dependency used by `repo list-deprecations` with the equivalent TypeScript ESLint rule.
- Updated dependencies
  - @backstage/cli-common@0.3.1

## 0.1.5-next.0

### Patch Changes

- 89743dc: Replaced the deprecated dependency used by `repo list-deprecations` with the equivalent TypeScript ESLint rule.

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

- Updated dependencies
  - @backstage/cli-common@0.2.1
  - @backstage/cli-node@0.3.1

## 0.1.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.2.1-next.0
  - @backstage/cli-node@0.3.1-next.0

## 0.1.0

### Minor Changes

- 329f394: Initial release of the CLI module packages. Each module provides a set of commands that can be discovered automatically by `@backstage/cli` or executed standalone.

### Patch Changes

- f189d8f: Added auto-fill of `backstage.pluginPackage` metadata for known plugins during `repo fix`.
- Updated dependencies
  - @backstage/cli-node@0.3.0
  - @backstage/cli-common@0.2.0
