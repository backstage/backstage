# @backstage/cli-module-plugin-analyzer

## 0.1.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.5.0-next.1
  - @backstage/module-federation-common@0.1.9-next.0
  - @backstage/cli-common@0.4.1-next.1

## 0.1.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.5.0-next.0
  - @backstage/cli-common@0.4.1-next.0

## 0.1.0

### Minor Changes

- 7c64d87: Added an opt-in CLI module to measure the eager size of frontend feature entry points and check a repository-wide compressed byte budget with per-package overrides in CI. Over-budget entries show the feature's own size and its largest dependencies, with a representative import path for each traceable dependency. Use `--output json` for a machine-readable report.

### Patch Changes

- fe8fa4c: Published packages that run on Node.js now declare the Node.js versions they support in the `engines` field of their `package.json`. Package managers can use it to warn about installs on unsupported Node.js versions, or to reject them when engine checks are strict.
- Updated dependencies
  - @backstage/cli-common@0.4.0
  - @backstage/cli-node@0.4.0
  - @backstage/module-federation-common@0.1.8

## 0.1.0-next.0

### Minor Changes

- 7c64d87: Added an opt-in CLI module to measure the eager size of frontend feature entry points and check a repository-wide compressed byte budget with per-package overrides in CI. Over-budget entries show the feature's own size and its largest dependencies, with a representative import path for each traceable dependency. Use `--output json` for a machine-readable report.

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.4.0-next.1
  - @backstage/module-federation-common@0.1.8-next.0
