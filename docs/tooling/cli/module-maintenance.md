---
id: module-maintenance
title: Maintenance Module
description: CLI commands for repository maintenance and deprecation tracking.
---

The maintenance module (`@backstage/cli-module-maintenance`) fixes common
package issues and tracks deprecations across the project.

## repo fix

This command is deprecated and will be removed soon.
[Follow the migration guide](../package-metadata.md#migrating-from-repo-fix)
to replace it with `mrl check --fix` for fixes and `mrl check` for read-only checks.

The deprecated command still accepts `--check` and `--publish`. The recommended
Monorepolint rules include the checks that previously required `--publish`.

## repo list-deprecations

List deprecations found across all packages in the project. Use the output to
track deprecated API usage and plan migration work.

Each package is checked with its own ESLint config format, `.eslintrc` or flat
config, which is picked in the same way as for
[`package lint`](./module-lint.md#package-lint). Files that fail to parse can't
be checked, so the command prints a warning for each package that has them.

```text
Usage: backstage-cli repo list-deprecations [options]

List deprecations
```
