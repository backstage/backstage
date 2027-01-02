# @backstage/cli-module-info

## 0.1.8-next.0

### Patch Changes

- 7cbf0ab: `info` now includes a `packageManager` field with the name and version of the package manager in its JSON output. For Yarn projects the `yarn` field is still there, and the text output shows the Yarn version as before. When the lockfile can't be read, `info` warns and leaves out the installed packages instead of failing. Local packages are now read from the workspace, so `info` also lists the ones with a `backstage` field that aren't linked into the root `node_modules`, or that the lockfile doesn't list, as in Yarn 1 projects.
- 10ba906: Commands now tell the package manager workspace apart from the Backstage installation inside it, as groundwork for pnpm support. In a Yarn workspace both are the same directory, so nothing changes.
- f963dc7: Added experimental support for pnpm workspaces. Commands detect pnpm from the `packageManager` or `devEngines.packageManager` field of the root `package.json`, from `pnpm-lock.yaml`, or from `pnpm-workspace.yaml`, and then run pnpm and read `pnpm-lock.yaml` where they would run Yarn and read `yarn.lock`. pnpm 11.28 or a later 11.x release, or pnpm 12.7 or later, is required by the commands that run pnpm. Commands that only read the project files, such as `repo test`, also work where pnpm is not installed, for example in the sandbox of a build system. Yarn projects are detected and handled as before. A Backstage installation can also live in a subdirectory of a larger pnpm workspace, where its `backstage.json` file marks its root. Commands then read the configuration and the root `package.json` from there and work on the workspace packages inside it, while the lockfile and package manager settings are read from the root of the workspace.
- Updated dependencies
  - @backstage/cli-node@0.5.0-next.0
  - @backstage/cli-common@0.4.1-next.0

## 0.1.7

### Patch Changes

- fe8fa4c: Published packages that run on Node.js now declare the Node.js versions they support in the `engines` field of their `package.json`. Package managers can use it to warn about installs on unsupported Node.js versions, or to reject them when engine checks are strict.
- Updated dependencies
  - @backstage/cli-common@0.4.0
  - @backstage/cli-node@0.4.0

## 0.1.7-next.1

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.4.0-next.1

## 0.1.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.7-next.0

## 0.1.6

### Patch Changes

- 1892d2f: chore(deps): bump `minimatch` from 10.2.6 to 11.0.1
- Updated dependencies
  - @backstage/cli-node@0.3.6
  - @backstage/cli-common@0.3.3

## 0.1.6-next.1

### Patch Changes

- 1892d2f: chore(deps): bump `minimatch` from 10.2.6 to 11.0.1
- Updated dependencies
  - @backstage/cli-node@0.3.6-next.2
  - @backstage/cli-common@0.3.3-next.0

## 0.1.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.6-next.0

## 0.1.5

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.5
  - @backstage/cli-common@0.3.2

## 0.1.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.5-next.0
  - @backstage/cli-common@0.3.2-next.0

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

- Updated dependencies
  - @backstage/cli-node@0.3.0
  - @backstage/cli-common@0.2.0
