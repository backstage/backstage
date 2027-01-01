# @backstage/plugin-techdocs-common

## 0.1.5-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-permission-common@0.9.15-next.0

## 0.1.4

### Patch Changes

- fe8fa4c: Published packages that run on Node.js now declare the Node.js versions they support in the `engines` field of their `package.json`. Package managers can use it to warn about installs on unsupported Node.js versions, or to reject them when engine checks are strict.
- e1b3b7e: Added a `techdocs.entity.read` permission, available from the `/alpha` entry point as `techdocsEntityReadPermission` and included in `techdocsPermissions`, which allows access to documentation to be restricted further than access to the catalog entity it belongs to.

  Also added a well-known `backstage.io/techdocs-visibility` annotation that can be used to mark an entity's documentation as restricted.

- Updated dependencies
  - @backstage/plugin-permission-common@0.9.14

## 0.1.3

### Patch Changes

- Updated dependencies
  - @backstage/plugin-permission-common@0.9.13

## 0.1.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/plugin-permission-common@0.9.13-next.0

## 0.1.2

### Patch Changes

- 45b0b89: Added a new `techdocs.actions.read` permission, available from the `/alpha` entry point, which controls access to the TechDocs actions registered with the Actions Registry.
- Updated dependencies
  - @backstage/plugin-permission-common@0.9.12

## 0.1.2-next.0

### Patch Changes

- 45b0b89: Added a new `techdocs.actions.read` permission, available from the `/alpha` entry point, which controls access to the TechDocs actions registered with the Actions Registry.

## 0.1.1

### Patch Changes

- ec7b35d: Introduced `backstage.io/techdocs-entity-path` annotation which allows deep linking into another entities TechDocs in conjunction with `backstage.io/techdocs-entity`.

## 0.1.1-next.0

### Patch Changes

- ec7b35d: Introduced `backstage.io/techdocs-entity-path` annotation which allows deep linking into another entities TechDocs in conjunction with `backstage.io/techdocs-entity`.

## 0.1.0

### Minor Changes

- 4698e1f: Initial release of the techdocs-common package.

## 0.1.0-next.0

### Minor Changes

- 4698e1f: Initial release of the techdocs-common package.
