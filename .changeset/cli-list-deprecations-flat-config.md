---
'@backstage/cli-module-maintenance': patch
---

The `repo list-deprecations` command now supports the ESLint flat config format. Like the `eslint` command, it uses flat config for a package when an `eslint.config.js`, `eslint.config.mjs`, or `eslint.config.cjs` file is found in the package directory or one of its parent directories, or when `ESLINT_USE_FLAT_CONFIG=true` is set, and the `.eslintrc` format otherwise. Files that the command fails to parse were previously skipped without notice, and are now reported with a warning for each package. The command now also checks `.mts` and `.cts` files.
