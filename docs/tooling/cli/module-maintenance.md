---
id: module-maintenance
title: Maintenance Module
description: CLI commands for repository maintenance and deprecation tracking.
---

The maintenance module (`@backstage/cli-module-maintenance`) fixes common
package issues and tracks deprecations across the project.

## repo fix

Deprecated. [Set up Monorepolint](../package-metadata.md#metadata-for-published-packages)
and use `mrl check --fix` to apply fixes or `mrl check` to check without writing.
Set `publish` to `true` if you previously passed `--publish` and to `false` otherwise.

Automatically fix packages in the project. This command scans all packages and
applies automated fixes for common issues such as missing or incorrect
configuration. Among other things it rewrites `.eslintrc.js` files that still
load the ESLint config factory through the deprecated `@backstage/cli` path,
moving them to `@backstage/cli-module-eslint/config/factory`.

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
