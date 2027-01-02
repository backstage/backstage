# @backstage/cli-module-config

## 0.1.11-next.2

### Patch Changes

- 6dc541f: Fixed commands that use the configuration schema, such as `config:check` and frontend builds, ignoring the schemas of the packages in your project when those can't be resolved by name, for example with pnpm and `hoist: false`.
- Updated dependencies
  - @backstage/config-loader@1.11.7-next.2

## 0.1.11-next.1

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.5.0-next.1
  - @backstage/types@1.3.0-next.0
  - @backstage/config@1.3.13-next.0
  - @backstage/config-loader@1.11.7-next.1
  - @backstage/cli-common@0.4.1-next.1

## 0.1.11-next.0

### Patch Changes

- 10ba906: Commands now tell the package manager workspace apart from the Backstage installation inside it, as groundwork for pnpm support. In a Yarn workspace both are the same directory, so nothing changes.
- Updated dependencies
  - @backstage/cli-node@0.5.0-next.0
  - @backstage/cli-common@0.4.1-next.0
  - @backstage/config-loader@1.11.7-next.0

## 0.1.10

### Patch Changes

- fe8fa4c: Published packages that run on Node.js now declare the Node.js versions they support in the `engines` field of their `package.json`. Package managers can use it to warn about installs on unsupported Node.js versions, or to reject them when engine checks are strict.
- Updated dependencies
  - @backstage/cli-common@0.4.0
  - @backstage/cli-node@0.4.0
  - @backstage/config-loader@1.11.6
  - @backstage/config@1.3.12
  - @backstage/types@1.2.3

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

- Updated dependencies
  - @backstage/cli-node@0.3.6
  - @backstage/cli-common@0.3.3
  - @backstage/config@1.3.11
  - @backstage/config-loader@1.11.5

## 0.1.9-next.1

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.6-next.2
  - @backstage/cli-common@0.3.3-next.0
  - @backstage/config@1.3.11-next.0
  - @backstage/config-loader@1.11.5-next.0

## 0.1.9-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.6-next.0

## 0.1.8

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.5
  - @backstage/config-loader@1.11.4
  - @backstage/config@1.3.10
  - @backstage/cli-common@0.3.2

## 0.1.8-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.5-next.0
  - @backstage/config@1.3.10-next.0
  - @backstage/config-loader@1.11.4-next.0
  - @backstage/cli-common@0.3.2-next.0

## 0.1.7

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.3.1
  - @backstage/config@1.3.9
  - @backstage/config-loader@1.11.3

## 0.1.7-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config@1.3.9-next.0
  - @backstage/config-loader@1.11.3-next.0

## 0.1.6

### Patch Changes

- bb98419: The `--strict` flag for `config:check` now treats TypeScript configuration schema errors as fatal. The same flag is now also available for `config:schema`.
- Updated dependencies
  - @backstage/config-loader@1.11.2

## 0.1.6-next.0

### Patch Changes

- bb98419: The `--strict` flag for `config:check` now treats TypeScript configuration schema errors as fatal. The same flag is now also available for `config:schema`.
- Updated dependencies
  - @backstage/config-loader@1.11.2-next.0

## 0.1.4

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.11.0
  - @backstage/cli-common@0.3.0
  - @backstage/cli-node@0.3.4

## 0.1.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.3.0-next.0
  - @backstage/cli-node@0.3.4-next.0
  - @backstage/config-loader@1.11.0-next.2

## 0.1.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/config-loader@1.11.0-next.0

## 0.1.3

### Patch Changes

- 696c78c: The `--help` output for commands now shows a generated usage line that lists the available flags and any positional arguments the command accepts.
- 2e6ffe6: Updated the standalone CLI executable to use the new CLI module runner.
- 02c4e8a: Removed unused `json-schema` runtime dependency. The package was only used for TypeScript types from `@types/json-schema`; affected imports have been converted to `import type` to allow safe removal.
- Updated dependencies
  - @backstage/cli-node@0.3.3
  - @backstage/config-loader@1.10.12

## 0.1.2

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.2
  - @backstage/cli-common@0.2.2
  - @backstage/config@1.3.8
  - @backstage/config-loader@1.10.11

## 0.1.2-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.2.2-next.0
  - @backstage/cli-node@0.3.2-next.0
  - @backstage/config@1.3.8-next.0
  - @backstage/config-loader@1.10.11-next.0
  - @backstage/types@1.2.2

## 0.1.1

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.2.1
  - @backstage/cli-node@0.3.1
  - @backstage/config-loader@1.10.10
  - @backstage/config@1.3.7

## 0.1.1-next.1

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.2.1-next.1
  - @backstage/cli-node@0.3.1-next.1
  - @backstage/config-loader@1.10.10-next.1
  - @backstage/config@1.3.7-next.0

## 0.1.1-next.0

### Patch Changes

- Updated dependencies
  - @backstage/cli-common@0.2.1-next.0
  - @backstage/cli-node@0.3.1-next.0
  - @backstage/config-loader@1.10.10-next.0
  - @backstage/config@1.3.6
  - @backstage/types@1.2.2

## 0.1.0

### Minor Changes

- 329f394: Initial release of the CLI module packages. Each module provides a set of commands that can be discovered automatically by `@backstage/cli` or executed standalone.

### Patch Changes

- Updated dependencies
  - @backstage/cli-node@0.3.0
  - @backstage/cli-common@0.2.0
  - @backstage/config-loader@1.10.9
