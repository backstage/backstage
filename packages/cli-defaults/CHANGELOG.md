# @backstage/cli-defaults

## 0.1.10-next.1

### Patch Changes

- Updated dependencies
  - @backstage/cli-module-build@0.3.0-next.2
  - @backstage/cli-module-config@0.1.11-next.2
  - @backstage/cli-module-eslint@0.1.2-next.2
  - @backstage/cli-module-maintenance@0.1.9-next.2
  - @backstage/cli-module-auth@0.1.8-next.2
  - @backstage/cli-module-test-jest@0.1.10-next.2
  - @backstage/cli-module-migrate@0.2.5-next.2
  - @backstage/cli-module-new@0.1.11-next.2

## 0.1.10-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.5.0-next.0
  - @backstage/cli-module-migrate@0.2.5-next.0
  - @backstage/cli-module-info@0.1.8-next.0
  - @backstage/cli-module-build@0.2.1-next.0
  - @backstage/cli-module-config@0.1.11-next.0
  - @backstage/cli-module-eslint@0.1.2-next.0
  - @backstage/cli-module-github@0.1.8-next.0
  - @backstage/cli-module-maintenance@0.1.9-next.0
  - @backstage/cli-module-new@0.1.11-next.0
  - @backstage/cli-module-translations@0.1.8-next.0
  - @backstage/cli-module-test-jest@0.1.10-next.0
  - @backstage/cli-module-actions@0.1.7-next.0
  - @backstage/cli-module-auth@0.1.8-next.0
  - @backstage/cli-module-catalog@0.2.3-next.0
  - @backstage/cli-module-lint@0.2.1-next.0
  - @backstage/cli-module-package-manager-yarn@0.1.7-next.0
  - @backstage/cli-module-scaffolder@0.2.3-next.0
  - @backstage/cli-module-search@0.2.3-next.0

## 0.1.9

### Patch Changes

- 8d864de: Added the missing dependency on `@backstage/cli-node`, which the published types import.
- cf5ab8e: Split the ESLint implementation of the lint commands out of `@backstage/cli-module-lint` and into a new `@backstage/cli-module-eslint` package, which registers the `package lint` and `repo lint` commands. `@backstage/cli-module-lint` now registers the shared `repo run lint` target instead, so that the modules providing `package lint` implementations no longer need to keep their own copies of the target definition in sync. No action is needed if you rely on `@backstage/cli-defaults`, which now wires the ESLint module; if you install CLI modules individually, depend on `@backstage/cli-module-eslint` for the lint commands alongside `@backstage/cli-module-lint` for the run target.
- fe8fa4c: Published packages that run on Node.js now declare the Node.js versions they support in the `engines` field of their `package.json`. Package managers can use it to warn about installs on unsupported Node.js versions, or to reject them when engine checks are strict.
- Updated dependencies
  - @backstage/cli-module-build@0.2.0
  - @backstage/cli-module-maintenance@0.1.8
  - @backstage/cli-module-test-jest@0.1.9
  - @backstage/cli-node@0.4.0
  - @backstage/cli-module-auth@0.1.7
  - @backstage/cli-module-eslint@0.1.1
  - @backstage/cli-module-lint@0.2.0
  - @backstage/cli-module-migrate@0.2.4
  - @backstage/cli-module-new@0.1.10
  - @backstage/cli-module-github@0.1.7
  - @backstage/cli-module-actions@0.1.6
  - @backstage/cli-module-catalog@0.2.2
  - @backstage/cli-module-config@0.1.10
  - @backstage/cli-module-info@0.1.7
  - @backstage/cli-module-package-manager-yarn@0.1.6
  - @backstage/cli-module-scaffolder@0.2.2
  - @backstage/cli-module-search@0.2.2
  - @backstage/cli-module-translations@0.1.7

## 0.1.9-next.1

### Patch Changes

- 8d864de: Added the missing dependency on `@backstage/cli-node`, which the published types import.
- Updated dependencies
  - @backstage/cli-module-build@0.2.0-next.1
  - @backstage/cli-module-maintenance@0.1.8-next.1
  - @backstage/cli-module-test-jest@0.1.9-next.1
  - @backstage/cli-node@0.4.0-next.1
  - @backstage/cli-module-auth@0.1.7-next.1
  - @backstage/cli-module-migrate@0.2.4-next.1
  - @backstage/cli-module-lint@0.1.8-next.1
  - @backstage/cli-module-actions@0.1.6-next.1
  - @backstage/cli-module-new@0.1.10-next.1
  - @backstage/cli-module-package-manager-yarn@0.1.6-next.1
  - @backstage/cli-module-catalog@0.2.2-next.1
  - @backstage/cli-module-config@0.1.10-next.1
  - @backstage/cli-module-github@0.1.7-next.1
  - @backstage/cli-module-info@0.1.7-next.1
  - @backstage/cli-module-scaffolder@0.2.2-next.1
  - @backstage/cli-module-search@0.2.2-next.1
  - @backstage/cli-module-translations@0.1.7-next.1

## 0.1.9-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-module-build@0.2.0-next.0
  - @backstage/cli-module-package-manager-yarn@0.1.6-next.0
  - @backstage/cli-module-actions@0.1.6-next.0
  - @backstage/cli-module-auth@0.1.7-next.0
  - @backstage/cli-module-catalog@0.2.2-next.0
  - @backstage/cli-module-config@0.1.10-next.0
  - @backstage/cli-module-github@0.1.7-next.0
  - @backstage/cli-module-info@0.1.7-next.0
  - @backstage/cli-module-lint@0.1.8-next.0
  - @backstage/cli-module-maintenance@0.1.8-next.0
  - @backstage/cli-module-migrate@0.2.4-next.0
  - @backstage/cli-module-new@0.1.10-next.0
  - @backstage/cli-module-scaffolder@0.2.2-next.0
  - @backstage/cli-module-search@0.2.2-next.0
  - @backstage/cli-module-test-jest@0.1.9-next.0
  - @backstage/cli-module-translations@0.1.7-next.0

## 0.1.8

### Patch Changes

- Updated dependencies
  - @backstage/cli-module-auth@0.1.6
  - @backstage/cli-module-new@0.1.9
  - @backstage/cli-module-info@0.1.6
  - @backstage/cli-module-migrate@0.2.3
  - @backstage/cli-module-build@0.1.10
  - @backstage/cli-module-test-jest@0.1.8
  - @backstage/cli-module-package-manager-yarn@0.1.5
  - @backstage/cli-module-actions@0.1.5
  - @backstage/cli-module-catalog@0.2.1
  - @backstage/cli-module-config@0.1.9
  - @backstage/cli-module-github@0.1.6
  - @backstage/cli-module-lint@0.1.7
  - @backstage/cli-module-maintenance@0.1.7
  - @backstage/cli-module-scaffolder@0.2.1
  - @backstage/cli-module-search@0.2.1
  - @backstage/cli-module-translations@0.1.6

## 0.1.8-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-module-auth@0.1.6-next.0
  - @backstage/cli-module-package-manager-yarn@0.1.5-next.0
  - @backstage/cli-module-actions@0.1.5-next.0
  - @backstage/cli-module-build@0.1.10-next.0
  - @backstage/cli-module-catalog@0.2.1-next.0
  - @backstage/cli-module-config@0.1.9-next.0
  - @backstage/cli-module-github@0.1.6-next.0
  - @backstage/cli-module-info@0.1.6-next.0
  - @backstage/cli-module-lint@0.1.7-next.0
  - @backstage/cli-module-maintenance@0.1.7-next.0
  - @backstage/cli-module-migrate@0.2.3-next.0
  - @backstage/cli-module-new@0.1.9-next.0
  - @backstage/cli-module-scaffolder@0.2.1-next.0
  - @backstage/cli-module-search@0.2.1-next.0
  - @backstage/cli-module-test-jest@0.1.8-next.0
  - @backstage/cli-module-translations@0.1.6-next.0

## 0.1.7

### Patch Changes

- Updated dependencies
  - @backstage/cli-module-catalog@0.2.0
  - @backstage/cli-module-scaffolder@0.2.0
  - @backstage/cli-module-search@0.2.0
  - @backstage/cli-module-test-jest@0.1.7
  - @backstage/cli-module-new@0.1.8
  - @backstage/cli-module-build@0.1.9
  - @backstage/cli-module-package-manager-yarn@0.1.3
  - @backstage/cli-module-actions@0.1.4
  - @backstage/cli-module-auth@0.1.5
  - @backstage/cli-module-config@0.1.8
  - @backstage/cli-module-github@0.1.5
  - @backstage/cli-module-info@0.1.5
  - @backstage/cli-module-lint@0.1.6
  - @backstage/cli-module-maintenance@0.1.6
  - @backstage/cli-module-migrate@0.2.2
  - @backstage/cli-module-translations@0.1.5

## 0.1.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-module-catalog@0.2.0-next.0
  - @backstage/cli-module-scaffolder@0.2.0-next.0
  - @backstage/cli-module-search@0.2.0-next.0
  - @backstage/cli-module-test-jest@0.1.7-next.0
  - @backstage/cli-module-package-manager-yarn@0.1.3-next.0
  - @backstage/cli-module-actions@0.1.4-next.0
  - @backstage/cli-module-auth@0.1.5-next.0
  - @backstage/cli-module-build@0.1.9-next.0
  - @backstage/cli-module-config@0.1.8-next.0
  - @backstage/cli-module-github@0.1.5-next.0
  - @backstage/cli-module-info@0.1.5-next.0
  - @backstage/cli-module-lint@0.1.6-next.0
  - @backstage/cli-module-maintenance@0.1.6-next.0
  - @backstage/cli-module-migrate@0.2.2-next.0
  - @backstage/cli-module-new@0.1.8-next.0
  - @backstage/cli-module-translations@0.1.5-next.0

## 0.1.6

### Patch Changes

- de957f6: Added `@backstage/cli-module-package-manager-yarn` with `backstage-cli pm
verify-patches` to validate Yarn patch references, local patch files,
  lockfile consistency, and patched Backstage package versions against the
  selected Backstage release. The command is included in
  `@backstage/cli-defaults`.
- Updated dependencies
  - @backstage/cli-module-package-manager-yarn@0.1.1
  - @backstage/cli-module-maintenance@0.1.5
  - @backstage/cli-module-build@0.1.8
  - @backstage/cli-module-new@0.1.7
  - @backstage/cli-module-test-jest@0.1.6
  - @backstage/cli-module-config@0.1.7

## 0.1.6-next.2

### Patch Changes

- Updated dependencies
  - @backstage/cli-module-maintenance@0.1.5-next.0
  - @backstage/cli-module-build@0.1.8-next.2
  - @backstage/cli-module-package-manager-yarn@0.1.1-next.1
  - @backstage/cli-module-config@0.1.7-next.0

## 0.1.6-next.1

### Patch Changes

- de957f6: Added `@backstage/cli-module-package-manager-yarn` with `backstage-cli pm
verify-patches` to validate Yarn patch references, local patch files,
  lockfile consistency, and patched Backstage package versions against the
  selected Backstage release. The command is included in
  `@backstage/cli-defaults`.
- Updated dependencies
  - @backstage/cli-module-package-manager-yarn@0.1.1-next.0
  - @backstage/cli-module-build@0.1.8-next.1

## 0.1.6-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-module-build@0.1.8-next.0
  - @backstage/cli-module-new@0.1.7-next.0

## 0.1.5

### Patch Changes

- Updated dependencies
  - @backstage/cli-module-new@0.1.6
  - @backstage/cli-module-build@0.1.7
  - @backstage/cli-module-test-jest@0.1.5
  - @backstage/cli-module-config@0.1.6
  - @backstage/cli-module-lint@0.1.5
  - @backstage/cli-module-migrate@0.2.1

## 0.1.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-module-new@0.1.6-next.0
  - @backstage/cli-module-build@0.1.7-next.0
  - @backstage/cli-module-test-jest@0.1.5-next.0
  - @backstage/cli-module-config@0.1.6-next.0
  - @backstage/cli-module-lint@0.1.5-next.0

## 0.1.4

### Patch Changes

- Updated dependencies
  - @backstage/cli-module-build@0.1.5
  - @backstage/cli-module-migrate@0.2.0
  - @backstage/cli-module-new@0.1.5
  - @backstage/cli-module-actions@0.1.3
  - @backstage/cli-module-auth@0.1.4
  - @backstage/cli-module-config@0.1.4
  - @backstage/cli-module-github@0.1.4
  - @backstage/cli-module-info@0.1.4
  - @backstage/cli-module-lint@0.1.4
  - @backstage/cli-module-maintenance@0.1.4
  - @backstage/cli-module-test-jest@0.1.4
  - @backstage/cli-module-translations@0.1.4

## 0.1.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/cli-module-migrate@0.2.0-next.0
  - @backstage/cli-module-build@0.1.5-next.2
  - @backstage/cli-module-config@0.1.4-next.1
  - @backstage/cli-module-github@0.1.4-next.0
  - @backstage/cli-module-info@0.1.4-next.0
  - @backstage/cli-module-lint@0.1.4-next.0
  - @backstage/cli-module-maintenance@0.1.4-next.0
  - @backstage/cli-module-new@0.1.5-next.1
  - @backstage/cli-module-test-jest@0.1.4-next.0
  - @backstage/cli-module-translations@0.1.4-next.0
  - @backstage/cli-module-actions@0.1.3-next.0
  - @backstage/cli-module-auth@0.1.4-next.0

## 0.1.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-module-build@0.1.5-next.0
  - @backstage/cli-module-new@0.1.5-next.0
  - @backstage/cli-module-config@0.1.4-next.0

## 0.1.3

### Patch Changes

- Updated dependencies
  - @backstage/cli-module-new@0.1.4
  - @backstage/cli-module-actions@0.1.2
  - @backstage/cli-module-auth@0.1.3
  - @backstage/cli-module-build@0.1.4
  - @backstage/cli-module-config@0.1.3
  - @backstage/cli-module-github@0.1.3
  - @backstage/cli-module-info@0.1.3
  - @backstage/cli-module-lint@0.1.3
  - @backstage/cli-module-maintenance@0.1.3
  - @backstage/cli-module-migrate@0.1.3
  - @backstage/cli-module-test-jest@0.1.3
  - @backstage/cli-module-translations@0.1.3

## 0.1.3-next.1

### Patch Changes

- Updated dependencies
  - @backstage/cli-module-new@0.1.4-next.0

## 0.1.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-module-build@0.1.4-next.0

## 0.1.2

### Patch Changes

- Updated dependencies
  - @backstage/cli-module-build@0.1.3
  - @backstage/cli-module-new@0.1.3
  - @backstage/cli-module-actions@0.1.1
  - @backstage/cli-module-auth@0.1.2
  - @backstage/cli-module-config@0.1.2
  - @backstage/cli-module-github@0.1.2
  - @backstage/cli-module-info@0.1.2
  - @backstage/cli-module-lint@0.1.2
  - @backstage/cli-module-maintenance@0.1.2
  - @backstage/cli-module-migrate@0.1.2
  - @backstage/cli-module-test-jest@0.1.2
  - @backstage/cli-module-translations@0.1.2

## 0.1.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-module-build@0.1.3-next.0
  - @backstage/cli-module-actions@0.1.1-next.0
  - @backstage/cli-module-auth@0.1.2-next.0
  - @backstage/cli-module-migrate@0.1.2-next.0
  - @backstage/cli-module-new@0.1.3-next.0
  - @backstage/cli-module-config@0.1.2-next.0
  - @backstage/cli-module-github@0.1.2-next.0
  - @backstage/cli-module-info@0.1.2-next.0
  - @backstage/cli-module-lint@0.1.2-next.0
  - @backstage/cli-module-maintenance@0.1.2-next.0
  - @backstage/cli-module-test-jest@0.1.2-next.0
  - @backstage/cli-module-translations@0.1.2-next.0

## 0.1.1

### Patch Changes

- Updated dependencies
  - @backstage/cli-module-new@0.1.2
  - @backstage/cli-module-auth@0.1.1
  - @backstage/cli-module-build@0.1.1
  - @backstage/cli-module-test-jest@0.1.1
  - @backstage/cli-module-migrate@0.1.1
  - @backstage/cli-module-actions@0.1.0
  - @backstage/cli-module-config@0.1.1
  - @backstage/cli-module-github@0.1.1
  - @backstage/cli-module-info@0.1.1
  - @backstage/cli-module-lint@0.1.1
  - @backstage/cli-module-maintenance@0.1.1
  - @backstage/cli-module-translations@0.1.1

## 0.1.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-module-build@0.1.1-next.0
  - @backstage/cli-module-config@0.1.1-next.0
  - @backstage/cli-module-github@0.1.1-next.0
  - @backstage/cli-module-info@0.1.1-next.0
  - @backstage/cli-module-lint@0.1.1-next.0
  - @backstage/cli-module-maintenance@0.1.1-next.0
  - @backstage/cli-module-migrate@0.1.1-next.0
  - @backstage/cli-module-new@0.1.1-next.0
  - @backstage/cli-module-test-jest@0.1.1-next.0
  - @backstage/cli-module-translations@0.1.1-next.0
  - @backstage/cli-module-actions@0.0.2-next.0
  - @backstage/cli-module-auth@0.1.1-next.0

## 0.1.0

### Minor Changes

- 7781ae5: Introduced `@backstage/cli-defaults`, a convenience package that bundles all standard Backstage CLI modules. Install this single package as a `devDependency` to get the full default set of CLI commands without listing each module individually.

### Patch Changes

- 42960f1: Added `@backstage/cli-module-actions` to the default set of CLI modules.
- Updated dependencies
  - @backstage/cli-module-actions@0.0.1
  - @backstage/cli-module-new@0.1.0
  - @backstage/cli-module-maintenance@0.1.0
  - @backstage/cli-module-build@0.1.0
  - @backstage/cli-module-auth@0.1.0
  - @backstage/cli-module-config@0.1.0
  - @backstage/cli-module-github@0.1.0
  - @backstage/cli-module-info@0.1.0
  - @backstage/cli-module-lint@0.1.0
  - @backstage/cli-module-migrate@0.1.0
  - @backstage/cli-module-test-jest@0.1.0
  - @backstage/cli-module-translations@0.1.0
