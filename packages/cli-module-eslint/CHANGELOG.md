# @backstage/cli-module-eslint

## 0.1.2-next.2

### Patch Changes

- 6b06b0c: The `package lint` and `repo lint` commands now support the ESLint flat config format. Like the `eslint` command, they use flat config when an `eslint.config.js`, `eslint.config.mjs`, or `eslint.config.cjs` file is found in the package directory or one of its parent directories, or when `ESLINT_USE_FLAT_CONFIG=true` is set, and the `.eslintrc` format otherwise.
- Updated dependencies
  - @backstage/eslint-plugin@0.4.1-next.1

## 0.1.2-next.1

### Patch Changes

- 7b95998: Common libraries now get a lint error for `lodash/*` imports without a file extension, since they break ESM consumers.
- Updated dependencies
  - @backstage/cli-node@0.5.0-next.1
  - @backstage/cli-common@0.4.1-next.1

## 0.1.2-next.0

### Patch Changes

- 10ba906: Commands now tell the package manager workspace apart from the Backstage installation inside it, as groundwork for pnpm support. In a Yarn workspace both are the same directory, so nothing changes.
- f963dc7: Added experimental support for pnpm workspaces. Commands detect pnpm from the `packageManager` or `devEngines.packageManager` field of the root `package.json`, from `pnpm-lock.yaml`, or from `pnpm-workspace.yaml`, and then run pnpm and read `pnpm-lock.yaml` where they would run Yarn and read `yarn.lock`. pnpm 11.28 or a later 11.x release, or pnpm 12.7 or later, is required by the commands that run pnpm. Commands that only read the project files, such as `repo test`, also work where pnpm is not installed, for example in the sandbox of a build system. Yarn projects are detected and handled as before. A Backstage installation can also live in a subdirectory of a larger pnpm workspace, where its `backstage.json` file marks its root. Commands then read the configuration and the root `package.json` from there and work on the workspace packages inside it, while the lockfile and package manager settings are read from the root of the workspace.
- 7cbf0ab: When the success cache is enabled but the lockfile can't be read, `repo lint` and `repo test` now warn and run without the cache instead of failing.
- Updated dependencies
  - @backstage/cli-node@0.5.0-next.0
  - @backstage/cli-common@0.4.1-next.0
  - @backstage/eslint-plugin@0.4.1-next.0

## 0.1.1

### Patch Changes

- cf5ab8e: Split the ESLint implementation of the lint commands out of `@backstage/cli-module-lint` and into a new `@backstage/cli-module-eslint` package, which registers the `package lint` and `repo lint` commands. `@backstage/cli-module-lint` now registers the shared `repo run lint` target instead, so that the modules providing `package lint` implementations no longer need to keep their own copies of the target definition in sync. No action is needed if you rely on `@backstage/cli-defaults`, which now wires the ESLint module; if you install CLI modules individually, depend on `@backstage/cli-module-eslint` for the lint commands alongside `@backstage/cli-module-lint` for the run target.
- 3b1a6ec: Fixed `repo lint` failing with strict `node_modules` layouts such as pnpm's isolated linker. The lint workers now receive the `eslint` and `globby` module paths resolved from `@backstage/cli-module-eslint` itself, instead of resolving them from the current working directory inside the worker.

  Fixed `package lint` and `repo lint` failing to load the default formatter with strict `node_modules` layouts. The default formatter, including when it is selected with the `friendly` shorthand, is now resolved from `@backstage/cli-module-eslint`, while custom formatter names and paths are left unchanged.

- 6f5b4ca: Replaced the direct dependency on `fs-extra` with built-in Node.js file system APIs.
- 3dd223d: Removed unused runtime dependencies.
- Updated dependencies
  - @backstage/cli-common@0.4.0
  - @backstage/cli-node@0.4.0
  - @backstage/eslint-plugin@0.4.0
