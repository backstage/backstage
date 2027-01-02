# @backstage/cli-module-new

## 0.1.11-next.2

### Patch Changes

- e0d5495: New frontend plugins created with `backstage-cli new` now use version 3 of `msw` in their tests.

## 0.1.11-next.1

### Patch Changes

- f6023e6: In pnpm workspaces, `backstage-cli new` now writes `catalog:` for the dependencies of a new package that have an entry in the default catalog of `pnpm-workspace.yaml`, so that new packages work in repositories that require catalogs, for example through the `pnpm/json-enforce-catalog` lint rule. The peer dependencies of new plugins keep the ranges of the templates, so that they keep accepting every supported React version.
- 1020006: Updated to use the shared opaque type helper in `@backstage/types`. Existing type identifiers and supported versions are unchanged.
- Updated dependencies
  - @backstage/cli-node@0.5.0-next.1
  - @backstage/types@1.3.0-next.0
  - @backstage/errors@1.4.2-next.0
  - @backstage/cli-common@0.4.1-next.1

## 0.1.11-next.0

### Patch Changes

- 10ba906: Commands now tell the package manager workspace apart from the Backstage installation inside it, as groundwork for pnpm support. In a Yarn workspace both are the same directory, so nothing changes.
- 714b7b0: The `new` command now adds the dependency on a new plugin to the app or backend also when it runs in a subdirectory of the project. It used to fail there, or write the `package.json` to a path below the current directory.
- ef3b09d: `new` now stops, reports that it failed to create the package, and exits with a failing exit code when it gets a signal, for example from Ctrl+C, while it installs or lints, rather than carry on and report success.
- f963dc7: Added experimental support for pnpm workspaces. Commands detect pnpm from the `packageManager` or `devEngines.packageManager` field of the root `package.json`, from `pnpm-lock.yaml`, or from `pnpm-workspace.yaml`, and then run pnpm and read `pnpm-lock.yaml` where they would run Yarn and read `yarn.lock`. pnpm 11.28 or a later 11.x release, or pnpm 12.7 or later, is required by the commands that run pnpm. Commands that only read the project files, such as `repo test`, also work where pnpm is not installed, for example in the sandbox of a build system. Yarn projects are detected and handled as before. A Backstage installation can also live in a subdirectory of a larger pnpm workspace, where its `backstage.json` file marks its root. Commands then read the configuration and the root `package.json` from there and work on the workspace packages inside it, while the lockfile and package manager settings are read from the root of the workspace.
- Updated dependencies
  - @backstage/cli-node@0.5.0-next.0
  - @backstage/cli-common@0.4.1-next.0

## 0.1.10

### Patch Changes

- cf5ab8e: Moved the ESLint config factory from `@backstage/cli` to `@backstage/cli-module-eslint`, so that `@backstage/cli` no longer depends on ESLint and its plugins. The `.eslintrc.js` files of a project reference the factory through `@backstage/cli-module-eslint/config/factory`; the old `@backstage/cli/config/eslint-factory` path keeps working as a deprecated re-export, so existing projects keep linting until they are moved to the new path, and it will be removed after at least one minor release. `backstage-cli repo fix` rewrites the old require path in the `.eslintrc.js` files of all packages, so `yarn fix` moves a project to the new path in one step.
- fe8fa4c: Published packages that run on Node.js now declare the Node.js versions they support in the `engines` field of their `package.json`. Package managers can use it to warn about installs on unsupported Node.js versions, or to reject them when engine checks are strict.
- Updated dependencies
  - @backstage/cli-common@0.4.0
  - @backstage/cli-node@0.4.0
  - @backstage/errors@1.4.1

## 0.1.10-next.1

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.4.0-next.1

## 0.1.10-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.7-next.0

## 0.1.9

### Patch Changes

- b937434: Fixed `backstage-cli new` rewriting the entire `CODEOWNERS` file when an owner is provided. Existing content, including comments and formatting, is now preserved and a single repository-relative entry such as `/packages/my-lib/ @org/team` is appended, rather than an entry with an absolute filesystem path.
- c009ae4: The `frontend-plugin` template now declares package info: the generated `package.json` exports `./package.json`, and the plugin passes `info: { packageJson: () => import('../package.json') }` to `createFrontendPlugin`.
- 500f8ff: Templates now depend on `@testing-library/react` 16 together with `@testing-library/dom` 10, which React Testing Library 16 requires as a peer dependency and which matches `@backstage/frontend-test-utils`.
- c584676: Template version hints are now treated as a minimum version within their caret range, that is the same major version, or the same minor version for `0.x` hints. When the lockfile already contains a range for a dependency that resolves to the hinted version or a newer compatible one, `backstage-cli new` reuses the highest such range instead of adding an older one, which avoids duplicate dependency versions.
- e769ccb: Fix an issue where creating a new package with the `cli-module` role would crash during the installation phase due to an unhandled role mapping.
- 33894d6: Fixed an issue where scaffolding templates on Windows could generate corrupted file names for files in subdirectories.
- Updated dependencies
  - @backstage/cli-node@0.3.6
  - @backstage/errors@1.4.0
  - @backstage/cli-common@0.3.3

## 0.1.9-next.2

### Patch Changes

- b937434: Fixed `backstage-cli new` rewriting the entire `CODEOWNERS` file when an owner is provided. Existing content, including comments and formatting, is now preserved and a single repository-relative entry such as `/packages/my-lib/ @org/team` is appended, rather than an entry with an absolute filesystem path.
- c009ae4: The `frontend-plugin` template now declares package info: the generated `package.json` exports `./package.json`, and the plugin passes `info: { packageJson: () => import('../package.json') }` to `createFrontendPlugin`.
- 500f8ff: Templates now depend on `@testing-library/react` 16 together with `@testing-library/dom` 10, which React Testing Library 16 requires as a peer dependency and which matches `@backstage/frontend-test-utils`.
- c584676: Template version hints are now treated as a minimum version within their caret range, that is the same major version, or the same minor version for `0.x` hints. When the lockfile already contains a range for a dependency that resolves to the hinted version or a newer compatible one, `backstage-cli new` reuses the highest such range instead of adding an older one, which avoids duplicate dependency versions.
- Updated dependencies
  - @backstage/cli-node@0.3.6-next.2
  - @backstage/errors@1.4.0-next.0
  - @backstage/cli-common@0.3.3-next.0

## 0.1.9-next.1

### Patch Changes

- e769ccb: Fix an issue where creating a new package with the `cli-module` role would crash during the installation phase due to an unhandled role mapping.
- 33894d6: Fixed an issue where scaffolding templates on Windows could generate corrupted file names for files in subdirectories.
- Updated dependencies
  - @backstage/cli-node@0.3.6-next.1

## 0.1.9-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.6-next.0

## 0.1.8

### Patch Changes

- e4597ce: Updated the `plugin-web-library` template to use `@backstage/ui` instead of the deprecated `@material-ui/core`.
- b717df2: Switched to version 4 of `zod` for internal validation. Validation errors for invalid templates now use the updated, more descriptive `zod` wording.
- Updated dependencies
  - @backstage/cli-node@0.3.5
  - @backstage/errors@1.3.2
  - @backstage/cli-common@0.3.2

## 0.1.8-next.1

### Patch Changes

- e4597ce: Updated the `plugin-web-library` template to use `@backstage/ui` instead of the deprecated `@material-ui/core`.

## 0.1.8-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.5-next.0
  - @backstage/errors@1.3.2-next.0
  - @backstage/cli-common@0.3.2-next.0

## 0.1.7

### Patch Changes

- 33c8190: Updated the frontend plugin templates to use MSW 2 for generated tests.
- 4cba335: Fixes published entry point configurations so it can be imported reliably in Jest/Node resolution.
- Updated dependencies
  - @backstage/cli-common@0.3.1

## 0.1.7-next.0

### Patch Changes

- 4cba335: Fixes published entry point configurations so it can be imported reliably in Jest/Node resolution.

## 0.1.6

### Patch Changes

- 90ef477: Added a new `permission-policy-module` template for scaffolding custom permission policies via `backstage-cli new`. The template generates a backend module that wires a `PermissionPolicy` implementation into the permission backend using the `policyExtensionPoint`, along with a test example.
- 88b2bbf: Added a `search-collator-module` template for scaffolding new search collator modules via `backstage-cli new`.
- 2c7cc55: Added a new `catalog-processor-module` template for scaffolding catalog processor modules via `backstage-cli new`.
- 8ccc09b: Fixed `yarn new` failing with "No version available" for several templates by adding missing packages to the version map.
- 0e6007f: Updated the `plugin-web-library` template to use `toastApiRef` from `@backstage/frontend-plugin-api` instead of the deprecated `alertApiRef` from `@backstage/core-plugin-api`.
- 90bbc2e: Added `UserInfoService` to the `permission-policy-module` template so that scaffolded permission policies have the service already wired up for ownership lookups.
- 10887f4: Fixed generated frontend plugin tables to identify their row header, and added the associated backend plugin package as a development dependency of generated backend plugin modules.

## 0.1.6-next.0

### Patch Changes

- 90ef477: Added a new `permission-policy-module` template for scaffolding custom permission policies via `backstage-cli new`. The template generates a backend module that wires a `PermissionPolicy` implementation into the permission backend using the `policyExtensionPoint`, along with a test example.
- 88b2bbf: Added a `search-collator-module` template for scaffolding new search collator modules via `backstage-cli new`.
- 2c7cc55: Added a new `catalog-processor-module` template for scaffolding catalog processor modules via `backstage-cli new`.
- 0e6007f: Updated the `plugin-web-library` template to use `toastApiRef` from `@backstage/frontend-plugin-api` instead of the deprecated `alertApiRef` from `@backstage/core-plugin-api`.
- 90bbc2e: Added `UserInfoService` to the `permission-policy-module` template so that scaffolded permission policies have the service already wired up for ownership lookups.
- 10887f4: Fixed generated frontend plugin tables to identify their row header, and added the associated backend plugin package as a development dependency of generated backend plugin modules.

## 0.1.5

### Patch Changes

- 28c1c1c: Synced zod-validation-error versions between packages
- Updated dependencies
  - @backstage/cli-common@0.3.0
  - @backstage/cli-node@0.3.4

## 0.1.5-next.1

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.3.0-next.0
  - @backstage/cli-node@0.3.4-next.0

## 0.1.5-next.0

### Patch Changes

- 28c1c1c: Synced zod-validation-error versions between packages

## 0.1.4

### Patch Changes

- 4014819: Added a new `scaffolder-field-extension-module` template for scaffolding custom Scaffolder form field extensions via `backstage-cli new`.
- 696c78c: The `--help` output for commands now shows a generated usage line that lists the available flags and any positional arguments the command accepts.
- 2e6ffe6: Updated the standalone CLI executable to use the new CLI module runner.
- Updated dependencies
  - @backstage/cli-node@0.3.3

## 0.1.4-next.0

### Patch Changes

- 4014819: Added a new `scaffolder-field-extension-module` template for scaffolding custom Scaffolder form field extensions via `backstage-cli new`.

## 0.1.3

### Patch Changes

- e9b78e9: Removed the `uuid` dependency and replaced usage with the built-in `crypto.randomUUID()`.
- Updated dependencies
  - @backstage/errors@1.3.1
  - @backstage/cli-node@0.3.2
  - @backstage/cli-common@0.2.2

## 0.1.3-next.1

### Patch Changes

- e9b78e9: Removed the `uuid` dependency and replaced usage with the built-in `crypto.randomUUID()`.
- Updated dependencies
  - @backstage/cli-node@0.3.2-next.1

## 0.1.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/errors@1.3.1-next.0
  - @backstage/cli-common@0.2.2-next.0
  - @backstage/cli-node@0.3.2-next.0

## 0.1.2

### Patch Changes

- 64a91d0: Rename the legacy `frontend-plugin` to `frontend-plugin-legacy`
- 482ceed: Migrated from `assertError` to `toError` for error handling.
- 2b4f97a: Updated frontend-plugin template to provide a todo list visualization compatible with the backend plugin.
- Updated dependencies
  - @backstage/errors@1.3.0
  - @backstage/cli-common@0.2.1
  - @backstage/cli-node@0.3.1

## 0.1.2-next.2

### Patch Changes

- 482ceed: Migrated from `assertError` to `toError` for error handling.
- Updated dependencies
  - @backstage/errors@1.3.0-next.0
  - @backstage/cli-common@0.2.1-next.1
  - @backstage/cli-node@0.3.1-next.1

## 0.1.1-next.1

### Patch Changes

- 64a91d0: Rename the legacy `frontend-plugin` to `frontend-plugin-legacy`

## 0.1.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.2.1-next.0
  - @backstage/cli-node@0.3.1-next.0
  - @backstage/errors@1.2.7

## 0.1.0

### Minor Changes

- 329f394: Initial release of the CLI module packages. Each module provides a set of commands that can be discovered automatically by `@backstage/cli` or executed standalone.

### Patch Changes

- edf2b77: Added support for the `cli-module` template role for scaffolding new CLI module packages.
- ea90ab0: The built-in `yarn new` templates have been moved to this package from `@backstage/cli`. The default template references have been updated from `@backstage/cli/templates/*` to `@backstage/cli-module-new/templates/*`. Existing references to `@backstage/cli/templates/*` in your root `package.json` will continue to work through a backwards compatibility rewrite.
- ebeb0d4: Updated the new frontend plugin template to use `@backstage/frontend-dev-utils` in its `dev/` entry point instead of wiring `createApp` manually. Generated plugins now get the same dev app helper setup as the built-in examples.
- 971cc94: The `new` command now prompts for the plugin package name when creating plugin modules, in order to properly populate the `package.json` file.
- a49a40d: Updated dependency `zod` to `^3.25.76 || ^4.0.0` & migrated to `/v3` or `/v4` imports.
- Updated dependencies
  - @backstage/cli-node@0.3.0
  - @backstage/cli-common@0.2.0
