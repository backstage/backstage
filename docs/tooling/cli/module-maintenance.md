---
id: module-maintenance
title: Maintenance Module
description: CLI commands for repository maintenance and deprecation tracking.
---

The maintenance module (`@backstage/cli-module-maintenance`) fixes common
package issues and tracks deprecations across the project.

## repo fix

Automatically fix packages in the project. This command scans all packages and
applies automated fixes for common issues such as missing or incorrect
configuration. Among other things it rewrites `.eslintrc.js` files that still
load the ESLint config factory through the deprecated `@backstage/cli` path,
moving them to `@backstage/cli-module-eslint/config/factory`. It also updates
the source of CLI modules in your workspace so that Node.js can load it directly:
relative imports get explicit `.ts` extensions, and the generated
`import packageJson from '../package.json'` is replaced with a `createRequire`
based read. See [Building CLI modules](./building-cli-modules.md) for details.

```text
Usage: backstage-cli repo fix [options]

Automatically fix packages in the project
```

## repo list-deprecations

List deprecations found across all packages in the project. Use the output to
track deprecated API usage and plan migration work.

```text
Usage: backstage-cli repo list-deprecations [options]

List deprecations
```
