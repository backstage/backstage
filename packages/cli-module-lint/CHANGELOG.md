# @backstage/cli-module-lint

## 0.2.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.5.0-next.0

## 0.2.0

### Minor Changes

- cf5ab8e: Split the ESLint implementation of the lint commands out of `@backstage/cli-module-lint` and into a new `@backstage/cli-module-eslint` package, which registers the `package lint` and `repo lint` commands. `@backstage/cli-module-lint` now registers the shared `repo run lint` target instead, so that the modules providing `package lint` implementations no longer need to keep their own copies of the target definition in sync. No action is needed if you rely on `@backstage/cli-defaults`, which now wires the ESLint module; if you install CLI modules individually, depend on `@backstage/cli-module-eslint` for the lint commands alongside `@backstage/cli-module-lint` for the run target.

### Patch Changes

- 2b55e02: `repo lint` no longer treats scripts such as `backstage-cli package lint-docs` as `package lint` scripts.
- 17c05fa: Updated dependency `eslint` to `^8.57.1`.
- c3b785d: The lint module's `package lint` command can now be run across the repository with the new `backstage-cli repo run lint` target. Each package that lints through the Backstage CLI runs `package lint` in its own process, so a repository can adopt a per-package lint engine without changing its lint scripts. The existing `repo lint` and `package lint` commands are unchanged.
- fe8fa4c: Published packages that run on Node.js now declare the Node.js versions they support in the `engines` field of their `package.json`. Package managers can use it to warn about installs on unsupported Node.js versions, or to reject them when engine checks are strict.
- 23be6d3: CLI modules can register a `backstage-cli repo run` target directly, separately from any command, which makes it possible to share one target between several implementations of the same command. The `lint` target is registered once by `@backstage/cli-module-lint` this way, instead of being duplicated in every module that provides a `package lint` command, so its definition no longer needs to be kept in sync by hand. The command graph also treats re-registration of a command by the same module as a no-op rather than an error, which makes module aliasing and duplicated module copies from dependency resolution safe.
- Updated dependencies
  - @backstage/cli-node@0.4.0

## 0.1.8-next.1

### Patch Changes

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

- 4d7b153: chore(deps): bump `shell-quote` from 1.8.4 to 1.9.0

## 0.1.5-next.0

### Patch Changes

- 4d7b153: chore(deps): bump `shell-quote` from 1.8.4 to 1.9.0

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
