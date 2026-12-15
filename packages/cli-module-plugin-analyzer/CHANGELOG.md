# @backstage/cli-module-plugin-analyzer

## 0.1.0-next.0

### Minor Changes

- 7c64d87: Added an opt-in CLI module to measure the eager size of frontend feature entry points and check a repository-wide compressed byte budget with per-package overrides in CI. Over-budget entries show the feature's own size and its largest dependencies, with a representative import path for each traceable dependency. Use `--output json` for a machine-readable report.

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.4.0-next.1
  - @backstage/module-federation-common@0.1.8-next.0
