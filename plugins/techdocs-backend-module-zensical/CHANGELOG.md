# @backstage/plugin-techdocs-backend-module-zensical

## 0.1.4-next.2

### Patch Changes

- Updated dependencies
  - @backstage/plugin-techdocs-node@2.5.0-next.2

## 0.1.4-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.13.0-next.1
  - @backstage/plugin-techdocs-node@2.4.1-next.1
  - @backstage/config@1.3.13-next.0
  - @backstage/errors@1.4.2-next.0

## 0.1.4-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.13.0-next.0
  - @backstage/plugin-techdocs-node@2.4.1-next.0

## 0.1.3

### Patch Changes

- fe8fa4c: Published packages that run on Node.js now declare the Node.js versions they support in the `engines` field of their `package.json`. Package managers can use it to warn about installs on unsupported Node.js versions, or to reject them when engine checks are strict.
- Updated dependencies
  - @backstage/backend-plugin-api@1.12.1
  - @backstage/config@1.3.12
  - @backstage/errors@1.4.1
  - @backstage/plugin-techdocs-node@2.4.0

## 0.1.3-next.0

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.12.1-next.0
  - @backstage/plugin-techdocs-node@2.3.1-next.0

## 0.1.2

### Patch Changes

- Bumped version to account for a patch release.

## 0.1.0

### Minor Changes

- a4604d2: New module that adds [Zensical](https://zensical.org) as an experimental TechDocs documentation engine. Opt entities in with the `backstage.io/techdocs-engine: zensical` annotation, or set `techdocs.generator.defaultEngine: zensical`. See [Zensical Engine](https://backstage.io/docs/features/techdocs/engines-zensical) for setup and configuration.

### Patch Changes

- bc73976: Restricts `markdown_extensions` in `mkdocs.yml` to known extension names before documentation generation, in both the MkDocs and Zensical engines. Extension names outside the permitted set are removed from the configuration with a warning. Allow additional extensions, for example from a custom build image, with the new `techdocs.generator.mkdocs.dangerouslyAllowAdditionalExtensions` configuration, or the `--dangerouslyAllowAdditionalExtensions` flag when using the TechDocs CLI.
- Updated dependencies
  - @backstage/backend-plugin-api@1.12.0
  - @backstage/errors@1.4.0
  - @backstage/plugin-techdocs-node@2.3.0
  - @backstage/config@1.3.11

## 0.1.0-next.1

### Patch Changes

- Updated dependencies
  - @backstage/backend-plugin-api@1.12.0-next.1
  - @backstage/errors@1.4.0-next.0
  - @backstage/plugin-techdocs-node@2.2.1-next.2
  - @backstage/config@1.3.11-next.0

## 0.1.0-next.0

### Minor Changes

- a4604d2: New module that adds [Zensical](https://zensical.org) as an experimental TechDocs documentation engine. Opt entities in with the `backstage.io/techdocs-engine: zensical` annotation, or set `techdocs.generator.defaultEngine: zensical`. See [Zensical Engine](https://backstage.io/docs/features/techdocs/engines-zensical) for setup and configuration.

### Patch Changes

- Updated dependencies
  - @backstage/plugin-techdocs-node@2.2.0-next.0
  - @backstage/backend-plugin-api@1.11.1-next.0
